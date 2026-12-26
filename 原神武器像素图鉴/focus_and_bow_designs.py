"""Art direction for each catalyst and bow, in catalog order."""

CATALYSTS = """
尘光七谕          crown     honey     sun
学徒笔记          journal   leather   plain
苍纹角杯          horn      ocean     wave
千夜浮梦          ewer      jade      smoke
无垠蔚蓝之歌      folio     sky       wing
黑岩绯玉          comet     blood     fracture
乌髓孑灯          lantern   swamp     flame
金流监督          gyroscope brass     gear
群王局戏          board     violet    chess
鹤鸣余音          fan       jade      crane
霜辰              astrolabe frost     snow
嘟嘟可故事集      journal   candy     clover
寸心余响          locket    rose      heart
翡玉法球          pearl     jade      wave
天光的纺琴        lyre      dawn      wing
不灭月华          crescent  aqua      pearl
昭心              pearl     night     eye
西风秘典          codex     ivory     wing
纯水流华          flask     ocean     drop
忍冬之果          sprout    frost     fruit
盈满之实          sprout    swamp     seed
白辰之环          ring      sakura    blossom
漩流颂歌          lyre      ocean     wave
碧落之珑          tablet    jade      cloud
神乐之真意        chimes    sakura    blossom
四风原典          folio     plum      compass
魔导绪论          journal   night     spark
万国诸海图谱      scroll    ocean     compass
尘世之锁          reliquary amber     key
纺夜天镜          mirror    night     moon
帷间夜曲          lyre      violet    moon
证誓之明瞳        eye       honey     eye
异世界行记        journal   leather   compass
口袋魔导书        codex     plum      plain
试作金珀          censer    amber     flame
真语秘匣          reliquary violet    eye
木棉之环          ring      rose      blossom
宗室秘法录        codex     sky       crown
祭礼残章          scroll    plum      hourglass
遗祀玉珑          censer    jade      cloud
天空之卷          scroll    sky       wing
匣里日月          astrolabe dawn      eclipse
祭星者之望        astrolabe plum      spark
秘星典谕          folio     night     spark
寝正月初晴        fan       dawn      sun
冲浪时光          board     aqua      wave
流浪乐章          folio     night     music
讨龙英杰谭        journal   rose      dragon
万世流涌大典      folio     ocean     drop
图莱杜拉的回忆    chimes    brass     drop
甲级宝珏          rings     jade      compass
溢彩心念          comet     candy     heart
流浪的晚星        lantern   plum      spark
乘浪的回旋        boomerang aqua      wave
暗巷的酒与诗      horn      night     music
凝雪沉心          locket    frost     snow
"""

