from pathlib import Path

import numpy as np
from PIL import Image

SHEET = Path(
    r"C:\Users\cc\.cursor\projects\d-deepseekharness\assets"
    r"\c__Users_cc_AppData_Roaming_Cursor_User_workspaceStorage_6fe39befeab38d9aee2292da99900e4c_images"
    r"_7c8925c9-fefb-46b6-ab7a-457ddfd0feae-1b5c4fec-9b86-471b-9aa4-5207f005691d.png"
)
OUT = Path(r"D:\dsh-deep-whale\maid-atelier\extracted-assets")

im = Image.open(SHEET).convert("RGB")
arr = np.array(im)
crop = arr[3:344, 8:413]
mask = crop.max(axis=2) > 18
col = mask.sum(axis=0)
print("width", crop.shape[1], "height", crop.shape[0])
# print column density to find valley
for x in range(0, crop.shape[1], 5):
    s = int(col[x:x+5].sum())
    bar = "#" * (s // 40)
    print(f"{x:3d} {s:5d} {bar}")

# find min in middle third
mid = col[80:320]
split = 80 + int(np.argmin(mid))
print("argmin split", split, "density", int(col[split]))
# search for a run of low density
best = None
for x in range(100, 300):
    window = int(col[x-3:x+4].sum())
    if best is None or window < best[0]:
        best = (window, x)
print("best window", best)

# save left/right preview around candidate
for name, x0, x1 in [("left", 0, split), ("right", split, crop.shape[1])]:
    Image.fromarray(crop[:, x0:x1]).save(OUT / f"saber-split-{name}.png")
print("saved split previews at", split)
