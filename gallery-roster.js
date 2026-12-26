"use strict";

// Original move sets for this arena. Angles are in radians and durations are in seconds.
const ROSTER_KITS = (() => {
  const cut = (range, sweep, power, options) => ({kind: "cut", range, sweep, power, ...options});
  const bolt = (speed, power, options) => ({kind: "bolt", speed, power, ...options});
  const arrow = (power, options) => bolt(790, power, {visual: "bow", radius: 4, ...options});
  const orb = (power, options) => bolt(485, power, {visual: "roster-orb", ...options});
  const area = (radius, power, options) => ({kind: "area", radius, power, ...options});
  const beam = (range, width, power, options) => ({kind: "beam", range, width, power, ...options});
  const field = (radius, power, duration, interval, options) =>
    ({kind: "field", radius, power, duration, interval, ...options});
  const dash = (distance, duration, power = 0, options) =>
    ({kind: "dash", distance, duration, power, radius: 25, ...options});
  const stance = (label, duration, options) => ({kind: "stance", label, duration,
    sprite: STANCE_SPRITES[label] ? label : undefined, ...options});
  const guard = (amount, duration) => ({kind: "guard", amount, duration});
  const stock = amount => ({kind: "stock", amount});
  const extend = duration => ({kind: "extend", duration});
  const at = (time, move) => ({...move, at: time});
  const repeat = (count, interval, move, start = 0) =>
    Array.from({length: count}, (_, i) => at(start + i * interval, move));
  const normal = (delay, motion, ...moves) => ({delay, motion, moves, windup: motion === "rosterHeavy" ? 0.13 : 0.07});
  const special = (name, detail, windup, motion, ...moves) => ({name, detail, windup, motion, moves});
  const kit = (element, cooldown, normalDetail, normals, ability, burst, extras) =>
    ({element, cooldown, normalDetail, normals, ability, burst, skillName: ability.name, skillDetail: ability.detail,
      ultimateName: burst.name, ultimateDetail: burst.detail, ...extras});
  const slash = (delay, range, sweep, power, options) =>
    normal(delay, options?.turn < 0 ? "rosterReverse" : "swing", cut(range, sweep, power, options));
  const thrust = (delay, range, power, options) =>
    normal(delay, "rosterThrust", cut(range, 0.32, power, {visual: "roster-jab", ...options}));
  const draw = (delay, power, options) => normal(delay, "shot", arrow(power, options));
  const toss = (delay, power, options) => normal(delay, "rosterThrow", orb(power, options));
  const brawl = (delay, range, power, options) =>
    normal(delay, "rosterJab", cut(range, 0.66, power, {visual: "roster-jab", ...options}));
  const heavy = (moves, options) => ({motion: "rosterHeavy", windup: 0.14, moves, ...options});
  const spark = {visual: "roster-spark"};
  const shard = {visual: "roster-shard"};
  const petals = {visual: "roster-petals"};
  const splash = {visual: "roster-splash"};
  const impact = {visual: "roster-impact"};

  return {
    "可莉": kit("fire", 6.8, "连续投三颗炸弹。最后一颗飞得慢，爆炸范围更大。",
      [toss(0.37, 0.73, {blast: 36, speed: 385, life: 0.55}), toss(0.33, 0.66, {blast: 34, speed: 435, life: 0.48}),
        toss(0.49, 0.95, {blast: 58, speed: 330, life: 0.60})],
      special("跳跳火雷", "炸弹朝瞄准方向连跳三次，最后散出一片定时火雷。", 0.13, "rosterThrow",
        ...[90, 175, 260].map((range, i) => at(i * 0.22, area(39 + i * 5, 30 + i * 5, {target: range, ...impact}))),
        at(0.64, field(63, 21, 1.8, 0.43, {target: 260, ...spark}))),
      special("追身礼花", "礼花围着你转，自动轰击附近敌人。", 0.27, "rosterRaise",
        field(41, 26, 4.7, 0.55, {seek: 245, follow: true, unique: "sparks", ...spark})),
      {charged: heavy([area(68, 1.72, {target: 211, ...impact})])}),

    "胡桃": kit("fire", 8.5, "近身快枪接长刺。C 向前穿刺，点火时会留下灼烧。",
      [thrust(0.25, 112, 0.51), thrust(0.26, 126, 0.56), slash(0.37, 100, 1.24, 0.76, {turn: -1})],
      special("引蝶上火", "消耗一小截生命，获得六秒火枪。用穿刺点燃排成一列的敌人。", 0.12, "rosterRaise",
        area(72, 38, petals), stance("引蝶火枪", 6, {lifeCost: 0.07, boost: 1.17, speed: 0.83,
          charged: heavy([dash(133, 0.20, 1.14, {burn: 8, radius: 35})])})),
      special("回魂扫灯", "横扫身边敌人，命中后回复生命。", 0.30, "rosterHeavy",
        area(135, 118, {heal: 0.08, ...petals})),
      {charged: heavy([dash(104, 0.18, 0.95)], {delay: 0.55})}),

    "烟绯": kit("fire", 6.0, "火弹命中攒印，最多三枚。C 花掉印记，在准星处落下火印。",
      [toss(0.29, 0.76, {gain: 1}), toss(0.27, 0.70, {gain: 1, speed: 540}),
        toss(0.40, 1.02, {gain: 1, blast: 24})],
      special("落契燃印", "在瞄准处盖下火印并补满印记。", 0.17, "rosterRaise",
        area(75, 66, {target: 265, ...impact}), stock(3)),
      special("群契燎卷", "近身爆炎，之后持续补印。可以连按 C 引爆。", 0.29, "rosterRaise",
        area(154, 105, impact), stock(3), field(23, 0, 5.3, 0.84, {gain: 1, follow: true, ...spark})),
      {cap: 3, stockLabel: "火印", charged: heavy([area(60, 1.10, {target: 270, stockScale: 0.38, spend: true, ...impact})])}),

    "宵宫": kit("fire", 7.6, "快射交替单箭和双箭。战技期间连射的箭会点火。",
      [draw(0.24, 0.41, {spread: [-0.045, 0.045]}), draw(0.25, 0.86), draw(0.28, 0.47, {spread: [-0.06, 0.06]}), draw(0.36, 1.12)],
      special("燃芯连矢", "点燃弓弦，六秒内加快连射并让箭矢灼烧。", 0.13, "rosterRaise",
        stance("燃芯连射", 6, {speed: 0.70, boost: 1.13, normals: [draw(0.24, 0.47, {spread: [-0.05, 0.05], burn: 3}),
          draw(0.25, 0.95, {burn: 4}), draw(0.30, 1.08, {burn: 4})]})),
      special("升空焰签", "跃起射出焰火箭，在落点留下连续炸开的烟花。", 0.32, "rosterLeap",
        arrow(82, {radius: 12, speed: 810, blast: 58, mark: true, life: 0.43}),
        at(0.35, field(56, 33, 2.65, 0.54, {target: 280, ...spark})))),

    "林尼": kit("fire", 6.6, "普通箭是单、双、重箭。长按 C 射出带礼帽的重箭并攒道具。",
      [draw(0.32, 0.90), draw(0.34, 0.49, {spread: [-0.08, 0.08]}), draw(0.43, 1.19)],
      special("揭帽谢幕", "引爆瞄准处的礼花，消耗道具增伤。命中时回复生命。", 0.19, "rosterThrow",
        area(83, 58, {target: 235, stockScale: 0.24, spend: true, heal: 0.075, ...spark})),
      special("巡场幻帽", "化作走位更快的魔术师，经过敌人时落下焰火，最后留下一团礼花。", 0.26, "rosterLeap",
        stance("幻帽巡场", 3.25, {moveRate: 1.35, lift: 12, contact: 33, allowAttacks: false}),
        at(3, area(120, 95, spark)), at(3, stock(2))),
      {cap: 3, stockLabel: "道具", charged: heavy([arrow(1.83, {radius: 10, blast: 46}), stock(1),
        field(42, 13, 2.5, 0.96, {target: 235, unique: "hat", ...spark})], {hold: 0.72, lifeCost: 0.035})}),

    "嘉明": kit("fire", 5.6, "大剑先撩后横扫。F 扑起后，下一次左键会改为下坠。",
      [slash(0.39, 91, 0.83, 0.76), slash(0.45, 106, 1.26, 0.93, {turn: -1}),
        normal(0.56, "rosterHeavy", cut(115, 0.61, 1.19))],
      special("踏台飞狮", "向前扑击并短暂腾空。接左键砸落，可命中落点周围的敌人。", 0.09, "rosterLeap",
        dash(125, 0.24, 32, {air: true}), stance("空中 · 左键砸落", 2.3, {lift: 27, normals: [
          normal(0.48, "rosterDrop", area(102, 1.26, impact), {kind: "endForm"})]})),
      special("归狮巡火", "召来火狮砸向敌群。每次回扑都会再落下一记火焰冲击。", 0.30, "rosterLeap",
        area(98, 76, {target: 230, heal: 0.06, ...impact}),
        field(70, 43, 4.3, 1.17, {seek: 275, follow: true, ...impact}))),

    "阿蕾奇诺": kit("fire", 7.5, "枪扫接镰斩。C 突斩带印的敌人，命中后取得血焰。",
      [thrust(0.26, 120, 0.66), slash(0.33, 107, 1.20, 0.74, {turn: -1}),
        slash(0.49, 126, 1.43, 1.03, {stockScale: 0.12})],
      special("巡痕收令", "突向前方并给附近敌人加印，接 C 收印。", 0.13, "rosterThrust",
        dash(108, 0.17, 44, {mark: true}), at(0.18, area(111, 48, {mark: true, burn: 4, ...petals}))),
      special("赤翼归契", "收取周围印记，展开赤翼造成伤害。命中回复生命，再开一轮战技。", 0.31, "rosterRaise",
        area(148, 118, {consumeMark: true, heal: 0.09, ...petals}),
        stance("赤翼收割", 4.1, {boost: 1.12, refillSkill: true})),
      {cap: 3, stockLabel: "血焰", charged: heavy([dash(112, 0.16, 0.95, {consumeMark: true, gain: 1, burn: 5})])}),

    "玛薇卡": kit("fire", 8.4, "步战用大剑拖斩。骑行后，左键会向前甩出弧形火刃。",
      [slash(0.42, 103, 1.0, 0.88), slash(0.40, 111, 1.18, 0.82, {turn: -1}),
        normal(0.60, "rosterHeavy", cut(127, 0.93, 1.24, {burn: 3}))],
      special("烈轮行军", "展开火轮进入骑行，提速并以弧形火刃替换大剑挥砍。", 0.16, "rosterLeap",
        area(71, 52, impact), stance("火轮骑行", 6.1, {moveRate: 1.38, weaponStyle: "wheel", sprite: "motorcycle", normals: [
          normal(0.36, "rosterReverse", cut(132, 1.50, 0.91, {burn: 5, turn: -1, visual: "form-fire-arc"})),
          normal(0.45, "rosterHeavy", area(85, 0.85, {burn: 6, visual: "form-wheel-landing"}))]})),
      special("日轮坠击", "跃向瞄准点，以坠击和沿地扩散的火浪砸开敌群。", 0.34, "rosterLeap",
        dash(140, 0.23, 0, {air: true}), at(0.24, area(142, 129, {burn: 7, ...impact})),
        at(0.43, beam(205, 26, 43, {burn: 4})))),

    "达达利亚": kit("water", 7.7, "弓箭先快后重。双刃形态会近战连斩，打中水印会追加伤害。",
      [draw(0.26, 0.65, {mark: true}), draw(0.28, 0.83), draw(0.42, 1.10, {consumeMark: true})],
      special("开刃入潮", "由弓换成水刃。武器栏仍为弓，左键改为近战，G 也会变化。", 0.13, "rosterThrust",
        area(81, 55, {mark: true, ...splash}), stance("双水刃", 7, {weaponStyle: "twin", normals: [
          slash(0.24, 88, 1.00, 0.66, {mark: true}), slash(0.25, 96, 1.28, 0.70, {turn: -1, consumeMark: true}),
          normal(0.39, "rosterThrust", cut(110, 0.60, 0.62), at(0.11, cut(94, 1.04, 0.48, {consumeMark: true})))]})),
      special("贯潮水箭", "弓形态向前射出穿透水箭，给沿线敌人挂水印。", 0.27, "rosterRaise",
        arrow(124, {pierce: true, radius: 24, mark: true, ...splash})),
      {formBurst: special("回潮断斩", "双刃形态转身横扫并引爆水印。", 0.27, "rosterReverse",
        area(146, 138, {consumeMark: true, ...splash}))}),

    "神里绫人": kit("water", 7.4, "普通是斜斩接居合。水影步后改成一串连续的长剑光。",
      [slash(0.32, 92, 0.92, 0.85), slash(0.30, 89, 0.85, 0.77, {turn: -1}), thrust(0.39, 120, 1.13)],
      special("水影换步", "向前垫步，原位水影延迟炸开。之后可连续挥出远一些的水刃。", 0.11, "rosterReverse",
        dash(66, 0.15), at(0.37, area(81, 57, {origin: true, ...splash})), stance("连续水刃", 5.7, {weaponStyle: "waterEdge", normals: [
          normal(0.24, "swing", beam(156, 24, 0.70)), normal(0.25, "rosterReverse", beam(165, 30, 0.75))]})),
      special("落花水庭", "展开庭院，水刃轮流降到范围内的敌人脚下。", 0.30, "rosterRaise",
        field(52, 31, 5.8, 0.52, {target: 260, seek: 159, ...splash}))),

    "那维莱特": kit("water", 6.4, "普攻挥出三段水浪与水柱。战技生成3枚、大招生成6枚「源水之滴」，按 C 重击自动吸收附近最多3枚源水之滴回血并瞬间蓄满，持续喷射约2.6秒可转向高压水柱。",
      [normal(0.36, "swing", cut(156, 1.02, 0.88, splash)),
        normal(0.40, "rosterReverse", cut(168, 1.12, 0.96, {turn: -1, ...splash})),
        normal(0.50, "rosterRaise", area(56, 1.24, {target: 230, ...splash}))],
      special("泪水啊，我必偿还", "在准星处降下奔涌水瀑，并在场上凝结 3 枚「源水之滴」。重击可吸收水滴瞬间蓄力并回血。", 0.20, "rosterRaise",
        area(88, 76, {target: 280, ...splash})),
      special("潮水啊，我已归来", "向前席卷汹涌怒涛并降下双道水瀑，在场上凝结 6 枚「源水之滴」。", 0.33, "rosterRaise",
        beam(340, 56, 102), at(0.22, area(102, 66, {target: 255, ...splash})),
        at(0.42, area(92, 54, {target: 185, ...splash}))),
      {cap: 6, stockLabel: "源水之滴", charged: heavy([
        {kind: "hydroBeam", duration: 2.65, range: 480, width: 32, power: 0.46, interval: 0.14}],
        {hold: 1.15, quick: true, delay: 2.70, motion: "rosterBeam"})}),

    "玛拉妮": kit("water", 7.8, "抛水球三连。冲浪时靠近敌人叠浪层，下一口鲨咬会消耗浪层。",
      [toss(0.32, 0.76, splash), toss(0.34, 0.83, {speed: 555, ...splash}),
        toss(0.48, 0.98, {speed: 405, blast: 44, ...splash})],
      special("踏浪伏击", "上板加速。贴近敌人攒浪层，左键改成短距离鲨咬。", 0.12, "rosterLeap",
        stance("鲨板冲浪", 6.8, {moveRate: 1.43, lift: 9, contact: 0, contactStock: 1, weaponStyle: "board", normals: [
          normal(0.71, "rosterThrust", cut(115, 0.92, 1.42, {stockScale: 0.32, spend: true, ...splash}))]})),
      special("追浪鲨弹", "放出会拐弯的鲨弹，撞上敌人后溅开。", 0.26, "rosterThrow",
        bolt(560, 118, {radius: 17, home: 310, blast: 85, life: 1.25, visual: "roster-wave"})),
      {cap: 3, stockLabel: "浪层"}),

    "提纳里": kit("grass", 6.8, "弓箭连射较灵活。长按 C 的花箭命中后会分出追踪小箭。",
      [draw(0.32, 0.83), draw(0.29, 0.80), draw(0.39, 1.08, {pierce: true})],
      special("种壳迷场", "抛出种雷，引走附近敌人的注意。场地持续期间蓄箭更快。", 0.15, "rosterThrow",
        area(74, 53, {target: 249, ...petals}),
        field(87, 0, 4.6, 0.5, {target: 249, lure: true}), stance("短蓄花箭", 5.3, {chargeRate: 0.46})),
      special("回藤箭群", "分两批放出追踪箭，箭命中后再分枝寻找目标。", 0.26, "rosterRaise",
        arrow(32, {spread: [-0.22, 0, 0.22], home: 250, split: "roster-petals"}),
        at(0.24, arrow(31, {spread: [-0.33, 0.04, 0.30], home: 250, split: "roster-petals"}))),
      {charged: heavy([arrow(1.24, {home: 140, radius: 7, split: "roster-petals"})], {hold: 0.72})}),

    "艾尔海森": kit("grass", 7.2, "轻剑连星两斩，末段接镜面投影。战技后前两段也会带投影。",
      [slash(0.29, 90, 0.85, 0.83), slash(0.30, 92, 1.14, 0.80, {turn: -1}),
        normal(0.41, "rosterReverse", cut(96, 1.0, 0.68), at(0.14, beam(145, 19, 0.46)))],
      special("折光步", "斜身突进，凝出随身镜光。短时间内普攻会跟出远端投影。", 0.10, "rosterThrust",
        dash(135, 0.20, 37), at(0.21, area(74, 52, petals)),
        stance("镜光协击", 6.0, {normals: [
          normal(0.33, "swing", cut(101, 1.02, 0.83), at(0.12, beam(206, 21, 0.57))),
          normal(0.40, "rosterReverse", cut(102, 1.15, 0.89, {turn: -1}), at(0.16, area(43, 0.59, {target: 194, ...petals})))]})),
      special("棱镜回廊", "在远处打开几何场，数次折光切过其中的敌人。", 0.30, "rosterRaise",
        field(109, 40, 2.3, 0.31, {target: 239, visual: "roster-grid"}))),

    "卡维": kit("grass", 6.4, "让大剑远端扫击，收尾更宽。命中积几何标记，交给战技引爆。",
      [slash(0.43, 133, 0.73, 0.75, {mark: true}), slash(0.44, 136, 1.00, 0.80, {turn: -1, mark: true}),
        normal(0.58, "rosterRaise", cut(151, 1.45, 1.10, {mark: true}))],
      special("测绘一周", "原地画出扫描圆，击中并消耗敌人身上的几何标记。", 0.19, "rosterRaise",
        area(138, 79, {consumeMark: true, visual: "roster-grid"})),
      special("立方工坊", "架起测绘空间，引爆标记并暂时拉长大剑攻击距离。", 0.32, "rosterRaise",
        area(172, 110, {consumeMark: true, visual: "roster-grid"}), stance("测绘空间", 7.4, {normals: [
          slash(0.39, 177, 1.31, 0.97, {mark: true}), slash(0.51, 187, 1.58, 1.19, {consumeMark: true, turn: -1})]}))),

    "基尼奇": kit("grass", 7.8, "大剑短斩后抛出回旋刃。勾索状态普攻改为环射，还能攒炮。",
      [slash(0.32, 104, 1.0, 0.76), slash(0.34, 107, 1.12, 0.78, {turn: -1}),
        normal(0.50, "rosterThrow", bolt(610, 1.12, {pierce: true, radius: 11, visual: "roster-shard"}))],
      special("钩索回旋", "先勾向瞄准方向，再以轻弹蓄炮。满三格再按 F 可发射直线重炮。", 0.10, "rosterThrust",
        dash(145, 0.24, 28, {air: true}), stance("钩索环射", 7, {lift: 12, moveRate: 1.18, stock: 0, normals: [
          toss(0.24, 0.51, {home: 220, gain: 1, ...shard}), toss(0.28, 0.60, {home: 220, gain: 1, ...shard})]})),
      special("空盘龙息", "龙影悬在瞄准处，持续扫过附近敌人。", 0.31, "rosterRaise",
        field(70, 48, 5.6, 0.72, {target: 210, seek: 175, ...impact})),
      {cap: 3, stockLabel: "炮槽", follow: {...special("钩索重炮", "", 0.18, "rosterBeam", beam(415, 34, 116)), cost: 3}}),

    "奈芙尔": kit("grass", 6.0, "近身转踢，末段更远。影步后按 C 会沿来路追加两道幻踢。",
      [brawl(0.26, 58, 0.75), brawl(0.28, 66, 0.77), slash(0.41, 91, 1.22, 1.12, {turn: -1})],
      special("沙席影步", "短距离滑步入场，接 C 打出三段幻踢，叠满三次会强化 G。", 0.10, "rosterLeap",
        dash(96, 0.17, 37), stance("影舞", 6.4, {moveRate: 1.21, charged:
          heavy([dash(93, 0.18, 0.71), at(0.19, area(73, 0.92, petals)), at(0.28, area(54, 0.68, {origin: true, ...petals})),
            at(0.29, stock(1))], {delay: 0.54})})),
      special("幻幕解印", "在前方连续打开三重幻幕，用此前攒下的幻影强化最后一下。", 0.30, "rosterRaise",
        ...repeat(2, 0.14, area(70, 32, {target: 202, ...petals})),
        at(0.40, area(107, 93, {target: 202, stockScale: 0.21, spend: true, ...petals}))),
      {cap: 3, stockLabel: "幻影", held: "hands", charged: heavy([dash(86, 0.16, 1.17, {radius: 33})])}),

    "雷泽": kit("lightning", 6.2, "四拍重剑，先短后宽。雷狼在场时每次砍击会跟一爪。",
      [slash(0.43, 96, 0.98, 0.86), slash(0.44, 101, 0.91, 0.88, {turn: -1}),
        slash(0.42, 105, 1.27, 0.94), normal(0.59, "rosterHeavy", cut(124, 1.31, 1.23))],
      special("雷痕狼爪", "用三道雷爪撕开前方。命中会攒雷印，G 会消耗雷印。", 0.16, "rosterThrust",
        cut(127, 0.59, 76, {gain: 1, visual: "roster-jab"})),
      special("随刃雷狼", "清空雷印并增强起手震击。之后普攻每刀追加一爪。", 0.30, "rosterRaise",
        area(111, 87, {stockScale: 0.22, spend: true, ...spark}),
        stance("雷狼跟击", 7.3, {sprite: "wolf", normals: [
          normal(0.36, "swing", cut(106, 1.05, 0.88), at(0.13, cut(140, 0.63, 0.55, {visual: "form-wolf-claw"}))),
          normal(0.40, "rosterReverse", cut(117, 1.25, 0.91, {turn: -1}), at(0.15, cut(147, 0.66, 0.59, {visual: "form-wolf-claw", turn: -1})))]})),
      {cap: 3, stockLabel: "雷印"}),

    "刻晴": kit("lightning", 6.5, "快剑切到第四拍会滑步。C 原地放出两道短剑风。",
      [slash(0.27, 82, 0.84, 0.72), slash(0.27, 85, 0.98, 0.76, {turn: -1}), thrust(0.30, 102, 0.85),
        normal(0.42, "rosterThrust", dash(45, 0.12, 0.65), at(0.13, cut(89, 1.28, 0.67)))],
      special("雷楔落点", "朝准星放雷楔。三秒内再按 F，沿雷楔位移并斩击。", 0.11, "rosterThrow",
        area(44, 49, {target: 280, ...spark}), {kind: "anchor", target: 280, duration: 3}),
      special("霆步连斩", "在前方展开雷影，左右交叉切过敌群，最后以一道重斩收尾。", 0.27, "rosterReverse",
        ...[-0.62, 0.52, -0.35, 0.32].map((angle, i) => at(i * 0.115, cut(150, 1.05, 31, {angle, turn: i % 2 ? -1 : 1}))),
        at(0.54, cut(188, 1.24, 91))),
      {follow: {...special("折向雷楔", "", 0.06, "rosterThrust", {kind: "blink"}, at(0.13, area(99, 81, spark))), anchor: true},
        charged: heavy([beam(108, 31, 0.68), at(0.10, beam(119, 35, 0.77))])}),

    "赛诺": kit("lightning", 6.9, "两次窄枪刺接回扫，面具状态改为近身雷爪。",
      [thrust(0.28, 128, 0.70), thrust(0.29, 136, 0.76), slash(0.40, 106, 1.09, 0.97, {turn: -1})],
      special("渡雷穿阵", "向前突刺。如果正在戴面具，F 会改成扩散雷击。", 0.09, "rosterThrust",
        dash(151, 0.22, 69, {radius: 31})),
      special("誓使附面", "戴上面具，以近身的连续雷爪代替枪刺。爪击命中两次可按 F 释放雷祭。", 0.31, "rosterRaise",
        area(100, 75, spark), stance("誓使雷爪", 7.6, {stock: 0, weaponStyle: "claws", normals: [
          brawl(0.25, 83, 0.76, {gain: 1}), slash(0.29, 91, 0.98, 0.83, {turn: -1, gain: 1}),
          normal(0.39, "rosterHeavy", cut(107, 1.31, 1.05, {gain: 1}))]})),
      {cap: 2, stockLabel: "雷祭", follow: {...special("连爪雷祭", "", 0.12, "rosterHeavy",
        area(117, 89, spark), extend(0.8)), cost: 2, limit: 3}}),

    "雷电将军": kit("lightning", 8.1, "细枪交替扫刺。爆发后换成拉出长雷线的刀斩。",
      [thrust(0.29, 127, 0.73), slash(0.32, 102, 1.20, 0.76, {turn: -1}),
        normal(0.43, "rosterThrust", cut(149, 0.42, 1.08))],
      special("遥雷开眼", "雷眼跟随你。普攻或战技命中时，雷眼会在敌人位置补一击。", 0.16, "rosterRaise",
        area(81, 44, spark), field(56, 37, 6.2, 0.80, {follow: true, coordinated: true, unique: "eye", ...spark})),
      special("拔雷一刀", "先斩出一条宽雷线，之后数秒普攻化为连续雷刀。", 0.32, "rosterRaise",
        beam(386, 47, 142), stance("雷刀", 6.3, {weaponStyle: "sword", normals: [
          normal(0.27, "swing", beam(146, 29, 0.91)), normal(0.29, "rosterReverse", cut(123, 1.47, 0.94, {turn: -1})),
          normal(0.41, "rosterHeavy", beam(196, 34, 1.17))]}))),

    "克洛琳德": kit("lightning", 7.8, "剑击迅速。夜巡时左键改为枪击，两次命中后用 F 突刺。",
      [thrust(0.25, 105, 0.73), slash(0.25, 90, 0.88, 0.75, {turn: -1}), thrust(0.35, 129, 1.04)],
      special("夜巡装填", "拔枪射击并积蓄刺击。攒两格再按 F，可向前穿刺并在命中时回复生命。", 0.13, "rosterRaise",
        stance("剑枪夜巡", 7.2, {stock: 0, weaponStyle: "pistol", normals: [
          normal(0.25, "shot", bolt(1070, 0.73, {gain: 1, pierce: true, radius: 5, ...spark})),
          normal(0.29, "shot", bolt(1000, 0.87, {gain: 1, pierce: true, radius: 6, ...spark}))]})),
      special("横雷瞬闪", "连闪后把一串细密的枪剑雷线打进同一片区域，并补满刺击格。", 0.29, "rosterThrust",
        dash(110, 0.17, 46), ...repeat(3, 0.10, beam(236, 29, 46), 0.18), stock(2)),
      {cap: 2, stockLabel: "刺击", follow: {...special("复进穿刺", "", 0.07, "rosterThrust",
        dash(141, 0.20, 100, {radius: 33, heal: 0.05})), cost: 2}}),

    "赛索斯": kit("lightning", 5.7, "短弓三拍。按住 C 蓄成贯影箭，G 会让普通箭也能穿透。",
      [draw(0.26, 0.75), draw(0.28, 0.81, {angle: 0.06}), draw(0.40, 1.05)],
      special("折身腾雷", "在出发处爆开雷圈并向后撤步。", 0.12, "rosterReverse",
        area(86, 75, spark), dash(118, 0.24, 0, {angle: Math.PI})),
      special("雷弦透影", "拉出一道穿透箭，接下来普通射击都能打中一线上的敌人。", 0.29, "rosterRaise",
        arrow(97, {pierce: true, radius: 12, ...spark}), stance("穿影连射", 6.2, {normals: [
          draw(0.32, 1.02, {pierce: true, radius: 9, ...spark}),
          draw(0.38, 1.15, {pierce: true, radius: 11, ...spark})]})),
      {charged: heavy([arrow(2.25, {pierce: true, speed: 1130, radius: 13, ...spark})], {hold: 0.65, delay: 0.64})}),

    "瓦雷莎": kit("lightning", 6.2, "拳、头槌、扫腿。F 后左键会改成头槌起跳，再按一次飞踢落地。",
      [brawl(0.27, 62, 0.76), normal(0.31, "rosterThrust", dash(40, 0.11, 0.84)),
        slash(0.42, 87, 1.24, 1.13)],
      special("过线起跳", "冲过前方敌人。先接头槌，再接一记范围下坠。", 0.08, "rosterThrust",
        dash(128, 0.19, 61, {radius: 34}), stance("追击 · 左键头槌", 4.4, {normals: [
          normal(0.40, "rosterLeap", dash(70, 0.15, 1.00, {air: true}), stance("空中 · 左键飞踢", 2.7, {lift: 24,
            normals: [normal(0.50, "rosterDrop", area(103, 1.41, impact), {kind: "endForm"})]}))]})),
      special("擂台落雷", "高高跃向前方，飞踢落地后引爆第二道外圈雷浪。", 0.28, "rosterLeap",
        dash(118, 0.22, 0, {air: true}), at(0.23, area(119, 128, impact)), at(0.41, area(159, 47, spark))),
      {held: "hands", charged: heavy([dash(65, 0.15, 1.19, {radius: 33}),
        stance("空中 · 左键飞踢", 2.7, {lift: 24, normals: [
          normal(0.50, "rosterDrop", area(103, 1.41, impact), {kind: "endForm"})
        ]})], {motion: "rosterLeap"})}),

    "菲林斯": kit("lightning", 7.1, "冷光枪刺收尾带一记投枪。点灯后连续枪击能攒阵。",
      [thrust(0.30, 134, 0.74), slash(0.32, 101, 1.18, 0.68, {turn: -1}),
        normal(0.41, "rosterThrow", bolt(770, 1.14, {radius: 8, pierce: true, ...shard}))],
      special("举灯显阵", "举灯后普攻附雷，命中攒两格，再按 F 放出三段枪阵。", 0.14, "rosterRaise",
        stance("提灯枪式", 7.0, {stock: 0, normals: [
          thrust(0.27, 147, 0.86, {gain: 1, ...spark}),
          normal(0.34, "rosterReverse", cut(123, 1.18, 0.96, {turn: -1, gain: 1}))]})),
      special("提灯四拍", "照亮前方地面，雷浪由近到远打出四拍。", 0.31, "rosterRaise",
        ...[74, 122, 170, 222].map((range, i) => at(i * 0.17, area(76, i === 3 ? 83 : 34, {target: range, ...spark})))),
      {cap: 2, stockLabel: "枪阵", follow: {...special("列阵放雷", "", 0.14, "rosterThrust",
        ...[-0.22, 0, 0.22].map((angle, i) => at(i * 0.08, beam(194, 18, 38, {angle}))),
        {kind: "primeBurst", duration: 5.0}), cost: 2},
      primedBurst: {...special("并阵响雷", "枪阵之后可用七成充能打出一道宽雷浪。", 0.22, "rosterThrust",
        beam(277, 43, 129)), threshold: 70}}),

    "米提亚": kit("lightning", 7.6, "沿准星打出细电弧。启动过载炉后，C 可以花掉信标引爆连电。",
      [toss(0.28, 0.78, {speed: 680, radius: 6, pierce: true, ...spark}), toss(0.30, 0.84, {speed: 680, radius: 6, pierce: true, home: 145, ...spark}),
        normal(0.43, "rosterRaise", area(46, 1.07, {target: 205, ...spark}))],
      special("布设侦测炉", "架设侦测炉。六秒内再按 F，把炉子切到快速轰击的过载档。", 0.16, "rosterThrow",
        area(61, 57, {target: 225, ...spark}), {kind: "anchor", target: 225, duration: 6},
        field(47, 25, 5.8, 0.76, {target: 225, seek: 153, unique: "reactor", ...spark})),
      special("三信标解析", "在瞄准处炸开实验雷阵，并补满三个信标。", 0.32, "rosterRaise",
        area(124, 123, {target: 215, visual: "roster-grid"}), stock(3)),
      {cap: 3, stockLabel: "信标", follow: {...special("炉芯过载", "", 0.14, "rosterRaise",
        field(55, 38, 4.5, 0.46, {atAnchor: true, seek: 172, unique: "reactor", ...spark}), {kind: "clearAnchor"},
        stance("过载炉联动", 5.0, {charged: heavy([area(69, 1.2, {target: 275, stockScale: 0.45, spend: true, ...spark})])})), anchor: true}}),

    "诺艾尔": kit("stone", 8.5, "大剑扫面很宽，越往后越慢。岩铠在时命中会回复少量生命。",
      [slash(0.43, 106, 1.32, 0.83), slash(0.47, 113, 1.46, 0.91, {turn: -1}),
        normal(0.61, "rosterHeavy", cut(126, 1.63, 1.15))],
      special("护卫岩铠", "周身岩震并获得限时护盾。披甲期间普攻命中可回复生命。", 0.16, "rosterRaise",
        area(87, 56, impact), guard(36, 6), field(30, 0, 6, 1, {follow: true, healAura: true}),
        stance("护卫岩铠", 6, {guardHeal: true})),
      special("拓锋大扫", "挥出一圈岩刃，之后增大大剑的扫击范围。", 0.32, "rosterHeavy",
        area(158, 107, impact), stance("加长岩刃", 7.4, {guardHeal: true, weaponStyle: "longblade", normals: [
          slash(0.40, 158, 1.58, 0.97), slash(0.44, 171, 1.65, 1.02, {turn: -1}),
          normal(0.60, "rosterHeavy", cut(192, 1.80, 1.36))]}))),

    "凝光": kit("stone", 7.5, "两枚宝石并射，命中攒星璇。按 C 可把星璇一并射出。",
      [toss(0.34, 0.52, {spread: [-0.08, 0.08], gain: 1, ...shard}),
        toss(0.38, 0.56, {spread: [-0.13, 0.13], gain: 1, ...shard})],
      special("横玉屏", "在准星方向立起屏风，短暂挡住打到屏风上的敌方弹丸。", 0.18, "rosterRaise",
        area(67, 74, {target: 143, ...impact}),
        field(41, 0, 5.2, 1, {target: 143, wall: true, unique: "screen"})),
      special("星石共射", "大量飞石从身边散出并自动追踪。玉屏还在时会协同发射。", 0.31, "rosterRaise",
        orb(34, {spread: [-0.52, -0.32, -0.12, 0.12, 0.32, 0.52], home: 310, ...shard}),
        at(0.22, orb(41, {spread: [-0.24, 0, 0.24], home: 315, fromField: "screen", ...shard}))),
      {cap: 3, stockLabel: "星璇", charged: heavy([orb(1.28, {radius: 11, home: 190, ...shard}),
        at(0.11, orb(0.28, {spread: [-0.24, 0, 0.24], home: 250, stockScale: 0.56, spend: true, needsStock: true, ...shard}))])}),

    "荒泷一斗": kit("stone", 7.5, "重剑四拍，第二拍和第四拍攒怪力。C 花掉怪力连劈。",
      [slash(0.40, 104, 1.03, 0.82), slash(0.43, 111, 1.23, 0.86, {turn: -1, gain: 1}),
        slash(0.45, 117, 1.39, 0.94), normal(0.59, "rosterHeavy", cut(132, 1.45, 1.21, {gain: 2}))],
      special("赤角投牛", "把小牛投到前方，撞击后它会吸引敌人，并给你一格怪力。", 0.14, "rosterThrow",
        area(75, 81, {target: 222, ...impact}), stock(1), field(76, 0, 4.8, 1, {target: 222, lure: true})),
      special("鬼王岩棒", "换成扫面更宽的岩棒。普攻更快，并逐刀攒怪力。", 0.30, "rosterRaise",
        area(98, 62, impact), stock(2), stance("鬼王岩棒", 7.0, {weaponStyle: "club", normals: [
          slash(0.32, 134, 1.31, 0.96, {gain: 1}), slash(0.36, 150, 1.48, 1.08, {turn: -1, gain: 1})]})),
      {stockLabel: "怪力", charged: heavy([cut(118, 1.18, 0.62), at(0.13, cut(123, 1.21, 0.64, {turn: -1})),
        at(0.27, cut(153, 1.43, 0.81, {stockScale: 0.26, spend: true}))], {delay: 0.73})}),

    "娜维娅": kit("stone", 5.9, "大剑打中攒弹片。开炮后短时间内，斩击会撒出碎晶。",
      [slash(0.39, 104, 0.94, 0.86, {gain: 1}), slash(0.43, 116, 1.21, 0.93, {turn: -1, gain: 1}),
        normal(0.55, "rosterThrust", cut(135, 0.67, 1.24, {gain: 2}))],
      special("伞膛碎晶", "消耗弹片，向前打出六颗散弹。贴近敌人可集中命中。", 0.18, "rosterBeam",
        bolt(890, 16, {spread: [-0.36, -0.21, -0.07, 0.07, 0.21, 0.36], life: 0.31, stockScale: 0.17, spend: true, ...shard}),
        stance("碎晶斩", 4.4, {normals: [
          normal(0.40, "swing", cut(111, 1.17, 0.83, {gain: 1}), orb(0.30, shard)),
          normal(0.47, "rosterReverse", cut(123, 1.32, 0.95, {turn: -1, gain: 1}), orb(0.29, {spread: [-0.17, 0.17], ...shard}))]})),
      special("礼炮校射", "炮击瞄准处，再持续打附近敌人，炮击间隔中补充弹片。", 0.31, "rosterRaise",
        area(107, 90, {target: 260, ...impact}),
        field(63, 41, 5.6, 0.80, {target: 260, seek: 180, gain: 1, ...impact})),
      {cap: 6, stockLabel: "弹片"}),

    "兹白": kit("stone", 7.2, "四拍剑式，末段追加一次长剑光。月步期间，普攻命中攒浮光。",
      [slash(0.28, 93, 0.93, 0.82), thrust(0.29, 116, 0.82), slash(0.32, 95, 1.04, 0.89, {turn: -1}),
        normal(0.45, "rosterReverse", cut(113, 1.13, 0.78), at(0.12, beam(164, 20, 0.54)))],
      special("月步转时", "进入月步，普攻两次命中后可再次按 F 飞踏。", 0.13, "rosterRaise",
        area(70, 39, petals), stance("月步浮光", 7.4, {stock: 0, hitGain: 1, boost: 1.11})),
      special("双环华盖", "两重岩光由内向外扫开，并延长月步。", 0.30, "rosterRaise",
        area(106, 67, {visual: "roster-grid"}), at(0.23, area(162, 89, petals)), extend(1.5)),
      {cap: 2, stockLabel: "浮光", follow: {...special("灵驹飞踏", "", 0.13, "rosterLeap",
        dash(104, 0.18, 30, {air: true}), at(0.19, area(102, 94, impact))), cost: 2}}),

    "甘雨": kit("ice", 6.7, "轻点放直箭。长按 C，霜箭在命中处开花，冻慢周围敌人。",
      [draw(0.33, 0.85), draw(0.31, 0.84, {speed: 840}), draw(0.40, 1.12, {chill: 0.75})],
      special("留莲退步", "后撤并留下冰莲吸引敌人，冰莲过一会儿绽放。", 0.12, "rosterReverse",
        area(60, 45, {origin: true, chill: 1.5, ...petals}), dash(111, 0.24, 0, {angle: Math.PI}),
        field(68, 0, 2.6, 0.5, {origin: true, lure: true}), at(2.53, area(94, 81, {origin: true, chill: 2.6, ...petals}))),
      special("霜棱落幕", "召来冰珠，在大片区域轮流落下冰棱。", 0.32, "rosterRaise",
        field(52, 32, 6.8, 0.56, {target: 244, seek: 167, chill: 1.0, ...shard})),
      {charged: heavy([arrow(1.70, {radius: 9, blast: 87, blastScale: 0.86, chill: 2.2, ...shard})], {hold: 0.78, delay: 0.69})}),

    "神里绫华": kit("ice", 6.4, "短斩、回刃、两道剑光。C 在前方一个落点连斩三次。",
      [slash(0.26, 87, 1.03, 0.80), slash(0.26, 93, 1.11, 0.81, {turn: -1}),
        normal(0.39, "rosterReverse", cut(103, 0.91, 0.61), at(0.09, beam(140, 23, 0.56, {chill: 0.55})))],
      special("冰庭初绽", "以自己为中心炸开冰花，减速近处敌人。", 0.19, "rosterRaise",
        area(128, 87, {chill: 2.2, ...petals})),
      special("行进霜轮", "向前放出缓慢移动的霜轮，沿途反复切割，消散时炸开。", 0.32, "rosterReverse",
        bolt(214, 32, {pierce: true, rehit: 0.18, radius: 30, life: 1.76, blast: 88, blastScale: 2.2,
          chill: 1.0, visual: "roster-wheel"})),
      {charged: heavy(repeat(3, 0.10, area(48, 0.53, {target: 180, chill: 0.45, ...petals})), {delay: 0.58})}),

    "优菈": kit("ice", 5.5, "大剑交替切入，第三拍双斩。光刃蓄力时，多打普攻能放大最后爆炸。",
      [slash(0.39, 105, 1.08, 0.88), slash(0.43, 115, 1.38, 0.96, {turn: -1}),
        normal(0.55, "rosterReverse", cut(107, 0.86, 0.60), at(0.13, cut(116, 1.23, 0.72, {turn: -1})))],
      special("涡霜回剑", "斜斩施加冰霜和减速，并获得一层短护甲。", 0.12, "rosterReverse",
        cut(128, 1.30, 78, {turn: -1, chill: 1.8}), guard(13, 2.4)),
      special("蓄斩光刃", "召出跟随你的光刃。四秒内靠普攻命中攒层，最后在身边炸开。", 0.30, "rosterRaise",
        area(91, 54, spark), stance("光刃计时", 4.2, {stock: 0, hitGain: 1}),
        field(29, 0, 4.2, 1.3, {follow: true, unique: "light-blade"}),
        at(4.05, area(158, 92, {stockScale: 0.20, spend: true, physical: true, ...impact}))),
      {cap: 6, stockLabel: "光刃"}),

    "菲米尼": kit("ice", 6.5, "慢起手斩配横劈。增压后，普攻命中会叠压力。",
      [slash(0.44, 106, 0.86, 0.84), slash(0.43, 119, 1.24, 0.94, {turn: -1}),
        normal(0.57, "rosterHeavy", cut(135, 0.56, 1.25))],
      special("浮冰加压", "上挑并开启压力计。普攻叠压后再按 F 粉碎，压力越高越重。", 0.13, "rosterThrust",
        cut(104, 0.80, 54, {chill: 1.0}), stance("佩伊压力计", 7.2, {stock: 0, hitGain: 1})),
      special("深潜加速", "释放一圈寒潮并开启增压，之后普攻更快。可以马上开始攒压。", 0.29, "rosterRaise",
        area(133, 101, {chill: 2.35, ...splash}),
        stance("深潜压力计", 7.4, {stock: 1, hitGain: 1, speed: 0.71, cooldown: 0.55, refillSkill: true})),
      {cap: 4, stockLabel: "压力", follow: {...special("满压破冰", "", 0.18, "rosterHeavy",
        cut(144, 0.91, 55, {stockScale: 0.31, spend: true, chill: 1.7}), {kind: "endForm"}), cost: 0, minStock: 1}}),

    "莱欧斯利": kit("ice", 7.2, "用法器打近战霜拳，轻拳两下接重拳。C 是能回血的上勾。",
      [brawl(0.21, 63, 0.64), brawl(0.22, 69, 0.69, {turn: -1}),
        normal(0.34, "rosterJab", cut(84, 0.51, 1.18, {chill: 0.7, ...impact}))],
      special("冰拳进身", "踏步拉近距离，随后拳速加快、每拳更重。", 0.10, "rosterThrust",
        dash(69, 0.16, 44), stance("寒拳加速", 6.3, {lifeCost: 0.055, boost: 1.24, speed: 0.82})),
      special("冰楔直拳", "先打出霜拳，再沿同一条短直线接连轰入数支冰楔。", 0.27, "rosterJab",
        cut(111, 0.78, 81, {...impact, chill: 1.8}),
        ...repeat(4, 0.13, beam(226, 23, 31, {chill: 1.3}), 0.12)),
      {held: "hands", charged: heavy([cut(88, 0.78, 1.54, {heal: 0.05, ...impact})], {delay: 0.62, motion: "rosterJab"})}),

    "丝柯克": kit("ice", 7.6, "单手剑快斩，C 甩出穿透的晶枪。冰刃姿态的收尾会劈出裂隙。",
      [slash(0.27, 94, 0.90, 0.79), thrust(0.28, 111, 0.91), slash(0.38, 110, 1.33, 1.13, {turn: -1})],
      special("越隙换锋", "疾步掠向前方并进入冰刃姿态，普通攻击变为快斩和裂隙。", 0.10, "rosterThrust",
        dash(126, 0.18, 40, {chill: 1.0}), stance("冰刃连斩", 7.0, {weaponStyle: "iceEdge", normals: [
          slash(0.23, 103, 1.02, 0.87, {chill: 0.5}), slash(0.25, 112, 1.11, 0.91, {turn: -1}),
          normal(0.37, "rosterReverse", beam(176, 22, 1.25, {chill: 0.9}))]})),
      special("裂面连断", "撕开前方裂隙，连续斩击同一条长线，最后一击更宽。", 0.31, "rosterReverse",
        ...repeat(4, 0.11, beam(255, 26, 34, {chill: 1.1})), at(0.52, beam(322, 49, 88, {chill: 1.8}))),
      {charged: heavy([bolt(680, 1.48, {pierce: true, radius: 10, ...shard})], {delay: 0.59})}),

    "洛恩": kit("ice", 7.4, "长枪双刺和侧挑。奇谋开启后，普攻命中为特殊突刺蓄势。",
      [thrust(0.27, 134, 0.75), thrust(0.30, 143, 0.80),
        normal(0.38, "rosterReverse", cut(123, 0.73, 1.05, {turn: -1}))],
      special("伺隙奇谋", "进入奇谋。每两次普攻命中可按 F 连突，最多三次。", 0.13, "rosterRaise",
        stance("奇谋追刺", 8.4, {stock: 0, hitGain: 1, speed: 0.86, boost: 1.09})),
      special("裁阵回身", "快速左右连刺，接穿阵大枪，并延长奇谋。", 0.30, "rosterThrust",
        at(0, beam(174, 21, 53, {angle: -0.24})), at(0.17, beam(190, 24, 56, {angle: 0.23})),
        at(0.34, beam(279, 35, 86, {chill: 1.9})), extend(1.6)),
      {cap: 2, stockLabel: "破绽", follow: {...special("奇谋贯骨", "", 0.10, "rosterThrust",
        dash(102, 0.17, 60), at(0.18, beam(180, 24, 57, {chill: 1.2}))), cost: 2, limit: 3}}),

    "桑多涅": kit("ice", 7.8, "大剑隔空出现再横扫。C 放下机关，机关扫射附近敌人。",
      [normal(0.41, "rosterRaise", cut(138, 0.85, 0.89)), slash(0.43, 148, 1.04, 0.94, {turn: -1}),
        normal(0.57, "rosterThrow", area(55, 1.24, {target: 157, ...shard}))],
      special("悬台棱炮", "短暂登上悬浮台，加速并自动射出两枚追踪棱晶弹。", 0.14, "rosterLeap",
        stance("悬浮炮台", 5.0, {moveRate: 1.34, lift: 17, weaponStyle: "flightdeck"}),
        ...repeat(2, 0.22, bolt(669, 49, {home: 300, radius: 11, ...shard}))),
      special("聚冷数式", "沿前方铺开炮击，最后用长直线冷光束完成轰击。", 0.31, "rosterRaise",
        ...[115, 192, 273].map((range, i) => at(i * 0.17, area(72, 41, {target: range, ...shard}))),
        at(0.55, beam(468, 37, 119, {chill: 2.35}))),
      {charged: heavy([field(43, 0.51, 4.5, 0.58, {target: 170, seek: 192, unique: "automaton",
        fire: {kind: "bolt", speed: 650, radius: 6, life: 0.58, visual: "roster-shard"}})], {delay: 0.67})}),

    "魈": kit("wind", 6.5, "长枪刺、扫、挑。面具开启后，左键跃起，再按左键下坠。",
      [thrust(0.26, 126, 0.73), slash(0.31, 110, 1.31, 0.82, {turn: -1}),
        normal(0.39, "rosterThrust", cut(143, 0.48, 1.09))],
      special("风轮掠阵", "直线疾冲，穿过阵线。短时间内能再按一次 F 向新方向疾冲。", 0.07, "rosterThrust",
        dash(169, 0.22, 74, {radius: 36}), {kind: "anchor", duration: 2.1}),
      special("戴面踏风", "戴面具后左键腾空，下一次左键下坠。可在状态内反复跳砸。", 0.29, "rosterLeap",
        area(81, 58, impact), stance("风面 · 左键跃击", 8.2, {lifeCost: 0.06, lift: 7, plunge: true})),
      {follow: {...special("再踏风轮", "", 0.07, "rosterThrust", dash(161, 0.20, 80, {radius: 35}), {kind: "clearAnchor"}), anchor: true}}),

    "鹿野院平藏": kit("wind", 5.8, "轻拳、转踢、推掌。普攻命中积拳势，F 花掉拳势提高直拳威力。",
      [brawl(0.22, 60, 0.69, {gain: 1}), slash(0.29, 80, 1.10, 0.86, {turn: -1, gain: 1}),
        normal(0.36, "rosterJab", cut(97, 0.61, 1.08, {gain: 1, visual: "roster-jab"}))],
      special("蓄变风拳", "短暂蓄势后直拳打穿前方。此前攒的拳势越多，冲击越强。", 0.24, "rosterJab",
        beam(199, 29, 69, {stockScale: 0.28, spend: true})),
      special("聚风回蹴", "踢出真空风团，在远处拉拢敌人并接连爆开。", 0.29, "rosterLeap",
        bolt(590, 63, {radius: 15, blast: 69, pull: 23, life: 0.48, visual: "roster-wheel"}),
        field(97, 33, 1.8, 0.32, {target: 257, pull: 23, unique: "vacuum", ...splash})),
      {cap: 4, stockLabel: "拳势", held: "hands",
        charged: heavy([cut(105, 1.02, 1.43, {gain: 1, ...splash})], {motion: "rosterReverse"})}),

    "恰斯卡": kit("wind", 8.0, "弓的轻箭和双羽箭交替。登上飞枪后，左键改为追踪弹。",
      [draw(0.28, 0.78), draw(0.33, 0.47, {spread: [-0.07, 0.07]}), draw(0.41, 1.12)],
      special("飞枪挂羽", "踏上悬浮飞枪，左键多弹锁定。按住 C 可以一次装填三颗追踪弹。", 0.17, "rosterLeap",
        area(78, 45, splash), stance("飞枪锁定", 7.6, {moveRate: 1.30, lift: 20, weaponStyle: "airgun", sprite: "flyingGun", normals: [
          normal(0.32, "shot", bolt(720, 0.49, {home: 285, spread: [-0.19, 0.19], ...shard})),
          normal(0.39, "rosterRaise", bolt(760, 1.01, {home: 330, ...shard}))],
          charged: heavy([bolt(780, 0.88, {home: 375, spread: [-0.26, 0, 0.26], ...shard})], {hold: 0.58})})),
      special("裂羽索弹", "主弹撞击后分裂成巡飞尾弹，后续补上一批自动锁定的风羽。", 0.30, "rosterRaise",
        bolt(775, 102, {radius: 13, blast: 57, home: 170, split: "roster-shard", ...shard}),
        at(0.27, bolt(650, 26, {spread: [-0.26, 0, 0.26], home: 365, ...shard})))),

    "流浪者": kit("wind", 7.7, "抛出三拍风刃。升空后射程更远，转向走位更快。",
      [toss(0.26, 0.78, {speed: 660, pierce: true, visual: "roster-wave"}),
        toss(0.27, 0.81, {speed: 690, pierce: true, visual: "roster-wave"}),
        toss(0.36, 0.59, {speed: 700, pierce: true, spread: [-0.15, 0.15], visual: "roster-wave"})],
      special("凌空换风", "起浮时震开身边敌人。悬浮中可边走边射穿透风刃。", 0.15, "rosterLeap",
        area(89, 67, splash), stance("悬风空行", 6.6, {lift: 23, moveRate: 1.21, normals: [
          toss(0.24, 0.92, {speed: 775, pierce: true, radius: 11, visual: "roster-wave"}),
          toss(0.28, 0.98, {speed: 800, pierce: true, radius: 13, visual: "roster-wave"})]})),
      special("压风裂孔", "把前方风压成一个风眼，连炸五次，结束悬浮。", 0.30, "rosterDrop",
        {kind: "endForm"}, ...repeat(4, 0.13, area(77, 36, {target: 227, pull: 13, ...splash})),
        at(0.55, area(108, 78, {target: 227, ...impact}))),
      {charged: heavy([area(76, 1.55, {target: 244, ...splash})], {delay: 0.62})}),

    "法尔伽": kit("wind", 7.5, "双手执大剑，左右分拍。短连击末尾接两道交错的剑风。",
      [slash(0.40, 116, 1.20, 0.89), slash(0.42, 121, 1.31, 0.97, {turn: -1}),
        normal(0.58, "rosterReverse", cut(126, 1.31, 0.70), at(0.16, cut(145, 1.35, 0.86, {turn: -1})))],
      special("烈风腾斩", "跳入阵中后双手挥砍，短时间内普攻每拍都是双斩。", 0.15, "rosterLeap",
        dash(123, 0.20, 0, {air: true}), at(0.22, cut(125, 1.48, 88)),
        stance("大剑突进", 6.8, {moveRate: 1.12, normals: [
          normal(0.40, "swing", cut(123, 1.18, 0.65), at(0.11, cut(128, 1.25, 0.65, {turn: -1}))),
          normal(0.54, "rosterReverse", cut(136, 1.33, 0.71, {turn: -1}), at(0.14, cut(152, 1.10, 0.92)))]})),
      special("北风错斩", "向两侧挥两道错开的风墙，第二道扫得更远。", 0.31, "rosterHeavy",
        cut(174, 1.12, 106, {angle: -0.37}), at(0.22, cut(219, 1.27, 124, {angle: 0.37, turn: -1})))),

    "薇斯纳": kit("wind", 7.7, "轻剑、踏刺、回斩。列装状态挥剑会有风翎同步命中并补剑气。",
      [slash(0.27, 90, 1.05, 0.81), normal(0.30, "rosterThrust", dash(31, 0.09, 0.76)),
        slash(0.39, 115, 1.32, 1.11, {turn: -1})],
      special("列装召翎", "开局带两格剑气。每次按 F 消耗两格放出风剑，三次风剑逐次增强。", 0.15, "rosterRaise",
        area(85, 51, petals), stance("风翎列装", 8.0, {stock: 2, hitGain: 1, normals: [
          normal(0.30, "swing", cut(107, 1.09, 0.79), at(0.12, orb(0.46, {home: 221, ...petals}))),
          normal(0.37, "rosterReverse", cut(121, 1.29, 0.87, {turn: -1}), at(0.16, orb(0.48, {spread: [-0.11, 0.11], ...petals})))]})),
      special("百翎遥礼", "召来一批灵剑从空中落下，再补一格剑气。", 0.32, "rosterRaise",
        field(61, 36, 2.9, 0.31, {target: 233, seek: 174, ...petals}), stock(1)),
      {cap: 3, stockLabel: "剑气", follow: {...special("三阶翔风剑", "", 0.14, "rosterThrust",
        beam(252, 26, 96), at(0.12, bolt(690, 38, {home: 245, ...petals}))), cost: 2, limit: 3, rankBonus: 0.26}}),
  };
})();
