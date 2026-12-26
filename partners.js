"use strict";

const PARTNERS = new Map(PARTNER_ROSTER.map(entry => [entry.id, entry]));
const PARTNER_ELEMENTS = {火: "fire", 水: "water", 草: "grass", 雷: "lightning", 岩: "stone", 冰: "ice", 风: "wind"};
const PARTNER_ATTACKS = {
  单手剑: {range: 170, damage: 22, visual: "cut"}, 双手剑: {range: 156, damage: 26, visual: "cleave"},
  长柄武器: {range: 220, damage: 21, visual: "thrust"}, 弓: {range: 350, damage: 16, visual: "arrow"},
  法器: {range: 290, damage: 18, visual: "pulse"}
};

function partnerPortraitUrl(entry) {
  return entry.portrait.split("/").map(encodeURIComponent).join("/") + "?v=hd15";
}

function partnerWeaponKind(entry) {
  return Object.keys(ARSENAL_TYPES).find(kind => ARSENAL_TYPES[kind].label === entry.weapon);
}

function canEquipPartnerWeapon(entry, id) {
  const weapon = WEAPONS[id];
  return Boolean(entry && weapon?.number && weapon.kind === partnerWeaponKind(entry));
}

function partnerWeapon(entry, id) {
  return WEAPONS[canEquipPartnerWeapon(entry, id) ? id : BASIC_WEAPONS[partnerWeaponKind(entry)]];
}

function partnerLoadout(entry, id) {
  const weapon = partnerWeapon(entry, id);
  const profile = PARTNER_ATTACKS[entry.weapon];
  const stat=name=>Math.min(45,(WEAPON_SUBSTATS[weapon.substat]===name?weapon.subAmount:0)+weapon.passives
    .filter(rule=>rule.event==="always"&&rule.stat===name&&!rule.hpAbove&&!rule.hpBelow&&!rule.near&&!rule.fullEnergy&&!rule.shield&&!rule.partner&&!rule.different)
    .reduce((sum,rule)=>sum+rule.value,0));
  const attackScale = (1 + (weapon.baseAttack - 23) / 100) * (1 + (stat("atk")+stat("damage")) / 100);
  const skill = partnerSkillFor(entry);
  const burst = partnerBurstFor(entry);
  const skillScale = {
    辅助: 1, 治疗: 1 + stat("hp") / 100, 护盾: 1 + stat("armor") / 100,
    副C: attackScale * (1 + stat("mastery") / 450)
  }[entry.role];
  return {weapon,
    attack: {...profile, damage: Math.round(profile.damage * 0.52 * attackScale * (1 + (stat("physical")+stat("normal")+stat("basic")) / 100)),
      interval: 2.8 + weapon.delay, crit: 5 + stat("crit"), critScale: 1.5 + stat("critDamage") / 100},
    skill: {...skill, power: Math.round(skill.power * skillScale*(1+(stat("skill")+stat("skillOrBurst"))/100)),
      cooldown: Math.round(skill.cooldown / (1 + stat("recharge") / 100) * 10) / 10},
    burst: {...burst, power: Math.round(burst.power * skillScale*(1+(stat("burst")+stat("skillOrBurst"))/100))}, chargeRate: 1 + stat("recharge") / 100
  };
}

function makePartner(entry, time, weaponId, autoSkill = true, autoBurst = false) {
  if (!entry) return null;
  const appearance = "partner/" + entry.id;
  loadAvatarTexture(appearance, PARTNER_TEXTURES[entry.id]);
  return {entry, appearance, ...partnerLoadout(entry, weaponId), autoSkill, autoBurst, targetId:null,
    x: 0, y: 0, radius: 9, facing: 1, stride: 0, walking: false,
    heading: -Math.PI / 2, readyAt: time + 1.2, attackAt: time + 0.7, castUntil: 0,
    weaponProcReady:new Map(),weaponBoost:0,weaponBoostUntil:0,
    cast: null, charge: 46, shield: 0, shieldUntil: 0};
}

function partnerFormation(player, heading, side = 1) {
  const dx = Math.cos(heading), dy = Math.sin(heading);
  return {x: player.x - dx * 32 - dy * 46 * side,
    y: player.y - dy * 32 + dx * 46 * side};
}

