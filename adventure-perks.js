"use strict";

Object.assign(GROWTH_GROUPS,{
  weapon:{name:"兵器节奏",color:"#f2a984",icon:"兵"},
  skill:{name:"战技与招式",color:"#e9ba78",icon:"技"},
  terrain:{name:"地形运用",color:"#a0d5c1",icon:"地"}
});

// Six additional effects in each of seven categories. Values are deliberately
// modest and every triggered effect has its own cooldown.
const ADVENTURE_PERK_ROWS = [
  ["windveil","回风护身","dodge","dodge",6,[],[["heal",4]],"成功闪避时回复4点生命。"],
  ["evasion-quickdraw","电光拔刃","dodge","dodge",4,[],[["attack",.24]],"成功闪避时立即缩短普攻剩余冷却0.24秒。"],
  ["survival-breath","危途回息","dodge","dodge",12,["lowHp"],[["heal",5]],"生命低于45%时成功闪避，回复5点生命。"],
  ["dashpulse","疾风踏击","dodge","dash",6,[],[["pulse",8,1,75]],"战斗中主动闪避，近处最多1个敌人受到8点冲击伤害。"],
  ["returnflow","回刃蓄力","dodge","counter",5,[],[["skill",.7]],"避锋反击命中后，战技冷却减少0.7秒。","counterstep"],
  ["footwork","疾步余势","dodge","dodge",5,[],[["dash",.22]],"御风回息触发时额外缩短闪避冷却0.22秒。","windstep"],

  ["ally-charge","携手聚能","partner","partner-cast",6,[],[["charge",4]],"伙伴释放技能时，主角大招充能增加4点。"],
  ["field-med","同舟疗护","partner","partner-cast",8,["lowHp"],[["heal",5]],"生命低于45%时伙伴释放技能，主角回复5点生命。"],
  ["ally-ward","守望援护","partner","partner-cast",7,[],[["heal",4]],"伙伴释放技能，为主角回复4点生命。"],
  ["ally-replenish","战友协同","partner","hit",6,["partner"],[["charge",4]],"伙伴成功命中敌人时，为主角增加4点大招充能。"],
  ["follow-exposed","乘隙追援","partner","pincer",5,[],[["pulse",10,1,95]],"并肩连击引爆标记时，额外攻击范围内1个敌人，造成10点伤害。","pincer"],
  ["concord-ring","互为援手","partner","rally",5,[],[["heal",5]],"战术呼应触发时，主角回复5点生命。","rally"],

  ["reaction-charge","元素蓄能","element","reaction",5,[],[["charge",5]],"元素反应触发时，主角大招充能增加5点。"],
  ["reaction-ward","反应甘露","element","reaction",6,[],[["heal",4]],"元素反应触发时回复4点生命。"],
  ["reaction-skill","四象回转","element","reaction",5,[],[["skill",.55]],"元素反应触发时，战技剩余冷却减少0.55秒。"],
  ["reaction-heal","元素甘露","element","reaction",8,["lowHp"],[["heal",4]],"生命低于45%时触发反应，回复4点生命。"],
  ["reaction-stagger","元素缚足","element","reaction",6,[],[["slow",.8]],"触发反应时，目标额外减速0.8秒。"],
  ["reaction-shock","回响之环","element","reaction",5,[],[["pulse",8,1,115]],"拥有余波扩散后，触发反应时额外造成一次8点连锁伤害。","spill"],

  ["light-refill","顺势蓄势","weapon","hit",3,["player","normal"],[["charge",2]],"主角普攻命中时增加2点大招充能。"],
  ["heavy-cycle","蓄击连环","weapon","hit",5,["player","charged"],[["skill",.7]],"主角重击命中时，战技冷却减少0.7秒。"],
  ["weapon-armor","破绽回息","weapon","hit",5,["player","exposed"],[["heal",4]],"主角击中敌人收招破绽时回复4点生命。"],
  ["weapon-close","贴身震击","weapon","hit",5,["player","weapon","near"],[["pulse",8,1,82]],"近战武器在80范围内命中时波及1个敌人，造成8点追加伤害。",null,"melee"],
  ["weapon-far","远矢蓄势","weapon","hit",5,["player","weapon","far"],[["charge",4]],"弓或法器在160距离外命中敌人，增加4点大招充能。",null,"ranged"],
  ["weapon-boss","攻坚蓄势","weapon","hit",6,["player","boss"],[["charge",4]],"主角命中首领时，额外回复4点大招充能。"],

  ["skill-refill","灵刃蓄势","skill","hit",5,["player","skill"],[["charge",4]],"战技成功命中时增加4点大招充能。",null,"skill"],
  ["skill-guard","技后回息","skill","hit",5,["player","skill"],[["heal",4]],"战技成功命中时回复4点生命。",null,"skill"],
  ["skill-recharge","绝式回转","skill","hit",6,["player","burst"],[["skill",1]],"大招命中敌人时，战技冷却减少1秒。",null,"burst"],
  ["skill-reserve","余能回响","skill","hit",12,["player","burst"],[["charge",6]],"大招命中时回复6点大招充能。",null,"burst"],
  ["core-echo","遗招余波","skill","core",5,[],[["pulse",12,1,110]],"继承的首领招式命中触发时，附近额外1个敌人受到12点伤害。",null,"core"],
  ["core-recovery","招式回收","skill","core",6,[],[["core",.75]],"触发继承招式后，其冷却减少0.75秒。",null,"core"],

  ["terrain-entry","应地蓄势","terrain","terrain-enter",8,[],[["charge",4]],"战斗中首次踏入特色地形，增加4点大招充能。"],
  ["terrain-maneuver","踏地回息","terrain","terrain-dash",6,[],[["heal",3]],"在特色地形内闪避时回复3点生命。"],
  ["terrain-operator","熟练机关","terrain","terrain-activate",5,[],[["skill",.7]],"主动激活地形机关时，战技冷却缩短0.7秒。",null,"control"],
  ["terrain-impact","地脉蓄能","terrain","terrain-impact",3,[],[["charge",3]],"借地形造成实际伤害时，主角大招充能增加3点。",null,"hazard"],
  ["terrain-control","机关疗愈","terrain","terrain-activate",6,[],[["heal",4]],"主动激活地形机关时回复4点生命。",null,"control"],
  ["terrain-retreat","离险疾行","terrain","terrain-leave",5,[],[["dash",.25]],"脱离特色地形时，闪避冷却缩短0.25秒。"],

  ["scavenge","乘势蓄能","general","kill",4,[],[["charge",4]],"主角或伙伴击败敌人时增加4点大招充能。"],
  ["safe-clear","凯旋疗伤","general","clear",0,[],[["heal",6]],"每次清理战斗房恢复6点生命。"],
  ["clear-gold","战后搜寻","general","clear",0,[],[["coins",5]],"每次清理战斗房额外获得5金币。"],
  ["clear-resupply","行军蓄势","general","clear",0,[],[["charge",12]],"每次清理战斗房额外增加12点大招充能。"],
  ["armor-emergency","险境喘息","general","hurt",12,["lowHp"],[["heal",8]],"生命低于45%且受到实际生命伤害时回复8点生命。"],
  ["surge","乘胜回技","general","kill",5,[],[["skill",.6]],"主角或伙伴击败敌人时缩短战技冷却0.6秒。"]
];
const ADVENTURE_PERKS=Object.fromEntries(ADVENTURE_PERK_ROWS.map(([id,name,group,event,cooldown,conditions,effects,description,requires,eligibility])=>[
  id,{name,group,event,cooldown,conditions,effects,requires,eligibility,
    detail:description+(cooldown?" 每"+cooldown+"秒至多触发一次。":"")}
]));
Object.assign(GROWTH_PERKS,ADVENTURE_PERKS);
Object.assign(RUN_PERKS,ADVENTURE_PERKS);

