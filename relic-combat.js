"use strict";

const RELIC_STAT_CAPS = {hp:22,armor:24,power:22,normal:25,charged:25,skill:25,burst:25,plunge:25,
  physical:22,crit:16,critDamage:30,recharge:25,mastery:24,defense:18,heal:24,shield:25,
  move:12,dash:18,haste:18,fire:22,water:22,ice:22,lightning:22,wind:22,stone:22,grass:22};

function relicStat(run,stat,actor="player") {
  const loadout=run.relicActive?.[actor];
  if(!loadout) return 0;
  let value=loadout.stats[stat]||0;
  for(const buff of loadout.buffs.values()) {
    if(buff.until>run.time&&buff.stat===stat) value+=buff.amount;
  }
  return Math.min(RELIC_STAT_CAPS[stat]||25,value);
}

function prepareRelicLoadout(run,hero,partner) {
  run.relicActive={player:relicLoadout("hero:"+hero),
    partner:partner?relicLoadout("partner:"+partner.id):null};
  run.relicLoot=[];
  run.relicTriggers=0;
  syncWeaponLimits(run);
  run.player.hp=run.player.maxHp;
  run.player.armor=run.player.maxArmor;
  if(run.partner) run.partner.chargeRate*=1+relicStat(run,"recharge","partner")/100;
}

function relicActionKind(action) {
  return action?.plunge?"plunge":action?.relicKind||action?.kind||"normal";
}

function relicAttackActor(action) {
  return action?.kind==="partner"?"partner":"player";
}

function relicAdjustHit(run,enemy,hit,action) {
  if(!run.relicActive||["terrain","reaction","relic"].includes(action?.source)||action?.noRelic) return hit;
  const actor=relicAttackActor(action),kind=relicActionKind(action);
  const element=normalizeElement(action?.element)||"physical";
  const rate=Math.min(44,relicStat(run,"power",actor)+relicStat(run,kind,actor)+relicStat(run,element,actor));
  let value=hit.value*(1+rate/100),crit=hit.crit;
  const critChance=relicStat(run,"crit",actor);
  if(!crit&&critChance>0&&Math.random()*100<critChance) {crit=true;value*=1.5;}
  if(crit) value*=1+relicStat(run,"critDamage",actor)/150;
  // Existing damage curves and per-action budgets remain in control.
  return {...hit,value,crit};
}

function relicCharge(run,actor,amount) {
  if(actor==="partner"&&run.partner) run.partner.charge=Math.min(PARTNER_BURST_MAX,run.partner.charge+amount);
  else {
    const state=run.player.gallery||run.player.special;
    if(state) state.power=Math.min(ULTIMATE_MAX,(state.power||0)+amount);
  }
}

function relicCondition(run,key,data,actor) {
  const p=run.player,e=data.enemy;
  const kind=data.kind||relicActionKind(data.action);
  const element=normalizeElement(data.element||data.action?.element)||"physical";
  const from=actor==="partner"?run.partner:p;
  switch(key) {
    case "always":return true;
    case "normal":case "charged":case "skill":case "burst":case "plunge":return kind===key;
    case "physical":case "fire":case "water":case "ice":case "lightning":case "wind":case "stone":case "grass":return element===key;
    case "critical":return Boolean(data.critical);
    case "exposed":return Boolean(data.exposed);
    case "lowHp":return p.hp<p.maxHp*.45;
    case "highHp":return p.hp>p.maxHp*.75;
    case "highEnemy":return e&&data.hpBefore>e.maxHp*.60;
    case "shielded":return p.armor>0||p.weaponShield>0||run.partner?.shield>0;
    case "frozen":return Boolean(data.frozen||e?.rosterFrozenUntil>run.time);
    case "near":return e&&from&&distance(from,e)<=135;
    case "far":return e&&from&&distance(from,e)>=145;
    case "partner":return Boolean(run.partner);
    case "lowEnergy":return p.energy<p.maxEnergy*.35;
    case "different":return Boolean(run.partner&&run.role.galleryKit&&PARTNER_ELEMENTS[run.partner.entry.element]!==run.role.galleryKit.element);
    case "form":return Boolean(rosterForm(run)||p.special?.overdrive>0);
    case "fullCharge":return actor==="partner"?run.partner?.charge>=PARTNER_BURST_MAX*.8:(p.gallery?.power||p.special?.power||0)>=ULTIMATE_MAX*.8;
    case "many":return run.enemies.filter(enemy=>enemy.hp>0).length>=3;
    case "boss":return e&&ENEMIES[e.kind].boss;
    default:return data.reaction===key||(key==="swirl"&&data.reaction==="iceSwirl");
  }
}

