"use strict";

// Temporary upgrades belong to a single adventure and have explicit prerequisites.
const GROWTH_GROUPS = {
  dodge:{name:"闪避反击",color:"#8be1ff",icon:"闪"},
  partner:{name:"伙伴协攻",color:"#9ee8ba",icon:"协"},
  element:{name:"元素连锁",color:"#d7b6ff",icon:"链"},
  general:{name:"行旅补强",color:"#f1cf92",icon:"援"}
};
const GROWTH_PERKS = {
  counterstep:{name:"避锋反击",group:"dodge",detail:"成功闪避敌人的攻击后，3.5秒内下一次主角命中伤害提高32%。每次闪避仅触发一次。"},
  windstep:{name:"御风回息",group:"dodge",detail:"成功闪避攻击时，闪避剩余冷却减少0.35秒。"},
  counterwave:{name:"回风双斩",group:"dodge",requires:"counterstep",detail:"避锋反击命中时，120范围内最多2个其他敌人各受到14点追击伤害。"},
  stepguard:{name:"踏影守势",group:"dodge",requires:"windstep",detail:"御风回息触发时，额外缩短战技冷却0.8秒。"},
  pincer:{name:"并肩连击",group:"partner",detail:"伙伴造成伤害后标记敌人4秒，主角下一次命中该敌人伤害提高24%。同一目标每4秒至多标记一次。"},
  rally:{name:"战术呼应",group:"partner",detail:"伙伴释放战技或大招后4秒内，主角首次命中缩短伙伴战技冷却1.2秒。每5秒可触发一次。"},
  crossfire:{name:"合势追击",group:"partner",requires:"pincer",detail:"并肩连击触发时，额外对附近最多2个活着的敌人各造成12点追击伤害，包含被标记目标。"},
  concord:{name:"双星共鸣",group:"partner",requires:"rally",detail:"战术呼应触发时，伙伴大招充能增加9点，主角战技冷却缩短0.6秒。"},
  conduit:{name:"元素引线",group:"element",detail:"主角或伙伴触发元素反应时，额外加快大招充能，间隔4秒。"},
  spill:{name:"余波扩散",group:"element",detail:"触发元素反应时，追加一次连锁冲击，对150范围内最多1个敌人造成12点伤害。间隔2秒。"},
  cascade:{name:"交响共鸣",group:"element",requires:"spill",detail:"余波扩散可额外波及第2个目标，每个目标受到16点连锁伤害。"},
  circuit:{name:"元素回路",group:"element",requires:"conduit",detail:"元素引线触发时，主角战技冷却缩短1秒、主角和随行伙伴各回复5点大招充能。"},
  frost_shard:{name:"霜刃追击",group:"general",detail:"【形态质变】每第2次普攻或重击命中时，自动发射一道追踪冰刃，对210范围内最近敌人造成22点穿透伤害。"},
  thunder_chain:{name:"雷链过载",group:"element",detail:"【形态质变】触发任意元素反应时，在190范围内最多3名敌人间弹射链式雷电，各造成22点真实元素伤害（1.6秒冷却）。"},
  phantom_step:{name:"幻步残雷",group:"dodge",detail:"【形态质变】每次闪避在原地留下元素残影，0.55秒后引爆92范围造成26点范围伤害。"},
  fury_surge:{name:"狂潮连斩",group:"dodge",detail:"【形态质变】触发极限闪避或释放大招后6秒内，主角伤害提高35%且攻速加快。"},
  golden_siphon:{name:"金辉汲取",group:"general",detail:"【形态质变】暴击命中时爆发88范围金光冲击波（14点伤害）并回复3点生命（1.2秒冷却）。"},
  blazing_nova:{name:"余烬爆裂",group:"element",detail:"【形态质变】击败任意敌人时在原地引爆105范围余烬新星，对周围敌人造成24点连环爆炸伤害。"}
};
Object.assign(RUN_PERKS,GROWTH_PERKS);