function positionPartner(run, heading = run.player.angle) {
  const partner = run.partner;
  if (!partner) return;
  const p = run.player;
  partner.heading = heading;
  const spots = [partnerFormation(p, partner.heading), partnerFormation(p, partner.heading, -1),
    ...[[-48, 10], [48, 10], [0, 48], [0, -48]].map(([dx, dy]) => ({x: p.x + dx, y: p.y + dy}))];
  for (const {x, y} of spots) {
    const r = partner.radius;
    if (x < FIELD.left + r || x > FIELD.right - r || y < FIELD.top + r || y > FIELD.bottom - r) continue;
    if (run.layout.cover.some(rect => overlaps(rect, x, y, r))) continue;
    Object.assign(partner, {x, y, stride: 0, walking: false});
    return;
  }
  Object.assign(partner, {x: p.x, y: p.y, stride: 0, walking: false});
}

function partnerColor(entry) {
  return ROSTER_COLORS[PARTNER_ELEMENTS[entry.element]] || "#9bf4e8";
}

function gainPartnerCharge(partner, amount) {
  partner.charge = Math.min(PARTNER_BURST_MAX, partner.charge + amount * partner.chargeRate);
}

const PARTNER_COMBAT_SPACING = {
  单手剑: {min: 44, ideal: 68, max: 112},
  双手剑: {min: 46, ideal: 64, max: 106},
  长柄武器: {min: 62, ideal: 96, max: 146},
  弓: {min: 170, ideal: 245, max: 315},
  法器: {min: 135, ideal: 195, max: 260}
};

function movePartner(run, dt) {
  const partner = run.partner, p = run.player;
  const speedMul = 1 + relicStat(run, "move", "partner") / 100;
  const start = {x: partner.x, y: partner.y};
  if (Math.hypot(p.vx, p.vy) > 20) partner.heading = Math.atan2(p.vy, p.vx);

  // Leash teleport only when really separated (e.g. room transition or extreme corner).
  const distToPlayer = distance(partner, p);
  const fighting = run.mode === "battle" && !run.bossScene && run.enemies.some(e => e.hp > 0);
  if (distToPlayer > (fighting ? 420 : 172)) {
    positionPartner(run, partner.heading);
    return;
  }

  let goalX, goalY, moveSpeed = 195;
  let activeTarget = null;
  if (fighting) {
    // Low-HP escort override for healer/shielder partners.
    const playerUrgent = (partner.entry.role === "治疗" || partner.entry.role === "护盾")
      && p.hp > 0 && p.hp / Math.max(1, p.maxHp) < 0.40;
    if (playerUrgent) {
      const esc = partnerFormation(p, partner.heading, -1);
      goalX = esc.x; goalY = esc.y;
      moveSpeed = 265;
    } else {
      // Autonomous target acquisition: prefer hero's current locked target or nearest reaction target.
      const element = PARTNER_ELEMENTS[partner.entry.element];
      const locked = run.feel?.target;
      if (locked && locked.hp > 0 && distance(partner, locked) < 380 && crewClearPath(run, partner, locked)) {
        activeTarget = locked;
      } else {
        activeTarget = partnerTarget(run, 420, partner, element);
      }
      if (activeTarget) {
        const sp = PARTNER_COMBAT_SPACING[partner.entry.weapon] || PARTNER_COMBAT_SPACING["单手剑"];
        const dx = activeTarget.x - partner.x, dy = activeTarget.y - partner.y;
        const d = Math.hypot(dx, dy) || 1;
        const nx = dx / d, ny = dy / d;
        // Strafe slowly around ideal engagement radius so partners look alive and don't stand rigidly.
        const strafeDir = (Number(partner.entry.id.slice(1)) % 2 ? 1 : -1) * Math.sin(run.time * 1.4 + Number(partner.entry.id.slice(1)));
        const tx = -ny * strafeDir, ty = nx * strafeDir;
        if (d > sp.max) {
          // Close distance to engage.
          goalX = activeTarget.x - nx * sp.ideal + tx * 22;
          goalY = activeTarget.y - ny * sp.ideal + ty * 22;
          moveSpeed = 250;
        } else if (d < sp.min) {
          // Kite/backstep away to maintain weapon range (especially bow & catalyst).
          goalX = partner.x - nx * 56 + tx * 28;
          goalY = partner.y - ny * 56 + ty * 28;
          moveSpeed = 228;
        } else {
          // Orbit gently at ideal combat range.
          goalX = partner.x + tx * 34;
          goalY = partner.y + ty * 34;
          moveSpeed = 162;
        }
      } else {
        const form = partnerFormation(p, partner.heading);
        goalX = form.x; goalY = form.y;
        moveSpeed = 195;
      }
    }
  } else {
    // Non-combat follow state.
    const form = partnerFormation(p, partner.heading);
    goalX = form.x; goalY = form.y;
    moveSpeed = distToPlayer > 72 ? 286 : 188;
  }

  // Separation vector from player so the partner never overlaps the hero's body.
  let sepX = 0, sepY = 0;
  if (distToPlayer < 42 && distToPlayer > 0.1) {
    const push = (42 - distToPlayer) * 1.8;
    sepX += (partner.x - p.x) / distToPlayer * push;
    sepY += (partner.y - p.y) / distToPlayer * push;
  }
  // Light hazard evasion so partners try to step outside incoming danger circles.
  for (const hz of run.hazards || []) {
    if (hz.kind !== "circle") continue;
    const hd = distance(partner, hz);
    const safeR = hz.radius + 18;
    if (hd < safeR && hd > 0.1) {
      const push = (safeR - hd) * 2.2;
      sepX += (partner.x - hz.x) / hd * push;
      sepY += (partner.y - hz.y) / hd * push;
    }
  }

  const moveX = (goalX - start.x) + sepX;
  const moveY = (goalY - start.y) + sepY;
  const gap = Math.hypot(moveX, moveY);
  if (gap > 6) {
    const stepSpeed = Math.min(gap - 4, moveSpeed * speedMul * dt);
    const step = stepSpeed / gap;
    slide(run, partner, moveX * step, moveY * step);
    const firstMove = distance(partner, start);
    if (gap > 16 && firstMove < dt * 16) {
      partner.stuckTime = (partner.stuckTime || 0) + dt;
      partner.slideSign ||= (partner.entry?.id?.charCodeAt(3) || 1) % 2 ? 1 : -1;
      if (partner.stuckTime > 0.75) {
        partner.slideSign = -partner.slideSign;
        partner.stuckTime = 0.2;
      }
      if (partner.stuckTime > 0.14) {
        const tx = (-moveY / gap) * partner.slideSign * stepSpeed;
        const ty = (moveX / gap) * partner.slideSign * stepSpeed;
        slide(run, partner, tx, ty);
      }
    } else if (firstMove >= dt * 24) {
      partner.stuckTime = 0;
    }
  } else {
    partner.stuckTime = 0;
  }
  const moved = distance(partner, start);
  partner.walking = moved > dt * 12;
  partner.stride += moved * 0.16;
  if (run.time >= partner.castUntil) {
    if (activeTarget) partner.facing = activeTarget.x < partner.x ? -1 : 1;
    else if (Math.abs(partner.x - start.x) > 0.12) partner.facing = Math.sign(partner.x - start.x);
  }
}