function relicBuff(run,set,actor,stat,amount,duration) {
  const loadout=run.relicActive?.[actor];
  if(loadout) loadout.buffs.set(set.id,{stat,amount,until:run.time+duration});
}

function relicPulse(run,actor,data,amount) {
  const origin=data.enemy||run.player;
  const targets=run.enemies.filter(e=>e.hp>0&&distance(e,origin)<=105&&mobVisible(run,origin,e))
    .sort((a,b)=>distance(origin,a)-distance(origin,b)).slice(0,2);
  if(!targets.length) return false;
  effect(run,"burst",origin.x,origin.y,"#f5d08a",{radius:48,life:.32});
  for(const enemy of targets) {
    if(run.bossScene) break;
    damageEnemy(run,enemy,amount,true,origin,false,{kind:"relic",source:"relic",noTalent:true,noRelic:true,element:"physical"});
  }
  return true;
}

function applyRelicRule(run,set,actor,data) {
  const [, ,type,amount,duration,,stat]=set.rule,p=run.player;
  switch(type) {
    case "buff":relicBuff(run,set,actor,stat,amount,duration);return true;
    case "teamBuff":
      relicBuff(run,set,"player",stat,amount,duration);
      relicBuff(run,set,"partner",stat,amount,duration);return true;
    case "shield": return false;
    case "heal": {
      if(p.hp>=p.maxHp||p.hp<=0) return false;
      p.hp=Math.min(p.maxHp,p.hp+amount);
      effect(run,"burst",p.x,p.y,"#9ee7ad",{radius:30,life:.35});return true;
    }
    case "energy":
      if(p.energy>=p.maxEnergy) return false;
      p.energy=Math.min(p.maxEnergy,p.energy+amount);return true;
    case "charge":relicCharge(run,actor,amount);return true;
    case "teamCharge":relicCharge(run,"player",amount);if(run.partner) relicCharge(run,"partner",amount);return true;
    case "cooldown":
      if(actor==="partner"&&run.partner) {
        if(run.partner.readyAt<=run.time) return false;
        run.partner.readyAt=Math.max(run.time,run.partner.readyAt-amount);
      } else {
        if(p.skillWait<=0) return false;
        p.skillWait=Math.max(0,p.skillWait-amount);
      }return true;
    case "pulse":return run.mode==="battle"&&relicPulse(run,actor,data,amount);
    case "sacrifice":
      if(p.energy<6) return false;
      p.energy-=6;relicBuff(run,set,actor,stat,amount,duration);return true;
    default:return false;
  }
}

function relicEvent(run,event,actor="player",data={}) {
  if(!run.relicActive||run.bossScene||run.relicResolving||
    (!["battle","explore"].includes(run.mode)&&event!=="clear")) return;
  const actors=actor==="team"?["player","partner"]:[actor];
  run.relicResolving=true;
  try {
    const used=new Set();
    for(const owner of actors) {
      const loadout=run.relicActive[owner];
      if(!loadout) continue;
      for(const set of loadout.rules) {
        if(run.bossScene) break;
        const [trigger,conditions,,,,cooldown]=set.rule;
        if(trigger!==event||used.has(set.id)||(loadout.ready.get(set.id)||0)>run.time||
          !conditions.every(key=>relicCondition(run,key,data,owner))) continue;
        if(!applyRelicRule(run,set,owner,data)) continue;
        used.add(set.id);
        loadout.ready.set(set.id,run.time+cooldown);
        loadout.activations[set.id]=(loadout.activations[set.id]||0)+1;
        run.relicTriggers++;
        run.events.push({type:"talent",name:"圣遗物 · "+set.name,detail:relicRuleText(set).split("。")[0]});
      }
    }
  } finally {run.relicResolving=false;}
}

function relicBattleSummary(run) {
  const player=run.relicActive?.player,partner=run.relicActive?.partner;
  const active=[...new Set([...(player?.rules||[]),...(partner?.rules||[])].map(set=>set.name))];
  const pieces=(player?.items.length||0)+(partner?.items.length||0);
  return pieces?`${pieces} 件 · ${active.length?active.join("、"):"散件搭配"} · 触发 ${run.relicTriggers||0} 次`:"尚未装备圣遗物";
}