const GROWTH_EVENTS = {
  sacrifice:{kind:"sacrifice",name:"遗迹祭坛",title:"遗迹祭坛 · 以生命换取遗珍",color:"#ffa6b1",
    detail:"石台上封着一份旅行者的遗产。献祭生命可打开封印，也可以安全离开。"},
  rescue:{kind:"defense",name:"旅人求援",title:"旅人求援 · 坚守营地",color:"#8fe3b9",integrity:60,target:"受困旅人",
    detail:"敌人靠近旅人时，救援耐久会下降。守住旅人并击败两波守卫。"},
  timed:{kind:"timed",name:"遗迹试炼",title:"遗迹试炼 · 争分夺秒",color:"#edc98a",seconds:45,
    detail:"在45秒内击败两波守卫可获得奖励。超时仍需清理敌人，领取基础补给。"},
  trade:{kind:"trade",name:"流动商旅",title:"流动商旅 · 以物易物",color:"#f3da9d",
    detail:"商旅愿意交换补给或提供战斗心得。金币和即时战力由你取舍。"},
  curse:{kind:"curse",name:"诅咒宝箱",title:"诅咒宝箱 · 无甲试炼",color:"#db9fbf",
    detail:"开启宝箱后迎接高强挑战。清理两波守卫，可获得30金币和强化。"},
  puzzle:{kind:"puzzle",name:"遗迹铭文",title:"遗迹铭文 · 解开封印",color:"#b2c5f2",
    detail:"铭文记载：晨星在东，暮星在西，宝匣应在晨光升起的一侧。选择正确方向。",
    answers:["东方","西方","北方"],correct:0},
  secret:{kind:"secret",name:"隐秘遗珍",title:"隐秘遗珍 · 被遗忘的宝藏",color:"#b8e4cf",
    detail:"隐藏通道后藏着旅行补给。也可以开启深层封印，击败守卫换取强化。"},
  forge_refine:{kind:"forge_refine",name:"淬火锻炉",title:"淬火锻炉 · 武器精炼奇遇",color:"#ffb86b",
    detail:"一座尚有余温的古老锻炉，可将手中武器淬火精炼（最高精五），或重铸一把全新的高星武器。"},
  relic_vault:{kind:"relic_vault",name:"遗珍秘匣",title:"遗珍秘匣 · 圣遗物奇遇",color:"#c9a6ff",
    detail:"尘封的秘匣中静卧着两件高星圣遗物，收入背包即可自由搭配套装。"},
  talent_shrine:{kind:"talent_shrine",name:"天赋启迪碑",title:"天赋启迪碑 · 战技悟道",color:"#8ceeff",
    detail:"石碑铭刻着古老战技心法，可立刻获得 2 点天赋启迪点并在背包中自由分配。"},
  campfire:{kind:"campfire",name:"野外炊火",title:"野外炊火 · 现场烹饪",color:"#ffbd73",
    detail:"温暖的营火旁架着铁锅，可现场烹制 2 道随机料理或一份角色专属特色料理带入背包。"},
  windtrial:{kind:"timed",region:"mondstadt",name:"风之翼试炼",title:"风之翼试炼 · 借风清敌",color:"#9ef1ce",seconds:55,activation:1,
    detail:"55秒内启动风场至少一次并击败两波守卫。利用强风改变敌人站位。"},
  cartguard:{kind:"defense",region:"liyue",name:"矿车护送",title:"矿车护送 · 运送矿石",color:"#e9c08e",integrity:75,activation:1,target:"运矿车",
    detail:"按 E 推动矿车至少一次，清理沿途两波守卫。敌人靠近矿车会损坏矿石。"},
  thunderseal:{kind:"mechanism",region:"inazuma",name:"雷印试炼",title:"雷印试炼 · 连通雷域",color:"#c6a8ff",activation:2,
    detail:"使用雷击或按 E 启动导电水域两次，击败两波敌人。注意避开电流。"},
  withering:{kind:"defense",region:"sumeru",name:"死域净化",title:"死域净化 · 守护净化核心",color:"#aedf78",integrity:65,target:"净化核心",
    detail:"阻挡敌人接近净化核心，清理两波敌人。可使用藤蔓机关限制敌人。"},
  floodgate:{kind:"mechanism",region:"fontaine",name:"水位机关",title:"水流试炼 · 逆转闸门",color:"#81d8ff",activation:1,
    detail:"按 E 反转水流至少一次，利用水流调整敌人站位并完成两波战斗。"},
  phlogiston:{kind:"timed",region:"natlan",name:"燃素竞速",title:"燃素竞速 · 熔岩试炼",color:"#ffab71",seconds:40,
    detail:"40秒内清理两波敌人。利用熔岩喷口的预警间隙造成额外伤害。"},
  lunar:{kind:"mechanism",region:"nodkrai",name:"月辉机关",title:"月辉机关 · 磁极切换",color:"#bda3fe",activation:2,
    detail:"按 E 激活月矩磁场两次，先吸引后排斥敌群，同时击败两波守卫。"},
  hearth:{kind:"defense",region:"snezhnaya",name:"寒潮守卫",title:"寒潮守卫 · 保护热源",color:"#a9d8f3",integrity:80,target:"供暖装置",cold:true,
    detail:"守护供暖装置并击败两波敌人。远离热源超过150距离时，炉火也会逐渐衰减。"}
};
const GENERIC_EXPLORATION_EVENTS=["sacrifice","rescue","timed","trade","curse","puzzle"];
const REGION_EXPLORATION_EVENTS={mondstadt:"windtrial",liyue:"cartguard",inazuma:"thunderseal",sumeru:"withering",
  fontaine:"floodgate",natlan:"phlogiston",nodkrai:"lunar",snezhnaya:"hearth"};

