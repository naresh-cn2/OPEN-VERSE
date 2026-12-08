import struct
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
LOGOS = ASSETS / "logos"
BANNERS = ASSETS / "banners"
ICONS_WEB = ASSETS / "app-icons" / "web"
ICONS_DESK = ASSETS / "app-icons" / "desktop"
ICONS_AND = ASSETS / "app-icons" / "android"

for d in [LOGOS, BANNERS, ICONS_WEB, ICONS_DESK, ICONS_AND]:
    d.mkdir(parents=True, exist_ok=True)

src = Path(r"C:\Users\nares\.gemini\antigravity\brain\356aae6b-d235-4078-960f-1a87cf8a15b1\.user_uploaded\media_1796703276714_3550e83d.jpg")
sheet = Image.open(src).convert("RGBA")
sw, sh = sheet.size


def strip_black(im: Image.Image) -> Image.Image:
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if r < 18 and g < 18 and b < 24:
                px[x, y] = (0, 0, 0, 0)
    return out


def fit_center(im: Image.Image, tw: int, th: int, pad: float = 0.82, bg=(0, 0, 0, 0)) -> Image.Image:
    canvas = Image.new("RGBA", (tw, th), bg)
    iw, ih = im.size
    sc = min((tw * pad) / iw, (th * pad) / ih)
    nw, nh = max(1, int(iw * sc)), max(1, int(ih * sc))
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas.paste(resized, ((tw - nw) // 2, (th - nh) // 2), resized)
    return canvas


emblem_raw = strip_black(sheet.crop((int(sw * 0.31), int(sh * 0.02), int(sw * 0.69), int(sh * 0.36))))
fit_center(emblem_raw, 1024, 1024, pad=0.84).save(LOGOS / "openverse-infinity-icon.png", "PNG")

stacked_raw = strip_black(sheet.crop((int(sw * 0.22), int(sh * 0.02), int(sw * 0.78), int(sh * 0.46))))
fit_center(stacked_raw, 1600, 1200, pad=0.88).save(LOGOS / "openverse-logo-stacked.png", "PNG")

horiz = Image.new("RGBA", (2400, 600), (0, 0, 0, 0))
icon_h = fit_center(emblem_raw, 520, 520, pad=0.9)
horiz.paste(icon_h, (60, 40), icon_h)
word_raw = strip_black(sheet.crop((int(sw * 0.27), int(sh * 0.35), int(sw * 0.73), int(sh * 0.46))))
word_fit = fit_center(word_raw, 1720, 480, pad=0.95)
horiz.paste(word_fit, (620, 60), word_fit)
horiz.save(LOGOS / "openverse-logo-horizontal.png", "PNG")

inf_svg = """<svg viewBox="0 0 120 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ovChrome" x1="8" y1="12" x2="62" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FAFAFA"/><stop offset="100%" stop-color="#A1A1AA"/>
    </linearGradient>
    <linearGradient id="ovCrimson" x1="58" y1="12" x2="112" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#EF4444"/><stop offset="100%" stop-color="#B91C1C"/>
    </linearGradient>
    <linearGradient id="ovOrbit" x1="10" y1="54" x2="110" y2="10" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB"/><stop offset="100%" stop-color="#38BDF8"/>
    </linearGradient>
  </defs>
  <path d="M34 14C22 14 14 22 14 32C14 42 22 50 34 50C46 50 54 32 60 32" stroke="url(#ovChrome)" stroke-width="9" stroke-linecap="round"/>
  <path d="M60 32C66 32 74 14 86 14C98 14 106 22 106 32C106 42 98 50 86 50C74 50 66 32 60 32" stroke="url(#ovCrimson)" stroke-width="9" stroke-linecap="round"/>
  <ellipse cx="60" cy="32" rx="52" ry="13" transform="rotate(-22 60 32)" stroke="url(#ovOrbit)" stroke-width="3"/>
  <circle cx="101" cy="14" r="3" fill="#FAFAFA"/>
</svg>"""
(LOGOS / "openverse-infinity-icon.svg").write_text(inf_svg, encoding="utf-8")
(ICONS_WEB / "favicon.svg").write_text(inf_svg, encoding="utf-8")

inner_g = inf_svg.replace('<svg viewBox="0 0 120 64" fill="none" xmlns="http://www.w3.org/2000/svg">', '').replace('</svg>', '')
(LOGOS / "openverse-logo-horizontal.svg").write_text(
    f'<svg viewBox="0 0 420 90" fill="none" xmlns="http://www.w3.org/2000/svg"><g transform="translate(8,13)">{inner_g}</g>'
    '<text x="140" y="48" fill="#FAFAFA" font-family="Plus Jakarta Sans,Inter,sans-serif" font-weight="800" font-size="30" letter-spacing="2">OPEN-<tspan fill="#EF4444">VERSE</tspan></text>'
    '<text x="142" y="70" fill="#A1A1AA" font-family="Plus Jakarta Sans,Inter,sans-serif" font-weight="600" font-size="11" letter-spacing="4">THINK • SEARCH • EXECUTE</text></svg>',
    encoding="utf-8",
)
(LOGOS / "openverse-logo-stacked.svg").write_text(
    f'<svg viewBox="0 0 260 170" fill="none" xmlns="http://www.w3.org/2000/svg"><g transform="translate(70,12)">{inner_g}</g>'
    '<text x="130" y="114" text-anchor="middle" fill="#FAFAFA" font-family="Plus Jakarta Sans,Inter,sans-serif" font-weight="800" font-size="28" letter-spacing="2">OPEN-<tspan fill="#EF4444">VERSE</tspan></text>'
    '<text x="130" y="138" text-anchor="middle" fill="#A1A1AA" font-family="Plus Jakarta Sans,Inter,sans-serif" font-weight="600" font-size="10" letter-spacing="3.5">THINK • SEARCH • EXECUTE</text></svg>',
    encoding="utf-8",
)
(LOGOS / "openverse-logo-monochrome-white.svg").write_text(
    inf_svg.replace("url(#ovChrome)", "#FAFAFA").replace("url(#ovCrimson)", "#FAFAFA").replace("url(#ovOrbit)", "#FAFAFA"),
    encoding="utf-8",
)
(LOGOS / "openverse-logo-monochrome-dark.svg").write_text(
    inf_svg.replace("url(#ovChrome)", "#09090B").replace("url(#ovCrimson)", "#09090B").replace("url(#ovOrbit)", "#09090B"),
    encoding="utf-8",
)

hero_raw = sheet.crop((0, int(sh * 0.48), sw, sh))
hero_raw.resize((2560, 900), Image.Resampling.LANCZOS).save(BANNERS / "openverse-hero-banner.png", "PNG")
hero_raw.resize((1200, 630), Image.Resampling.LANCZOS).save(BANNERS / "openverse-og-card.png", "PNG")
hero_raw.resize((1280, 420), Image.Resampling.LANCZOS).save(BANNERS / "openverse-github-readme-banner.png", "PNG")

tile_1024 = fit_center(emblem_raw, 1024, 1024, pad=0.78, bg=(5, 7, 13, 255))
tile_1024.save(ICONS_DESK / "icon.png", "PNG")
tile_1024.save(ICONS_DESK / "icon.ico", "ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
entries = []
for ostype, pxsz in [(b"icp4", 16), (b"icp5", 32), (b"icp6", 64), (b"ic07", 128), (b"ic08", 256), (b"ic09", 512), (b"ic10", 1024)]:
    buf = BytesIO()
    tile_1024.resize((pxsz, pxsz), Image.Resampling.LANCZOS).save(buf, "PNG")
    d = buf.getvalue()
    entries.append(ostype + struct.pack(">I", 8 + len(d)) + d)
body = b"".join(entries)
(ICONS_DESK / "icon.icns").write_bytes(b"icns" + struct.pack(">I", 8 + len(body)) + body)

tile_1024.save(ICONS_WEB / "favicon.ico", "ICO", sizes=[(16, 16), (32, 32), (48, 48)])
tile_1024.resize((180, 180), Image.Resampling.LANCZOS).save(ICONS_WEB / "apple-touch-icon.png", "PNG")
tile_1024.resize((192, 192), Image.Resampling.LANCZOS).save(ICONS_WEB / "icon-192.png", "PNG")
tile_1024.resize((512, 512), Image.Resampling.LANCZOS).save(ICONS_WEB / "icon-512.png", "PNG")

fit_center(emblem_raw, 432, 432, pad=0.72).save(ICONS_AND / "ic_launcher_foreground.png", "PNG")
(ICONS_AND / "ic_launcher_background.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="ic_launcher_background">#05070D</color>\n</resources>\n',
    encoding="utf-8",
)
for folder, sz in [("mipmap-mdpi", 48), ("mipmap-hdpi", 72), ("mipmap-xhdpi", 96), ("mipmap-xxhdpi", 144), ("mipmap-xxxhdpi", 192)]:
    mdir = ICONS_AND / folder
    mdir.mkdir(parents=True, exist_ok=True)
    tile_1024.resize((sz, sz), Image.Resampling.LANCZOS).save(mdir / "ic_launcher.png", "PNG")
    mask = Image.new("L", (sz, sz), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, sz - 1, sz - 1), fill=255)
    rnd = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    rnd.paste(tile_1024.resize((sz, sz), Image.Resampling.LANCZOS), (0, 0), mask)
    rnd.save(mdir / "ic_launcher_round.png", "PNG")

print("PHASE 1 COMPLETE")
