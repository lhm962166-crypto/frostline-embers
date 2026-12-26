"use strict";

// Authentic Genshin Impact 1-to-6 Constellation System (上限六命) & Active Talent Levels (A/F/G Lv.1-10)
// Players permanently carry out +1 Constellation for their active hero on each adventure victory!

const CONSTELLATION_STORAGE_KEY = "frostline-constellations-v1";

function loadConstellationProfile() {
  try {
    const raw = localStorage.getItem(CONSTELLATION_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      unlocked: parsed && typeof parsed.unlocked === "object" && parsed.unlocked ? parsed.unlocked : {},
      universalStars: Math.max(0, Number(parsed?.universalStars) || 0)
    };
  } catch {
    return {unlocked: {}, universalStars: 0};
  }
}

const constellationProfile = loadConstellationProfile();

function saveConstellationProfile() {
  try {
    localStorage.setItem(CONSTELLATION_STORAGE_KEY, JSON.stringify(constellationProfile));
    return true;
  } catch {
    return false;
  }
}

function heroConstellationLevel(name) {
  return Math.max(0, Math.min(6, Number(constellationProfile.unlocked[name]) || 0));
}

function awardVictoryConstellation(name) {
  if (!name) return null;
  const cur = heroConstellationLevel(name);
  if (cur < 6) {
    constellationProfile.unlocked[name] = cur + 1;
    saveConstellationProfile();
    const list = heroConstellationList(name);
    return {type: "hero", name, level: cur + 1, info: list[cur]};
  }
  constellationProfile.universalStars = (constellationProfile.universalStars || 0) + 1;
  saveConstellationProfile();
  return {type: "universal", name, level: 6, stars: constellationProfile.universalStars};
}

function spendUniversalStar(name) {
  if (!name || (constellationProfile.universalStars || 0) <= 0) return false;
  const cur = heroConstellationLevel(name);
  if (cur >= 6) return false;
  constellationProfile.universalStars -= 1;
  constellationProfile.unlocked[name] = cur + 1;
  saveConstellationProfile();
  return true;
}

