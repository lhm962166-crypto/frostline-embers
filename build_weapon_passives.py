"""Translate supported refinement-one mechanics from the local catalog into game rules."""

import re


STATS = {
    "攻击力": "atk", "暴击率": "crit", "暴击伤害": "critDamage", "生命值上限": "hp",
    "生命值": "hp", "防御力": "armor", "护盾强效": "shield", "移动速度": "move",
    "普通攻击速度": "speed", "攻击速度": "speed", "元素充能效率": "recharge",
    "元素精通": "mastery", "治疗加成": "healing", "物理伤害加成": "physical",
    "元素伤害加成": "element", "所有元素伤害加成": "element", "全元素伤害": "element",
    "造成的伤害": "damage",
}
STAT_PATTERN = "|".join(sorted(STATS, key=len, reverse=True))
NUM = r"(\d+(?:\.\d+)?)"
GAIN = r"(?:提升|提高|增加)"


def rule(event, stat, value, duration=0, cooldown=0, **conditions):
    return dict(event=event, stat=stat, value=value, **({"duration": duration} if duration else {}),
                **({"cooldown": cooldown} if cooldown else {}), **conditions)


def hit(stat, value, duration=0, cooldown=0, **conditions):
    return rule("hit", stat, value, duration, cooldown, **conditions)


def static(stat, value, **conditions):
    return rule("always", stat, value, **conditions)


FAMILIES = {
    "顺风而行": [hit("energy", 6, cooldown=12, chance=0.6, crit=True)],
    "气定神闲": [hit("resetSkill", 1, cooldown=30, chance=0.4, attack="skill")],
    "乘胜追击": [rule("kill", "atk", 12, 30, stacks=3)],
    "专注": [hit("crit", 8, stacks=5, clearOnCrit=True)],
    "收割": [rule("kill", "healPct", 8)],
    "金璋皇极": [static("shield", 20), hit("atk", 4, 8, 0.3, stacks=5, shieldDouble=True)],
    "霜葬": [hit("iceSplash", 80, cooldown=10, chance=0.6, attack="basic", slowedValue=200)],
    "驭浪的海祇民": [static("burstEnergy", 0.12, limit=40)],
    "石匠号子": [
        rule("heal", "marks", 1, 30, stacks=3),
        rule("skillOrBurst", "markAtk", 3, 10, 15, extra=7)
    ],
    "船工号子": [
        rule("heal", "marks", 1, 30, stacks=3),
        rule("skillOrBurst", "markMastery", 40, 10, 15, extra=2)
    ],
    "名士振舞": [static("skill", 6), hit("energyCycle", 3, cooldown=10, attack="skill")],
}


