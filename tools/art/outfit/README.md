armfix.py: strips arm weight from panels hanging beside the arm.
cut_seams.py: cuts faces where glove and skirt were fused.
prune_stretch.py: removes faces that still stretch when the arm moves.
stretch_check.py: counts stretched points in a swing.

# Outfits on the survivor's own body (W319)

The new armour way (owner, 13 Dec, 23:39; list approved 14 Dec, 00:22).

1. `ref.py`: renders the bare `survivor_m3` (front, right side, back) as references.
2. ChatGPT redraws that exact character in the outfit, one file per view (`zombie-haven-<item>-1-front.png`, `-3-right-side.png`, `-4-back.png`).
3. Tripo multi-view (Front, Right, Back slots), settings in `tools/README.md` (40 credits). Take the viewer's `meshopt.glb`, decode with `tools/art/decomp.mjs`.
4. `bind.py -- outfit_raw.glb out.glb 0.6 16000`: fits it to `survivor_m3` (rotates, scales to height, centres), cuts above 60% of the neck-to-head bone, decimates to 16k faces with a 1024 JPEG texture, copies the body's skin weights (Data Transfer, smoothed, 4 per vertex) and exports skinned to the same `rig`.
5. `rshot.py -- out.blend sheet.jpg`: renders rest and action poses (walk, run, swings, chop, sit) with the body hidden below the neck.

In the game the outfit is bound to the survivor's skeleton and the body is hidden under it (head and neck stay).