// Bespoke authentic Genshin C1..C6 data for flagship heroes + automatic authentic fallback for every other Main-C
const BESPOKE_CONSTELLATIONS = {
  "那维莱特": [
    {name:"尊荣的创定", desc:"登场自带 1 层「遗龙之荣」使重击伤害 +20%，且重击蓄力与喷射期间抗打断并减伤 25%。", effects:{chargedBonus:20, dmgReduce:25}},
    {name:"律法的命诫", desc:"重击「衡平推裁」暴击伤害大幅提升 +42%。", effects:{chargedCritDmg:42}},
    {name:"溯古的拟制", desc:"普通攻击与重击天赋等级 +3。", effects:{normalLv:3}},
    {name:"悲悯的冠冕", desc:"受到治疗时额外在身旁凝结 1 枚「源水之滴」（每 4 秒至多触发一次）。", effects:{healDroplet:true}},
    {name:"公理的决裁", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"忿怒的报偿", desc:"重击「衡平推裁」持续喷射时间延长 +1.2 秒，且每 2 跳额外追加一道高伤水柱冲击（总伤害 +32%）。", effects:{beamExtend:1.2, chargedBonus:32}}
  ],
  "雷电将军": [
    {name:"恶曜卜词", desc:"大招愿力充能效率 +30%，元素战技协同雷击伤害 +20%。", effects:{recharge:30, skillBonus:20}},
    {name:"斩铁断金", desc:"梦想一心期间，大招与雷刀斩击无视敌人 45% 防御力（等效伤害 +36%）。", effects:{burstBonus:36, formBonus:36}},
    {name:"真影旧事", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"誓奉常道", desc:"梦想一心结束后 10 秒内，主角与伙伴攻击力 +25%。", effects:{allBonus:15}},
    {name:"凶将显形", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:"负愿前行", desc:"梦想一心期间命中敌人可缩短自身战技冷却 1 秒并加快伙伴大招充能 +25%。", effects:{skillCdCut:1.0, formBonus:18}}
  ],
  "阿蕾奇诺": [
    {name:"所有的仇与债皆由我偿…", desc:"「赤死之宴」强化普攻伤害额外 +32%，且攻击期间抗打断减伤 20%。", effects:{normalBonus:32, dmgReduce:20}},
    {name:"所有的赏与罚皆自我出…", desc:"元素战技施加的血偿勒令直接升阶，回收时在身前引爆赤月火浪（战技伤害 +35%）。", effects:{skillBonus:35, crit:8}},
    {name:"你将成为我们新的家人…", desc:"普通攻击天赋等级 +3。", effects:{normalLv:3}},
    {name:"此后，你们须相爱相护…", desc:"回收血偿勒令时回复 15% 大招充能并缩短爆发冷却。", effects:{recharge:25}},
    {name:"我们已孑然一身，与死无异。", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"自此以后，我们将共飨新生。", desc:"释放元素战技后 20 秒内，普攻与大招暴击率 +10%、暴击伤害 +70%，爆发伤害 +40%。", effects:{crit:10, critDmg:70, burstBonus:40}}
  ],
  "丝柯克": [
    {name:"深渊断界", desc:"开启双刃冰锋形态后普攻攻速手感提升，普攻与重击伤害 +24%。", effects:{normalBonus:24, chargedBonus:24}},
    {name:"星海孤影", desc:"双刃形态下每次命中叠加暴击伤害，暴击率 +10%、暴击伤害 +36%。", effects:{crit:10, critDmg:36}},
    {name:"极渊秘剑", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:"霜裂终幕", desc:"触发冻结或冰元素伤害时回复 18% 大招充能并减伤 15%。", effects:{recharge:18, dmgReduce:15}},
    {name:"虚界寒潮", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"归寂双星", desc:"双刃连斩与爆发终结斩伤害额外 +42%，暴击时额外迸发寒渊剑气。", effects:{formBonus:42, burstBonus:35}}
  ],
  "玛薇卡": [
    {name:"夜主的授记", desc:"驰轮车骑行形态持续时间与移速手感强化，全伤害 +20%、充能 +25%。", effects:{allBonus:20, recharge:25}},
    {name:"灰烬的代价", desc:"骑行火刃与日轮坠击基础攻击力大幅提升（伤害 +34%、暴击伤害 +30%）。", effects:{formBonus:34, critDmg:30}},
    {name:"燃烧的太阳", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"领袖的觉悟", desc:"释放爆发后持续维持高额增伤与抗打断减伤 18%。", effects:{dmgReduce:18, burstBonus:20}},
    {name:"真实的含义", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:"「人之名」解放", desc:"骑行火刃与日轮坠击附带烈焰冲击波，全输出额外 +35%、暴击率 +12%。", effects:{allBonus:35, crit:12}}
  ],
  "胡桃": [
    {name:"赤团开时斜飞去", desc:"彼岸蝶舞期间重击无体力消耗且重击伤害 +26%。", effects:{chargedBonus:26}},
    {name:"最不安神晴又复雨", desc:"血梅香伤害大幅提升，战技与爆发伤害 +25%。", effects:{skillBonus:25, burstBonus:20}},
    {name:"血色仪典", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:"伴君眠花房", desc:"击败受血梅香影响的敌人后，暴击率 +12%。", effects:{crit:12}},
    {name:"无可奈何燃花作香", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"幽蝶能留一缕芳", desc:"低血量时触发绝境暴走：减伤 40%、暴击率 +35%、暴击伤害 +40%。", effects:{lowHpCrit:35, critDmg:40, dmgReduce:20}}
  ],
  "流浪者": [
    {name:"初番·茂风流羽行", desc:"悬风空行期间风刃攻速与伤害提升 +22%。", effects:{normalBonus:22, formBonus:18}},
    {name:"二番·箙岛月白浪", desc:"悬空状态下释放元素爆发伤害额外 +45%。", effects:{burstBonus:45}},
    {name:"三番·久世舞夕颜", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"四番·花月歌浮舟", desc:"进入悬浮时自动获得暴击率 +10% 与充能效率 +20%。", effects:{crit:10, recharge:20}},
    {name:"末番·今昔渡来客", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:"祝言·霞幕倾松风", desc:"悬浮普攻命中时额外追加风刃追击（普攻与形态伤害 +36%）。", effects:{normalBonus:36, critDmg:32}}
  ],
  "达达利亚": [
    {name:"魔王武装·遏浪", desc:"双水刃切换战技冷却缩减 20%，断流伤害 +20%。", effects:{skillCdCut:1.2, skillBonus:20}},
    {name:"魔王武装·暗流", desc:"击败带断流标记的敌人回复大招充能 +25%。", effects:{recharge:25}},
    {name:"深渊之灾·纷争涡源", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:"深渊之灾·凝水盛放", desc:"断流标记周期自动触发额外水刃斩击（全伤害 +22%）。", effects:{allBonus:22}},
    {name:"极恶技·斩水斩雨", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"极恶技·天使灭尽", desc:"释放爆发后立即重置双刃战技冷却，双刃伤害 +38%、暴击率 +12%。", effects:{formBonus:38, crit:12}}
  ],
  "桑多涅": [
    {name:"茶会礼仪·先手制敌", desc:"悬浮战术机关与棱晶谐振炮伤害 +24%，炮台攻速提升。", effects:{skillBonus:24, chargedBonus:20}},
    {name:"法洁欧·精密协奏", desc:"法洁欧连携攻击暴击率 +12%、暴击伤害 +35%。", effects:{crit:12, critDmg:35}},
    {name:"自律核心超频", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:"棱晶折光护幕", desc:"展开悬浮机关期间减伤 20% 且充能效率 +22%。", effects:{dmgReduce:20, recharge:22}},
    {name:"终幕茶会礼炮", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:"至冬执行官的绝对指令", desc:"双侧谐振炮满载过载，全技能与重击炮台伤害 +38%、暴击伤害 +45%。", effects:{allBonus:38, critDmg:45}}
  ]
};