# Dedicated rules keep the timings, stacks and conditions that simple text patterns cannot express.
OVERRIDES = {
    "天目影打刀": [rule("skill", "seeds", 1, 30, 5, stacks=3), rule("burst", "seedEnergy", 6)],
    "风鹰剑": [static("atk", 20), rule("hurt", "riposte", 200, cooldown=15, heal=100)],
    "天空之刃": [static("crit", 4), rule("burst", "move", 10, 12), rule("burst", "speed", 10, 12),
               rule("burst", "normal", 20, 12)],
    "黎明神剑": [static("crit", 14, hpAbove=90)],
    "黑剑": [static("basic", 20), hit("healAttack", 60, cooldown=5, attack="basic", crit=True)],
    "辰砂之纺锤": [hit("armorDamage", 40, cooldown=1.5, attack="skill")],
    "腐殖之剑": [static("skill", 16), static("skillCrit", 6)],
    "吃虎鱼刀": [hit("direct", 240, cooldown=15, chance=0.5)],
    "静水流涌之辉": [rule("life", "skill", 8, 6, 0.2, stacks=3)],
    "旅行剑": [rule("pickup", "healPct", 1)],
    "狼牙": [static("skill", 16), static("burst", 16), hit("skillCrit", 2, 10, 0.1, attack="skill", stacks=4),
           hit("burstCrit", 2, 10, 0.1, attack="burst", stacks=4)],
    "铁蜂刺": [hit("damage", 6, 6, 1, stacks=2, elemental=True)],
    "磐岩结绿": [static("hp", 20), static("hpAttack", 1.2)],
    "有乐御簾切": [static("normal", 16), static("skill", 24), static("armor", 20)],
    "西福斯的月光": [static("masteryRecharge", 0.036)],
    "笛剑": [hit("chord", 100, 30, 0.5, attack="basic", stacks=5)],
    "赦罪": [static("critDamage", 20)],
    "狼的末路": [static("atk", 20), hit("atk", 40, 12, 30, enemyBelow=30)],
    "护摩之杖": [static("hp", 20), static("hpAttack", 0.8), static("hpAttack", 1, hpBelow=50)],
    "若水": [static("hp", 16), static("damage", 20, near=True)],
    "天空之翼": [static("critDamage", 20), hit("splash", 125, cooldown=4, chance=0.6)],
    "以理服人": [rule("skill", "afterSkill", 1, 15), hit("splash", 60, cooldown=3, attack="basic", buff="afterSkill")],
    "试作古华": [hit("splash", 240, cooldown=15, chance=0.5, attack="basic")],
    "白影剑": [hit("atk", 6, 6, 0.5, attack="basic", stacks=4), hit("armor", 6, 6, 0.5, attack="basic", stacks=4)],
    "螭骨剑": [static("spine", 6, stacks=5, interval=4, extra=3)],
    "钟剑": [rule("hurt", "temporaryShield", 20, 10, 45), static("damage", 12, shield=True)],
    "流月针": [rule("pickup", "basicAttack", 20, 5)],
    "钺矛": [hit("direct", 160, cooldown=10, attack="normal")],
    "硕果钩": [static("plungeCrit", 16), hit("basic", 16, 10, attack="plunge"), hit("plunge", 16, 10, attack="plunge")],
    "息灾": [static("element", 12), rule("skill", "quellerClock", 1, 20), static("queller", 3.2, stacks=6)],
    "和璞鸢": [hit("atk", 3.2, 6, 0.3, stacks=7), static("jadeSpear", 12)],
    "试作星镰": [rule("skill", "basic", 8, 12, stacks=2)],
    "天空之脊": [static("crit", 8), static("speed", 12), hit("splash", 40, cooldown=2, chance=0.5, attack="basic")],
    "无垠蔚蓝之歌": [hit("normal", 8, 6, 0.3, attack="basic", stacks=3), hit("charged", 6, 6, 0.3, attack="basic", stacks=3)],
    "昭心": [hit("bounce", 240, cooldown=12, chance=0.5, attack="basic", stacks=4)],
    "纯水流华": [rule("skill", "element", 8, 15, 10)],
    "暗巷的酒与诗": [rule("dash", "atk", 20, 5)],
    "霜雪誓约": [rule("skill", "mastery", 120, 12)],
    "竭泽": [rule("skill", "currentShots", 3, 15, 12), hit("currentSplash", 80, cooldown=2, buff="currentShots")],
    "王下近侍": [rule("skillOrBurst", "forestLesson", 60, 12, 20)],
    "烈阳之嗣": [hit("sunMark", 60, 10, 10, attack="charged"), static("sunDamage", 28)],
    "白雨心弦": [rule("skill", "guardMark", 1, 25, stacks=1), rule("heal", "guardMark", 1, 20, stacks=1),
               static("guardHealth", 1)],
    "试作金珀": [rule("burst", "amber", 4, ticks=3, interval=2, heal=4)],
    "讨龙英杰谭": [rule("enter", "atk", 24, 10, 20)],
    "流浪乐章": [rule("enter", "music", 1, 10, 30)],
    "四风原典": [static("move", 10), static("fieldElement", 8, stacks=4, interval=4)],
    "飞雷之弦振": [static("atk", 20), hit("thunderNormal", 1, 5, attack="normal"),
                rule("skill", "thunderSkill", 1, 10), static("thunder", 1)],
    "苍翠猎弓": [hit("vortex", 40, 4, 14, attack="basic", chance=0.5)],
    "绝弦": [static("skill", 24), static("burst", 24)],
    "「渔获」": [static("burst", 16), static("burstCrit", 6)],
    "阿莫斯之弓": [static("basic", 12), static("flight", 8, interval=0.1, stacks=5)],
    "弹弓": [static("shortFlight", 36, interval=0.3, extra=-10)],
    "破魔之弓": [static("normal", 16), static("charged", 12), static("normal", 16, fullEnergy=True),
              static("charged", 12, fullEnergy=True)],
    "弓藏": [static("normal", 40), static("charged", -10)],
    "决斗之枪": [static("atk", 16, nearbyCount=2), static("armor", 16, nearbyCount=2),
              static("atk", 24, fewerThan=2)],
    "冷寂迸音": [hit("hpSplash", 40, cooldown=15)],
    "千岩古剑": [],
    "神乐之真意": [rule("skill", "skill", 12, 24, stacks=3), static("kagura", 12)],
    "匣里日月": [hit("skill", 20, 6, attack="normal"), hit("burst", 20, 6, attack="normal"),
              hit("normal", 20, 6, attack="skillOrBurst")],
    "幽夜华尔兹": [hit("skill", 20, 5, attack="normal"), hit("normal", 20, 5, attack="skill")],
    "万世流涌大典": [static("hp", 16), rule("life", "charged", 14, 4, 0.3, stacks=3)],
    "溢彩心念": [static("atk", 28), static("plungeCritDamage", 28),
              rule("skillOrBurst", "plungeCritDamage", 40, 15)],
    "钢轮弓": [hit("atk", 4, 6, 0.3, attack="basic", stacks=4), hit("speed", 1.2, 6, 0.3, attack="basic", stacks=4)],
    "风花之颂": [rule("skill", "atk", 16, 6)],
    "异世界行记": [rule("pickup", "healPct", 1)],
    "不灭月华": [static("healing", 10), static("normalHpAttack", 1),
              rule("burst", "moonActive", 1, 12), hit("moonEnergy", 0.6, cooldown=0.1, attack="normal")],
    "落霞": [static("cycle", 1), hit("cycleStep", 1, cooldown=7)],
    "冬极白星": [static("skill", 12), static("burst", 12), hit("polarTag", 1, 12),
               static("polar", 1)],
    "掠食者": [],
}


