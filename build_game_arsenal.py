"""Generate the offline game catalog from the local pixel atlas."""

import json
from pathlib import Path
import sys
from build_weapon_passives import compiled_passives

ROOT = Path(__file__).resolve().parent
ATLAS = ROOT / "原神武器像素图鉴"
sys.path.insert(0, str(ATLAS))
from focus_and_bow_designs import BOWS, CATALYSTS, PALETTES, parse_designs

KINDS = {"单手剑": "sword", "双手剑": "greatsword", "长柄武器": "polearm", "法器": "catalyst", "弓": "bow"}
MELEE_COLORS = [
    ("火焚炎赤烬熔日血", "#ff8f73"),
    ("霜雪寒冰冬冷", "#8bdcfb"),
    ("海水渊河浪波鱼鳍", "#81d8e1"),
    ("夜星蚀黑暗幽月", "#bea0fd"),
    ("叶木苍风绿原森", "#8bdfa3"),
    ("岩砂金铁石铜骨山", "#efc87d"),
    ("银白羽天空光", "#a9c9f4"),
]
HELD = {"journal", "folio", "codex", "horn", "ewer", "lantern", "fan", "lyre", "flask", "scroll", "chimes"}
CATALYST_STYLES = {
    "burst": {"comet", "crown", "censer", "reliquary", "tablet", "flask"},
    "spread": {"lyre", "fan", "chimes", "folio", "scroll", "boomerang"},
    "needle": {"eye", "astrolabe", "mirror", "gyroscope", "ring", "rings"},
}


def main():
    data = json.loads((ATLAS / "catalog.json").read_text(encoding="utf-8"))
    catalysts, bows = parse_designs(CATALYSTS), parse_designs(BOWS)
    output = []
    for entry in data:
        name = entry["name"]
        kind = KINDS[entry["weapon"]]
        style, angle = "", 0
        if kind in ("catalyst", "bow"):
            design = (catalysts if kind == "catalyst" else bows)[name]
            form, palette = design[:2]
            color = "#" + PALETTES[palette][2]
            hold = kind == "bow" or form in HELD
            if kind == "catalyst":
                style = next((tag for tag, forms in CATALYST_STYLES.items() if form in forms), "orb")
            else:
                style = {"compound": "rapid", "compact": "rapid", "fork": "rapid", "split": "split",
                         "lyrebow": "split", "long": "pierce", "tall": "pierce"}.get(form, "arrow")
                angle = int(design[-1])
        else:
            color = next((color for chars, color in MELEE_COLORS if any(c in name for c in chars)), "#eeb192")
            hold = True
        output.append([name, kind, entry["rarity"], color, style, hold, angle, entry["atk"],
                       entry["substat"], entry["subvalue"], entry["effectName"], compiled_passives(entry)])

    header = '"use strict";\n\n// Generated from the local atlas. Row numbers match the atlas slots.\nconst ARSENAL_DATA = [\n'
    rows = ",\n".join("  " + json.dumps(row, ensure_ascii=False) for row in output)
    (ROOT / "arsenal-data.js").write_text(header + rows + "\n];\n", encoding="utf-8")


if __name__ == "__main__":
    main()
