"use strict";

const FIELD = { width: 960, height: 560, left: 52, right: 908, top: 86, bottom: 518 };
const MAX_HP = 120;
const DASH_TIME = 1.05;
const CORE_TIME = 5.5;
const STARTERS = {
  scout: {name: "轨道勘探员", description: "标准配置，卡宾枪起步", hp: MAX_HP, armor: 22, energy: 112, weapon: "pulse",
    skillName: "蓝灯信号", skill: [["fan",5,0.19],["refill"]], cooldown: 11, colors: CREW_GROUPS.marks.colors},
  guard: {name: "月台警卫", description: "厚护甲，霰弹枪起步", hp: 105, armor: 39, energy: 106, weapon: "scatter",
    skillName: "月台清场", skill: [["ring",143],["guard"]], cooldown: 12, colors: CREW_GROUPS.edge.colors},
  mechanic: {name: "检修技师", description: "高能量，哨塔起步", hp: 105, armor: 24, energy: 146, weapon: "drone", unlock: 1,
    skillName: "应急岗哨", skill: [["turret",4.3,415],["refill"]], cooldown: 13, colors: CREW_GROUPS.forge.colors},
  ...CREW
};

const WEAPONS = {
  pulse: { name: "脉冲卡宾枪", description: "稳定连射，适合中距离作战", mount: "下一发命中处释放招式", delay: 0.17, color: "#8af0ff", shot: 16, speed: 745, cost: 1 },
  scatter: { name: "铆钉霰弹枪", description: "五发散射，近距离伤害高", mount: "下一轮首颗弹丸命中处释放招式", delay: 0.47, color: "#ffce88", shot: 13, speed: 680, cost: 3 },
  rail: { name: "极光穿透枪", description: "缓慢发射，可穿透整列敌人", mount: "第一名被穿透的目标处释放招式", delay: 0.52, color: "#b9b8ff", shot: 57, speed: 1000, cost: 3 },
  wrench: { name: "震荡扳手", description: "扫击身前区域，破盾且击退", mount: "在挥击位置释放招式", delay: 0.34, color: "#ffdc9e", shot: 52, cost: 0 },
  blade: { name: "回旋刀盘", description: "刀盘穿过敌人，随后追向玩家回收", mount: "刀盘回收时在脚下释放招式", delay: 0.55, color: "#92f0bc", shot: 34, speed: 590, cost: 2 },
  drone: { name: "哨塔发射器", description: "布置一座短时自动攻击的哨塔", mount: "在哨塔落点释放招式", delay: 0.82, color: "#ffadce", shot: 12, cost: 4 }
};

for (const weapon of ATLAS_WEAPONS) WEAPONS[weapon.id] = weapon;
for (const role of Object.values(CREW)) WEAPONS[role.weapon] = crewNativeWeapon(role);

const CORES = {
  frost: { name: "冻结脉冲", color: "#8aebff", description: "爆发冰环，造成伤害并减缓范围内的敌人。" },
  saw: { name: "旋转锯盘", color: "#ffc178", description: "留下一枚旋转锯盘，反复伤害踏入范围的敌人。" }
};

const RUN_PERKS = {
  impact: {name: "高压输出", detail: "本局所有伤害提高 15%。"},
  cadence: {name: "加速扳机", detail: "普攻冷却恢复速度提高 18%。"},
  armor: {name: "加厚护甲", detail: "护甲上限提高 16，并立即补满护甲。"},
  salvage: {name: "战地回收", detail: "每次清房恢复 12 点能量和 7 点生命。"},
  magnet: {name: "牵引线圈", detail: "金币和能量的吸附距离由 89 提高到 145。"},
  focus: {name: "技能增幅", detail: "角色技能的冷却恢复速度提高 30%。"}
};

const REGION_ORDER = ["mondstadt", "liyue", "inazuma", "sumeru", "fontaine", "natlan", "nodkrai", "snezhnaya"];
const REGION_LABELS = Object.fromEntries(REGION_ORDER.map(id => [id, GI_ENEMY_REGION_DATA.regions[id].name]));
const WEEKLY_BOSS_IDS = Object.fromEntries(GI_ENEMY_REGION_DATA.weeklyBosses.map(boss => [boss.name, boss.id]));

const REGION_BOSS_NAMES = {
  mondstadt: "北风的王狼", liyue: "若陀龙王", inazuma: "祸津御建鸣神命", sumeru: "「正机之神」",
  fontaine: "吞星之鲸", natlan: "蚀灭的源焰之主", nodkrai: "「博士」", snezhnaya: "永恒超验统辖矩阵",
};
const REGION_COLORS = {mondstadt: "#a7e6ad", liyue: "#e7c17e", inazuma: "#cc9be7", sumeru: "#9ed08b",
  fontaine: "#8bd6ea", natlan: "#f3a06f", nodkrai: "#90d1d4", snezhnaya: "#a6cbe6"};