function adventurePerkEligible(run,perk) {
  const kind=run.weaponKind||arsenalWeapon(run)?.kind;
  if(perk.eligibility==="melee") return ["greatsword","sword","polearm"].includes(kind);
  if(perk.eligibility==="ranged") return ["bow","catalyst"].includes(kind);
  if(perk.eligibility==="skill") return Boolean(run.role.galleryKit||run.role.skill||run.role.special);
  if(perk.eligibility==="burst") return Boolean(run.player.gallery||run.player.special);
  if(perk.eligibility==="core") return Boolean(run.player.core);
  if(perk.group==="terrain") {
    const regions=run.route.slice(run.areaIndex);
    if(perk.eligibility==="control") return regions.some(id=>id!=="snezhnaya");
    if(perk.eligibility==="hazard") return regions.some(id=>!["fontaine","snezhnaya"].includes(id));
    return Boolean(regions.length);
  }
  return true;
}

function adventurePerkCondition(run,key,data) {
  const p=run.player,enemy=data.enemy;
  switch(key) {
    case "lowHp":return p.hp<p.maxHp*.45;
    case "player":return data.actor==="player";
    case "partner":return data.actor==="partner";
    case "weapon":return ["normal","charged","plunge"].includes(data.kind);
    case "near":return enemy&&distance(p,enemy)<=80+enemy.radius;
    case "far":return enemy&&distance(p,enemy)>=160;
    case "boss":return enemy&&Boolean(ENEMIES[enemy.kind]?.boss);
    case "exposed":return Boolean(data.exposed);
    default:return data.kind===key;
  }
}

