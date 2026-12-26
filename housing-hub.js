"use strict";

const HUB_STORAGE_KEY="frostline-teapot-v1";
const HUB_NPCS=[
  {id:"keeper",name:"青团",role:"洞天壶灵",function:"角色与洞天供给",x:368,y:174,h:50,color:"#adebd2",sprite:0,image:"hub-assets/keeper.png?v=hd1",
    greeting:"欢迎回到洞天。先选好出战角色，别忘了领取今天的洞天供给。"},
  {id:"forge",name:"砚伯",role:"璃月锻匠",function:"选择武器",x:216,y:166,h:59,color:"#f2c084",sprite:1,image:"hub-assets/forge.png?v=hd56",
    greeting:"兵刃合手，出门历练才有底气。来看看要带哪一把武器。"},
  {id:"adventure",name:"岚舟",role:"冒险家协会",function:"出发与委托",x:780,y:169,h:58,color:"#81e4c4",sprite:2,image:"hub-assets/adventure.png?v=hd56",
    greeting:"提瓦特各地的冒险委托已整理好，挑选目的地之后便可启程。"},
  {id:"companion",name:"紫苑",role:"旅伴联络员",function:"伙伴与配装",x:586,y:180,h:55,color:"#dec5ff",sprite:3,image:"hub-assets/companion.png?v=hd56",
    greeting:"要不要邀请一位旅伴？我可以帮你安排随行武器和技能释放方式。"},
  {id:"kitchen",name:"小满",role:"万民堂学徒",function:"烹饪备战",x:177,y:252,h:55,color:"#f4ba85",sprite:4,image:"hub-assets/kitchen.png?v=hd56",
    greeting:"热腾腾的料理已经准备好了，掌握火候能让备战效果更好。"},
  {id:"garden",name:"苗苗",role:"化城郭巡林员",function:"种植与收获",x:159,y:336,h:53,color:"#b7dfa0",sprite:5,image:"hub-assets/garden.png?v=hd56",
    greeting:"洞天的土地很肥沃，播下一粒种子，过一会儿就能收获料理材料。"},
  {id:"trainer",name:"鹤鸣",role:"千岩军教官",function:"实战训练",x:790,y:268,h:61,color:"#f2d2a0",sprite:6,image:"hub-assets/trainer.png?v=hd56",
    greeting:"实战要会闪避、找破绽，也要懂得与伙伴配合。挑一项训练试试看。"},
  {id:"merchant",name:"织锦",role:"璃月行商",function:"家具与物资",x:237,y:420,h:56,color:"#f2c58f",sprite:7,image:"hub-assets/merchant.png?v=hd56",
    greeting:"闲来布置庭院也是修行。喜欢哪件家具，我便替你安置好。"},
  {id:"relic",name:"琢玉",role:"遗迹鉴藏师",function:"圣遗物与秘境",x:400,y:273,h:62,color:"#ffdb9a",sprite:7,image:"hub-assets/zhuoyu.png",
    greeting:"各地遗迹中都有值得研究的遗珍。配置套装、强化词条，再去挑战更深的秘境。"},
  {id:"fish",name:"阿池",role:"钓鱼协会钓友",function:"池畔垂钓",x:679,y:416,h:56,color:"#9fd8ef",sprite:8,image:"hub-assets/fish.png?v=hd56",
    greeting:"水面有动静时别着急，等浮漂落进合适的区间再收线。"}
];
const HUB_NPC_BY_ID=new Map(HUB_NPCS.map(npc=>[npc.id,npc]));
const HUB_PORTAL = {x: 478, y: 124, r: 34};
const HUB_DUMMY_POS = {x: 848, y: 294};
const HUB_NPC_QUIPS = {
  keeper: ["今天也要元气满满地出发呀！", "别忘了领每日洞天供给哦～", "新解锁的命星都在闪闪发光呢！"],
  forge: ["好刃还需好炉，局内多留心淬火锻炉！", "精五的兵刃手感完全不一样。", "试试右侧演武场的木桩吧！"],
  adventure: ["北门传送阵已就绪，步入即可出征！", "今天想挑战哪片区域的周本首领？", "记得看看每日委托的宝钱奖励。"],
  companion: ["靠谱的旅伴能帮你破盾和回血哦。", "想邀请谁陪你一起下本？", "随时可以调整伙伴自动施法策略。"],
  kitchen: ["刚出锅的仙跳墙，趁热带着吧！", "完美火候说不定能出角色特色料理！", "456道美食图鉴等你慢慢点亮～"],
  garden: ["今天的香草和小麦长势正好！", "多采些食材给小满做大餐吧。", "泥土里都是阳光的味道。"],
  trainer: ["右侧木桩可以直接砍，顺手试试招！", "首领战记得看清预警再闪避。", "67位首领都能在我这里单挑练习！"],
  merchant: ["挑件雅致的摆设装点云庭吧。", "洞天宝钱留着换补给包也很划算。", "欢迎光临织锦小铺～"],
  relic: ["局内按 B 就能随时自由搭配圣遗物。", "凑出两件套与四件套会有质变！", "秘境里常藏着高星极品遗珍。"],
  fish: ["嘘——大鱼快咬钩了…", "浮漂落进绿区正中就是完美收线！", "刚钓上来的鲜鱼正好交给小满。"]
};
const HUB_STROLLER_QUIPS = [
  "云庭的微风真舒服…", "随时准备出战！", "下一局要不要带我一起？",
  "刚才演武场的招式很有意思。", "闻到小满那边的饭香了！"
];
const HUB_HERO_EASTER_QUIPS = {
  "胡桃": ["哟！钟离又把账单寄到往生堂了吗？", "小满的菜好香，今天给幽灵也留一份～", "木桩烧焦了可别找本堂主赔哦！"],
  "雷电将军": ["小满今日可做了团子牛奶？", "演武场的木桩，尚且接不住我一刀。", "此间云庭，倒有几分永恒之意。"],
  "那维莱特": ["东南池塘的水质清冽甘甜，值得一品。", "若有秘境审判之责，随时唤我同行。", "雨后的云庭空气最为舒朗。"],
  "阿蕾奇诺": ["壁炉之家的规矩，从不给敌人留第二次机会。", "想试招？右侧木桩随时奉陪。", "今日的秘境因子，倒是有些意思。"],
  "丝柯克": ["深渊之外的庭院，比想象中更宁静。", "剑术的精进，在于每一次极限闪避。", "准备好直面周本首领了吗？"],
  "玛薇卡": ["纳塔的烈阳与这片云庭一样炽热！", "随时可以出发，去把首领烧个痛快！", "木桩的 DPS 纪录，该由我来刷新了！"],
  "流浪者": ["哼，别指望我会乖乖待在原地等你。", "要出发就快点，别浪费时间。", "这壶里的风，倒是比须弥城凉快些。"],
  "神里绫华": ["社奉行的事务暂且放一放，陪你去历练吧。", "庭院里的樱花与稻妻一样雅致。", "剑意如霜，随时可以启程。"],
  "刻晴": ["效率第一！挑好圣遗物我们就立刻出发。", "耽搁太久可不是璃月人的风格。", "演武木桩是个检验配装的好地方。"],
  "达达利亚": ["哈哈！终于等到你了，快带我去打周本首领！", "和强者交手才是最大的乐趣！", "鹤鸣那里的 67 位首领，我都想挨个打一遍！"],
  "木偶": ["机关校准确认完毕，随时可以投入实战。", "砚伯的锻炉工艺，勉强入眼。", "下一场战斗的数据，交给我来记录。"],
  "克洛琳德": ["决斗代理人的枪刃已擦拭完毕。", "注意敌人的攻击预警，一击制胜。", "需要破盾支援时，尽管切换我上场。"],
  "芙宁娜": ["哼哼，有本大明星坐镇，这局必胜无疑！", "小满！今天有准备精致的小蛋糕吗？", "观众们都在期待一场华丽的演出呢！"],
  "纳西妲": ["知识与祝福的组合，能绽放出意想不到的力量哦。", "池塘里的锦鲤今天心情很不错呢～", "慢慢挑选适合自己的圣遗物吧。"]
};

function isSafeStrollerPoint(x, y, others = []) {
  for (const npc of HUB_NPCS) {
    if (Math.hypot(x - npc.x, y - npc.y) < 82) return false;
  }
  if (Math.hypot(x - HUB_DUMMY_POS.x, y - HUB_DUMMY_POS.y) < 86) return false;
  if (Math.hypot(x - HUB_PORTAL.x, y - HUB_PORTAL.y) < 88) return false;
  for (const o of others) {
    if (Math.hypot(x - o.x, y - o.y) < 68) return false;
  }
  return true;
}

function pickSafeStrollerTarget(st, allStrollers) {
  const others = (allStrollers || []).filter(o => o !== st);
  for (let tries = 0; tries < 18; tries++) {
    const tx = 285 + Math.random() * 395;
    const ty = 215 + Math.random() * 195;
    if (isSafeStrollerPoint(tx, ty, others)) return {tx, ty};
  }
  return {tx: 480 + (Math.random() - 0.5) * 140, ty: 325 + (Math.random() - 0.5) * 70};
}

