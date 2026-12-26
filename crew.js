"use strict";

// Steps use an attack key with up to two geometry parameters. Each character
// has a hand-authored sequence rather than a shared attack with a color swap.
const CREW_GROUPS = {
  edge: {label: "近战", colors: ["#973e45", "#e78263", "#ffd49a"], hp: 121, armor: 31},
  spear: {label: "突进", colors: ["#965632", "#dfaa61", "#fff0ae"], hp: 115, armor: 27},
  marks: {label: "射击", colors: ["#347086", "#73c6cb", "#d3f4e9"], hp: 105, armor: 23},
  forge: {label: "机械", colors: ["#775784", "#cc92ca", "#ffe3df"], hp: 109, armor: 32},
  frost: {label: "控场", colors: ["#43639e", "#86bce7", "#ebfbff"], hp: 107, armor: 26},
  grove: {label: "持续输出", colors: ["#4a6941", "#a3c37a", "#f0eda8"], hp: 114, armor: 25}
};

// id, name, group, outfit, attack label, attack steps, skill label, skill effects, cooldown
const CREW_ROWS = [
  ["cinder", "炭火刃匠", "edge", "visor", "锻炉三斩", [["sweep",80,0.72],["sweep",96,1],["slam",110]], "炉门大开", [["ring",154],["surge"]], 12],
  ["vigil", "长夜巡守", "edge", "hood", "回身夜斩", [["sweep",104,0.88],["ring",67]], "黑灯封口", [["field",82,4],["guard"]], 12],
  ["glass", "琉璃刀客", "edge", "horns", "折光拔刀", [["dash",71],["fan",3,0.17]], "七棱裂光", [["fan",7,0.19],["surge"]], 11],
  ["hatch", "舱门破拆手", "edge", "mask", "破舱重击", [["slam",126],["sweep",90,1.25]], "钢板落闸", [["slam",156],["guard"]], 12],
  ["ember", "红烬拾荒者", "edge", "scarf", "焰镰折返", [["return",580],["sweep",87,1.42]], "双镰闹场", [["return",660],["return",585,0.62],["return",585,-0.62]], 10],
  ["roll", "滚雷拳师", "edge", "crest", "贴身连拳", [["jab",73],["jab",78],["ring",91]], "震台寸劲", [["dash",85],["ring",138]], 10],
  ["rivet", "铆甲斗士", "edge", "helm", "持盾反打", [["sweep",78,1.15],["jab",105]], "举盾冲阵", [["guard"],["dash",143]], 12],
  ["saffron", "藏红角斗士", "edge", "cap", "圆斩接掷", [["ring",80],["return",720,0.28]], "铁环风眼", [["ring",162],["field",64,3]], 12],
  ["piston", "活塞枪骑", "spear", "visor", "接力突刺", [["jab",126],["dash",68],["jab",151]], "满压冲锋", [["dash",156],["jab",194]], 10],
  ["dune", "沙丘引路人", "spear", "hood", "斜掠飞矛", [["fan",2,0.09],["needle",830]], "扬沙走廊", [["needle",950],["field",85,3]], 11],
  ["moth", "灯蛾信使", "spear", "horns", "跃进灯叉", [["dash",102],["sweep",86,0.76]], "掠灯闪步", [["dash",82],["fan",5,0.24],["refill"]], 11],
  ["quarry", "采石镇山手", "spear", "mask", "凿岩长锤", [["jab",156],["slam",84]], "裂缝接龙", [["slam",173],["ring",115]], 12],
  ["ridge", "断崖测绘员", "spear", "scarf", "回钩与追刺", [["return",635],["dash",84],["jab",124]], "悬索飞渡", [["dash",180],["return",790]], 10],
  ["bell", "铜铃戍卒", "spear", "crest", "铃枪节拍", [["jab",116],["ring",84],["jab",143]], "警钟三响", [["ring",160],["fan",3,0.4],["guard"]], 13],
  ["border", "界标看守", "spear", "helm", "牵线枪阵", [["chain",180],["jab",139]], "界标连弧", [["chain",305,6],["guard"]], 12],
  ["marlow", "风筝猎手", "marks", "cap", "张弦散矢", [["needle",820],["fan",3,0.15]], "满天引线", [["fan",9,0.16],["refill"]], 11],
  ["pace", "轨迹观测员", "marks", "visor", "双点狙击", [["needle",960],["needle",1040,0.07],["needle",1040,-0.07]], "越界连线", [["needle",1160],["needle",1050,0.24],["needle",1050,-0.24]], 10],
  ["gale", "侧风邮差", "marks", "hood", "交替斜射", [["fan",2,0.22],["fan",4,0.09]], "顺风补给", [["fan",7,0.26],["refill"],["surge"]], 12],
  ["loon", "芦湾哨猎", "marks", "horns", "诱饵回射", [["bolt",520,52],["return",670]], "芦荡埋伏", [["turret",3,390],["fan",3,0.2]], 12],
  ["pier", "水位标兵", "marks", "mask", "积水弹潮", [["bolt",580,33],["bolt",690,64],["fan",3,0.11]], "双汐回水", [["return",630,0.32],["return",630,-0.32],["field",75,3]], 11],
  ["sleet", "斜雨掠影", "marks", "scarf", "掠地射击", [["fan",3,0.3],["dash",43],["needle",885]], "骤雨压线", [["fan",7,0.11],["dash",53],["surge"]], 11],
  ["flare", "硝烟通讯员", "marks", "crest", "信号弹幕", [["bolt",425,75],["fan",4,0.21]], "列车信号", [["bolt",680,109],["field",78,3],["refill"]], 13],
  ["relay", "脉台接线工", "marks", "helm", "折线电矢", [["chain",190,3],["needle",770]], "线路回涌", [["chain",330,7],["fan",5,0.13]], 12],
  ["cog", "齿轮造物师", "forge", "cap", "飞齿回轮", [["return",620],["return",570,0.34],["return",570,-0.34]], "并联机巢", [["turret",4.5,440],["return",650]], 12],
  ["gyro", "陀螺校准员", "forge", "visor", "偏摆飞环", [["return",540,-0.28],["ring",71],["return",690,0.44]], "双向陀震", [["return",790,0.5],["return",790,-0.5],["guard"]], 11],
  ["coil", "线圈驯养员", "forge", "hood", "拐角跳电", [["chain",204,4],["fan",2,0.13]], "过载联锁", [["chain",280,8],["surge"]], 11],
  ["mill", "旧磨坊技师", "forge", "horns", "碎屑双发", [["bolt",640,28],["bolt",545,68]], "整流磨盘", [["field",107,4],["return",570]], 13],
  ["pin", "发条守门人", "forge", "mask", "落点部署", [["turret",1.3,280],["needle",698]], "岗哨交接", [["turret",5,450],["guard"]], 14],
  ["crank", "摇柄火花手", "forge", "scarf", "短喷接放电", [["fan",5,0.21],["chain",123,2]], "摇柄快启", [["turret",3.2,360],["surge"],["refill"]], 12],
  ["anvil", "铁砧调试员", "forge", "crest", "冲床点打", [["slam",95],["needle",785],["slam",117]], "车间隔离", [["field",113,4],["guard"]], 12],
  ["lathe", "飞刃车工", "forge", "helm", "车刀穿刺", [["jab",148],["return",695],["chain",165,2]], "车床反卷", [["return",870],["ring",153],["refill"]], 12],
  ["hush", "雾灯记录员", "frost", "cap", "雾纹压步", [["fan",3,0.19],["field",51,1.65]], "低温警报", [["field",115,4.4],["ring",128]], 13],
  ["rink", "结冰领滑员", "frost", "visor", "冰上回环", [["dash",94],["return",550],["ring",72]], "越轨滑行", [["dash",169],["field",85,3.4]], 11],
  ["white", "冻原号手", "frost", "hood", "敲冰回音", [["ring",92],["chain",170,3]], "冰室回声", [["chain",280,7],["ring",149]], 12],
  ["sieve", "碎晶筛选师", "frost", "horns", "晶雨碎弹", [["fan",5,0.13],["bolt",475,64]], "六棱冰阵", [["fan",6,0.21],["field",91,3]], 12],
  ["ink", "墨冻结界师", "frost", "mask", "冰印接针", [["needle",735],["field",62,2]], "锁站封条", [["field",122,4.8],["refill"]], 13],
  ["basalt", "冰窟打更人", "frost", "scarf", "重槌破冰", [["slam",120],["ring",83],["jab",109]], "洞壁共振", [["slam",173],["chain",245,5]], 12],
  ["still", "静雪摆渡者", "frost", "crest", "划桨寒流", [["sweep",114,1.16],["bolt",520,44]], "逆流水幕", [["field",108,4],["guard"],["refill"]], 14],
  ["fallow", "霜枝园丁", "grove", "helm", "萌芽与飞叶", [["field",58,1.8],["fan",3,0.26]], "种床漫生", [["field",115,5],["refill"]], 12],
  ["bramble", "棘篱修补师", "grove", "cap", "荆回缠绕", [["return",525],["field",68,1.55]], "倒卷刺墙", [["field",99,4],["return",730,0.4],["return",730,-0.4]], 12],
  ["lumen", "菌灯照看人", "grove", "visor", "孢光散播", [["bolt",400,65],["turret",1.35,240]], "孢子集群", [["turret",4.3,365],["field",91,3.8]], 13],
  ["meadow", "盐沼踏枝人", "grove", "hood", "枝刺与涌泉", [["jab",129],["field",55,1.8],["needle",660]], "盐雾回灌", [["field",100,4.6],["guard"]], 13],
  ["sorrel", "苔纹猎户", "grove", "horns", "叶针盘绕", [["needle",755],["chain",155,3],["fan",4,0.13]], "林隙飞刃", [["return",745],["fan",7,0.28]], 11],
  ["spore", "风廊采集员", "grove", "mask", "风旋催芽", [["ring",77],["turret",1.55,265],["fan",2,0.2]], "吹散孢云", [["field",119,4],["fan",6,0.2]], 12],
  ["root", "根桥巡护员", "grove", "scarf", "根须连击", [["chain",175,4],["sweep",94,1.15]], "苍根绕梁", [["chain",315,8],["field",93,3]], 12],
  ["pollen", "花粉投递手", "grove", "crest", "升风落粉", [["fan",4,0.27],["bolt",550,57],["dash",55]], "七站花信", [["fan",9,0.23],["turret",3.7,375],["surge"]], 13]
];