function partnerTarget(run, range, from, element = "") {
  let target = null, best=Infinity;
  for (const enemy of run.enemies) {
    const gap = distance(from, enemy);
    if (enemy.hp <= 0 || gap >= range || !crewClearPath(run, from, enemy)) continue;
    const reaction=detectElementReaction(enemy,element,run.time);
    const score=gap-(REACTION_INFO[reaction]?90:0);
    if (score<best) {target=enemy;best=score;}
  }
  return target;
}

// Support characters use a bounded version of weapon effects adapted to
// their role. Cooldowns belong to the partner and never share the hero's slot.
function partnerWeaponProc(run,event,data={}) {
  const ally=run.partner,p=run.player,weapon=ally?.weapon;
  if(!weapon||run.mode!=="battle"||run.bossScene)return;
  ally.weaponProcReady ||= new Map();
  const hit=data.enemy;
  for(const [index,rule] of weapon.passives.entries()) {
    if(rule.event!==event&&!(rule.event==="skillOrBurst"&&["skill","burst"].includes(event)))continue;
    if(rule.attack&&!weaponKindMatches(data.kind,rule.attack)||rule.crit&&!data.crit||rule.elemental&&!data.elemental||
       rule.reactions&&!rule.reactions.includes(data.reaction)||rule.enemyBelow&&(!hit||hit.hp*100>=hit.maxHp*rule.enemyBelow)||
       !satisfiesWeaponRule(run,rule)||run.time<(ally.weaponProcReady.get(index)||0)||
       rule.chance&&Math.random()>=rule.chance)continue;
    ally.weaponProcReady.set(index,run.time+Math.max(5,rule.cooldown||6));
    const value=Math.max(0,rule.value||0);
    if(["energy","seedEnergy","moonEnergy","amber","energyCycle","masteryRecharge"].includes(rule.stat)) {
      relicCharge(run,"player",Math.max(3,Math.min(9,value*.65)));
    } else if(rule.stat==="resetSkill") {
      ally.readyAt=Math.max(run.time,ally.readyAt-1.2);
    } else if(["healPct","healAttack","riposte"].includes(rule.stat)) {
      healCharacter(run,Math.min(7,Math.max(3,value*.16)),"partner-weapon");
    } else if(rule.stat==="temporaryShield") {
      // Only shielder character skills grant shields.
    } else if(hit?.hp>0&&["splash","direct","iceSplash","bounce","hpSplash","armorDamage","vortex","sunMark"].includes(rule.stat)) {
      damageEnemy(run,hit,Math.min(16,Math.max(5,weapon.baseAttack*value/180)),true,ally,false,
        {kind:"partner",relicKind:"normal",source:"partner-weapon",noTalent:true,noRelic:true,noBuild:true,element:"physical"});
    } else {
      ally.weaponBoost=Math.max(ally.weaponBoostUntil>run.time?ally.weaponBoost:0,Math.min(.15,Math.max(.06,value/180)));
      ally.weaponBoostUntil=run.time+4;
    }
    run.events.push({type:"talent",name:ally.entry.name+" · "+weapon.name,detail:"伙伴武器效果"});
    effect(run,"burst",ally.x,ally.y,weapon.color,{radius:24,life:.3});
    break;
  }
}

