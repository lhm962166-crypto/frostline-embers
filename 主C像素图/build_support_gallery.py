from __future__ import annotations

import html
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "角色索引.html"
DATA = ROOT / "辅助角色数据.json"
ASSET_DIR = ROOT / "辅助角色像素图"
PORTRAIT_IMPORT_DIR = ROOT / "图鉴导入"

ELEMENT_ICON = {"火": "🔥", "水": "💧", "草": "🌿", "雷": "⚡", "岩": "🪨", "冰": "❄️", "风": "🌬️"}
WEAPON_LABEL = {"单手剑": "单手剑", "双手剑": "双手剑", "长柄武器": "长枪", "法器": "法器", "弓": "弓"}


def card_markup(item: dict[str, str]) -> str:
    name = html.escape(item["name"], quote=True)
    imported_portrait = PORTRAIT_IMPORT_DIR / f'{item["name"]}.png'
    relative_path = (imported_portrait.relative_to(ROOT).as_posix()
                     if imported_portrait.is_file() else f'辅助角色像素图/{item["file"]}')
    portrait = html.escape(relative_path, quote=True)
    element = html.escape(item["element"], quote=True)
    role = html.escape(item["role"], quote=True)
    weapon = html.escape(WEAPON_LABEL.get(item["weapon"], item["weapon"]), quote=True)
    icon = ELEMENT_ICON.get(item["element"], "✦")
    return (
        f'<a class="card support-card" href="{portrait}" target="_blank" '
        f'data-name="{name}" data-element="{element}" data-role="{role}">'
        f'<img loading="lazy" src="{portrait}" alt="{name}像素角色图">'
        f'<span class="meta"><b>{name}</b><small>{icon} {element} · {weapon} · {role}</small></span></a>'
    )


def main() -> None:
    entries = json.loads(DATA.read_text(encoding="utf-8"))
    missing = [item["file"] for item in entries if not (ASSET_DIR / item["file"]).is_file()]
    if missing:
        raise SystemExit(f"Still missing {len(missing)} sprite files, for example {missing[:5]}")

    page = INDEX.read_text(encoding="utf-8")
    page = page.replace("<title>原神主C像素角色图 · 角色索引</title>", "<title>原神像素角色图鉴</title>")
    page = page.replace("<header><h1>主 C 像素角色图</h1><p>按手册主 C 栏制作 · 46 位 · 每位角色独立 PNG · 点击卡片打开原图</p></header>",
                        "<header><h1>原神像素角色图鉴</h1><p>主 C 46 位 · 辅助及副 C 85 位 · 共 131 位角色；卡片可按元素、定位和名称筛选</p></header>")
    role_controls = '<span class="filter-label">定位</span><button class="active" data-role-filter="all">全部定位</button><button data-role-filter="主C">主C</button><button data-role-filter="辅助">辅助</button><button data-role-filter="副C">副C</button><button data-role-filter="治疗">治疗</button><button data-role-filter="护盾">护盾</button>'
    if 'data-role-filter="all"' not in page:
        page = page.replace('<button class="" data-filter="风">🌬️ 风</button><input id="search"',
                            '<button class="" data-filter="风">🌬️ 风</button>' + role_controls + '<input id="search"')
    page = re.sub(r'(<a class="card"(?=[^>]*data-element=)(?![^>]*data-role=)[^>]*data-element="[^"]+")>',
                  r'\1 data-role="主C">', page)
    if '<section class="section-heading"><h2>主 C 角色</h2>' not in page:
        page = page.replace('<main id="gallery">', '<section class="section-heading"><h2>主 C 角色</h2><span>46 位</span></section><main id="gallery">', 1)
    support_html = '<section id="supportHeading" class="section-heading"><h2>辅助与副 C 角色</h2><span>85 位</span></section><main id="support-gallery">' + "\n".join(card_markup(item) for item in entries) + '</main>'
    marker = '<p id="empty" class="empty">没有找到匹配角色。</p>'
    section_start = '<!-- SUPPORT_SECTION_START -->'
    section_end = '<!-- SUPPORT_SECTION_END -->'
    wrapped_support = section_start + support_html + section_end
    if section_start in page and section_end in page:
        start = page.index(section_start)
        end = page.index(section_end, start) + len(section_end)
        page = page[:start] + wrapped_support + page[end:]
    elif marker in page:
        page = page.replace(marker, wrapped_support + marker, 1)
    else:
        raise SystemExit("Could not find the gallery insertion point")
    page = page.replace('footer>原创像素 Q 版风格练习素材，画面参考用户提供的像素风格；属于 AI 生成的同人概念图，不是官方立绘。',
                        'footer>像素 Q 版同人概念图，非官方立绘。新增角色定位用于图鉴筛选，具体配队作用会随队伍和玩法变化。元素、武器和角色名单参考 <a href="https://gachage.win/zh/genshin/characters/" target="_blank" rel="noreferrer">原神角色图鉴索引</a>。')

    css = '''
.filter-label{color:#aab5c8;font-size:13px;margin-left:6px}
.section-heading{max-width:1440px;margin:20px auto 12px;padding:0 28px;display:flex;align-items:baseline;gap:12px;color:#ffe091}
.section-heading h2{margin:0;font-size:22px}.section-heading span{font-size:14px;color:#aab5c8}
#support-gallery{max-width:1440px;margin:0 auto;padding:0 28px 40px;display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:18px}
.support-card img{object-fit:contain;image-rendering:pixelated;background:#f9bd35}
@media(max-width:560px){.section-heading{padding:0 16px;margin:16px auto 10px}#support-gallery{padding:0 16px 28px;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}
'''
    if '.filter-label{' not in page:
        page = page.replace('</style>', css + '</style>', 1)
    script_start = page.find('<script>\nlet selectedElement=')
    if script_start < 0:
        script_start = page.find('<script>\nlet selected="all";')
    script_end = page.find('</script>', script_start)
    if script_start < 0 or script_end < 0:
        raise SystemExit("Could not find the gallery filter script")
    new_script = '''<script>
let selectedElement="all",selectedRole="all";
const cards=[...document.querySelectorAll(".card")],search=document.querySelector("#search");
function refresh(){const q=search.value.trim().toLowerCase();let shown=0,supportShown=0;for(const c of cards){const ok=(selectedElement==="all"||c.dataset.element===selectedElement)&&(selectedRole==="all"||c.dataset.role===selectedRole)&&c.dataset.name.toLowerCase().includes(q);c.style.display=ok?"":"none";if(ok){shown++;if(c.classList.contains("support-card"))supportShown++}}document.querySelector("#empty").style.display=shown?"none":"block";document.querySelector("#supportHeading").style.display=supportShown?"":"none"}
document.querySelectorAll("button[data-filter]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("button[data-filter]").forEach(x=>x.classList.remove("active"));b.classList.add("active");selectedElement=b.dataset.filter;refresh()}));
document.querySelectorAll("button[data-role-filter]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("button[data-role-filter]").forEach(x=>x.classList.remove("active"));b.classList.add("active");selectedRole=b.dataset.roleFilter;refresh()}));
search.addEventListener("input",refresh);
</script>'''
    page = page[:script_start] + new_script + page[script_end + len('</script>'):]
    INDEX.write_text(page, encoding="utf-8")
    print(f"Updated {INDEX} with {len(entries)} support and sub-DPS cards")


if __name__ == "__main__":
    main()
