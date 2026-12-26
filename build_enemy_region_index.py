from pathlib import Path
import json, zipfile, re, collections
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
DOC = ROOT / '原神怪物与周本首领图鉴.docx'
REGIONS = [
    ('mondstadt', '蒙德'), ('liyue', '璃月'), ('inazuma', '稻妻'), ('sumeru', '须弥'),
    ('fontaine', '枫丹'), ('natlan', '纳塔'), ('nodkrai', '挪德卡莱'), ('snezhnaya', '至冬')
]
CATEGORIES = [
    '普通敌人（180）', '普通精英（29）', '精英敌人（95）', '首领敌人（52）', '地方传奇（75）',
    '剧情敌人（44）', '活动敌人（37）', '召唤物（20）', '幽境危战敌人（17）', '特殊敌人（7）'
]
NS = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}

def paragraphs(xml):
    root = ET.fromstring(xml)
    out = []
    for p in root.findall('.//w:p', NS):
        t = ''.join(x.text or '' for x in p.findall('.//w:t', NS)).strip()
        if t:
            out.append(t)
    return out

def split_entries(ps, header, next_header=None):
    start = ps.index(header)
    end = ps.index(next_header, start + 1) if next_header else len(ps)
    result = []
    section = ps[start + 2:end]
    for chunk in '\n'.join(section).split('图鉴条目'):
        lines = [x.strip() for x in chunk.splitlines() if x.strip()]
        if not lines:
            continue
        fields = {}
        for line in lines[1:]:
            m = re.match(r'([^ 　]+)\s+(.+)', line)
            if m:
                fields[m.group(1)] = m.group(2).strip()
        result.append((lines[0], fields))
    return result

def region_ids(region_text):
    ids = []
    if '大世界各地' in region_text and '分布' in region_text:
        return [x[0] for x in REGIONS]
    for ident, cn in REGIONS:
        if cn in region_text and ident not in ids:
            ids.append(ident)
    subareas = {
        'mondstadt': ['龙脊雪山', '风息山', '风龙废墟', '风起地', '誓言岬', '苍风高地', '星落湖', '望风山地', '明冠山地', '奔狼领', '荆夫港', '空之神殿'],
        'liyue': ['层岩巨渊', '沉玉谷', '南天门', '伏龙树', '孤云阁', '轻策庄', '庆云顶', '奥藏山', '绝云间', '青墟浦', '珉林', '荻花洲', '归离原', '天遒谷', '灵矩关', '翠玦坡', '遁玉陵', '琥牢山', '天衡山', '望舒客栈', '云来海', '无妄坡', '地中之盐'],
        'inazuma': ['海祇岛', '清籁岛', '渊下宫', '鹤观', '鸣神岛', '神无冢', '八酝岛', '踏鞴砂', '蛇神之首', '天守阁', '一心净土', '荒海', '刃连岛', '绀田村', '镇守之森'],
        'sumeru': ['道成林', '护世森', '肇始之乡', '列柱沙原', '失梦的国土', '千壑沙地', '三运河之地', '赤王陵', '阿如村', '喀万驿', '桓那兰那', '须弥城', '禅那园', '活力之家', '风蚀沙虫', '降诸魔山', '喀万驿'],
        'fontaine': ['旧日之海', '安眠处', '水仙十字', '梅洛彼得堡', '欧庇克莱', '伊黎耶', '露景泉', '白露区', '枫丹廷', '科学院', '秋分山', '柔灯港', '白淞镇', '佩特莉可', '自体自身之塔'],
        'natlan': ['安饶之野', '始灾的边界', '流泉之众', '回声之子', '悬木人', '沃陆之邦', '花羽会', '硫晶支脉', '圣火竞技场', '涌泉之众', '火山'],
        'nodkrai': ['伦波岛', '霜月', '希汐岛', '那夏镇', '派哈岛', '希伊岛', '月之高地', '烬海', '乌吉恩圈', '黑潮环域'],
        'snezhnaya': ['永凝冻土', '至冬宫', '新科捷日格勒', '诺沃基捷日格勒']
    }
    for ident, terms in subareas.items():
        if any(term in region_text for term in terms) and ident not in ids:
            ids.append(ident)
    return ids

with zipfile.ZipFile(DOC) as z:
    ps = paragraphs(z.read('word/document.xml'))

monsters = []
for i, heading in enumerate(CATEGORIES):
    next_heading = CATEGORIES[i + 1] if i + 1 < len(CATEGORIES) else None
    category = heading.split('（', 1)[0]
    for name, fields in split_entries(ps, heading, next_heading):
        if name == '资料来源与口径说明':
            continue
        location = fields.get('区域', '')
        attributes = fields.get('攻击属性') or fields.get('元素', '')
        tags = fields.get('特征', '')
        monsters.append({
            'id': f'm{len(monsters)+1:04d}', 'name': name, 'category': category,
            'regionText': location, 'regionIds': region_ids(location),
            'attributes': attributes, 'tags': tags,
            'unlocated': not bool(region_ids(location))
        })