function partnerWeaponDamageScale(run,enemy) {
  const ally=run.partner,weapon=ally.weapon;
  let scale=1+(ally.weaponBoostUntil>run.time?ally.weaponBoost:0);
  for(const rule of weapon.passives) {
    if(rule.event!=="always"||!satisfiesWeaponRule(run,rule))continue;
    if(rule.stat==="targetBonus"&&(rule.body?ENEMIES[enemy.kind]?.body===rule.body:rule.auras?.includes(currentElementAura(enemy,run.time))))scale+=rule.value/180;
    if(rule.stat==="farBonus"&&distance(ally,enemy)>=(rule.minRange||160))scale+=rule.value/180;
  }
  return Math.min(1.35,scale)*weaponForgeScale(run,weapon.id);
}

function strikeWithPartner(run, enemy) {
  const partner = run.partner, {entry, attack, weapon} = partner;
  partner.facing = enemy.x < partner.x ? -1 : 1;
  partner.targetId=enemy.id;
  sound(run,"attack",{point:partner,source:"partner",actor:"partner",weapon:weapon.kind,element:PARTNER_ELEMENTS[entry.element]});
  // The supplied character sprite already includes any visible weapon.
  effect(run, "partner-strike", partner.x + partner.facing * 12, partner.y - 18, weapon.color,
    {visual: attack.visual, toX: enemy.x, toY: enemy.y, life: 0.27});
  const crit = attack.crit > 0 && Math.random() * 100 < attack.crit;
  const before = enemy.hp;
  damageEnemy(run, enemy, attack.damage * (crit ? attack.critScale : 1), false, partner, false,
    {kind: "partner",relicKind:"normal", noTalent: true, element: weapon.kind === "catalyst" ? PARTNER_ELEMENTS[entry.element] : "physical", blunt:weapon.kind==="greatsword",crit});
  if (enemy.hp < before) {gainPartnerCharge(partner, 12);partnerWeaponProc(run,"hit",{enemy,crit,kind:"normal",elemental:weapon.kind==="catalyst"});}
  partner.castUntil = run.time + 0.3;
}

function partnerCastTarget(run, burst, manual) {
  const partner = run.partner, p = run.player;
  const element=PARTNER_ELEMENTS[partner.entry.element];
  const nearby=partnerTarget(run,burst?180:130,p,element);
  const combo=nearby && Boolean(REACTION_INFO[detectElementReaction(nearby,element,run.time)]);
  const help=manual ? (burst || Boolean(nearby)) : combo;
  switch (partner.entry.role) {
    case "辅助": {
      const gauge = p.gallery || p.special;
      return help || (gauge && gauge.power < ULTIMATE_MAX - (manual ? 0.5 : 8)) ? p : null;
    }
    case "治疗": return help || p.maxHp-p.hp >= (manual?1:burst?30:10) ? p : null;
    case "护盾": return manual || combo || (!partner.shield && partnerTarget(run,288,p)) ? p : null;
    case "副C": {
      const target=partnerTarget(run,partner.attack.range+(burst?46:0),partner,element);
      if (burst && !manual && target && target.hp<partner.burst.power*.65 && !REACTION_INFO[detectElementReaction(target,element,run.time)] && run.enemies.filter(e=>e.hp>0).length===1) return null;
      return target;
    }
    default: return null;
  }
}

