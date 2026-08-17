"""Prepare the restrained Saber chrome assets and refresh their data URIs."""

from base64 import b64encode
from io import BytesIO
from pathlib import Path
import re

from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "saber-source"
OUTPUT = ROOT / "saber-assets"
GENERATED = ROOT / "src" / "client" / "saber-art.generated.ts"

ASSETS = {
    "top-trim": ("SABER_TOP_TRIM", (220, 180), 420),
    "bottom-trim": ("SABER_BOTTOM_TRIM", (160, 120), 300),
    "sidebar-corner": ("SABER_SIDEBAR_CORNER", (400, 400), None),
    "settings-frame": ("SABER_SETTINGS_FRAME", (1400, 900), None),
}


def clean_alpha(image: Image.Image) -> Image.Image:
    """Drop extraction haze while retaining antialiased ornament edges."""
    rgba = image.convert("RGBA")
    alpha = rgba.getchannel("A").point(lambda value: 0 if value < 32 else value)
    rgba.putalpha(alpha)
    return rgba


def crop_alpha(image: Image.Image, padding: int = 8) -> Image.Image:
    """Crop transparent margins with bounded padding."""
    box = image.getchannel("A").getbbox()
    if box is None:
        raise ValueError("asset contains no visible pixels")
    left, top, right, bottom = box
    return image.crop((
        max(0, left - padding),
        max(0, top - padding),
        min(image.width, right + padding),
        min(image.height, bottom + padding),
    ))


def center_motif(image: Image.Image, width: int) -> Image.Image:
    """Keep the heraldic anchor; CSS draws the responsive straight rails."""
    center = image.width // 2
    left = max(0, center - width // 2)
    right = min(image.width, left + width)
    return crop_alpha(image.crop((left, 0, right, image.height)))


def fit(image: Image.Image, size: tuple[int, int], stretch: bool = False) -> Image.Image:
    """Fit an ornament onto its stable asset canvas."""
    if stretch:
        return image.resize(size, Image.Resampling.LANCZOS)
    fitted = image.copy()
    fitted.thumbnail(size, Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", size)
    canvas.alpha_composite(fitted, ((size[0] - fitted.width) // 2, (size[1] - fitted.height) // 2))
    return canvas


def encode(image: Image.Image) -> bytes:
    """Encode crisp alpha artwork within the skin slot budgets."""
    lossless = BytesIO()
    image.save(lossless, format="WEBP", lossless=True, method=6)
    if len(lossless.getvalue()) <= 500 * 1024:
        return lossless.getvalue()
    lossy = BytesIO()
    image.save(lossy, format="WEBP", quality=92, method=6)
    return lossy.getvalue()


def upsert(source: str, export: str, data: bytes) -> str:
    """Replace one generated WebP data URI."""
    uri = "data:image/webp;base64," + b64encode(data).decode("ascii")
    pattern = rf"export const {export} = 'data:image/webp;base64,[^']*'"
    replacement = f"export const {export} = '{uri}'"
    updated, count = re.subn(pattern, replacement, source, count=1)
    if count != 1:
        raise ValueError(f"missing generated export {export}")
    return updated


def main() -> None:
    """Prepare every redesigned asset and refresh the generated module."""
    OUTPUT.mkdir(parents=True, exist_ok=True)
    generated = GENERATED.read_text(encoding="utf-8")
    for name, (export, size, motif_width) in ASSETS.items():
        image = clean_alpha(Image.open(SOURCE / f"{name}.png"))
        if motif_width is not None:
            image = center_motif(image, motif_width)
        else:
            image = crop_alpha(image)
        image = fit(image, size, stretch=name == "settings-frame")
        data = encode(image)
        (OUTPUT / f"{name}.webp").write_bytes(data)
        generated = upsert(generated, export, data)
        print(f"{name}: {image.width}x{image.height}, {len(data) / 1024:.1f} KB")
    GENERATED.write_text(generated, encoding="utf-8")


if __name__ == "__main__":
    main()