function eventTerrainActivations(run) {
  return run.room?.eventState?.activations||0;
}

function newRunGrowth() {
  const eventOrder=[];
  while(eventOrder.length<REGION_ORDER.length) {
    const batch=shuffled(GENERIC_EXPLORATION_EVENTS);
    if(batch[0]===eventOrder.at(-1)) [batch[0],batch[1]]=[batch[1],batch[0]];
    eventOrder.push(...batch);
  }
  return {enabled:false,eventOrder,reward:null,battleCount:{},lastDodge:-Infinity,counterUntil:0,
    rallyUntil:0,ready:{},counts:{},eventsWon:0,eventsFailed:0,eventsSkipped:0,choices:0};
}

function growthEnabled(run) {
  return Boolean(run.growth?.enabled && !run.relicDomain && !run.practice && !run.bossTrial && !run.elementTrial && !run.terrainTrial);
}

function growthElementAvailable(run) {
  const heroElement=run.role.element||run.role.galleryKit?.element||
    (run.player.appearance==="01-迪卢克.png"?"fire":"");
  const elements=[heroElement,run.partner?.entry?.element]
    .map(normalizeElement).filter(element=>ELEMENT_INFO[element]);
  if (!elements.length) return false;
  if(new Set(elements).size>1) {
    const pair=[...new Set(elements)].sort().join("");
    if(ELEMENT_PAIRS[pair]||elements.includes("wind")||elements.includes("stone")) return true;
  }
  const regions=[run.district?.id||run.route[run.areaIndex]].filter(Boolean);
  return regions.some(region=>(REGION_MONSTER_POOLS[region]||[]).some(id=>{
    const aura=normalizeElement(ENEMIES[id]?.auraElement);
    return elements.some(e=>aura!==e && (ELEMENT_PAIRS[[e,aura].sort().join("")]||
      (["wind","stone"].includes(e)&&["fire","water","ice","lightning"].includes(aura))));
  }));
}

function growthEligible(run,id) {
  if(run.perks.has(id)||!combatBuildEligible(run,id)) return false;
  const perk=GROWTH_PERKS[id];
  if(!perk) return id!=="focus" || Boolean(run.role.skill||run.role.special||run.role.galleryKit);
  if(perk.requires&&!run.perks.has(perk.requires)) return false;
  if(perk.group==="partner"&&!run.partner) return false;
  if(perk.group==="element"&&!growthElementAvailable(run)) return false;
  if(ADVENTURE_PERKS[id]&&!adventurePerkEligible(run,perk)) return false;
  return true;
}

const GROWTH_RESUPPLY = [
  {id:"growth-heal",label:"疗伤药",detail:"立即恢复30点生命。",group:"general",hp:30},
  {id:"growth-energy",label:"补给包",detail:"获得12金币与大招充能。",group:"general",energy:45,coins:12},
  {id:"growth-armor",label:"行旅金币",detail:"获得8金币并略微疗伤。",group:"general",repair:true,coins:8}
];

function rollGrowthOffers(run) {
  const available=Object.keys(RUN_PERKS).filter(id=>growthEligible(run,id));
  const roots=shuffled(Object.values(COMBAT_BUILDS).map(build=>build.perks[0]).filter(id=>available.includes(id)));
  const upgrades=shuffled(available.filter(id=>BUILD_BY_PERK.get(id)?.index>0));
  const general=shuffled(available.filter(id=>!BUILD_BY_PERK.has(id)&&(!GROWTH_PERKS[id]||GROWTH_PERKS[id].group==="general")));
  const offers=[];
  function add(id) {if(id&&!offers.includes(id)&&offers.length<3)offers.push(id);}
  if(run.growth.choices===0){
    roots.slice(0,2).forEach(add);add(general[0]);
  } else {
    add(upgrades[0]);add(roots[0]);add(general[0]);
    upgrades.slice(1).forEach(add);
  }
  for(const id of shuffled(available)) add(id);
  const rewards=offers.map(id=>{
    const perk=RUN_PERKS[id],route=BUILD_BY_PERK.get(id);
    return {id,perk:id,label:perk.name,detail:perk.detail,group:perk.group||"general",
      requires:perk.requires&&RUN_PERKS[perk.requires].name,build:route?.id,stage:route?route.index+1:null,
      cooldown:perk.cooldown||null};
  });
  return [...rewards,...shuffled(GROWTH_RESUPPLY)].slice(0,3);
}

