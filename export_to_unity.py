import base64
import io
import json
import os
import re
import shutil
from collections import deque
from PIL import Image

ROOT = r"c:\Users\22980\Desktop\game"
UNITY = os.path.join(ROOT, "UnityProject")
RES_DATA = os.path.join(UNITY, "Assets", "Resources", "Data")
RES_ART = os.path.join(UNITY, "Assets", "Resources", "Art")
SCRIPTS = os.path.join(UNITY, "Assets", "Scripts")
EDITOR = os.path.join(UNITY, "Assets", "Editor")
SCENES = os.path.join(UNITY, "Assets", "Scenes")

for d in [RES_DATA, RES_ART, SCRIPTS, EDITOR, SCENES,
          os.path.join(RES_ART, "Scenes"),
          os.path.join(RES_ART, "Heroes"),
          os.path.join(RES_ART, "Monsters"),
          os.path.join(RES_ART, "Summons"),
          os.path.join(RES_ART, "Foods"),
          os.path.join(RES_ART, "Weapons")]:
    os.makedirs(d, exist_ok=True)

def cutout_and_crop_hero(img: Image.Image) -> Image.Image:
    im = img.convert("RGBA")
    w, h = im.size
    px = im.load()
    # Check if corners are already transparent
    corners = [px[0, 0][3], px[w - 1, 0][3], px[0, h - 1][3], px[w - 1, h - 1][3]]
    if max(corners) > 20:
        # Flood-fill remove warm yellow/orange sunburst background from all 4 borders
        visited = [[False] * w for _ in range(h)]
        q = deque()
        for x in range(w):
            q.append((x, 0))
            q.append((x, h - 1))
        for y in range(h):
            q.append((0, y))
            q.append((w - 1, y))
        while q:
            cx, cy = q.popleft()
            if visited[cy][cx]:
                continue
            visited[cy][cx] = True
            r, g, b, a = px[cx, cy]
            # Background sunburst pixels are bright warm yellow/orange (high R, medium-high G, low B)
            is_bg = (a < 20) or (r > 155 and g > 110 and b < 135 and (r - b) > 55) or (r > 225 and g > 210 and b > 140)
            if is_bg:
                px[cx, cy] = (0, 0, 0, 0)
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                        q.append((nx, ny))
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    return im

# 1. Export Foods JSON (456)
food_js = open(os.path.join(ROOT, "food-data.js"), encoding="utf-8").read()
m_food = re.search(r"const FOOD_DATA\s*=\s*(\[.*\]);", food_js, re.S)
foods = json.loads(m_food.group(1)) if m_food else []
with open(os.path.join(RES_DATA, "foods.json"), "w", encoding="utf-8") as f:
    json.dump({"items": foods}, f, ensure_ascii=False, indent=2)

# 2. Export Weapons JSON (254)
ars_js = open(os.path.join(ROOT, "arsenal-data.js"), encoding="utf-8").read()
weapons = []
for idx, m in enumerate(re.finditer(r'^\s*\["([^"]+)",\s*"([^"]+)",\s*(\d+),\s*"([^"]+)",\s*"([^"]*)",\s*(true|false),\s*(-?\d+),\s*(\d+),\s*"([^"]*)",\s*"([^"]*)",\s*"([^"]*)"', ars_js, re.M), start=1):
    weapons.append({
        "id": f"atlas-{idx}", "number": f"{idx:03d}", "name": m.group(1), "kind": m.group(2),
        "rarity": int(m.group(3)), "color": m.group(4), "baseAttack": int(m.group(8)),
        "substat": m.group(9), "subvalue": m.group(10), "passiveName": m.group(11)
    })
with open(os.path.join(RES_DATA, "weapons.json"), "w", encoding="utf-8") as f:
    json.dump({"items": weapons}, f, ensure_ascii=False, indent=2)

# 3. Export World Bosses JSON (52)
wb_js = open(os.path.join(ROOT, "world-boss-signatures.js"), encoding="utf-8").read()
world_bosses = []
for m in re.finditer(r'(m03\d\d):\s*\{name:"([^"]+)",\s*mode:"([^"]+)"', wb_js):
    world_bosses.append({"id": m.group(1), "name": m.group(2), "mode": m.group(3)})
with open(os.path.join(RES_DATA, "world_bosses.json"), "w", encoding="utf-8") as f:
    json.dump({"items": world_bosses}, f, ensure_ascii=False, indent=2)

# 4. Extract clean transparent cutout heroes from avatar-textures.js
av_raw = open(os.path.join(ROOT, "avatar-textures.js"), encoding="utf-8").read()
av_json = json.loads(av_raw[av_raw.index("{"):av_raw.rindex("}") + 1])
for key, b64 in av_json.items():
    if "那维莱特" in key:
        im = cutout_and_crop_hero(Image.open(io.BytesIO(base64.b64decode(b64))))
        out_p = os.path.join(RES_ART, "Heroes", "neuvillette.png")
        im.save(out_p, "PNG")
        print(f"Hero Neuvillette cutout saved: {im.size}, cornerAlpha={im.getpixel((0,0))[3]}")
    elif "丝柯克" in key:
        im = cutout_and_crop_hero(Image.open(io.BytesIO(base64.b64decode(b64))))
        out_p = os.path.join(RES_ART, "Heroes", "skirk.png")
        im.save(out_p, "PNG")
        print(f"Hero Skirk cutout saved: {im.size}, cornerAlpha={im.getpixel((0,0))[3]}")

# 5. Copy REAL HD 1344x756 scenes + monsters + summons + foods
def copy_if_exists(src_rel, dst_rel):
    src = os.path.join(ROOT, src_rel)
    dst = os.path.join(RES_ART, dst_rel)
    if os.path.exists(src):
        shutil.copy2(src, dst)
        return True
    print("  [WARN missing]:", src_rel)
    return False

copied = 0
for s, d in [
    ("hub-assets/cloud-courtyard.png", "Scenes/cloud-courtyard.png"),
    ("八地区像素场景设计/独立场景/璃月-04.png", "Scenes/liyue-04.png"),
    ("八地区像素场景设计/独立场景/蒙德-01.png", "Scenes/mondstadt-01.png"),
    ("monster-sprites/boss-liyue-02.png", "Monsters/oceanid.png"),
    ("monster-sprites/mondstadt-01.png", "Monsters/ruin_guard.png"),
    ("boss-summons/hydroMimic_crane.png", "Summons/hydroMimic_crane.png"),
    ("boss-summons/hydroMimic_boar.png", "Summons/hydroMimic_boar.png"),
    ("boss-summons/hydroMimic_squirrel.png", "Summons/hydroMimic_squirrel.png"),
    ("boss-summons/skull.png", "Summons/skull.png"),
    ("boss-summons/sentinel.png", "Summons/sentinel.png"),
    ("boss-summons/duck.png", "Summons/duck.png"),
    ("原神食物像素图鉴/assets_128_hd/001-野菇鸡肉串.png", "Foods/001.png"),
    ("原神食物像素图鉴/assets_128_hd/002-提瓦特煎蛋.png", "Foods/002.png"),
    ("原神食物像素图鉴/assets_128_hd/196-仙跳墙.png", "Foods/196.png"),
]:
    if copy_if_exists(s, d):
        copied += 1

print(f"Exported JSON -> foods: {len(foods)}, weapons: {len(weapons)}, world_bosses: {len(world_bosses)} | Art copied: {copied}")
