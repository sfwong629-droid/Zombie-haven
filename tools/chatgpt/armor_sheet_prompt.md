# Armour sheet prompt (ChatGPT image)

**Use this one** (the look of every armour sheet Tripo has had: flat cel-shaded cartoon, thick dark outlines, bright magenta-pink stocky
mannequin, light-grey background, wide V pose). Owner, 13 Dec, 21:03: "these does not looks like the one we used before for tripo. We should be consistence."
Make it in the owner's ChatGPT chat **"Redraw Character Hair"** (https://chatgpt.com/c/6af3d6c6-7b68-83ea-9747-d6f5d02d2235), where the
earlier sheets were made, so the look stays the same. The sheet comes out 1774 x 887; cut it into three 887 x 887 views
(`tools/art/sheets/cutloc.py`) and save them in
`C:\Users\User\OneDrive\Desktop\Zombie Haven\Tripo\ZombieHaven_Tripo_Pack\ZombieHaven_Tripo_Pack\4_equipment`
as `zombie-haven-<item>-1-front.png`, `-3-right-side.png`, `-4-back.png`. Show the owner the whole sheet first. No weapon or shooting words.

```
New sheet, new pose. Draw a gear-only turnaround sheet with exactly three views side by side, left to right: front, right side, back. All three the same size and scale. Flat cel-shaded cartoon style with dark outlines, light-grey background, no floor line, no shadow, no text, no labels. The gear is worn by a flat bright magenta-pink featureless mannequin with chunky stocky proportions (broad shoulders, thick arms and legs), standing in a wide V pose: both arms held straight and raised out to the sides, pointing down only slightly (about 30 degrees below horizontal, like a capital letter Y upside down), with a big clear gap of background between each sleeve and the body all the way up to the armpit, legs apart. This pose matters more than anything else in the picture. No gear piece may be pink or magenta. Nothing on the head. Nothing hangs loose below the waist. LOW-TO-MEDIUM DETAIL, like a clean mobile game: clear chunky shapes, flat colours with simple cel shading, thick outlines, and only a few readable details (a couple of pockets, buttons or straps, one small prop). No dirt, no stains, no stitching, no fabric texture. It must still read clearly as a small figure from far away. HARD PIECES ONLY: the mannequin wears no shirt, no trousers, no gloves and no shoes, so its bare pink body shows everywhere between the pieces. Every piece is a separate chunky solid object with a clear gap of pink around it, and no piece crosses a joint (shoulder, elbow, wrist, hip, knee or ankle). The gear: <ITEM NAME>. <the pieces, colours, one small prop>
```

Soft clothing (shirts, aprons, sleeves, suits) is not modelled: it is painted on the survivor (PAINT3D in js/render3d.js); for a suit,
model only its hard parts (packs, belts, gloves, boots).
