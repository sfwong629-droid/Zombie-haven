import cv2, numpy as np
from rembg import remove, new_session
S = new_session('isnet-anime')
def seg(img, box, pad=50, clip=None):
    """cut the character inside box (x0,y0,x1,y1) with a cartoon cut-out model; returns a full-size 0..255 mask"""
    H, W = img.shape[:2]; x0, y0, x1, y1 = box
    X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
    crop = img[Y0:Y1, X0:X1]
    out = remove(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB), session=S, only_mask=True)
    m = np.zeros((H, W), np.uint8); m[Y0:Y1, X0:X1] = np.array(out)
    keep = np.zeros((H, W), np.uint8)
    cv2.rectangle(keep, (x0, y0), (x1, y1), 255, -1)
    if clip is not None:
        keep = np.zeros((H, W), np.uint8); cv2.fillPoly(keep, [np.array(clip, np.int32)], 255)
    m = cv2.bitwise_and(m, keep)
    m = np.where(m > 110, 255, 0).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n > 1:
        big = 1 + np.argsort(st[1:, 4])[::-1]
        out = np.zeros_like(m)
        for k in big[:2]:
            if st[k, 4] > .15 * st[big[0], 4]: out[lab == k] = 255
        m = out
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