function heroConstellationList(name) {
  const canon = name === "木偶" ? "桑多涅" : name;
  if (BESPOKE_CONSTELLATIONS[canon]) return BESPOKE_CONSTELLATIONS[canon];
  const kit = (typeof ROSTER_KITS !== "undefined" && ROSTER_KITS[canon])
    || (canon === "迪卢克" && typeof GALLERY_KITS !== "undefined" ? GALLERY_KITS["01-迪卢克.png"] : null);
  const elMap = {fire:"烈焰", water:"潮汐", grass:"蔓生", lightning:"霆雷", stone:"磐岩", ice:"霜华", wind:"烈风"};
  const elLabel = elMap[kit?.element] || "星轨";
  return [
    {name:`${elLabel}初绽 · 一命`, desc:"核心普攻与重击伤害提高 20%，并强化开局连招手感。", effects:{normalBonus:20, chargedBonus:20}},
    {name:`${elLabel}破阵 · 二命`, desc:"元素战技与形态输出伤害提高 26%，暴击率 +8%。", effects:{skillBonus:26, formBonus:22, crit:8}},
    {name:"战技升阶 · 三命", desc:"元素战技天赋等级 +3。", effects:{skillLv:3}},
    {name:`${elLabel}回响 · 四命`, desc:"大招充能效率提高 24%，并获得 15% 战斗减伤。", effects:{recharge:24, dmgReduce:15}},
    {name:"爆发升阶 · 五命", desc:"元素爆发天赋等级 +3。", effects:{burstLv:3}},
    {name:`${elLabel}终极解放 · 六命`, desc:"全招式伤害额外 +32%，暴击伤害 +45%，达到完全体爆发。", effects:{allBonus:32, critDmg:45}}
  ];
}

// Compute aggregated passive bonuses from unlocked C1..Cn for the active run hero
function constellationBonuses(run) {
  const name = run?.role?.name;
  const lv = heroConstellationLevel(name);
  const res = {
    lv, normalLv: 0, skillLv: 0, burstLv: 0,
    normalBonus: 0, chargedBonus: 0, skillBonus: 0, burstBonus: 0, formBonus: 0, allBonus: 0,
    crit: 0, critDmg: 0, lowHpCrit: 0, recharge: 0, dmgReduce: 0, skillCdCut: 0,
    beamExtend: 0, healDroplet: false
  };
  if (!name || lv <= 0) return res;
  const list = heroConstellationList(name);
  for (let i = 0; i < lv && i < list.length; i++) {
    const ef = list[i].effects || {};
    for (const [k, v] of Object.entries(ef)) {
      if (typeof v === "boolean") res[k] = res[k] || v;
      else res[k] = (res[k] || 0) + v;
    }
  }
  return res;
}

// Effective Active Talent Level (Base 1..10 from Backpack + C3/C5 +3 bonus)
function effectiveTalentLevel(run, slot) {
  const base = Math.max(1, Math.min(10, Number(run?.bag?.talents?.[slot]) || 1));
  const c = constellationBonuses(run);
  const bonus = slot === "normal" ? c.normalLv : slot === "skill" ? c.skillLv : c.burstLv;
  return base + bonus;
}

// Damage multiplier from Active Talent Level + Unlocked Constellations
function talentAndConstellationMult(run, kind) {
  const slot = (kind === "normal" || kind === "charged" || kind === "plunge") ? "normal"
    : kind === "skill" ? "skill"
    : kind === "burst" ? "burst" : "normal";
  const lv = effectiveTalentLevel(run, slot);
  // Lv 1 = 1.00, each talent level adds +7.5% real scaling (Lv 10 = 1.675x, Lv 13 with C3/C5 = 1.90x!)
  let mult = 1 + (lv - 1) * 0.075;
  const c = constellationBonuses(run);
  let bonusPct = c.allBonus;
  if (kind === "normal" || kind === "plunge") bonusPct += c.normalBonus;
  else if (kind === "charged") bonusPct += c.chargedBonus;
  else if (kind === "skill") bonusPct += c.skillBonus;
  else if (kind === "burst") bonusPct += c.burstBonus;
  if (typeof rosterForm === "function" && rosterForm(run)) bonusPct += c.formBonus;
  mult *= (1 + bonusPct / 100);
  return mult;
}
