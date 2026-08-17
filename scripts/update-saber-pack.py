from io import BytesIO
from pathlib import Path
import re

import numpy as np
from PIL import Image

ROOT = Path(r"D:\dsh-deep-whale\maid-atelier")
ASSETS = Path(r"C:\Users\cc\.cursor\projects\d-deepseekharness\assets")
OUT = ROOT / "saber-assets"
GEN = ROOT / "src" / "client" / "saber-art.generated.ts"

# User order 1–15 → slot, export, max edge box, maxBytes.
JOBS = [
    ("96d43498", "maid-right", "SABER_RIGHT", 1400, 2100, 800 * 1024),
    ("39e22a4e", "chibi", "SABER_CHIBI", 640, 800, 300 * 1024),
    ("c958100a", "composer-frame", "SABER_COMPOSER_FRAME", 1400, 900, 500 * 1024),
    ("0faf3e00", "icon", "SABER_ICON", 128, 128, 50 * 1024),
    ("5e8a8926", "bow", "SABER_BOW", 320, 320, 150 * 1024),
    ("00473f54", "new-session", "SABER_NEW_SESSION", 1100, 240, 200 * 1024),
    ("e9a653df", "sidebar-swag", "SABER_SIDEBAR_SWAG", 900, 260, 200 * 1024),
    ("0d6c4e4e", "top-trim", "SABER_TOP_TRIM", 1920, 240, 180 * 1024),
    ("3be5f2d5", "bottom-trim", "SABER_BOTTOM_TRIM", 1920, 200, 180 * 1024),
    ("af4b50e9", "bottom-crest", "SABER_BOTTOM_CREST", 1100, 320, 300 * 1024),
    ("9eba486c", "sidebar-corner", "SABER_SIDEBAR_CORNER", 400, 400, 150 * 1024),
    ("61e1a890", "settings-frame", "SABER_SETTINGS_FRAME", 1400, 900, 500 * 1024),
    ("01bf482a", "workspace-ribbon", "SABER_WORKSPACE_RIBBON", 1000, 400, 150 * 1024),
    ("657dcf94", "workspace-shield", "SABER_WORKSPACE_SHIELD", 256, 256, 100 * 1024),
    ("9d643938", "brand", "SABER_BRAND", 640, 180, 150 * 1024),
]


def find_source(token: str) -> Path:
    matches = list(ASSETS.glob(f"*{token}*"))
    if len(matches) != 1:
        raise SystemExit(f"source {token}: {matches}")
    return matches[0]


def knockout(im: Image.Image, threshold: int = 22) -> Image.Image:
    rgba = im.convert("RGBA")
    arr = np.array(rgba)
    lum = arr[:, :, :3].max(axis=2)
    alpha = np.clip((lum.astype(np.float32) - (threshold - 8)) * (255.0 / 16.0), 0, 255).astype(np.uint8)
    alpha[lum <= threshold - 8] = 0
    arr[:, :, 3] = np.minimum(arr[:, :, 3], alpha)
    ys, xs = np.where(arr[:, :, 3] > 8)
    if len(xs) == 0:
        return Image.fromarray(arr, "RGBA")
    pad = 2
    x0, x1 = max(0, int(xs.min()) - pad), min(arr.shape[1], int(xs.max()) + 1 + pad)
    y0, y1 = max(0, int(ys.min()) - pad), min(arr.shape[0], int(ys.max()) + 1 + pad)
    return Image.fromarray(arr[y0:y1, x0:x1], "RGBA")


def fit(im: Image.Image, max_w: int, max_h: int) -> Image.Image:
    w, h = im.size
    scale = min(max_w / w, max_h / h, 1.0)
    if scale >= 0.999:
        return im
    size = (max(1, round(w * scale)), max(1, round(h * scale)))
    return im.resize(size, Image.Resampling.LANCZOS)


def encode_webp(im: Image.Image, max_bytes: int) -> bytes:
    for quality in (84, 76, 68, 58, 48, 38):
        buf = BytesIO()
        im.save(buf, format="WEBP", quality=quality, method=6)
        data = buf.getvalue()
        if len(data) <= max_bytes:
            return data
    w, h = im.size
    for scale in (0.85, 0.7, 0.55):
        smaller = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.Resampling.LANCZOS)
        buf = BytesIO()
        smaller.save(buf, format="WEBP", quality=48, method=6)
        data = buf.getvalue()
        if len(data) <= max_bytes:
            return data
        im = smaller
        w, h = im.size
    return data


def to_uri(data: bytes) -> str:
    import base64
    return "data:image/webp;base64," + base64.b64encode(data).decode("ascii")


def upsert_export(source: str, name: str, uri: str) -> str:
    pattern = rf"export const {name} = 'data:image/webp;base64,[^']*'"
    repl = f"export const {name} = '{uri}'"
    next_text, n = re.subn(pattern, repl, source, count=1)
    if n == 1:
        return next_text
    if not source.endswith("\n"):
        source += "\n"
    return source + f"\nexport const {name} = '{uri}'\n"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    text = GEN.read_text(encoding="utf-8")
    for token, slot, export, max_w, max_h, max_bytes in JOBS:
        src = find_source(token)
        im = knockout(Image.open(src))
        im = fit(im, max_w, max_h)
        data = encode_webp(im, max_bytes)
        (OUT / f"{slot}.webp").write_bytes(data)
        text = upsert_export(text, export, to_uri(data))
        print(f"{slot:20s} {im.size[0]:4d}x{im.size[1]:<4d} {len(data)/1024:6.1f} KB  from {src.stat().st_size/1024:.0f}KB {Image.open(src).size}")
    GEN.write_text(text if text.endswith("\n") else text + "\n", encoding="utf-8")
    print("wrote", GEN, GEN.stat().st_size)


if __name__ == "__main__":
    main()