function initHubLivingState(state) {
  if (!state.hub) return;
  state.hub.dummy = state.hub.dummy || {x: HUB_DUMMY_POS.x, y: HUB_DUMMY_POS.y, shake: 0, flash: 0, hits: [], popups: [], lastDmg: 0, lastHitAt: -10, atkCd: 0};
  if (!Array.isArray(state.hub.dummy.popups)) state.hub.dummy.popups = [];
  state.hub.portalCd = state.hub.portalCd || 0;
  // Pick 3 strolling off-duty Main-C heroes (preferring iconic / constellation-unlocked heroes)
  const activeName = selectedPortrait?.[0] || "";
  const preferred = ["那维莱特", "雷电将军", "阿蕾奇诺", "丝柯克", "玛薇卡", "胡桃", "流浪者", "刻晴", "达达利亚", "木偶", "克洛琳德", "神里绫华"];
  const pool = (typeof PORTRAIT_FILES !== "undefined" ? PORTRAIT_FILES : [])
    .filter(e => e[0] !== activeName);
  pool.sort((a, b) => {
    const ca = typeof heroConstellationLevel === "function" ? heroConstellationLevel(a[0]) : 0;
    const cb = typeof heroConstellationLevel === "function" ? heroConstellationLevel(b[0]) : 0;
    const pa = preferred.includes(a[0]) ? 1 : 0, pb = preferred.includes(b[0]) ? 1 : 0;
    return (cb - ca) || (pb - pa) || (Math.random() - 0.5);
  });
  const spots = [{x: 328, y: 342}, {x: 610, y: 292}, {x: 492, y: 368}];
  state.hub.strollers = pool.slice(0, 3).map((entry, idx) => {
    if (typeof loadAvatar === "function") loadAvatar(entry[1]);
    const quipPool = HUB_HERO_EASTER_QUIPS[entry[0]] || HUB_STROLLER_QUIPS;
    return {
      entry,
      name: entry[0],
      appearance: entry[1],
      x: spots[idx].x,
      y: spots[idx].y,
      tx: spots[idx].x,
      ty: spots[idx].y,
      wait: 1.5 + idx * 1.4,
      flip: idx % 2 === 1,
      walking: false,
      stride: idx * 2,
      quip: quipPool[idx % quipPool.length],
      quipUntil: 0
    };
  });
}

function nearestHubStroller(state, limit = 56) {
  const list = state.hub?.strollers || [];
  let best = null;
  for (const st of list) {
    const d = distance(state.player, st);
    if (d < limit) { best = st; limit = d; }
  }
  return best;
}

function hubClosestInteractable(state) {
  if (!state || state.mode !== "hub") return null;
  const candidates = [];
  const npc = nearestHubNpc(state);
  if (npc) candidates.push({kind: "npc", target: npc, dist: distance(state.player, npc)});
  const st = nearestHubStroller(state);
  if (st) candidates.push({kind: "stroller", target: st, dist: distance(state.player, st)});
  const pd = distance(state.player, HUB_PORTAL);
  if (pd < 62) candidates.push({kind: "portal", target: HUB_PORTAL, dist: pd});
  if (!candidates.length) return null;
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0];
}

function swapToHubStroller(state, stroller) {
  if (!stroller?.entry) return;
  selectedPortrait = stroller.entry;
  // Sync hero kit, weapon kind, element & pixel avatar immediately in the courtyard!
  if (typeof newRun === "function") {
    const fresh = newRun("scout", selectedPortrait);
    state.role = fresh.role;
    state.weaponKind = fresh.weaponKind;
    state.player.gallery = fresh.player.gallery;
    state.player.special = fresh.player.special;
    state.player.primary = fresh.player.primary;
    state.player.weapon = fresh.player.weapon;
    state.player.maxHp = fresh.player.maxHp;
    state.player.hp = fresh.player.maxHp;
  }
  state.player.appearance = selectedPortrait[1];
  if (typeof syncPlayerAvatar === "function") syncPlayerAvatar();
  else if (typeof loadAvatar === "function") loadAvatar(selectedPortrait[1]);
  if (typeof initRunBackpack === "function") initRunBackpack(state);
  refreshHubLoadout(state);
  initHubLivingState(state);
  const elColor = (typeof ROSTER_COLORS !== "undefined" && ROSTER_COLORS[state.role?.galleryKit?.element]) || "#ffe596";
  effect(state, "roster-ring", state.player.x, state.player.y, elColor, {radius: 42, life: 0.45});
  sound(state, "ui-confirm");
  say(`已切换出战角色：${selectedPortrait[0]}！`);
  updateHUD();
}

function hitHubTrainingDummy(state, kind = "normal") {
  const dummy = state.hub?.dummy;
  if (!dummy) return;
  const p = state.player;
  p.angle = directionTo(p, dummy);
  const motion = kind === "skill" ? "rosterRaise" : kind === "charged" ? "rosterBeam" : "swing";
  if (typeof playAvatarMotion === "function") playAvatarMotion(p, motion, p.angle);
  const wSpec = WEAPONS[p.weapon] || {shot: 42};
  const cMult = typeof talentAndConstellationMult === "function" ? talentAndConstellationMult(state, kind) : 1;
  const kindMult = kind === "skill" ? 1.85 : kind === "charged" ? 2.15 : 1.0;
  const crit = Math.random() < 0.35;
  const dmg = Math.max(8, Math.round((wSpec.shot || 42) * kindMult * cMult * (crit ? 1.65 : 1) * (0.94 + Math.random() * 0.12)));
  dummy.shake = 0.34;
  dummy.flash = 0.16;
  dummy.lastDmg = dmg;
  dummy.lastHitAt = state.time;
  dummy.hits.push({t: state.time, dmg});
  const elColor = (typeof ROSTER_COLORS !== "undefined" && ROSTER_COLORS[state.role?.galleryKit?.element]) || "#ffe596";
  effect(state, kind === "charged" ? "scan-beam" : "roster-ring",
    kind === "charged" ? p.x : dummy.x, kind === "charged" ? p.y - 6 : dummy.y - 16,
    elColor, kind === "charged" ? {toX: dummy.x, toY: dummy.y - 16, life: 0.24} : {radius: kind === "skill" ? 44 : 30, life: 0.28});
  if (!Array.isArray(dummy.popups)) dummy.popups = [];
  dummy.popups.push({
    x: dummy.x + (Math.random() - 0.5) * 24,
    y: dummy.y - 34,
    vy: crit ? -56 : -44,
    dmg,
    crit,
    color: crit ? "#ffe678" : elColor,
    life: 0.95,
    maxLife: 0.95
  });
  if (dummy.popups.length > 14) dummy.popups.shift();
  const liveDps = Math.round(dummy.hits.reduce((s, h) => s + h.dmg, 0) / 3);
  if (typeof hubProfile !== "undefined" && liveDps > (hubProfile.bestDummyDps || 0) && dummy.hits.length >= 3) {
    hubProfile.bestDummyDps = liveDps;
    saveHubProfile();
    if (typeof say === "function") say(`★ 新纪录！演武木桩 3秒 DPS：${liveDps}`);
  }
  sound(state, "attack", {point: dummy, source: "player", element: state.role?.galleryKit?.element || "physical"});
}
const HUB_MAP_LABELS={keeper:"壶灵管家",forge:"武器",adventure:"出征",companion:"旅伴",
  kitchen:"烹饪",garden:"园圃",trainer:"训练",merchant:"行商",fish:"垂钓",relic:"遗珍"};
const HUB_ITEMS={wheat:"小麦",herb:"香草",fish:"鱼肉"};
const HUB_RECIPES={
  roast:{name:"香草烤鱼",cost:{fish:1,herb:1},detail:"首站主角攻击提高 6% / 完美 8%。",kind:"attack"},
  tea:{name:"清心茶饭",cost:{wheat:1,herb:2},detail:"本局生命上限增加 10 / 完美 14 点。",kind:"armor"},
  bento:{name:"冒险家便当",cost:{wheat:2,fish:1},detail:"出发大招充能增加 18 / 完美 25 点。",kind:"charge"}
};
const HUB_DECOR={
  lantern:{name:"玉穗灯架",price:18,detail:"暖光点缀庭院东侧。"},
  tea:{name:"栖云茶桌",price:28,detail:"增添一处小巧的歇息角。"},
  flower:{name:"青瓷花台",price:22,detail:"摆放粉花与青叶装饰庭院。"}
};
const HUB_PERMANENT_PLANTS={
  qingxin:{name:"清心灵兰",price:26,detail:"永久生效：每次出征主角生命上限 +10。"},
  jueyun:{name:"炽焰绝云椒",price:32,detail:"永久生效：每次出征主角暴击率 +5%。"},
  dandelion:{name:"轻风蒲公英",price:28,detail:"永久生效：每次出征主角移动速度 +6%。"}
};
const HUB_COMMISSIONS=[
  {id:"first",name:"初入江湖",description:"累计击败 5 名历练敌人",stat:"kills",goal:5,reward:12},
  {id:"leader",name:"挑战强敌",description:"累计击败 1 名首领",stat:"bosses",goal:1,reward:25},
  {id:"cook",name:"洞天炊烟",description:"完成 2 次烹饪",stat:"cooked",goal:2,reward:10},
  {id:"fish",name:"垂钓闲趣",description:"成功收线 3 次",stat:"caught",goal:3,reward:12},
  {id:"garden",name:"青苗丰收",description:"采收园圃 2 次",stat:"harvests",goal:2,reward:10}
];
const HUB_COVER=[
  {x:52,y:86,w:222,h:52},{x:286,y:86,w:54,h:42},{x:341,y:86,w:278,h:47},
  {x:621,y:86,w:93,h:59},{x:729,y:86,w:179,h:53},
  {x:52,y:149,w:86,h:119},{x:52,y:269,w:82,h:83},{x:52,y:367,w:141,h:116},
  {x:811,y:178,w:97,h:126},{x:800,y:306,w:108,h:48},
  {x:739,y:354,w:169,h:164},{x:700,y:445,w:39,h:73},
  {x:52,y:481,w:350,h:37},{x:560,y:485,w:348,h:33},
  {x:267,y:421,w:70,h:63},{x:577,y:454,w:73,h:30}
];
const HUB_FURNITURE={x:606,y:401};
const hubLandscape=new Image();
hubLandscape.src="hub-assets/cloud-courtyard.png";
const hubNpcAtlas=new Image();
hubNpcAtlas.src="hub-assets/courtyard-npcs.png";
const hubNpcImages=new Map(HUB_NPCS.filter(npc=>npc.image).map(npc=>{
  const image=new Image();
  image.src=npc.image;
  return [npc.id,image];
}));
const hubNpcSprites=new Map();

function hubNpcSprite(npc) {
  if(hubNpcSprites.has(npc.id)) return hubNpcSprites.get(npc.id);
  const portrait=hubNpcImages.get(npc.id);
  if(!portrait?.complete||!portrait.naturalWidth) return null;
  const sprite=document.createElement("canvas");
  sprite.width=sprite.height=128;
  const context=sprite.getContext("2d");
  context.imageSmoothingEnabled=true;
  context.imageSmoothingQuality="high";
  context.drawImage(portrait,0,0,128,128);
  hubNpcSprites.set(npc.id,sprite);
  return sprite;
}
let hubTimingSession=null;