function applyAdventurePerkEffect(run,effectSpec,data,perk) {
  const [kind,amount,count,range]=effectSpec,p=run.player;
  switch(kind) {
    case "energy": { const before=p.energy;p.energy=Math.min(p.maxEnergy,p.energy+amount);return p.energy>before; }
    case "armor": return false;
    case "heal": return healCharacter(run,amount,"growth")>0;
    case "coins":run.coins+=amount;return true;
    case "charge": {
      const gauge=p.gallery||p.special,before=gauge?.power;
      if(!gauge)return false;
      relicCharge(run,"player",amount);
      return gauge.power>before;
    }
    case "ward": return false;
    case "pulse":return growthPulse(run,data.point||data.enemy||p,count,amount,range,null,GROWTH_GROUPS[perk.group].color)>0;
    case "slow":
      if(!data.enemy||data.enemy.hp<=0)return false;
      data.enemy.slow=Math.max(data.enemy.slow,amount);
      return true;
    default: {
      const key={skill:"skillWait",dash:"dash",attack:"attack",core:"coreWait"}[kind];
      if(!key||p[key]<=0) return false;
      p[key]=Math.max(0,p[key]-amount);
      return true;
    }
  }
}

function growthAdventureEvent(run,event,data={}) {
  if(!growthEnabled(run)||(event!=="clear"&&run.mode!=="battle")||run.bossScene) return;
  if(event==="core") buildCore(run,data);
  if(event==="terrain-activate"&&run.room?.eventState?.active) {
    const state=run.room.eventState;state.activations=(state.activations||0)+1;
  }
  for(const id of run.perks) {
    const perk=ADVENTURE_PERKS[id];
    if(!perk||perk.event!==event||!perk.conditions.every(key=>adventurePerkCondition(run,key,data))
        ||(run.growth.ready[id]||0)>run.time) continue;
    let applied=false;
    for(const rule of perk.effects) if(applyAdventurePerkEffect(run,rule,data,perk)) applied=true;
    if(!applied)continue;
    run.growth.ready[id]=run.time+perk.cooldown;
    growthNotify(run,id,data.point||data.enemy||run.player,"局内强化已触发");
  }
}
