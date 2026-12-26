from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

from PIL import Image

from draw_weapon_redesigns import make_bow, make_catalyst


ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
SHEETS_DIR = ROOT / "spritesheets"
GENERATED_ROOT = Path(r"C:\Users\22980\.codex\generated_images\01a278ec-d216-75a2-971b-8bc8e2028ec7")
TYPE_ORDER = ["单手剑", "双手剑", "长柄武器", "法器", "弓"]
REDESIGN_RENDERERS = {"法器": make_catalyst, "弓": make_bow}
SHEET_FILES = {
    "单手剑": "single-swords.png",
    "双手剑": "greatswords.png",
    "长柄武器": "polearms.png",
    "法器": "catalysts.png",
    "弓": "bows.png",
}

SHEETS = {
    "单手剑": [
        "exec-fbf7e85d-20fa-4a81-bb71-a7f5f20b0b2a.png",
        "exec-77e3be30-a0b3-407a-9046-4e1bb315c0ae.png",
        "exec-0ddd47e2-4453-4ef5-b18b-41eed849f826.png",
        "exec-26315684-6eb3-483a-99c6-78158fd67bdc.png",
    ],
    "双手剑": [
        "exec-7be1c4b3-d9e5-4867-93c7-b42f10efeae2.png",
        "exec-13dc8349-2034-4b2d-9c8e-5f15c042dcb1.png",
        "exec-ee0b1b2c-8d58-4da8-a6ce-1f9159ebdef0.png",
    ],
    "长柄武器": [
        "exec-8c5f0558-0922-4e95-ae29-1f2ee5a4d535.png",
        "exec-4c830e85-a959-4f20-bcae-6a51e63816c1.png",
        "exec-69722480-b2f1-46a4-93a6-a2a66f52e0fb.png",
    ],
}


