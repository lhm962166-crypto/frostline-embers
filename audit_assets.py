"""Reusable asset integrity & discrepancy audit script for 《霜轨余烬》."""
from pathlib import Path
from PIL import Image
import glob

ROOT = Path(__file__).resolve().parent

def audit_scenes():
    files = sorted(f for f in (ROOT / "八地区像素场景设计" / "独立场景").glob("*.png") if not f.name.endswith("-fg.png"))
    new_scenes, old_scenes = [], []
    for f in files:
        w, h = Image.open(f).size
        (new_scenes if w >= 1200 else old_scenes).append((f.name, w, h))
    print(f"=== 战斗场景 PNG: {len(files)} 张 (新版高清: {len(new_scenes)}, 待升级旧版: {len(old_scenes)}) ===")
    if old_scenes:
        print("  待升级清单:", ", ".join(name for name, _, _ in old_scenes))

def audit_monsters():
    files = sorted((ROOT / "monster-sprites").glob("*"))
    non_png = [f.name for f in files if f.suffix.lower() != ".png"]
    print(f"=== monster-sprites: {len(files)} 个文件 (非 PNG: {len(non_png)}) ===")
    if non_png:
        print("  非 PNG 文件:", non_png)
    # Check duplicate/small/odd files
    small = []
    for f in files:
        if f.suffix.lower() == ".png":
            w, h = Image.open(f).size
            if w < 64 or h < 64:
                small.append((f.name, w, h))
    if small:
        print("  小于 64px 的文件:", small)

def audit_imports():
    files = sorted((ROOT / "主C像素图" / "图鉴导入").glob("*.png"))
    low_res = []
    for f in files:
        im = Image.open(f)
        w, h = im.size
        if max(w, h) < 256:
            low_res.append((f.name, w, h))
    print(f"=== 图鉴导入立绘: {len(files)} 张 (maxSide < 256px 偏低分辨率: {len(low_res)}) ===")
    if low_res:
        print("  偏低分辨率名单:", ", ".join(f"{n}({w}x{h})" for n, w, h in low_res))

def audit_relics_and_weapons():
    relics = list((ROOT / "relic-art").glob("*.png"))
    sheets = sorted((ROOT / "原神武器像素图鉴" / "spritesheets").glob("*.png"))
    print(f"=== relic-art: {len(relics)} 张 PNG ===")
    print(f"=== 武器精灵图集: {len(sheets)} 张 ({', '.join(s.name for s in sheets)}) ===")

if __name__ == "__main__":
    audit_scenes()
    audit_monsters()
    audit_imports()
    audit_relics_and_weapons()
