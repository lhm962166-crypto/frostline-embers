"use strict";

// Complete bespoke interactive mechanics for ALL 52 World Leaders (m0305..m0356),
// built from the 2026-12-24 Boss Mechanics Report (1 core mechanic + 2+ valid counter paths + 3s stagger window).

const WORLD_BOSS_SPECS = {
  // ===== 1. 元素核心与植物型（13位）=====
  m0336: {name:"无相之风", mode:"revive", kind:"pickup", count:4, label:"风晶球", color:"#7ff5c8", time:12, healEach:0.14,
    hint:"无相之风进入复苏！走近拾取或击破 4 枚【风晶球】阻止回血"},
  m0337: {name:"无相之雷", mode:"revive", kind:"prism", count:3, label:"复苏棱镜", color:"#cf8cff", time:12, healEach:0.18, bonusEl:"!lightning",
    hint:"无相之雷进入复苏！12秒内击破 3 枚【复苏棱镜】防止回血（非雷/重击双倍）"},
  m0342: {name:"无相之冰", mode:"revive", kind:"prism", count:3, label:"霜之实", color:"#9eeeff", time:12, healEach:0.18, bonusEl:"fire",
    hint:"无相之冰展开复苏冰盾！重击/攻击打回 3 枚【霜之实】破盾斩杀"},
  m0341: {name:"无相之岩", mode:"revive", kind:"pillar", count:3, label:"复苏岩柱", color:"#f0c770", time:13, healEach:0.18, bonusEl:"stone",
    hint:"无相之岩升起 3 根【复苏岩柱】！重击/岩元素快速拆柱阻止回血"},
  m0340: {name:"无相之水", mode:"revive", kind:"crawler", count:3, label:"治疗水滴", color:"#68dcff", time:12, healEach:0.18, bonusEl:"ice",
    hint:"无相之水召出 3 枚【治疗水滴】向本体移动！及时截杀防止回血"},
  m0339: {name:"无相之火", mode:"revive", kind:"prism", count:3, label:"火种棱镜", color:"#ff8357", time:12, healEach:0.18, bonusEl:"water",
    hint:"无相之火燃起 3 枚【火种棱镜】！水/雷/重击快速熄灭阻止复苏"},
  m0338: {name:"无相之草", mode:"revive", kind:"prism", count:3, label:"愈疗草芯", color:"#98ed6e", time:13, healEach:0.18, bonusEl:"grass",
    hint:"无相之草进入净化阶段！攻击/草雷元素激活 3 枚【愈疗草芯】完成斩杀"},

  m0345: {name:"急冻树", mode:"core", coreLabel:"霜核", color:"#8ceeff", bonusEl:"fire", altEl:"lightning", reduce:0.55,
    hint:"急冻树凝聚【霜核】！火/雷/重击双倍破核令其倒地瘫痪"},
  m0324: {name:"爆炎树", mode:"core", coreLabel:"火核", color:"#ff8252", bonusEl:"water", altEl:"ice", reduce:0.55,
    hint:"爆炎树凝聚【火核】！水/冰/重击双倍破核令其倒地瘫痪"},
  m0343: {name:"掣电树", mode:"core", coreLabel:"雷核", color:"#cf8cff", bonusEl:"fire", altEl:"ice", reduce:0.55,
    hint:"掣电树凝聚【雷核】！火/冰/草/重击双倍破核令其倒地瘫痪"},
  m0321: {name:"纯水精灵·洛蒂娅", mode:"summon", count:3, label:"水之幻形", color:"#66d8ff", bonusEl:"ice", triggerHp:0.65, invuln:false,
    hint:"洛蒂娅召唤 3 只【水之幻形】！优先击杀幻形同步重创本体"},
  m0310: {name:"雷音权现", mode:"counter", attackName:"雷鸣探测锁", color:"#cf8cff", spread:0.56, range:260, shieldReflect:false,
    hint:"雷音权现锁定追踪！横向闪避脱离扇形雷锁即可反打硬直窗"},
  m0335: {name:"水形幻人", mode:"summon", count:2, label:"半幻人", color:"#5cc8ff", bonusEl:"fire", triggerHp:0.70, invuln:false, converge:true,
    hint:"水形幻人召出 2 只【半幻人】！抢先击杀阻止其被吸收强化"},

  // ===== 2. 兽类、龙蜥与移动型（18位+至冬新首领）=====
  m0350: {name:"古岩龙蜥", mode:"counter", attackName:"原岩喷吐", color:"#ffd875", spread:0.64, range:270, shieldReflect:true,
    hint:"古岩龙蜥蓄力【原岩喷吐】！有护盾直接反弹重创，无盾横向闪出扇区"},
  m0308: {name:"风蚀沙虫", mode:"orbs", count:3, needBreak:2, label:"风蚀弹", color:"#86f2cb", bonusEl:"fire", time:7.5,
    hint:"风蚀沙虫升空蓄力！击破 2 枚【风蚀弹】即可令其坠地瘫痪"},
  m0320: {name:"翠翎恐蕈", mode:"gauge", gaugeName:"活化激能", color:"#a2f06e", bonusEl:"lightning", altEl:"fire", maxVal:100,
    hint:"翠翎恐蕈【活化激能】累积中！雷/火/高频攻击推满后令其力竭瘫痪"},
  m0312: {name:"铁甲熔火帝皇", mode:"core", coreLabel:"熔火双角", color:"#ff7d47", bonusEl:"water", altEl:"lightning", reduce:0.52,
    hint:"铁甲熔火帝皇护起【熔火双角】！水/重击双倍破角令其仰翻瘫痪"},
  m0352: {name:"千年珍珠骏麟", mode:"orbs", count:3, needBreak:3, label:"共鸣珊瑚珠", color:"#d29bff", bonusEl:"fire", time:10.5,
    hint:"千年珍珠骏麟升空生成 3 枚【共鸣珊瑚珠】！全破即可令其坠落瘫痪"},
  m0317: {name:"贪食匿叶龙山王", mode:"fruits", count:3, label:"烈焰花蕊果", color:"#8ce868", bonusEl:"fire", time:5.8,
    hint:"山王吐出 3 枚【烈焰花蕊果】！攻击点燃果实，令其吞食腹爆眩晕"},
  m0313: {name:"金焰绒翼龙暴君", mode:"core", coreLabel:"金焰护层", color:"#ff9e4a", bonusEl:"water", altEl:"lightning", reduce:0.50,
    hint:"金焰绒翼龙展开【金焰护层】！水/雷/重击破盾令其坠地瘫痪"},
  m0311: {name:"隐山猊兽", mode:"orbs", count:2, needBreak:2, label:"水风灵球", color:"#7be6ea", bonusEl:"ice", time:8.0,
    hint:"隐山猊兽聚能召出 2 枚【水风灵球】！击碎灵球打断大招并瘫痪"},
  m0331: {name:"深海龙蜥之群", mode:"orbs", count:2, needBreak:2, label:"攀墙岩柱", color:"#8ecbff", bonusEl:"stone", time:9.5,
    hint:"深海龙蜥攀墙弹幕支援！拆毁 2 根【攀墙岩柱】令其坠地硬直"},
  m0332: {name:"深海龙蜥·啮冰", mode:"orbs", count:2, needBreak:2, label:"啮冰岩柱", color:"#96ecff", bonusEl:"fire", time:9.0,
    hint:"啮冰龙蜥借柱蓄能！击碎 2 根【啮冰岩柱】打断寒流并瘫痪"},
  m0333: {name:"深海龙蜥·吞雷", mode:"orbs", count:2, needBreak:2, label:"吞雷岩柱", color:"#cf96ff", bonusEl:"ice", time:9.0,
    hint:"吞雷龙蜥借柱蓄电！击碎 2 根【吞雷岩柱】打断雷弹并瘫痪"},
  m0325: {name:"熔岩辉龙像", mode:"gauge", gaugeName:"熔融热能", color:"#ff7442", bonusEl:"fire", altEl:"water", maxVal:100,
    hint:"熔岩辉龙像【热能槽】攀升！持续火攻/重击推满即可诱发冷却瘫痪"},
  m0334: {name:"浪涛锚定者", mode:"gauge", gaugeName:"英勇勇气值", color:"#68d2ff", bonusEl:"lightning", altEl:"grass", maxVal:100,
    hint:"浪涛锚定者进入【英勇态】！雷系/高频攻击压满反制条令其退出高抗瘫痪"},
  m0327: {name:"游雪的护刃", mode:"core", coreLabel:"复苏冰棺", color:"#a8f0ff", bonusEl:"fire", altEl:"lightning", reduce:0.35, healPerSec:0.015,
    hint:"游雪的护刃封入【复苏冰棺】！火/雷/重击快速破棺阻止回血并瘫痪"},
  m0346: {name:"嵌合翼骏狮", mode:"orbs", count:3, needBreak:3, label:"风雷灵球", color:"#a8f2c8", bonusEl:"fire", time:9.0,
    hint:"嵌合翼骏狮蓄力全场风雷！击碎 3 枚【风雷灵球】打断大招并瘫痪"},
  m0356: {name:"不灭衍生造物", mode:"core", coreLabel:"生命辉焰盾", color:"#ff8e59", bonusEl:"water", altEl:"lightning", reduce:0.42,
    hint:"不灭衍生造物展开【生命辉焰盾】！非火高频/重击拆盾打断火焰大招"},
  m0319: {name:"蕴光月守宫", mode:"orbs", count:2, needBreak:2, label:"月石锚", color:"#f2cf78", bonusEl:"stone", time:9.0,
    hint:"蕴光月守宫落下 2 枚【月石锚】！重击/岩伤击破月石锚打断蓄力并获反击窗"},
  m0318: {name:"蕴光月幻蝶", mode:"gauge", gaugeName:"辐光茧净化", color:"#e6ff8a", bonusEl:"fire", altEl:"water", maxVal:90,
    hint:"蕴光月幻蝶释放【辐光茧】！高频攻击或治疗满血解除辐光触发反击硬直"},
  m0306: {name:"魔像督军", mode:"core", coreLabel:"岩甲护盾", color:"#f2c464", bonusEl:"stone", altEl:"fire", reduce:0.48,
    hint:"魔像督军举起【岩甲护盾】！岩/重击双倍破盾令其跪地瘫痪"},
  m0309: {name:"霜夜巡天灵主", mode:"gauge", gaugeName:"幽夜态压制", color:"#98e4ff", bonusEl:"fire", altEl:"lightning", maxVal:95,
    hint:"霜夜巡天灵主进入【幽夜态】！多段重击/元素施压打破幽夜态获得硬直窗"},
  m0347: {name:"嵌合海盘兽", mode:"orbs", count:2, needBreak:2, label:"冰火盘核", color:"#8ce2ff", bonusEl:"lightning", time:8.5,
    hint:"嵌合海盘兽升起 2 枚【冰火盘核】！击破盘核打断双极震环并瘫痪"},

  // ===== 3. 机械、机关与高科技首领（12位）=====
  m0344: {name:"恒常机关阵列", mode:"split", count:3, label:"遗迹机兵", markedLabel:"★ 强化机兵", color:"#ffd85e", triggerHp:0.56,
    hint:"恒常机关阵列防御分裂！认准【★ 金色光环强化机兵】优先击杀令本体瘫痪"},
  m0315: {name:"遗迹巨蛇", mode:"orbs", count:3, needBreak:2, label:"淤泥涌口", color:"#8a7aff", bonusEl:"fire", time:9.0,
    hint:"遗迹巨蛇留下 3 处【淤泥涌口】并蓄力！清理 2 处涌口即可打断瘫痪"},
  m0351: {name:"半永恒统辖矩阵", mode:"split", count:3, label:"修复组件", markedLabel:"★ 核心组件", color:"#8cd8ff", triggerHp:0.60, bonusEl:"lightning",
    hint:"统辖矩阵隐身分裂！雷/草/重击击破【★ 核心组件】令其显形瘫痪"},
  m0348: {name:"实验性场力发生装置", mode:"counter", attackName:"重力震荡波", color:"#b3d4ff", spread:0.85, range:240, shieldReflect:true, lowGrav:true,
    hint:"低重力场开启（移速与闪避提升）！闪避或护盾顶住重力震荡波后反击"},
  m0323: {name:"秘源机兵·构型械", mode:"orbs", count:2, needBreak:2, label:"燃素蓄能柱", color:"#ffb15e", bonusEl:"lightning", time:9.5,
    hint:"构型械升起 2 根【燃素蓄能柱】准备炮击！炮击前拆柱打断并瘫痪"},
  m0322: {name:"秘源机兵·统御械", mode:"gauge", gaugeName:"反制计量条", color:"#7be2ff", bonusEl:"ice", altEl:"lightning", maxVal:95,
    hint:"统御械正在充能强化！持续高频/重击推满【反制计量条】触发系统瘫痪"},
  m0314: {name:"重拳出击鸭", mode:"summon", count:3, label:"铁拳鸭崽", color:"#ffd266", bonusEl:"lightning", triggerHp:0.62, invuln:true,
    hint:"重拳出击鸭护幕展开！先击破 3 只【铁拳鸭崽】即可震碎护幕瘫痪（雷系双倍）"},
  m0316: {name:"超重型陆巡舰·机动战垒", mode:"gauge", gaugeName:"过热调温槽", color:"#ff9257", bonusEl:"fire", altEl:"lightning", maxVal:100,
    hint:"陆巡舰开启冰盾调温！火元素/重击推满【过热槽】令其过载瘫痪"},
  m0355: {name:"兆载永劫龙兽", mode:"orbs", count:2, needBreak:2, label:"翼部弱点核", color:"#ffcf70", bonusEl:"wind", time:8.5,
    hint:"兆载永劫龙兽升空蓄力！远程/重击击破 2 处【翼部弱点核】令其坠地"},
  m0349: {name:"守望者·堕天", mode:"orbs", count:2, needBreak:2, label:"记录核心", color:"#9ee0ff", bonusEl:"lightning", time:9.0,
    hint:"守望者·堕天扫描召出 2 枚【记录核心】！击破核心打断蓄能大招并瘫痪"},
  m0353: {name:"冰风组曲·科培琉司的劫罚", mode:"core", coreLabel:"霜寒舞盾", color:"#9eeeff", bonusEl:"fire", altEl:"lightning", reduce:0.50,
    hint:"科培琉司展开【霜寒舞盾】！火/雷/重击破盾打断旋舞获得 3 秒输出窗"},
  m0354: {name:"冰风组曲·歌裴莉娅的葬送", mode:"counter", attackName:"葬送风刃舞", color:"#86f5c9", spread:0.75, range:250, shieldReflect:false,
    hint:"歌裴莉娅蓄力【葬送风刃舞】！横向闪避脱离风刃扇区后抓住收招硬直"},
  m0307: {name:"魔偶剑鬼", mode:"counter", attackName:"霜风居合斩", color:"#86e8e0", spread:0.72, range:245, shieldReflect:true,
    hint:"魔偶剑鬼拔刀蓄力【霜风居合】！侧向闪避或护盾格挡即可反打收刀硬直"},

  // ===== 4. 深渊、护盾与特殊规则首领（5位）=====
  m0305: {name:"黄金王兽", mode:"summon", count:3, label:"兽境犬首", color:"#f5c55a", bonusEl:"stone", triggerHp:0.52, invuln:false, reduce:0.28,
    hint:"黄金王兽展开深渊护盾！击破 3 只【兽境犬首】令其坠地瘫痪（岩/重击双倍）"},
  m0330: {name:"深罪浸礼者", mode:"core", coreLabel:"三相元素盾", color:"#c79cff", bonusEl:"water", altEl:"fire", reduce:0.42,
    hint:"深罪浸礼者轮换【三相元素盾】！元素反应/重击快速破盾令其跪地瘫痪"},
  m0329: {name:"深邃摹结株", mode:"core", coreLabel:"虚界护幕", color:"#a878ff", bonusEl:"fire", altEl:"lightning", reduce:0.38,
    hint:"深邃摹结株展开【虚界护幕】！高频攻击/重击破幕令其失衡瘫痪"},
  m0328: {name:"深黯魇语之主", mode:"summon", count:3, label:"隐深猎手", color:"#b37aff", bonusEl:"lightning", triggerHp:0.55, invuln:false, reduce:0.32,
    hint:"深黯魇语之主展开深暗盾！击杀 3 只【隐深猎手】同步削盾并令本体瘫痪"},
  m0326: {name:"灵觉隐修的迷者", mode:"split", count:3, label:"冰系分身", markedLabel:"★ 真身投影", color:"#9eeeff", triggerHp:0.58, bonusEl:"fire",
    hint:"灵觉隐修的迷者化出 3 道【冰系分身】！火/雷/重击击破【★ 真身投影】显露本体"}
};