function loadHubProfile() {
  const fresh={coins:38,items:{wheat:3,herb:3,fish:1},gardenReadyAt:0,meal:null,
    decor:null,owned:[],plants:[],claimed:[],daily:"",hero:null,weapon:null,settledAdventures:[],
    bestDummyDps:0,defeatedWeeklyBosses:[],fastestClearSec:0,bestBossRushSec:0,
    stats:{kills:0,bosses:0,adventures:0,cooked:0,caught:0,harvests:0}};
  try {
    const saved=JSON.parse(localStorage.getItem(HUB_STORAGE_KEY));
    if (!saved) return fresh;
    const count=(value,fallback)=>Number.isFinite(value)?Math.max(0,Math.min(999999,Math.floor(value))):fallback;
    fresh.coins=count(saved.coins,fresh.coins);
    fresh.bestDummyDps=count(saved.bestDummyDps,0);
    fresh.fastestClearSec=count(saved.fastestClearSec,0);
    fresh.bestBossRushSec=count(saved.bestBossRushSec,0);
    fresh.plants=Array.isArray(saved.plants)?[...new Set(saved.plants.filter(id=>HUB_PERMANENT_PLANTS[id]))]:[];
    fresh.defeatedWeeklyBosses=Array.isArray(saved.defeatedWeeklyBosses)?[...new Set(saved.defeatedWeeklyBosses.filter(x=>typeof x==="string"))]:[];
    for (const key of Object.keys(fresh.items)) fresh.items[key]=count(saved.items?.[key],fresh.items[key]);
    for (const key of Object.keys(fresh.stats)) fresh.stats[key]=count(saved.stats?.[key],0);
    fresh.gardenReadyAt=saved.gardenReadyAt===null?null:Number.isFinite(saved.gardenReadyAt)?Math.max(0,saved.gardenReadyAt):0;
    if (HUB_RECIPES[saved.meal?.id]) fresh.meal={id:saved.meal.id,perfect:saved.meal.perfect===true};
    fresh.owned=Array.isArray(saved.owned)?[...new Set(saved.owned.filter(id=>HUB_DECOR[id]))]:[];
    fresh.decor=fresh.owned.includes(saved.decor)?saved.decor:null;
    fresh.claimed=Array.isArray(saved.claimed)?[...new Set(saved.claimed.filter(id=>HUB_COMMISSIONS.some(q=>q.id===id)))]:[];
    fresh.daily=typeof saved.daily==="string"?saved.daily:"";
    fresh.settledAdventures=Array.isArray(saved.settledAdventures)?saved.settledAdventures.filter(id=>typeof id==="string").slice(-100):[];
    fresh.hero=typeof saved.hero==="string"?saved.hero:null;
    fresh.weapon=typeof saved.weapon==="string"?saved.weapon:null;
  } catch {}
  return fresh;
}

function saveHubProfile() {
  try {localStorage.setItem(HUB_STORAGE_KEY,JSON.stringify(hubProfile));} catch {}
}

function hubLayout() {
  const cover=HUB_COVER.map(rect=>({...rect}));
  for (const npc of HUB_NPCS) cover.push({x:npc.x-9,y:npc.y-7,w:18,h:14});
  if (hubProfile.decor) cover.push({x:HUB_FURNITURE.x-20,y:HUB_FURNITURE.y-14,w:40,h:20});
  return {cover,terrain:[]};
}

function prepareHub(state,arrival={x:480,y:453}) {
  state.mode="hub";
  state.hub={activeNpc:null,walk:null};
  state.layout=hubLayout();
  state.room=null;
  state.district=null;
  const point=findOpenPoint(state,arrival.x,arrival.y,state.player.radius+1);
  Object.assign(state.player,{x:point.x,y:point.y,vx:0,vy:0,angle:-Math.PI/2});
  state.audioStride=0;
  hubTimingSession=null;
  refreshHubLoadout(state);
}

function refreshHubLoadout(state) {
  const weapon=starterWeapon && canEquipWeapon(state,starterWeapon)?starterWeapon:state.role.weapon;
  state.player.primary=weapon;
  if (state.player.weapon!==weapon) setActiveWeapon(state,weapon);
  const partnerWeaponId=selectedPartner?partnerWeapon(selectedPartner,partnerSetup.weapons[selectedPartner.id]).id:null;
  if (!selectedPartner) state.partner=null;
  else if (state.partner?.entry.id===selectedPartner.id&&state.partner.weapon.id===partnerWeaponId) {
    state.partner.autoSkill=partnerSetup.auto;
    state.partner.autoBurst=partnerSetup.autoBurst;
  } else {
    state.partner=makePartner(selectedPartner,state.time,partnerSetup.weapons[selectedPartner.id],
      partnerSetup.auto,partnerSetup.autoBurst);
    positionPartner(state);
  }
  hubProfile.hero=selectedPortrait[0];
  hubProfile.weapon=starterWeapon||null;
  saveHubProfile();
}

function leaveHubPanel() {
  hubTimingSession=null;
  portraitDraft=null;
  partnerDraft=undefined;
  arsenalOpen=false;
  if (!run.hub) {resetRun();return;}
  run.mode="hub";
  run.hub.activeNpc=null;
  run.hub.walk=null;
  run.hub.portalCd=run.time+2.2;
  run.layout=hubLayout();
  refreshHubLoadout(run);
  initHubLivingState(run);
  clearInput();
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  lastView=null;
  updateView();
  updateHUD();
}

function nearestHubNpc(state,limit=63) {
  let best=null;
  for (const npc of HUB_NPCS) {
    const gap=distance(state.player,npc);
    if (gap<limit) {best=npc;limit=gap;}
  }
  return best;
}

function hubNpcAt(point) {
  return HUB_NPCS.find(npc=>Math.abs(point.x-npc.x)<43 &&
    point.y>npc.y-npc.h-30 && point.y<npc.y+22);
}

function openHubNpc(npc) {
  if (run.mode!=="hub" || !npc || distance(run.player,npc)>66) return;
  run.hub.walk=null;
  run.hub.activeNpc=npc.id;
  run.mode="route";
  sound(run,"ui-confirm");
  clearInput();
  lastView=null;
  updateView();
}

function walkToHubNpc(npc) {
  if (run.mode!=="hub" || !npc) return;
  if (distance(run.player,npc)<63) return openHubNpc(npc);
  const p=run.player;
  const approaches=[[0,31],[-32,0],[32,0],[0,-32],[-26,23],[26,23]]
    .map(([x,y])=>({x:npc.x+x,y:npc.y+y}))
    .filter(point=>openAt(run,point.x,point.y,p.radius+1))
    .sort((a,b)=>distance(p,a)-distance(p,b));
  for (const point of approaches) {
    const waypoints=mobVisible(run,p,point,p.radius)?[point]:mobRoute(run,p,point);
    if (!waypoints.length) continue;
    run.hub.walk={npc,waypoints};
    setText("objective","前往 "+npc.name+" · "+npc.function+"，可随时用方向键接管。");
    return;
  }
  say("沿庭院石路走近 "+npc.name+" 后按 E。");
}

function stepHousingHub(state,control,dt) {
  state.time+=dt;
  if (!state.hub.dummy || !state.hub.strollers) initHubLivingState(state);
  const p=state.player;
  if (Math.hypot(control.x,control.y)>.15 || control.dash) {
    if (state.hub.walk) {
      state.hub.walk=null;
      setText("objective","沿庭院自由移动，靠近 NPC 按 E 交谈。");
    }
  }
  const walk=state.hub.walk;
  let move=control;
  if (walk) {
    if (distance(p,walk.npc)<53) {
      openHubNpc(walk.npc);
      return;
    }
    while (walk.waypoints.length && distance(p,walk.waypoints[0])<11) walk.waypoints.shift();
    const next=walk.waypoints[0];
    if (next) {
      const gap=distance(p,next);
      move={...control,x:(next.x-p.x)/gap*.82,y:(next.y-p.y)/gap*.82};
    } else state.hub.walk=null;
  }
  stepPlayer(state,{...move,aim:{x:p.x,y:p.y,visible:false},fireTap:false,firing:false,
    core:false,skill:false,ultimate:false,heavy:false,heavyTap:false,swap:false},dt,false);
  stepPartner(state,dt,false);
  stepEffects(state,dt);
  if (typeof stepDamageNumbers === "function") stepDamageNumbers(state, dt);

  // 1. Update Training Dummy & allow live attack testing right in the Cloud Courtyard!
  const dummy = state.hub.dummy;
  if (dummy) {
    dummy.shake = Math.max(0, dummy.shake - dt);
    dummy.flash = Math.max(0, dummy.flash - dt);
    dummy.atkCd = Math.max(0, dummy.atkCd - dt);
    dummy.hits = dummy.hits.filter(h => state.time - h.t <= 3.0);
    if (Array.isArray(dummy.popups)) {
      for (const pop of dummy.popups) {
        pop.y += pop.vy * dt;
        pop.vy *= 0.94;
        pop.life -= dt;
      }
      dummy.popups = dummy.popups.filter(pop => pop.life > 0);
    }
    if (distance(p, dummy) < 235 && dummy.atkCd <= 0) {
      if (control.fireTap || control.firing) { dummy.atkCd = 0.30; hitHubTrainingDummy(state, "normal"); }
      else if (control.skill) { dummy.atkCd = 0.65; hitHubTrainingDummy(state, "skill"); }
      else if (control.heavyTap || control.heavy) { dummy.atkCd = 0.55; hitHubTrainingDummy(state, "charged"); }
    }
  }

  // 2. Update 3 strolling off-duty Main-C heroes in the plaza (avoiding NPCs!)
  for (const st of (state.hub.strollers || [])) {
    if (st.wait > 0) {
      st.wait -= dt;
      st.walking = false;
      if (st.wait <= 0) {
        const nextPt = pickSafeStrollerTarget(st, state.hub.strollers);
        st.tx = nextPt.tx;
        st.ty = nextPt.ty;
        if (Math.random() < 0.52) {
          const qPool = HUB_HERO_EASTER_QUIPS[st.name] || HUB_STROLLER_QUIPS;
          st.quip = qPool[Math.floor(Math.random() * qPool.length)];
          st.quipUntil = state.time + 3.8;
        }
      }
    } else {
      const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy);
      if (d < 6) {
        st.wait = 2.6 + Math.random() * 3.0;
        st.walking = false;
      } else {
        const sp = 38 * dt;
        st.x += (dx / d) * sp;
        st.y += (dy / d) * sp;
        st.flip = dx < 0;
        st.walking = true;
        st.stride += dt * 7;
      }
    }
  }

  // 3. North Archway glowing portal -> walk in to launch Expedition Picker!
  if (distance(p, HUB_PORTAL) < HUB_PORTAL.r && state.time > (state.hub.portalCd || 0)) {
    state.hub.portalCd = state.time + 2.5;
    state.hub.walk = null;
    state.hub.activeNpc = "adventure";
    state.mode = "route";
    sound(state, "ui-confirm");
    clearInput();
    showTravelPicker();
    return;
  }

  if (control.interact) {
    const focus = hubClosestInteractable(state);
    if (focus?.kind === "npc") { openHubNpc(focus.target); return; }
    if (focus?.kind === "stroller") { swapToHubStroller(state, focus.target); return; }
    if (focus?.kind === "portal") {
      state.hub.activeNpc = "adventure";
      state.mode = "route";
      showTravelPicker();
    }
  }
}

