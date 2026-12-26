from __future__ import annotations

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent
OUT = ROOT / "辅助角色像素图"
GENERATED = Path(r"C:\Users\22980\.codex\generated_images\01a278ec-d216-75a2-971b-8bc8e2028ec7")
DATA = json.loads((ROOT / "辅助角色数据.json").read_text(encoding="utf-8"))
BY_NAME = {entry["name"]: entry for entry in DATA}

# Each source is an 8-cell, 4-by-2 image sheet except the final 5-character sheet.
SHEETS = [
    ("exec-1a2155bf-c863-42ba-a773-778ec674eb85.png", ["班尼特", "行秋", "香菱", "菲谢尔", "钟离", "枫原万叶", "纳西妲", "芙宁娜"]),
    ("exec-7e356181-c5be-47ce-9ff2-f60683f658e4.png", ["安娜丝塔夏", "达妮卡", "瓦列里", "沃雅妮莎", "奥黛塔", "旅行者（冰）", "阿罗夏", "尼可"]),
    ("exec-1c8ade9a-1913-4389-a2f8-2ab640bd4d69.png", ["布伦妮", "莉奈娅", "哥伦比娅", "叶洛亚", "杜林", "雅珂达", "菈乌玛", "爱诺"]),
    ("exec-4dd75c85-4dfd-4363-b9b0-d157d7ca8c8d.png", ["伊涅芙", "塔利雅", "爱可菲", "伊法", "伊安珊", "梦见月瑞希", "茜特菈莉", "蓝砚"]),
    ("exec-6f750bae-0c1c-4a8a-846e-205ad29be6b9.png", ["欧洛伦", "希诺宁", "旅行者（火）", "卡齐娜", "艾梅莉埃", "希格雯", "千织", "闲云"]),
    ("exec-69c70bf2-c91f-412f-bd81-148c4f73a344.png", ["夏沃蕾", "夏洛蒂", "旅行者（水）", "琳妮特", "绮良良", "白术", "迪希雅", "米卡"]),
    ("exec-91670cd0-1de3-404e-b85e-9681bb2c21ef.png", ["瑶瑶", "珐露珊", "莱依拉", "妮露", "坎蒂丝", "旅行者（草）", "多莉", "柯莱"]),
    ("exec-531a9ae2-e8cf-4cfe-b97d-c785ff28f7b9.png", ["夜兰", "久岐忍", "八重神子", "申鹤", "云堇", "五郎", "托马", "埃洛伊"]),
    ("exec-aa764a51-231a-4338-813d-4fdc43081f2f.png", ["珊瑚宫心海", "九条裟罗", "旅行者（雷）", "早柚", "罗莎莉亚", "阿贝多", "迪奥娜", "辛焱"]),
    ("exec-e6bc7eee-5dce-40ea-a4be-51bd1a587b4f.png", ["旅行者（风）", "旅行者（岩）", "莫娜", "七七", "琴", "温迪", "安柏", "芭芭拉"]),
    ("exec-11a57f9a-a2e3-4000-b115-0e1f9aeb48ff.png", ["北斗", "凯亚", "丽莎", "砂糖", "重云"]),
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    saved: set[str] = set()
    for filename, names in SHEETS:
        source = GENERATED / filename
        if not source.is_file():
            raise SystemExit(f"Missing generated atlas: {source}")
        sheet = Image.open(source).convert("RGB")
        width, height = sheet.size
        for index, name in enumerate(names):
            if name in saved:
                raise SystemExit(f"Duplicate atlas entry: {name}")
            if name not in BY_NAME:
                raise SystemExit(f"Character absent from roster: {name}")
            row, col = divmod(index, 4)
            x0 = round(col * width / 4) + 7
            x1 = round((col + 1) * width / 4) - 7
            y0 = round(row * height / 2) + 7
            y1 = round((row + 1) * height / 2) - 7
            tile = sheet.crop((x0, y0, x1, y1))
            target = OUT / BY_NAME[name]["file"]
            tile.save(target, optimize=True)
            saved.add(name)
    expected = {entry["name"] for entry in DATA}
    if saved != expected:
        raise SystemExit(f"Missing {len(expected - saved)} sprites: {sorted(expected - saved)}")
    print(f"Saved {len(saved)} support-role sprites to {OUT}")


if __name__ == "__main__":
    main()