# Limb construction, material palette, tip or ornament, grip wrap and pose.
BOWS = """
暗巷猎手        hooked     night    thorn       tape     -12
阿莫斯之弓      tall       ivory    wing        silver    14
若水            flowing    aqua     drop        silver    20
星鹫赤羽        swept      dawn     feather     gold     -22
黑岩战弓        jagged     blood    fracture    tape     -10
柔风游弦        sinuous    jade     serpent     leather   17
碎链            compound   iron     chain       gold     -17
筑云            angular    amber    cloud       tape      14
钢轮弓          compound   steel    gear        leather   11
霜雪誓约        split      frost    snow        silver   -15
终末嗟叹之诗    lyrebow    sky      lyre        gold      16
竭泽            compact    river    fish        tape     -13
落霞            swept      rose     sun         gold      17
西风猎弓        tall       ivory    crown       leather   13
缀花之翎        sinuous    sakura   blossom     gold     -19
霜结的誓金枝    branch     frost    branch      gold      19
破魔之弓        long       plum     cord        tape      12
猎弓            plain      leather  plain       tape      14
猎人之径        branch     jade     leaf        gold     -19
鹮穿之喙        hooked     swamp    beak        leather  -15
悬黎千钧        split      violet   lantern     gold      18
王下近侍        jagged     amber    crown       leather  -14
信使            compact    leather  scroll      tape      10
幽夜华尔兹      split      violet   bat         silver   -18
曚云之月        flowing    sakura   moon        tape      19
冬极白星        hooked     frost    star        silver    14
掠食者          compound   night    claw        tape     -16
试作澹月        long       honey    moon        tape      13
虹蛇的雨弦      sinuous    aqua     serpent     gold     -22
测距规          compound   brass    caliper     tape      16
鸦羽弓          swept      plum     feather     leather  -18
反曲弓          hooked     leather  plain       tape      12
宗室长弓        tall       sky      crown       gold     -12
弓藏            angular    blood    bolt        leather  -14
祭礼弓          long       plum     hourglass   silver    15
烈阳之嗣        lyrebow    honey    sun         gold      21
历练的猎弓      plain      river    ironcap     leather  -11
冷寂迸音        jagged     frost    tuning      silver    17
神射手之誓      long       swamp    beak        tape      12
白雨心弦        flowing    sakura   heart       silver   -15
天空之翼        split      ivory    wing        gold      21
弹弓            fork       leather  slingshot   tape       0
罗网勾针        compound   jade     hook        silver    16
静谧之曲        lyrebow    ocean    wave        gold     -19
黎明破晓之史    angular    dawn     star        gold      15
最初的大魔术    split      blood    magic       gold     -25
绝弦            compact    brass    tuning      silver   -13
苍翠猎弓        branch     swamp    feather     tape      17
飞雷之弦振      jagged     violet   lightning   gold     -18
风花之颂        flowing    jade     blossom     silver    20
"""

PALETTES = {
    # shadow, body, light, decoration, decoration highlight
    "honey":   ("675038", "b68a4d", "edd494", "aa6035", "fff19d"),
    "leather": ("402b2b", "845235", "d79d5c", "b89465", "ffdea4"),
    "ocean":   ("213561", "376699", "66b8d9", "a79569", "bdf7ff"),
    "jade":    ("254c4a", "428f75", "78dcb0", "dbac5c", "e5ffbf"),
    "sky":     ("2b3868", "4976ab", "a0d0ee", "e6c283", "ecf8ff"),
    "blood":   ("432b40", "8d3a4c", "d26654", "ce974d", "ffcb8f"),
    "swamp":   ("273d36", "586c40", "9cab6a", "c5a762", "e2ef98"),
    "brass":   ("47352f", "a47142", "e0ad59", "9fafa4", "fff2ba"),
    "violet":  ("372453", "714993", "be79da", "e68cab", "fad4ff"),
    "frost":   ("293e68", "5684bc", "a2ddf2", "98b6d8", "f0ffff"),
    "candy":   ("602c47", "bd4c5c", "f5877f", "f3ba88", "fff0c3"),
    "rose":    ("57304c", "a55571", "eda0a2", "dbaf77", "ffc9cc"),
    "dawn":    ("784736", "cb7353", "f4a96c", "ffd573", "fff0b0"),
    "aqua":    ("244864", "378eaa", "79e4e2", "c3dfd7", "d4ffff"),
    "night":   ("252641", "4b496c", "8982ba", "bda472", "e4d9ff"),
    "ivory":   ("495269", "879bb1", "e5e4d1", "d2ab5d", "fff5cf"),
    "sakura":  ("633a6f", "a163a1", "e6aecb", "d0a5d9", "fff2df"),
    "plum":    ("442d60", "6b568b", "aa98cc", "d8b378", "f4e9ed"),
    "amber":   ("554238", "ab753e", "e4aa60", "ebcf89", "f9ebad"),
    "iron":    ("333440", "605e6c", "b0b7bb", "b29472", "edf3ed"),
    "steel":   ("333e55", "627891", "afcad4", "b28560", "e6f7fa"),
    "river":   ("344443", "607c66", "a0b693", "d5ad79", "e4eec1"),
}


def parse_designs(table):
    return {name: tuple(parts) for name, *parts in map(str.split, table.strip().splitlines())}