function openGrowthReward(run,source,boss=false) {
  if(!growthEnabled(run)||run.growth.reward) return false;
  run.growth.reward={source,boss,offers:rollGrowthOffers(run)};
  run.panel="growth";
  run.mode="panel";
  return true;
}

function chooseGrowthOffer(run,id) {
  const reward=run.growth.reward;
  if(run.mode!=="panel"||run.panel!=="growth"||!reward) return false;
  const offer=reward.offers.find(item=>item.id===id);
  if(!offer||(offer.perk&&!growthEligible(run,offer.perk))) return false;
  if(offer.perk) {
    run.perks.add(offer.perk);
    if(offer.perk==="armor") {syncWeaponLimits(run);run.player.armor=run.player.maxArmor;}
  } else {
    giveSupplies(run,{...offer,source:"locker",origin:offer.id});
    if(offer.repair) run.player.armor=run.player.maxArmor;
  }
  run.growth.choices++;
  if(reward.boss) run.room.perkChosen=true;
  run.growth.reward=null;
  closeInteraction(run);
  if(run.endless) run.mode="endless-ready";
  run.events.push({type:"message",text:"获得本局强化 · "+offer.label});
  sound(run,"arm");
  return true;
}

function growthNotify(run,id,point=run.player,detail="") {
  const group=GROWTH_GROUPS[GROWTH_PERKS[id]?.group||"general"];
  run.growth.counts[id]=(run.growth.counts[id]||0)+1;
  run.events.push({type:"talent",name:RUN_PERKS[id].name,detail:detail||"强化已触发"});
  effect(run,"burst",point.x,point.y,group.color,{radius:29,life:.27});
}

function growthReady(run,id,interval) {
  if((run.growth.ready[id]||0)>run.time) return false;
  run.growth.ready[id]=run.time+interval;
  return true;
}

function growthOnDodge(run) {
  if(!growthEnabled(run)||run.time-run.growth.lastDodge<.38) return;
  const p=run.player;
  run.growth.lastDodge=run.time;
  growthAdventureEvent(run,"dodge",{point:p});
  if(run.perks.has("counterstep")) {
    run.growth.counterUntil=run.time+3.5;
    growthNotify(run,"counterstep",p,"3.5秒内反击 +32%");
  }
  if(run.perks.has("windstep")) {
    p.energy=Math.min(p.maxEnergy,p.energy+8);
    p.dash=Math.max(0,p.dash-.35);
    growthNotify(run,"windstep",p,"闪避冷却 -0.35秒");
    if(run.perks.has("stepguard")) {
      p.armor=Math.min(p.maxArmor,p.armor+5);
      p.skillWait=Math.max(0,p.skillWait-.8);
      growthNotify(run,"stepguard",p,"战技冷却 -0.8秒");
    }
  }
}

function growthDirectPlayer(action) {
  return Boolean(action&&action.kind!=="partner"&&!["growth","relic","reaction","terrain"].includes(action.source));
}

function growthOnDash(run) {
  if(!growthEnabled(run)||!run.perks.has("phantom_step")||run.bossScene) return;
  const p=run.player;
  const elColor=(typeof ROSTER_COLORS!=="undefined"&&ROSTER_COLORS[run.role?.galleryKit?.element])||"#c8a2ff";
  hazard(run,{x:p.x,y:p.y,kind:"circle",radius:92,tell:0.55,duration:0.18,damage:26,color:elColor,playerHazard:true,element:run.role?.galleryKit?.element||"lightning"});
  effect(run,"ring",p.x,p.y,elColor,{radius:34,life:0.55});
}