function hubAction(label,id,disabled=false) {
  return `<button type="button" class="action hub-action" data-action="${id}"${disabled?" disabled":""}>${label}</button>`;
}

function hubDialog(npc,body,buttons,title=null) {
  const portrait=npc.image?`<img class="hub-npc-portrait hub-npc-standalone" src="${npc.image}" alt="${npc.name}">`:
    `<span class="hub-npc-portrait" style="--npc-col:${npc.sprite%3};--npc-row:${Math.floor(npc.sprite/3)}"></span>`;
  const intro=`<div class="hub-talk">${portrait}
    <div><strong>${npc.name} · ${npc.role}</strong><p>${npc.greeting}</p></div></div>`;
  setView(dialog(title||npc.function,intro+body,buttons+action("返回庭院","hub-close",false),{accent:npc.color}),"hub-overlay");
}

function localHubDay() {
  const date=new Date();
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].join("-");
}

function hubMealText() {
  const meal=hubProfile.meal;
  return meal?HUB_RECIPES[meal.id].name+" · "+(meal.perfect?"完美":"普通"):"未准备料理";
}

function showHubNpcPanel(id) {
  const npc=HUB_NPC_BY_ID.get(id);
  if (!npc) return leaveHubPanel();
  switch (id) {
    case "keeper":
      hubDialog(npc,`<p class="hub-wallet">洞天宝钱 <b>${hubProfile.coins}</b> · 当前出战 ${selectedPortrait[0]} · 木桩最高 DPS <b>${hubProfile.bestDummyDps || 0}</b></p>`,
        action("选择出战角色","open-portraits")+action("云庭荣誉殿堂","hub-honor",false)+action("圣遗物仓库","hub-relic-hero",false)+
        hubAction(hubProfile.daily===localHubDay()?"今日供给已领取":"领取今日供给 +12","hub-supply",hubProfile.daily===localHubDay()));
      break;
    case "forge":
      hubDialog(npc,`<p>当前云庭试手武器：<b>${WEAPONS[starterWeapon||run.role.weapon].name}</b>（可在东侧演武木桩测试手感；正式出征按肉鸽规则从 1★ 基础武器起步，于地牢内随机拾取并精炼至精五）。</p>`,
        action("选择试手武器","open-arsenal")+action("圣遗物强化","hub-relic-equip",false));
      break;
    case "adventure": {
      const saved=getAdventureCheckpoint();
      hubDialog(npc,`<p>历练击败敌人 ${hubProfile.stats.kills} · 首领 ${hubProfile.stats.bosses} · 历练通关 ${hubProfile.stats.adventures}</p>${saved?`<p class="resume-note">${saved.backup?"上一份有效存档":"上次历练"} · ${adventureCheckpointText(saved)}</p>`:""}${endlessUnlocked()?`<p>无尽挑战最高纪录 ${career.endlessRecord} 波</p>`:""}`,
        (saved?action("继续上次历练","adventure-resume"):"")+action("选择历练地区","hub-travel",!saved)+action("纯粹试炼 · 8连周本","hub-boss-rush",false)+(endlessUnlocked()?action("无尽挑战","endless-start",false):"")+action("云庭荣誉殿堂","hub-honor",false)+action("查看洞天委托","hub-commissions",false)+action("圣遗物秘境","hub-relic-domain",false));
      break;
    }
    case "companion":
      hubDialog(npc,`<p>当前随行 ${selectedPartner?selectedPartner.name:"独自出发"}</p>`,
        action("邀请伙伴","open-partners")+hubAction("伙伴武器与配装","open-partner-arsenal",!selectedPartner)+
        hubAction("伙伴圣遗物","hub-relic-partner",!selectedPartner));
      break;
    case "relic":
      hubDialog(npc,`<p>已收藏 ${relicProfile.seen.length}/309 件 · 仓库 ${relicProfile.items.length} 件 · 遗尘 ${relicProfile.dust} · 精铸印 ${relicProfile.seals}</p>`,
        action("装备与强化","hub-relic-equip")+action("全套装图鉴","hub-relic-catalog",false)+action("地区秘境","hub-relic-domain",false));
      break;
    case "trainer":
      hubDialog(npc,"<p>基础操作、元素反应、首领实战和地形互动训练均可反复挑战。</p>",action("进入训练菜单","open-practice"));
      break;
    case "kitchen": showHubCooking();break;
    case "garden": showHubGarden();break;
    case "fish":
      hubDialog(npc,`<p>鱼肉储量 ${hubProfile.items.fish} · 成功垂钓 ${hubProfile.stats.caught} 次</p>`,
        action("抛竿钓鱼","hub-fish"),"池畔垂钓");
      break;
    case "merchant": showHubMarket();break;
  }
}

function hubIngredientText(cost) {
  return Object.entries(cost).map(([item,count])=>HUB_ITEMS[item]+" "+count).join(" · ");
}

function hasHubIngredients(cost) {
  return Object.entries(cost).every(([id,count])=>hubProfile.items[id]>=count);
}

const HUB_FOOD_RECIPES = [
  {key:"egg", dishName:"提瓦特煎蛋", fallbackId:"002", cost:{wheat:1}, note:"复活类 · 装入快捷栏可自动触发濒死复活"},
  {key:"chicken", dishName:"甜甜花酿鸡", fallbackId:"001", cost:{wheat:1,herb:1}, note:"恢复类 · 高额瞬回生命"},
  {key:"adeptus", dishName:"仙跳墙", fallbackId:"196", cost:{wheat:1,herb:1,fish:1}, note:"5★ 攻击类 · 强力增攻与暴击增益"},
  {key:"crab", dishName:"黄金蟹", fallbackId:"201", cost:{herb:1,fish:1}, note:"防御类 · 提升减伤与护盾强效"},
  {key:"adv", dishName:"北地烟熏鸡", fallbackId:"247", cost:{wheat:1,herb:1}, note:"冒险类 · 提升移速与闪避手感"}
];

function hubFoodSpec(recipe) {
  return (typeof FOOD_BY_NAME !== "undefined" && FOOD_BY_NAME.get(recipe.dishName))
    || (typeof FOOD_BY_ID !== "undefined" && FOOD_BY_ID.get(recipe.fallbackId))
    || null;
}

function showHubCooking() {
  const npc=HUB_NPC_BY_ID.get("kitchen");
  const heroName = selectedPortrait?.[0] || "";
  const heroSpec = typeof FOOD_BY_HERO !== "undefined" ? FOOD_BY_HERO.get(heroName) : null;
  const recipes=HUB_FOOD_RECIPES.map(recipe=>{
    const sp = hubFoodSpec(recipe);
    return `<div class="hub-list-row">
      <div style="display:flex;gap:8px;align-items:center">
        ${sp ? `<img class="food-icon" src="${sp.img}" alt="${sp.name}">` : ""}
        <div><strong>${sp?.name || recipe.dishName}</strong><small>${hubIngredientText(recipe.cost)} · ${recipe.note}</small></div>
      </div>
      ${hubAction("烹饪","hub-cook-"+recipe.key,!hasHubIngredients(recipe.cost))}
    </div>`;
  }).join("");
  const discCount = typeof foodProfile !== "undefined" ? foodProfile.discovered.length : 0;
  const totalCount = typeof FOOD_DATA !== "undefined" ? FOOD_DATA.length : 456;
  const pantryTxt = typeof pantrySummaryText === "function" ? pantrySummaryText() : hubMealText();
  hubDialog(npc,`<p class="hub-wallet">小麦 ${hubProfile.items.wheat} · 香草 ${hubProfile.items.herb} · 鱼肉 ${hubProfile.items.fish}</p>
    <p>出征行囊口粮（最多 3 份）：<b>${pantryTxt}</b></p>
    ${heroSpec ? `<p style="color:#ffe49c;font-size:11px">★ 完美火候有概率触发 ${heroName} 专属特色料理【${heroSpec.name}】！</p>` : ""}
    <div class="hub-list">${recipes}</div>`,
    action(`提瓦特美食图鉴 (${discCount}/${totalCount})`, "hub-food-codex", false), "烹饪料理");
}

function gardenState() {
  const ready=hubProfile.gardenReadyAt;
  if (ready===null) return {label:"园圃空闲 · 播种需小麦 1",empty:true};
  const seconds=Math.max(0,Math.ceil((ready-Date.now())/1000));
  return seconds?{label:"作物生长中 · "+seconds+" 秒",seconds}:{label:"作物已成熟 · 可采收",ripe:true};
}