function startPartnerCast(run, burst, manual) {
  const partner = run.partner;
  const ready = burst ? partner.charge >= PARTNER_BURST_MAX : partner.readyAt <= run.time;
  if (!ready || partner.cast) return false;
  const target = partnerCastTarget(run, burst, manual);
  if (!target) return false;
  partner.targetId=target===run.player?"player":target.id;
  const profile = burst ? partnerBurstChoreography(partner.entry) : null;
  const windup = profile?.windup ?? 0.24;
  const ability = burst ? partner.burst : partner.skill;
  const direction = directionTo(partner, target);
  partner.facing = target.x < partner.x ? -1 : 1;
  partner.castUntil = run.time + windup + 0.32;
  partner.cast = {phase: "windup", burst, ability, profile, target, direction, windup, nextAt: run.time + windup,
    x: target.x, y: target.y, pulse: 0};
  if (burst) {
    partner.charge = 0;
    partner.burstMotion = {profile, start: run.time, end: run.time + windup + 0.28, direction};
    partner.cast.intro = startBurstIntro(run, "partner",
      {color: partnerColor(partner.entry), windup, angle: direction, profile, focus: target});
    if (profile.path === "meteor") {
      emitPartnerFx(run, "omen", target.x, target.y, {burst: true, life: windup, follow: target, profile});
    }
  } else {
    partner.readyAt = run.time + windup + ability.cooldown/(1+relicStat(run,"haste","partner")/100);
    const style = partnerSkillPresentation(partner.entry);
    sound(run,"cast-ready",{point:partner,source:"partner",actor:"partner",element:PARTNER_ELEMENTS[partner.entry.element],weapon:partner.weapon.kind,skillMark:style?.mark});
    partner.cast.skillStyle = style;
    partner.skillMotion = {profile: style, angle: direction, start: run.time, impact: run.time + windup,
      end: run.time + windup + 0.18};
    emitPartnerSkillFx(run, "prepare", partner, partner.cast, {started: run.time, life: windup});
  }
  relicEvent(run,"partnerCast","team",{kind:burst?"burst":"skill",element:PARTNER_ELEMENTS[partner.entry.element]});
  relicEvent(run,"cast","partner",{kind:burst?"burst":"skill",element:PARTNER_ELEMENTS[partner.entry.element]});
  growthPartnerCast(run,burst);
  partnerWeaponProc(run,burst?"burst":"skill",{enemy:target===run.player?null:target,kind:burst?"burst":"skill",elemental:true});
  return true;
}