function growthOnKill(run,enemy,action) {
  if(!growthEnabled(run)||!run.perks.has("blazing_nova")||run.bossScene||action?.source==="growth") return;
  const elColor=(typeof ROSTER_COLORS!=="undefined"&&ROSTER_COLORS[run.role?.galleryKit?.element])||"#ff9a68";
  effect(run,"ring",enemy.x,enemy.y,elColor,{radius:105,life:0.36});
  sparks(run,enemy.x,enemy.y,elColor,14);
  for(const other of run.enemies) {
    if(other.hp<=0||other===enemy||distance(enemy,other)>105+other.radius) continue;
    damageEnemy(run,other,24,true,enemy,false,{kind:"growth",source:"growth",noTalent:true,noRelic:true,element:run.role?.galleryKit?.element||"fire"});
  }
  growthNotify(run,"blazing_nova",enemy,"余烬连环爆裂！");
}

function growthHitBonus(run,enemy,action) {
  if(!growthDirectPlayer(action)) return {scale:1};
  const perfectSurge = (run.player?.perfectDodgeUntil || 0) > run.time;
  const furyActive = growthEnabled(run) && run.perks.has("fury_surge") && (perfectSurge || (run.growth?.furyUntil || 0) > run.time);
  if(!growthEnabled(run)) return {scale: perfectSurge ? 1.18 : 1};
  const counter=run.perks.has("counterstep")&&run.growth.counterUntil>run.time;
  const pincer=run.perks.has("pincer")&&enemy.growthMarkUntil>run.time;
  return {scale:1+(counter ? .32 : 0)+(pincer ? .24 : 0)+(perfectSurge ? .18 : 0)+(furyActive ? .35 : 0),counter,pincer};
}

function growthPulse(run,origin,count,amount,range,exclude=null,color="#aff0df") {
  const targets=run.enemies.filter(e=>e.hp>0&&e!==exclude&&distance(origin,e)<=range+e.radius&&crewClearPath(run,origin,e))
    .sort((a,b)=>distance(origin,a)-distance(origin,b)).slice(0,count);
  for(const target of targets) {
    if(run.bossScene||run.mode!=="battle") break;
    effect(run,"element-chain",origin.x,origin.y,color,{toX:target.x,toY:target.y,life:.35});
    damageEnemy(run,target,amount,true,origin,false,{kind:"growth",source:"growth",noTalent:true,noRelic:true,element:"physical"});
  }
  return targets.length;
}

function growthAfterHit(run,enemy,action,dealt,bonus,exposed=false) {
  if(!growthEnabled(run)||dealt<=0||run.bossScene||!action||action.source==="growth") return;
  if(action.kind==="partner") {
    growthAdventureEvent(run,"hit",{actor:"partner",kind:relicActionKind(action),enemy,point:enemy,dealt,exposed});
    if(run.perks.has("pincer")&&enemy.hp>0&&!(enemy.growthMarkReady>run.time)) {
      enemy.growthMarkUntil=run.time+4;
      enemy.growthMarkReady=run.time+4;
      growthNotify(run,"pincer",enemy,"协攻标记 · 等待主角命中");
    }
    return;
  }
  if(!growthDirectPlayer(action)) return;
  growthAdventureEvent(run,"hit",{actor:"player",kind:relicActionKind(action),enemy,point:enemy,dealt,exposed});
  if(bonus.counter) {
    run.growth.counterUntil=0;
    growthNotify(run,"counterstep",enemy,"反击命中");
    growthAdventureEvent(run,"counter",{enemy,point:enemy,dealt});
    if(run.perks.has("counterwave")&&growthPulse(run,enemy,2,14,120,enemy,"#9cdefc")) growthNotify(run,"counterwave",enemy,"反击波及附近敌人");
  }
  if(bonus.pincer) {
    enemy.growthMarkUntil=0;
    growthNotify(run,"pincer",enemy,"伙伴标记已引爆");
    growthAdventureEvent(run,"pincer",{enemy,point:enemy,dealt});
    if(run.perks.has("crossfire")&&growthPulse(run,enemy,2,12,130,null,"#a2edc3")) growthNotify(run,"crossfire",enemy,"合势追加伤害");
  }
  if(run.perks.has("rally")&&run.growth.rallyUntil>run.time&&run.partner) {
    run.growth.rallyUntil=0;
    run.partner.readyAt=Math.max(run.time,run.partner.readyAt-1.2);
    growthNotify(run,"rally",run.player,"伙伴战技冷却 -1.2秒");
    growthAdventureEvent(run,"rally",{enemy,point:run.player,dealt});
    if(run.perks.has("concord")) {
      gainPartnerCharge(run.partner,9);
      run.player.skillWait=Math.max(0,run.player.skillWait-.6);
      growthNotify(run,"concord",run.player,"伙伴充能 +9 · 主角冷却 -0.6秒");
    }
  }
  if(run.perks.has("frost_shard")&&["normal","charged"].includes(action.kind)) {
    run.growth.counts.frostHits=(run.growth.counts.frostHits||0)+1;
    if(run.growth.counts.frostHits%2===0 && growthPulse(run,run.player,1,22,210,null,"#9ef0ff")) {
      growthNotify(run,"frost_shard",enemy,"霜刃追击！");
    }
  }
  if(run.perks.has("golden_siphon")&&bonus?.crit&&growthReady(run,"golden_siphon",1.2)) {
    const p=run.player;
    p.hp=Math.min(p.maxHp,p.hp+3);
    effect(run,"ring",enemy.x,enemy.y,"#ffe68a",{radius:88,life:0.30});
    for(const other of run.enemies) {
      if(other.hp<=0||other===enemy||distance(enemy,other)>88+other.radius) continue;
      damageEnemy(run,other,14,true,enemy,false,{kind:"growth",source:"growth",noTalent:true,noRelic:true,element:"physical"});
    }
    growthNotify(run,"golden_siphon",p,"金辉汲取 +3 生命");
  }
}

