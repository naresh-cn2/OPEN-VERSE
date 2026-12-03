#!/usr/bin/env python3
"""
OPEN-VERSE Multi-Platform Icon Generator
Generates clean master assets and all platform-specific icon sets
from assets/icon-master.png and assets/logo-banner.png.
"""

import json
import os
import shutil
import struct
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
ICONS = ASSETS / "icons"

BG_COLOR = (6, 10, 24, 255)  # #060A18


def remove_corner_watermark(img: Image.Image, frac_w: float = 0.14, frac_h: float = 0.14) -> Image.Image:
    """Cleanly fill the bottom-right corner watermark with sampled background (#060A18)."""
    im = img.convert("RGBA")
    w, h = im.size
    # Sample a pixel near the bottom-left / above the watermark to match exact background tone
    sample_x = max(0, int(w * 0.85))
    sample_y = max(0, int(h * 0.78))
    bg = im.getpixel((sample_x, sample_y))
    draw = ImageDraw.Draw(im)
    x0 = int(w * (1.0 - frac_w))
    y0 = int(h * (1.0 - frac_h))
    draw.rectangle([x0, y0, w, h], fill=bg)
    return im


def make_round_icon(img: Image.Image, size: int) -> Image.Image:
    """Create a circular-masked icon for Android ic_launcher_round.png."""
    resized = img.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(resized, (0, 0), mask)
    return out


def write_icns(img: Image.Image, out_path: Path) -> None:
    """Write a valid Apple .icns file containing PNG-encoded icon chunks (16px to 1024px)."""
    # (ostype, pixel_size)
    chunks_spec = [
        (b"icp4", 16),
        (b"icp5", 32),
        (b"icp6", 64),
        (b"ic07", 128),
        (b"ic08", 256),
        (b"ic09", 512),
        (b"ic10", 1024),
        (b"ic11", 32),
        (b"ic12", 64),
        (b"ic13", 256),
        (b"ic14", 512),
    ]
    from io import BytesIO

    entries = []
    for ostype, px in chunks_spec:
        buf = BytesIO()
        img.resize((px, px), Image.Resampling.LANCZOS).save(buf, format="PNG")
        data = buf.getvalue()
        entries.append(ostype + struct.pack(">I", 8 + len(data)) + data)

    body = b"".join(entries)
    header = b"icns" + struct.pack(">I", 8 + len(body))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(header + body)


def main() -> None:
    master_path = ASSETS / "icon-master.png"
    banner_path = ASSETS / "logo-banner.png"

    if not master_path.exists():
        raise FileNotFoundError(f"Missing {master_path}")
    if not banner_path.exists():
        raise FileNotFoundError(f"Missing {banner_path}")

    # 1. Clean master icon & banner
    master_clean = remove_corner_watermark(Image.open(master_path), 0.14, 0.14)
    master_clean.save(master_path, format="PNG")

    banner_clean = remove_corner_watermark(Image.open(banner_path), 0.12, 0.18)
    banner_clean.save(banner_path, format="PNG")

    # 2. High-res master PNGs
    icon_1024 = master_clean.resize((1024, 1024), Image.Resampling.LANCZOS)
    icon_1024.save(ASSETS / "icon-1024.png", format="PNG")

    icon_512 = master_clean.resize((512, 512), Image.Resampling.LANCZOS)
    icon_512.save(ASSETS / "icon-512.png", format="PNG")

    # 3. Windows .ico (16, 32, 48, 64, 128, 256)
    win_dir = ICONS / "windows"
    win_dir.mkdir(parents=True, exist_ok=True)
    icon_1024.save(
        win_dir / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )

    # 4. macOS .icns (16px to 1024px)
    write_icns(icon_1024, ICONS / "macos" / "icon.icns")

    # 5. Linux PNGs
    linux_dir = ICONS / "linux"
    linux_dir.mkdir(parents=True, exist_ok=True)
    for sz in (64, 128, 256, 512):
        icon_1024.resize((sz, sz), Image.Resampling.LANCZOS).save(
            linux_dir / f"{sz}x{sz}.png", format="PNG"
        )

    # 6. Android mipmaps + playstore-512.png
    android_dir = ICONS / "android"
    android_dir.mkdir(parents=True, exist_ok=True)
    icon_512.save(android_dir / "playstore-512.png", format="PNG")
    mipmaps = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, sz in mipmaps.items():
        mdir = android_dir / folder
        mdir.mkdir(parents=True, exist_ok=True)
        icon_1024.resize((sz, sz), Image.Resampling.LANCZOS).save(
            mdir / "ic_launcher.png", format="PNG"
        )
        make_round_icon(icon_1024, sz).save(
            mdir / "ic_launcher_round.png", format="PNG"
        )

    # 7. iOS AppIcon.appiconset
    ios_dir = ICONS / "ios" / "AppIcon.appiconset"
    ios_dir.mkdir(parents=True, exist_ok=True)
    icon_1024.save(ios_dir / "icon-1024.png", format="PNG")
    contents = {
        "images": [
            {
                "filename": "icon-1024.png",
                "idiom": "universal",
                "platform": "ios",
                "size": "1024x1024",
            }
        ],
        "info": {"author": "xcode", "version": 1},
    }
    (ios_dir / "Contents.json").write_text(json.dumps(contents, indent=2) + "\n", encoding="utf-8")

    # 8. Web icons
    web_dir = ICONS / "web"
    web_dir.mkdir(parents=True, exist_ok=True)
    icon_1024.save(web_dir / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    icon_1024.resize((32, 32), Image.Resampling.LANCZOS).save(web_dir / "favicon-32x32.png", format="PNG")
    icon_1024.resize((180, 180), Image.Resampling.LANCZOS).save(web_dir / "apple-touch-icon.png", format="PNG")
    shutil.copy2(banner_path, web_dir / "logo-banner.png")

    print("All OPEN-VERSE icons generated successfully in", ICONS)


if __name__ == "__main__":
    main()
