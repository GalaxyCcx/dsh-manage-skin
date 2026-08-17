from io import BytesIO
from pathlib import Path
import re

import numpy as np
from PIL import Image

ROOT = Path(r"D:\dsh-deep-whale\maid-atelier")
SRC = Path(
    r"C:\Users\cc\.cursor\projects\d-deepseekharness\assets"
    r"\c__Users_cc_AppData_Roaming_Cursor_User_workspaceStorage_6fe39befeab38d9aee2292da99900e4c_images"
    r"_ead3e3ab-e14d-430e-82e8-1f023009927b-e904b8ab-15aa-4b9d-85eb-b3613ab2c4a2.png"
)
OUT = ROOT / "saber-assets" / "maid-left.webp"
GEN = ROOT / "src" / "client" / "saber-art.generated.ts"


def knockout(im: Image.Image, threshold: int = 20) -> Image.Image:
    rgba = im.convert("RGBA")
    arr = np.array(rgba)
    lum = arr[:, :, :3].max(axis=2)
    alpha = np.clip((lum.astype(np.float32) - (threshold - 8)) * (255.0 / 16.0), 0, 255).astype(np.uint8)
    alpha[lum <= threshold - 8] = 0
    arr[:, :, 3] = np.minimum(arr[:, :, 3], alpha)
    ys, xs = np.where(arr[:, :, 3] > 8)
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    pad = 2
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(arr.shape[1], x1 + pad)
    y1 = min(arr.shape[0], y1 + pad)
    return Image.fromarray(arr[y0:y1, x0:x1], "RGBA")


def main() -> None:
    im = knockout(Image.open(SRC))
    buf = BytesIO()
    im.save(buf, format="WEBP", quality=84, method=6)
    data = buf.getvalue()
    OUT.write_bytes(data)
    uri = "data:image/webp;base64," + __import__("base64").b64encode(data).decode("ascii")
    text = GEN.read_text(encoding="utf-8")
    next_text, n = re.subn(
        r"export const SABER_LEFT = 'data:image/webp;base64,[^']*'",
        f"export const SABER_LEFT = '{uri}'",
        text,
        count=1,
    )
    if n != 1:
        raise SystemExit(f"SABER_LEFT replace count {n}")
    GEN.write_text(next_text, encoding="utf-8")
    print(im.size, round(len(data) / 1024, 1), "KB", "alpha")


if __name__ == "__main__":
    main()