function growthPartnerCast(run,burst=false) {
  growthAdventureEvent(run,"partner-cast",{point:run.partner||run.player,burst});
  if(growthEnabled(run)&&run.perks.has("rally")&&growthReady(run,"rally",5)) {
    run.growth.rallyUntil=run.time+4;
    growthNotify(run,"rally",run.player,"4秒内主角命中可缩短伙伴冷却");
  }
}

function growthReaction(run,enemy,actor,reaction="") {
  if(!growthEnabled(run)||!["player","partner"].includes(actor)||run.bossScene) return;
  const p=run.player;
  growthAdventureEvent(run,"reaction",{enemy,point:enemy,actor,reaction});
  buildReaction(run,enemy);
  if(run.perks.has("conduit")&&growthReady(run,"conduit",4)) {
    p.energy=Math.min(p.maxEnergy,p.energy+6);
    growthNotify(run,"conduit",p,"反应触发引线");
    if(run.perks.has("circuit")) {
      p.skillWait=Math.max(0,p.skillWait-1);
      relicCharge(run,"player",5);
      if(run.partner) relicCharge(run,"partner",5);
      growthNotify(run,"circuit",p,"大招充能 +5 · 战技冷却 -1秒");
    }
  }
  if(run.perks.has("spill")&&growthReady(run,"spill",2)) {
    const cascade=run.perks.has("cascade");
    if(growthPulse(run,enemy,cascade?2:1,cascade?16:12,150,null,"#dbc0ff")) {
      growthNotify(run,cascade?"cascade":"spill",enemy,"元素连锁冲击");
    }
  }
  if(run.perks.has("thunder_chain")&&growthReady(run,"thunder_chain",1.6)) {
    if(growthPulse(run,enemy,3,22,190,null,"#c896ff")) {
      growthNotify(run,"thunder_chain",enemy,"雷链过载 · 3目标弹射！");
    }
  }
}