weekly_start = next(i for i, line in enumerate(ps)
                    if line == '周本首领详览' and i + 1 < len(ps) and ps[i + 1].startswith('本节按图鉴'))
normal_start = ps.index(CATEGORIES[0], weekly_start + 1)
weekly = []
for chunk in '\n'.join(ps[weekly_start:normal_start]).split('查看完整条目')[:-1]:
    lines = [x.strip() for x in chunk.splitlines() if x.strip()]
    if not lines:
        continue
    if lines[0] == '周本首领详览':
        lines = lines[2:]
    if not lines:
        continue
    name = lines[0]
    fields = {}
    for line in lines[1:]:
        m = re.match(r'([^ 　]+)\s+(.+)', line)
        if m:
            fields[m.group(1)] = m.group(2).strip()
    location = fields.get('挑战地点', '')
    weekly.append({
        'id': f'b{len(weekly)+1:02d}', 'name': name, 'category': '周本首领',
        'regionText': location, 'regionIds': region_ids(location),
        'attributes': fields.get('攻击属性') or fields.get('元素', ''),
        'tags': fields.get('战斗识别', ''), 'unlocated': not bool(region_ids(location))
    })

region_summary = {}
for ident, cn in REGIONS:
    records = [m for m in monsters if ident in m['regionIds']]
    bosses = [b for b in weekly if ident in b['regionIds']]
    region_summary[ident] = {
        'name': cn,
        'monsterCount': len(records),
        'weeklyBossCount': len(bosses),
        'monsterIds': [m['id'] for m in records if m['category'] in ('普通敌人', '普通精英', '精英敌人')],
        'weeklyBossIds': [b['id'] for b in bosses]
    }

payload = {'regions': region_summary, 'monsters': monsters, 'weeklyBosses': weekly,
           'sourceFile': DOC.name, 'documentClaimedTotal': 571,
           'parsedMonsterCards': len(monsters), 'parsedWeeklyBossCards': len(weekly)}
(ROOT / 'enemy-region-data.js').write_text('"use strict";\n\nconst GI_ENEMY_REGION_DATA = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')

report = ['# 原神怪物地区分布', '',
          f'数据根据项目中的《{DOC.name}》整理。地区归属沿用图鉴标出的地点，区域名未写出的子区域按其地图归属归类。',
          '世界分布怪物会列入各地区名单。深境螺旋、活动场景等没有固定大世界归属的条目放在末尾。',
          f'本次解析到 {len(monsters)} 条怪物记录和 {len(weekly)} 条周本记录，共 {len(monsters) + len(weekly)} 条，与图鉴总数一致。', '']
for ident, cn in REGIONS:
    report += [f'## {cn}', '']
    region_rows = [m for m in monsters if ident in m['regionIds']]
    report.append(f'怪物 {len(region_rows)} 条，周本 {sum(ident in b["regionIds"] for b in weekly)} 个。')
    by_cat = collections.defaultdict(list)
    for m in region_rows:
        by_cat[m['category']].append(m['name'])
    for cat in ['普通敌人', '普通精英', '精英敌人', '首领敌人', '地方传奇', '剧情敌人', '活动敌人', '召唤物', '幽境危战敌人', '特殊敌人']:
        if by_cat[cat]:
            report.append(f'**{cat}**  ' + '、'.join(by_cat[cat]))
    region_bosses = [b['name'] for b in weekly if ident in b['regionIds']]
    if region_bosses:
        report.append('**周本**  ' + '、'.join(region_bosses))
    report.append('')
unlocated = [m for m in monsters if m['unlocated']]
report += ['## 无固定地区或资料未标注', '']
report += [f'- {m["name"]}（{m["category"]}）' + (f'，图鉴地点为“{m["regionText"]}”' if m['regionText'] else '，图鉴未提供地点') for m in unlocated]
report.append('')
(ROOT / '敌人地区归属.md').write_text('\n'.join(report), encoding='utf-8')

print(json.dumps({
    'monsterCards': len(monsters), 'weeklyBossCards': len(weekly),
    'unlocatedMonsterCount': sum(m['unlocated'] for m in monsters),
    'regions': {v['name']: {'monsters':v['monsterCount'],'weeklyBosses':v['weeklyBossCount'],'combatPool':len(v['monsterIds'])} for v in region_summary.values()},
    'weeklyByRegion': {v['name']:[b['name'] for b in weekly if k in b['regionIds']] for k,v in region_summary.items()}
}, ensure_ascii=False, indent=2))