function applyPartnerPulse(run, cast) {
  const partner = run.partner, p = run.player, {entry} = partner;
  const {ability, burst} = cast;
  const duration=ability.duration;
  const power=Math.round(ability.power*(entry.role==="副C"?1:weaponForgeScale(run,partner.weapon.id)));
  const x = entry.role === "副C" ? cast.x : p.x;
  const y = entry.role === "副C" ? cast.y : p.y;
  let applied = true;
  let text;
  switch (entry.role) {
    case "辅助": {
      const gauge = p.gallery || p.special;
      const before = gauge ? gauge.power : 0;
      const boost = Math.max(8, Math.round(power * (burst ? 1.15 : 0.75)));
      relicCharge(run, "player", boost);
      const gained = Math.max(0, Math.round((gauge ? gauge.power : 0) - before));
      applied = gained > 0 || burst;
      if (burst) partner.readyAt = run.time;
      text = "充能 +" + gained + "%" + (burst ? " · 战技就绪" : "");
      break;
    }
    case "治疗": {
      const amount = burst ? Math.round(power * (cast.pulse + 1) / ability.pulses)
        - Math.round(power * cast.pulse / ability.pulses) : power;
      const restored = healCharacter(run, amount, "partner");
      applied = restored > 0;
      if (restored > 0) {
        triggerWeaponEvent(run, "heal");
        triggerWeaponEvent(run, "life");
      }
      text = burst ? "疗护波 " + (cast.pulse + 1) + " / " + ability.pulses + " · 回复 " + Math.round(restored) + " 生命"
        : "回复 " + Math.round(restored) + " 生命";
      break;
    }
    case "护盾":
      partner.shield = Math.max(partner.shield, power*(1+(relicStat(run,"shield","partner")+relicStat(run,"shield")*.25)/100));
      relicEvent(run,"shield","team",{kind:burst?"burst":"skill"});
      partner.shieldUntil = Math.max(partner.shieldUntil, run.time + duration);
      partner.shieldBurst = burst || (partner.shield > power && partner.shieldBurst);
      if (!partner.shieldBurst) partner.skillWard = cast.skillStyle;
      text = "护盾已部署";
      break;
    case "副C": {
      const nearby = burst ? run.enemies.filter(enemy => enemy.hp > 0
        && distance(cast, enemy) <= ability.radius + enemy.radius && crewClearPath(run, cast, enemy)) : [cast.target];
      let hits = 0;
      for (const enemy of nearby) {
        if (enemy.hp <= 0 || (!burst && !crewClearPath(run, partner, enemy))) continue;
        const hp = enemy.hp;
        damageEnemy(run, enemy, power, false, partner, false,
          {kind: "partner",relicKind:burst?"burst":"skill", noTalent: true, element: PARTNER_ELEMENTS[entry.element]});
        if (enemy.hp >= hp) continue;
        if(!hits)partnerWeaponProc(run,"hit",{enemy,kind:burst?"burst":"skill",elemental:true});
        hits++;
        if (burst) emitPartnerFx(run, "spark", enemy.x, enemy.y, {burst, radius: 20, life: 0.25, pulse: cast.pulse});
      }
      applied = hits > 0;
      text = hits ? (burst ? `第 ${cast.pulse + 1} 波 · 命中 ${hits} 个目标` : "追击命中") : "冲击落空";
      break;
    }
  }
  if (entry.role!=="副C") {
    const element=PARTNER_ELEMENTS[entry.element];
    const nearby=run.enemies.filter(enemy=>enemy.hp>0 && distance(p,enemy)<= (burst?180:130)
      && crewClearPath(run,p,enemy)).sort((a,b)=>{
        const score=e=>distance(p,e)-(REACTION_INFO[detectElementReaction(e,element,run.time)]?90:0);
        return score(a)-score(b);
      }).slice(0,burst?2:1);
    for (const enemy of nearby) {
      if (run.bossScene) break;
      damageEnemy(run,enemy,burst?10:7,false,p,false,{kind:"partner",relicKind:burst?"burst":"skill",noTalent:true,element});
      partner.targetId=enemy.id;
      emitPartnerFx(run,"spark",enemy.x,enemy.y,{burst,radius:18,life:.25});
    }
    if (nearby.length) {applied=true;text+=" · 元素命中 "+nearby.length;}
  }
  if (entry.role!=="副C" && applied) {
    const name={"辅助":"partner-energy","治疗":"partner-heal","护盾":"partner-shield"}[entry.role];
    sound(run,name,{point:p,source:"partner",actor:"partner",element:PARTNER_ELEMENTS[entry.element]});
  }
  if (!burst) gainPartnerCharge(partner, 22);
  if (burst) {
    const meteor = cast.profile?.path === "meteor";
    emitPartnerFx(run, "impact", meteor ? cast.x : x, meteor ? cast.y : y, {burst: true, radius: ability.radius,
      life: 0.59, pulse: cast.pulse, profile: cast.profile,
      follow: entry.role !== "副C" && !meteor ? p : null});
  } else {
    emitPartnerSkillFx(run, applied ? "impact" : "miss", {x,y}, cast,
      {follow: applied && entry.role !== "副C" ? p : null, radius: entry.role === "副C" ? 23 : 30});
  }
  const elem = PARTNER_ELEMENTS[entry.element];
  // Element-specific tactical side-effects so partners feel distinct across all 7 elements.
  let elemTag = "";
  if (elem === "wind") {
    let pulled = 0;
    for (const enemy of run.enemies) {
      if (enemy.hp <= 0) continue;
      const d = distance(enemy, {x, y});
      if (d > 22 && d < (burst ? 185 : 135)) {
        const pull = (burst ? 38 : 22) * (1 - d / (burst ? 210 : 160));
        slide(run, enemy, (x - enemy.x) / d * pull, (y - enemy.y) / d * pull);
        pulled++;
      }
    }
    if (pulled > 0) elemTag = "聚风";
  } else if (elem === "ice") {
    let chilled = 0;
    for (const enemy of run.enemies) {
      if (enemy.hp <= 0) continue;
      if (distance(enemy, {x, y}) < (burst ? 165 : 120)) {
        enemy.slow = Math.max(enemy.slow || 0, burst ? 2.4 : 1.4);
        chilled++;
      }
    }
    if (chilled > 0) elemTag = "冰缓";
  } else if (elem === "stone") {
    let pushed = 0;
    for (const enemy of run.enemies) {
      if (enemy.hp <= 0) continue;
      const d = distance(enemy, p);
      if (d > 1 && d < (burst ? 150 : 105)) {
        const push = burst ? 28 : 16;
        slide(run, enemy, (enemy.x - p.x) / d * push, (enemy.y - p.y) / d * push);
        pushed++;
      }
    }
    if (pushed > 0) elemTag = "震退";
  } else if (elem === "fire") {
    p.energy = Math.min(p.maxEnergy, p.energy + (burst ? 6 : 3));
    elemTag = "燃鼓";
  }
  if (elemTag) text += " · " + elemTag;

  // Lightweight floating support toast so the player immediately sees partner actions in combat.
  const toastAnchor = entry.role === "副C" ? {x: partner.x, y: partner.y - 34} : {x: p.x, y: p.y - 42};
  const shortToast = entry.role === "治疗" ? (applied ? "+" + Math.round(power / (burst ? ability.pulses : 1)) + " 疗护" : "")
    : entry.role === "辅助" ? (applied ? "+" + Math.round(power) + " 充能" : "")
    : entry.role === "护盾" ? "护盾!"
    : (applied && burst ? ability.name : elemTag || "");
  if (shortToast) {
    run.partnerToasts ||= [];
    run.partnerToasts.push({
      x: toastAnchor.x, y: toastAnchor.y, text: elemTag && !shortToast.includes(elemTag) ? shortToast + "·" + elemTag : shortToast,
      color: partnerColor(entry), bornAt: run.time, life: burst ? 1.15 : 0.85
    });
    if (run.partnerToasts.length > 10) run.partnerToasts.shift();
  }
  run.events.push({type: "partner", name: "伙伴 · " + entry.name, detail: ability.name + " · " + text});
}