function showHubGarden() {
  const state=gardenState();
  const plantsHtml = Object.entries(HUB_PERMANENT_PLANTS).map(([pid, p]) => {
    const planted = (hubProfile.plants || []).includes(pid);
    return `<div class="hub-list-row">
      <div><strong>${planted ? "✦ " : ""}${p.name}</strong><small>${p.detail}</small></div>
      ${hubAction(planted ? "已常驻生效" : `培育 (${p.price}宝钱)`, "hub-plant-perm-" + pid, planted || hubProfile.coins < p.price)}
    </div>`;
  }).join("");
  hubDialog(HUB_NPC_BY_ID.get("garden"),`<div class="hub-garden-graphic"><i></i><i></i><i></i><i></i><i></i></div>
    <p id="hub-garden-status" class="hub-wallet">${state.label} · 洞天宝钱 <b>${hubProfile.coins}</b></p><p>采收获得小麦 2、香草 3、洞天宝钱 3。播种后约 45 秒成熟。</p>
    <h4 class="honor-section-title">永久洞天灵植（对标花园常驻天赋）</h4>
    <div class="hub-list">${plantsHtml}</div>`,
    `<button type="button" class="action primary" id="hub-garden-action" data-action="${state.empty?"hub-plant":"hub-harvest"}"${state.empty&&hubProfile.items.wheat>0||state.ripe?"":" disabled"}>${state.empty?"播种":state.ripe?"采收":"生长中"}</button>`,"洞天园圃");
}

function showHubMarket() {
  const list=Object.entries(HUB_DECOR).map(([id,item])=>{
    const owned=hubProfile.owned.includes(id),active=hubProfile.decor===id;
    return `<div class="hub-list-row"><div><strong>${item.name}</strong><small>${item.detail}</small></div>
      ${hubAction(active?"摆放中":owned?"摆放":"购买 "+item.price,"hub-decor-"+id,active||!owned&&hubProfile.coins<item.price)}</div>`;
  }).join("");
  hubDialog(HUB_NPC_BY_ID.get("merchant"),`<p class="hub-wallet">洞天宝钱 <b>${hubProfile.coins}</b> · 小麦 ${hubProfile.items.wheat} · 香草 ${hubProfile.items.herb} · 鱼肉 ${hubProfile.items.fish}</p>
    <div class="hub-list">${list}</div>`+
    hubAction("清空摆设","hub-decor-none",!hubProfile.decor)+hubAction("补给包 · 8 宝钱","hub-buy-food",hubProfile.coins<8),"家具与物资");
}

function showHubCommissions() {
  const list=HUB_COMMISSIONS.map(q=>{
    const progress=Math.min(hubProfile.stats[q.stat],q.goal),claimed=hubProfile.claimed.includes(q.id);
    return `<div class="hub-list-row"><div><strong>${q.name}</strong><small>${q.description} · ${progress}/${q.goal}</small>
      <div class="hub-progress"><i style="width:${progress/q.goal*100}%"></i></div></div>
      ${hubAction(claimed?"已完成":"领取 "+q.reward,"hub-claim-"+q.id,claimed||progress<q.goal)}</div>`;
  }).join("");
  hubDialog(HUB_NPC_BY_ID.get("adventure"),`<p class="hub-wallet">洞天宝钱 <b>${hubProfile.coins}</b></p><div class="hub-list">${list}</div>`,"","洞天委托");
}

function startHubTiming(type,id=null) {
  const foodRecipe = type === "cook" ? HUB_FOOD_RECIPES.find(r => r.key === id) : null;
  if (type==="cook" && (!foodRecipe||!hasHubIngredients(foodRecipe.cost))) return;
  hubTimingSession={type,id,start:performance.now(),target:type==="fish"?[.47,.69]:[.39,.68]};
  const npc=HUB_NPC_BY_ID.get(type==="fish"?"fish":"kitchen");
  const title=type==="fish"?"把握收线时机":"把握烹饪火候";
  const [low,high]=hubTimingSession.target;
  hubDialog(npc,`<p>${type==="fish"?"浮漂落入绿色区间时收线，正中心为完美收获。":"火候指针进入绿色区间时起锅，完美料理提供更强增益。"}</p>
    <div class="hub-timing" role="img" aria-label="时机判定条">
      <div class="hub-timing-track"><i class="hub-timing-zone" style="left:${low*100}%;width:${(high-low)*100}%"></i><i id="hub-timing-marker"></i></div>
    </div><p id="hub-timing-hint">等待合适时机</p>`,
    action(type==="fish"?"收线":"起锅","hub-timing-stop"),title);
}

function hubTimingPosition(now=performance.now()) {
  return 1-Math.abs(((now-hubTimingSession.start)/1050)%2-1);
}

function finishHubTiming() {
  const session=hubTimingSession;
  if (!session) return;
  const position=hubTimingPosition(),[low,high]=session.target;
  const success=position>=low&&position<=high;
  const perfect=success&&Math.abs(position-(low+high)/2)<(high-low)*.32;
  hubTimingSession=null;
  if (session.type==="fish") {
    if (success) {
      hubProfile.items.fish+=perfect?2:1;
      hubProfile.coins+=perfect?3:1;
      hubProfile.stats.caught++;
      sound(run,"pickup-coin");
    }
    saveHubProfile();
    hubDialog(HUB_NPC_BY_ID.get("fish"),
      `<div class="hub-result"><strong>${perfect?"完美收线":success?"钓鱼成功":"鱼儿脱钩"}</strong><p>${success?"鱼肉 +"+(perfect?2:1)+" · 洞天宝钱 +"+(perfect?3:1):"下一竿再试试。"}</p></div>`,
      action("再钓一竿","hub-fish"),"垂钓结果");
  } else {
    const recipe=HUB_FOOD_RECIPES.find(r=>r.key===session.id);
    if (!recipe||!hasHubIngredients(recipe.cost)) return showHubCooking();
    for (const [id,amount] of Object.entries(recipe.cost)) hubProfile.items[id]-=amount;
    hubProfile.stats.cooked++;
    const baseSpec = hubFoodSpec(recipe);
    const heroName = selectedPortrait?.[0] || "";
    const heroSpecialty = perfect && typeof FOOD_BY_HERO !== "undefined" ? FOOD_BY_HERO.get(heroName) : null;
    const made = heroSpecialty || baseSpec;
    if (made && typeof addPantryFood === "function") addPantryFood(made.id);
    saveHubProfile();
    sound(run,"pickup-heal");
    hubDialog(HUB_NPC_BY_ID.get("kitchen"),
      `<div class="hub-result">${made ? `<img class="food-icon" src="${made.img}" style="width:56px;height:56px;margin-bottom:6px">` : ""}
      <strong>${heroSpecialty ? `★ 完美火候 · 触发 ${heroName} 特色料理！` : perfect ? "完美料理完成！" : "料理完成"}</strong>
      <p>${made?.name || recipe.dishName} 已收入出征口粮（${typeof pantrySummaryText === "function" ? pantrySummaryText() : ""}）</p></div>`,
      action("继续烹饪","hub-home"),"料理结果");
  }
}

function showHubHonorHall() {
  const weeklyList = (typeof GI_ENEMY_REGION_DATA !== "undefined" && GI_ENEMY_REGION_DATA.weeklyBosses) || [];
  const defeatedSet = new Set(hubProfile.defeatedWeeklyBosses || []);
  const foodCount = typeof foodProfile !== "undefined" ? (foodProfile.discovered?.length || 0) : 0;
  const relicCount = typeof relicProfile !== "undefined" ? (relicProfile.seen?.length || 0) : 0;
  let totalStars = 0;
  if (typeof constellationProfile !== "undefined" && constellationProfile.heroes) {
    for (const v of Object.values(constellationProfile.heroes)) totalStars += Number(v) || 0;
  }
  const fastest = hubProfile.fastestClearSec > 0 && typeof formatTime === "function" ? formatTime(hubProfile.fastestClearSec) : "暂无";
  const rushBest = hubProfile.bestBossRushSec > 0 && typeof formatTime === "function" ? formatTime(hubProfile.bestBossRushSec) : "暂无";
  const plantCount = (hubProfile.plants || []).length;
  const badges = weeklyList.map(b => {
    const won = defeatedSet.has(b.name);
    return `<div class="honor-badge${won ? " lit" : ""}">
      <strong>${won ? "★" : "◇"} ${b.name}</strong>
      <small>${won ? "已击破 · 镀金徽章" : "未击破"}</small>
    </div>`;
  }).join("");
  const body = `
    <div class="honor-stats-grid">
      <div><strong>${hubProfile.bestDummyDps || 0}</strong><small>木桩最高 3s DPS</small></div>
      <div><strong>${hubProfile.stats.adventures || 0}</strong><small>累计通关次数</small></div>
      <div><strong>${fastest}</strong><small>最快历练通关</small></div>
      <div><strong>${rushBest}</strong><small>纯粹8连周本最佳</small></div>
    </div>
    <div class="honor-collections">
      <span>🍜 美食图鉴：<b>${foodCount}/456</b></span>
      <span>🏺 圣遗物：<b>${relicCount}/309</b></span>
      <span>✦ 命座星海：<b>${totalStars} 颗</b></span>
      <span>🌿 永久灵植：<b>${plantCount}/3</b></span>
    </div>
    <h4 class="honor-section-title">15 位周本首领镀金徽章墙（${defeatedSet.size} / ${weeklyList.length}）</h4>
    <div class="honor-boss-grid">${badges}</div>`;
  hubDialog(HUB_NPC_BY_ID.get("keeper"), body, action("返回上一页", "hub-home", false), "云庭荣誉殿堂 · 收藏与纪录");
}

