from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SHEET = Path(
    r"C:\Users\cc\.cursor\projects\d-deepseekharness\assets"
    r"\c__Users_cc_AppData_Roaming_Cursor_User_workspaceStorage_6fe39befeab38d9aee2292da99900e4c_images"
    r"_7c8925c9-fefb-46b6-ab7a-457ddfd0feae-1b5c4fec-9b86-471b-9aa4-5207f005691d.png"
)
OUT = Path(r"D:\dsh-deep-whale\maid-atelier\extracted-assets\saber-detect.png")

im = Image.open(SHEET).convert("RGB")
arr = np.array(im)
mask = arr.max(axis=2) > 18
print("nonzero", int(mask.sum()), "of", mask.size, "size", im.size)

h, w = mask.shape
visited = np.zeros_like(mask, dtype=bool)
boxes = []
for y in range(h):
    for x in range(w):
        if not mask[y, x] or visited[y, x]:
            continue
        q = deque([(y, x)])
        visited[y, x] = True
        minx = maxx = x
        miny = maxy = y
        count = 0
        while q:
            cy, cx = q.popleft()
            count += 1
            minx = min(minx, cx)
            maxx = max(maxx, cx)
            miny = min(miny, cy)
            maxy = max(maxy, cy)
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not visited[ny, nx]:
                    visited[ny, nx] = True
                    q.append((ny, nx))
        bw = maxx - minx + 1
        bh = maxy - miny + 1
        if count < 80:
            continue
        boxes.append((minx, miny, maxx + 1, maxy + 1, count, bw, bh))

boxes.sort(key=lambda b: (b[1], b[0]))
print("sprites", len(boxes))
for i, b in enumerate(boxes):
    print(f"{i:02d} xy=({b[0]:4d},{b[1]:4d}) {b[5]:4d}x{b[6]:4d} px={b[4]}")

vis = im.copy()
draw = ImageDraw.Draw(vis)
for i, b in enumerate(boxes):
    draw.rectangle([b[0], b[1], b[2] - 1, b[3] - 1], outline=(0, 255, 80), width=2)
    draw.text((b[0] + 4, b[1] + 4), str(i), fill=(0, 255, 80))
OUT.parent.mkdir(parents=True, exist_ok=True)
vis.save(OUT)
print("wrote", OUT)