const CREW_MOVES = {
  sweep: {label: "弧斩", delay: 0.36, power: 51},
  slam: {label: "重砸", delay: 0.53, power: 71},
  ring: {label: "环形冲击", delay: 0.48, power: 51},
  jab: {label: "直线突刺", delay: 0.32, power: 62},
  dash: {label: "冲锋斩", delay: 0.45, power: 57},
  fan: {label: "扇形弹幕", delay: 0.39, power: 21},
  needle: {label: "穿透弹", delay: 0.38, power: 53},
  bolt: {label: "爆裂弹", delay: 0.42, power: 44},
  return: {label: "回旋刃", delay: 0.48, power: 43},
  chain: {label: "连锁电弧", delay: 0.47, power: 50},
  field: {label: "持续减速区域", delay: 0.60, power: 15},
  turret: {label: "自动哨塔", delay: 0.63, power: 13},
  guard: {label: "恢复护甲"},
  surge: {label: "强化普攻"},
  refill: {label: "回复能量"}
};

function describeMoves(steps, separator) {
  return steps.map(([type, n]) => type === "fan" ? n + " 发散射" : CREW_MOVES[type].label).join(separator);
}

const CREW = Object.fromEntries(CREW_ROWS.map((row, i) => {
  const [id, name, group, outfit, attackName, combo, skillName, skill, cooldown] = row;
  const spec = CREW_GROUPS[group];
  return [id, {
    ...spec, id, name, group, outfit, combo, skill, skillName, cooldown, attackName,
    colors: spec.colors, energy: 116, weapon: "crew-" + id, portrait: i,
    attackDetail: describeMoves(combo, " → "), skillDetail: describeMoves(skill, " ＋ ")
  }];
}));

