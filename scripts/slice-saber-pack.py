from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(r"D:\dsh-deep-whale\maid-atelier")
ASSETS = Path(r"C:\Users\cc\.cursor\projects\d-deepseekharness\assets")
SHEET = ASSETS / (
    "c__Users_cc_AppData_Roaming_Cursor_User_workspaceStorage_6fe39befeab38d9aee2292da99900e4c_images"
    "_7c8925c9-fefb-46b6-ab7a-457ddfd0feae-1b5c4fec-9b86-471b-9aa4-5207f005691d.png"
)
PALACE_LIGHT = ASSETS / (
    "c__Users_cc_AppData_Roaming_Cursor_User_workspaceStorage_6fe39befeab38d9aee2292da99900e4c_images"
    "_84ba3c85-7715-4a09-9021-d4f651c293ed-fec07769-c339-4ae0-b7c5-6a5e0e8f31be.png"
)
PALACE_DARK = ASSETS / (
    "c__Users_cc_AppData_Roaming_Cursor_User_workspaceStorage_6fe39befeab38d9aee2292da99900e4c_images"
    "_451b4d80-151e-4729-9290-24be04a0b2b4-a5bebd39-d79c-428b-8ffb-58e9921d5963.png"
)
OUT = ROOT / "saber-assets"
GEN = ROOT / "src" / "client" / "saber-art.generated.ts"

# Connected-component boxes from detect-sprites.py; pair 00 is split at x=227.
CROPS = {
    "maid-left": ("sheet", (8, 3, 227, 344), 3, True),
    "maid-right": ("sheet", (227, 3, 413, 344), 3, True),
    "chibi": ("sheet", (8, 346, 169, 521), 3, True),
    "composer-frame": ("sheet", (176, 353, 466, 508), 3, True),
    "icon": ("sheet", (485, 377, 606, 502), 2, True),
    "bow": ("sheet", (624, 389, 761, 493), 2, True),
    "sidebar-swag": ("sheet", (395, 529, 755, 621), 2, True),
    "new-session": ("sheet", (3, 543, 379, 608), 2, True),
    "top-trim": ("sheet", (8, 631, 377, 672), 2, True),
    "bottom-trim": ("sheet", (404, 642, 757, 685), 2, True),
    "settings-frame": ("sheet", (395, 690, 545, 861), 3, True),
    "bottom-crest": ("sheet", (11, 696, 215, 814), 2, True),
    "sidebar-corner": ("sheet", (242, 708, 370, 837), 2, True),
    "workspace-ribbon": ("sheet", (561, 758, 756, 798), 2, True),
    "workspace-shield": ("sheet", (34, 826, 186, 999), 2, True),
    "palace-light": ("light", None, 1, False),
    "palace-dark": ("dark", None, 1, False),
}

EXPORTS = {
    "maid-left": "SABER_LEFT",
    "maid-right": "SABER_RIGHT",
    "palace-light": "SABER_PALACE_LIGHT",
    "palace-dark": "SABER_PALACE_DARK",
    "chibi": "SABER_CHIBI",
    "composer-frame": "SABER_COMPOSER_FRAME",
    "icon": "SABER_ICON",
    "bow": "SABER_BOW",
    "new-session": "SABER_NEW_SESSION",
    "sidebar-swag": "SABER_SIDEBAR_SWAG",
    "top-trim": "SABER_TOP_TRIM",
    "bottom-trim": "SABER_BOTTOM_TRIM",
    "bottom-crest": "SABER_BOTTOM_CREST",
    "sidebar-corner": "SABER_SIDEBAR_CORNER",
    "settings-frame": "SABER_SETTINGS_FRAME",
    "workspace-ribbon": "SABER_WORKSPACE_RIBBON",
    "workspace-shield": "SABER_WORKSPACE_SHIELD",
}

EXTRA = {
    "nameplate": ("sheet", (247, 853, 752, 996), 2, True),
}


def black_to_alpha(im: Image.Image, threshold: int = 20) -> Image.Image:
    rgba = im.convert("RGBA")
    arr = np.array(rgba)
    lum = arr[:, :, :3].max(axis=2)
    alpha = np.clip((lum.astype(np.float32) - (threshold - 8)) * (255.0 / 16.0), 0, 255).astype(np.uint8)
    alpha[lum <= threshold - 8] = 0
    arr[:, :, 3] = np.minimum(arr[:, :, 3], alpha)
    return Image.fromarray(arr, "RGBA")


def trim_alpha(im: Image.Image, pad: int = 2) -> Image.Image:
    arr = np.array(im)
    ys, xs = np.where(arr[:, :, 3] > 8)
    if len(xs) == 0:
        return im
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(im.width, x1 + pad)
    y1 = min(im.height, y1 + pad)
    return im.crop((x0, y0, x1, y1))


def encode_webp(im: Image.Image, quality: int = 82) -> bytes:
    buf = BytesIO()
    save = im.convert("RGBA") if "A" in im.getbands() else im.convert("RGB")
    save.save(buf, format="WEBP", quality=quality, method=6)
    return buf.getvalue()


def load_source(kind: str, sheet: Image.Image) -> Image.Image:
    if kind == "sheet":
        return sheet
    if kind == "light":
        return Image.open(PALACE_LIGHT).convert("RGB")
    return Image.open(PALACE_DARK).convert("RGB")


def extract(sheet: Image.Image, spec: tuple) -> Image.Image:
    kind, box, scale, knockout = spec
    src = load_source(kind, sheet)
    crop = src.crop(box) if box is not None else src
    if knockout:
        crop = trim_alpha(black_to_alpha(crop))
    if scale > 1:
        crop = crop.resize((crop.width * scale, crop.height * scale), Image.Resampling.LANCZOS)
    return crop


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(SHEET).convert("RGB")
    uris: dict[str, str] = {}
    rows = []
    for slot, spec in {**CROPS, **EXTRA}.items():
        im = extract(sheet, spec)
        data = encode_webp(im)
        name = f"{slot}.webp"
        (OUT / name).write_bytes(data)
        uri = "data:image/webp;base64," + __import__("base64").b64encode(data).decode("ascii")
        if slot in EXPORTS:
            uris[slot] = uri
        rows.append((slot, im.width, im.height, len(data)))
        print(f"{slot:20s} {im.width:4d}x{im.height:<4d} {len(data)/1024:6.1f} KB")

    lines = [
        "/**",
        " * Generated Saber pack artwork. Re-run",
        " * `python scripts/slice-saber-pack.py` after replacing the source sheets.",
        " */",
    ]
    for slot, const in EXPORTS.items():
        lines.append(f"export const {const} = '{uris[slot]}'")
        lines.append("")
    GEN.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
    print("wrote", GEN, "bytes", GEN.stat().st_size)

    cards = "\n".join(
        f'<article><h2>{slot}</h2><p>{w}×{h} · {n/1024:.1f} KB</p>'
        f'<div class="checker"><img src="{slot}.webp" alt="{slot}"></div></article>'
        for slot, w, h, n in rows
    )
    (OUT / "index.html").write_text(
        "<!doctype html><meta charset='utf-8'><title>Saber pack slices</title>"
        "<style>body{font:14px/1.4 system-ui;background:#111;color:#eee;margin:24px}"
        ".checker{display:inline-block;padding:8px;background:"
        "repeating-conic-gradient(#333 0% 25%, #222 0% 50%) 50%/16px 16px}"
        "img{max-height:360px;max-width:min(100%,720px);height:auto}</style>"
        f"<h1>Saber slices</h1>{cards}",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
