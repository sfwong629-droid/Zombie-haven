# Survivor behaviour study (20 Dec 2026)

## The short answer

The workers are mostly fine. The problem is the fighters at night. Nine in ten people who go down are fighters, four in five go down at night, and three in four go down outside the wall line. More than four in ten are caught while falling back hurt, not in the fight itself.

What makes sense for the game, best first:

1. **Put the run-inside rule in the game** (with one small addition). It does what it should at level 15 and costs nothing at level 9.
2. **At night, fighters hold the walls.** They fight from inside the walls and don't go out through the gates, except to carry someone in.
3. **Nobody fights alone at night.** A fighter waits for a partner, or fights from a guard post.
4. **When hurt, fall back to the nearest door or friend**, not across town to the medic.
5. **Scavengers are not front-line fighters at night.** By day they fight as now; at night they stay inside the walls as a reserve.
6. Small one: fighters stand still "catching breath" for about a quarter of the day. Shorter, or give them something to do.

Nothing in the game was changed for this study.

## What survivors do today

The game sorts people into two groups. **Fighters** are Guards, Police Officers and Scavengers. **Workers** are everyone else.

| | Workers | Fighters |
|---|---|---|
| **By day** | Work their shift (about half the day), gather and carry (15 to 20%), eat, drink and rest (15 to 18%) | Fight (30 to 45%), stand "catching breath" after a fight (22 to 28%), stroll (10 to 15%), in care (5 to 10%) |
| **At night** | Asleep in bed (about 60%), eat and drink (14%), carry (7%), hiding (2 to 5%) | Fight (16 to 23%), eat and drink (about 20%), asleep (14 to 24%), down (8 to 13%) |
| **A zombie comes close** | Run for the nearest building that is not open-air, stay in until the door is clear; fight back only when cornered | Go after it if it's in town or within 2.5 tiles of the edge (6 tiles by day, the dawn sweep); defend anyone being bitten first |
| **Hurt** | Go to the medical building when the town is quiet | Below the retreat bar (35% by default), head for the medical building, or hide if there is none; two zombies on you under 45% also sends you back |
| **Night** | Bed from about 20:00 to 06:00 | No watch rota: each fighter sleeps when tired, so roughly a fifth of them are asleep at any hour of the night |

## Who goes down, and why

12 runs: the level 9 and level 15 test towns, normal player, three seeds, 8 to 10 game days each, with the run-inside rule on and off. 281 people went down in 112 game days.

- **91% were fighters.** Workers almost never go down.
- **80% at night** (20:00 to 06:00).
- **75% outside the wall line** (between 33% and 91% from run to run, above half in 10 of 12 runs). 59% of all downs were fighters outside the walls at night.
- **43% were caught while falling back hurt** ("Cornered" or "Badly hurt, hiding"). The other half went down mid-fight.
- **Fighting alone:** 34 to 51% of fighting time, no other fighter within 3 tiles.
- **Scavengers go down far more than Guards.** At level 15 there are 4 Scavengers to 8 Guards, but Scavengers took 40 to 45 downs against 19 to 34 for the Guards: about three times as often each.
- **Deaths** come from those downs: most were "did not wake from bite fever" (a bite while down), plus a few "lost on a trip" (expeditions, not town fights).
- **What knocks them down:** walkers (35%), runners (15%), raiders (10%), then diggers, crawlers and dogs.

### Why the fighters end up outside

At night a fighter chases any zombie within 2.5 tiles past the edge of town. People walk through gates; zombies have to break them. So when a zombie is bashing the wall from outside, a fighter walks out through the gate, often alone, to fight it in the dark, while more come. When they get hurt they turn for the medical building, which can be across town and back through the gate, and get caught on the way.

## The run-inside rule (on the study branch)

A worker outside by day who sees 3 or more zombies within 7 tiles heads indoors before they arrive, and comes out once the door is clear.

