/* Zombie Haven — sound (V2.21). Every sound is synthesised with the Web Audio API at run time:
   no audio files, all original. SND.play(name) for effects, SND.setMode('all'|'sfx'|'off'),
   SND.music(isNight) keeps the ambient loop in step with the clock. iOS needs a tap before audio
   can start, so SND.unlock() is called from the first touch. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, sfxBus = null, musBus = null, mode = 'all', night = false, nextNote = 0, step = 0, timer = null;
  try { mode = localStorage.getItem('zhSound') || 'all'; } catch (e) { /* storage blocked */ }
  const last = {};   // per-sound throttle (game speed 3× can fire the same event many times a second)
  const GAP = { shot: 60, shot_pistol: 60, shot_smg: 50, shot_magnum: 90, shot_auto: 50, shot_rifle: 120, shot_bow: 120, shot_arrow: 120, spray: 160, shield: 110, shot_shotgun: 150, chop: 150, hammer: 150, rescued2: 1200, rescued3: 1200, rescued4: 1200, rescued5: 1200, rescued6: 1200, hit: 90, hurt: 140, kill: 120, click: 60, groan: 2500, crackle: 900, down: 400, chime: 300, reward: 400, build: 250, breach: 600, alarm: 3000, caralarm: 3400, radio: 1500, scream: 1500, gatling: 2900, down_f: 400, down_m: 400, night: 5000, dawn: 5000, boss: 6000, coin: 200, woof: 900, rescued: 1200, rankup: 4000, event: 3000 };

  function build(c) {   // the graph for a given context (a live one, or an OfflineAudioContext for previews)
    const m = c.createGain(); m.gain.value = .9;
    /* 3D.456: a safety limiter after everything. The compressor lets short peaks through, so effects built from random samples (the wall
       crumbling, chopping, building) now and then went past full scale and clipped (the sound test failed about one run in ten, 0.995 to 1.03).
       Below 0.8 the signal is untouched; above it the peaks are rounded off towards 0.98, so nothing can clip (25 renders of each effect: top 0.94). */
    const lim = c.createWaveShaper(), N = 4096, cv = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 4 - 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a <= .8 ? a : .8 + .18 * Math.tanh((a - .8) / .18)); }
    const pre = c.createGain(); pre.gain.value = .5;   /* the shaper reads its input as -1..1: halve it so peaks up to 2 are shaped, not cut */
    lim.curve = cv; m.connect(pre); pre.connect(lim); lim.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; comp.knee.value = 6; comp.connect(m);
    const s = c.createGain(); s.gain.value = 3.2; s.connect(comp);
    const mu = c.createGain(); mu.gain.value = 1.0; mu.connect(comp);
    return { m, s, mu };
  }
  function noiseBuf(c, sec) { const b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * sec)), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function env(c, g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function tone(c, out, t, freq, dur, type = 'square', vol = .2, slideTo = null, a = .005) {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    env(c, g, t, a, vol, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(c, out, t, dur, vol = .3, f = 1200, q = .8, type = 'bandpass', fTo = null) {
    const n = c.createBufferSource(); n.buffer = noiseBuf(c, dur + .05); const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (fTo) fl.frequency.exponentialRampToValueAtTime(fTo, t + dur); fl.Q.value = q;
    const g = c.createGain(); env(c, g, t, .003, vol, dur); n.connect(fl); fl.connect(g); g.connect(out); n.start(t); n.stop(t + dur + .05);
  }
  const N = (semi) => 220 * Math.pow(2, semi / 12);   // A3-based note helper
  /* 3D.51 effects: layered and more physical (thuds, wood, metal, voices through formant filters) instead of plain beeps */
  function formant(c, out, t, f0, dur, vol, forms, slideTo, vib = 0) {   // a voice-like buzz shaped by vowel filters
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vib; lg.gain.value = f0 * .04; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .05); }
    const g = c.createGain(); env(c, g, t, Math.min(.08, dur * .2), vol, dur); g.connect(out);
    for (const [f, q, a] of forms) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const ga = c.createGain(); ga.gain.value = a; o.connect(bp); bp.connect(ga); ga.connect(g); }
    o.start(t); o.stop(t + dur + .05);
  }
  const thud = (c, o, t, f = 110, vol = .3, d = .18) => tone(c, o, t, f, d, 'sine', vol, f * .4, .002);
  const knock = (c, o, t, f = 420, vol = .25) => { pluck(c, o, t, f, vol, .25); noise(c, o, t, .03, vol * .8, f * 3, 3); thud(c, o, t, f * .45, vol * .5, .1); };
  const clang = (c, o, t, f = 600, vol = .12, d = 1.1) => { [1, 2.76, 5.4, 8.9].forEach((m, i) => tone(c, o, t, f * m, d / (1 + i * .7), 'sine', vol / (1 + i), null, .001)); noise(c, o, t, .02, vol, 5000, 1); };
  /* Music chat (W100): gunshots. A sharp crack, a blast that darkens, a low thump, then an outdoor echo rolling away (all made here, no files) */
  function swell(c, out, t, dur, vol, f, fTo, a = .02) {   // filtered noise that fades in and dies away slowly (the gun's tail)
    const n = c.createBufferSource(); n.buffer = noiseBuf(c, dur + .05); const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(fTo, t + dur); fl.Q.value = .5;
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); n.connect(fl); fl.connect(g); g.connect(out); n.start(t); n.stop(t + dur + .05);
  }
  function gun(c, o, t, G) {   // G: crack, blast (length), thump (pitch), tail (length), echo (delay), size (loudness)
    const v = G.size * .36, r = 1 + (Math.random() - .5) * .08;
    noise(c, o, t, .018, .34 * v, G.crack * r, 1.2, 'highpass');
    noise(c, o, t, G.blast, .42 * v, 3200 * r, .6, 'lowpass', 260);
    thud(c, o, t, G.thump * r, .45 * v, G.blast * 1.4);
    swell(c, o, t + .01, G.tail, .11 * v, 1400, 140, .015);
    swell(c, o, t + G.echo, G.tail * .8, .045 * v, 900, 120, .04);
    if (G.echo2) swell(c, o, t + G.echo2, G.tail * .6, .03 * v, 650, 100, .06);
    if (G.snap) noise(c, o, t, .008, .35 * v, 6000, 1, 'highpass');
    if (G.boom) { swell(c, o, t + .005, .9, .3 * v, 420, 45, .03); tone(c, o, t, 38, .7, 'sine', .35 * v, 30, .01); }
  }
  const GUNS = {   /* pistols are short, snappy and dry; the shotgun a wide boom; rifles boom and roll away twice down the valley (owner-approved, 18 Nov) */
    shot_pistol: { crack: 3600, blast: .045, thump: 170, tail: .28, echo: .11, size: .9 },
    shot_smg: { crack: 3300, blast: .04, thump: 160, tail: .25, echo: .1, size: .7 },
    shot_magnum: { crack: 2300, blast: .12, thump: 95, tail: .7, echo: .18, size: .9 },
    shot_auto: { crack: 2600, blast: .07, thump: 115, tail: .5, echo: .2, size: .8 },
    shot_shotgun: { crack: 900, blast: .34, thump: 42, tail: 1.6, echo: .3, size: .85, boom: 1 },   /* a wide, blooming boom: no sharp crack */
    shot_rifle: { crack: 1300, blast: .2, thump: 50, tail: 1.9, echo: .38, echo2: .85, size: .9, snap: 1 },
  };
  const FX = {   // each: (context, output, start time)
    ...Object.fromEntries(Object.entries(GUNS).map(([k, G]) => [k, (c, o, t) => gun(c, o, t, G)])),
    shot: (c, o, t) => gun(c, o, t, GUNS.shot_pistol),   /* any gun without its own sound */
    spray: (c, o, t) => {   /* a fire extinguisher: a hard burst of powder that hisses out */
      noise(c, o, t, .05, .3, 900, .8, 'lowpass', 300); noise(c, o, t, .42, .26, 3600, .7, 'bandpass', 1500); noise(c, o, t + .05, .5, .1, 6500, .6, 'highpass');
    },
    saw: (c, o, t) => { tone(c, o, t, 88, .34, 'sawtooth', .10, 150, .03); tone(c, o, t + .02, 176, .30, 'square', .035, 290, .03); noise(c, o, t, .34, .14, 2600, 1.6, 'bandpass', 1500); noise(c, o, t + .03, .26, .10, 700, .9, 'lowpass', 300); },   /* a chainsaw biting: the motor pulled up, the chain on something hard */
    shot_flare: (c, o, t) => { thud(c, o, t, 150, .30, .09); noise(c, o, t, .03, .26, 1400, .9, 'lowpass', 400); noise(c, o, t + .03, .60, .17, 2900, 1.3, 'bandpass', 5200); tone(c, o, t + .04, 900, .45, 'sine', .035, 1500, .03); },   /* a flare gun: a hollow pop, then the hiss going away */
    shield: (c, o, t) => { thud(c, o, t, 130, .26, .1); noise(c, o, t, .05, .2, 1700, 2.4, 'bandpass', 700); tone(c, o, t, 420, .07, 'triangle', .07, 260, .002); },   /* a baton on something solid */
    zap: (c, o, t) => { tone(c, o, t, 700, .34, 'sine', .10, 1900, .02); thud(c, o, t + .36, 110, .5, .16); noise(c, o, t + .36, .10, .24, 4200, .9, 'highpass'); tone(c, o, t + .58, 980, .09, 'sine', .09, 980, .004); tone(c, o, t + .76, 980, .09, 'sine', .09, 980, .004); },   /* the Defib Vest: it charges, thumps, and the heart beats again */
    shot_nail: (c, o, t) => { noise(c, o, t, .018, .34, 3400, 1.2, 'highpass'); thud(c, o, t, 170, .24, .05); noise(c, o, t + .03, .13, .13, 5200, .8, 'highpass'); tone(c, o, t + .01, 2100, .05, 'triangle', .05, 1500, .002); },   /* a nail gun: a flat snap and a puff of air */
    shot_harpoon: (c, o, t) => { thud(c, o, t, 90, .34, .14); noise(c, o, t, .03, .26, 1500, 1.2, 'bandpass', 600); noise(c, o, t + .03, .34, .16, 1700, 1.1, 'bandpass', 420); tone(c, o, t + .02, 620, .18, 'triangle', .06, 380, .004); },   /* a harpoon gun: a heavy clunk and a long steel hiss */
    clock: (c, o, t) => { noise(c, o, t, .05, .12, 1200, 1.2, 'bandpass'); for (let i = 0; i < 26; i++) { const u = t + .38 + i * .058; tone(c, o, u, i % 2 ? 2350 : 2090, .10, 'triangle', .085, i % 2 ? 2340 : 2080, .002); tone(c, o, u, i % 2 ? 5160 : 4720, .05, 'sine', .035, 4700, .002); } },   /* an old alarm clock: thrown, then two bells and a hammer */
    smoke: (c, o, t) => { thud(c, o, t, 130, .34, .12); noise(c, o, t, .05, .22, 1500, .9, 'lowpass', 500); noise(c, o, t + .04, 1.5, .22, 3600, .7, 'bandpass', 900); },   /* a smoke bomb: a pop and a long hiss */
    marbles: (c, o, t) => { for (let i = 0; i < 30; i++) { const u = t + Math.pow(i / 30, 1.5) * .95 + Math.random() * .02, f = 2300 + Math.random() * 2600; tone(c, o, u, f, .045, 'sine', .11 * (1 - i / 42), f * .97, .001); if (i % 3 === 0) noise(c, o, u, .012, .10, 4200, 2.5, 'bandpass'); } },   /* glass on the ground, a lot of it */
    rush: (c, o, t) => { noise(c, o, t, .05, .18, 3200, 1.6, 'bandpass'); tone(c, o, t + .03, 190, .55, 'sawtooth', .06, 760, .05); for (const d of [.10, .24, .48, .60, .82, .93]) thud(c, o, t + d, d % .3 < .13 ? 85 : 70, .42, .10); },   /* a pen's click, then a heart that gets going */
    beeps: (c, o, t) => { [[0, 880], [.26, 988], [.46, 1175], [.60, 1397], [.70, 1397], [.80, 1397]].forEach(([d, f], i) => tone(c, o, t + d, f, i > 3 ? .09 : .08, 'square', .045, f, .003)); },   /* a metal detector closing in */
    harmonica: (c, o, t) => { const N = [[0, 440, .55], [.6, 523.25, .28], [.9, 587.33, .55], [1.5, 659.25, 1.05], [2.7, 587.33, .28], [3.0, 523.25, .28], [3.3, 440, .85], [4.4, 392, .28], [4.7, 440, 1.0], [6.0, 523.25, .5], [6.6, 587.33, .28], [6.9, 659.25, .28], [7.2, 783.99, .55], [7.8, 659.25, .9], [8.9, 587.33, .28], [9.2, 523.25, .5], [9.8, 440, .28], [10.1, 392, .28], [10.4, 440, 1.8]];   /* a slow tune of our own in A minor, two reeds a hair apart, a little breath */
      for (const [d, f, n] of N) { for (const [k, v, w] of [[1, .055, 'sawtooth'], [1.006, .04, 'square'], [2, .012, 'sawtooth'], [f > 600 ? .75 : .667, .018, 'sawtooth']]) tone(c, o, t + d, f * k * .992, n, w, v * .7, f * k, .05); noise(c, o, t + d, n * .8, .012, f * 3, 1.5, 'bandpass'); } },
    airhorn: (c, o, t) => { for (const [d, n] of [[0, .16], [.22, .62]]) for (const f of [466, 554, 698]) tone(c, o, t + d, f, n, 'sawtooth', .055, f * .985, .012); noise(c, o, t, .84, .05, 2600, .8, 'bandpass'); },   /* two blasts, three reeds a little out of tune */
    shot_arrow: (c, o, t) => {   /* a hunting bow: a soft thwip and a low thrum of the limbs */
      noise(c, o, t, .16, .26, 1900, 2.2, 'bandpass', 380); tone(c, o, t, 105, .08, 'sine', .12, 70, .002); noise(c, o, t, .012, .08, 2600, 2);
    },
    shot_bow: (c, o, t) => {   /* a crossbow: a hard wooden thunk of the stock and the bolt hissing away */
      if (!sfx(c, o, t, 'woodM' + rnd3(), .36, 1.5)) knock(c, o, t, 520, .22); noise(c, o, t, .015, .2, 4000, 1, 'highpass'); thud(c, o, t, 140, .18, .06);
      noise(c, o, t + .02, .22, .12, 2400, 1.2, 'bandpass', 700);
    },
    hit: (c, o, t) => { thud(c, o, t, 95, .32, .16); noise(c, o, t, .09, .32, 700, .9, 'lowpass', 200); noise(c, o, t, .025, .18, 3200, 1.5); },
    hurt: (c, o, t) => { formant(c, o, t, 210, .22, .2, [[700, 6, 1], [1200, 8, .6]], 150); thud(c, o, t, 120, .18, .1); },
    kill: (c, o, t) => { thud(c, o, t, 80, .38, .3); noise(c, o, t, .22, .3, 600, .7, 'lowpass', 120); formant(c, o, t + .02, 120, .45, .11, [[500, 5, 1], [900, 6, .5]], 70, 6); },
    groan: (c, o, t) => { const d = 1.3 + Math.random() * .5, f = 82 + Math.random() * 25; formant(c, o, t, f, d, .12, [[420, 5, 1], [820, 7, .55], [2400, 10, .15]], f * .8, 3.5); noise(c, o, t, d, .025, 500, .6, 'lowpass'); },
    down: (c, o, t) => { thud(c, o, t, 70, .35, .35); formant(c, o, t + .05, 180, .5, .13, [[600, 6, 1], [1000, 7, .5]], 110); thud(c, o, t + .55, 60, .15, .2); thud(c, o, t + .78, 60, .12, .2); },
    build: (c, o, t) => {   /* 3D.57 hammer on nails: recorded wood + metal hits (Kenney, CC0), tap-tap-BANG */
      const hits = [[0, 'woodL', .8, 1.25], [.24, 'woodL', .85, 1.2], [.5, 'woodM', 1, 1.1]];
      if (!SFXB.woodL0) { knock(c, o, t, 330, .28); knock(c, o, t + .24, 360, .26); knock(c, o, t + .5, 300, .3); return; }
      for (const [dt, k, v, r] of hits) { sfx(c, o, t + dt, k + rnd3(), v * .36, r); sfx(c, o, t + dt, 'metalL' + rnd3(), v * .19, 1.35); }
    },
    click: (c, o, t) => { pluck(c, o, t, 1400, .12, .08); noise(c, o, t, .012, .08, 4500, 2); },
    ping: (c, o, t) => { bell(c, o, t, N(24), .09); bell(c, o, t + .13, N(31), .08); },   /* W321: a phone's notification */
    buzz: (c, o, t) => { for (let i = 0; i < 3; i++) { tone(c, o, t + i * .16, 92, .11, 'sawtooth', .16); noise(c, o, t + i * .16, .1, .09, 180, 1.2, 'lowpass'); } },   /* a phone shaking on a table */
    glass: (c, o, t) => { noise(c, o, t, .09, .5, 3200, .7, 'highpass'); tone(c, o, t, 90, .25, 'sine', .35, 45); for (let i = 0; i < 9; i++) tone(c, o, t + .03 + i * .045, 2400 + Math.random() * 3600, .07, 'triangle', .07); },   /* the screen cracks */
    chime: (c, o, t) => { bell(c, o, t, N(15), .09); bell(c, o, t + .09, N(22), .08); },
    reward: (c, o, t) => { [12, 16, 19, 24].forEach((s, i) => bell(c, o, t + i * .08, N(s), .08)); pluck(c, o, t, N(0), .2, 1); },
    coin: (c, o, t) => { clang(c, o, t, 1800, .07, .35); clang(c, o, t + .07, 2400, .07, .5); },
    breach: (c, o, t) => { thud(c, o, t, 55, .5, .5); noise(c, o, t, .5, .5, 900, .5, 'lowpass', 80); for (let i = 0; i < 5; i++) knock(c, o, t + .05 + Math.random() * .3, 500 + Math.random() * 500, .12); },
    caralarm: (c, o, t) => { for (let i = 0; i < 8; i++) tone(c, o, t + i * .22, i % 2 ? 980 : 760, .2, 'square', .045, i % 2 ? 760 : 980); },   /* 3D.147 a wreck's alarm: two-tone whoop */
    alarm: (c, o, t) => { for (let i = 0; i < 4; i++) clang(c, o, t + i * .28, 880, .12, .5); },
    boss: (c, o, t) => { formant(c, o, t, 58, 1.8, .3, [[300, 4, 1], [700, 5, .7], [1600, 7, .2]], 40, 5); thud(c, o, t, 45, .4, .8); noise(c, o, t + .1, 1.3, .12, 220, .5, 'lowpass'); },
    night: (c, o, t) => { [0, -5, -9].forEach((s, i) => bell(c, o, t + i * .45, N(s - 12), .07)); },
    dawn: (c, o, t) => { [3, 7, 10, 15].forEach((s, i) => bell(c, o, t + i * .22, N(s + 12), .06)); },
    crackle: (c, o, t) => { for (let i = 0; i < 9; i++) noise(c, o, t + Math.random() * .6, .01 + Math.random() * .03, .2, 1500 + Math.random() * 3500, 2); noise(c, o, t, .7, .06, 300, .5, 'lowpass'); },
    rescued2: (c, o, t) => {   /* 3D.57 option B: a real nylon guitar strums G major, vibraphone answers */
      const ch = [-14, -10, -7, -2, 2, 10], ok = samp(c, o, t, 'nyl', N(ch[0]), .5, 1.8);
      if (!ok) { FX.rescued(c, o, t); return; }
      ch.forEach((sm, i) => samp(c, o, t + i * .022, 'nyl', N(sm), .5, 1.8)); [10, 14, 17, 22].forEach((sm, i) => samp(c, o, t + .32 + i * .11, 'vibes', N(sm), .42, 1.6));
    },
    rescued3: (c, o, t) => { if (!sfx(c, o, t, 'pizzi', .85, 1)) FX.rescued(c, o, t); },   /* 3D.57 option C: recorded pizzicato strings jingle (Kenney, CC0) */
    rescued4: (c, o, t) => {   /* option D: acoustic guitar, C to G 'home' cadence, harp on top */
      const strum = (tt, ch, v) => ch.forEach((sm, i) => samp(c, o, tt + i * .02, 'gtr', N(sm), v, 2));
      if (!samp(c, o, t, 'gtr', N(-9), .001, .1)) { FX.rescued(c, o, t); return; }
      strum(t, [-9, -2, 3, 7, 10], .42); strum(t + .42, [-14, -7, -2, 2, 5, 10], .5); samp(c, o, t + .46, 'harp', N(22), .5, 1.8); samp(c, o, t + .6, 'harp', N(26), .35, 1.6);
    },
    rescued5: (c, o, t) => {   /* option E: a whistled three-note lift over a soft nylon chord */
      if (!samp(c, o, t, 'nyl', N(-2), .5, 2)) { FX.rescued(c, o, t); return; }
      [2, 5, 10].forEach((sm, i) => samp(c, o, t + .02 + i * .02, 'nyl', N(sm), .45, 2));
      [[14, 0, .2], [17, .18, .2], [22, .36, .9]].forEach(([sm, dt, d]) => samp(c, o, t + .05 + dt, 'whis', N(sm), .75, d, 0, .03, .2));
    },
    rescued6: (c, o, t) => {   /* option F: strings swell under a music-box arpeggio */
      if (!samp(c, o, t, 'mbox', N(22), .75, 1.4)) { FX.rescued(c, o, t); return; }
      [-2, 2, 5].forEach((sm) => samp(c, o, t, 'str', N(sm), .4, 1.9, 0, .3, .6)); [26, 29, 34].forEach((sm, i) => samp(c, o, t + (i + 1) * .13, 'mbox', N(sm), .75, 1.4));
    },
    rescued: (c, o, t) => { [0, 4, 7, 12].forEach((s, i) => pluck(c, o, t + i * .07, N(s), .18, 1.2)); bell(c, o, t + .3, N(19), .07); },
    rankup: (c, o, t) => { [0, 4, 7].forEach((s2, i) => stab(c, o, t + i * .13, [N(s2), N(s2 + 7)], .07)); stab(c, o, t + .42, [N(12), N(16), N(19)], .09); [12, 16, 19].forEach((s2) => bell(c, o, t + .42, N(s2 + 12), .05)); },
    radio: (c, o, t) => { noise(c, o, t, .42, .1, 1800, .6, 'bandpass', 900); for (let i = 0; i < 7; i++) noise(c, o, t + Math.random() * .4, .012 + Math.random() * .025, .14, 2200 + Math.random() * 3000, 2); tone(c, o, t + .05, 1400, .22, 'sine', .018, 700); noise(c, o, t + .38, .08, .05, 1200, .8); },   /* 3D.147 static and a tuning whistle when the radio comes on */
    event: (c, o, t) => { [7, 12, 16, 12, 19].forEach((s2, i) => bell(c, o, t + i * .1, N(s2 + 12), .06)); },
    woof: (c, o, t) => { formant(c, o, t, 330, .1, .3, [[900, 4, 1], [1800, 6, .4]], 210); formant(c, o, t + .16, 310, .11, .28, [[880, 4, 1], [1700, 6, .4]], 200); },
    hammer: (c, o, t) => { if (!sfx(c, o, t, 'woodL' + rnd3(), .38, 1.2)) { knock(c, o, t, 340, .2); return; } sfx(c, o, t, 'metalL' + rnd3(), .18, 1.35); },   /* 3D.57 one hammer blow (builders at work) */
    chop: (c, o, t) => {   /* 3D.57 an axe biting into a log: recorded chop + heavy wood thunk (Kenney, CC0) */
      if (!SFXB.chop) { knock(c, o, t, 260, .3); noise(c, o, t, .05, .2, 1800, 1.2); return; }
      sfx(c, o, t, 'chop', 1, 1); sfx(c, o, t + .008, 'woodH' + rnd3(), .9, .82 + Math.random() * .08); noise(c, o, t + .03, .06, .05, 2600, 1.5);
    },
  };
  const OLDFX = { ...FX };   /* the effects as they were, kept as the fallback while samples load */
  /* Music chat (W106): the Ghibli remake of the effects, for review next to the old ones (render '+name'). Musical sounds are storybook
     (harp, celesta, glockenspiel, horn, a village bell); fighting sounds are wood and body, natural and solid. Each falls back to the old sound until the samples load. */
  const NEWFX = {
    click: (c, o, t) => { if (!sfx(c, o, t, 'woodM' + rnd3(), .11, 2.6)) OLDFX.click(c, o, t); },   /* a soft wooden tock */
    chime: (c, o, t) => { if (!samp(c, o, t, 'tpt', N(22), .28, .11, .1, .01, .05)) return OLDFX.chime(c, o, t); samp(c, o, t + .13, 'tpt', N(22), .28, .11, .1, .01, .05); samp(c, o, t + .26, 'tpt', N(22), .28, .11, .1, .01, .05); samp(c, o, t + .39, 'tpt', N(27), .32, .7, .1, .015, .3); },   /* dum dum dum daaa: three short trumpet notes and a long one a fourth higher */
    reward_a: (c, o, t) => { if (!samp(c, o, t, 'vibes', N(15), .001, .1)) return OLDFX.reward(c, o, t); [15, 19, 22, 27, 31].forEach((sm, i) => samp(c, o, t + i * .06, 'vibes', N(sm), .4, 1.6, (i / 4 - .5) * .4)); samp(c, o, t + .3, 'glk', N(39), .24, 2, .2); [3, 7, 10].forEach((sm) => samp(c, o, t + .05, 'str', N(sm + 12), .07, 1.4, 0, .25, .5)); },   /* vibraphone */
    reward_b: (c, o, t) => { if (!samp(c, o, t, 'cel', N(27), .001, .1)) return OLDFX.reward(c, o, t); [27, 31, 34, 39].forEach((sm, i) => samp(c, o, t + i * .07, 'cel', N(sm), .36, 1.6, (i / 3 - .5) * .4)); [3, 7, 10, 15].forEach((sm) => samp(c, o, t, 'str', N(sm + 12), .08, 1.6, 0, .15, .6)); samp(c, o, t + .3, 'glk', N(39), .2, 2); },   /* celesta */
    reward_c: (c, o, t) => { if (!samp(c, o, t, 'flu', N(22), .001, .1)) return OLDFX.reward(c, o, t); [[22, 0, .1], [24, .09, .1], [27, .18, .9]].forEach(([sm, dt, d]) => { samp(c, o, t + dt, 'flu', N(sm), .4, d, .1, .02, .25); samp(c, o, t + dt, 'obo', N(sm - 5), .22, d, -.1, .02, .25); }); [3, 7, 10].forEach((sm) => samp(c, o, t + .18, 'str', N(sm + 12), .09, 1.3, 0, .1, .5)); samp(c, o, t + .2, 'glk', N(39), .2, 2, .2); },   /* flute and oboe */
    coin: (c, o, t) => { if (!samp(c, o, t, 'glk', N(31), .26, .9)) return OLDFX.coin(c, o, t); samp(c, o, t + .07, 'glk', N(36), .26, 1.1); },
    rankup: (c, o, t) => { if (!samp(c, o, t, 'hrn', N(10), .3, .16)) return OLDFX.rankup(c, o, t); samp(c, o, t + .15, 'hrn', N(15), .3, .16); samp(c, o, t + .3, 'hrn', N(19), .3, .16); samp(c, o, t + .45, 'hrn', N(22), .36, 1.2, 0, .02, .4); [15, 19, 22].forEach((sm) => samp(c, o, t + .45, 'str', N(sm), .08, 1.3, 0, .08, .5)); samp(c, o, t + .45, 'timp', N(-9), .3, 1.2); samp(c, o, t + .47, 'glk', N(39), .22, 2, .3); },
    event: (c, o, t) => { if (!samp(c, o, t, 'cel', N(22), .3, 1)) return OLDFX.event(c, o, t); [27, 31, 29, 27].forEach((sm, i) => samp(c, o, t + (i + 1) * .1, 'cel', N(sm), .3, 1.2, .15)); samp(c, o, t, 'pz', N(-9), .4, .6, -.2); samp(c, o, t + .2, 'pz', N(-2), .35, .6, -.2); },
    rescued: (c, o, t) => { if (!samp(c, o, t, 'nyl', N(-2), .45, 2)) return OLDFX.rescued(c, o, t); [2, 5, 10].forEach((sm, i) => samp(c, o, t + .02 + i * .022, 'nyl', N(sm), .42, 2)); [[14, 0, .2], [17, .18, .2], [22, .36, 1]].forEach(([sm, dt, d]) => samp(c, o, t + .05 + dt, 'flu', N(sm), .4, d, .1, .04, .25)); },
    night: (c, o, t) => { if (!samp(c, o, t, 'cel', N(24), .3, 1.8, .1)) return OLDFX.night(c, o, t); samp(c, o, t + .45, 'cel', N(20), .28, 1.8, .1); samp(c, o, t + .9, 'cel', N(17), .3, 2.4, .1); [-7, 0].forEach((sm) => samp(c, o, t, 'str', N(sm), .07, 2.6, 0, .6, .9)); },
    dawn: (c, o, t) => { if (sfx(c, o, t, 'rooster', .6, 1)) return; if (!samp(c, o, t, 'harp', N(5), .3, 1.5)) return OLDFX.dawn(c, o, t); [12, 17, 21].forEach((sm, i) => samp(c, o, t + (i + 1) * .08, 'harp', N(sm), .3, 1.6, (i / 2 - .5) * .4)); [[17, .3, .3], [19, .6, .3], [24, .9, 1.2]].forEach(([sm, dt, d]) => samp(c, o, t + dt, 'flu', N(sm), .36, d, .1, .05, .3)); [5, 9, 12].forEach((sm) => samp(c, o, t + .3, 'str', N(sm), .05, 1.9, 0, .5, .7)); },
    alarm: (c, o, t) => { if (!samp(c, o, t, 'tub', N(10), .5, 1.2)) return OLDFX.alarm(c, o, t); for (let i = 1; i < 8; i++) { const tt = t + i * .15 - i * i * .002; samp(c, o, tt, 'tub', N(i % 2 ? 15 : 10), .5, 1.2); clang(c, o, tt, i % 2 ? 1180 : 880, .02, .3); } },   /* the village bell rung fast, two bells clashing: a warning */
    hit: (c, o, t) => { if (!sfx(c, o, t, 'woodH' + rnd3(), .42, .7)) return OLDFX.hit(c, o, t); thud(c, o, t, 90, .28, .14); noise(c, o, t, .05, .12, 900, .8, 'lowpass', 250); },
    hurt: (c, o, t) => { noise(c, o, t, .18, .14, 750, 5); noise(c, o, t, .16, .09, 1250, 6); formant(c, o, t, 190, .16, .06, [[700, 6, 1], [1200, 8, .5]], 140); thud(c, o, t, 120, .15, .08); },
    kill: (c, o, t) => { if (!sfx(c, o, t, 'woodL' + rnd3(), .42, .5)) return OLDFX.kill(c, o, t); thud(c, o, t, 70, .32, .3); noise(c, o, t + .03, .5, .05, 500, 4, 'bandpass', 250); formant(c, o, t + .02, 95, .5, .06, [[480, 5, 1], [850, 6, .4]], 65, 5); },
    down: (c, o, t, f, take) => { if (!SFXB.oofm0) return OLDFX.down(c, o, t); const fem = f ?? Math.random() < .5; if (take == null) take = fem ? (NEWFX._fTurn = !NEWFX._fTurn) ? 18 : 19 : 0; const k = (fem ? 'ooff' : 'oofm') + take;   /* approved: the man take A (oofm0); the woman takes S and T (ooff18, ooff19) in turn */ sfx(c, o, t, k, .6 * ({ oofm1: 1.6, ooff0: 1.6, ooff2: 1.8, ooff3: 1.1, ooff4: 1, ooff5: .8, ooff6: .75, ooff7: .85, ooff8: 1.05, ooff9: 1.15, ooff10: .72, ooff11: 2.6, ooff12: 2.5, ooff13: 1.6, ooff14: 1.6, ooff15: 1.7, ooff16: 1.6, ooff17: 1.6, ooff18: 1.6, ooff19: 1.3 }[k] || 1), .97 + Math.random() * .06); sfx(c, o, t + .2, 'woodL' + rnd3(), .3, .55); thud(c, o, t + .2, 70, .22, .25); },   /* a short oof or ugh, and the fall */
    down_f: (c, o, t) => NEWFX.down(c, o, t, true),
    down_m: (c, o, t) => NEWFX.down(c, o, t, false),
    down_f0: (c, o, t) => NEWFX.down(c, o, t, true, 0), down_f1: (c, o, t) => NEWFX.down(c, o, t, true, 1), down_m0: (c, o, t) => NEWFX.down(c, o, t, false, 0), down_m1: (c, o, t) => NEWFX.down(c, o, t, false, 1), down_f2: (c, o, t) => NEWFX.down(c, o, t, true, 2), down_f3: (c, o, t) => NEWFX.down(c, o, t, true, 3), down_f4: (c, o, t) => NEWFX.down(c, o, t, true, 4), down_f5: (c, o, t) => NEWFX.down(c, o, t, true, 5), down_f6: (c, o, t) => NEWFX.down(c, o, t, true, 6), down_f7: (c, o, t) => NEWFX.down(c, o, t, true, 7), down_f8: (c, o, t) => NEWFX.down(c, o, t, true, 8), down_f9: (c, o, t) => NEWFX.down(c, o, t, true, 9), down_f10: (c, o, t) => NEWFX.down(c, o, t, true, 10), down_f11: (c, o, t) => NEWFX.down(c, o, t, true, 11), down_f12: (c, o, t) => NEWFX.down(c, o, t, true, 12), down_f13: (c, o, t) => NEWFX.down(c, o, t, true, 13), down_f14: (c, o, t) => NEWFX.down(c, o, t, true, 14), down_f15: (c, o, t) => NEWFX.down(c, o, t, true, 15), down_f16: (c, o, t) => NEWFX.down(c, o, t, true, 16), down_f17: (c, o, t) => NEWFX.down(c, o, t, true, 17), down_f18: (c, o, t) => NEWFX.down(c, o, t, true, 18), down_f19: (c, o, t) => NEWFX.down(c, o, t, true, 19),
    groan: (c, o, t) => { if (!sfx(c, o, t, 'zgroan' + Math.floor(Math.random() * 7), .7, .8 + Math.random() * .12)) OLDFX.groan(c, o, t); },   /* recorded moans and growls, slowed so they drag on */
    boss: (c, o, t) => { sfx(c, o, t, 'zgroan6', .8, .55); sfx(c, o, t + .05, 'zgroan4', .55, .5); formant(c, o, t, 52, 2, .18, [[290, 4, 1], [680, 5, .7], [1500, 7, .2]], 38, 4.5); noise(c, o, t + .1, 1.4, .12, 220, .5, 'lowpass'); if (!samp(c, o, t, 'timp', N(-12), .5, 2)) thud(c, o, t, 45, .4, .8); },   /* a huge zombie roar (recorded growls slowed down) over a timpani hit */
    radio: (c, o, t, beeps = true) => {   /* radio static with the signal pulsing through it: A little beeps between bursts, B the static itself throbbing */
      const d = 2.3, n = c.createBufferSource(); n.buffer = noiseBuf(c, d + .1); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = .5; const g = c.createGain();
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12, t + .08);
      if (beeps) { for (let k = 1; k < 18; k++) g.gain.linearRampToValueAtTime(.05 + Math.random() * .07, t + k * .12); [.45, .95, 1.45].forEach((dt) => { g.gain.setValueAtTime(.05, t + dt - .02); g.gain.linearRampToValueAtTime(.015, t + dt + .02); g.gain.linearRampToValueAtTime(.015, t + dt + .16); g.gain.linearRampToValueAtTime(.07, t + dt + .22); tone(c, o, t + dt, 1150, .07, 'sine', .05, null, .004); tone(c, o, t + dt + .1, 1150, .07, 'sine', .05, null, .004); }); }
      else for (let k = 1; k < 23; k++) g.gain.linearRampToValueAtTime(k % 2 ? .13 : .03, t + k * .1);
      g.gain.linearRampToValueAtTime(.0001, t + d); n.connect(bp); bp.connect(g); g.connect(o); n.start(t); n.stop(t + d + .1);
      for (let i = 0; i < 22; i++) noise(c, o, t + Math.random() * (d - .1), .008 + Math.random() * .02, .1, 2500 + Math.random() * 3000, 2);
      tone(c, o, t + .3, 1300, 1.4, 'sine', .01, 700);
    },
    radio_b: (c, o, t) => NEWFX.radio(c, o, t, false),
    radio_c: (c, o, t, tone2 = false) => {   /* a steady bed of static with pulses rising out of it (D: a faint tone inside each pulse) */
      const d = 2.4, bed = c.createBufferSource(); bed.buffer = noiseBuf(c, d + .1); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = .5; const g = c.createGain();
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.065, t + .1); g.gain.setValueAtTime(.065, t + d - .3); g.gain.linearRampToValueAtTime(.0001, t + d); bed.connect(bp); bp.connect(g); g.connect(o); bed.start(t); bed.stop(t + d + .1);
      for (let k = 0; k < 5; k++) { const pt = t + .3 + k * .4; noise(c, o, pt, .13, .11, 1700, .9); if (tone2) tone(c, o, pt + .01, 880, .11, 'sine', .028, null, .01); }
      for (let i = 0; i < 18; i++) noise(c, o, t + Math.random() * (d - .1), .008 + Math.random() * .02, .09, 2500 + Math.random() * 3000, 2);
    },
    radio_d: (c, o, t) => NEWFX.radio_c(c, o, t, true),
    caralarm: (c, o, t) => {   /* a real car alarm's cycle through its little horn speaker: rising whoops, a fast warble, then hi-lo */
      const sp = c.createBiquadFilter(); sp.type = 'bandpass'; sp.frequency.value = 2000; sp.Q.value = .7; const ws = c.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(3 * x); } ws.curve = cv; ws.connect(sp); sp.connect(o);
      const sweep = (t0, f0, f1, d, v = .05) => { const os = c.createOscillator(), g = c.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f0, t0); os.frequency.exponentialRampToValueAtTime(f1, t0 + d); g.gain.setValueAtTime(v, t0); g.gain.setValueAtTime(v, t0 + d - .01); g.gain.linearRampToValueAtTime(0, t0 + d); os.connect(g); g.connect(ws); os.start(t0); os.stop(t0 + d + .02); };
      for (let i = 0; i < 3; i++) sweep(t + i * .4, 650, 1600, .38);
      for (let i = 0; i < 12; i++) sweep(t + 1.2 + i * .08, i % 2 ? 1500 : 1100, i % 2 ? 1500 : 1100, .08);
      for (let i = 0; i < 4; i++) sweep(t + 2.2 + i * .3, i % 2 ? 950 : 1250, i % 2 ? 950 : 1250, .3);
      swell(c, o, t + .2, 3.2, .015, 1500, 600, .3);
    },
    /* round 9 (owner, 21 Nov): zombie sounds. The Screamer's shriek, the Gatling Boss's gun, the Digger tunnelling */
    scream_a: (c, o, t) => { if (!sfx(c, o, t, 'zscream0', .8, .92)) return OLDFX.alarm(c, o, t); sfx(c, o, t + .12, 'zscream0', .25, .7); },   /* a recorded creature screech, a lower echo under it */
    scream_b: (c, o, t) => { if (!sfx(c, o, t, 'zscream1', .8, .9)) return OLDFX.alarm(c, o, t); sfx(c, o, t + .12, 'zscream1', .25, .68); },
    scream_c: (c, o, t) => {   /* both screeches together, slowed into one long shriek, a howl underneath, a ringing tail */
      if (!sfx(c, o, t, 'zscream0', .6, .8)) return OLDFX.alarm(c, o, t); sfx(c, o, t + .04, 'zscream1', .5, .74); sfx(c, o, t + .1, 'zhowl0', .45, .62);
      [.35, .7].forEach((dt, i) => sfx(c, o, t + dt, 'zscream0', .14 / (i + 1), .78 - i * .04)); swell(c, o, t, 1.6, .03, 3200, 1200, .05);
    },
    gatling_a: (c, o, t) => {   /* made like the approved guns: the barrels spin up with a whine, a fast burst of 20 rounds, then spin down */
      const sp = (t0, f0, f1, d, v) => { const os = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f0, t0); os.frequency.linearRampToValueAtTime(f1, t0 + d); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2; g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + .1); g.gain.setValueAtTime(v, t0 + d - .12); g.gain.linearRampToValueAtTime(.0001, t0 + d); os.connect(bp); bp.connect(g); g.connect(o); os.start(t0); os.stop(t0 + d + .05); };
      sp(t, 60, 220, .45, .05); sp(t + .45, 220, 220, 1.3, .04); sp(t + 1.75, 220, 50, .6, .05);
      const G = { crack: 3000, blast: .03, thump: 120, tail: .12, echo: .06, size: .55 };
      for (let i = 0; i < 20; i++) gun(c, o, t + .45 + i * .065 + (Math.random() - .5) * .006, { ...G, size: G.size * (.85 + Math.random() * .3) });
      swell(c, o, t + 1.7, 1.2, .05, 600, 90, .05);   /* the roll of the burst down the valley */
    },
    gatling_b: (c, o, t) => {   /* from a recorded small rifle shot, fired 20 times fast over a motor whir, then the barrels run down */
      if (!SFXB.gunsm0) return NEWFX.gatling_a(c, o, t);
      sfx(c, o, t, 'motor0', .35, 1.6); sfx(c, o, t + .3, 'motor0', .3, 2.1);
      for (let i = 0; i < 20; i++) sfx(c, o, t + .4 + i * .065, 'gunsm' + (i % 2), .45 * (.85 + Math.random() * .3), 1.05 + (Math.random() - .5) * .1);
      sfx(c, o, t + 1.7, 'motor0', .25, 1.2); swell(c, o, t + 1.7, 1.2, .05, 600, 90, .05);
    },
    dig_a: (c, o, t) => {   /* under the ground: muffled scrapes and dirt falling, coming closer, then breaking through */
      if (!SFXB.digg0) return; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(o);
      for (let i = 0; i < 6; i++) { const tt = t + i * .42 + Math.random() * .05; sfx(c, lp, tt, 'digg' + (i % 2), .5 + i * .1, .75); sfx(c, lp, tt + .16, 'dugg' + (i % 3), .3 + i * .06, .7); }
      thud(c, o, t + 2.6, 60, .3, .3); sfx(c, o, t + 2.6, 'dugg1', .7, .8);
    },
    dig_b: (c, o, t) => {   /* close by: scoops into gravel and the dirt thrown aside */
      if (!SFXB.digg0) return;
      for (let i = 0; i < 4; i++) { const tt = t + i * .55 + Math.random() * .05; sfx(c, o, tt, 'digg' + (i % 2), .7, .9); sfx(c, o, tt + .22, 'dugg' + (i % 3), .45, .95); }
    },
    woof: (c, o, t) => { if (!sfx(c, o, t, 'dog0', .8, 1)) OLDFX.woof(c, o, t); },   /* a real dog barking */
    breach: (c, o, t) => { if (!SFXB.rockb0) return OLDFX.breach(c, o, t); thud(c, o, t, 55, .4, .5); sfx(c, o, t, 'rockb' + rnd3(), .6, .8); sfx(c, o, t + .08, 'woodL' + rnd3(), .3, .5); [.18, .34, .55, .8].forEach((dt, i) => sfx(c, o, t + dt, 'rockf' + rnd3(), .5 - i * .08, .85 + Math.random() * .2)); noise(c, o, t + .1, 1.1, .08, 900, .5, 'lowpass', 120); },   /* a wall crumbling: cracking, then rubble falling */
  };
  const NFXV = { scream_a: .17, scream_b: .17, scream_c: .15, gatling_a: 1, gatling_b: .17, dig_a: .3, dig_b: .3, chime: 4.5, reward_a: 2.2, reward_b: 2.2, reward_c: 2.2, coin: 4.5, rankup: 1.7, event: 1.8, night: 3.7, dawn: .58, alarm: 2, boss: .31, down: .175, hurt: 2.2, breach: .8, caralarm: .4, woof: .22, groan: .17, radio: .4, radio_c: .6 };   /* level each new sound to sit near the old one */
  for (const [k, f] of Object.entries(NEWFX)) if (NFXV[k]) NEWFX[k] = (c, o, t, ...r) => { const g = c.createGain(); g.gain.value = NFXV[k]; g.connect(o); f(c, g, t, ...r); };
  /* Effects switched over to the remake, one group per build (Music chat; owner-approved in the sound review, 18-21 Nov) */
  const NEW_LIVE = { click: 'click', chime: 'chime', reward: 'reward_a', coin: 'coin', rankup: 'rankup', event: 'event', rescued: 'rescued',   /* 3D.353: menu and reward sounds */
    night: 'night', dawn: 'dawn', alarm: 'alarm', radio: 'radio_c', caralarm: 'caralarm', woof: 'woof',   /* 3D.355: the clock, warnings, the radio and the town's animals */
    hit: 'hit', hurt: 'hurt', kill: 'kill', groan: 'groan', boss: 'boss', breach: 'breach', down_f: 'down_f', down_m: 'down_m', scream: 'scream_a', gatling: 'gatling_b', dig: 'dig_b' };   /* 3D.357: fights, the dead, and the Screamer's and the Gatling Boss's own sounds; the Digger's scoops (take B, review round 9) with the Digger */
  const NEW_KEYS = ['down_f', 'down_m', 'scream', 'gatling', 'dig'];   /* effects that only the remake has (no old version) */
  for (const [k, n] of Object.entries(NEW_LIVE)) FX[k] = NEWFX[n];
  /* ---- 28 Dec: the effects Sik Fai picked on the listening page ("New sound effects"). Before, one knock ('hit') stood for every weapon, wall, trap and gate, and
     one alarm bell for every warning. Mostly recordings (assets/audio/sfx, CREDITS.txt). A phone's speaker plays next to nothing under 300 Hz, so eq() holds that part
     back and lifts what it can play. Until the recordings have loaded (or if they can't), the old sound plays instead (OLD_FOR). ---- */
  const rr = (n) => Math.floor(Math.random() * n), jit = (a) => 1 + (Math.random() - .5) * a;
  const volTo = (c, o, v) => { const g = c.createGain(); g.gain.value = v; g.connect(o); return g; };
  const eq = (c, o, v, lo, hi) => { const a = c.createBiquadFilter(), b = c.createBiquadFilter(); a.type = 'lowshelf'; a.frequency.value = 220; a.gain.value = lo; b.type = 'peaking'; b.frequency.value = 1700; b.Q.value = .5; b.gain.value = hi; a.connect(b); b.connect(o); return volTo(c, a, v); };
  const panTo = (c, o, v, pan, lp) => { let d = o; if (c.createStereoPanner) { d = c.createStereoPanner(); d.pan.value = pan; d.connect(o); } if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.connect(d); d = f; } return volTo(c, d, v); };
  const snip = (c, o, t, k, v, d, rate = 1) => { const b = SFXB[k]; if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); s.connect(g); g.connect(o); s.start(t, 0, d * rate + .05); };   /* the first d seconds of a recording */
  const door = (c, o, t) => { sfx(c, o, t, 'dclose3', .18, 1.05); sfx(c, o, t + .01, 'plate2', .06, .7); };   /* a car door */
  const PICKED = {
    hit_blunt: (c, o, t) => { sfx(c, o, t, 'punchH' + rr(5), .2, jit(.2)); sfx(c, o, t, 'woodH' + rr(3), .16, .75 * jit(.15)); },
    hit_fist: (c, o, t) => { sfx(c, o, t, 'punchM' + rr(5), .22, jit(.2)); },
    hit_blade: (c, o, t) => { sfx(c, o, t, 'knife' + rr(2), .07, 1.15 * jit(.15)); sfx(c, o, t + .05, 'squish' + rr(5), .06, .75 * jit(.2)); sfx(c, o, t + .04, 'punchM' + rr(5), .1, 1.1 * jit(.1)); },
    hit_axe: (c, o, t) => { sfx(c, o, t, 'punchH' + rr(5), .2, .85 * jit(.1)); sfx(c, o, t, 'chopf' + rr(3), .12, .75 * jit(.15)); sfx(c, o, t + .03, 'squish' + rr(5), .035, .7); },
    hit_metal: (c, o, t) => { sfx(c, o, t, 'punchH' + rr(5), .18, jit(.15)); sfx(c, o, t, 'metalH' + rr(5), .05, .6 * jit(.12)); },
    wall_wood: (c, o, t) => { sfx(c, o, t, 'plank' + rr(5), .2, .85 * jit(.2)); sfx(c, o, t + .02, 'woodL' + rr(3), .1, .7 * jit(.2)); if (Math.random() < .3) sfx(c, o, t + .08, 'creak' + rr(3), .02, .7 * jit(.2)); },
    wall_metal: (c, o, t) => { sfx(c, o, t, 'plate' + rr(5), .16, 1.1 * jit(.2)); sfx(c, o, t + .01, 'chain' + (1 + rr(3)), .05, .8 * jit(.2)); },
    wall_stone: (c, o, t) => { sfx(c, o, t, 'mining' + rr(5), .2, .9 * jit(.2)); sfx(c, o, t + .06, 'rockf' + rr(3), .05, 1.3 * jit(.2)); },
    rotburst: (c, o, t) => {   /* the swelling (ROT_FUSE, a second) is rotswell */
      tone(c, o, t, 95, .35, 'sine', .25, 38, .003); sfx(c, o, t, 'punchH2', .25, .7); [0, .05, .11, .2, .32].forEach((d, i) => sfx(c, o, t + d, 'squish' + i, .13 - i * .018, .62 * jit(.2))); sfx(c, o, t + .02, 'splash0', .09, .8); swell(c, o, t, .7, .1, 800, 120, .01); [.4, .55, .75].forEach((d) => sfx(c, o, t + d, 'squish' + rr(5), .025, 1.3 * jit(.3))); },
    rotswell: (c, o, t) => { snip(c, o, t, 'bub', .06, .85, .75); tone(c, o, t, 70, .95, 'sine', .05, 130, .3); },
    trap_log: (c, o, t) => { noise(c, o, t, .32, .07, 300, 1.5, 'bandpass', 900); sfx(c, o, t, 'creak1', .025, .7); sfx(c, o, t + .28, 'plank4', .3, .6); sfx(c, o, t + .28, 'punchH1', .28, .75); [.07, .14, .23].forEach((d) => sfx(c, o, t + .3 + d, 'punchM' + rr(5), .1, .9 * jit(.2))); },
    trap_spikes: (c, o, t) => { sfx(c, o, t, 'knife1', .05, 1.4); sfx(c, o, t + .02, 'metalH' + rr(5), .02, .9); sfx(c, o, t + .05, 'squish' + rr(5), .08, .7 * jit(.2)); },
    fence_zap: (c, o, t) => { snip(c, o, t, 'elec' + rr(2), .14, .32, 1.1); for (let i = 0; i < 4; i++) tone(c, o, t + i * .05, 100, .045, 'sawtooth', .05); sfx(c, o, t, 'chain' + (1 + rr(3)), .03, 1); },
    gate_open: (c, o, t) => { sfx(c, o, t, 'latch0', .05, .9); sfx(c, o, t + .1, 'creak1', .06, .75); sfx(c, o, t + .35, 'dopen1', .1, .8); },
    door_open: (c, o, t) => { sfx(c, o, t, 'latch0', .05, .9); sfx(c, o, t + .1, 'creak1', .06, .75); sfx(c, o, t + .35, 'dopen1', .1, .8); },   /* a stronghold's doors: the same, but each one is heard */
    gate_shut: (c, o, t) => { sfx(c, o, t, 'creak2', .03, 1.1); sfx(c, o, t + .3, 'dclose3', .2, .75); sfx(c, o, t + .34, 'plank0', .15, .8); sfx(c, o, t + .52, 'latch0', .07, .8); },
    gate_push: (c, o, t) => { sfx(c, o, t, 'creak2', .1, .55); sfx(c, o, t + .7, 'plank4', .3, .6); sfx(c, o, t + .72, 'metalH3', .05, .5); sfx(c, o, t + .9, 'plank1', .2, .7); sfx(c, o, t + .75, 'rockf0', .08, .9); },
    get_food: (c, o, t) => { sfx(c, o, t, 'leaf0', .035, 1.2); sfx(c, o, t + .12, 'cloth1', .05, 1.1); samp(c, o, t + .16, 'glk', N(27), .5, .7); },
    get_water: (c, o, t) => { sfx(c, o, t, 'pour0', .07, 1.1); samp(c, o, t + .22, 'glk', N(31), .5, .7); },
    get_scrap: (c, o, t) => { sfx(c, o, t, 'pot2', .06, 1.1); sfx(c, o, t + .1, 'chain2', .03, 1); samp(c, o, t + .18, 'glk', N(24), .5, .7); },
    get_wood: (c, o, t) => { sfx(c, o, t, 'woodM0', .1, .9); sfx(c, o, t + .09, 'woodM1', .1, 1.05); samp(c, o, t + .18, 'glk', N(22), .5, .7); },
    alarm_fire: (c, o, t) => { for (let i = 0; i < 12; i++) sfx(c, o, t + i * .105, 'bell2', .1 * (i % 2 ? .8 : 1), i % 2 ? .82 : .8); snip(c, o, t + .2, 'fire0', .25, 2.2, 1.1); },
    alarm_break: (c, o, t) => { [0, .42].forEach((d) => { sfx(c, o, t + d, 'plank4', .26, .75); sfx(c, o, t + d, 'dclose3', .12, .8); }); const b = t + .85; sfx(c, o, b, 'plank2', .3, .6); sfx(c, o, b, 'glassH1', .08, .8); [.03, .08, .15, .24].forEach((d) => sfx(c, o, b + d, 'glassL' + rr(5), .035, jit(.4))); sfx(c, o, b + .35, 'zgroan3', .14, .95); },
    alarm_spot: (c, o, t) => { samp(c, o, t, 'timp', N(-9), .45, .9); samp(c, o, t, 'pz', N(3), .8, .4); samp(c, o, t + .09, 'pz', N(9), .9, .8); samp(c, o, t + .1, 'str', N(9), .09, .9, 0, .02, .4); samp(c, o, t + .1, 'str', N(3), .09, .9, 0, .02, .4); },
    /* the second round of picks: the feeling of a fight, bombs, the phone, everything that drives, Helix's soldiers, the catapult, the heap at the wall */
    hurt: (c, o, t) => { sfx(c, o, t, 'punchM' + rr(5), .18, jit(.25)); sfx(c, o, t + .01, 'cloth' + rr(4), .05, 1.2 * jit(.3)); if (Math.random() < .4) sfx(c, o, t + .02, 'squish' + rr(5), .03, .8 * jit(.2)); },
    pop: (c, o, t) => [[0, 27], [.13, 34]].forEach(([d, n], i) => { samp(c, o, t + d, 'vibes', N(n), 1, 1.5); tone(c, o, t + d, N(n) * 2, .3 + i * .15, 'triangle', .07, null, .003); }),   /* a message on the phone: two clear notes */
    molotov: (c, o, t) => {   /* the bottle breaks, then the fuel catches */
      sfx(c, o, t, 'smash2', .34, jit(.08)); sfx(c, o, t + .015, 'smash3', .2, 1.12); sfx(c, o, t + .11, 'smash1', .11, 1.2);
      noise(c, o, t + .2, .75, .3, 380, .6, 'lowpass', 1900); noise(c, o, t + .24, .5, .11, 1500, .8, 'bandpass', 600); snip(c, o, t + .3, 'fire0', .4, 2.5); [.5, .8, 1.15, 1.6, 2.1].forEach((d) => noise(c, o, t + d * jit(.1), .02, .1, 3400, 1, 'highpass')); },
    blast: (c, o, t) => { sfx(c, o, t, 'tnt', .26, .92 * jit(.06)); sfx(c, o, t + .02, 'tnt', .12, .55); tone(c, o, t, 68, .7, 'sine', .25, 28, .004); swell(c, o, t + .15, 1.8, .05, 600, 70, .08); [.45, .62, .85, 1.1, 1.45].forEach((d, i) => sfx(c, o, t + d, 'dugg' + i % 3, .09 - i * .013, .8 * jit(.3))); },   /* and the dirt coming down */
    thunder: (c, o, t) => { sfx(c, o, t, 'thFar', .75, 1.15); },
    truck_start: (c, o, t) => { door(c, o, t); const e = eq(c, o, .9, -9, 7); for (let i = 0; i < 5; i++) { noise(c, e, t + .5 + i * .15, .11, .16, 420, 2, 'bandpass', 330); tone(c, e, t + .5 + i * .15, 74, .1, 'sawtooth', .07, 58); } sfx(c, e, t + 1.28, 'carst', .13, .72); },
    car_start: (c, o, t) => { door(c, o, t); const e = eq(c, o, .9, -9, 7); for (let i = 0; i < 4; i++) { noise(c, e, t + .5 + i * .12, .09, .12, 700, 2, 'bandpass', 520); tone(c, e, t + .5 + i * .12, 110, .08, 'sawtooth', .05, 90); } sfx(c, e, t + 1, 'carst', .16, 1); },
    moto_start: (c, o, t) => { sfx(c, o, t, 'latch0', .12, .8); for (let i = 0; i < 2; i++) { noise(c, o, t + .25 + i * .3, .12, .14, 520, 2, 'bandpass', 380); sfx(c, o, t + .25 + i * .3, 'punchM' + rr(5), .06, .7); } sfx(c, o, t + .8, 'carst', .14, 1.45); },   /* the stand, two kicks, and it catches */
    moto_home: (c, o, t) => { snip(c, o, t, 'skid', .03, .35, 1.2); sfx(c, o, t + .75, 'latch0', .12, .75); sfx(c, o, t + .82, 'plate1', .04, 1.3); },   /* brakes, and the stand */
    truck_stop: (c, o, t) => { snip(c, o, t, 'skid', .05, .8, .8); noise(c, o, t + .7, .5, .1, 3200, .7, 'highpass', 5200); door(c, o, t + 1.4); door(c, o, t + 1.7); },   /* tyres, the air brake, two doors */
    veh_home: (c, o, t) => { noise(c, o, t, .5, .1, 3200, .7, 'highpass', 5200); door(c, o, t + .9); },
    ram: (c, o, t) => { sfx(c, o, t, 'plate' + rr(5), .16, .62 * jit(.15)); sfx(c, o, t, 'punchH' + rr(5), .24, .7 * jit(.15)); sfx(c, o, t + .05, 'squish' + rr(5), .06, .75 * jit(.2)); if (Math.random() < .5) sfx(c, o, t + .16, 'punchM' + rr(5), .12, .8); },
    wreck: (c, o, t) => {   /* the crash, bits coming off, steam, the engine giving up */
      sfx(c, o, t, 'crash1', .3, .9); sfx(c, o, t + .05, 'metalH1', .09, .4); sfx(c, o, t + .18, 'smash3', .12, 1); [.75, 1, 1.4].forEach((d, i) => sfx(c, o, t + d, 'plate' + i, .06, .9 + i * .2)); noise(c, o, t + .6, 2.6, .022, 5200, .6, 'highpass', 2600);
      [0, .22, .5, .62, .98].forEach((d, i) => { const q = t + 1 + d; if (AMBB.trkRun) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = AMBB.trkRun; s.playbackRate.value = .7 - i * .06; g.gain.setValueAtTime(.16, q); g.gain.setValueAtTime(.16, q + .09); g.gain.linearRampToValueAtTime(0, q + .15); s.connect(g); g.connect(o); s.start(q); s.stop(q + .16); } noise(c, o, q, .06, .1, 500, 1, 'bandpass', 200); }); },
    garage: (c, o, t) => { snip(c, o, t, 'wrench1', .22, 1.5); snip(c, o, t + 1.8, 'drill1', .11, 1.2); [3.2, 3.6, 4].forEach((d) => sfx(c, o, t + d, 'metalH' + rr(5), .13, .8 * jit(.1))); },
    boots: (c, o, t) => { for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { const q = t + .06 + i * .5 + (Math.random() + Math.random() - 1) * .055, g = panTo(c, o, 1, (k - 3) * .16, 0); sfx(c, g, q, 'step' + rr(5), .17, .72 * jit(.22)); if (k < 2) sfx(c, g, q + .03, 'dugg' + rr(3), .012, 1.1 * jit(.2)); } },   /* seven soldiers, nearly in step, for two seconds */
    radio_talk: (c, o, t) => {   /* a soldier's radio: no words to make out */
      noise(c, o, t, .04, .2, 2400, 1, 'highpass'); snip(c, o, t, 'static', .06, .5); let q = t + .12;
      for (let i = 0; i < 9; i++) { const L = .07 + Math.random() * .09, f = 118 * jit(.25), s = c.createOscillator(), g = c.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f, q); s.frequency.linearRampToValueAtTime(f * .9, q + L); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(.3, q + .015); g.gain.linearRampToValueAtTime(0, q + L);
        for (const [F, Q] of [[[520, 640, 760, 430], 4], [[1300, 1750, 2100, 1100], 5]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = F[rr(4)]; b.Q.value = Q; s.connect(b); b.connect(g); } g.connect(o); s.start(q); s.stop(q + L + .01); q += L + (Math.random() < .25 ? .12 : .02); }
      noise(c, o, q + .05, .13, .13, 2200, 1, 'highpass'); },
    door_ram: (c, o, t) => { sfx(c, o, t, 'plank4', .3, .7 * jit(.08)); sfx(c, o, t, 'dclose3', .22, .7); sfx(c, o, t + .02, 'metalH' + rr(5), .04, .6); },
    door_break: (c, o, t) => { PICKED.door_ram(c, o, t); sfx(c, o, t + .02, 'plank2', .32, .55); [.08, .16, .3, .5].forEach((d, i) => sfx(c, o, t + d, 'woodL' + i % 3, .16 - i * .03, .7 * jit(.2))); },
    cata_pull: (c, o, t) => { [0, .16, .3, .43, .55, .66, .76].forEach((d, i) => sfx(c, o, t + d, 'woodM' + i % 2, .035, 1.5 + i * .05)); sfx(c, o, t + .05, 'creak1', .09, .6); sfx(c, o, t + .5, 'creak2', .07, .7); },
    cata_loose: (c, o, t) => { sfx(c, o, t, 'latch0', .12, .7); sfx(c, o, t + .02, 'whof', .16, .62); sfx(c, o, t + .1, 'plank4', .34, .5); sfx(c, o, t + .1, 'woodH1', .2, .5); sfx(c, o, t + .2, 'creak2', .05, .5); [.27, .4].forEach((d, i) => sfx(c, o, t + d, 'woodL1', .08 - i * .03, .55)); snip(c, o, t + .16, 'whoo', .07, .7, .8); },
    barrel_land: (c, o, t) => { sfx(c, o, t, 'plank0', .3, .62); sfx(c, o, t, 'plate1', .1, .7); sfx(c, o, t, 'punchH0', .2, .6); sfx(c, o, t + .17, 'plank3', .12, .75); },
    barrel_roll: (c, o, t) => { for (let q = 0, g = .085; q < .9; q += g, g *= 1.03) { sfx(c, o, t + q, 'woodL' + rr(3), .08, .55 * jit(.15)); sfx(c, o, t + q + g * .5, 'dugg' + rr(3), .03, .7 * jit(.2)); } },   /* nine tenths of a second of rolling: played again while it rolls */
    barrel_hit: (c, o, t) => { sfx(c, o, t, 'plank' + rr(5), .17, .8 * jit(.2)); sfx(c, o, t, 'punchM' + rr(5), .2, .85 * jit(.2)); if (Math.random() < .4) sfx(c, o, t + .05, 'squish' + rr(5), .035, .8); },
    fuse: (c, o, t) => { snip(c, o, t, 'fuse', .1, .35, 1.1); },
    heap_climb: (c, o, t) => { [0, .2, .33, .55].forEach((d, i) => { sfx(c, o, t + d * jit(.15), 'cloth' + rr(4), .09, .8 * jit(.2)); if (i % 2) sfx(c, o, t + d, 'squish' + rr(5), .025, .6 * jit(.2)); else sfx(c, o, t + d + .04, 'punchM' + rr(5), .06, .65 * jit(.2)); }); },
    heap_fall: (c, o, t) => { swell(c, o, t, .7, .06, 700, 160, .08); for (let i = 0; i < 9; i++) { const d = .02 + i * .085 * jit(.5), g = 1 - i * .07; sfx(c, o, t + d, 'punchH' + rr(5), .15 * g, .6 * jit(.2)); sfx(c, o, t + d + .02, 'cloth' + rr(4), .08 * g, .7 * jit(.2)); if (i % 3 === 0) sfx(c, o, t + d, 'squish' + rr(5), .05 * g, .55); } },
    horn: (c, o, t) => { FX.caralarm(c, volTo(c, o, .6), t); },
    /* 2 Jan (Sik Fai: "screaming ah sound of the other players ... some zombie sounds", "crackling"): the camp when the dead get in, and hands going through a crate */
    shriek: (c, o, t) => { sfx(c, o, t, 'shriek0', .3, jit(.14)); }, yell: (c, o, t) => { sfx(c, o, t, 'shriek0', .36, .64 * jit(.1)); }, gasp: (c, o, t) => { sfx(c, o, t, 'gasp0', .3, jit(.1)); },
    growl: (c, o, t) => { sfx(c, o, t, 'zgroan' + (4 + rr(3)), .42, .85 * jit(.16)); },
    rummage: (c, o, t) => { for (let i = 0; i < 4; i++) { const u = t + i * .22 * jit(.3); sfx(c, o, u, 'cloth' + rr(4), .1, .9 * jit(.2)); if (i % 2) sfx(c, o, u + .07, 'woodL' + rr(3), .09, 1.1 * jit(.25)); } if (Math.random() < .5) sfx(c, o, t + .5, 'pot2', .05, jit(.2)); },
  };
  const PICK_EQ = { hit_blunt: [1, -7, 11], hit_fist: [1, -5, 9], hit_metal: [1.2, -6, 9], hit_blade: [1.3, -2, 4], hit_axe: [1, -5, 5], wall_wood: [1, -5, 9], wall_metal: [1.2, -3, 6], wall_stone: [1.1, -8, 13], trap_log: [1, -5, 11], gate_push: [1, -3, 5], gate_shut: [1, -3, 5], alarm_break: [1, -4, 7], rotburst: [1, -3, 3], rotswell: [1, -3, 3], alarm_spot: [.7, 0, 0],
    hurt: [1, -5, 9], pop: [1.7, 0, 0], molotov: [1, -3, 4], blast: [1, -4, 6], thunder: [1, -5, 9], ram: [1, -5, 8], wreck: [1, -4, 6], boots: [.7, -2, 6], radio_talk: [.8, -14, 6], door_ram: [1, -5, 7], door_break: [1, -5, 7], cata_loose: [1, -4, 6], barrel_land: [1, -5, 8], barrel_roll: [1, -2, 5], barrel_hit: [1, -5, 9], heap_climb: [1, -3, 6], heap_fall: [1, -4, 7] };   /* level, low part, phone part (dB) */
  const OLD_FOR = { rotburst: 'alarm', gate_push: 'breach', get_food: 'reward', get_water: 'reward', get_scrap: 'reward', get_wood: 'reward', alarm_fire: 'alarm', alarm_break: 'alarm', alarm_spot: 'alarm', hurt: 'hurt', pop: 'ping', wreck: 'breach', door_break: 'breach', truck_stop: 'chime', horn: 'caralarm', cata_pull: 'chop', cata_loose: 'chop', heap_fall: 'chop' };   /* the rest: 'hit' */
  const NO_OLD = ['thunder', 'truck_start', 'car_start', 'moto_start', 'moto_home', 'veh_home', 'garage', 'boots', 'radio_talk', 'barrel_roll', 'fuse', 'heap_climb', 'shriek', 'yell', 'gasp', 'growl', 'rummage'];   /* silent before: silent until they have loaded */
  for (const [k, f] of Object.entries(PICKED)) { const old = NO_OLD.includes(k) ? null : FX[OLD_FOR[k] || 'hit'], q = PICK_EQ[k]; FX[k] = (c, o, t) => { if (!SFXB.punchH0 || !SFXB.tnt) { if (old) old(c, o, t); return; } f(c, q ? eq(c, o, ...q) : o, t); }; }
  Object.assign(GAP, { hit_blunt: 90, hit_fist: 90, hit_blade: 90, hit_axe: 90, hit_metal: 90, wall_wood: 160, wall_metal: 160, wall_stone: 160, trap_log: 300, trap_spikes: 160, fence_zap: 260, gate_open: 5000, gate_shut: 900, gate_push: 1500, get_food: 300, get_water: 300, get_scrap: 300, get_wood: 300, rotburst: 200, rotswell: 700, alarm_fire: 3000, alarm_break: 3000, alarm_spot: 3000,
    hurt: 110, pop: 200, molotov: 200, blast: 150, thunder: 9000, truck_start: 1500, car_start: 1500, moto_start: 1500, moto_home: 1500, truck_stop: 1500, veh_home: 1500, ram: 90, wreck: 1200, garage: 6000, boots: 1900, radio_talk: 4000, door_ram: 300, door_break: 800, door_open: 350, cata_pull: 500, cata_loose: 300, barrel_land: 200, barrel_roll: 850, barrel_hit: 90, fuse: 320, heap_climb: 450, heap_fall: 700, horn: 3400, shriek: 600, yell: 600, gasp: 500, growl: 450, rummage: 500 });
  /* guns: the approved shot, lifted above the fight music, with a recorded gunshot under it (his pick: B). [recording, its speed, seconds, level] */
  const GUN_REC = { shot_pistol: ['gunB', 1.25, .28, 2.6], shot_smg: ['gunB', 1.45, .16, 3], shot_magnum: ['gunC', .9, .45, 2.3], shot_auto: ['gunC', 1.15, .25, 2.6], shot_shotgun: ['gunA', .72, .7, 1.6], shot_rifle: ['gunA', .85, .8, 2.4] };
  for (const [k, [rec, rate, d, up]] of Object.entries(GUN_REC)) FX[k] = (c, o, t) => { gun(c, eq(c, o, up * .8, -9, 5), t, GUNS[k]); snip(c, o, t, rec, .11 * up * GUNS[k].size, d, rate * jit(.06)); if (d > .6) swell(c, o, t + .1, 1.4, .02 * up, 900, 90, .05); };
  for (const [k, v] of [['chop', .55], ['ping', .6]]) { const f = FX[k]; FX[k] = (c, o, t) => f(c, volTo(c, o, v), t); }   /* these two were the loudest effects of all */
  /* ---- the background of a place, under the music: 'day', 'night' (with far-off groans), 'hold' (inside a stronghold: drips, a door somewhere), 'fire' (a scene at a campfire), 'wind' (winter), 'rain' and 'storm'
     (heavy rain: with far-off thunder); no birds or crickets then. null for none. Loops [name, level, speed, low-pass] ---- */
  const AMB = { day: [['birds', .12, 1, 0], ['wind', .012, 1, 900]], night: [['crick', .02, 1, 6000], ['wind', .035, .8, 900]], hold: [['wind', .06, .5, 320]], wind: [['wind', .03, .9, 900]],
    fire: [['fire', .15, 1, 0], ['wind', .02, .8, 900]], rain: [['rain2', .03, 1, 0], ['rain1', .02, 1, 0]], storm: [['rain2', .06, 1, 0], ['rain1', .04, 1, 0]] };
  const amb = { kind: null, g: null, src: [], next: 0 };
  function ambBeds(c, o, t, kind, src) { for (const [k, v, rate, lp] of AMB[kind]) { const b = AMBB[k]; if (!b) continue; const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(panTo(c, o, v, 0, lp)); s.start(t, Math.random() * b.duration); src.push(s); } }
  function ambSpot(c, o, t, kind) {   /* one small sound out there; how long until the next, in seconds */
    const pan = Math.random() * 1.6 - .8;
    if (kind === 'night') { sfx(c, panTo(c, o, .1, pan, 700), t, 'zgroan' + rr(7), 1, .8 * jit(.2)); return 6 + Math.random() * 14; }
    if (kind === 'hold') { if (Math.random() < .12) { const g = panTo(c, o, .12, pan, 600); FX.gate_shut(c, g, t); } else { const g = panTo(c, o, 1, pan, 0); [0, .16, .33].forEach((d, i) => tone(c, g, t + d, 1500 * jit(.1), .05, 'sine', .018 / (1 + i * 1.6), 2300, .002)); } return 2.5 + Math.random() * 5; }
    if (kind === 'storm') { FX.thunder(c, panTo(c, o, 1, pan * .6, 0), t); return 14 + Math.random() * 22; }
    return 1e9; }
  function ambient(kind) {
    if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime;
    if (kind !== amb.kind && (!kind || AMB[kind].every(([k]) => AMBB[k]))) {
      if (amb.g) { const g = amb.g, L = amb.src; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .8); L.forEach((s) => s.stop(t + 5)); L[0] && (L[0].onended = () => g.disconnect()); }
      amb.kind = kind; amb.g = null; amb.src = []; if (kind) { amb.g = ctx.createGain(); amb.g.gain.setValueAtTime(0, t); amb.g.gain.setTargetAtTime(1, t, 1.2); amb.g.connect(sfxBus); ambBeds(ctx, amb.g, t, kind, amb.src); amb.next = t + 4; } }
    if (amb.kind && t > amb.next) amb.next = t + ambSpot(ctx, amb.g, t + .02, amb.kind); }
  /* ---- engines: one loop of the engine standing and one of it running, crossed over and turned up by how hard it works. The game calls engine() about ten times a second for
     whatever drives (20f-vehicle-sound.js); an engine it stops calling (gone, off the screen, the game paused) fades out by itself. ---- */
  const ENG = { truck: ['trk', .12, 7, 1.45, .62, 1.12], car: ['car', .11, 7, 1.45, .62, 1.12], moto: ['mot', .15, 6, 1.9, .55, 1.35] };   /* loops, level, phone part (dB), the idle's top speed, the run's slowest and top speed */
  const engs = {};
  function engineGraph(c, o, t, kind, src) { const [k, , hi] = ENG[kind], m = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; m.gain.setValueAtTime(0, t); if (p) { m.connect(p); p.connect(eq(c, o, 1, -9, hi)); } else m.connect(eq(c, o, 1, -9, hi));
    const one = (n) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = AMBB[k + n]; s.loop = true; g.gain.setValueAtTime(0, t); s.connect(g); g.connect(m); s.start(t, Math.random()); src.push(s); return [s.playbackRate, g.gain]; }; return { m, p, idle: one('Idle'), run: one('Run') }; }
  function engineSet(e, t, kind, h, lvl, pan) {   /* h: 0 standing … 1 flat out */
    const [, v, , hiIdle, lo, hi] = ENG[kind], to = (q, x, k) => q.setTargetAtTime(x, t, k); h = Math.max(0, Math.min(1.2, h)); to(e.m.gain, v * lvl, .15); if (e.p) to(e.p.pan, Math.max(-.6, Math.min(.6, pan)), .1);
    to(e.idle[0], 1 + (hiIdle - 1) * h, .12); to(e.idle[1], Math.max(0, 1 - h), .12); to(e.run[0], lo + (hi - lo) * h, .12); to(e.run[1], Math.min(1.1, h), .12); }
  function engineOff(id) { const e = engs[id], t = ctx.currentTime; delete engs[id]; e.m.gain.cancelScheduledValues(t); e.m.gain.setTargetAtTime(0, t, .12); e.src.forEach((s) => s.stop(t + 1)); e.src[0].onended = () => { e.m.disconnect(); if (e.p) e.p.disconnect(); }; }
  function engine(id, kind, h, lvl, pan) {
    if (!ctx || mode === 'off' || ctx.state !== 'running' || !ENG[kind] || !AMBB[ENG[kind][0] + 'Run'] || !AMBB[ENG[kind][0] + 'Idle']) return; if (engs[id] && engs[id].kind !== kind) engineOff(id);
    const t = ctx.currentTime, e = engs[id] ||= (() => { const src = []; return Object.assign(engineGraph(ctx, sfxBus, t, kind, src), { src, kind }); })(); e.seen = t; engineSet(e, t, kind, h, lvl, pan || 0); }
  function engineSweep() { if (ctx) for (const id in engs) if (ctx.currentTime - engs[id].seen > .35) engineOff(id); }
  /* ---- 3D.50 music: a generative score in three moods, all synthesised (offline, original) ----
     day    folk guitar fingerpicking (Karplus-Strong strings) over soft strings, a breathy whistle tune now and then (A minor, 84 bpm)
     night  low drone, sparse music-box / piano notes in a big reverb, a faint heartbeat on the tense chord (D minor, 60 bpm)
     danger driving low-string ostinato, drums and brass stabs (E minor, 116 bpm) while a horde or fight is on
     Each bar is written just ahead of time from the mood's chord loop, with seeded variation so it doesn't repeat exactly. */
  const MOODS = {
    day: { bpm: 84, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M'], [0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'm']] },
    night: { bpm: 60, prog: [[-7, 'm'], [-11, 'M'], [-2, 'm'], [0, 'M'], [-7, 'm'], [-11, 'M'], [-9, 'M'], [0, 'M']] },
    lounge: { bpm: 112, prog: [[-4, 'M7'], [-7, 'm7'], [-2, 'm7'], [3, '7'], [0, 'm7'], [-7, '7'], [-2, 'm7'], [3, '7']] },   /* 3D.51 retro 50s lounge (F major, swing) */
    porch: { bpm: 98, prog: [[-2, 'M'], [3, 'M'], [-7, 'M'], [-2, 'M'], [-5, 'm'], [3, 'M'], [-7, 'M'], [-2, 'M']] },   /* 3D.51 country porch (G major) */
    strum: { bpm: 120, prog: [[-7, 'M'], [0, 'M'], [2, 'm'], [-2, 'M'], [-7, 'M'], [0, 'M'], [-2, 'M'], [0, 'M']] },   /* 3D.52 lively strummed acoustic (D major) */
    travis: { bpm: 104, prog: [[-2, 'M'], [3, 'M'], [-2, 'M'], [-7, 'M'], [-5, 'm'], [3, 'M'], [-7, 'M'], [-2, 'M']] },   /* 3D.52 bright fingerstyle (G major) */
    western: { bpm: 92, prog: [[0, 'm'], [0, 'm'], [-7, 'm'], [0, 'm'], [-4, 'M'], [-2, 'M'], [0, 'm'], [-5, 'M']] },   /* 3D.54 desert western (A minor) */
    jig: { bpm: 120, prog: [[-7, 'M'], [-7, 'M'], [-2, 'M'], [0, 'M'], [-7, 'M'], [-5, 'm'], [-2, 'M'], [0, 'M']] },   /* 3D.54 Celtic fiddle jig in 6/8 (D major); bpm = dotted quarters */
    rag: { bpm: 100, prog: [[3, '7M'], [0, '7'], [-7, '7'], [-2, '7'], [3, '7M'], [3, '7'], [-4, 'M'], [-2, '7']] },   /* 3D.54 honky-tonk piano (C major) */
    calm: { bpm: 64, prog: [[3, 'M'], [0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']] },   /* 3D.55 slow ballad (C major) */
    hearth: { bpm: 70, prog: [[-2, 'M'], [-7, 'M'], [-5, 'm'], [3, 'M'], [-2, 'M'], [-7, 'M'], [3, 'M'], [-7, 'M']] },   /* 3D.55 slow fingerpicking with cello (G major) */
    danger: { bpm: 116, prog: [[-5, 'm'], [-9, 'M'], [-7, 'M'], [2, 'M'], [-5, 'm'], [-9, 'M'], [-7, 'M'], [-3, 'M']] },
  };
  const Q = { '7M': [0, 4, 7], m: [0, 3, 7], M: [0, 4, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], add9: [0, 4, 7, 14], m6: [0, 3, 7, 9], sus4: [0, 5, 7], dim: [0, 3, 6] };
  const fold = (r) => { while (r > 0) r -= 12; while (r < -12) r += 12; return r; };   // chord roots live in A2..A3
  const ksCache = new Map();
  function ksBuf(c, f, sec = 1.8, bright = .5) {   // Karplus-Strong plucked string, cached per pitch
    const k = c.sampleRate + ':' + Math.round(f * 10) + ':' + bright; if (ksCache.has(k)) return ksCache.get(k);
    const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), P = Math.max(2, Math.round(c.sampleRate / f)), ring = new Float32Array(P);
    for (let i = 0; i < P; i++) ring[i] = (Math.random() * 2 - 1) * (1 - bright * Math.random());
    let p = 0; for (let i = 0; i < n; i++) { const nx = (p + 1) % P, v = ring[p]; d[i] = v; ring[p] = (v + ring[nx]) * .4985; p = nx; }
    ksCache.set(k, b); return b;
  }
  function pluck(c, out, t, f, vol, sec = 1.6, pan = 0) { const s = c.createBufferSource(); s.buffer = ksBuf(c, f, sec); const g = c.createGain(); g.gain.value = vol; const p = c.createStereoPanner ? c.createStereoPanner() : null; s.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); s.start(t); s.stop(t + sec); }
  function pad(c, out, t, freqs, dur, vol, cut = 900, att = 1.2) {   // soft strings: detuned saws through a low-pass, slow swell
    const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = .4; const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + dur - .6); g.gain.linearRampToValueAtTime(.0001, t + dur); fl.connect(g); g.connect(out);
    for (const f of freqs) for (const dt of [-4, 4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(fl); o.start(t); o.stop(t + dur + .05); }
  }
  function whistle(c, out, t, f, dur, vol) {   // breathy flute: sine + vibrato + a little noise
    const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.2; lg.gain.value = f * .006; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .09); g.gain.setValueAtTime(vol * .85, t + dur * .7); g.gain.linearRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05);
    noise(c, out, t, Math.min(.12, dur), vol * .25, f * 2, 2);
  }
  function bell(c, out, t, f, vol) { tone(c, out, t, f, 2.4, 'sine', vol, null, .004); tone(c, out, t, f * 2.01, 1.1, 'sine', vol * .35, null, .004); tone(c, out, t, f * 3.98, .5, 'sine', vol * .12, null, .002); }   // music box / soft piano
  function kick(c, out, t, vol) { tone(c, out, t, 120, .28, 'sine', vol, 42, .002); }
  function snare(c, out, t, vol) { noise(c, out, t, .16, vol, 1800, .7); tone(c, out, t, 190, .08, 'triangle', vol * .4, 150); }
  function hat(c, out, t, vol) { noise(c, out, t, .035, vol, 7000, 1.5, 'highpass'); }
  function stab(c, out, t, freqs, vol) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(2200, t); fl.frequency.exponentialRampToValueAtTime(500, t + .35); const g = c.createGain(); env(c, g, t, .01, vol, .4); fl.connect(g); g.connect(out);
    for (const f of freqs) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(fl); o.start(t); o.stop(t + .45); } }
  function verb(c) {   // a simple generated hall reverb
    const sec = 2.6, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const cv = c.createConvolver(); cv.buffer = b; return cv;
  }
  function musicGraph(c, out) {   // dry + reverb send
    const dry = c.createGain(), wet = c.createGain(), cv = verb(c); dry.gain.value = 1; wet.gain.value = .55; dry.connect(out); dry.connect(cv); cv.connect(wet); wet.connect(out);
    return dry;
  }
  let mrnd = 1; const mr = () => ((mrnd = (mrnd * 16807) % 2147483647) / 2147483647);
  /* 3D.53 real instruments: recorded samples bundled with the game (assets/audio, works offline). Instruments from the FluidR3 GM
     sound font (Frank Wen, CC BY 3.0), percussion from the Versilian Community Sample Library (CC0). Every 3rd semitone is
     recorded; notes in between are re-pitched. Until they have loaded, the synth versions play instead. */
  const INST = { fid: [4, 6], gtr: [2, 5], nyl: [2, 5], bass: [1, 3], banjo: [3, 5], harp: [4, 5], vibes: [3, 5], tpt: [3, 5], str: [2, 5], mbox: [4, 6], whis: [4, 6], ep: [3, 5], cello: [2, 3], brass: [3, 4], timp: [2, 2], piano: [3, 6], flu: [4, 6], glk: [5, 7], acc: [3, 6], pz: [2, 5], obo: [4, 6], cel: [4, 7], hrn: [2, 5], tub: [4, 5] };
  const KIT = ['cajon_lo', 'cajon_hi', 'shaker_dn', 'shaker_up', 'clap', 'snare', 'hat', 'kick', 'tom', 'ride'];
  const SFXN = ['chop', 'pizzi', ...['woodH', 'woodL', 'woodM', 'metalL'].flatMap((k) => [0, 1, 2].map((i) => k + i)), 'rooster', 'dog0', 'zgroan0', 'zgroan1', 'zgroan2', 'zgroan3', 'zgroan4', 'zgroan5', 'zgroan6', 'rockb0', 'rockb1', 'rockb2', 'rockf0', 'rockf1', 'rockf2', 'oofm0', 'ooff18', 'ooff19', 'zscream0', 'gunsm0', 'gunsm1', 'motor0', 'digg0', 'digg1', 'dugg0', 'dugg1', 'dugg2',
    ...['punchH', 'punchM', 'plank', 'plate', 'metalH', 'mining', 'glassL', 'squish'].flatMap((k) => [0, 1, 2, 3, 4].map((i) => k + i)), 'glassH1', 'cloth1', 'knife0', 'knife1', 'creak0', 'creak1', 'creak2', 'latch0', 'dopen1', 'dclose3', 'pot2', 'chopf0', 'chopf1', 'chopf2', 'chain1', 'chain2', 'chain3', 'gunA', 'gunB', 'gunC', 'splash0', 'leaf0', 'pour0', 'bell2', 'bub', 'elec0', 'elec1', 'fire0',
    'cloth0', 'cloth2', 'cloth3', 'smash1', 'smash2', 'smash3', 'tnt', 'fuse', 'thFar', 'carst', 'crash1', 'skid', 'wrench1', 'drill1', 'static', 'whoo', 'whof', 'step0', 'step1', 'step2', 'step3', 'step4', 'shriek0', 'gasp0'], SFXB = {};   /* the last three lines: the effects Sik Fai picked on the listening page, 28 Dec */
  const AMBN = ['crick', 'wind', 'birds', 'rain1', 'rain2', 'trkIdle', 'trkRun', 'carIdle', 'carRun', 'motIdle', 'motRun', 'fire'], AMBB = {};   /* seamless loops: the background of a place, and engines standing and running */
    /* 3D.57 recorded effects; 3D.355 the rooster and the dog; 3D.357 zombies, falling stone, the survivors' grunts, the Screamer, the Gatling Boss */
  const rnd3 = () => Math.floor(Math.random() * 3);
  function sfx(c, out, t, k, vol, rate = 1) { const b = SFXB[k]; if (!b) return false; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - .5) * .05); const g = c.createGain(); g.gain.value = vol; s.connect(g); g.connect(out); s.start(t); return true; }
  const NOTES = [['C', 0], ['Eb', 3], ['Gb', 6], ['A', 9]], BANK = {}, KITB = {}; let bankP = null;
  const AUDIO_BASE = (window.ZH_AUDIO_BASE || 'assets/audio/');
  function loadBank(c) {
    if (bankP) return bankP; const dec = (ab) => new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
    const get = (u) => fetch(AUDIO_BASE + u).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(u))).then(dec);
    /* 3D.504 packs: each instrument's notes are in ONE file (assets/audio/<folder>.pack.mp3, offsets in packs.json, made by tools/audio/pack.py), decoded once and cut
       into one AudioBuffer per note, so the rest of this file is unchanged. If packs.json (or a pack) is missing, the old per-note files load as before. */
    const slice = (big, [st, du]) => { const r = big.sampleRate, a = Math.round(st * r), n = Math.max(1, Math.min(Math.round(du * r), big.length - a)), b = c.createBuffer(1, n, r); b.getChannelData(0).set(big.getChannelData(0).subarray(a, a + n)); return b; };
    const PV = window.ZH_PACK_TAG ?? '?v=762';   /* raised with the packs: a phone that kept the old pack must not cut it up with the new table */
    return (bankP = (async () => {
      const PK = await fetch(AUDIO_BASE + 'packs.json' + PV).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const jobs = [], group = (folder, names, put) => {   // names: the notes in that folder; put(name, buffer)
        const single = (n) => get(`${folder}/${n}.mp3`).then((buf) => put(n, buf)).catch(() => {}), T = PK && PK[folder];
        if (!T) { for (const n of names) jobs.push(single(n)); return; }
        jobs.push(get(folder + '.pack.mp3' + PV).then((big) => { const cut = names.map((n) => (T[n] ? [n, slice(big, T[n])] : null)); cut.forEach((x, i) => (x ? put(x[0], x[1]) : jobs.push(single(names[i])))); }, () => Promise.all(names.map(single))));
      };
      for (const [k, [a, b]] of Object.entries(INST)) {
        BANK[k] = []; const M = {};
        for (let o = a; o <= b; o++) for (const [n, off] of NOTES) M[`${n}${o}`] = 12 * (o + 1) + off;
        group(k, Object.keys(M), (n, buf) => BANK[k].push({ m: M[n], buf }));
      }
      group('kit', KIT, (k, buf) => { KITB[k] = buf; });
      group('sfx', SFXN, (k, buf) => { SFXB[k] = buf; });
      group('amb', AMBN, (k, buf) => { AMBB[k] = buf; });
      for (let i = 0; i < jobs.length; i++) await jobs[i];   /* single-note jobs added while a pack decodes (a note missing from it) are waited for too */
    })());
  }
  const LEVEL = { fid: .8, gtr: 1, nyl: 1.1, bass: 1.6, banjo: .9, harp: .7, vibes: 1, tpt: .8, str: .9, mbox: .8, whis: .7, ep: 1, cello: 1.1, brass: .8, timp: 1.2, piano: 1, flu: .8, glk: .6, acc: .7, pz: 1.2, obo: .8, cel: .8, hrn: .9, tub: .7 };
  function samp(c, out, t, k, f, vol, dur = 1.5, pan = 0, att = .004, rel = .25) {   // play instrument k at frequency f; false if not loaded
    const B = BANK[k]; if (!B || !B.length) return false; const m = 69 + 12 * Math.log2(f / 440); let best = B[0]; for (const x of B) if (Math.abs(x.m - m) < Math.abs(best.m - m)) best = x;
    const s = c.createBufferSource(); s.buffer = best.buf; s.playbackRate.value = Math.pow(2, (m - best.m) / 12); const g = c.createGain(), v = vol * (LEVEL[k] || 1);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, t + Math.max(att, dur - rel)); g.gain.linearRampToValueAtTime(.0001, t + dur);
    s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); s.start(t); s.stop(t + dur + .05); return true;
  }
  function kit(c, out, t, k, vol, rate = 1) { const b = KITB[k]; if (!b) return false; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - .5) * .04); const g = c.createGain(); g.gain.value = vol; s.connect(g); g.connect(out); s.start(t); return true; }
  /* ---- Music chat (W106): the Ghibli soundtrack. Original tunes, written out as note names so they can be read:
     a melody is bars split by '|', each note NAME+OCTAVE:BEATS ('D5:2'; no number = 1 beat; 'r' = rest); chords are names ('Bbmaj7 C Am7'). */
  const NL = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  const nt = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return NL[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 3) * 12; };   // semitones from A3
  const tune = (str) => str.split('|').map((b) => b.trim().split(/\s+/).map((tk) => { const [n, d] = tk.split(':'); return [n === 'r' ? null : nt(n), d ? +d : 1]; }));
  const QN = { '': 'M', m: 'm', maj7: 'M7', m7: 'm7', 7: '7', add9: 'add9', m6: 'm6', sus4: 'sus4', dim: 'dim' };
  const chords = (str) => str.trim().split(/\s+/).map((c) => { const m = /^([A-G])([#b]?)(.*)$/.exec(c); return [NL[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), QN[m[3]]]; });
  function line(x, k, bar, vol, o = {}) {   // play one bar of melody on instrument k; o.ring for struck instruments, o.oct to shift, o.from/o.to to play part of it
    let b = 0; const P = x.P(k);
    for (const [s2, d] of bar) { if (s2 != null && b >= (o.from || 0) && b < (o.to ?? 99)) { const tt = x.t0 + b * x.beat + (o.loose ? x.j() : 0), dur = o.ring ? Math.max(o.ring, d * x.beat * 1.2) : d * x.beat * .97; P(tt, x.F(s2 + (o.oct || 0)), vol * (b === 0 ? 1.08 : 1), dur, o.pan || 0, o.ring ? .004 : (o.att ?? .05), o.ring ? .3 : (o.rel ?? .15)); } b += d; }
  }
  function arp(x, k, notes, idx, step, vol, o = {}) { const P = x.P(k); idx.forEach((n, i) => { if (n == null) return; P(x.t0 + i * step * x.beat + x.j(), x.F(notes[n] + (o.oct || 0)), i === 0 ? vol * 1.5 : vol, o.ring || 1.6, ((n / (notes.length - 1)) - .5) * (o.wide ?? .3)); }); }
  const SONG_DEF = {
    meadow: { bpm: 84, beats: 3, prog: 'Bbmaj7 C Am7 Dm7 Gm7 C Fmaj7 Fadd9 Bbmaj7 C Am7 Dm7 Gm7 A7 Bbm6 C7',
      mel: 'D5:2 C5:.5 D5:.5 | E5:2 G5 | A5:2 E5 | F5:3 | D5 C5 Bb4 | F5:1.5 E5:1.5 | C5 A4 F4 | G4 A4:2 | D5:2 F5 | E5:1.5 G5:.5 A5 | C6:2 A5 | G5 F5 D5 | F5:2 D5 | C#5:2 E5 | F5:1.5 Db5:1.5 | C5:3' },
    morning: { bpm: 96, beats: 4, prog: 'G D Em7 Cmaj7 G Am7 D7 G Cmaj7 Bm7 Em7 A7 Cmaj7 D D7 G',
      mel: 'B4 D5 G5:1.5 F#5:.5 | E5 D5 A4:2 | B4 D5 E5 G5 | E5:3 D5 | B4 D5 G5:1.5 A5:.5 | B5 A5 E5:2 | F#5 E5 C5 A4 | G4 B4 D5:2 | E5:1.5 G5:.5 B5:2 | A5 F#5 D5:2 | G5 F#5 E5 B4 | C#5:2 E5 G5 | G5:1.5 E5:.5 B4:2 | A4 D5 F#5 A5 | C6:2 A5 F#5 | G5:4' },
    fair: { bpm: 112, beats: 4, prog: 'Dm A7 Dm D7 Gm Dm E7 A7 Dm A7 Dm D7 Gm Dm A7 Dm',
      mel: 'A4:.5 D5:.5 F5:.5 A5:.5 G5 F5 | E5:.5 F5:.5 G5:.5 E5:.5 C#5:2 | D5:.5 F5:.5 A5:.5 D6:.5 C6 A5 | A5 F#5 D5 C5 | Bb4:.5 D5:.5 G5:.5 Bb5:.5 A5 G5 | F5 E5:.5 D5:.5 A4:2 | G#4 B4 D5 E5 | C#5 E5 A5:2 | A5:1.5 F5:.5 D5 A4 | G5:1.5 E5:.5 C#5 A4 | F5:.5 G5:.5 A5 D6:2 | C6 A5 F#5 D5 | D6 Bb5 G5 D5 | F5 A5 D5:2 | E5:.5 F5:.5 E5:.5 D5:.5 C#5 E5 | D5:2 r:2' },
    rain: { bpm: 66, beats: 4, prog: 'Ebmaj7 Cm7 Abmaj7 Bbsus4 Gm7 Cm7 Fm7 Bb7 Abmaj7 Gm7 Fm7 Eb7 Abmaj7 Abm6 Eb Bbsus4',
      mel: 'G5:2 F5 D5 | Eb5:3 G4 | C5 Eb5 G5:2 | F5:3 Eb5 | D5:2 Bb4 F5 | Eb5:2 D5 C5 | Ab4 C5 Eb5 Ab5 | G5:3 r | Eb5 G5 C6:2 | Bb5:2 F5:2 | Ab5 G5 F5 C5 | Db5:2 Bb4 G4 | C5 Eb5 G5 Bb5 | B4:2 Eb5 F5 | G5:2 Eb5:2 | F5:4' },
    harvest: { bpm: 168, beats: 6, prog: 'D G D A Bm G Em7 A7 D F#m G D Em A Bm D',
      mel: 'A4:2 D5 F#5:2 E5 | D5:2 B4 D5:3 | F#5:2 A5 F#5:2 D5 | E5:3 C#5:3 | D5:2 F#5 B5:2 A5 | G5:2 F#5 D5:3 | E5:2 G5 B5:2 G5 | A5:3 G5:3 | F#5:2 A5 D6:3 | C#6:2 A5 F#5:3 | B5:2 A5 G5:2 D5 | F#5:3 A4:3 | G5:2 F#5 E5:2 B4 | C#5:2 E5 A5:3 | B5:2 A5 F#5:2 E5 | D5:6' },
    lantern: { bpm: 58, beats: 4, prog: 'Dm Bbmaj7 Gm7 A7 Dm Fmaj7 Gm Asus4 Bbmaj7 C Am7 Dm Gm7 C7 Fmaj7 A7',
      mel: 'A5:2 F5 D5 | A5:3 G5 | F5:2 D5 Bb4 | C#5:3 E5 | F5:2 A5 D6 | C6:2 A5 E5 | Bb5:2 G5 D5 | D5:2 C#5:2 | D5 F5 A5:2 | G5:2 E5 C5 | E5:2 G5 A5 | F5:4 | Bb5:2 A5 G5 | G5:2 E5 C5 | A5:2 G5 F5 | E5:2 C#5:2' },
    stand: { bpm: 132, beats: 4, prog: 'Em C D Bm Em C Am B7 C D Bm Em Am D B7 Em',
      mel: 'E4:1.5 B4:.5 E5:2 | G4:1.5 C5:.5 E5:2 | F#5:1.5 E5:.5 D5:2 | B4:4 | E5:1.5 F#5:.5 G5:2 | E5:2 G5:2 | A4 C5 E5:2 | D#5:2 F#5:2 | E5:2 G5:2 | F#5:2 D5:2 | B4:1.5 D5:.5 F#5:2 | E5:4 | E5:1.5 C5:.5 A4:2 | D5:1.5 E5:.5 F#5:2 | F#5:2 D#5:2 | E5:4' },
    tide: { bpm: 92, beats: 4, prog: 'Dm Bb Gm A Dm Bb Eb A7 Dm Bb Gm A Dm Bb Eb A7',
      mel: 'A4:4 | Bb4:2 D5:2 | D5:3 C5 | C#5:4 | F5:2 E5 D5 | D5:2 F5:2 | G5:3 Eb5 | E5:2 C#5:2 | A4:4 | Bb4:2 D5:2 | G5:3 F5 | E5:4 | F5:2 G5 A5 | Bb5:2 F5:2 | G5:3 Bb4 | A4:2 C#5:2' },
    sunny: { bpm: 112, beats: 4, prog: 'C G Am F C F Dm G7 F G Em Am Dm G7 C C',
      mel: 'E5:.5 G5:.5 C6 B5:.5 A5:.5 G5 | D5:.5 G5:.5 B5 A5 G5 | C5:.5 E5:.5 A5 G5:.5 E5:.5 C5 | F5:1.5 E5:.5 D5:2 | E5:.5 G5:.5 C6 D6:.5 C6:.5 G5 | A5:.5 G5:.5 F5 A5 C6 | D6:.5 C6:.5 A5 F5 D5 | G5:3 r | A5:.5 C6:.5 A5 G5:.5 F5:.5 C5 | B5:.5 D6:.5 B5 A5:.5 G5:.5 D5 | G5:.5 E5:.5 G5 B5 E6 | C6:1.5 B5:.5 A5:2 | F5:.5 A5:.5 D6 C6 A5 | B5:.5 A5:.5 G5 F5 D5 | E5:.5 G5:.5 C6 G5 E5 | C5:2 r:2' },
    firefly: { bpm: 72, beats: 3, prog: 'G Em C D G Em Am D7 C D Bm Em C D7 G G',
      mel: 'B5:2 D6 | B5 G5 E5 | G5:2 E5 | F#5:3 | D5 G5 B5 | B5:2 A5 | C6 B5 A5 | A5:3 | G5:2 E5 | F#5 A5 D6 | D6:2 B5 | G5:3 | E5 G5 C6 | B5:2 A5 | G5:3 | r:3' },
    corridor: { bpm: 60, beats: 4, prog: 'Am Am Bbm Am Fm Fm Edim E7',
      mel: 'r:4 | E6:3 r | r:4 | F6:2 E6:2 | r:4 | Ab5:3 r | r:2 Bb5 A5 | G#5:4' },
  };
  SONG_DEF.stand_a = { ...SONG_DEF.stand, bpm: 144 }; SONG_DEF.stand_b = { ...SONG_DEF.stand, bpm: 138 };   /* round 5: survivors fighting, not an army */
  for (const [k, d] of Object.entries(SONG_DEF)) { MOODS[k] = { bpm: d.bpm, prog: chords(d.prog) }; d.m = tune(d.mel); }
  const SONGS = {   // each gets x: { c, out, t0, beat, root, ch, i (bar in the tune), pass (0 first time through, 1 second), P, PAD, K, F, j }
    sunny(x) {   /* farm-life morning: bouncy pizzicato bass and marimba-like vibes on the off-beats, flute tune; second time accordion, glockenspiel and a shaker */
      const m = SONG_DEF.sunny.m[x.i], b = x.beat, bs = x.P('pz'), vb = x.P('vibes');
      [0, 1, 2, 3].forEach((k) => bs(x.t0 + k * b, x.F(k % 2 ? x.root + 7 : x.root), k === 0 ? .32 : .24, b * .7, -.15));
      [.5, 1.5, 2.5, 3.5].forEach((k) => x.ch.slice(0, 3).forEach((s2, i) => vb(x.t0 + k * b + i * .006, x.F(s2 + 12), .1, b * .6, .2)));
      if (x.pass === 0) line(x, 'flu', m, .24, { pan: .05 });
      else { line(x, 'acc', m, .17, { pan: -.05 }); line(x, 'flu', m, .1, { oct: 12, pan: .15 }); if (x.i % 4 === 0) line(x, 'glk', m, .1, { ring: 1.6, oct: 12, to: 1, pan: .3 }); for (let k = 0; k < 8; k++) x.K(x.t0 + k * b / 2, k % 2 ? 'shaker_up' : 'shaker_dn', .16); }
    },
    firefly(x) {   /* night lullaby: nylon guitar rocking in 3, music box tune; second time a soft flute with the music box an octave up */
      const m = SONG_DEF.firefly.m[x.i], g = x.P('nyl');
      [[0, x.root], [1, x.ch[1] + 12], [2, x.ch[2] + 12]].forEach(([k, s2], i) => g(x.t0 + k * x.beat + x.j(), x.F(s2), i ? .13 : .2, x.beat * 2.2, i ? .2 : -.15));
      if (x.pass === 0) line(x, 'mbox', m, .2, { ring: 1.4, loose: 1 });
      else { line(x, 'flu', m, .15, { pan: .1, att: .08 }); line(x, 'mbox', m, .08, { ring: 1.2, oct: 12, pan: -.2 }); }
    },
    corridor(x) {   /* survival horror 2 (owner, 2 Jan: 'E is good but not feeling the drum': the clock tick is gone): strings trembling softly in sixteenths, a church bell on a tritone, high piano notes that hang; a low piano cluster every other bar */
      const m = SONG_DEF.corridor.m[x.i], b = x.beat, st = x.P('str'), pn = x.P('piano');
      for (let k = 0; k < 16; k++) [x.root, x.root + 1].forEach((s2) => st(x.t0 + k * b / 4, x.F(s2 + 12), .022 + .012 * (k / 16), b / 4 * .9, s2 === x.root ? -.2 : .2, .01, .05));
      if (x.i % 2 === 0) [0, 1, 6].forEach((d) => pn(x.t0, x.F(x.root - 12 + d), .15, 3, -.15));
      if (x.i % 4 === 1) x.P('tub')(x.t0 + 2 * b, x.F(x.root + 30), .11, 4, .3);
      line(x, 'piano', m, .15, { ring: 3 });
      if (x.pass) line(x, 'cel', m, .06, { ring: 2, oct: -12, pan: -.3 });
    },
    meadow(x) {   /* storybook waltz: piano alone, then flute over harp and strings, a glockenspiel sparkle */
      const v = [x.root - 12, x.root - 5, x.ch[1], x.ch[x.ch.length - 1]], m = SONG_DEF.meadow.m[x.i];
      if (x.pass === 0 && x.i < 8) { arp(x, 'piano', v, [0, 1, 2, 3, 2, 1], .5, .1, { ring: 1.6 }); line(x, 'piano', m, .23, { ring: .9, loose: 1 }); }
      else { x.P('piano')(x.t0, x.F(x.root - 12), .16, x.beat * 3, -.1); arp(x, 'harp', v, [0, 1, 2, 3, 2, 1], .5, .13, { oct: 12, wide: .4 }); x.PAD('str', x.t0, [x.F(x.root - 12), x.F(x.ch[1]), x.F(x.ch[x.ch.length - 1])], x.beat * 3 + .25, .03, 900); line(x, 'flu', m, .22, { pan: .1 }); if ([1, 2, 9, 10, 15].includes(x.i)) line(x, 'glk', m, .12, { ring: 1.8, oct: 12, to: 1, pan: .25 }); }
    },
    morning(x) {   /* walking tune: nylon guitar picking, flute; second time strings, glockenspiel and a soft shaker */
      const v = [x.root - 12, x.ch[2] - 12, x.ch[1], x.ch[2], x.root + 12], m = SONG_DEF.morning.m[x.i];
      arp(x, 'nyl', v, [0, 2, 3, 4, 1, 3, 2, 3], .5, .12, { ring: 1.4 });
      line(x, 'flu', m, .2, { pan: .1 });
      if (x.pass) { x.PAD('str', x.t0, [x.F(x.root - 12), x.F(x.ch[1]), x.F(x.ch[2])], x.beat * 4 + .3, .025, 1000); if (x.i % 4 === 0) line(x, 'glk', m, .1, { ring: 1.6, oct: 12, to: 1, pan: .3 }); for (let b = 0; b < 8; b++) x.K(x.t0 + b * x.beat / 2, b % 2 ? 'shaker_up' : 'shaker_dn', .045); }
    },
    fair(x) {   /* village two-step: accordion tune over pizzicato oom-pah; second time a glockenspiel joins */
      const m = SONG_DEF.fair.m[x.i], pz = x.P('pz');
      pz(x.t0, x.F(x.root - 12), .38, .6, -.15); pz(x.t0 + 2 * x.beat, x.F(x.root - 5), .32, .6, -.15);
      [1, 3].forEach((b) => x.ch.slice(0, 3).forEach((s2, k) => pz(x.t0 + b * x.beat + k * .008, x.F(s2 + 12), .16, .4, .2)));
      line(x, 'acc', m, .2, { att: .02, rel: .08 });
      if (x.pass) { if (x.i >= 8) line(x, 'glk', m, .07, { ring: .8, oct: 12, pan: .3 }); [1, 3].forEach((b) => x.K(x.t0 + (b + .5) * x.beat, 'shaker_up', .1)); }
    },
    rain(x) {   /* rain on the roof: slow piano; second time a cello line and soft strings underneath */
      const m = SONG_DEF.rain.m[x.i], c = x.ch, v = [x.root - 12, c[2] - 12, c[1], c[2], x.root];
      arp(x, 'piano', v, [0, 1, 2, 3, 4, 3, 2, 1], .5, .085, { ring: 2.2, wide: .4 });
      line(x, 'piano', m, .21, { ring: 1.4, loose: 1 });
      if (Math.floor(x.j() * 1e4) % 2 === 0) x.P('piano')(x.t0 + (2 + Math.floor((x.j() + .01) * 100) % 4) * x.beat / 2 * 1.5, x.F(c[(x.i) % c.length] + 24), .045, 2, .35);   /* a drop of rain */
      if (x.pass) { const ce = x.P('cello'); ce(x.t0, x.F(c[1] - 12), .14, x.beat * 2 * .97, -.2, .15, .3); ce(x.t0 + 2 * x.beat, x.F(c[2] - 12), .13, x.beat * 2 * .97, -.2, .15, .3); x.PAD('str', x.t0, [x.F(x.root - 12), x.F(c[1])], x.beat * 4 + .3, .02, 700); }
    },
    harvest(x) {   /* 6/8 pastoral: harp and guitar rolling, oboe tune; second time the flute, a held oboe note and strings */
      const m = SONG_DEF.harvest.m[x.i], c = x.ch, v = [x.root - 12, c[2] - 12, c[1], c[2], x.root + 12];
      arp(x, 'harp', v, [0, 1, 2, 3, 2, 4], 1, .12, { ring: 1.4 }); x.P('nyl')(x.t0, x.F(x.root - 12), .14, 1.8, -.2);
      if (!x.pass) line(x, 'obo', m, .2, { pan: .1 });
      else { line(x, 'flu', m, .21, { pan: .1 }); x.P('obo')(x.t0, x.F(c[1]), .07, x.beat * 6 * .97, -.2, .2, .3); x.PAD('str', x.t0, [x.F(x.root - 12), x.F(c[2] - 12)], x.beat * 6 + .3, .025, 800); }
      return x.beat * 6;
    },
    lantern(x) {   /* night: low strings, a slow harp, a celesta tune; second time the flute carries it and a music box twinkles */
      const m = SONG_DEF.lantern.m[x.i], c = x.ch;
      x.PAD('str', x.t0, [x.F(x.root - 12), x.F(x.root - 5)], x.beat * 4 + .3, .04, 450);
      arp(x, 'harp', [x.root - 12, c[1], c[2], c[1] + 12], [0, 1, 2, 3], 1, .08, { ring: 2.4 });
      if (!x.pass) line(x, 'cel', m, .2, { ring: 1.6, loose: 1, pan: .15 });
      else { line(x, 'flu', m, .17, { pan: .1, att: .1 }); line(x, 'cel', m, .06, { ring: 1.6, oct: 12, to: 1, pan: .3 }); if (x.i % 2) x.P('mbox')(x.t0 + 2.5 * x.beat, x.F(c[2] + 24), .07, 2, -.3); }
    },
    stand(x) {   /* the fight: danger with no drums at all. Trembling low strings, a cello creeping a half step up and back, high strings rubbing a half step apart, horns carry the tune */
      const m = SONG_DEF.stand.m[x.i], c = x.ch, s32 = x.beat / 8, ce = x.P('cello');
      for (let k = 0; k < 32; k++) x.P('str')(x.t0 + k * s32, x.F(x.root - 12 + (k >= 16 && x.i % 2 ? 1 : 0)), .026 + (k % 8 === 0 ? .01 : 0), s32 * .95, -.25, .004, .02);
      for (let k = 0; k < 32; k++) x.P('str')(x.t0 + k * s32 + s32 / 2, x.F(c[1]), .016, s32 * .9, .25, .004, .02);
      ce(x.t0, x.F(x.root - 12), .16, x.beat * 2 * .98, -.1, .2, .3); ce(x.t0 + 2 * x.beat, x.F(x.root - 11), .15, x.beat * 2 * .98, -.1, .2, .3);
      x.PAD('str', x.t0, [x.F(c[2] + 12), x.F(c[2] + 13)], x.beat * 4 + .2, .02, 1600);
      if (x.i % 4 === 0) x.P('piano')(x.t0, x.F(x.root - 24), .1, 3, -.2);
      line(x, 'hrn', m, .22, { att: .08 });
      if (x.pass) line(x, 'obo', m, .07, { oct: 12, pan: .2 });
    },
    stand_a(x) {   /* round 5, take A: a scrappy survivors' band. Galloping muted guitar, a bass, the fiddle carries the tune, the accordion joins; knocks on a crate and a pipe instead of drums */
      const m = SONG_DEF.stand.m[x.i], c = x.ch, e = x.beat / 2, g = x.P('gtr'), bs = x.P('bass'), lo = [x.root - 12, x.root - 5];
      [0, 1, 1.5, 2, 3, 3.5].forEach((b, k) => lo.forEach((s2, i) => g(x.t0 + b * x.beat + i * .01, x.F(s2), k % 3 === 0 ? .2 : .12, e * .55, -.2, .003, .04)));
      [0, 2].forEach((b) => [x.root - 12, x.root - 5, x.root, c[1], c[2]].forEach((s2, i) => g(x.t0 + b * x.beat + .3 * e + i * .012, x.F(s2), .09, e * 1.6, .15)));
      bs(x.t0, x.F(x.root - 24), .45, e * 1.8); bs(x.t0 + 1.5 * x.beat, x.F(x.root - 17), .35, e * .9); bs(x.t0 + 2 * x.beat, x.F(x.root - 24), .42, e * 1.8); bs(x.t0 + 3 * x.beat, x.F(c[1] - 24), .32, e * 1.6);
      [0, 2].forEach((b) => sfx(x.c, x.out, x.t0 + b * x.beat, 'woodL' + ((x.i + b) % 3), .35, .9)); [1, 3].forEach((b) => sfx(x.c, x.out, x.t0 + b * x.beat, 'woodH' + ((x.i + b) % 3), .16, 1.1));
      if (x.i % 4 === 3) sfx(x.c, x.out, x.t0 + 3.5 * x.beat, 'metalL' + (x.i % 3), .12, 1.2);
      line(x, 'fid', m, .24, { pan: .1, att: .03, rel: .08 });
      if (x.pass) { line(x, 'acc', m, .09, { oct: -12, pan: -.25, att: .02 }); x.PAD('str', x.t0, [x.F(c[2] + 12)], x.beat * 4 + .2, .012, 1400); }
    },
    stand_b(x) {   /* round 5, take B: lean and tense. Pizzicato strings running in eighths, a muted guitar on the off-beats, a tin whistle tune (the fiddle second time), the cello creeping; one soft crate knock */
      const m = SONG_DEF.stand.m[x.i], c = x.ch, e = x.beat / 2, pz = x.P('pz'), g = x.P('gtr'), ce = x.P('cello');
      [0, 0, 7, 0, 8, 7, 3, 5].forEach((s2, k) => pz(x.t0 + k * e, x.F(x.root - 12 + (s2 === 8 && c[1] - x.root === 4 ? 9 : s2 === 3 && c[1] - x.root === 4 ? 4 : s2)), k % 2 ? .22 : .3, e * .8, k % 2 ? .2 : -.2));
      [.5, 1.5, 2.5, 3.5].forEach((b) => [x.root, c[1], c[2]].forEach((s2, i) => g(x.t0 + b * x.beat + i * .008, x.F(s2), .07, e * .4, .25, .002, .03)));
      ce(x.t0, x.F(x.root - 12), .12, x.beat * 4 * .98, -.1, .3, .4);
      sfx(x.c, x.out, x.t0, 'woodL' + (x.i % 3), .22, .85);
      line(x, x.pass ? 'fid' : 'whis', m, x.pass ? .21 : .18, { pan: .1, att: .03, rel: .08 });
    },
    tide(x) {   /* a horde or a boss: slower and heavier, great drums, a timpani roll, trembling strings, low brass swelling under the horns */
      const m = SONG_DEF.tide.m[x.i], c = x.ch, s16 = x.beat / 4;
      x.K(x.t0, 'kick', .7); [0, 1.5, 2].forEach((b, k) => x.K(x.t0 + b * x.beat, 'tom', k ? .45 : .65, .55));
      if (x.i % 2) for (let k = 0; k < 8; k++) x.P('timp')(x.t0 + 2 * x.beat + k * s16, x.F(x.root - 12), .08 + k * .03, .5);
      else x.P('timp')(x.t0, x.F(x.root - 12), .38, 1.4);
      [x.root - 12, x.root - 5, c[1]].forEach((s2) => x.P('brass')(x.t0, x.F(s2), .1, x.beat * 4 * .97, 0, .5, .4));
      for (let k = 0; k < 16; k++) x.P('str')(x.t0 + k * s16, x.F((k % 2 ? c[2] : x.root) + 12), .045, s16 * .9, k % 2 ? .3 : -.3, .004, .03);
      const ce = x.P('cello'); for (let k = 0; k < 8; k++) ce(x.t0 + k * x.beat / 2, x.F(x.root - 12), k % 2 ? .1 : .16, x.beat / 2 * .9, -.1, .004, .05);
      line(x, 'hrn', m, .28, { att: .08 }); if (x.pass || x.i >= 8) line(x, 'tpt', m, .09, { att: .05, pan: .2 });
    },
  };
  const MVOL = { corridor: 13, sunny: 2.4, firefly: 3, calm: 2.6, hearth: 2.8, western: 2.3, jig: .75, rag: 4, day: 1.5, travis: 1.6, strum: .8, lounge: .7, porch: .8, night: 1.5, danger: .45, meadow: 4.8, morning: 2.4, fair: 2.25, rain: 6.2, harvest: 3.5, lantern: 5, stand: 4.8, stand_a: 1.3, stand_b: 4.4, tide: 1.05 };   /* 3D.53 even out the moods' loudness */
  function writeBar(c, out0, t0, mood, bar) {   // schedules one bar; returns its length in seconds
    const out = c.createGain(); out.gain.value = MVOL[mood] || 1; out.connect(out0);
    const M = MOODS[mood], beat = 60 / M.bpm, len = beat * 4, [r0, q] = M.prog[bar % M.prog.length], root = fold(r0), ch = Q[q].map((s) => root + s), F = (s) => N(s);
    const phrase = Math.floor(bar / M.prog.length);
    const P = (k) => (t, f, vol, dur = 1.4, pan = 0, att, rel) => samp(c, out, t, k, f, vol, dur, pan, att, rel) || pluck(c, out, t, f, vol * .9, Math.min(2, dur), pan);
    const PAD = (k, t, fs, dur, vol, cut) => { if (!fs.every((f) => samp(c, out, t, k, f, vol, dur, 0, .5, .6))) pad(c, out, t, fs, dur, vol * .25, cut, 1.2); };
    const K = (t, k, vol, rate, alt) => kit(c, out, t, k, vol, rate) || (alt && alt());
    if (SONGS[mood]) { const r = SONGS[mood]({ c, out, t0, beat, root, ch, i: bar % M.prog.length, pass: phrase % 2, bar, P, PAD, K, F, j: () => (mr() - .5) * .018 }); return r || beat * SONG_DEF[mood].beats; }
    if (mood === 'day') {   /* folk: nylon guitar fingerpicking over soft strings, whistle tune */
      const g = P('nyl');
      if (bar % 2 === 0) PAD('str', t0, [F(root - 12), F(ch[1]), F(ch[2])], len * 2, .035, 700);
      const pat = [[-12, 0], [ch[2] - root, 1], [ch[1] - root + 12, 2], [ch[2] - root, 1], [7 - 12, 0], [ch[2] - root, 1], [ch[1] - root + 12, 2], [12, 2]];
      pat.forEach(([s, v], i) => { if (i === 7 && mr() < .4) return; g(t0 + i * beat / 2 + (i % 2 ? .012 : 0), F(root + s), [.32, .2, .17][v], v ? 1.4 : 2, [0, -.3, .3][v]); });
      if (phrase % 2 === 1) { const tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[1] + 14], rh = mr() < .5 ? [0, 1.5, 2, 3] : [0, 2, 3]; rh.forEach((b, i) => { if (mr() < .15) return; const d = (rh[i + 1] ?? 4) - b, f = F(tones[(bar + i * 2 + Math.floor(mr() * 3)) % tones.length]); if (!samp(c, out, t0 + b * beat, 'whis', f, .14, d * beat * .95, .1, .06, .15)) whistle(c, out, t0 + b * beat, f, d * beat * .95, .045); }); }
    } else if (mood === 'strum') {   /* steel guitar strumming, cajon, shaker, a lead lick */
      const g = P('gtr'), six = beat / 4, voice = [root - 12, root - 5, root, ch[1], ch[2], root + 12];
      const strum = (t, down, vol) => { const v = down ? voice : voice.slice(2).reverse(); v.forEach((s2, i) => g(t + i * (down ? .012 : .009), F(s2), vol * (down ? 1 : .65), .9, (i / 5 - .5) * .5)); };
      [[0, 1], [4, 1], [6, 0], [10, 0], [12, 1], [14, 0]].forEach(([i, d]) => strum(t0 + i * six, d, i === 0 ? .2 : .15));
      [0, 2].forEach((b) => K(t0 + b * beat, 'cajon_lo', .55, 1, () => thud(c, out, t0 + b * beat, 90, .2, .14))); [1, 3].forEach((b) => K(t0 + b * beat, 'cajon_hi', .4, 1, () => noise(c, out, t0 + b * beat, .09, .13, 1300, .9)));
      for (let i = 0; i < 16; i += 2) K(t0 + i * six, i % 4 ? 'shaker_up' : 'shaker_dn', .25);
      if (phrase % 2 === 1) { const pent = [0, 2, 4, 7, 9, 12, 14, 16].map((x) => x + 5); [0, 2, 3, 6, 8, 10, 11, 14].forEach((i, k) => { if (mr() < .2) return; g(t0 + i * six, F(pent[(k * 3 + bar * 2) % pent.length]), .2, .5, .4); }); }
    } else if (mood === 'travis') {   /* fingerstyle steel guitar: alternating bass, pinched melody, claps */
      const g = P('gtr');
      [root - 12, root - 5, root - 12, root - 5].forEach((s2, b) => g(t0 + b * beat, F(s2), .28, 1.1, -.2));
      [0, 1, 2, 3].forEach((b) => g(t0 + (b + .5) * beat, F([ch[1], ch[2], ch[1] + 12, ch[2]][b]), .15, .7, .25));
      const mel = [ch[2] + 12, ch[0] + 24, ch[1] + 12, ch[2] + 12, ch[0] + 14, ch[1] + 12], rh = phrase % 2 ? [0, 1.5, 2.5, 3] : [0, 1, 2.5];
      rh.forEach((b, i) => g(t0 + b * beat, F(mel[(i + bar) % mel.length]), .24, 1.2, .35));
      if (phrase % 2 === 1) [1, 3].forEach((b) => K(t0 + b * beat, 'clap', .35, 1, () => noise(c, out, t0 + b * beat, .06, .09, 1600, 1.4)));
      else [1, 3].forEach((b) => K(t0 + b * beat, 'shaker_dn', .25));
    } else if (mood === 'lounge') {   /* 50s swing: upright bass, brushes and ride, electric piano comping, vibraphone, muted trumpet */
      const sw = (b, off) => t0 + (b + (off ? 2 / 3 : 0)) * beat, nx = MOODS.lounge.prog[(bar + 1) % 8], nroot = fold(nx[0]);
      const bs = P('bass'); [root, root + (ch[1] - root), root + 7, nroot + (mr() < .5 ? -1 : 1)].forEach((s2, b) => bs(t0 + b * beat, F(s2 - 24), .5, beat * 1.05, 0, .005, .08));
      [[0, 0], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1]].forEach(([b, o2]) => K(sw(b, o2), 'ride', o2 ? .1 : .16, 1.1, () => clang(c, out, sw(b, o2), 3100, o2 ? .008 : .013, .35)));
      [1, 3].forEach((b) => K(t0 + b * beat, 'snare', .12, .9, () => noise(c, out, t0 + b * beat, .22, .05, 2600, .6)));
      const voic = [ch[1] + 12, ch[3] !== undefined ? ch[3] : ch[2] + 12, ch[2] + 12].map((s2) => F(s2)), ep = P('ep'); [[1, 1], [3, 0]].forEach(([b, o2]) => { if (mr() < .85) voic.forEach((f) => ep(sw(b, o2), f, .09, .55, 0, .005, .15)); });
      const vb = P('vibes'), motif = [[0, 0, 2], [0, 1, 1], [1, 1, 0], [2, 0, 3], [3, 0, 1]], half = bar % 4 < 2 || phrase % 2 === 1;
      if (half) for (const [b, o2, k] of motif) { if (mr() < .2) continue; vb(sw(b, o2), F(ch[(k + bar) % ch.length] + 12 + (k === 3 ? 12 : 0)), .17, 1.2, .2); }
      else if (phrase % 2 === 0) [[0, 0], [0, 1], [1, 1], [2, 0]].forEach(([b, o2], i) => { if (mr() < .25) return; samp(c, out, sw(b, o2), 'tpt', F(ch[(i + bar) % ch.length] + 12), .14, beat * (i === 3 ? 1.6 : .55), -.2, .02, .12); });
    } else if (mood === 'porch') {   /* banjo rolls, boom-chick bass and guitar, stomp, harmonica */
      const bj = P('banjo'), gt = P('gtr'), bs = P('bass'), roll = [0, 2, 1, 3, 0, 2, 1, 3].map((k) => [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24][k]);
      roll.forEach((s2, i) => bj(t0 + i * beat / 2 + (i % 2 ? .01 : 0), F(s2), i % 4 === 0 ? .22 : .16, .7, .3));
      [0, 2].forEach((b, i) => bs(t0 + b * beat, F(root - 24 + (i ? 7 : 0)), .5, beat * .95));
      [1, 3].forEach((b) => ch.forEach((s2, i) => gt(t0 + b * beat + i * .012, F(s2), .1, .4, -.3)));
      K(t0, 'kick', .35, 1, () => kick(c, out, t0, .05)); K(t0 + 2 * beat, 'kick', .28, 1, () => kick(c, out, t0 + 2 * beat, .04));
      if (phrase % 2 === 1 && mr() < .85) { const tn = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[0] + 12]; [[0, 1.5], [1.5, .5], [2, 1], [3, 1]].forEach(([b, d], i) => samp(c, out, t0 + b * beat, 'harp', F(tn[(i + bar) % tn.length]), .16, d * beat * .95, .15, .04, .12)); }
    } else if (mood === 'calm') {   /* slow: rolling nylon guitar, a few piano notes, warm strings */
      const g = P('nyl'); PAD('str', t0, [F(root - 12), F(ch[1]), F(ch[2])], len + .4, .028, 600);
      [root - 12, ch[2] - 12, ch[1], ch[2], root + 12, ch[2], ch[1], ch[2] - 12].forEach((s2, i) => g(t0 + i * beat / 2 + i * .004, F(s2), i === 0 ? .26 : .15, 2.2, (i % 2 ? .25 : -.25)));
      const mel = [ch[2] + 12, ch[1] + 12, ch[0] + 24, ch[1] + 12], at = phrase % 2 ? [0, 2] : [0, 1.5, 3];
      if (bar % 2 === 0 || phrase % 2) at.forEach((b, i) => samp(c, out, t0 + b * beat, 'piano', F(mel[(i + bar) % mel.length]), .2, 2.8, .1));
    } else if (mood === 'hearth') {   /* slow: steel-string fingerpicking, a long cello line, soft brushes */
      const g = P('gtr');
      [[0, root - 12], [1, ch[1]], [1.5, ch[2]], [2, root - 5], [3, ch[1] + 12], [3.5, ch[2]]].forEach(([b, s2], i) => g(t0 + b * beat, F(s2), i === 0 ? .24 : .13, 2, i % 2 ? .3 : -.2));
      if (phrase % 2 === 1 || bar % 2 === 0) { const tn = [ch[0], ch[1], ch[2], ch[1]]; samp(c, out, t0, 'cello', F(tn[bar % 4] - 12 + 12), .17, len * .98, -.15, .25, .4); }
      [1, 3].forEach((b) => K(t0 + b * beat, 'snare', .05, .8));
    } else if (mood === 'western') {   /* galloping nylon guitar, lonely whistle, muted trumpet answer, timpani */
      const g = P('nyl'), six = beat / 4;
      [[0, 1, .26], [2, 0, .14], [3, 0, .14], [4, 1, .2], [6, 0, .14], [7, 0, .14], [8, 1, .22], [10, 0, .14], [11, 0, .14], [12, 1, .2], [14, 0, .14], [15, 0, .14]].forEach(([i, full, v]) => (full ? [root - 12, root - 5, ch[1], ch[2]] : [ch[1], ch[2]]).forEach((s2, k) => g(t0 + i * six + k * .01, F(s2), v * (full ? .8 : .7), .45, (k / 3 - .5) * .4)));
      if (bar % 2 === 0) { samp(c, out, t0, 'timp', F(root - 12), .3, 1.4); PAD('str', t0, [F(root - 12), F(ch[2] - 12)], len * 2, .03, 500); }
      const tune = [[0, 2.5, 2], [2.5, .5, 1], [3, 1, 0]], alt = [[0, 1, 1], [1, 1, 2], [2, 2, 0]];
      if (phrase % 2 === 0) (bar % 2 ? alt : tune).forEach(([b, d, k]) => { const f = F(ch[k] + 12 + (k === 2 && bar % 4 === 0 ? 12 : 0)); if (!samp(c, out, t0 + b * beat, 'whis', f, .16, d * beat * .95, .1, .05, .2)) whistle(c, out, t0 + b * beat, f, d * beat * .95, .045); });
      else (bar % 2 ? tune : alt).forEach(([b, d, k]) => samp(c, out, t0 + b * beat, 'tpt', F(ch[k] + 12), .15, d * beat * .95, -.2, .03, .15));
    } else if (mood === 'jig') {   /* 6/8: running fiddle, strummed nylon guitar, bass and a soft frame-drum pulse */
      const e8 = 60 / M.bpm / 3, L = e8 * 6, g = P('nyl'), bs = P('bass'), sc = [0, 2, 4, 5, 7, 9, 11, 12].map((x) => x - 7 + 12);
      [0, 3].forEach((i) => { bs(t0 + i * e8, F(root - 24 + (i ? 7 : 0)), .45, e8 * 2.8); [root - 12, root - 5, ch[1], ch[2], root + 12].forEach((s2, k) => g(t0 + i * e8 + k * .01, F(s2), .12, e8 * 2.6)); });
      [2, 5].forEach((i) => [ch[1], ch[2]].forEach((s2, k) => g(t0 + i * e8 + k * .01, F(s2), .07, e8 * .9)));
      for (let i = 0; i < 6; i++) K(t0 + i * e8, i % 3 ? 'tom' : 'cajon_lo', i % 3 ? .1 : .3, i % 3 ? .7 : 1);
      const start = sc.indexOf(sc.find((x) => ((x - root) % 12 + 12) % 12 === 0)) || 0, shape = [[0, 2, 4, 2, 0, -1], [0, 1, 2, 4, 2, 1], [4, 2, 0, 2, 4, 7], [2, 1, 0, -1, 0, 2]][(bar + phrase) % 4];
      shape.forEach((d, i) => { const k = Math.max(0, Math.min(sc.length - 1, (start < 0 ? 0 : start) + d)); if (mr() < .08) return; samp(c, out, t0 + i * e8, 'fid', F(sc[k] + 12), i % 3 ? .12 : .16, e8 * 1.05, .2, .015, .05); });
      return L;
    } else if (mood === 'rag') {   /* honky-tonk upright: oom-pah left hand, syncopated right hand, slightly out-of-tune double */
      const pn = (t, f, v, d) => { samp(c, out, t, 'piano', f, v, d, -.1); samp(c, out, t + .006, 'piano', f * 1.006, v * .45, d, .15); };
      [0, 2].forEach((b, i) => pn(t0 + b * beat, F(root - 24 + (i ? 7 : 0)), .3, beat * .9)); [1, 3].forEach((b) => ch.forEach((s2) => pn(t0 + b * beat, F(s2 - 12 + 12), .13, beat * .5)));
      const rh = [[0, 0], [.75, 1], [1.5, 2], [2, 1], [2.75, 3], [3.5, 2]], tn = [ch[2] + 12, ch[1] + 12, ch[0] + 24, ch[2] + 12 + (q === '7' ? 3 : 2)];
      rh.forEach(([b, k], i) => { if (bar % 4 === 3 && i > 3) return; if (mr() < .1) return; pn(t0 + b * beat, F(tn[(k + bar) % tn.length]), .2, beat * .6); });
      K(t0 + beat, 'snare', .06, 1.2); K(t0 + 3 * beat, 'snare', .06, 1.2);
    } else if (mood === 'night') {   /* low strings, sparse music box and piano in a big hall, a faint heartbeat */
      PAD('str', t0, [F(root - 12), F(root - 5)], len + .3, .05, 380);
      for (let b = 0; b < 4; b++) if (mr() < (b === 0 ? .8 : .38)) { const f = F(ch[Math.floor(mr() * 3)] + 12 + (mr() < .3 ? 12 : 0)), tt = t0 + b * beat + (mr() < .3 ? beat / 2 : 0); if (!samp(c, out, tt, mr() < .5 ? 'mbox' : 'piano', f, .14, 2.6)) bell(c, out, tt, f, .05); }
      if (q === 'M' && root === 0) for (let b = 0; b < 4; b += 1) { K(t0 + b * beat, 'kick', .14, .8, () => kick(c, out, t0 + b * beat, .05)); K(t0 + b * beat + .22, 'kick', .09, .8, () => kick(c, out, t0 + b * beat + .22, .03)); }
    } else {   /* danger: cello ostinato, drums, brass stabs, timpani */
      const eighth = beat / 2, six = beat / 4, ce = P('cello');
      for (let i = 0; i < 16; i++) { const f = F(root - 12 + (i % 4 === 2 ? 12 : 0)); if (!samp(c, out, t0 + i * six, 'cello', f, .2, six * .95, 0, .003, .05)) tone(c, out, t0 + i * six, f, six * .9, 'sawtooth', .05, null, .004); }
      [0, 2].forEach((b) => K(t0 + b * beat, 'kick', .7, 1, () => kick(c, out, t0 + b * beat, .22))); if (mr() < .5) K(t0 + 2.5 * beat, 'kick', .45, 1, () => kick(c, out, t0 + 2.5 * beat, .14));
      [1, 3].forEach((b) => K(t0 + b * beat, 'snare', .5, 1, () => snare(c, out, t0 + b * beat, .1))); for (let i = 0; i < 8; i++) K(t0 + i * eighth, 'hat', i % 2 ? .12 : .2, 1, () => hat(c, out, t0 + i * eighth, i % 2 ? .025 : .04));
      if (!ch.every((s2) => samp(c, out, t0, 'brass', F(s2), .13, .45, 0, .01, .15))) stab(c, out, t0, ch.map((s2) => F(s2)), .05);
      samp(c, out, t0, 'timp', F(root - 12), .35, 1.2);
      if (bar % 4 === 3) for (let i = 0; i < 4; i++) K(t0 + 3 * beat + i * six, 'tom', .4, 1.1 - i * .08, () => tone(c, out, t0 + 3 * beat + i * six, 160 - i * 22, .12, 'sine', .14, 70));
      if (bar % 2 === 1) PAD('str', t0, [F(ch[0] + 12), F(ch[2] + 12)], len, .04, 1600);
    }
    return len;
  }
  let mood = 'day', want = 'day', bar = 0, musOut = null, layer = null, danger = false;
  /* Music chat (W102): moods cross-fade. The old tune plays one more bar while it fades out (at most 2.5 s); the new one fades in over 1.2 s */
  function crossfade(c, out, oldLayer, t, oldMood, oldBar) {
    const fade = Math.min(2.5, writeBar(c, oldLayer, t, oldMood, oldBar));
    oldLayer.gain.cancelScheduledValues(t); oldLayer.gain.setValueAtTime(1, t); oldLayer.gain.linearRampToValueAtTime(.0001, t + fade);
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + 1.2); g.connect(out);
    if (!(window.OfflineAudioContext && c instanceof OfflineAudioContext)) setTimeout(() => { try { oldLayer.disconnect(); } catch (e) { /* gone */ } }, (fade + 4) * 1000);
    return g;
  }
  /* 2 Jan (Sik Fai: "maybe don't even play the background music at all"): the opening has no music. hush(true) fades what plays and writes no more of it; hush(false) starts the tune afresh */
  let hushed = false;
  function hush(on) { on = !!on; if (on === hushed) return; hushed = on; if (!ctx || !layer) return; const t = ctx.currentTime;
    if (on) { const l = layer; l.gain.cancelScheduledValues(t); l.gain.setValueAtTime(l.gain.value, t); l.gain.linearRampToValueAtTime(0, t + .6); setTimeout(() => { try { l.disconnect(); } catch (e) { /* gone */ } }, 900); layer = ctx.createGain(); layer.connect(musOut); } else { nextNote = t + .1; bar = 0; } }
  /* 2 Jan (Sik Fai: "the gibberish noise that a lot of other games make when characters talk, not actual dialogue"): every line of a scene is mumbled by whoever says it (ZHVoice, at the end of
     this file). The same person always sounds the same. tv: heard through the small speaker of a phone or a television */
  const VOICES = { Marcus: { pitch: 100, size: 1.05, rate: 1.1, melody: .45, roughness: .2 }, Ben: { pitch: 138, size: .97, rate: 1.12, melody: .7 }, Lena: { pitch: 225, size: .84, rate: 1.22, melody: .5, breathiness: .25 }, Amy: { pitch: 195, size: .88, rate: 1.12, melody: .55, breathiness: .2 },
    'Bandaged man': { pitch: 118, size: 1, rate: 1.1, melody: .5, shakiness: .6, breathiness: .45, roughness: .25 }, 'Channel 6': { pitch: 122, size: 1, rate: 1.15, melody: .35, mouth: .9 } };
  const voiceOf = (who, sex) => { if (VOICES[who]) return VOICES[who]; let h = 7; for (const ch of String(who)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const f = sex ? sex === 'f' : h % 2, u = (h >> 3) % 100 / 100; return f ? { pitch: 185 + u * 60, size: .83 + u * .07, rate: 1.1 + u * .15, melody: .4 + u * .3, breathiness: .2 } : { pitch: 90 + u * 55, size: .96 + u * .14, rate: 1.02 + u * .15, melody: .35 + u * .3, roughness: u * .25 }; };
  let talk = null;
  function shush() { if (talk) { const x = talk; talk = null; try { x.stop(); } catch (e) { /* over */ } } }
  function speak(text, who, o) {
    shush(); if (!ctx || mode === 'off' || ctx.state !== 'running' || !window.ZHVoice || !/[a-z]/i.test(text || '')) return 0; o = o || {}; const g = ctx.createGain(); g.gain.value = .2 * (o.vol || 1); let d = g;
    if (o.tv) { const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 3000; hp.connect(lp); lp.connect(g); g.gain.value *= 1.5; d = hp; } g.connect(sfxBus);
    try { const V = voiceOf(who, o.sex), need = (text.length / 17 + .3 * (text.match(/[.!?,]/g) || []).length) / (V.rate || 1), s = ZHVoice.speak(text, { ...V, volume: o.shout ? 1 : .8, rate: Math.min(1.9, (V.rate || 1) * (o.max && need > o.max ? need / o.max : 1)), context: ctx, destination: d, onEnd: () => { if (talk === s) talk = null; setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, 300); } }); talk = s; return s.duration; } catch (e) { return 0; }   /* never in the way of the story */
  }
  function scheduler() {
    if (!ctx || mode !== 'all' || hushed) return; if (!musOut) { musOut = musicGraph(ctx, musBus); layer = ctx.createGain(); layer.connect(musOut); loadBank(ctx); }
    while (nextNote < ctx.currentTime + .6) {
      const t = Math.max(nextNote, ctx.currentTime + .05);
      if (want !== mood) { layer = crossfade(ctx, musOut, layer, t, mood, bar); mood = want; bar = 0; }
      nextNote = t + writeBar(ctx, layer, t, mood, bar++);
    }
  }
  const FIGHT_TUNES = ['corridor', 'corridor'], BIG_TUNE = 'corridor';   /* Music chat (2 Jan): fights, hordes and bosses play Dark Corridor, slow survival horror (owner: "Go with the corridor one") */ let bigFight = false;
  const NIGHT_TUNE = 'firefly';   /* Music chat (2 Jan): Firefly Lullaby is the night music (owner: "1 and 2 I like") */
  const DAY_TRACKS = ['sunny', 'meadow', 'morning', 'fair', 'rain', 'harvest'], SLOW_TRACKS = ['meadow', 'rain']; let dayN = 0, dayPick = 'sunny';   /* Music chat (W106): the Ghibli day tunes replace the 10 old ones (owner-approved, 18 Nov) */
  try { dayPick = localStorage.getItem('zhDayMusic') || 'sunny'; } catch (e) { /* storage blocked */ }   /* Sunny Patch is the default day music (Music chat, 2 Jan: the farm-life style, owner: "1 and 2 I like") */
  if (!DAY_TRACKS.includes(dayPick) && dayPick !== 'mix' && dayPick !== 'slow') dayPick = 'sunny';   /* a saved pick of an old tune moves to Sunny Patch */
  const setWant = () => { want = danger ? (bigFight ? BIG_TUNE : FIGHT_TUNES[dayN % 2]) : night ? NIGHT_TUNE : dayPick === 'mix' ? DAY_TRACKS[dayN % DAY_TRACKS.length] : dayPick === 'slow' ? SLOW_TRACKS[dayN % SLOW_TRACKS.length] : dayPick; };   /* 3D.55 'slow' = only the slow tracks */   /* 3D.51 a different day track each game day */
  // iOS rejects resume()/suspend() when the audio device is busy (a call, another app, silent switch): ignore it
  const quiet = (pr) => { if (pr && pr.catch) pr.catch(() => {}); };
  const SND = {
    unlock() {
      if (!AC || mode === 'off') return; if (!ctx) { try { ctx = new AC(); const g = build(ctx); master = g.m; sfxBus = g.s; musBus = g.mu; } catch (e) { ctx = null; return; } }
      loadBank(ctx);   /* 3D.57 recorded effects load even with music off */
      if (ctx.state === 'suspended') quiet(ctx.resume()); if (!timer) { nextNote = ctx.currentTime + .1; timer = setInterval(() => { scheduler(); engineSweep(); }, 200); }
    },
    engine(id, kind, h, lvl, pan) { try { engine(id, kind, h, lvl, pan); } catch (e) { /* ignore */ } }, get engines() { return Object.keys(engs); },
    get ambientNow() { return amb.kind; },
    ambient(kind) { if (AC) ambient(kind && AMB[kind] ? kind : null); },
    play(name, pan, far) {   /* pan: -1 left … 1 right, where it happens on the screen; far: 0 in view … 1 well outside it: softer and duller */
      if (!ctx || mode === 'off' || ctx.state !== 'running' || !FX[name]) return; const now = performance.now(); far = far || 0; const g = GAP[name] || 80, L = last[name]; if (L && now - L.t < (far < L.far - .4 ? Math.min(g, 150) : g)) return; last[name] = { t: now, far };   /* one far away does not silence the next one in view */
      try { FX[name](ctx, pan || far > .05 ? panTo(ctx, sfxBus, 1 - .65 * far, Math.max(-.6, Math.min(.6, pan || 0)), far > .05 ? 12000 * (3500 / 12000) ** far : 0) : sfxBus, ctx.currentTime + .01); } catch (e) { /* ignore */ }
    },
    hush, speak, shush, get hushed() { return hushed; }, get talking() { return !!talk; },
    music(isNight, day) { night = !!isNight; if (day != null) dayN = day; setWant(); },
    get dayMusic() { return dayPick; }, setDayMusic(p) { dayPick = p; try { localStorage.setItem('zhDayMusic', p); } catch (e) { /* storage blocked */ } setWant(); },
    tracks: DAY_TRACKS,
    danger(on, big) { danger = !!on; bigFight = !!on && !!big; setWant(); },   /* 3D.50 a horde or a fight in town */
    get mood() { return mood; },
    get mode() { return mode; },
    setMode(m) { mode = m; try { localStorage.setItem('zhSound', m); } catch (e) { /* storage blocked */ } if (m === 'off' && ctx) quiet(ctx.suspend()); else { SND.unlock(); if (ctx && ctx.state === 'suspended') quiet(ctx.resume()); } if (musBus) musBus.gain.value = m === 'all' ? 1.0 : 0; },
    cycle() { SND.setMode(mode === 'all' ? 'sfx' : mode === 'sfx' ? 'off' : 'all'); return mode; },
    pause(on) { if (!ctx) return; if (on) quiet(ctx.suspend()); else if (mode !== 'off') quiet(ctx.resume()); },
    // offline render for previews/tests: a list of [time, name] effects plus `musicSec` seconds of music
    async render(events, sec, musicSec = 0, dark = false) {
      const c = new OfflineAudioContext(2, Math.ceil(44100 * sec), 44100), g = build(c);
      await loadBank(new OfflineAudioContext(1, 1, 44100));
      for (const [t, n] of events) (n[0] === '+' ? NEWFX[n.slice(1)] : n[0] === '-' ? OLDFX[n.slice(1)] : FX[n])(c, g.s, t);   /* '+name' a remade effect, '-name' the old one */
      const md = dark === true ? 'night' : dark || 'day', o = musicSec ? musicGraph(c, g.mu) : null; let tt = .05, i = 0; while (tt < musicSec) tt += writeBar(c, o, tt, md, i++);
      const buf = await c.startRendering(); return buf.getChannelData(0);
    },
    async renderSeq(segs, sec) {   // offline: moods one after another, [[mood, seconds], ...], with the same cross-fade as the game
      const c = new OfflineAudioContext(2, Math.ceil(44100 * sec), 44100), g = build(c); await loadBank(new OfflineAudioContext(1, 1, 44100));
      const o = musicGraph(c, g.mu); let ly = c.createGain(); ly.connect(o); let tt = .05, b = 0, md = segs[0][0], end = 0;
      for (const [m, s2] of segs) { end += s2; if (m !== md) { ly = crossfade(c, o, ly, tt, md, b); md = m; b = 0; } while (tt < Math.min(end, sec - 3)) tt += writeBar(c, ly, tt, md, b++); }
      const buf = await c.startRendering(); return buf.getChannelData(0);
    },
    names: Object.keys(FX),
    bank() { return loadBank(new OfflineAudioContext(1, 1, 44100)).then(() => ({ BANK, KITB, SFXB, AMBB, INST, KIT, SFXN, AMBN, NOTES })); },   /* for tools/qa/audio_pack_check.js */
  };
  window.SND = SND;
})();
/* gibberish-voice 0.1.0 (npm), unchanged but bundled as window.ZHVoice: the mumbled voices.
MIT License

Copyright (c) 2026 enne

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE. */
var ZHVoice=(()=>{var ve=Object.defineProperty;var je=Object.getOwnPropertyDescriptor;var He=Object.getOwnPropertyNames;var Qe=Object.prototype.hasOwnProperty;var Ye=(e,n)=>{for(var t in n)ve(e,t,{get:n[t],enumerable:!0})},$e=(e,n,t,r)=>{if(n&&typeof n=="object"||typeof n=="function")for(let o of He(n))!Qe.call(e,o)&&o!==t&&ve(e,o,{get:()=>n[o],enumerable:!(r=je(n,o))||r.enumerable});return e};var Je=e=>$e(ve({},"__esModule",{value:!0}),e);var bn={};Ye(bn,{DEFAULT_VOICE:()=>Ce,presets:()=>Ke,render:()=>pn,speak:()=>dn});var ae={i:[270,2290,3010,3500],I:[390,1990,2550,3500],e:[530,1840,2480,3500],ae:[660,1720,2410,3500],a:[730,1090,2440,3400],o:[570,840,2410,3300],U:[440,1020,2240,3300],u:[300,870,2240,3300],A:[640,1190,2390,3400],er:[490,1350,1690,3300],schwa:[500,1500,2500,3500]},ke=[300,1250,2400,3400],xe=[80,100,150,250],re=[250,800,2200,3300],ie=[300,1700,2600,3500],te=[300,2e3,2300,3400],ye=[300,2100,2700,3500],Xe=[300,1500,2600,3500],b=(e,n,t)=>({manner:e,voiced:n,formants:t}),fe={sh:b("fricative",!1,ye),ch:b("fricative",!1,ye),th:b("fricative",!0,Xe),ph:b("fricative",!1,re),ng:b("nasal",!0,[280,1900,2400,3400]),ck:b("stop",!1,te),p:b("stop",!1,re),b:b("stop",!0,re),t:b("stop",!1,ie),d:b("stop",!0,ie),k:b("stop",!1,te),c:b("stop",!1,te),q:b("stop",!1,te),x:b("stop",!1,te),g:b("stop",!0,te),f:b("fricative",!1,re),v:b("fricative",!0,re),s:b("fricative",!1,ie),z:b("fricative",!0,ie),j:b("fricative",!0,ye),h:b("aspirate",!1,null),m:b("nasal",!0,[280,1e3,2300,3300]),n:b("nasal",!0,[280,1600,2600,3400]),l:b("liquid",!0,[360,1300,2800,3400]),r:b("liquid",!0,[420,1300,1600,3300]),w:b("liquid",!0,[300,700,2200,3300]),y:b("liquid",!0,[280,2200,2900,3500])},Ve=b("stop",!0,ie),H={a:["ae"],e:["e"],i:["I"],o:["a"],u:["A"],y:["I"],ee:["i"],ea:["i"],ie:["i"],ei:["e","i"],ey:["e","i"],ai:["e","i"],ay:["e","i"],oo:["u"],ou:["a","U"],ow:["o","U"],oa:["o","U"],oe:["o","U"],oi:["o","i"],oy:["o","i"],au:["o"],aw:["o"],ue:["u"],ui:["u"],ew:["i","u"],ia:["i","A"],io:["i","o"],eo:["i","o"],ua:["u","a"]},Ae={a:["e","i"],e:["i"],i:["a","i"],o:["o","U"],u:["u"],y:["a","i"]},Te={a:["a"],e:["i"],i:["a","i"],o:["o","U"],u:["u"],y:["a","i"]},Me=new Set("a an the and or but of to in on at by for with from as is am are was were be it its i you he she we they me him her us them my your his our their this that do does did has have had will would can could shall should not no so if then than i'm it's you're don't can't let's".split(" "));function ce(e){let n=e>>>0;return()=>{n=n+1831565813>>>0;let t=n;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}}function oe(e,n=0){let t=(2166136261^n)>>>0;for(let r=0;r<e.length;r++)t^=e.charCodeAt(r),t=Math.imul(t,16777619)>>>0;return t}var Ie={none:0,comma:1,dash:2,period:3,ellipsis:4,exclaim:5,question:6},Ze=/[\p{L}\p{M}\p{N}'’]+|\.{2,}|…|\s[-–—]+\s|[–—]+|[.,;:!?\n]/gu,en=/[\p{L}\p{N}]/u,nn=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Yi}]/u,Fe=["a","e","i","o","u","ae","A","I","U"],Pe=["","k","s","t","n","h","m","y","r","w","g","d","b","p"];function tn(e){if(e.length>1&&e.includes("."))return"ellipsis";switch(e.trim()[0]){case"\u2026":return"ellipsis";case",":case";":case":":return"comma";case"!":return"exclaim";case"?":return"question";case".":case`
`:return"period";default:return"dash"}}function ze(e){let n=[],t=[];for(let r of e.matchAll(Ze)){let o=r[0],l=r.index;if(en.test(o)){let s=on(o,l);s.syllables.length>0&&t.push(s);continue}let i=tn(o),m=l+o.length;if(t.length>0)n.push({words:t,ending:i,end:m}),t=[];else{let s=n[n.length-1];s&&o!==`
`&&(Ie[i]>Ie[s.ending]&&(s.ending=i),s.end=m)}}return t.length>0&&n.push({words:t,ending:"none",end:t[t.length-1].end}),n}function on(e,n){let t=e.toLowerCase().replace(/’/g,"'"),r=[],o=[],l=[],i=!1,m=!1,s=0,y=()=>{o.length&&r.push(...sn(o)),o=[]},N=()=>{for(let c=0;c<l.length;c+=2){let p=l.slice(c,c+2);r.push(Be(p.map(v=>v.ch).join(""),p[0].index))}l=[]},O=0;for(let c of e){let p=n+O;if(O+=c.length,c==="'"||c==="\u2019"||/\p{M}/u.test(c))continue;/\p{L}/u.test(c)&&(s++,c!==c.toLowerCase()&&(i=!0),c!==c.toUpperCase()&&(m=!0));let v=c.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();if(/^[a-z]+$/.test(v)){N();for(let C of v)o.push({ch:C,index:p,marked:v!==c.toLowerCase()})}else/\p{N}/u.test(c)||nn.test(c)?(y(),N(),r.push(Be(c,p))):/\p{L}/u.test(c)&&(y(),l.push({ch:c,index:p,marked:!1}))}y(),N();let L=n+e.length;r.forEach((c,p)=>{c.start=p===0?n:Math.max(c.start,r[p-1].start),c.end=p===r.length-1?L:r[p+1].start});let h=Me.has(t);if(!h&&r.length>0){let c=r.length>1&&/(tion|sion|ic|ique)$/.test(t)?r.length-2:0;r[c].stressed=!0}return{syllables:r,shout:s>=2&&i&&!m,minor:h,start:n,end:L}}function Be(e,n){let t=oe(e),r=Pe[t%Pe.length];return{vowels:[Fe[(t>>>8)%Fe.length]],onset:r?[fe[r]]:[],coda:[],start:n,end:n+e.length,stressed:!1}}var me=e=>e!==void 0&&"aeiou".includes(e);function sn(e){let n=e.map(s=>s.ch).join(""),t=n.length,r=[];for(let s=0;s<t;s++){let y=n[s];me(y)?r.push(y==="u"&&n[s-1]==="q"?"c":"v"):y==="y"?r.push(s>0&&!me(n[s+1])?"v":"c"):y==="w"?r.push(s>0&&r[s-1]==="v"&&!me(n[s+1])?"v":"c"):y==="g"&&n[s+1]==="h"&&s>0&&r[s-1]==="v"?(r.push("silent","silent"),s++):r.push("c")}let o=[];for(let s=0;s<t;s++){if(r[s]!=="v")continue;let y=s;for(;s+1<t&&r[s+1]==="v";)s++;o.push({from:y,to:s+1})}let l=-1,i=o[o.length-1];if(o.length>1&&i&&i.from===t-1&&n[t-1]==="e"&&!e[t-1].marked&&r[t-2]==="c"){o.pop(),r[t-1]="silent";let s=o[o.length-1];s.to-s.from===1&&i.from-s.to===1&&(l=o.length-1)}if(o.length===0)return[{vowels:["schwa"],onset:le(We(n,r,0,t).map(s=>s.consonant)),coda:[],start:e[0].index,end:e[t-1].index+1,stressed:!1}];let m=o.map((s,y)=>({vowels:rn(n,s.from,s.to,y===l,o.length,y),onset:[],coda:[],start:e[s.from].index,end:e[s.to-1].index+1,stressed:!1}));for(let s=0;s<=o.length;s++){let y=s===0?0:o[s-1].to,N=s===o.length?t:o[s].from,O=We(n,r,y,N);if(O.length===0)continue;let L=O.map(h=>h.consonant);if(s===0)m[0].onset=le(L),m[0].start=e[O[0].pos].index;else if(s===o.length)m[s-1].coda=le(L);else{let h=O.length<=1?0:1;m[s-1].coda=le(L.slice(0,h)),m[s].onset=le(L.slice(h)),m[s].start=e[O[h].pos].index}}return m}function le(e){return e.length>2?[e[0],e[e.length-1]]:e}function We(e,n,t,r){var l;let o=[];for(let i=t;i<r;i++){if(n[i]!=="c")continue;let m=fe[e.slice(i,i+2)];if(m&&i+1<r&&n[i+1]==="c")o.push({consonant:m,pos:i}),i++;else{let s=e[i];o.push({consonant:(l=fe[s==="u"?"w":s])!=null?l:Ve,pos:i})}}return o}function rn(e,n,t,r,o,l){var L,h,c,p;let i=e.slice(n,t),m=e[t],s=l===o-1;if(r)return(L=Ae[i])!=null?L:H[i];if(i.length===1){if(m==="r"&&!me(e[t+1])&&e[t+1]!=="y"){if("eiu".includes(i))return["er"];if(i==="a")return["a"];if(i==="o")return["o"]}if(s&&t===e.length){if(o===1)return(h=Te[i])!=null?h:H[i];if(i==="y"||i==="i")return["i"];if(i==="o")return["o","U"];if(i==="a")return["A"]}if(e.startsWith("gh",t)||e.startsWith("ld",t))return(c=Ae[i])!=null?c:H[i]}let y=(p=H[i])!=null?p:H[i.slice(0,2)];if(y)return y;let N=H[i[0]],O=H[i[i.length-1]];return[N[0],O[O.length-1]]}var an=.15,cn=.02,Ue=.07,ln={none:0,comma:.22,dash:.3,period:.42,question:.42,exclaim:.42,ellipsis:.65},un={stop:{voiced:{length:.14,voice:.12,noise:0,pull:.65,transition:.012,bright:-6},voiceless:{length:.16,voice:0,noise:0,pull:.65,transition:.01,bright:0}},fricative:{voiced:{length:.18,voice:.25,noise:.12,pull:.6,transition:.02,bright:-2},voiceless:{length:.2,voice:0,noise:.2,pull:.6,transition:.02,bright:0}},aspirate:{voiced:{length:.15,voice:.05,noise:.42,pull:0,transition:.02,bright:0},voiceless:{length:.15,voice:.05,noise:.42,pull:0,transition:.02,bright:0}},nasal:{voiced:{length:.2,voice:.42,noise:0,pull:.85,transition:.03,bright:-7},voiceless:{length:.2,voice:.42,noise:0,pull:.85,transition:.03,bright:-7}},liquid:{voiced:{length:.18,voice:.55,noise:0,pull:.8,transition:.035,bright:-3},voiceless:{length:.18,voice:.55,noise:0,pull:.8,transition:.035,bright:-3}}},$=e=>un[e.manner][e.voiced?"voiced":"voiceless"],de=(e,n,t)=>e+(n-e)*t,ue=(e,n,t)=>[de(e[0],n[0],t),de(e[1],n[1],t),de(e[2],n[2],t),de(e[3],n[3],t)];function Se(e,n){let t=ze(e),r=ce(oe(e,n.seed)),o=[],l=new Array(e.length).fill(NaN),i=an/n.rate,m=1/n.size,s=n.melody,y=1-.94*n.breathiness**2,N=.03+2.2*n.breathiness**2,O=.2+.8*n.mouth,L=(n.mouth-.75)*10,h=a=>{let g=ue(ke,a,O);return[g[0]*m,g[1]*m,g[2]*m,g[3]*m]},c=a=>n.pitch*2**(a/12),p=cn,v={t:0,voice:0,noise:0,f:h(ae.schwa),pitch:n.pitch,bright:L};o.push(v);let C=(a,g,d,A,S,B)=>{let k={t:Math.max(a,v.t+.001),voice:g*y,noise:d+g*N,f:A,pitch:c(S),bright:B+L};o.push(k),v=k},J=a=>C(a,0,0,v.f,Math.log2(v.pitch/n.pitch)*12,v.bright-L);for(let a of t){let g=a.words.reduce((f,F)=>f+F.syllables.length,0),d=a.ending,A=d==="exclaim",S=A?4*s:0,B=A?1.12:1,k=0;a.words.forEach((f,F)=>{f.syllables.forEach((x,U)=>{let D=g>1?k/(g-1):0,G=g-1-k,M=G===0;k++;let E=i*(.92+.16*r());x.stressed&&(E*=1.15),f.minor&&(E*=.8),x.vowels.length>1&&(E*=1.15),E*=1+.06*(x.onset.length+x.coda.length),M&&d!=="none"&&(E*=1.35),d==="ellipsis"&&G<2&&(E*=1.3),f.shout&&(E*=1.1);let ee=(1.2-2.4*D)*1.5*s,V=x.stressed?2.2*s:f.minor?-.5*s:0,ne=(r()-.5)*2*s,q=f.shout?3+2*s:0,W=ee+ne+S+q,K=W+V,R=W-.4*s;M&&(d==="question"?(K=W+3*s,R=W+10*s):d==="comma"?R=W+1.5*s:d==="ellipsis"?R=W-3*s:R=W-4*s);let j=(x.stressed?1:f.minor?.72:.84)*(1-.15*D)*B;f.shout&&(j*=1.35),d==="ellipsis"&&G<2&&(j*=.6);let Y=(f.shout?4:0)+(A?1.5:0)+(x.stressed?.5:0),w=p;if(Q(x,w,E,j,W,K,R,Y,U===0),_(x,w,w+E),p=w+E,U===f.syllables.length-1&&F<a.words.length-1){let se=i*.16;C(p+se*.5,.05,0,v.f,R,Y),p+=se}})}),J(p+Ue),p+=Ue+ln[d]/n.rate}function Q(a,g,d,A,S,B,k,f,F){var Y;let x=ae[a.vowels[0]],U=ae[a.vowels[a.vowels.length-1]],D=Math.min(.45,a.onset.reduce((w,T)=>w+$(T).length,0))*d,G=Math.min(.35,a.coda.reduce((w,T)=>w+$(T).length*.8,0))*d,M=g+D,E=g+d-G,ee=E-M;a.onset.length===0&&F&&C(g,0,0,h(x),S,f);let V=g,ne=D/Math.max(1e-6,a.onset.reduce((w,T)=>w+$(T).length,0)*d);for(let w of a.onset){let T=$(w).length*d*ne;X(w,V,V+T,x,A,S,f),V+=T}let q=a.onset[a.onset.length-1];if((q==null?void 0:q.manner)==="stop"&&!q.voiced){let w=h(ue(x,(Y=q.formants)!=null?Y:x,.5));C(M+.006,.08*A,.35*A,w,S,f+2)}let W=Math.min(.035,ee*.3);C(M+W,A*.92,0,h(x),S,f);let K=a.vowels.length>1?ue(x,U,.25):x;C(M+ee*.5,A,0,h(K),B,f);let R=a.vowels.length>1?U:ue(x,ae.schwa,.12);C(E,A*.8,0,h(R),k,f),V=E;let j=G/Math.max(1e-6,a.coda.reduce((w,T)=>w+$(T).length*.8,0)*d);for(let w of a.coda){let T=$(w).length*.8*d*j;X(w,V,V+T,U,A,k,f),V+=T}}function X(a,g,d,A,S,B,k){let f=$(a),F=h(a.formants?ue(A,a.formants,f.pull):A),x=Math.min(f.transition,(d-g)*.5);C(g+x,f.voice*S,f.noise*S,F,B,k+f.bright),C(d,f.voice*S,f.noise*S,F,B,k+f.bright)}function _(a,g,d){let A=Math.max(1,a.end-a.start);for(let S=a.start;S<a.end;S++)l[S]=g+(S-a.start)/A*(d-g)}let Z=0;for(let a=0;a<l.length;a++)Number.isNaN(l[a])?l[a]=Z:Z=l[a];return{keys:o,duration:v.t+.05,charTimes:l}}var pe;function hn(){if(pe)return pe;let e=globalThis.AudioContext;if(!e)throw new Error("gibberish-voice: no AudioContext available. In Node, pass one in, e.g. `speak(text, { context: new AudioContext() })` with AudioContext from 'node-web-audio-api'.");return pe=new e,pe}var qe=new WeakMap,ge=3;function fn(e){let n=qe.get(e);if(n)return n;let t=e.sampleRate,r=Math.floor(t*ge),o=ce(2654435769),l=e.createBuffer(1,r,t),i=l.getChannelData(0);for(let h=0;h<r;h++)i[h]=o()*2-1;let m=e.createBuffer(1,r,t),s=m.getChannelData(0),N=ge*5,O=Array.from({length:N},()=>o()*2-1),L=r/N;for(let h=0;h<r;h++){let c=h/L,p=Math.floor(c),v=O[p%N],C=O[(p+1)%N],J=(1-Math.cos((c-p)*Math.PI))/2;s[h]=v+(C-v)*J}return n={noise:l,wander:m},qe.set(e,n),n}function Ge(e,n){let r=new Float32Array(65),o=new Float32Array(65);for(let l=1;l<=64;l++)o[l]=1/l**n;return e.createPeriodicWave(r,o)}function mn(){let n=new Float32Array(2048);for(let t=0;t<2048;t++){let r=t/2047*2-1;n[t]=Math.tanh(1.5*r)/Math.tanh(1.5)}return n}var be,_e=(e,n,t)=>Math.min(t,Math.max(n,e));function we(e,n,t,r={}){var T,se,Le,Ee;let o=(T=r.context)!=null?T:hn(),l="startRendering"in o;!l&&o.state==="suspended"&&o.resume().catch(()=>{});let i=(se=r.when)!=null?se:o.currentTime+.02,m=i+e.duration,s=ce(oe(t,n.seed^1540483477)),{noise:y,wander:N}=fn(o),O=o.sampleRate*.45,{breathiness:L,roughness:h,shakiness:c,melody:p}=n,v=o.createOscillator();v.setPeriodicWave(Ge(o,1.05+.5*L-.15*h));let C=o.createOscillator();C.setPeriodicWave(Ge(o,1.4));let J=o.createGain();J.gain.value=.55*_e((h-.25)/.75,0,1);let Q=o.createBufferSource();Q.buffer=y,Q.loop=!0;let X=o.createBiquadFilter();X.type="highpass",X.frequency.value=400;let _=o.createBufferSource();_.buffer=N,_.loop=!0,_.playbackRate.value=.6;let Z=o.createGain();Z.gain.value=10*p+25*h+15*c;let a=o.createBufferSource();a.buffer=N,a.loop=!0,a.playbackRate.value=9;let g=o.createGain();g.gain.value=70*h**1.3+3*Math.min(1,p*3);let d=o.createOscillator();d.frequency.value=4.5+(s()-.5)*.8;let A=o.createGain();A.gain.value=90*c;let S=o.createGain();S.gain.value=.35*c;let B=o.createGain();B.gain.value=.3*h;for(let u of[Z,g,A])u.connect(v.detune),u.connect(C.detune);_.connect(Z),a.connect(g),a.connect(B),d.connect(A),d.connect(S);let k=o.createGain(),f=o.createGain(),F=o.createGain();S.connect(F.gain),B.connect(F.gain),v.connect(k),C.connect(J).connect(k),Q.connect(X).connect(f),k.connect(F),f.connect(F);let x=xe.map(()=>{let u=o.createBiquadFilter();return u.type="lowpass",u}),U=o.createBiquadFilter();U.type="highshelf",U.frequency.value=2200;let D=o.createGain();D.gain.value=.16;let G=o.createWaveShaper();G.curve=be!=null?be:be=mn();let M=o.createGain();M.gain.value=n.volume;let E=F;for(let u of x)E=E.connect(u);E.connect(U).connect(D).connect(G).connect(M),M.connect((Le=r.destination)!=null?Le:o.destination);let ee=1+.8*L,V=(u,I)=>{let z=e.keys;u.setValueAtTime(I(z[0]),i);for(let P=1;P<z.length;P++)u.linearRampToValueAtTime(I(z[P]),i+z[P].t)};V(k.gain,u=>u.voice),V(f.gain,u=>u.noise),V(v.frequency,u=>u.pitch),V(C.frequency,u=>u.pitch/2),V(U.gain,u=>u.bright),x.forEach((u,I)=>{let z=xe[I]*ee;V(u.frequency,P=>Math.min(P.f[I],O)),V(u.Q,P=>_e(20*Math.log10(Math.min(P.f[I],O)/z),0,30))});let ne=[v,C,Q,_,a,d],q=u=>s()*ge*u%ge;v.start(i),C.start(i),d.start(i),Q.start(i,q(1)),_.start(i,q(1)),a.start(i,q(1));let W=m+.05;for(let u of ne)u.stop(W);let K=!1,R,j,Y=new Promise(u=>j=u),w=()=>{var u;K||(K=!0,R!==void 0&&clearInterval(R),M.disconnect(),j(),(u=r.onEnd)==null||u.call(r))};if(v.onended=w,r.onChar&&!l){let u=r.onChar,I=[],z=0;for(let he of t)I.push({char:he,index:z,time:(Ee=e.charTimes[z])!=null?Ee:0}),z+=he.length;let P=0,Re=()=>{let he=o.currentTime-i;for(;P<I.length&&I[P].time<=he;){let Ne=I[P++];u(Ne.char,Ne.index)}P>=I.length&&R!==void 0&&(clearInterval(R),R=void 0)};R=setInterval(Re,8),Re()}return{duration:e.duration,startTime:i,done:Y,stop(){if(K)return;R!==void 0&&clearInterval(R),R=void 0;let u=o.currentTime,I=Math.max(u,i);M.gain.cancelScheduledValues(u),M.gain.setValueAtTime(M.gain.value,u),M.gain.linearRampToValueAtTime(0,I+.03);for(let z of ne)z.stop(I+.04)}}}var Ce={pitch:130,size:1,rate:1,melody:.5,breathiness:.15,roughness:.1,shakiness:0,mouth:.75,volume:.8,seed:0},De={pitch:[30,1200],size:[.5,2],rate:[.25,4],melody:[0,1],breathiness:[0,1],roughness:[0,1],shakiness:[0,1],mouth:[0,1],volume:[0,1],seed:[-1/0,1/0]};function Oe(e={}){let n={...Ce};for(let t of Object.keys(De)){let r=e[t];if(typeof r=="number"&&Number.isFinite(r)){let[o,l]=De[t];n[t]=Math.min(l,Math.max(o,r))}}return n}var Ke={man:{pitch:112,size:1,rate:1,melody:.45,breathiness:.12,roughness:.12,mouth:.75},woman:{pitch:205,size:.86,rate:1.05,melody:.6,breathiness:.28,roughness:.05,mouth:.8},child:{pitch:290,size:.74,rate:1.15,melody:.8,breathiness:.2,roughness:.04,mouth:.85},elder:{pitch:150,size:.97,rate:.78,melody:.5,breathiness:.42,roughness:.3,shakiness:.65,mouth:.6},orc:{pitch:68,size:1.3,rate:.85,melody:.3,breathiness:.18,roughness:.75,mouth:.6},giant:{pitch:50,size:1.6,rate:.6,melody:.25,breathiness:.1,roughness:.45,mouth:.7},goblin:{pitch:330,size:.78,rate:1.45,melody:.95,breathiness:.1,roughness:.4,mouth:.8},fairy:{pitch:560,size:.62,rate:1.4,melody:.85,breathiness:.5,roughness:0,mouth:.9},pirate:{pitch:118,size:1.08,rate:.95,melody:.55,breathiness:.2,roughness:.45,mouth:.22},robot:{pitch:120,size:1,rate:1,melody:0,breathiness:0,roughness:0,shakiness:0,mouth:.9},ghost:{pitch:160,size:.92,rate:.7,melody:.6,breathiness:.95,roughness:0,shakiness:.3,mouth:.7},sage:{pitch:95,size:1.1,rate:.72,melody:.35,breathiness:.3,roughness:.2,shakiness:.15,mouth:.55}};function dn(e,n={}){let t=Oe(n);return we(Se(e,t),t,e,n)}async function pn(e,n={}){var m,s;let t=(m=n.OfflineAudioContext)!=null?m:globalThis.OfflineAudioContext;if(!t)throw new Error("gibberish-voice: no OfflineAudioContext available. In Node, pass the one from 'node-web-audio-api'.");let r=Oe(n),o=Se(e,r),l=(s=n.sampleRate)!=null?s:44100,i=new t(1,Math.max(1,Math.ceil((o.duration+.1)*l)),l);return we(o,r,e,{context:i,when:0}),i.startRendering()}return Je(bn);})();