function handleHubAction(id) {
  if (!run.hub||run.mode!=="route"||!id?.startsWith("hub-")) return false;
  if (id==="hub-honor") { showHubHonorHall(); return true; }
  if (id==="hub-boss-rush") { if (typeof startPureBossRush === "function") startPureBossRush(); return true; }
  if (id.startsWith("hub-plant-perm-")) {
    const pid = id.slice(15), spec = HUB_PERMANENT_PLANTS[pid];
    if (spec && !(hubProfile.plants || []).includes(pid) && hubProfile.coins >= spec.price) {
      hubProfile.coins -= spec.price;
      hubProfile.plants = [...(hubProfile.plants || []), pid];
      saveHubProfile();
      sound(run, "pickup-heal");
    }
    showHubGarden();
    return true;
  }
  if (id==="hub-relic-equip"||id==="hub-relic-hero") {relicUI.note="";showRelicPanel("equip","hero:"+selectedPortrait[0]);}
  else if (id==="hub-relic-partner"&&selectedPartner) {relicUI.note="";showRelicPanel("equip","partner:"+selectedPartner.id);}
  else if (id==="hub-relic-catalog") {relicUI.note="";showRelicPanel("catalog");}
  else if (id==="hub-relic-domain") {relicUI.note="";showRelicPanel("domain");}
  else if (id==="hub-food-codex") { if (typeof showFoodCodex === "function") showFoodCodex("all"); }
  else if (id==="hub-close") leaveHubPanel();
  else if (id==="hub-home") showHubNpcPanel(run.hub.activeNpc);
  else if (id==="hub-travel") showTravelPicker();
  else if (id==="hub-commissions") showHubCommissions();
  else if (id==="hub-supply") {
    if (hubProfile.daily!==localHubDay()) {
      hubProfile.daily=localHubDay();hubProfile.coins+=12;hubProfile.items.wheat++;hubProfile.items.herb++;
      saveHubProfile();sound(run,"pickup-coin");
    }
    showHubNpcPanel("keeper");
  } else if (id==="hub-plant") {
    if (hubProfile.gardenReadyAt===null&&hubProfile.items.wheat>0) {
      hubProfile.items.wheat--;hubProfile.gardenReadyAt=Date.now()+45000;saveHubProfile();
    }
    showHubGarden();
  } else if (id==="hub-harvest") {
    if (gardenState().ripe) {
      hubProfile.items.wheat+=2;hubProfile.items.herb+=3;hubProfile.coins+=3;hubProfile.stats.harvests++;
      hubProfile.gardenReadyAt=null;saveHubProfile();sound(run,"pickup-coin");
    }
    showHubGarden();
  } else if (id==="hub-fish") startHubTiming("fish");
  else if (id.startsWith("hub-cook-")) startHubTiming("cook",id.slice(9));
  else if (id==="hub-timing-stop") finishHubTiming();
  else if (id==="hub-buy-food") {
    if (hubProfile.coins>=8) {
      hubProfile.coins-=8;hubProfile.items.wheat+=2;hubProfile.items.herb++;hubProfile.items.fish++;
      saveHubProfile();sound(run,"pickup-coin");
    }
    showHubMarket();
  } else if (id.startsWith("hub-decor-")) {
    const key=id.slice(10),item=HUB_DECOR[key];
    if (key==="none") hubProfile.decor=null;
    else if (item) {
      if (!hubProfile.owned.includes(key)&&hubProfile.coins>=item.price) {
        hubProfile.coins-=item.price;hubProfile.owned.push(key);sound(run,"pickup-coin");
      }
      if (hubProfile.owned.includes(key)) hubProfile.decor=key;
    }
    run.layout=hubLayout();saveHubProfile();showHubMarket();
  } else if (id.startsWith("hub-claim-")) {
    const quest=HUB_COMMISSIONS.find(q=>q.id===id.slice(10));
    if (quest&&hubProfile.stats[quest.stat]>=quest.goal&&!hubProfile.claimed.includes(quest.id)) {
      hubProfile.claimed.push(quest.id);hubProfile.coins+=quest.reward;saveHubProfile();sound(run,"pickup-coin");
    }
    showHubCommissions();
  } else return false;
  return true;
}

function applyHubMeal(state) {
  // Apply permanent Cloud Courtyard Spirit Plants (苗苗园圃永久灵植加成)
  const plants = hubProfile.plants || [];
  if (plants.includes("qingxin")) {
    state.role = {...state.role, hp: (state.role.hp || 100) + 10};
    state.player.maxHp += 10;
    state.player.hp = state.player.maxHp;
  }
  if (plants.includes("jueyun")) state.plantCritBonus = 5;
  if (plants.includes("dandelion")) state.role = {...state.role, speed: Math.round((state.role.speed || 220) * 1.06)};
  const meal=hubProfile.meal;
  if (!meal) return;
  const recipe=HUB_RECIPES[meal.id];
  if (recipe.kind==="attack") state.mealDamageScale=meal.perfect?1.08:1.06;
  if (recipe.kind==="armor") {
    const bonus=meal.perfect?14:10;
    state.role={...state.role,hp:state.role.hp+bonus};
    state.player.maxHp+=bonus;state.player.hp=state.player.maxHp;
  }
  if (recipe.kind==="charge" && state.player.gallery)
    state.player.gallery.power=Math.min(ULTIMATE_MAX,state.player.gallery.power+(meal.perfect?25:18));
  state.mealName=recipe.name;
  hubProfile.meal=null;
  saveHubProfile();
  state.events.push({type:"message",text:"料理生效 · "+recipe.name});
}

function settleHubAdventure(state) {
  if (state.hubSettled||state.hub||state.practice||state.elementTrial||state.terrainTrial||state.bossTrial||state.relicDomain||!state.route.length) return "";
  if(state.adventureId&&hubProfile.settledAdventures.includes(state.adventureId)){state.hubSettled=true;return "";}
  state.hubSettled=true;
  if(state.adventureId){hubProfile.settledAdventures.push(state.adventureId);hubProfile.settledAdventures=hubProfile.settledAdventures.slice(-100);}
  const bosses=(state.bosses||0)+(state.leaders||0),kills=state.kills||0;
  const win=state.mode==="won";
  const dailyBonus = win && state.dailyFactors ? 25 : 0;
  const reward=Math.floor((Math.floor(kills/3)+bosses*5+(win?15:0))*difficultyFor(state).reward)+dailyBonus;
  hubProfile.stats.kills+=kills;
  hubProfile.stats.bosses+=bosses;
  if (win) {
    hubProfile.stats.adventures++;
    const sec = Math.round(state.playedSeconds || state.elapsed || 0);
    if (state.pureBossRush) {
      if (sec > 0 && (!hubProfile.bestBossRushSec || sec < hubProfile.bestBossRushSec)) hubProfile.bestBossRushSec = sec;
    } else if (sec > 0 && (!hubProfile.fastestClearSec || sec < hubProfile.fastestClearSec)) {
      hubProfile.fastestClearSec = sec;
    }
  }
  hubProfile.coins+=reward;
  saveHubProfile();
  return reward?`历练归来 · 洞天宝钱 +${reward}${dailyBonus?"（含今日因子 +25）":""}`:"";
}

function updateHubHUD() {
  const visible=Boolean(run.hub&&!run.room);
  byId("hub-panel").hidden=!visible;
  byId("battle-status-panel").hidden=visible;
  byId("journey-panel").hidden=visible;
  viewport.classList.toggle("housing-hub",visible);
  for (const element of document.querySelectorAll(".housing-guide-item,.housing-touch-help")) element.hidden=!visible;
  const controls=byId("touch-actions");
  controls.classList.toggle("hub-controls",visible);
  if (!visible) return;
  byId("partner-panel").hidden=true;
  setText("hub-balance",String(hubProfile.coins));
  setText("hub-materials","小麦 "+hubProfile.items.wheat+"   香草 "+hubProfile.items.herb+"   鱼肉 "+hubProfile.items.fish);
  setText("hub-prepared",hubMealText());
  setText("hub-companion",selectedPartner?selectedPartner.name:"独自出发");
  const nearest=nearestHubNpc(run);
  setText("hub-nearby",nearest?"附近 · "+nearest.name+" / "+nearest.function:"靠近 NPC 按 E，或点击指引自动走近。");
  for (const button of byId("hub-guide").querySelectorAll("[data-hub-npc]")) {
    const active=nearest?.id===button.dataset.hubNpc||run.hub.walk?.npc.id===button.dataset.hubNpc;
    button.classList.toggle("nearby",active);
  }
  const garden=byId("hub-garden-status"),gardenButton=byId("hub-garden-action");
  if (garden&&gardenButton) {
    const state=gardenState();
    garden.textContent=state.label;
    gardenButton.disabled=!(state.ripe||state.empty&&hubProfile.items.wheat>0);
    gardenButton.dataset.action=state.empty?"hub-plant":"hub-harvest";
    gardenButton.textContent=state.empty?"播种":state.ripe?"采收":"生长中";
  }
  const marker=byId("hub-timing-marker");
  if (marker&&hubTimingSession) {
    const t=hubTimingPosition(),[low,high]=hubTimingSession.target;
    marker.style.left=(t*100)+"%";
    setText("hub-timing-hint",t>=low&&t<=high?"现在就是好时机！":"等待合适时机");
  }
}

function drawHubDecoration(ctx,id) {
  if (!id) return;
  const {x,y}=HUB_FURNITURE;
  shadow(ctx,x,y+4,26,9);
  if (id==="lantern") {
    fill(ctx,"#4a4640",x-22,y-3,44,7);
    fill(ctx,"#6d4c38",x-17,y-42,5,40);fill(ctx,"#6d4c38",x+12,y-42,5,40);
    poly(ctx,"#28494a",[[x-30,y-44],[x,y-59],[x+30,y-44],[x+17,y-39],[x-17,y-39]],"#342a2a",2);
    fill(ctx,"#9e6c45",x-23,y-43,46,3);
    fill(ctx,"#a96433",x-7,y-35,14,4);
    fill(ctx,"#ffdf80",x-6,y-31,12,16);
    fill(ctx,"#b16a3c",x-8,y-15,16,3);
    fill(ctx,"#eaa853",x-1,y-12,2,5);
  } else if (id==="tea") {
    poly(ctx,"#9f754c",[[x-23,y-26],[x+11,y-29],[x+27,y-18],[x-6,y-13]],"#44382e",2);
    fill(ctx,"#5e4636",x-20,y-23,5,23);fill(ctx,"#594336",x+19,y-20,5,20);
    fill(ctx,"#496d61",x-11,y-34,12,10);
    fill(ctx,"#e7d6ba",x+5,y-28,6,5);
    fill(ctx,"#bd9d62",x-30,y-7,12,7);fill(ctx,"#bd9d62",x+23,y-4,12,7);
  } else {
    poly(ctx,"#659da1",[[x-24,y-17],[x+22,y-17],[x+17,y+2],[x-19,y+2]],"#35545b",2);
    fill(ctx,"#305d58",x-25,y-20,51,4);
    for(let i=0;i<5;i++) {
      const px=x-17+i*8,py=y-23-(i%3)*4;
      fill(ctx,"#3e7d4d",px-1,py,3,15);
      fill(ctx,"#7b9a55",px-4,py+5,7,4);
      circle(ctx,px,py-1,5,i%2?"#e9adc3":"#f9d6a3","#a4747b",1);
    }
  }
}

