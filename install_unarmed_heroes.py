"""
One-command installer for 46 Unarmed (Empty-Hand) 4x3 Main-C Hero Sprite Sheets.
Usage:
  python install_unarmed_heroes.py [optional_zip_path]
- Extracts PNGs (if zip provided) into animated-heroes-unarmed/
- Normalizes to 1024x768 RGBA, auto-keys solid white/light backgrounds if corners are opaque
- Cleans cross-cell border bleed so every 256x256 cell has clean margins
- Updates ANIMATED_HERO_UNARMED_SHEETS_DATA in animated-sheets-manifest.js automatically
"""
import os, re, sys, json, zipfile
from collections import deque
from PIL import Image

OUT_DIR = "animated-heroes-unarmed"
MANIFEST = "animated-sheets-manifest.js"
os.makedirs(OUT_DIR, exist_ok=True)

def load_hero_names():
    pdata = open("portrait-data.js", encoding="utf-8").read()
    return [n for n, _, _ in re.findall(r'\["([^"]+)",\s*"([^"]+)",\s*"([^"]+)"\]', pdata)]

def key_solid_bg(im):
    w, h = im.size
    px = im.load()
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    if sum(1 for c in corners if c[3] > 200) < 2:
        return im
    br = sum(c[0] for c in corners) // 4
    bg = sum(c[1] for c in corners) // 4
    bb = sum(c[2] for c in corners) // 4
    vis = [[False] * w for _ in range(h)]
    q = deque()
    for sx, sy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if px[sx, sy][3] > 0:
            vis[sy][sx] = True
            q.append((sx, sy))
    for x in range(w):
        for sy in (0, h - 1):
            r, g, b, a = px[x, sy]
            if not vis[sy][x] and a > 0 and abs(r - br) + abs(g - bg) + abs(b - bb) < 55:
                vis[sy][x] = True
                q.append((x, sy))
    for y in range(h):
        for sx in (0, w - 1):
            r, g, b, a = px[sx, y]
            if not vis[y][sx] and a > 0 and abs(r - br) + abs(g - bg) + abs(b - bb) < 55:
                vis[y][sx] = True
                q.append((sx, y))
    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (0, 0, 0, 0)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < w and 0 <= ny < h and not vis[ny][nx]:
                r, g, b, a = px[nx, ny]
                if a > 0 and abs(r - br) + abs(g - bg) + abs(b - bb) < 52:
                    vis[ny][nx] = True
                    q.append((nx, ny))
    return im

def clean_cell_bleed(cell_im, pad=6):
    w, h = cell_im.size
    im = cell_im.copy()
    px = im.load()
    vis = [[False] * w for _ in range(h)]
    comps = []
    for y in range(h):
        for x in range(w):
            if not vis[y][x] and px[x, y][3] > 20:
                q = deque([(x, y)])
                vis[y][x] = True
                pts = []
                minx = maxx = x
                miny = maxy = y
                while q:
                    cx, cy = q.popleft()
                    pts.append((cx, cy))
                    if cx < minx: minx = cx
                    if cx > maxx: maxx = cx
                    if cy < miny: miny = cy
                    if cy > maxy: maxy = cy
                    for dy in (-1, 0, 1):
                        ny = cy + dy
                        if ny < 0 or ny >= h: continue
                        for dx in (-1, 0, 1):
                            nx = cx + dx
                            if nx < 0 or nx >= w: continue
                            if not vis[ny][nx] and px[nx, ny][3] > 20:
                                vis[ny][nx] = True
                                q.append((nx, ny))
                comps.append((len(pts), minx, miny, maxx, maxy, pts))
    if not comps:
        return im
    comps.sort(key=lambda c: c[0], reverse=True)
    main_area = comps[0][0]
    for area, minx, miny, maxx, maxy, pts in comps[1:]:
        if ((minx <= 2 and maxx <= 48) or (maxx >= w - 3 and minx >= w - 49)
                or (miny <= 2 and maxy <= 34) or (maxy >= h - 3 and miny >= h - 35)) and area < max(1600, main_area * 0.22):
            for cx, cy in pts:
                px[cx, cy] = (0, 0, 0, 0)
    minx, miny, maxx, maxy = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 16:
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    if maxx < minx:
        return im
    if minx >= pad and miny >= pad and maxx <= w - 1 - pad and maxy <= h - 1 - pad:
        return im
    crop = im.crop((minx, miny, maxx + 1, maxy + 1))
    cw, ch = crop.size
    safe = w - pad * 2
    scale = min(1.0, safe / cw, safe / ch)
    if scale < 0.999:
        crop = crop.resize((max(1, round(cw * scale)), max(1, round(ch * scale))), Image.LANCZOS)
    nw, nh = crop.size
    dx = max(pad, min(w - pad - nw, round((minx + maxx) / 2.0 - nw / 2.0)))
    dy = max(pad, min(h - pad - nh, min(h - pad, maxy + 1) - nh))
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(crop, (dx, dy), crop)
    return out

def process_png(fp):
    im = Image.open(fp).convert("RGBA")
    if im.size != (1024, 768):
        im = im.resize((1024, 768), Image.LANCZOS)
    im = key_solid_bg(im)
    cw, ch = 256, 256
    out = Image.new("RGBA", (1024, 768), (0, 0, 0, 0))
    for r in range(3):
        for c in range(4):
            cell = im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
            out.paste(clean_cell_bleed(cell), (c * cw, r * ch))
    out.save(fp, optimize=True)

def main():
    heroes = load_hero_names()
    hero_set = set(heroes)
    if len(sys.argv) > 1 and os.path.isfile(sys.argv[1]) and sys.argv[1].lower().endswith(".zip"):
        with zipfile.ZipFile(sys.argv[1], "r") as zf:
            for info in zf.infolist():
                if info.is_dir() or not info.filename.lower().endswith(".png"):
                    continue
                base = os.path.basename(info.filename)
                stem = re.sub(r"^(M?\d+[-_.\s]*)", "", os.path.splitext(base)[0]).strip()
                stem = stem.replace("_空手", "").replace("-空手", "").replace("_unarmed", "").strip()
                if stem in hero_set:
                    dest = os.path.join(OUT_DIR, f"{stem}.png")
                    with zf.open(info) as src, open(dest, "wb") as dst:
                        dst.write(src.read())
                    print(f"Extracted: {info.filename} -> {dest}")

    installed = {}
    for name in heroes:
        fp = os.path.join(OUT_DIR, f"{name}.png")
        if os.path.exists(fp):
            process_png(fp)
            installed[name] = f"{OUT_DIR}/{name}.png"
            print(f"Installed & cleaned: {name} -> {fp}")

    manifest_txt = open(MANIFEST, encoding="utf-8").read()
    replacement = "const ANIMATED_HERO_UNARMED_SHEETS_DATA = " + json.dumps(installed, ensure_ascii=False, indent=2) + ";"
    new_txt = re.sub(
        r"const ANIMATED_HERO_UNARMED_SHEETS_DATA\s*=\s*\{[\s\S]*?\};",
        replacement,
        manifest_txt,
        count=1
    )
    open(MANIFEST, "w", encoding="utf-8").write(new_txt)
    print(f"\nDone! Registered {len(installed)}/{len(heroes)} unarmed 4x3 hero sheets in {MANIFEST}.")

if __name__ == "__main__":
    main()