const WORLD_SUMMON_IMAGES = new Map();
const WORLD_SUMMON_PATHS = {
  hydroMimic_0: "boss-summons/hydroMimic_crane.png?v=hd56",
  hydroMimic_1: "boss-summons/hydroMimic_boar.png?v=hd56",
  hydroMimic_2: "boss-summons/hydroMimic_squirrel.png?v=hd56",
  duck: "boss-summons/duck.png?v=hd56",
  abyssHunter: "boss-summons/abyssHunter.png?v=hd56",
  iceClone: "boss-summons/iceClone.png?v=hd56",
  sentinel: "boss-summons/sentinel.png?v=hd56",
  skull: "boss-summons/skull.png?v=hd56"
};

function worldSummonSprite(kind, variant = 0) {
  const key = kind === "hydroMimic" ? `hydroMimic_${(variant || 0) % 3}` : kind;
  const path = WORLD_SUMMON_PATHS[key];
  if (!path) return null;
  let img = WORLD_SUMMON_IMAGES.get(key);
  if (!img) {
    img = new Image();
    img.decoding = "async";
    img.src = path;
    WORLD_SUMMON_IMAGES.set(key, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

function worldActiveBoss(run) {
  const sig = run.worldSig;
  if (!sig) return null;
  const boss = run.enemies.find(e => e.id === sig.bossId && e.hp > 0);
  if (!boss) { run.worldSig = null; return null; }
  return boss;
}

function initWorldBossSignature(run, boss) {
  const cfg = WORLD_BOSS_SPECS[boss.kind];
  if (!cfg) return;
  const sig = {
    kind: boss.kind,
    bossId: boss.id,
    cfg,
    phase: "normal",
    timer: 5.5,
    phaseLeft: 0,
    usedOnce: false,
    coreHp: 0,
    coreMax: 0,
    corePos: "root",
    coreRespawn: 0,
    gauge: 0,
    gaugeMax: cfg.maxVal || 100,
    shower: null,
    targets: [],
    banner: "",
    bannerColor: cfg.color || "#ffd97a",
    bannerUntil: 0,
    dmgMult: 1,
    invuln: false
  };
  if (cfg.mode === "core") {
    sig.coreMax = Math.max(45, Math.round(boss.maxHp * 0.16));
    sig.coreHp = sig.coreMax;
    sig.dmgMult = cfg.reduce || 0.52;
    worldSigBanner(run, sig, cfg.hint, cfg.color, 5.2);
  } else if (cfg.mode === "gauge") {
    worldSigBanner(run, sig, cfg.hint, cfg.color, 4.8);
  }
  run.worldSig = sig;
}

function worldSigBanner(run, sig, text, color, dur = 3.2) {
  sig.banner = text;
  sig.bannerColor = color || "#ffd97a";
  sig.bannerUntil = run.time + dur;
}

function worldSigStagger(run, boss, sig, dur, label, bonusDmgRatio = 0) {
  boss.mobWeakUntil = Math.max(boss.mobWeakUntil || 0, run.time + dur);
  boss.mobStagger = Math.max(boss.mobStagger || 0, dur);
  boss.mobAttack = null;
  boss.mobMoveWait = Math.max(boss.mobMoveWait || 0, dur);
  if (bonusDmgRatio > 0) {
    const chunk = Math.max(12, Math.round(boss.maxHp * bonusDmgRatio));
    boss.hp = Math.max(1, boss.hp - chunk);
    if (typeof spawnDamageNumber === "function") {
      spawnDamageNumber(run, boss.x, boss.y - boss.radius - 8, chunk, {crit: true, color: "#ffe58a"});
    }
  }
  effect(run, "ring", boss.x, boss.y, "#ffe58a", {radius: boss.radius + 54, life: 0.45});
  if (typeof triggerHitFeedback === "function") triggerHitFeedback(run, {shake: 7, stop: 0.05});
  worldSigBanner(run, sig, label, "#ffe58a", dur);
}

function worldTargetBonus(bonusEl, el) {
  if (!bonusEl || !el) return 1;
  if (bonusEl.startsWith("!")) return el !== bonusEl.slice(1) ? 1.7 : 0.7;
  return el === bonusEl ? 2.1 : 1;
}

// Allow player shots, melee swings, skills, and partner attacks to damage/ignite/pick up world boss constructs.
function worldSigHitTargets(run, sig, dt) {
  if (!sig.targets.length) return;
  const p = run.player;
  const bonusEl = sig.cfg.bonusEl || "";

  // 0. Pickup orbs (e.g. Anemo Hypostasis wind crystals)
  for (const t of sig.targets) {
    if (t.done) continue;
    if (t.kind === "pickup" && distance(p, t) <= t.r + p.radius + 14) {
      t.done = true;
      effect(run, "ring", t.x, t.y, t.color, {radius: 32, life: 0.3});
    }
  }

  // 1. Player & partner projectiles
  for (let i = run.shots.length - 1; i >= 0; i--) {
    const s = run.shots[i];
    if (s.enemy) continue;
    for (const t of sig.targets) {
      if (t.done) continue;
      if (distance(s, t) <= t.r + (s.radius || 5) + 5) {
        const isPartner = s.action?.kind === "partner";
        const el = s.action?.element || run.role?.galleryKit?.element || "";
        const mult = (isPartner ? 0.65 : 1) * worldTargetBonus(bonusEl, el) * (s.core ? 1.25 : 1);
        applyWorldTargetHit(run, sig, t, Math.max(9, (s.damage || 16) * 0.68 * mult));
        if (!s.pierce) { run.shots.splice(i, 1); break; }
      }
    }
  }

  // 2. Player melee / skill / charged / hydroBeam proximity hits while attacking
  const attacking = p.attack > 0 || p.gallery?.busy > run.time || p.gallery?.hydroBeam;
  if (attacking) {
    sig._meleeCd = (sig._meleeCd || 0) - dt;
    if (sig._meleeCd <= 0) {
      sig._meleeCd = 0.24;
      const el = run.role?.galleryKit?.element || "";
      const reach = p.gallery?.hydroBeam ? 260 : 132;
      const mult = 1.25 * worldTargetBonus(bonusEl, el);
      for (const t of sig.targets) {
        if (t.done) continue;
        if (distance(p, t) <= reach + t.r && Math.cos(directionTo(p, t) - p.angle) > 0.22) {
          applyWorldTargetHit(run, sig, t, 22 * mult);
        }
      }
    }
  }
}

function applyWorldTargetHit(run, sig, t, dmg) {
  if (t.done) return;
  if (t.kind === "fruit") {
    t.ignite = Math.min(t.igniteMax, (t.ignite || 0) + dmg);
    effect(run, "spark", t.x, t.y, "#ff9b52", {radius: 14, life: 0.22});
    if (t.ignite >= t.igniteMax && !t.ignited) {
      t.ignited = true;
      t.color = "#ff5c38";
      t.label = "已点燃！";
      effect(run, "ring", t.x, t.y, "#ff7a42", {radius: 34, life: 0.34});
    }
    return;
  }
  t.hp = Math.max(0, t.hp - dmg);
  t.flash = 0.14;
  effect(run, "spark", t.x, t.y, t.color, {radius: 13, life: 0.18});
  if (t.hp <= 0) {
    t.done = true;
    effect(run, "ring", t.x, t.y, "#ffe58a", {radius: t.r + 24, life: 0.32});
  }
}

function spawnWorldRingTargets(boss, count, radiusX, radiusY, makeItem) {
  const b = arenaBounds();
  const out = [];
  const baseA = Math.random() * TAU;
  for (let i = 0; i < count; i++) {
    const a = baseA + (TAU * i) / count;
    const x = clamp(boss.x + Math.cos(a) * radiusX, b.left + 46, b.right - 46);
    const y = clamp(boss.y + Math.sin(a) * radiusY, b.top + 46, b.bottom - 46);
    out.push(makeItem(i, x, y));
  }
  return out;
}

// Damage modifier & core-break / gauge / revival-clamp hook called from damageEnemy in combat.js
function modifyWorldBossDamage(run, boss, damage, action) {
  const sig = run.worldSig;
  if (!sig || sig.bossId !== boss.id) return {damage, floor: 0};
  const cfg = sig.cfg;
  const el = action?.element || run.role?.galleryKit?.element || "";
  const isHeavy = action?.kind === "charged" || action?.kind === "burst";

  if (sig.invuln) return {damage: 0, floor: boss.hp};

  // Mode: core (weakpoint/shield core breaks -> 3.2s collapse)
  if (cfg.mode === "core" && sig.coreHp > 0) {
    const elMult = (el === cfg.bonusEl ? 2.1 : el === cfg.altEl ? 1.55 : 1) * (isHeavy ? 1.45 : 1);
    sig.coreHp = Math.max(0, sig.coreHp - Math.max(6, damage * 0.55 * elMult));
    if (sig.coreHp <= 0) {
      sig.dmgMult = 1.45;
      sig.coreRespawn = 8.0;
      worldSigStagger(run, boss, sig, 3.2, `${cfg.coreLabel}击破！${cfg.name}倒地瘫痪（易伤 +45%）`, 0.06);
    }
    return {damage: damage * (cfg.reduce || 0.52), floor: 0};
  }

  // Mode: gauge (push meter with matching element / high-frequency hits -> 3.4s overload stagger)
  if (cfg.mode === "gauge" && boss.mobWeakUntil <= run.time) {
    const elMult = (el === cfg.bonusEl ? 2.0 : el === cfg.altEl ? 1.45 : 1) * (isHeavy ? 1.5 : 1);
    sig.gauge = Math.min(sig.gaugeMax, sig.gauge + (5.5 + damage * 0.14) * elMult);
    if (sig.gauge >= sig.gaugeMax) {
      sig.gauge = 0;
      worldSigStagger(run, boss, sig, 3.4, `${cfg.gaugeName}突破阈值！${cfg.name}失衡瘫痪（易伤 +45%）`, 0.08);
    }
  }

  // Mode: revive (all 7 Hypostases clamp at 4% HP once to trigger authentic revival phase)
  if (cfg.mode === "revive" && !sig.usedOnce && sig.phase !== "revive") {
    const triggerFloor = Math.max(1, Math.round(boss.maxHp * 0.04));
    if (boss.hp - damage <= triggerFloor) {
      sig.usedOnce = true;
      sig.phase = "revive";
      sig.phaseLeft = cfg.time || 12;
      sig.invuln = true;
      boss.mobAttack = null;
      sig.targets = spawnWorldRingTargets(boss, cfg.count || 3, 145, 108, (i, x, y) => ({
        id: "rev-" + i, kind: cfg.kind || "prism", label: cfg.label,
        x, y, r: 20, hp: cfg.kind === "pickup" ? 36 : 54, maxHp: cfg.kind === "pickup" ? 36 : 54,
        color: cfg.color
      }));
      effect(run, "ring", boss.x, boss.y, cfg.color, {radius: 85, life: 0.45});
      worldSigBanner(run, sig, cfg.hint, cfg.color, sig.phaseLeft);
      return {damage: Math.max(0, boss.hp - triggerFloor), floor: triggerFloor};
    }
  }

  const weakBonus = boss.mobWeakUntil > run.time ? 1.45 : (sig.dmgMult || 1);
  return {damage: damage * weakBonus, floor: 0};
}

function stepWorldBossSignature(run, dt) {
  const boss = worldActiveBoss(run);
  if (!boss) return;
  const sig = run.worldSig;
  const cfg = sig.cfg;
  const p = run.player;
  const b = arenaBounds();
  for (const t of sig.targets) if (t.flash > 0) t.flash = Math.max(0, t.flash - dt);

  worldSigHitTargets(run, sig, dt);

  // ---- MODE 1: revive (7 Hypostases) ----
  if (cfg.mode === "revive" && sig.phase === "revive") {
    boss.mobAttack = null;
    sig.phaseLeft -= dt;
    const alive = sig.targets.filter(t => !t.done);
    // Hydro Hypostasis healing droplets creep slowly toward boss!
    for (const t of alive) {
      if (t.kind === "crawler") {
        const a = directionTo(t, boss);
        t.x += Math.cos(a) * 16 * dt;
        t.y += Math.sin(a) * 16 * dt;
        if (distance(t, boss) <= boss.radius + 14) {
          t.done = true;
          boss.hp = Math.min(boss.maxHp, boss.hp + Math.round(boss.maxHp * (cfg.healEach || 0.18)));
          effect(run, "ring", boss.x, boss.y, "#68dcff", {radius: 56, life: 0.35});
        }
      }
    }
    const stillAlive = sig.targets.filter(t => !t.done);
    if (stillAlive.length === 0) {
      sig.phase = "normal";
      sig.invuln = false;
      sig.targets = [];
      if (boss.hp <= Math.max(2, Math.round(boss.maxHp * 0.06))) {
        worldSigStagger(run, boss, sig, 3.0, `${cfg.label}全部清除！${cfg.name}核心暴露，一击斩杀！`, 0);
      } else {
        worldSigBanner(run, sig, `${cfg.name}复苏阶段结束！`, cfg.color, 2.5);
      }
      return;
    }
    if (sig.phaseLeft <= 0) {
      const healPct = stillAlive.length * (cfg.healEach || 0.18);
      boss.hp = Math.min(boss.maxHp, boss.hp + Math.round(boss.maxHp * healPct));
      sig.phase = "normal";
      sig.invuln = false;
      sig.targets = [];
      effect(run, "ring", boss.x, boss.y, cfg.color, {radius: 90, life: 0.45});
      worldSigBanner(run, sig, `漏掉 ${stillAlive.length} 枚${cfg.label} · ${cfg.name}回复 ${Math.round(healPct * 100)}% 生命`, "#ff9b85", 3.4);
    }
    return;
  }

  // ---- MODE 2: core (Regisvines, Shields, Ice Coffin, Abyssal Wards) ----
  if (cfg.mode === "core") {
    if (sig.coreHp > 0 && cfg.healPerSec) {
      boss.hp = Math.min(boss.maxHp, boss.hp + boss.maxHp * cfg.healPerSec * dt);
    }
    if (sig.coreHp <= 0 && boss.mobWeakUntil <= run.time) {
      sig.dmgMult = 1;
      sig.coreRespawn -= dt;
      if (sig.coreRespawn <= 0) {
        sig.corePos = sig.corePos === "root" ? "corolla" : "root";
        sig.coreHp = sig.coreMax;
        sig.dmgMult = cfg.reduce || 0.52;
        effect(run, "ring", boss.x, boss.y, cfg.color, {radius: 62, life: 0.38});
        worldSigBanner(run, sig, cfg.hint, cfg.color, 4.4);
      }
    }
    return;
  }

  // ---- MODE 3: counter (Primordial Shower / Kenki Slash / Coppelia / Gravity / Manifestation) ----
  if (cfg.mode === "counter") {
    if (sig.shower) {
      const sh = sig.shower;
      sh.left -= dt;
      if (sh.left <= 0) {
        const dist = distance(boss, p);
        const inCone = dist <= sh.range + p.radius && Math.abs(Math.atan2(Math.sin(directionTo(boss, p) - sh.angle), Math.cos(directionTo(boss, p) - sh.angle))) <= sh.spread;
        effect(run, "ring", boss.x, boss.y, cfg.color, {radius: sh.range * 0.72, life: 0.36});
        if (inCone) {
          const hasShield = (p.armor || 0) > 0 || (p.weaponShield || 0) > 0 || (p.shield || 0) > 0;
          if (cfg.shieldReflect && hasShield) {
            effect(run, "link", p.x, p.y, "#ffe58a", {toX: boss.x, toY: boss.y, life: 0.40});
            worldSigStagger(run, boss, sig, 3.0, `护盾完美反制【${cfg.attackName}】！${cfg.name}重创瘫痪`, 0.13);
          } else if (typeof damagePlayer === "function") {
            damagePlayer(run, 20, boss, {element: "stone"});
            worldSigBanner(run, sig, `承受【${cfg.attackName}】冲击！`, "#ff8a70", 2.4);
          }
        } else {
          worldSigStagger(run, boss, sig, 2.4, `成功闪避【${cfg.attackName}】！抓住收招硬直反击`, 0);
        }
        sig.shower = null;
        sig.timer = 11.0;
      }
      return;
    }
    if (boss.mobWeakUntil <= run.time) {
      sig.timer -= dt;
      if (sig.timer <= 0) {
        sig.shower = {angle: directionTo(boss, p), spread: cfg.spread || 0.62, range: cfg.range || 260, left: 2.1, duration: 2.1};
        boss.mobAttack = null;
        worldSigBanner(run, sig, cfg.hint, cfg.color, 2.3);
      }
    }
    return;
  }

  // ---- MODE 4: split (Perpetual Mechanical Array / Matrix / Spiritspeaker) ----
  if (cfg.mode === "split") {
    if (!sig.usedOnce && boss.hp / boss.maxHp <= (cfg.triggerHp || 0.56)) {
      sig.usedOnce = true;
      sig.phase = "split";
      sig.invuln = true;
      sig.phaseLeft = 18.0;
      boss.mobAttack = null;
      const markedIdx = Math.floor(Math.random() * (cfg.count || 3));
      const splitKind = boss.kind === "m0326" ? "iceClone" : "sentinel";
      sig.targets = spawnWorldRingTargets(boss, cfg.count || 3, 155, 115, (i, x, y) => {
        const marked = i === markedIdx;
        return {
          id: "split-" + i, kind: splitKind,
          label: marked ? cfg.markedLabel : cfg.label,
          marked, x, y, r: 22,
          hp: marked ? 76 : 92, maxHp: marked ? 76 : 92,
          color: marked ? cfg.color : "#8ca4b8", shootCd: 1.9 + i * 0.6
        };
      });
      worldSigBanner(run, sig, cfg.hint, cfg.color, 8.5);
      return;
    }
    if (sig.phase === "split") {
      boss.mobAttack = null;
      sig.phaseLeft -= dt;
      const marked = sig.targets.find(t => t.marked);
      for (const t of sig.targets) {
        if (t.done) continue;
        t.shootCd -= dt;
        if (t.shootCd <= 0) {
          t.shootCd = 2.6;
          if (typeof bullet === "function") bullet(run, t, directionTo(t, p), 235, 10, {enemy: true, color: t.color, radius: 5, life: 1.8});
        }
      }
      if (marked?.done) {
        sig.phase = "normal";
        sig.invuln = false;
        sig.targets = [];
        worldSigStagger(run, boss, sig, 3.5, `${cfg.markedLabel}击毁！${cfg.name}解体瘫痪（易伤 +45%）`, 0.08);
      } else if (sig.phaseLeft <= 0) {
        sig.phase = "normal";
        sig.invuln = false;
        sig.targets = [];
        worldSigBanner(run, sig, `${cfg.name}重组完毕！`, "#ff9b85", 2.4);
      }
    }
    return;
  }

  // ---- MODE 5: summon (Golden Wolflord / Knuckle Duckle / Whisperer / Oceanid / Hydro Tulpa) ----
  if (cfg.mode === "summon") {
    if (!sig.usedOnce && boss.hp / boss.maxHp <= (cfg.triggerHp || 0.55)) {
      sig.usedOnce = true;
      sig.phase = "summon";
      sig.invuln = Boolean(cfg.invuln);
      sig.dmgMult = cfg.reduce || 1;
      sig.phaseLeft = 19.0;
      const sumKind = boss.kind === "m0305" ? "skull"
        : (boss.kind === "m0321" || boss.kind === "m0335") ? "hydroMimic"
        : boss.kind === "m0314" ? "duck"
        : boss.kind === "m0328" ? "abyssHunter" : "sentinel";
      sig.targets = spawnWorldRingTargets(boss, cfg.count || 3, 160, 115, (i, x, y) => ({
        id: "sum-" + i, kind: sumKind, variant: i % 3,
        label: cfg.label, x, y, r: 21, hp: 60, maxHp: 60, color: cfg.color, shootCd: 2.0 + i * 0.65
      }));
      worldSigBanner(run, sig, cfg.hint, cfg.color, 8.5);
      return;
    }
    if (sig.phase === "summon") {
      sig.phaseLeft -= dt;
      const alive = sig.targets.filter(t => !t.done);
      for (const t of alive) {
        if (cfg.converge) {
          const a = directionTo(t, boss);
          t.x += Math.cos(a) * 18 * dt;
          t.y += Math.sin(a) * 18 * dt;
        }
        t.shootCd -= dt;
        if (t.shootCd <= 0) {
          t.shootCd = 2.7;
          if (typeof bullet === "function") bullet(run, t, directionTo(t, p), 228, 10, {enemy: true, color: cfg.color, radius: 6, life: 1.8});
        }
      }
      if (alive.length === 0) {
        sig.phase = "normal";
        sig.invuln = false;
        sig.dmgMult = 1;
        sig.targets = [];
        worldSigStagger(run, boss, sig, 3.5, `${cfg.label}全清！${cfg.name}破防瘫痪（易伤 +45%）`, 0.10);
      } else if (sig.phaseLeft <= 0) {
        sig.phase = "normal";
        sig.invuln = false;
        sig.dmgMult = 1;
        sig.targets = [];
        worldSigBanner(run, sig, `${cfg.name}收回召唤物`, cfg.color, 2.4);
      }
    }
    return;
  }

  // ---- MODE 6: orbs (Wenut / Seahorse / Suanni / Ruin Serpent / Vishaps / Automaton / Drake / Winged Lion / Moongecko) ----
  if (cfg.mode === "orbs") {
    if (sig.phase === "orbs") {
      sig.phaseLeft -= dt;
      const broken = sig.targets.filter(t => t.done).length;
      if (broken >= (cfg.needBreak || 2)) {
        sig.phase = "normal";
        sig.targets = [];
        sig.timer = 12.5;
        worldSigStagger(run, boss, sig, 3.4, `${cfg.label}击破！打断蓄力，${cfg.name}坠地瘫痪（易伤 +45%）`, 0.09);
        return;
      }
      if (sig.phaseLeft <= 0) {
        sig.phase = "normal";
        sig.targets = [];
        sig.timer = 11.5;
        for (let i = -1; i <= 1; i++) {
          if (typeof bullet === "function") bullet(run, boss, directionTo(boss, p) + i * 0.30, 290, 15, {enemy: true, color: cfg.color, radius: 8, life: 1.7});
        }
        worldSigBanner(run, sig, `未能及时击破${cfg.label}，小心蓄力反扑！`, "#ff9b75", 2.6);
      }
      return;
    }
    if (boss.mobWeakUntil <= run.time) {
      sig.timer -= dt;
      if (sig.timer <= 0) {
        sig.phase = "orbs";
        sig.phaseLeft = cfg.time || 9.0;
        const orbKind = ["m0331", "m0332", "m0333", "m0323", "m0319"].includes(boss.kind) ? "pillar" : "prism";
        sig.targets = spawnWorldRingTargets(boss, cfg.count || 2, 140, 105, (i, x, y) => ({
          id: "orb-" + i, kind: orbKind, label: cfg.label,
          x, y, r: 19, hp: 46, maxHp: 46, color: cfg.color
        }));
        worldSigBanner(run, sig, cfg.hint, cfg.color, sig.phaseLeft);
      }
    }
    return;
  }

  // ---- MODE 7: fruits (Gluttonous Yumkasaur Mountain King) ----
  if (cfg.mode === "fruits") {
    if (sig.phase === "fruits") {
      sig.phaseLeft -= dt;
      if (sig.phaseLeft <= 0) {
        const ignitedCount = sig.targets.filter(t => t.ignited).length;
        sig.targets = [];
        sig.phase = "normal";
        sig.timer = 12.0;
        if (ignitedCount > 0) {
          worldSigStagger(run, boss, sig, 3.2, `山王吞下 ${ignitedCount} 枚点燃的烈焰果！腹中爆裂眩晕`, 0.07 * ignitedCount);
        } else {
          for (let i = -1; i <= 1; i++) {
            if (typeof bullet === "function") bullet(run, boss, directionTo(boss, p) + i * 0.28, 310, 16, {enemy: true, color: "#8be85c", radius: 9, life: 1.6});
          }
          worldSigBanner(run, sig, "未点燃果实被山王吞食！小心爆裂吐息", "#ff9b70", 2.8);
        }
      }
      return;
    }
    if (boss.mobWeakUntil <= run.time) {
      sig.timer -= dt;
      if (sig.timer <= 0) {
        sig.phase = "fruits";
        sig.phaseLeft = cfg.time || 5.8;
        const baseA = directionTo(boss, p);
        sig.targets = [-1, 0, 1].map((off, i) => {
          const a = baseA + off * 0.55;
          return {
            id: "fruit-" + i, kind: "fruit", label: cfg.label,
            x: clamp(boss.x + Math.cos(a) * 125, b.left + 44, b.right - 44),
            y: clamp(boss.y + Math.sin(a) * 105, b.top + 44, b.bottom - 44),
            r: 18, ignite: 0, igniteMax: 34, ignited: false, color: "#7be064"
          };
        });
        worldSigBanner(run, sig, cfg.hint, cfg.color, sig.phaseLeft);
      }
    }
  }
}

function drawWorldBossSignatureGround(ctx, run, reducedMotion) {
  const boss = worldActiveBoss(run);
  if (!boss) return;
  const sig = run.worldSig;
  const cfg = sig.cfg;

  if (sig.shower) {
    const sh = sig.shower;
    const prog = clamp(1 - sh.left / sh.duration, 0, 1);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.arc(boss.x, boss.y, sh.range, sh.angle - sh.spread, sh.angle + sh.spread);
    ctx.closePath();
    ctx.fillStyle = cfg.color + "2e";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.arc(boss.x, boss.y, sh.range * prog, sh.angle - sh.spread, sh.angle + sh.spread);
    ctx.closePath();
    ctx.fillStyle = cfg.color + "55";
    ctx.fill();
    ctx.strokeStyle = "#fff1b8";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  if (sig.invuln || (sig.dmgMult && sig.dmgMult < 0.7)) {
    ctx.save();
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.radius + 16, run.time * 1.4, run.time * 1.4 + TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  for (const t of sig.targets) {
    if (t.done) continue;
    ctx.save();
    ctx.strokeStyle = (t.ignited ? "#ff6842" : t.color) + "77";
    ctx.lineWidth = t.marked ? 3 : 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y - 8);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function drawWorldBossSignatureOverlay(ctx, run, reducedMotion) {
  const boss = worldActiveBoss(run);
  if (!boss) return;
  const sig = run.worldSig;
  const cfg = sig.cfg;

  // Core HP bar or Gauge bar right on boss
  if (cfg.mode === "core" && sig.coreHp > 0) {
    const cy = sig.corePos === "root" ? boss.y + boss.radius * 0.45 : boss.y - boss.radius * 0.55;
    const ratio = clamp(sig.coreHp / Math.max(1, sig.coreMax), 0, 1);
    ctx.save();
    circle(ctx, boss.x, cy, 11 + (reducedMotion ? 0 : Math.sin(run.time * 7) * 2), cfg.color + "55", "#ffffff", 2);
    fill(ctx, "#142230dd", boss.x - 34, cy + 14, 68, 6);
    fill(ctx, cfg.color, boss.x - 33, cy + 15, Math.round(66 * ratio), 4);
    ctx.restore();
  } else if (cfg.mode === "gauge" && sig.gauge > 0 && boss.mobWeakUntil <= run.time) {
    const gy = boss.y - boss.radius - 26;
    const ratio = clamp(sig.gauge / Math.max(1, sig.gaugeMax), 0, 1);
    ctx.save();
    fill(ctx, "#141d28e0", boss.x - 36, gy, 72, 7);
    fill(ctx, cfg.color, boss.x - 35, gy + 1, Math.round(70 * ratio), 5);
    ctx.font = "bold 9px Microsoft YaHei,sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff5d6";
    ctx.fillText(cfg.gaugeName, boss.x, gy - 3);
    ctx.restore();
  }

  for (const t of sig.targets) {
    if (t.done) continue;
    const bob = reducedMotion ? 0 : Math.sin(run.time * 4.5 + t.x * 0.05) * 3;
    const ty = t.y - 6 + bob;
    ctx.save();
    if (t.marked) {
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, ty, t.r + 9, run.time * 2.5, run.time * 2.5 + TAU * 0.78);
      ctx.stroke();
      ctx.strokeStyle = "#fff8cf";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(t.x, ty, t.r + 14, -run.time * 2.0, -run.time * 2.0 + TAU * 0.6);
      ctx.stroke();
    }
    const summonImg = worldSummonSprite(t.kind, t.variant || 0);
    if (summonImg) {
      // Render authentic 512x512 HD transparent pixel-art summon sprite!
      const drawSize = t.kind === "skull" ? 54 : t.kind === "hydroMimic" ? 58 : 56;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      if (t.flash > 0) ctx.filter = "brightness(1.55)";
      if (t.kind === "hydroMimic") {
        ctx.strokeStyle = "rgba(130,232,255,0.62)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(t.x, ty + 18, 20 + (reducedMotion ? 0 : Math.sin(run.time * 5 + t.x) * 2), 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.drawImage(summonImg, Math.round(t.x - drawSize / 2), Math.round(ty - drawSize * 0.56), drawSize, drawSize);
      ctx.restore();
    } else if (t.kind === "hydroMimic") {
      // Authentic Genshin Hydro Mimic (水之幻形 / 半幻人): luminous translucent cerulean water creature (crane/boar/bird) + water ripples!
      ctx.strokeStyle = "rgba(130,232,255,0.65)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(t.x, ty + 14, 18 + (reducedMotion ? 0 : Math.sin(run.time * 5 + t.x) * 2), 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      const hg = ctx.createRadialGradient(t.x - 4, ty - 6, 2, t.x, ty, 22);
      hg.addColorStop(0, t.flash > 0 ? "#ffffff" : "#e8ffff");
      hg.addColorStop(0.45, "#5ce0ff");
      hg.addColorStop(0.85, "#1a7be0");
      hg.addColorStop(1, "rgba(16,88,186,0.35)");
      ctx.fillStyle = hg;
      // Graceful hydro bird/spirit body + flowing wings + crest
      ctx.beginPath();
      ctx.ellipse(t.x, ty + 1, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d9fbff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const wingFlap = reducedMotion ? 0 : Math.sin(run.time * 8 + (t.variant || 0) * 2) * 5;
      poly(ctx, "rgba(116,228,255,0.82)", [[t.x - 10, ty - 2], [t.x - 24, ty - 10 + wingFlap], [t.x - 16, ty + 4]], "#e6ffff", 1.3);
      poly(ctx, "rgba(116,228,255,0.82)", [[t.x + 10, ty - 2], [t.x + 24, ty - 10 - wingFlap], [t.x + 16, ty + 4]], "#e6ffff", 1.3);
      // Hydro head & glowing cyan eyes
      circle(ctx, t.x, ty - 11, 7.5, "#8ef0ff", "#ffffff", 1.4);
      poly(ctx, "#d9fbff", [[t.x - 2, ty - 18], [t.x + 1, ty - 24], [t.x + 4, ty - 17]]);
      circle(ctx, t.x - 2.5, ty - 11.5, 1.5, "#ffffff");
      circle(ctx, t.x + 2.5, ty - 11.5, 1.5, "#ffffff");
    } else if (t.kind === "duck") {
      // 重拳出击鸭 · 铁拳鸭崽 (mechanical golden duckling with orange beak & boxing gloves)
      circle(ctx, t.x, ty + 2, 14, t.flash > 0 ? "#ffffff" : "#f2c64b", "#3a2712", 2);
      circle(ctx, t.x, ty - 10, 9.5, "#ffd966", "#3a2712", 1.8);
      poly(ctx, "#ff7d38", [[t.x + 6, ty - 11], [t.x + 15, ty - 8], [t.x + 6, ty - 6]], "#3a2712", 1.2);
      circle(ctx, t.x + 2, ty - 12, 2, "#19202e");
      circle(ctx, t.x - 15, ty + 2, 6, "#d93b3b", "#2a1212", 1.4);
      circle(ctx, t.x + 15, ty + 2, 6, "#d93b3b", "#2a1212", 1.4);
    } else if (t.kind === "abyssHunter") {
      // 深黯魇语之主 · 隐深猎手 (dark-violet abyssal rift wraith)
      poly(ctx, t.flash > 0 ? "#ffffff" : "#2e1a4a", [[t.x, ty - 20], [t.x + 16, ty - 4], [t.x + 11, ty + 16], [t.x, ty + 9], [t.x - 11, ty + 16], [t.x - 16, ty - 4]], "#c48aff", 1.8);
      circle(ctx, t.x - 5, ty - 5, 2.5, "#ff78e8");
      circle(ctx, t.x + 5, ty - 5, 2.5, "#ff78e8");
    } else if (t.kind === "iceClone") {
      // 灵觉隐修的迷者 · 冰系分身 (translucent cryo hooded phantom)
      poly(ctx, t.flash > 0 ? "#ffffff" : "rgba(145,232,255,0.78)", [[t.x, ty - 22], [t.x + 14, ty - 4], [t.x + 12, ty + 16], [t.x - 12, ty + 16], [t.x - 14, ty - 4]], "#e8ffff", 1.8);
      circle(ctx, t.x, ty - 10, 6.5, "#ccf7ff", "#ffffff", 1.2);
    } else if (t.kind === "prism" || t.kind === "pickup") {
      poly(ctx, t.flash > 0 ? "#ffffff" : t.color, [[t.x, ty - 19], [t.x + 14, ty], [t.x, ty + 19], [t.x - 14, ty]], "#ffffff", 2);
    } else if (t.kind === "pillar") {
      fill(ctx, t.flash > 0 ? "#ffffff" : "#7d6038", t.x - 12, ty - 22, 24, 34);
      line(ctx, t.color, 2.2, t.x, ty - 18, t.x, ty + 8);
      ctx.strokeStyle = "#ffe59c";
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x - 12, ty - 22, 24, 34);
    } else if (t.kind === "crawler") {
      circle(ctx, t.x, ty, 15, t.flash > 0 ? "#ffffff" : "#5ccfff", "#e6fbff", 2);
      circle(ctx, t.x - 4, ty - 4, 3.5, "#ffffff");
    } else if (t.kind === "sentinel") {
      poly(ctx, t.flash > 0 ? "#ffffff" : (t.marked ? "#b88428" : "#545d69"),
        [[t.x, ty - 16], [t.x + 17, ty - 4], [t.x + 12, ty + 14], [t.x - 12, ty + 14], [t.x - 17, ty - 4]], t.marked ? "#fff3b8" : "#d8c394", 2);
      circle(ctx, t.x, ty - 1, 5.5, t.marked ? "#fff5b0" : "#ff9b4a", "#1a1f2b", 1.5);
    } else if (t.kind === "skull") {
      circle(ctx, t.x, ty, 16, t.flash > 0 ? "#ffffff" : "#8c6122", "#ffe394", 2);
      poly(ctx, "#ffd66b", [[t.x - 14, ty - 8], [t.x - 8, ty - 20], [t.x - 2, ty - 10]], "#291c0e", 1.2);
      poly(ctx, "#ffd66b", [[t.x + 14, ty - 8], [t.x + 8, ty - 20], [t.x + 2, ty - 10]], "#291c0e", 1.2);
      circle(ctx, t.x - 5, ty - 2, 2.5, "#fff4b8");
      circle(ctx, t.x + 5, ty - 2, 2.5, "#fff4b8");
    } else if (t.kind === "fruit") {
      const col = t.ignited ? "#ff5c38" : "#6ed459";
      circle(ctx, t.x, ty, 14, col, t.ignited ? "#fff3b0" : "#26421d", 2);
      if (t.ignited && !reducedMotion) circle(ctx, t.x, ty, 19 + Math.sin(run.time * 16) * 3, null, "#ffae52cc", 2);
    }
    const ratio = t.kind === "fruit"
      ? clamp((t.ignite || 0) / Math.max(1, t.igniteMax), 0, 1)
      : clamp(t.hp / Math.max(1, t.maxHp), 0, 1);
    fill(ctx, "#141d26e0", t.x - 24, ty + 20, 48, 5);
    fill(ctx, t.ignited ? "#ff7a42" : t.color, t.x - 23, ty + 21, Math.round(46 * ratio), 3);
    ctx.font = "bold 10px Microsoft YaHei,sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#121822";
    ctx.strokeText(t.label, t.x, ty - 22);
    ctx.fillStyle = t.marked || t.ignited ? "#fff1a8" : "#f0f7ff";
    ctx.fillText(t.label, t.x, ty - 22);
    ctx.restore();
  }

  if (sig.banner && run.time < sig.bannerUntil) {
    const cx = FIELD.width * 0.5, by = 114;
    ctx.save();
    ctx.font = "bold 12px Microsoft YaHei,sans-serif";
    const tw = ctx.measureText(sig.banner).width;
    const bw = Math.max(210, tw + 30);
    fill(ctx, "rgba(18,24,34,0.88)", cx - bw / 2, by - 12, bw, 24);
    ctx.strokeStyle = sig.bannerColor;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - bw / 2 + 0.5, by - 11.5, bw - 1, 23);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff8e0";
    ctx.fillText(sig.banner, cx, by);
    ctx.restore();
  }
}