TRIGGERS = [
    (r"(?:击败|打倒)敌人(?:时|后)", "kill", None),
    (r"受到治疗(?:时|后)", "heal", None),
    (r"进行治疗(?:时|后)", "heal", None),
    (r"受到伤害(?:时|后)", "hurt", None),
    (r"(?:使用冲刺|冲刺)(?:能力)?(?:时|后)", "dash", None),
    (r"重击命中(?:敌人)?(?:时|后)", "hit", "charged"),
    (r"普通攻击与重击命中(?:敌人)?(?:时|后)", "hit", "basic"),
    (r"普通攻击命中(?:敌人)?(?:时|后)", "hit", "normal"),
    (r"元素战技(?:命中(?:敌人)?|造成伤害)(?:时|后)", "hit", "skill"),
    (r"攻击(?:命中(?:敌人)?|造成伤害)(?:时|后)", "hit", None),
    (r"施放元素战技或元素爆发(?:时|后)", "skillOrBurst", None),
    (r"施放元素战技(?:时|后)", "skill", None),
    (r"施放元素爆发(?:时|后)", "burst", None),
]
CHANNELS = [
    ("普通攻击与重击", "basic"), ("元素战技与元素爆发", "skillOrBurst"),
    ("元素战技或元素爆发", "skillOrBurst"), ("元素战技和元素爆发", "skillOrBurst"),
    ("元素战技", "skill"), ("元素爆发", "burst"),
    ("普通攻击", "normal"), ("重击", "charged"), ("下落攻击", "plunge"),
]


def number(value):
    quantity = float(value)
    return int(quantity) if quantity.is_integer() else quantity


def effect_stats(text):
    found = []
    for phrase, channel in CHANNELS:
        text = re.sub(rf"{phrase}(?:所)?造成的伤害{GAIN}{NUM}%", lambda m: append_stat(found, channel, m), text)
    patterns = [
        (rf"({STAT_PATTERN}){GAIN}{NUM}(?:%|点)", False),
        (rf"{GAIN}{NUM}%(?:的)?({STAT_PATTERN})", True),
    ]
    for pattern, reverse in patterns:
        for match in re.finditer(pattern, text):
            key, value = match.groups()[::-1] if reverse else match.groups()
            found.append((STATS[key], number(value)))
    return list(dict.fromkeys(found))


def append_stat(found, key, match):
    found.append((key, number(match[1])))
    return ""


def compiled_passives(entry):
    name, effect_name, effect = entry["name"], entry["effectName"], entry["effect"]
    if not effect_name:
        return []
    if name in OVERRIDES:
        return OVERRIDES[name]
    if effect_name in FAMILIES:
        return FAMILIES[effect_name]
    result = []
    clauses = re.split(r"[。；;\n]", effect)
    for index, part in enumerate(clauses):
        part = part.strip()
        if not part:
            continue
        # Restrict simple static clauses to complete standalone sentences.
        clean = re.sub(r"^(?:此外，|装备者的|角色的)", "", part)
        static_match = (
            re.fullmatch(rf"(?:获得)?(?:{STAT_PATTERN})(?:{GAIN}){NUM}(?:%|点)", clean)
            or re.fullmatch(rf"(?:获得|{GAIN}){NUM}%?(?:的)?(?:{STAT_PATTERN})(?:加成)?", clean)
            or any(re.fullmatch(rf"{label}(?:所)?造成的伤害{GAIN}{NUM}%", clean) for label, _ in CHANNELS)
        )
        if static_match:
            for stat, value in effect_stats(clean.replace("获得", "提高", 1)):
                result.append(static(stat, value))
            continue
        for pattern, event, channel in TRIGGERS:
            trigger = re.match(pattern, clean)
            if not trigger:
                continue
            body = clean[trigger.end():].lstrip("，, ")
            if re.search(r"(?:队伍中|后台|其他角色|每一位|生命之契|反应|月兆|星烁|元素类型|基础攻击力)", body):
                break
            damage_duration = re.search(rf"(?:持续|后的|接下来的|^的?){NUM}秒", body)
            if not damage_duration:
                break
            duration = number(damage_duration[1])
            follow = part + "。" + "。".join(clauses[index + 1:index + 3])
            cd = re.search(rf"每{NUM}秒(?:至多|只能|最多)", follow)
            cap = re.search(r"(?:叠加|堆叠)(\d+)层", follow)
            options = {"attack": channel} if channel else {}
            if cap:
                options["stacks"] = int(cap[1])
            for stat, value in effect_stats(body):
                result.append(rule(event, stat, value, duration, number(cd[1]) if cd else 0, **options))
            break
    return result