function stepPartnerCast(run) {
  const partner = run.partner, cast = partner.cast;
  if (!cast || cast.nextAt > run.time) return;
  if (cast.phase === "windup") {
    if (!cast.burst && partner.entry.role === "副C" && cast.target.hp <= 0) {
      const next = partnerCastTarget(run, false, true);
      if (!next) {
        partner.readyAt = run.time;
        partner.cast = null;
        partner.skillMotion = null;
        return;
      }
      cast.target = next;
      partner.targetId=next.id;
      cast.direction = directionTo(partner, next);
      partner.facing = Math.cos(cast.direction) < 0 ? -1 : 1;
      partner.skillMotion.angle = cast.direction;
    }
    cast.x = cast.target.x;
    cast.y = cast.target.y;
    const flight = cast.profile?.flight ?? 0.14;
    if (cast.burst && partner.entry.role === "副C") {
      emitPartnerFx(run, "zone", cast.x, cast.y, {burst: true, radius: cast.ability.radius,
        life: flight + (cast.ability.pulses - 1) * 0.32 + 0.35});
    }
    if (cast.burst) {
      cast.intro.releasedAt = run.time;
      const pose = partnerBurstPose(partner, run.time, false);
      const x = partner.x + (pose?.x || 0) + (pose?.gripX || 0);
      const y = partner.y + 8 - (pose?.lift || 0) + (pose?.gripY || 0);
      const locked = cast.profile.path === "meteor" || partner.entry.role === "副C";
      emitPartnerFx(run, "burst-travel", x, y, {burst: true, life: flight, profile: cast.profile,
        toX: cast.x, toY: cast.y, to: locked ? null : cast.target});
    } else {
      const hand = partnerSkillHand(partner, partnerSkillPose(partner, run.time, false));
      emitPartnerSkillFx(run, "travel", hand, cast, {life: flight, to: cast.target});
    }
    sound(run,cast.burst?"burst-release":"cast-release",{point:partner,source:"partner",actor:"partner",
      element:PARTNER_ELEMENTS[partner.entry.element],weapon:partner.weapon.kind,shape:cast.profile?.path||"area",big:cast.burst,motif:cast.intro?.plan?.[2],skillMark:cast.skillStyle?.mark});
    cast.phase = "impact";
    cast.nextAt = run.time + flight;
    return;
  }
  if (!cast.burst && partner.entry.role === "副C") {
    cast.x = cast.target.x;
    cast.y = cast.target.y;
  }
  applyPartnerPulse(run, cast);
  cast.pulse++;
  if (cast.pulse >= (cast.ability.pulses || 1)) partner.cast = null;
  else cast.nextAt = run.time + (partner.entry.role === "治疗" ? 0.62 : 0.32);
}

