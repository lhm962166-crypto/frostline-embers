from __future__ import annotations

import argparse
import html
import re
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageOps

from build_support_gallery import INDEX, PORTRAIT_IMPORT_DIR, ROOT


# 七行四列的图集按以下顺序排列。组内从左到右，组间从上到下。
SHEET_ORDER = (
    "法尔伽", "薇斯纳", "桑多涅", "流浪者",
    "杜林", "雅珂达", "菈乌玛", "爱诺",
    "伊涅芙", "塔利雅", "爱可菲", "伊法",
    "伊安珊", "梦见月瑞希", "茜特菈莉", "蓝砚",
    "安娜丝塔夏", "达妮卡", "瓦列里", "沃雅妮莎",
    "奥黛塔", "旅行者（冰）", "阿罗夏", "尼可",
    "布伦妮", "莉奈娅", "哥伦比娅", "叶洛亚",
)
SHEET_COLUMNS = 4
SHEET_ROWS = 7
IMAGE_EXTENSIONS = {".png", ".webp", ".jpg", ".jpeg"}
CARD_PATTERN = re.compile(
    r'(<a class="card(?: support-card)?"[^>]*>)(\s*<img\b[^>]*>)(.*?</a>)', re.S
)


def update_card_images(page: str, names: set[str]) -> str:
    updated: set[str] = set()

    def replace_card(match: re.Match[str]) -> str:
        anchor, image, rest = match.groups()
        name_attribute = re.search(r'\bdata-name="([^"]+)"', anchor)
        if name_attribute is None:
            return match.group(0)
        name = html.unescape(name_attribute[1])
        if name not in names:
            return match.group(0)
        if name in updated:
            raise ValueError(f"图鉴里有重复的卡片名称 {name}")
        path = (PORTRAIT_IMPORT_DIR / f"{name}.png").relative_to(ROOT).as_posix()
        escaped_path = html.escape(path, quote=True)
        anchor, href_count = re.subn(r'\bhref="[^"]*"', f'href="{escaped_path}"', anchor)
        image, src_count = re.subn(r'\bsrc="[^"]*"', f'src="{escaped_path}"', image)
        if href_count != 1 or src_count != 1:
            raise ValueError(f"找不到 {name} 唯一的图片链接")
        updated.add(name)
        return anchor + image + rest

    result = CARD_PATTERN.sub(replace_card, page)
    if missing := names - updated:
        raise ValueError(f"图鉴里找不到这些角色：{'、'.join(sorted(missing))}")
    return result


def import_individual_files(folder: Path, staging: Path) -> list[str]:
    if not folder.is_dir():
        raise ValueError(f"找不到图片文件夹 {folder}")
    sources: dict[str, Path] = {}
    for path in folder.iterdir():
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS:
            continue
        name = path.stem
        if name in sources:
            raise ValueError(f"同一个角色有多张候选图 {name}")
        sources[name] = path
    for name, source in sources.items():
        with Image.open(source) as image:
            ImageOps.exif_transpose(image).convert("RGBA").save(staging / f"{name}.png")
    return sorted(sources)


def crop_sheet(source: Path, staging: Path, margin: int) -> list[str]:
    with Image.open(source) as original:
        sheet = ImageOps.exif_transpose(original).convert("RGBA")
    try:
        width, height = sheet.size
        if width % SHEET_COLUMNS or height % SHEET_ROWS:
            raise ValueError("图集尺寸需能等分成四列七行。可用 --images 导入已经裁好的图片。")
        tile_width, tile_height = width // SHEET_COLUMNS, height // SHEET_ROWS
        if min(tile_width, tile_height) <= 2 * margin:
            raise ValueError("裁切边距过大，格子里会没有剩余像素。")
        for index, name in enumerate(SHEET_ORDER):
            row, column = divmod(index, SHEET_COLUMNS)
            left, top = column * tile_width, row * tile_height
            box = (left + margin, top + margin, left + tile_width - margin, top + tile_height - margin)
            with sheet.crop(box) as tile:
                tile.save(staging / f"{name}.png")
    finally:
        sheet.close()
    return list(SHEET_ORDER)


def main() -> None:
    parser = argparse.ArgumentParser(description="裁切或导入已有图片，并更新对应的角色图鉴卡片。")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--images", type=Path, help="包含按角色名命名的单张图片的文件夹，可只放部分角色")
    source.add_argument("--sheet", type=Path, help="四列七行图集，顺序见 --list")
    source.add_argument("--list", action="store_true", help="查看图集每一行的角色顺序")
    parser.add_argument("--margin", type=int, default=0, help="使用 --sheet 时，每个格子的四边裁去的像素数")
    parser.add_argument("--apply", action="store_true", help="写入图鉴。省略此参数时只校验并预览匹配列表")
    args = parser.parse_args()

    if args.list:
        for start in range(0, len(SHEET_ORDER), SHEET_COLUMNS):
            print(" · ".join(SHEET_ORDER[start:start + SHEET_COLUMNS]))
        return
    if args.margin < 0 or (args.margin and args.sheet is None):
        parser.error("--margin 必须是非负整数，且只用于 --sheet。")

    try:
        with TemporaryDirectory(prefix="portrait-import-", dir=ROOT) as temp:
            staging = Path(temp)
            names = (crop_sheet(args.sheet, staging, args.margin) if args.sheet is not None
                     else import_individual_files(args.images, staging))
            if not names:
                raise ValueError("文件夹没有可导入的图片。")
            page = update_card_images(INDEX.read_text(encoding="utf-8"), set(names))
            if args.apply:
                PORTRAIT_IMPORT_DIR.mkdir(exist_ok=True)
                staged_index = staging / INDEX.name
                staged_index.write_text(page, encoding="utf-8")
                for name in names:
                    filename = f"{name}.png"
                    (staging / filename).replace(PORTRAIT_IMPORT_DIR / filename)
                staged_index.replace(INDEX)
            print(f"{'已导入' if args.apply else '已校验'} {len(names)} 张图鉴图片")
            print("、".join(names))
    except (OSError, ValueError) as error:
        parser.exit(1, f"导入失败：{error}\n")


if __name__ == "__main__":
    main()