const AREAS = Object.fromEntries(REGION_ORDER.map(id => {
  const definition = REGION_SCENES[id];
  const scenes = regionScenes(id);
  const bossScene = scenes[definition.bossScene - 1];
  const normalScenes = scenes.filter(scene => scene !== bossScene);
  const [first, second, third, fourth, fifth] = normalScenes;
  const boss = REGION_BOSS_NAMES[id];
  const room = (scene, count) => ({name: scene.name, layout: scene.layout, count});
  const branch = (scene, suffix) => ({name: `${scene.name} · ${suffix}`, layout: scene.layout});
  return [id, {
    name: definition.name, color: REGION_COLORS[id], subtitle: definition.subtitle,
    boss, bossId: WEEKLY_BOSS_IDS[boss], scenes,
    core: ["mondstadt", "inazuma", "fontaine", "snezhnaya"].includes(id) ? "frost" : "saw",
    rooms: [room(first, 3), room(second, 4), room(third, 5),
      {...room(bossScene, 1), bossRoom: true}],
    extras: {entry: branch(first, "营地"), shop: branch(scenes[definition.shopScene - 1], "补给站"),
      cache: branch(second, "宝箱"), elite: branch(third, "精英试炼"),
      sideRooms: [room(fourth, 4), room(fifth, 4)]},
  }];
}));

const ENEMY_BEHAVIORS = {
  crawler: {hp: 44, speed: 109, radius: 14}, turret: {hp: 70, speed: 29, radius: 17},
  skater: {hp: 58, speed: 140, radius: 15}, shield: {hp: 93, speed: 83, radius: 18},
  repair: {hp: 49, speed: 106, radius: 13}, lobber: {hp: 67, speed: 51, radius: 17}
};
const REGION_TINTS = {mondstadt: "#a7e6ad", liyue: "#e7c17e", inazuma: "#cc9be7", sumeru: "#9ed08b",
  fontaine: "#8bd6ea", natlan: "#f3a06f", nodkrai: "#90d1d4", snezhnaya: "#a6cbe6"};
const ELEMENT_TINTS = {"火": "#ff795f", "水": "#62bceb", "冰": "#9ee8f3", "雷": "#bd8df4",
  "风": "#72d1a7", "草": "#9bd56d", "岩": "#e4bc65"};

function monsterBehavior(record) {
  const name = record.name;
  if (/弓|射手|射手|法师|术士|萨满|咏者|投手|发射|炮/.test(name)) return "turret";
  if (/盾|重甲|骑士|守卫|先遣队|机关|遗迹守卫/.test(name)) return "shield";
  if (/兽|龙|猎犬|冲锋|突进|突击/.test(name)) return "skater";
  if (/萤|浮灵|飞|漂浮|治疗|祭司/.test(name)) return "repair";
  if (/投弹|投掷|爆弹|投矛/.test(name)) return "lobber";
  return "crawler";
}

function recordTint(record) {
  const match = Object.keys(ELEMENT_TINTS).find(element => record.attributes.includes(element));
  return ELEMENT_TINTS[match] || REGION_TINTS[record.regionIds[0]] || "#a7e6ad";
}

const ENEMIES = Object.fromEntries(Object.entries(ENEMY_BEHAVIORS).map(([id, stats]) => [id,
  {name: id, ...stats, color: "#9ac9cf", behavior: id, sprite: id, boss: false}]));
for (const record of GI_ENEMY_REGION_DATA.monsters) {
  const behavior = monsterBehavior(record);
  const base = ENEMY_BEHAVIORS[behavior];
  const level = record.category === "精英敌人" ? 1.72 : record.category === "普通精英" ? 1.33 : 1;
  const ordinal = Number(record.id.slice(1)) || 1;
  ENEMIES[record.id] = {name: record.name, hp: Math.round(base.hp * level * (0.90 + (ordinal % 5) * 0.05)),
    speed: base.speed, radius: base.radius, color: recordTint(record), behavior, sprite: behavior,
    boss: false, auraElement: Object.keys(ELEMENT_TINTS).find(element => record.attributes.includes(element)) || "",
    category: record.category, regionIds: record.regionIds};
}
for (const boss of GI_ENEMY_REGION_DATA.weeklyBosses) {
  const region = boss.regionIds[0] || "mondstadt";
  const sprite = ["sumeru", "fontaine", "natlan", "nodkrai", "snezhnaya"].includes(region) ? "weeklySentinel" : "weeklyGuardian";
  ENEMIES[boss.id] = {name: boss.name, hp: 1040 + (Number(boss.id.slice(1)) % 4) * 90,
    speed: 56, radius: 40, color: REGION_TINTS[region], boss: true, behavior: "boss", sprite,
    auraElement: Object.keys(ELEMENT_TINTS).find(element => (boss.attributes || "").includes(element)) || "",
    bossPattern: region, regionIds: boss.regionIds};
}

Object.assign(ENEMIES, REGIONAL_MOBS.specs);
const REGION_MONSTER_POOLS = REGIONAL_MOBS.pools;
const LAYOUTS = Object.fromEntries(Object.values(AREAS).flatMap(area =>
  area.scenes.map(scene => [scene.layout, makeSceneLayout(scene, FIELD)])));
const WEAPON_DROPS = Object.fromEntries(REGION_ORDER.map(id => [id, ["rail", "blade", "wrench"]]));
const EMPTY_LAYOUT = {cover: [], terrain: []};

const ROOM_TYPES = {
  entry: {name: "安全房", mark: "始", color: "#a9daca"},
  battle: {name: "战斗房", mark: "战", color: "#d3bba6"},
  shop: {name: "补给站", mark: "商", color: "#ffdb88"},
  cache: {name: "宝箱房", mark: "箱", color: "#ffd692"},
  event: {name: "随机事件", mark: "遇", color: "#cfb6ee"},
  elite: {name: "精英事件", mark: "险", color: "#f4a998"},
  boss: {name: "Boss", mark: "王", color: "#ff9eab"},
  extraction: {name: "撤离点", mark: "撤", color: "#a9edb9"}
};