const SPECIALISTS = [
  {
    id: "switchrail", name: "折轨游骑", group: "marks", outfit: "visor",
    colors: ["#454469", "#e49466", "#ffe1a1"], hp: 112, armor: 27, energy: 116,
    attackName: "轨刃武装", attackDetail: "远程：三发散射。近战：横斩接直刺。",
    combo: [["fan", 3, 0.16]], closeCombo: [["sweep", 92, 1.15], ["jab", 126]],
    skillName: "拨轨", skillDetail: "在远射与近战形态间切换。进入近战时向前斩击，切回远程时发射三枚散弹。", cooldown: 1.4,
    ultimateName: "交叉换轨", ultimateDetail: "向两侧射出交叉弹幕。8 秒内远射与近战普攻自动交替，并提高伤害。"
  },
  {
    id: "lens", name: "棱镜测绘员", group: "frost", outfit: "horns",
    colors: ["#373f73", "#82dbf0", "#f3ffef"], hp: 107, armor: 24, energy: 122,
    attackName: "聚光射击", attackDetail: "点按发出光弹；按住左键可移动蓄力，松开射出穿透光束。",
    skillName: "折光棱镜", skillDetail: "布置 6 秒棱镜。靠近时加快蓄力，满蓄力射击会由棱镜补射一次。", cooldown: 8,
    ultimateName: "长明扫描", ultimateDetail: "持续放出五道光束，释放过程中仍能移动并转向瞄准。"
  },
  {
    id: "dropforge", name: "重锚跃击手", group: "edge", outfit: "helm",
    colors: ["#8c4136", "#eea160", "#fff1ab"], hp: 125, armor: 33, energy: 110,
    attackName: "锚锤双击", attackDetail: "地面：横抡接重砸。空中：按左键瞄准下坠。",
    combo: [["sweep", 95, 0.86], ["slam", 110]],
    skillName: "弹射起跳", skillDetail: "跃起后可移动。朝落点按左键下坠，落地震伤附近敌人。", cooldown: 6.5,
    ultimateName: "落锚余震", ultimateDetail: "高高跃起后自动朝瞄准处重砸，落地后追加两圈余震。"
  }
];

for (const [i, spec] of SPECIALISTS.entries()) {
  CREW[spec.id] = {...spec, special: spec.id, portrait: 46 + i, weapon: "crew-" + spec.id};
}

function crewNativeWeapon(role) {
  return {
    name: role.attackName, description: role.attackDetail, mount: "普攻首次命中处释放招式",
    cost: 0, delay: 0.36, color: role.colors[1], native: role.id
  };
}