function drawHubNpc(ctx,npc,state,time,reducedMotion) {
  const focus=hubClosestInteractable(state);
  const isClosest=Boolean(focus?.kind==="npc"&&focus.target===npc);
  const nearby=state.hub.activeNpc===npc.id||isClosest||state.hub.walk?.npc.id===npc.id;
  shadow(ctx,npc.x,npc.y+3,npc.h*.36,5);
  if (nearby) circle(ctx,npc.x,npc.y+4,18,"#fff1c129","#ffe9b2",2);
  const bob=reducedMotion?0:Math.round(Math.sin(time*2+npc.sprite)*1);
  const portrait=hubNpcSprite(npc);
  if(portrait) {
    const height=npc.h+7;
    const width=Math.round(height*1.13);
    ctx.save();
    ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality="high";
    ctx.drawImage(portrait,Math.round(npc.x-width/2),Math.round(npc.y-height+bob),width,height);
    ctx.restore();
  } else if (!npc.image&&hubNpcAtlas.complete&&hubNpcAtlas.naturalWidth) {
    const size=hubNpcAtlas.naturalWidth/3;
    const height=npc.h+7;
    ctx.drawImage(hubNpcAtlas,(npc.sprite%3)*size,Math.floor(npc.sprite/3)*size,size,size,
      Math.round(npc.x-height/2),Math.round(npc.y-height+bob),height,height);
  } else {
    fill(ctx,npc.color,npc.x-8,npc.y-24,16,22);
    circle(ctx,npc.x,npc.y-31,10,"#f3d3aa","#372f33",2);
  }
  const title=npc.name+" · "+HUB_MAP_LABELS[npc.id];
  const showE=isClosest&&state.mode==="hub";
  ctx.font=nearby?"bold 12px Microsoft YaHei UI,Microsoft YaHei,sans-serif":"bold 11px Microsoft YaHei UI,Microsoft YaHei,sans-serif";
  ctx.textBaseline="middle";
  const textW=Math.ceil(ctx.measureText(title).width);
  const padE=showE?22:0;
  const width=textW+16+padE,y=npc.y-npc.h-16;
  const left=Math.round(npc.x-width/2);
  ctx.save();
  ctx.fillStyle=nearby?"rgba(32,48,40,0.86)":"rgba(18,24,30,0.68)";
  ctx.strokeStyle=nearby?"rgba(245,216,142,0.85)":"rgba(232,208,154,0.38)";
  ctx.lineWidth=nearby?1.4:1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(left, y-10, width, 20, 6);
  else ctx.rect(left, y-10, width, 20);
  ctx.fill();
  ctx.stroke();
  if (showE) {
    ctx.fillStyle="#f3d896";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(left+5, y-7, 16, 14, 3);
    else ctx.rect(left+5, y-7, 16, 14);
    ctx.fill();
    ctx.textAlign="center";ctx.fillStyle="#1d2420";ctx.font="bold 10px sans-serif";
    ctx.fillText("E",left+13,y+0.5);
    ctx.font="bold 12px Microsoft YaHei UI,Microsoft YaHei,sans-serif";
  }
  ctx.textAlign="left";ctx.fillStyle=nearby?"#fff7dc":"#f4ebd4";
  ctx.fillText(title,left+8+padE,y+0.5);
  // Warm speech bubble when player approaches this NPC
  if (isClosest && state.mode === "hub") {
    const quips = HUB_NPC_QUIPS[npc.id];
    if (quips?.length) {
      const msg = quips[Math.floor(time / 6) % quips.length];
      ctx.font = "11px Microsoft YaHei UI,Microsoft YaHei,sans-serif";
      const qw = Math.ceil(ctx.measureText(msg).width) + 16;
      const qx = Math.round(clamp(npc.x - qw / 2, 18, FIELD.width - qw - 18));
      const qy = y - 28;
      ctx.fillStyle = "rgba(255,250,236,0.92)";
      ctx.strokeStyle = "rgba(196,158,92,0.75)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(qx, qy - 10, qw, 20, 7);
      else ctx.rect(qx, qy - 10, qw, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2b241c";
      ctx.textAlign = "center";
      ctx.fillText(msg, qx + qw / 2, qy + 0.5);
    }
  }
  ctx.restore();
}

function drawHubStroller(ctx, st, state, time, reducedMotion) {
  const focus = hubClosestInteractable(state);
  const near = focus?.kind === "stroller" && focus.target === st;
  if (near) circle(ctx, st.x, st.y + 11, 20, "#ffe9a828", "#ffe296", 1.8);
  if (typeof loadAvatar === "function" && typeof avatarCache !== "undefined" && !avatarCache.has(st.appearance)) {
    loadAvatar(st.appearance);
  }
  const strideWave = reducedMotion ? 0 : (st.walking ? Math.sin(st.stride) : 0);
  const pose = {
    x: 0,
    y: 0,
    lift: reducedMotion ? 0 : (st.walking ? Math.abs(strideWave) * 3.2 : Math.sin(time * 2.4 + st.x) * 1.1),
    tilt: st.walking ? strideWave * 0.045 : 0,
    width: 1,
    height: 1,
    stride: strideWave * 0.9
  };
  const mockUnit = {
    x: st.x,
    y: st.y,
    vx: st.walking ? (st.flip ? -38 : 38) : 0,
    vy: 0,
    appearance: st.appearance,
    dashLeft: 0,
    gallery: null
  };
  const drawn = typeof drawPlayerAvatar === "function" && drawPlayerAvatar(ctx, mockUnit, st.flip, pose);
  if (!drawn) {
    shadow(ctx, st.x, st.y + 12, 14, 5);
    circle(ctx, st.x, st.y - 16, 12, "#f0d6a8", "#3a2f2a", 1.6);
  }
  const tag = near ? `E 切换 · ${st.name}` : st.name;
  ctx.save();
  ctx.font = near ? "bold 11px Microsoft YaHei UI,sans-serif" : "10px Microsoft YaHei UI,sans-serif";
  ctx.textBaseline = "middle";
  const tw = Math.ceil(ctx.measureText(tag).width) + 14;
  const tx = Math.round(st.x - tw / 2), ty = Math.round(st.y - 56);
  ctx.fillStyle = near ? "rgba(44,58,42,0.88)" : "rgba(18,24,30,0.62)";
  ctx.strokeStyle = near ? "rgba(246,216,138,0.88)" : "rgba(220,200,154,0.34)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(tx, ty - 9, tw, 18, 5);
  else ctx.rect(tx, ty - 9, tw, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = near ? "#fff6d1" : "#f0e8d6";
  ctx.fillText(tag, st.x, ty + 0.5);
  if (!near && st.quipUntil > time) {
    ctx.font = "10px Microsoft YaHei UI,sans-serif";
    const qw = Math.ceil(ctx.measureText(st.quip).width) + 12;
    const qx = Math.round(st.x - qw / 2), qy = ty - 22;
    ctx.fillStyle = "rgba(255,250,236,0.90)";
    ctx.strokeStyle = "rgba(196,158,92,0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(qx, qy - 9, qw, 18, 6);
    else ctx.rect(qx, qy - 9, qw, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#2b241c";
    ctx.fillText(st.quip, st.x, qy + 0.5);
  }
  ctx.restore();
}

function drawHubTrainingDummy(ctx, dummy, state, time, reducedMotion) {
  if (!dummy) return;
  const near = distance(state.player, dummy) < 235;
  const wobble = dummy.shake > 0 && !reducedMotion ? Math.sin(time * 58) * (dummy.shake * 14) : 0;
  ctx.save();
  shadow(ctx, dummy.x, dummy.y + 4, 16, 6);
  if (near) {
    circle(ctx, dummy.x, dummy.y + 2, 24, "rgba(255,216,120,0.12)", "rgba(255,220,132,0.58)", 1.6);
  }
  ctx.translate(Math.round(dummy.x), Math.round(dummy.y));
  ctx.rotate(wobble * 0.045);
  // Wooden base, post, arms & target bullseye
  fill(ctx, "#5c3b24", -11, -3, 22, 6);
  fill(ctx, dummy.flash > 0 ? "#fff5d6" : "#8f5e38", -4, -36, 8, 35);
  fill(ctx, dummy.flash > 0 ? "#fff5d6" : "#a87043", -16, -28, 32, 6);
  circle(ctx, 0, -34, 10, dummy.flash > 0 ? "#ffffff" : "#d9b47a", "#3a2516", 1.8);
  circle(ctx, 0, -20, 7, "#d94b3d", "#fff2d0", 1.4);
  circle(ctx, 0, -20, 3, "#fff4d0");
  ctx.restore();

  // Floating DPS / hint badge
  const recent = state.time - (dummy.lastHitAt || -10) <= 3.5;
  const dps = recent ? Math.round(dummy.hits.reduce((s, h) => s + h.dmg, 0) / 3) : 0;
  const label = recent ? `DPS ${dps} · 上击 ${dummy.lastDmg}` : (near ? "演武木桩 · 左键/F/C 试招" : "演武木桩");
  ctx.save();
  ctx.font = "bold 10px Microsoft YaHei UI,sans-serif";
  ctx.textBaseline = "middle";
  const tw = Math.ceil(ctx.measureText(label).width) + 14;
  const tx = Math.round(dummy.x - tw / 2), ty = Math.round(dummy.y - 52);
  ctx.fillStyle = recent ? "rgba(48,28,22,0.88)" : "rgba(18,24,30,0.68)";
  ctx.strokeStyle = recent ? "rgba(255,200,104,0.88)" : "rgba(232,208,154,0.38)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(tx, ty - 9, tw, 18, 5);
  else ctx.rect(tx, ty - 9, tw, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = recent ? "#ffe69c" : "#f4ebd4";
  ctx.fillText(label, dummy.x, ty + 0.5);
  // Render punchy floating damage numbers above the Training Dummy!
  for (const pop of (dummy.popups || [])) {
    const alpha = Math.max(0, Math.min(1, pop.life / Math.max(0.01, pop.maxLife * 0.45)));
    ctx.globalAlpha = alpha;
    ctx.font = pop.crit ? "900 16px Microsoft YaHei UI,sans-serif" : "bold 13px Microsoft YaHei UI,sans-serif";
    const txt = pop.crit ? `${pop.dmg}!` : String(pop.dmg);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "rgba(18,12,8,0.88)";
    ctx.strokeText(txt, Math.round(pop.x), Math.round(pop.y));
    ctx.fillStyle = pop.color || "#ffe69c";
    ctx.fillText(txt, Math.round(pop.x), Math.round(pop.y));
  }
  ctx.restore();
}

function drawHousingHub(ctx,state,idleTime,input,reducedMotion) {
  if (!state.hub.dummy || !state.hub.strollers) initHubLivingState(state);
  state.burstView={scale:1,x:0,y:0};state.burstCutVisible=false;state.burstWarningVisible=false;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality="high";
  if (hubLandscape.complete&&hubLandscape.naturalWidth) ctx.drawImage(hubLandscape,0,0,FIELD.width,FIELD.height);
  else fill(ctx,"#a2bf9b",0,0,FIELD.width,FIELD.height);

  // North Archway glowing expedition portal (Soul Knight-style walk-in gate!)
  {
    const px = HUB_PORTAL.x, py = HUB_PORTAL.y;
    const pulse = reducedMotion ? 1 : (0.92 + Math.sin(idleTime * 3.4) * 0.08);
    ctx.save();
    const pg = ctx.createRadialGradient(px, py, 3, px, py, 34 * pulse);
    pg.addColorStop(0, "rgba(150,248,230,0.52)");
    pg.addColorStop(0.55, "rgba(86,214,218,0.22)");
    pg.addColorStop(1, "rgba(86,214,218,0)");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(px, py, 34 * pulse, 16 * pulse, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(180,252,238,0.75)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.ellipse(px, py, 24, 11, 0, idleTime * 1.4, idleTime * 1.4 + TAU); ctx.stroke();
    ctx.setLineDash([]);
    if (!reducedMotion) {
      for (let i = 0; i < 4; i++) {
        const t = (idleTime * 0.7 + i * 0.25) % 1;
        const sx = px + Math.sin(idleTime * 2 + i * 1.8) * 14;
        const sy = py - t * 28;
        fill(ctx, "rgba(216,255,244," + ((1 - t) * 0.85).toFixed(2) + ")", Math.round(sx), Math.round(sy), 2.5, 2.5);
      }
    }
    ctx.font = "bold 10px Microsoft YaHei UI,sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const plbl = "✦ 秘境入口 · 步入出征";
    const pw = Math.ceil(ctx.measureText(plbl).width) + 14;
    ctx.fillStyle = "rgba(14,32,34,0.76)";
    ctx.strokeStyle = "rgba(148,242,220,0.68)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px - pw / 2, py - 34, pw, 18, 6);
    else ctx.rect(px - pw / 2, py - 34, pw, 18);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d9fff4";
    ctx.fillText(plbl, px, py - 24.5);
    ctx.restore();
  }

  if (!reducedMotion) {
    // Blacksmith forge warm hearth glow + rising orange embers
    const fp = 0.78 + Math.sin(idleTime * 7.2) * 0.14 + Math.cos(idleTime * 11.4) * 0.08;
    const fg = ctx.createRadialGradient(245, 79, 2, 245, 79, 44 * fp);
    fg.addColorStop(0, "rgba(255,198,96,0.52)");
    fg.addColorStop(0.5, "rgba(255,124,48,0.20)");
    fg.addColorStop(1, "rgba(255,124,48,0)");
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(245, 79, 44 * fp, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const et = (idleTime * 0.85 + i * 0.17) % 1;
      const ex = 236 + Math.sin(idleTime * 3.1 + i * 2.1) * 14;
      const ey = 92 - et * 46;
      fill(ctx, "rgba(255,176,72," + ((1 - et) * 0.92).toFixed(2) + ")", Math.round(ex), Math.round(ey), 2.5, 2.5);
    }
    // Stone lantern warm breathing halos
    for (const [lx, ly] of [[386, 114], [570, 114], [388, 488], [566, 488]]) {
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
      lg.addColorStop(0, "rgba(255,214,120,0.34)");
      lg.addColorStop(1, "rgba(255,214,120,0)");
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, 24, 0, TAU); ctx.fill();
    }
    // Rising kitchen chimney steam wisps near Xiaoman
    for (let i = 0; i < 4; i++) {
      const st = (idleTime * 0.55 + i * 0.25) % 1;
      const sx = 116 + Math.sin(idleTime * 1.8 + i * 2) * 6 + st * 9;
      const sy = 212 - st * 44;
      ctx.fillStyle = "rgba(245,248,250," + ((1 - st) * 0.34).toFixed(2) + ")";
      ctx.beginPath(); ctx.arc(sx, sy, 4 + st * 9, 0, TAU); ctx.fill();
    }
    // Southeast pond: swimming red-white Koi fish + gentle expanding ripples + sparkles
    for (let i = 0; i < 3; i++) {
      const ka = idleTime * (0.45 + i * 0.14) + i * 2.1;
      const kx = 808 + Math.cos(ka) * (28 + i * 11);
      const ky = 442 + Math.sin(ka * 1.3) * (16 + i * 6);
      const dir = Math.atan2(Math.cos(ka * 1.3) * (16 + i * 6) * 1.3, -Math.sin(ka) * (28 + i * 11));
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(dir);
      ctx.fillStyle = i % 2 === 0 ? "#ff6b4a" : "#fff2d6";
      ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 2.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? "#fff6e6" : "#ff6b4a";
      ctx.beginPath(); ctx.arc(1.5, 0, 2, 0, TAU); ctx.fill();
      const tail = Math.sin(idleTime * 10 + i * 2) * 2.2;
      poly(ctx, i % 2 === 0 ? "#ff8b6b" : "#ffe6c2", [[-5, 0], [-10, -2.5 + tail], [-10, 2.5 + tail]]);
      ctx.restore();
    }
    for (let i = 0; i < 2; i++) {
      const rt = (idleTime * 0.42 + i * 0.5) % 1;
      ctx.strokeStyle = "rgba(220,250,255," + ((1 - rt) * 0.48).toFixed(2) + ")";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(785 + i * 56, 428 + i * 32, 4 + rt * 16, 2 + rt * 7, 0, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const tw = Math.sin(idleTime * 3.1 + i * 1.7);
      if (tw < 0.35) continue;
      const wx = 708 + (i * 53) % 188;
      const wy = 365 + (i * 37) % 132;
      ctx.fillStyle = "rgba(224,250,255," + ((tw - 0.35) * 0.95).toFixed(2) + ")";
      ctx.fillRect(Math.round(wx), Math.round(wy), 5, 1.5);
    }
    // Drifting golden dust & blossom petals across the courtyard
    for (let i = 0; i < 18; i++) {
      const x = 68 + (i * 79 + Math.sin(idleTime * 0.6 + i) * 20 + idleTime * (i % 3 === 0 ? -9 : 5) + 840) % 824;
      const y = 115 + (i * 31 + idleTime * (i % 3 === 0 ? 12 : 7)) % 355;
      fill(ctx, i % 3 === 0 ? "#ffd1e0c8" : i % 2 ? "#fff0b2a8" : "#f9c6ac8c", Math.round(x), Math.round(y), i % 3 === 0 ? 3.5 : 2, i % 3 === 0 ? 2 : 3);
    }
  }
  drawHubDecoration(ctx,hubProfile.decor);

  // Orbiting Constellation Stars around player's feet in Cloud Courtyard (0-constellation faint star-track + 1..6 lit stars!)
  const cLv = typeof heroConstellationLevel === "function" ? heroConstellationLevel(selectedPortrait?.[0]) : 0;
  {
    const px = state.player.x, py = state.player.y + 11;
    ctx.save();
    ctx.strokeStyle = cLv >= 6 ? "rgba(255,222,130,0.58)" : "rgba(255,224,148,0.24)";
    ctx.lineWidth = cLv >= 6 ? 1.5 : 1.0;
    if (cLv < 6) ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.ellipse(px, py, 25, 10.5, 0, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = idleTime * 1.15 + (TAU * i) / 6;
      const sx = px + Math.cos(a) * 25, sy = py + Math.sin(a) * 10.5;
      if (i < cLv) {
        poly(ctx, "#ffe896", [[sx, sy - 4.2], [sx + 3.4, sy], [sx, sy + 4.2], [sx - 3.4, sy]], "#fffef0", 0.9);
      } else {
        circle(ctx, sx, sy, 1.8, "rgba(255,232,168,0.26)");
      }
    }
    ctx.restore();
  }

  const actors=HUB_NPCS.map(npc=>({y:npc.y,draw:()=>drawHubNpc(ctx,npc,state,idleTime,reducedMotion)}));
  for (const st of (state.hub.strollers || [])) {
    actors.push({y: st.y, draw: () => drawHubStroller(ctx, st, state, idleTime, reducedMotion)});
  }
  if (state.hub.dummy) {
    actors.push({y: state.hub.dummy.y, draw: () => drawHubTrainingDummy(ctx, state.hub.dummy, state, idleTime, reducedMotion)});
  }
  if (state.partner) actors.push({y:state.partner.y,draw:()=>drawPartner(ctx,state,reducedMotion)});
  actors.push({y:state.player.y,draw:()=>drawPlayer(ctx,state.player,state.time,reducedMotion)});
  actors.sort((a,b)=>a.y-b.y);
  actors.forEach(actor=>actor.draw());

  // Render live slash rings / beams & floating damage numbers when testing attacks on the Training Dummy
  for (const item of (state.effects || [])) drawEffect(ctx, item, reducedMotion);
  if (typeof drawDamageNumbers === "function") drawDamageNumbers(ctx, state, {x: 0, y: 0, scale: 1}, reducedMotion);

  if (state.hub.walk) {
    const target=state.hub.walk.npc;
    circle(ctx,target.x,target.y+3,26,null,"#e5f8c6",2);
  }
  if (input.joystick&&state.mode==="hub") {
    const {x,y,tipX,tipY}=input.joystick;
    circle(ctx,x,y,48,"#223d3690","#e4eed8b0",2);
    circle(ctx,tipX,tipY,17,"#e3eed0b0");
  }
  ctx.restore();
}