function stepPartner(run, dt, fighting, skillPressed = false, burstPressed = false) {
  const partner = run.partner;
  if (!partner) return;
  if (partner.shieldUntil <= run.time) {
    partner.shield = 0;
    partner.shieldBurst = false;
    partner.skillWard = null;
  }
  if (partner.cast?.phase === "windup" || partner.burstMotion?.end > run.time) partner.walking = false;
  else movePartner(run, dt);
  stepPartnerCast(run);
  if (!fighting || run.mode !== "battle" || !run.enemies.some(enemy => enemy.hp > 0)) return;
  if (burstPressed && partner.charge >= PARTNER_BURST_MAX && !partner.cast && !startPartnerCast(run, true, true)) {
    run.events.push({type: "partner", name: "伙伴 · " + partner.entry.name, detail: "当前没有大招目标"});
  }
  if (!skillPressed && !burstPressed && partner.autoBurst && !partner.cast) startPartnerCast(run,true,false);
  if ((skillPressed || partner.autoSkill) && partner.readyAt <= run.time && !partner.cast) {
    if (!startPartnerCast(run, false, skillPressed) && skillPressed) {
      run.events.push({type: "partner", name: "伙伴 · " + partner.entry.name, detail: "当前没有有效的战技目标"});
    }
  }
  if (partner.cast || partner.castUntil > run.time || partner.attackAt > run.time) return;
  const enemy = partnerTarget(run, partner.attack.range, partner,
    partner.weapon.kind==="catalyst"?PARTNER_ELEMENTS[partner.entry.element]:"");
  if (!enemy) return;
  strikeWithPartner(run, enemy);
  partner.attackAt = run.time + partner.attack.interval;
}

function absorbPartnerShield(run, incoming) {
  const partner = run.partner;
  if (!partner || partner.shield <= 0 || partner.shieldUntil <= run.time) return incoming;
  const blocked = Math.min(partner.shield, incoming);
  partner.shield -= blocked;
  return incoming - blocked;
}

function drawPartner(ctx, run, reducedMotion, cinematic = false) {
  const partner = run.partner;
  if (!partner) return;
  const {x, y, entry} = partner;
  const color = partnerColor(entry);
  const sprite = avatarCache.get(partner.appearance)?.sprite;
  const stride = !reducedMotion && partner.walking ? Math.sin(partner.stride) * 0.68 : 0;
  const burstPose = partnerBurstPose(partner, run.time, reducedMotion);
  const skillPose = burstPose ? null : partnerSkillPose(partner, run.time, reducedMotion);
  const pose = burstPose || skillPose;
  const lift = pose?.lift ?? (reducedMotion ? 0 : (partner.castUntil > run.time ? 3 : 0) + Math.round(Math.abs(stride) * 2));
  const baseY = Math.round(y + 8 - lift);
  shadow(ctx, x, y + 6, 31, 5);
  const usedSheet = typeof drawPartnerSpriteSheet === "function"
    && drawPartnerSpriteSheet(ctx, partner, x + (pose?.x || 0), baseY, run.time, reducedMotion);
  if (usedSheet) {
    // Rendered via 4x3 multi-frame partner sprite sheet
  } else if (sprite) {
    const scale = Math.min(43 / sprite.height, 51 / sprite.width);
    const breath = reducedMotion || stride ? 0 : Math.sin(run.time * 2.6 + 1.1) * 0.016;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
    ctx.translate(Math.round(x + (pose?.x || 0)), baseY);
    if (pose) ctx.rotate(burstPose ? pose.tilt * pose.facing : pose.tilt);
    ctx.scale(partner.facing * (1 - breath * 0.5), 1 + breath);
    drawAvatarStride(ctx, sprite, Math.round(sprite.width * scale), Math.round(sprite.height * scale), stride);
    ctx.restore();
  } else {
    const px = Math.round(x), py = Math.round(y + 6 - lift);
    poly(ctx, "#232842", [[px - 9, py], [px - 7, py - 15], [px, py - 21], [px + 7, py - 15], [px + 9, py]], "#14121f", 2);
    circle(ctx, px, py - 18, 7.5, "#f2d6be", "#14121f", 2);
    poly(ctx, color, [[px - 8, py - 17], [px, py - 27], [px + 8, py - 17], [px + 5, py - 20], [px - 5, py - 20]], "#14121f", 1.5);
    fill(ctx, color, px - 3, py - 10, 6, 6);
  }
  if (!usedSheet) {
    if (burstPose) drawPartnerBurstGesture(ctx, partner, burstPose, baseY, color, reducedMotion);
    if (skillPose) drawPartnerSkillArm(ctx, partner, skillPose, color);
  }
  if (!cinematic) {
    const labelY = usedSheet && typeof partnerDesiredHeight === "function"
      ? baseY - partnerDesiredHeight(partner) - 9
      : baseY - 50;
    sceneLabel(ctx, entry.name, x, labelY, color, 10);
    if (partner.shield > 0) drawPartnerWard(ctx, run, reducedMotion);
  }
}