function growthRoomOffers(run) {
  const event=GROWTH_EVENTS[run.room.eventType];
  if(!event||run.room.claimed||run.room.eventState) return [];
  const decline={id:"event-leave",label:"离开",detail:"安全返回道路。",group:"general"};
  const choice=(id,label,detail,group="general",extra={})=>({id,label,detail,group,...extra});
  let options;
  switch(event.kind) {
    case "sacrifice": {
      const cost=Math.ceil(run.player.maxHp*.20);
      options=[choice("event-sacrifice","献祭生命","消耗 "+cost+" 点生命，获得22金币和一次强化选择。","dodge",{disabled:run.player.hp<=cost+5,cost})];break;
    }
    case "trade":
      options=[choice("event-trade","换取心得","14金币，获得一次强化选择。","element",{cost:14,disabled:run.coins<14}),
        choice("event-supply","换取药材","8金币，恢复30生命。","general",{cost:8,disabled:run.coins<8})];break;
    case "puzzle":
      options=event.answers.map((answer,index)=>choice("event-answer-"+index,answer,"确认后立即结算铭文机关。","element"));break;
    case "secret":
      options=[choice("event-safe","带走补给","金币 +12，生命 +12。"),
        choice("event-start","开启深层封印","两波守卫，清场后获得强化与金币。","dodge")];break;
    case "forge_refine": {
      const curW=WEAPONS[run.player.primary];
      const curRef=typeof runWeaponRefineLevel==="function"?runWeaponRefineLevel(run,run.player.primary):5;
      options=[
        choice("event-refine",curRef<5?`免费精炼 ${curW?.name||"当前武器"} (精${curRef}→精${curRef+1})`:"当前武器已满精五",
          "炉火淬炼使武器精炼等级 +1（最高精五，伤害 +10%）。","general",{disabled:curRef>=5}),
        choice("event-forge-new","锻造一把高星随机武器","必定锻造 4★/5★ 本职业武器收入背包（重复将自动精炼）。","element")
      ];break;
    }
    case "relic_vault":
      options=[choice("event-relics","开启秘匣 · 领取 2 件高星圣遗物","获得 2 件 4★/5★ 圣遗物进入背包，按 B 随时自由搭配。","partner")];break;
    case "talent_shrine":
      options=[choice("event-talent","参悟石碑 · 天赋点 +2","获得 2 点天赋启迪点并回复 25 生命，按 B 在背包自由加点/洗点。","element")];break;
    case "campfire":
      options=[
        choice("event-camp-cook","架锅烹饪 · 领取 2 道随机料理","获得 1 道攻击/药剂增益料理 + 1 道恢复/复活料理收入背包。","general"),
        choice("event-camp-spec","小火慢炖 · 制作专属特色料理","制作当前角色的专属特色料理（无特色料理则随机高星料理）并回复 20 生命。","partner")
      ];break;
    default:
      options=[choice("event-start",event.kind==="defense"?"开始守护":event.kind==="curse"?"接受诅咒":"开始试炼",
        event.kind==="curse"?"成功获得30金币和强化。":event.kind==="defense"?"成功获得18金币、18生命和强化。":"成功获得18金币和强化。",
        event.kind==="defense"?"partner":event.kind==="curse"?"dodge":"element")];
  }
  return [...options,decline];
}

function chooseGrowthEvent(run,id) {
  if(quickBranchLocked(run,run.room)) return false;
  const offer=growthRoomOffers(run).find(item=>item.id===id&&!item.disabled);
  if(!offer) return false;
  const room=run.room,p=run.player,event=GROWTH_EVENTS[room.eventType];
  if(id==="event-leave") {
    room.claimed=true;room.cleared=true;run.growth.eventsSkipped++;
    closeInteraction(run);return true;
  }
  commitQuickBranch(run,room);
  if(id==="event-start") {
    const cart=run.terrainState?.cart,track=terrainTile(run,"cart");
    const point=cart&&track?{x:cart.x,y:track.y}:findOpenPoint(run,480,244,16,(x,y)=>distance(p,{x,y})>=76);
    room.eventState={active:true,failed:false,elapsed:0,integrity:event.integrity||60,
      maxIntegrity:event.integrity||60,point,activations:0};
    run.panel=null;startRoomEncounter(run);
    if(event.kind==="curse") {p.armor=0;p.armorDelay=Math.max(p.armorDelay,.5);}
    run.events.push({type:"message",text:event.detail});return true;
  }
  room.claimed=true;room.cleared=true;
  let reward=false,success=true;
  if(id==="event-sacrifice") {
    const before=p.hp;p.hp-=offer.cost;
    characterEvent(run,"life",{before,amount:p.hp-before,source:"event"});
    giveSupplies(run,{coins:22,source:"locker",origin:id});reward=true;
  } else if(id==="event-trade"||id==="event-supply") {
    run.coins-=offer.cost;
    if(id==="event-trade") reward=true;
    else giveSupplies(run,{hp:30,energy:30,source:"locker",origin:id});
  } else if(id.startsWith("event-answer-")) {
    success=Number(id.slice(-1))===event.correct;
    giveSupplies(run,{coins:success?15:4,energy:success?20:0,source:"locker",origin:id});
    reward=success;
    run.events.push({type:"message",text:success?"铭文封印解除":"铭文解读失败 · 仅获得少量金币"});
  } else if(id==="event-refine") {
    if(typeof refineRunWeapon==="function") refineRunWeapon(run,run.player.primary);
  } else if(id==="event-forge-new") {
    if(typeof rollRunWeaponId==="function"&&typeof addRunWeapon==="function") addRunWeapon(run,rollRunWeaponId(run,"forge"),true);
  } else if(id==="event-relics") {
    if(typeof addRunRelic==="function") {addRunRelic(run,run.route?.[run.areaIndex],4);addRunRelic(run,run.route?.[run.areaIndex],5);}
  } else if(id==="event-talent") {
    if(run.bag) run.bag.talentPoints+=2;
    giveSupplies(run,{hp:25,source:"locker",origin:id});
    run.events.push({type:"message",text:"参悟启迪碑！天赋点 +2（按 B 打开背包加点）"});
  } else if(id==="event-camp-cook") {
    if(typeof rollRunFoodId==="function"&&typeof addRunFood==="function") {
      addRunFood(run,rollRunFoodId(run,Math.random()<0.5?"atk":"potion"),1);
      addRunFood(run,rollRunFoodId(run,Math.random()<0.4?"revive":"heal"),1);
    }
  } else if(id==="event-camp-spec") {
    const heroSpec=typeof FOOD_BY_HERO!=="undefined"?FOOD_BY_HERO.get(run.role?.name):null;
    const fid=heroSpec?heroSpec.id:(typeof rollRunFoodId==="function"?rollRunFoodId(run,"atk"):null);
    if(fid&&typeof addRunFood==="function") addRunFood(run,fid,1);
    giveSupplies(run,{hp:20,source:"locker",origin:id});
  } else giveSupplies(run,{coins:12,hp:12,energy:24,source:"locker",origin:id});
  if(success) run.growth.eventsWon++;else run.growth.eventsFailed++;
  closeInteraction(run);
  if(reward) openGrowthReward(run,event.name);
  return true;
}

