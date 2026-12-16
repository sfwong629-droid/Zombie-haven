# tools/art/newheads/fit.sh — W319: fit one Tripo head (key nm1..nm8 / nw1..nw8, sex m|f) onto the survivor body: decompress, cut at the neck, raise 3.5 cm, skin to the head bone, compress. Paths are the scratch ones used on 16 Dec (/tmp/zh); ROT=1 forces the 90° turn (nw8 needed it).
# fit.sh key sex(m|f)
k=$1; sx=$2; body=/tmp/zh/survivor_${sx}3.glb
node /home/user/zombie-haven/tools/art/decomp.mjs /tmp/zh/men/zh_head_${k}_tripo.glb /tmp/zh/${k}_raw.glb >/dev/null 2>&1 || node /home/user/zombie-haven/tools/art/decomp.mjs /tmp/zh/women/zh_head_${k}_tripo.glb /tmp/zh/${k}_raw.glb >/dev/null
BODY=$body /tmp/bv/bin/python /home/user/zombie-haven/tools/art/newheads/bind_head.py -- /tmp/zh/${k}_raw.glb /tmp/zh/${k}_head.glb 0.6 16000 head 2>&1 | grep -E "toe check|wrote" | tr '\n' ' '
node /home/user/zombie-haven/tools/art/compress_glb.mjs /tmp/zh/${k}_head.glb /home/user/zombie-haven/assets/characters/ai3d_v2/head_${k}_${sx}3.glb >/dev/null && echo " -> $k ok"