def remove_offwhite_background(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    if im.getpixel((0, 0))[3] == 0:
        return im
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 245 and min(r, g, b) > 220 and max(r, g, b) - min(r, g, b) < 45:
                px[x, y] = (r, g, b, 0)
    return im


def fit_icon(crop: Image.Image) -> Image.Image:
    crop = remove_offwhite_background(crop)
    alpha = crop.getchannel("A")
    bbox = alpha.getbbox()
    icon = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    if not bbox:
        return icon
    crop = crop.crop(bbox)
    scale = min(58 / crop.width, 58 / crop.height)
    size = (max(1, round(crop.width * scale)), max(1, round(crop.height * scale)))
    crop = crop.resize(size, Image.Resampling.NEAREST)
    icon.alpha_composite(crop, ((64 - size[0]) // 2, (64 - size[1]) // 2))
    return icon


def cut_sheet(path: Path, slot: int) -> Image.Image:
    sheet = Image.open(path).convert("RGBA")
    w, h = sheet.size
    row, col = divmod(slot, 4)
    box = (round(col * w / 4), round(row * h / 4), round((col + 1) * w / 4), round((row + 1) * h / 4))
    return fit_icon(sheet.crop(box))


def make_spritesheet(items: list[dict], path: Path, cols: int = 8) -> None:
    rows = math.ceil(len(items) / cols)
    sheet = Image.new("RGBA", (cols * 64, rows * 64), (0, 0, 0, 0))
    for i, item in enumerate(items):
        icon = Image.open(ROOT / item["icon"]).convert("RGBA")
        sheet.alpha_composite(icon, ((i % cols) * 64, (i // cols) * 64))
    sheet.save(path, optimize=True)


def write_gallery(items: list[dict]) -> None:
    data = json.dumps(items, ensure_ascii=False, separators=(",", ":"))
    html = r'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>原神武器像素图鉴</title>
<style>
:root{color-scheme:dark;--bg:#151923;--panel:#202839;--line:#46546b;--gold:#ffd86b;--text:#f3f4f8;--muted:#aeb8ca}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 50% -10%,#35435b,var(--bg) 45%);color:var(--text);font-family:"Microsoft YaHei",system-ui,sans-serif}
header{padding:28px 24px 16px;text-align:center}h1{margin:0 0 8px;font-size:28px;letter-spacing:2px;color:var(--gold);text-shadow:2px 2px #6d4e12}header p{margin:0;color:var(--muted)}
.toolbar{position:sticky;top:0;z-index:2;background:#151923ed;backdrop-filter:blur(8px);padding:12px 18px;border-block:1px solid #39465a;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
input,select{background:#222d40;border:1px solid #52617a;border-radius:5px;color:var(--text);padding:10px 12px;font-size:14px;min-width:150px}input{min-width:min(360px,90vw)}
#count{width:100%;text-align:center;color:var(--muted);font-size:13px;margin-top:2px}
main{max-width:1280px;margin:18px auto 60px;padding:0 18px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.card{background:linear-gradient(150deg,#263248,#1a2230);border:2px solid var(--line);border-radius:8px;padding:12px 10px 10px;min-height:170px;box-shadow:0 4px 0 #0d1119;transition:transform .12s,border-color .12s}.card:hover{transform:translateY(-3px);border-color:var(--gold)}
.icon{width:72px;height:72px;display:block;margin:0 auto 6px;image-rendering:pixelated;object-fit:contain;filter:drop-shadow(0 3px 0 #090c12)}
.name{font-weight:700;text-align:center;min-height:40px;font-size:14px;line-height:1.45}.stars{text-align:center;letter-spacing:1px;color:var(--gold);font-size:12px;margin:2px 0 6px}.meta{text-align:center;color:var(--muted);font-size:11px;line-height:1.5}.type-pill{display:inline-block;border:1px solid #50627e;border-radius:99px;padding:1px 7px;margin:0 2px}
.empty{text-align:center;color:var(--muted);padding:60px 12px;display:none}.note{max-width:1000px;margin:28px auto 0;color:#99a7ba;text-align:center;font-size:12px;line-height:1.8}
@media(max-width:500px){header{padding-top:22px}h1{font-size:23px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.card{min-height:158px}}
</style></head><body><header><h1>原神武器像素图鉴</h1><p>7.2 版 · 254 把武器 · 64×64 像素风图标</p></header>
<section class="toolbar"><input id="search" placeholder="搜索武器名称" autocomplete="off"><select id="type"><option value="">全部类型</option></select><select id="rarity"><option value="">全部星级</option><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select><div id="count"></div></section>
<main><div class="grid" id="grid"></div><div class="empty" id="empty">没有找到符合条件的武器。</div><p class="note">本图鉴为像素风原创化造型，用于小游戏美术参考；不是游戏内武器立绘复刻。每个图标均提供独立 PNG 文件，分类精灵图位于 spritesheets 文件夹。</p></main>
<script>
const items = __DATA__;
const search=document.querySelector('#search'),type=document.querySelector('#type'),rarity=document.querySelector('#rarity'),grid=document.querySelector('#grid'),count=document.querySelector('#count'),empty=document.querySelector('#empty');
[...new Set(items.map(x=>x.weapon))].forEach(t=>{const o=document.createElement('option');o.value=t;o.textContent=t;type.appendChild(o)});
function render(){const q=search.value.trim().toLowerCase();const list=items.filter(x=>(!q||x.name.toLowerCase().includes(q))&&(!type.value||x.weapon===type.value)&&(!rarity.value||String(x.rarity)===rarity.value));grid.innerHTML=list.map(x=>`<article class="card"><img class="icon" loading="lazy" src="${x.icon}" alt="${x.name}"><div class="name">${x.name}</div><div class="stars">${'★'.repeat(x.rarity)}</div><div class="meta"><span class="type-pill">${x.weapon}</span><br>1级攻击力 ${x.atk} · ${x.substat==='无'?'无副属性':x.substat+' '+x.subvalue}</div></article>`).join('');count.textContent=`显示 ${list.length} / ${items.length} 把`;empty.style.display=list.length?'none':'block'}
search.addEventListener('input',render);type.addEventListener('change',render);rarity.addEventListener('change',render);render();
</script></body></html>'''.replace("__DATA__", data)
    (ROOT / "index.html").write_text(html, encoding="utf-8")


def main() -> None:
    ASSETS.mkdir(exist_ok=True)
    SHEETS_DIR.mkdir(exist_ok=True)
    raw = json.loads((ROOT / "weapons.json").read_text(encoding="utf-8"))
    grouped = {kind: [w for w in raw if w["weapon"] == kind] for kind in TYPE_ORDER}
    records: list[dict] = []
    global_index = 0

    for kind in TYPE_ORDER:
        weapons = grouped[kind]
        generated_sheet_names = SHEETS.get(kind, [])
        sheet_cursor = 0
        for sheet_name in generated_sheet_names:
            path = GENERATED_ROOT / sheet_name
            count = min(16, len(weapons) - sheet_cursor)
            for slot in range(count):
                w = weapons[sheet_cursor]
                icon = cut_sheet(path, slot)
                global_index += 1
                filename = f"{global_index:03d}-{w['name']}.png"
                icon.save(ASSETS / filename, optimize=True)
                records.append({**w, "icon": f"assets/{filename}", "art": "pixel-sheet"})
                sheet_cursor += 1
        while sheet_cursor < len(weapons):
            w = weapons[sheet_cursor]
            global_index += 1
            icon = REDESIGN_RENDERERS[kind](w["name"])
            filename = f"{global_index:03d}-{w['name']}.png"
            icon.save(ASSETS / filename, optimize=True)
            records.append({**w, "icon": f"assets/{filename}", "art": "pixel-redesign"})
            sheet_cursor += 1

    write_catalog(records)
    for kind in TYPE_ORDER:
        subset = [x for x in records if x["weapon"] == kind]
        make_spritesheet(subset, SHEETS_DIR / SHEET_FILES[kind])
    print(f"Built {len(records)} icons in {ASSETS}")


def write_catalog(records):
    (ROOT / "catalog.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    write_gallery(records)
    readme = """# 原神武器像素图鉴

- 双击 index.html 打开离线图鉴，支持按名称搜索和按类型、星级筛选。
- assets 文件夹收录 254 个独立的 64×64 透明 PNG。
- spritesheets 文件夹收录 5 张分类精灵图，每行 8 格。
- 本次按武器主题重做了 56 把法器和 50 把弓。每件都有自己的外形、配色和饰件配置。
"""
    (ROOT / "README.md").write_text(readme, encoding="utf-8")


def refresh_redesigns():
    records = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
    for kind, renderer in REDESIGN_RENDERERS.items():
        subset = [record for record in records if record["weapon"] == kind]
        sprites = [(record, renderer(record["name"])) for record in subset]
        for record, image in sprites:
            image.save(ROOT / record["icon"], optimize=True)
            record["art"] = "pixel-redesign"
        make_spritesheet(subset, SHEETS_DIR / SHEET_FILES[kind])
    write_catalog(records)

def build_combat_bows():
    weapons = json.loads((ROOT / "weapons.json").read_text(encoding="utf-8"))
    bows = [weapon for weapon in weapons if weapon["weapon"] == "弓"]
    sheet = Image.new("RGBA", (8 * 64, math.ceil(len(bows) / 8) * 64))
    mounts = []
    for slot, bow in enumerate(bows):
        image, upper, lower, grip = make_bow(bow["name"], battle=True)
        sheet.alpha_composite(image, ((slot % 8) * 64, (slot // 8) * 64))
        mounts.append([*grip, *upper, *lower])
    sheet.save(SHEETS_DIR / "combat-bows.png", optimize=True)
    rows = ["  " + json.dumps(mount) for mount in mounts]
    (ROOT.parent / "bow-combat-data.js").write_text(
        '"use strict";\n\n// Bow grip and string endpoints in atlas slot order.\nconst COMBAT_BOW_MOUNTS = [\n'
        + ",\n".join(rows) + "\n];\n", encoding="utf-8"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--redesigns", action="store_true", help="Rebuild only the catalyst and bow sprites.")
    parser.add_argument("--combat-bows", action="store_true", help="Build the stringless bows and their combat mounts.")
    args = parser.parse_args()
    if args.combat_bows:
        build_combat_bows()
    elif args.redesigns:
        refresh_redesigns()
    else:
        main()