function stepGrowthEvent(run,dt) {
  const room=run.room,state=room?.eventState;
  if(!state?.active||state.failed||run.mode!=="battle") return;
  const event=GROWTH_EVENTS[room.eventType];
  state.elapsed+=dt;
  if(event.kind==="timed") state.failed=state.elapsed>=event.seconds;
  if(event.kind==="curse") {run.player.armor=0;run.player.armorDelay=Math.max(run.player.armorDelay,.5);}
  if(event.kind==="defense") {
    if(room.eventType==="cartguard"&&run.terrainState.cart) state.point.x=run.terrainState.cart.x;
    const attackers=run.enemies.filter(e=>e.hp>0&&distance(e,state.point)<90&&crewClearPath(run,e,state.point));
    const cold=event.cold&&distance(run.player,state.point)>150?2.1:0;
    state.integrity=Math.max(0,state.integrity-(Math.min(3,attackers.length)*3.5+cold)*dt);
    state.failed=state.integrity<=0;
  }
  if(state.failed) run.events.push({type:"message",text:"额外目标失败 · 击败剩余守卫后可离开"});
}

function growthAfterRoom(run,room) {
  if(!growthEnabled(run)) return false;
  growthAdventureEvent(run,"clear",{room,point:run.player});
  if(room.type==="event"&&room.eventState?.active) {
    const state=room.eventState,event=GROWTH_EVENTS[room.eventType];
    if(event.activation&&eventTerrainActivations(run)<event.activation) state.failed=true;
    state.active=false;room.claimed=true;
    if(state.failed) {
      run.growth.eventsFailed++;
      giveSupplies(run,{coins:7,energy:16,source:"locker",origin:"event-failed"});
      run.events.push({type:"message",text:"挑战已结束 · 获得基础补给"});
      return false;
    }
    run.growth.eventsWon++;
    giveSupplies(run,{coins:event.kind==="curse"?30:18,energy:25,hp:event.kind==="defense"?18:0,source:"locker",origin:"event-clear"});
    return openGrowthReward(run,GROWTH_EVENTS[room.eventType].name+" · 目标达成");
  }
  if(room.type==="elite") {
    return openGrowthReward(run,"地区首领挑战 · 胜利奖励");
  }
  if(room.type==="battle") {
    const count=(run.growth.battleCount[run.areaIndex]||0)+1;
    run.growth.battleCount[run.areaIndex]=count;
    if((run.areaIndex===0&&count===1)||(run.areaIndex>0&&count===3))
      return openGrowthReward(run,count===1?"首战奖励":"区域探索奖励");
  }
  return false;
}

function growthEventStatus(run) {
  const state=run.room?.eventState;
  if(!state?.active) return "";
  if(state.failed) return "额外目标失败 · 清理剩余守卫";
  const event=GROWTH_EVENTS[run.room.eventType];
  const activation=event.activation?" · 机关 "+Math.min(event.activation,Math.max(0,eventTerrainActivations(run)))+"/"+event.activation:"";
  if(event.kind==="timed") return "限时试炼 · 剩余 "+Math.max(0,Math.ceil(event.seconds-state.elapsed))+" 秒"+activation;
  if(event.kind==="defense") return event.target+" "+Math.ceil(state.integrity)+"/"+(state.maxIntegrity||event.integrity)+activation;
  if(event.kind==="curse") return "诅咒试炼进行中";
  return event.name+activation+" · 清理守卫";
}