| | Level 9, off | Level 9, on | Level 15, off | Level 15, on |
|---|---|---|---|---|
| Workers near a zombie, outdoors, per day hour | 0.23 | 0.29 | 0.71 | **0.47** |
| Workers knocked down (28 game days) | 6 | 2 | 11 | **6** |
| Everyone knocked down, per 10 days | 22.9 | 22.1 | 32.1 | 23.2 |
| Deaths, per 10 days | 2.5 | 2.1 | 4.3 | 3.6 |

- At level 15 it cuts the time workers spend near zombies by a third, and roughly halves worker downs. Run by run: two seeds dropped a lot (0.82 to 0.35, 0.78 to 0.40); the third rose a little (0.55 to 0.64).
- At level 9 workers are rarely near zombies anyway, so it changes little and costs nothing: work and gathering time were the same.
- The drop in total downs at level 15 is mostly fighters, so part of it is luck. The worker numbers are the real effect.
- **Add:** workers repairing a wall are not covered by the rule today. Repairs happen at the wall, so they are the most exposed. Add them.

**Recommendation: merge it, with wall repairers added.**

## Recommendations in detail

### 1. Merge the run-inside rule
As above. It needs your yes because it changes the game.

### 2. At night, fighters hold the walls
- From 20:00 to 06:00 a fighter only goes after zombies inside the walls, or ones they can hit from inside (people can already strike across a wall; zombies can't bite through one).
- They do not leave through a gate at night, except to carry someone in.
- If there are no walls yet (early levels), nothing changes.
- **Why:** three in four downs happen outside the wall line, mostly at night. This turns the walls into what the player built them for.
- **Watch for:** zombies left bashing the walls for longer. The wall repairs and the dawn sweep already deal with that.

### 3. Nobody fights alone at night
- At night a fighter only engages a zombie away from a guard post if another fighter is with them or coming; otherwise they hold and call for help.
- **Why:** a third to a half of fighting is done alone, and a lone fighter can't be pulled out when hurt.

### 4. Fall back to the nearest door or friend
- A hurt fighter first heads for the nearest building, or the nearest group of fighters, and walks to the medical building only once nobody is chasing them.
- **Why:** 43% of downs happen during the retreat, not the fight.

### 5. Scavengers are a night reserve
- By day Scavengers fight as now. At night they defend inside the walls only, like rule 2, and never take the front.
- **Why:** they are the most-downed job by far, and many are low level (almost 4 in 10 of all downs were level 1 or 2 survivors).
- **Alternative:** keep them as full fighters but have the game prefer Guards and Police for guard posts and the front. Rule 2 helps either way.

### 6. Less standing around
- After every fight, a fighter stands still "catching breath" for 8 to 18 game minutes. Fighters spend about a quarter of the day this way.
- Shorten it, or use the time to reload, pick up a bag nearby, or walk back to their post. This is about how the town looks, not about deaths.

### Things that look right and should stay
- Workers keep their shifts, sleep at night, and hide when attacked.
- Carriers deliver first and fight only when cornered.
- The last two standing hide instead of fighting.
- Fighters defend anyone being bitten first.

## Human-like reactions: sizing up the danger (added 20 Dec)

Survivors should size up what is coming and pick one of four reactions, the way a person would. Today a healthy fighter stands their ground against any crowd, and that is where most downs start.

### What the runs show
6 more runs (levels 9 and 15, three seeds, 7 game days each), sampling every fighter in a fight every 4 game minutes:

| Zombies within 4 tiles | Share of fighting time | Share of downs |
|---|---|---|
| 1 | 73% | 29% |
| 2 to 3 | 18% | 23% |
| 4 to 6 | 4% | 13% |
| 7 or more | 6% | 35% |

- A minute against 7 or more zombies is about 15 times as risky as a minute one-on-one.
- In half of those moments the fighter was at 80% health or more, so "fall back when hurt" never fires for them.
- In 86% of those moments another fighter was within 4 tiles: pairs get swamped too.
- Guns were in hand for only 3% of fighting time in the test towns, so the gun reactions are a design pick, not measured.

### How a survivor decides
Twice a second, danger against nerve.
- Danger: zombies within 5 tiles coming their way. Walker 1, runner or dog 1.5, brute 3, boss 6. Night counts half again.
- Nerve: Guard or Police 4, Scavenger 3, worker 1; +2 per fighter friend within 4 tiles; +2 behind a wall or at a post; +1 for a gun; Brave +1, Cautious -1; times health.

| Danger against nerve | Reaction | What you see |
|---|---|---|
| Up to equal | Stand and fight | As today |
| Up to twice | Give ground | Gun: step back between shots, keeping zombies at two-thirds of range, towards friends or a wall. Melee: step back after each swing towards the nearest friend |
| Up to three times | Fall back | Move quickly to the nearest friends, wall or door; swing at anything that catches up; shout "Too many! Fall back!", pulling nearby fighters to the same spot |
| More than three times, or alone and badly hurt | Run | Sprint for the nearest building |

Then they regroup: each friend who joins adds nerve, so a group of three or four turns and fights.

### Examples
- Guard with a rifle, full health, 6 walkers by day: danger 6, nerve 5. Gives ground, backing off between shots.
- Same Guard alone at night, 12 walkers: danger 18, nerve 5. Runs for the nearest door.
- Four Guards together on the wall against those 12: danger 18, nerve 13. Give ground but hold together.
- Scavenger at half health, 3 runners: danger 4.5, nerve 1.5. Falls back to friends (running in the open is no use against runners).

### Small things that make it feel human
- You can't outrun everything: survivors run 0.029, walkers 0.013, runners 0.027, dogs 0.034. Against runners and dogs, close up with friends instead of running.
- Only back off towards friends or a wall, never into another zombie.
- Keep a reaction at least 3 seconds, so nobody dithers.
- Bubbles: "Too many!", "Fall back!", "On me!", "Reloading, cover me!", "Run!"; the survivor card shows the reaction as the reason.
- Workers use the same rule with low nerve; the run-inside rule is its simplest form.

### How it fits with the five rules
It is the general form of rule 4, and most of rule 3 follows from it. Same fight and retreat code as the night rules, so build and test it in the same piece of work. Number to watch: share of downs starting in a crowd of 7 or more (35% today). Watch for fighters getting too careful; the thresholds are tunable.

## Daily life and personalities

Survivors should run on their own clocks and act from a personality the player can see in what they do. Today the whole town works, eats and sleeps almost in step. The one trait each person has mostly changes numbers nobody sees. This section went through three rounds of polish; what each round found is at the end.

### The whole town runs on one clock

Share of workers doing each thing, by hour, from the 12 test runs:

| Hour | Working | Eating, drinking, resting | Asleep |
|---|---|---|---|
| 11:00 | 58% | 6% | 0% |
| 12:00 | 8% | 45% | 0% |
| 17:00 | 63% | 10% | 0% |
| 18:00 | 9% | 60% | 0% |
| 03:00 | 0% | 8% | 69% |

- At 12:00 and 18:00 half the town downs tools in the same hour and walks to the same buildings.
- Nobody ever naps by day, however tired.
- Today each person has one trait out of 8 (Brave, Cautious, Hard-working, Caring, Loner, Big Eater, Scrounger, Night Owl), mostly hidden percentages.
- Newcomers already arrive with a line such as "Afraid of the dark", "Hums while working" or "Up before dawn, every day". It is only text: nothing they do follows from it.
- Mood (♥ 0 to 100) changes the face bubble, moving in, babies and the Hollow's lure, but not how anyone works or spends their time.
- Grief is town-wide: everyone is sad for 18 hours, friend or stranger.

### Personality

Every survivor gets five dials, a sleep type, a habit or two, and likes and dislikes.

**Five dials.** Each is low, middle or high. Most people are middling on most dials; only one or two stand out, and that is what makes them recognisable.

| Dial | Low | High | What it changes |
|---|---|---|---|
| **Nerve** | Jumpy | Steady | The danger-and-nerve rule; how long a bad night stays with them; going out past the walls |
| **Drive** | Easy-going | Hard-working | How long they work, how often they take breaks, staying late when the town is short |
| **Social** | Private | Outgoing | Chats, campfire, eating with others, how fast they make friends |
| **Heart** | Looks after number one | Big-hearted | Sharing food when stocks are low, helping the hurt, carrying someone in, taking a newcomer under their wing |
| **Outlook** | Gloomy | Cheerful | How fast their mood falls and recovers; jokes and songs; lifting the people around them |

**Sleep type:** early bird (up from 5:00), regular, or night owl (up until 2:00, sleeps until 9:00). Owls are the natural night watch and night-shift staff.

**Habits:** one or two small things they do, from a list of about 20. Each one does something you can see:

| Habit | What you see |
|---|---|
| Hums while working | A 🎶 bubble at work; workmates' mood up a little |
| Tells terrible jokes | Groans around the campfire; Cheerful people laugh, Gloomy ones walk off |
| Afraid of the dark | Won't go out past the walls after dusk; sleeps with a lamp |
| Writes everything down | Sits with a notebook in free time; slightly more research at the Workbench |
| Talks to the animals | Spends free time at the Kennel or the chickens |
| Green thumb | Likes the farm; a little more food on a farm shift |
| Tinkerer | Fixes things at home; first to help with repairs |
| Light sleeper | Wakes at any noise at night; first up when the alarm goes |
| Heavy sleeper | Sleeps through anything; last up in an attack |
| Neat freak | Tidies the store; gets cross with messy people |
| Messy | Leaves tools about; doesn't care |
| Sweet tooth | Wants the tinned peaches; happy when the trader comes |
| Superstitious | Won't work on a boss night until they've touched the lucky sign |
| Storyteller | Draws a crowd at the campfire; friendships grow faster around them |
| Worrier | Checks the walls before bed; mood dips when stocks run low |
| Bookworm | Reads in free time; wants a Library |
| Big Eater, Scrounger, Caring | As today's traits |

Today's newcomer lines become habits, so a newcomer who is "Up before dawn" really is.

**Likes and dislikes:** two likes and one dislike each, from things in the game: the campfire, rain, the radio, music, cooking, dogs, quiet, crowds, the farm, tinkering, cards, stories, sunrise, night watch, working outside, tinned food. A like met gives a little mood; a dislike costs a little. Most of these are tied to a building or a job, so the player can act on them.

**How people get along.** Two people with a like in common, or the same Social and Outlook, become friends faster. Some pairs clash: a neat freak and a messy one, a joker and a gloomy worrier, a night owl who hums late and a light sleeper. They have a short, funny argument now and then ("Who left the wrench in the beans?"), sulk until the next morning, and make up. Rivals never fight, never leave town over it, and can still become friends.

**People change, slowly.** Experience moves the dials a little over many days:
- A jumpy person who lives through five hordes becomes steadier, and the card says why: "Hardened: five hordes".
- Losing a partner makes a cheerful person quieter for a few weeks, then they come back.
- A private person with three close friends opens up.

**Children** take a mix of their parents' dials and pick up a habit of their own.

### Human daily life

**Waking and sleeping**
- Early birds wake from 5:00, owls as late as 9:00. Bedtime follows.
- After a fight at night everyone sleeps in an hour. Jumpy people may wake at 3:00 after a bad night and sit by the fire.
- A survivor who is exhausted by day takes one short nap (up to an hour) in their own bed, instead of working on at 90% tiredness.
- Couples go to bed together, in the same home.

**Working**
- Shifts start and end up to an hour either side, by sleep type and Drive, inside the hours the town policy sets.
- Hard workers take fewer, shorter breaks and stay on when food or wood is short. Easy-going people stretch, chat at the job and stop on time.
- Mood shows: happy people work a little faster and hum; unhappy people work a little slower.
- Someone who is very unhappy (♥ under 15) may skip one shift, at most once in two days, and their card says why and what would help.
- People who like their job work a bit better at it. The job list shows a small "likes this" tag.

**Meals and breaks**
- They eat when they're hungry, roughly 11:00 to 14:00 and 17:00 to 20:00, not all on the hour.
- Friends go to lunch together and sit together. Outgoing people join a table; private ones eat alone or take food back to work.
- Big-hearted people give part of their ration to someone hungrier when food is short.

**Free time**
- Each person goes to a favourite spot from their likes: the campfire, the Library, the Kennel, the watchtower, their own home.
- Outgoing people chat and start games of cards. Private people read, tinker or walk the walls.
- Big-hearted people visit friends in the medical building.

**Fear and grief**
- After a hard night, jumpy people stay near buildings until noon and won't gather past the walls.
- Grief is personal: a partner grieves for days and works slower; a close friend for a day; an acquaintance for an afternoon; others barely notice. Cheerful people recover faster.
- A friend going down shakes a jumpy person (less nerve for a day); a steady one gets angry instead (fights harder that night).

**Small reactions**
- In rain they hurry between buildings and spend free time indoors, unless they like rain.
- When a newcomer walks in, outgoing and big-hearted people go and say hello.
- When the trader arrives, a few curious people drift over.
- When the alarm goes, workers stop and look towards it before heading in.

### How the player sees it

- **On the person's card:** up to three words for whatever stands out ("Steady · Hard-working · Night owl"), habit icons, likes and dislikes. Tap for the full sheet.
- **A "right now" line** for anything personality is doing to them: "Hard-working: staying late, wood is low", "Can't sleep after last night", "Lunch with Ben", "Skipped work: grieving for Rosa (a day off at home will help)".
- **Bubbles**, using the ones the game already has: 🥱 nap, ☕ break, 🍲 lunch with friends, 🎶 humming, 😨 jumpy, 😤 argument.
- **Choices it gives the player:** owls on night watch, steady people on trips and at the guard posts, a farmer who likes the farm on the farm, friends in the same House, clashing pairs kept apart.

### Rules that keep it fair

- **The same output over a day.** It is spread out, not cut. The balance bot checks that a town makes as much as today before anything goes in.
- **No despair spirals.** Grief and bad moods can slow the town by at most 10% between them. Every bad mood shows its reason and a way out.
- **Funny, not grim.** Arguments are a line or two and end by morning.
- **People look after themselves.** Nothing here needs managing; the choices above only help.
- **Being away isn't punished.** Time away is worked out as today.

### Order to build it

Each step is one build: shown first with pictures from the real game, then tested with the bot.

1. **Personality on the card:** dials, sleep type, habits, likes and dislikes; the founders and Denny set by hand; old saves keep their trait. No change to play.
2. **Own clocks:** staggered waking, shifts and meals, and daytime naps.
3. **Personality in behaviour:** habits that do things, likes and dislikes, mood and work speed, the morning after a hard night, the "likes this job" tag.
4. **Getting along:** lunch with friends, favourite spots, sharing, arguments and making up, personal grief, greeting newcomers.
5. **People change:** Hardened, quieter after a loss, opening up; children's personalities.

This uses the same survivor code as the night-fighter build, so step 1 can start straight away (it only touches the card and the save), and steps 2 to 5 wait until that build is merged.

### What three rounds of polish found

**Round 1: against the game's code**

| Problem | Fix in the design |
|---|---|
| The founders and story people already have written personalities and roles: Marcus the leader, Amy the thinker, Lena the fighter, Ben the farmer, Denny the cook. Random dials could contradict the story | Founders and named story people get hand-set dials that match the story; random dials are only for newcomers |
| Story states run their own routines: Marcus sleeping in the barred tent past the line, bite fever, trips, errands, strongholds, care | Daily life applies only in ordinary work and free time, the same modes the survivor code already treats as ordinary |
| The trait is one saved key used by trips, fights and the story, and Brave and Cautious feed the night-fighter build | The trait stays in the save and keeps working; the dials are added beside it, and old traits set the matching dial |
| The game already calls newcomers' text lines "quirks" | The new one-off items are called habits, and the old lines become habits |
| Shifts are town-wide (7 to 12, 13 to 18, changed by policy) and production counts on them; several checks expect them | Personal offsets of up to an hour stay inside the policy's hours; output is counted by time actually worked; the affected checks are updated in the same build |
| Naps need somewhere to lie down | One nap a day, at most an hour, only in their own bed or home, never during their shift's first hour |
| Big towns (27+): how pairs get along costs work | Worked out once a game hour, not every tick |

**Round 2: as a player on a phone, and against the vision**

| Problem | Fix in the design |
|---|---|
| Five dials, habits and likes are too much to read on a phone | The card shows at most three words, only for what stands out, plus icons; the rest is a tap away |
| Hidden effects again break "the player always knows why" | Anything personality makes someone do shows as their "right now" line |
| Flavour with nothing to decide | Personality feeds choices: night watch, trips, posts, jobs, Houses, who to keep apart |
| Skipping work could feel like a punishment | Only when very unhappy, at most once in two days, never while you're away, always with a reason and a fix |
| Arguments could turn grim | A line or two, a sulk until morning, no fights, nobody leaves over it |
| Everyone could still look alike | Habits and bubbles make it visible without new art; posture and idle poses can come later |

**Round 3: edge cases and balance**

| Problem | Fix in the design |
|---|---|
| Day 1 has 4 people and a step-by-step tutorial that expects them to do things on cue | Daily-life variety starts after the camp tutorial; founders are early birds and hard workers by story anyway |
| Night owls awake at night make defence stronger; jumpy people staying in make wood tighter (already tight early) | Owls are counted in the night-fighter tests; jumpy people stay close only until noon and only after a hard night |
| Several deaths in a row could stack grief into a spiral | Grief and mood can slow the town by at most 10% in total |
| Mood speeding or slowing work could shift the balance | Tuned so an average town makes the same as today; checked with the bot at levels 3, 9 and 15 |
| Staggered meals at a big town | Helps: today 45 to 60% of workers eat in the same hour; spread meals mean shorter queues |
| Time away is worked out by a formula | Untouched: naps, moods and clocks only matter while you're watching |
| The night-fighter build uses Brave and Cautious for nerve | When the dials come, the Nerve dial feeds the same rule; nothing is built twice |
| The balance bot needs the same town every run | Dials come from the name, so a seed gives the same people every time |

## Who should build it

The combat and timeline study is about to work on "fighters dying at night". Rules 2 to 5 are that job, so they should go there rather than to a new thread. Rule 1 is a yes or no for you. Rule 6 is small and can go anywhere.

## How this was measured

- The 19 Dec test towns (level 9: 14 people, Fort, metal walls; level 15: 27 people, Fort), played by the normal-player bot from the balance tools.
- Every game hour, each survivor's state was logged. Every down was logged with the job, level, hour, what they were doing, and whether they were inside the wall line.
- Rule off = the same code with the crowd size set out of reach.
- "Outside the walls" means outside the build zone, where the bot builds its wall ring.
- Small samples: 28 game days per setting. Fighters being nearly all the downs, and most of them at night, held in all 12 runs. The run-inside rule helped workers at level 15 in 2 of 3 seeds. The exact numbers will move.

## Built overnight, 20 Dec

**Step 1 is in the game** as build 3D.586 (merged, not published; owner: "Yes, put it in").

**Steps 2 to 5 are built on the test branch** `claude/project-thread-njg8j9`, not merged. All of it is off on day 1, before the camp stands, and with `window.ZH_CLOCK = 0`.

- **Own clocks:** early birds wake from 5:00 and work 6 to 11 and 12 to 17. Night owls stay up to about midnight, wake about 7:30 and work 8 to 13 and 14 to 19. Shifts move but are no longer. One short nap a day when worn out. On a boss night, or with 8 or more zombies about, early birds keep the old bedtime.
- **Personality in what they do:** Drive, mood and a habit on the right job change work by a few percent. Likes and dislikes move mood each hour, and the card names the reason. Outgoing people chat more and go to the fire. The job list shows "Likes this". Someone afraid of the dark doesn't go out after 18:00. A jumpy person stays close until noon after a hard night. Someone very unhappy may skip one shift in two days, and the card says what would help.
- **Getting along:** shared likes make friends faster. Friends eat at the same spot. A neat freak and a messy one, a joker and a worrier, or a hummer and a light sleeper bicker in two lines, sulk until morning, then make up at breakfast. Newcomers get a hello.
- **People change:** Hardened after five hard nights. Opened up with three close friends. Quieter for two weeks after a close loss. Grown children take after their parents.

**Measured with the balance bot**, test towns at levels 3, 9 and 15:

| | Today's game | With personality |
|---|---|---|
| Workers still at work at 12:00 | 6% | 22% |
| Food, water, research made | same | same, within noise |
| Deaths per day, 10-day runs (L9 / L15) | 0.26 / 0.28 | 0.28 / 0.28 |
| Deaths in 30-day runs, 4 seeds each (L9 / L15) | 23 / 31 | 21 / 21 |
| Mood (average) | 77 to 96 | 84 to 97 |
| Research, 30-day runs (L3 / L9 / L15) | 42 / 148 / 424 | 34 / 140 / 418 (a little lower) |

- The first version had early birds asleep when a late boss horde came in, and one run lost five people who bled out. The bedtime rule on alert nights fixed it: no bleed-outs in the next 8 runs.
- A fresh game played from day 1 (2 seeds, 12 days) ran with no errors and nobody lost, with or without personality.
- Checks: `tools/qa/personality_check.js`, `clock_check.js` and `daily_check.js` all pass, and so does the full test suite.
- **Before merging:** the combat thread shelved its night-fighter build, so nothing on the game branch clashes. Research came out a little lower (most at level 3, from only 2 seeds); worth another look after merging.

### Open problem: small towns (found at the end of the night)

More runs at level 3 (6 seeds of 30 days, then 4 seeds of 20 days with each part switched on alone) show early towns make less with personality:

| Level 3, 20 days, 4 seeds | Food made a day | Water made a day | Water in stock |
|---|---|---|---|
| Today's game | 21.7 | 26.7 | 60 |
| Own clocks only (`window.ZH_P35 = 0`) | 18.9 | 23.3 | 31 |
| Everything | 17.2 | 20.4 | 16 |

- Workers spend more of the day at work (43% of shift hours vs 31%), yet make less, and "pitching in" (help when stocks run low) shows up where it didn't before. So the loss is in what the buildings make, not in time worked.
- A likely chain: food stocks stay below full, so the farms keep drinking water, so water runs low. Why food is lower is not found yet. The best lead: with personality, level 3 towns finish fewer buildings (6 of 10 runs ended with 24 to 36 buildings; all 10 of today's runs ended with 38 or 39). Tested: giving night owls their morning back (up 6:36 to 7:18) did not help (food 16.5, water 17.5 a day, 4 runs). Turning off steps 3 to 5 still leaves most of the dip, so the cause is in the own-clocks part.
- Every research still gets finished; deaths are the same (1 vs 2).
- Levels 9 and 15 don't show it.
- Next: find the cause at level 3 before merging, or turn steps 2 to 5 on only from Haven level 5 (the owner's choice on the card).

**Last tests of the night (level 3, 20 days, 4 seeds each):**

| | Food made a day | Water made a day | Water in stock | Buildings at the end |
|---|---|---|---|---|
| Today's game | 21.7 | 26.7 | 60 | 39, 32, 38, 38 |
| Everything, early birds to bed at 20:00 (first version) | 17.2 | 20.4 | 16 | 37, 30, 26, 30 |
| Everything, early birds to bed from 21:00 (now on the branch) | 18.7 | 23.5 | 36 | 32, 38, 36, 38 |
| Own clocks only, early birds to bed at 20:00 | 18.9 | 23.3 | 31 | 38, 38, 27, 24 |
| Own clocks only, early birds to bed from 21:00 | 18.1 | 19.9 | 30 | 26, 38, 29, 30 |
| Own clocks only, early birds keep the old bedtime | 20.2 | 25.3 | 50 | 39, 38, 37, 29 |
| Own clocks only, nobody's shift moved | 19.7 | 23.5 | 40 | 38, 38, 29, 38 |

- The 21:00 bedtime helped with everything on, but not with the habits off, so 4 seeds are too few to be sure; the same setup ends with anywhere from 24 to 39 buildings.
- What holds across every test: small towns with personality build a little slower and keep less water. Big towns don't.
- Next: 10+ seeds per setup at level 3, and a look at what the builders do in their free time.


## Pushed as 3D.599 (21 Dec UTC)

Everything above, steps 2 to 11, the three rounds and the spotlight, is in build 3D.599 on art-direction-b (commit da11cf11), not published. Owner: "Push, don't publish". Private preview: https://claude.ai/artifact/ToVzyaeChTLTBQzwrZ5tHd

## Level 20 check (21 Dec)

The auditor saw 1.5 deaths per run with the new behaviour and 0.8 without (10 runs each). Re-run on 3D.599 with the level 20 test town, 20 days, 12 seeds for each setup, strongholds off for the bot:

| Setup | Deaths per run | Knock-downs per run |
|---|---|---|
| 3D.599 (all on) | 7.6 ± 0.5 | 94 |
| Without steps 6 to 11 and the rounds | 7.7 ± 0.7 | 96 |
| Today's game (personality off) | 7.3 ± 0.5 | 102 |

No clear change in deaths. Every death came from bite fever, a trip, or the stronghold fight already under way in the save; none died in a town fight. Same seed side by side: the new behaviour has more deaths in 6 seeds, fewer in 5, equal in 1.

The auditor's own test, repeated with more runs (their script `soak_ab_3D599.js`: 5 days from the level 20 save at 23:00 on day 133, no bot; "off" = ZH_HB=0 and ZH_CLOCK=0; deaths = S.fallen growth): 40 runs each. On: 1.05 ± 0.14 deaths per run. Off: 1.23 ± 0.20. Almost all were bite fever. Their 10-run gap (1.5 vs 0.8) was chance. No clear change in deaths.

## Gates and swarms (3D.644, live, version 482, 23 Dec, 12:53 New York time)

Owner: "When the gate open, the zombie will come in too if there is a swarm of them at that gate, the gate will be pushed open. Update the human behavior to interact with this." Code: `src/game/10l-gates.js`; off with `window.ZH_GATES = 0`; check `tools/qa/gate_push_check.js`; clip `tools/qa/gate_push_clip.js`; numbers in `tools/balance/gates_dec23/results.md`.

- Three or more zombies right at a gate (1.7 tiles) are a swarm; a Brute, a Riot or an Alpha counts as two, a boss as three. When one of our people opens that gate, it is pushed wide and they walk in. A gate nobody opens still has to be broken down.
- People look first: they take another gate. If every gate has a swarm, those inside stay in, and those outside keep their distance and call for help, up to about an hour of game time, then run for it. Someone being chased takes cover on their side or runs in. Nobody waits who is starving, carrying or fetching somebody, or under the player's orders.
- Fighters gather behind a gate and go out together once there are enough of them (one for every 1.5 zombies).
- A pushed gate: fighters near by go for the zombies at it, then whoever is nearest leans on it until it is shut. An alert shows it.
- From 3D.653: a pushed gate is shut after 2 game hours even with zombies near, 4 at the very most. Two or more holding a shut gate never open it by accident. Nobody steps back from a zombie on the other side of a wall or a shut gate.
- From 3D.653, under Take command: a fighter with an order goes where they are sent, through a gate too; one without an order keeps to the gate rules above.
- From 3D.653: people clearing bodies walk in at 19:00, or when a day horde is called, and leave the cart standing.
- The trader, medics and vehicles don't trigger the push.
