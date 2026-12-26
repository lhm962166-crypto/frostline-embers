"use strict";

const WEAPON_STAT_LABELS = {
  atk: "攻击力", damage: "伤害", normal: "普攻伤害", charged: "重击伤害", basic: "普攻与重击伤害",
  skill: "技能伤害", burst: "爆发伤害", skillOrBurst: "技能与爆发伤害", plunge: "下坠伤害",
  crit: "暴击率", critDamage: "暴击伤害", skillCrit: "技能暴击率", burstCrit: "爆发暴击率",
  plungeCrit: "下坠暴击率", plungeCritDamage: "下坠暴击伤害", hp: "生命上限", armor: "防御(已停用)", shield: "护盾强效",
  move: "移动速度", speed: "普攻速度", mastery: "元素精通", element: "元素类伤害",
  physical: "物理普攻伤害", recharge: "充能效率", healing: "治疗量"
};
const WEAPON_SUBSTATS = {
  攻击力: "atk", 暴击率: "crit", 暴击伤害: "critDamage", 生命值: "hp",
  防御力: "armor", 元素充能效率: "recharge", 元素精通: "mastery", 物理伤害加成: "physical"
};
const WEAPON_EVENTS = {
  hit: "命中", kill: "击败敌人", hurt: "受击", heal: "受到治疗", life: "生命变化",
  skill: "施放 F 技能", burst: "释放 G 大招或 Q 招式", skillOrBurst: "施放技能或爆发",
  dash: "闪避", enter: "入场或换回武器", pickup: "拾取", reaction:"元素反应"
};
const ATTACK_LABELS = {normal: "普攻", basic: "普攻或重击", charged: "重击", plunge: "下坠",
  skill: "F 技能", burst: "爆发", skillOrBurst: "技能或爆发"};

function arsenalWeapon(run) {
  const weapon = WEAPONS[run.player.weapon];
  return weapon?.passives ? weapon : null;
}

function weaponRuntime(run, weapon) {
  if (!run.weaponRuntimes.has(weapon.id)) {
    run.weaponRuntimes.set(weapon.id, {
      cooldowns: new Map(), buffs: new Map(), joined: run.time, fieldStacks: 0, lastPing: -Infinity
    });
  }
  return run.weaponRuntimes.get(weapon.id);
}

function satisfiesWeaponRule(run, rule, action) {
  const p = run.player;
  if(rule.partner&&!run.partner)return false;
  if(rule.different&&(!run.partner||normalizeElement(PARTNER_ELEMENTS[run.partner.entry.element])===normalizeElement(run.role.galleryKit?.element||run.role.element)))return false;
  if (rule.hpAbove !== undefined && p.hp * 100 <= p.maxHp * rule.hpAbove) return false;
  if (rule.hpBelow !== undefined && p.hp * 100 >= p.maxHp * rule.hpBelow) return false;
  if (rule.fullEnergy && (action?.energy ?? p.energy) < p.maxEnergy) return false;
  if (rule.shield && p.weaponShield <= 0) return false;
  if (rule.near || rule.nearbyCount || rule.fewerThan) {
    const count = run.enemies.filter(enemy => enemy.hp > 0 && distance(enemy, p) <= 145 + enemy.radius).length;
    if ((rule.near && !count) || (rule.nearbyCount && count < rule.nearbyCount) ||
      (rule.fewerThan && count >= rule.fewerThan)) return false;
  }
  return true;
}

function setWeaponBuff(state, key, stat, value, now, duration, stacks = 1, shieldDouble = false) {
  const previous = state.buffs.get(key);
  const ends = previous ? previous.ends.filter(end => end > now) : [];
  ends.push(duration ? now + duration : Infinity);
  state.buffs.set(key, {stat, value, ends: ends.slice(-stacks), shieldDouble});
}

function weaponBuffCount(run, state, stat) {
  let count = 0;
  for (const buff of state.buffs.values()) {
    if (buff.stat === stat) count += buff.ends.filter(end => end > run.time).length;
  }
  return count;
}

function weaponStat(run, weapon, stat, action = null) {
  if (!weapon) return 0;
  const state = weaponRuntime(run, weapon);
  let value = WEAPON_SUBSTATS[weapon.substat] === stat ? weapon.subAmount : 0;
  for (const rule of weapon.passives) {
    if (rule.event === "always" && rule.stat === stat && satisfiesWeaponRule(run, rule, action)) value += rule.value;
  }
  for (const buff of state.buffs.values()) {
    if (buff.stat === stat) value += buff.value * buff.ends.filter(end => end > run.time).length *
      (buff.shieldDouble && run.player.armor + run.player.weaponShield > 0 ? 2 : 1);
  }
  if (stat === "hp" && weapon.passives.some(rule => rule.stat === "guardHealth")) {
    value += [0, 12, 24][Math.min(2, weaponBuffCount(run, state, "guardMark"))];
  }
  return value;
}

function syncWeaponLimits(run) {
  const p = run.player;
  const role = run.role;
  const weapon = arsenalWeapon(run);
  p.maxHp = Math.round(role.hp * (1 + (weaponStat(run, weapon, "hp")+relicStat(run,"hp")+relicStat(run,"hp","partner")*.25) / 100));
  p.maxArmor = 0;
  p.hp = Math.min(p.hp, p.maxHp);
  p.armor = 0;
}

function setActiveWeapon(run, id) {
  const p = run.player;
  if (p.weapon === id) return;
  p.weapon = id;
  const weapon = arsenalWeapon(run);
  if (weapon) weaponRuntime(run, weapon).joined = run.time;
  syncWeaponLimits(run);
  if (run.mode === "battle") triggerWeaponEvent(run, "enter");
}

function withWeaponAction(run, kind, callback, energy = run.player.energy) {
  const previous = run.weaponAction;
  const weapon = arsenalWeapon(run);
  run.weaponAction = weapon || run.player.armed ? {id:weapon?.id || run.player.weapon,kind,start:run.time,energy,
    ...coreActionFields(run,kind)} : null;
  try {
    return callback();
  } finally {
    run.weaponAction = previous;
  }
}

function weaponKindMatches(kind, expected) {
  if (!expected) return true;
  if (expected === "basic") return kind === "normal" || kind === "charged";
  if (expected === "skillOrBurst") return kind === "skill" || kind === "plunge" || kind === "burst";
  return kind === expected || (expected === "skill" && kind === "plunge");
}

function resolveWeaponHit(run, enemy, base, action) {
  const weapon = action && WEAPONS[action.id];
  if (!weapon?.passives) return {value: base, crit: Boolean(action?.crit)};
  const state = weaponRuntime(run, weapon);
  const kind = action.kind;
  const p = run.player;
  const stat = key => weaponStat(run, weapon, key, action);
  const basic = weaponKindMatches(kind, "basic");
  const elemental = weapon.kind === "catalyst" || !basic || !!action.element;
  let attack = stat("atk");
  let bonus = stat("damage") + stat(kind);
  bonus += basic ? stat("basic") : stat("skillOrBurst");
  if (kind === "plunge") bonus += stat("skill");
  else if (action.plunge) bonus += stat("plunge");
  bonus += elemental ? stat("element") + 0.20 * stat("mastery") : stat("physical");
  let flat = basic ? stat("basicAttack") * weapon.baseAttack / 100 : 0;
  const critRate = 5 + (action.talentCrit || 0) + stat("crit") + (kind === "burst" ? stat("burstCrit") :
    kind === "skill" || kind === "plunge" ? stat("skillCrit") : 0) +
    (kind === "plunge" || action.plunge ? stat("plungeCrit") : 0);
  const critDamage = 50 + stat("critDamage") + (kind === "plunge" || action.plunge ? stat("plungeCritDamage") : 0);
  for (const rule of weapon.passives) {
    if (rule.event !== "always" || !satisfiesWeaponRule(run, rule, action)) continue;
    switch (rule.stat) {
      case "targetBonus": if(rule.body?ENEMIES[enemy.kind]?.body===rule.body:rule.auras?.includes(currentElementAura(enemy,run.time)))bonus+=rule.value;break;
      case "farBonus": if(distance(p,enemy)>=(rule.minRange||160))bonus+=rule.value;break;
      case "hpAttack": flat += p.maxHp * rule.value / 100; break;
      case "normalHpAttack": if (kind === "normal") flat += p.maxHp * rule.value / 100; break;
      case "burstEnergy": if (kind === "burst") bonus += Math.min(rule.limit, p.maxEnergy * rule.value); break;
      case "fieldElement":
        if (elemental) bonus += Math.min(rule.stacks, Math.floor((run.time - state.joined) / rule.interval)) * rule.value;
        break;
      case "kagura": if (elemental && weaponBuffCount(run, state, "skill") >= 3) bonus += rule.value; break;
      case "spine": bonus += state.fieldStacks * rule.value; break;
      case "jadeSpear": if (weaponBuffCount(run, state, "atk") >= 7) bonus += rule.value; break;
      case "flight": if (basic) bonus += Math.min(rule.stacks, Math.floor((run.time - action.start) / rule.interval)) * rule.value; break;
      case "shortFlight": if (basic) bonus += run.time - action.start <= rule.interval ? rule.value : rule.extra; break;
      case "cycle": bonus += [6, 10, 14][state.cycle || 0]; break;
      case "thunder":
        if (kind === "normal") {
          const stacks = weaponBuffCount(run, state, "thunderNormal") + weaponBuffCount(run, state, "thunderSkill") +
            (p.energy < p.maxEnergy ? 1 : 0);
          bonus += [0, 12, 24, 40][Math.min(3, stacks)];
        }
        break;
      case "polar": attack += [0, 10, 20, 30, 48][Math.min(4, weaponBuffCount(run, state, "polarTag"))]; break;
      case "queller":
        if (weaponBuffCount(run, state, "quellerClock")) attack += Math.min(rule.stacks, Math.floor(run.time - state.quellerAt)) * rule.value;
        break;
      case "sunDamage": if (kind === "charged" && state.sun?.enemy === enemy.id && state.sun.until > run.time) bonus += rule.value; break;
    }
  }
  const crit = Math.random() * 100 < Math.max(0, Math.min(100, critRate));
  return {value: (base * (1 + attack / 100) + flat) * Math.max(0, 1 + bonus / 100) * (crit ? 1 + critDamage / 100 : 1)*weaponForgeScale(run,weapon.id),
    crit, elemental};
}

function triggerWeaponEvent(run, event, data = {}) {
  if(run.partner&&!data.action?.noBuild&&(["hurt","heal","life","dash","pickup"].includes(event)||event==="kill"&&data.action?.kind==="partner"))
    partnerWeaponProc(run,event,{...data,kind:data.action?.relicKind||data.action?.kind});
  const weapon = arsenalWeapon(run);
  if (!weapon || (data.action && data.action.id !== weapon.id)) return;
  const state = weaponRuntime(run, weapon);
  for (const [index, rule] of weapon.passives.entries()) {
    if (rule.event !== event && !(rule.event === "skillOrBurst" && (event === "skill" || event === "burst"))) continue;
    if (rule.attack && !weaponKindMatches(data.action?.kind, rule.attack)) continue;
    if(rule.reactions&&!rule.reactions.includes(data.reaction))continue;
    if ((rule.crit && !data.crit) || (rule.elemental && !data.elemental)) continue;
    if (rule.enemyBelow && !(data.hpBefore * 100 < data.enemy.maxHp * rule.enemyBelow)) continue;
    if (rule.buff && !weaponBuffCount(run, state, rule.buff)) continue;
    if (!satisfiesWeaponRule(run, rule) || run.time < (state.cooldowns.get(index) ?? -Infinity)) continue;
    if (rule.clearOnCrit && data.crit) {
      state.buffs.delete(index);
      continue;
    }
    if (rule.chance && Math.random() >= rule.chance) continue;
    const changed = applyWeaponRule(run, weapon, state, rule, index, data);
    if (changed && rule.cooldown) state.cooldowns.set(index, run.time + rule.cooldown);
    if(changed&&run.mode==="battle"&&(state.lastTraitPing??-Infinity)+1.4<=run.time){
      state.lastTraitPing=run.time;run.events.push({type:"talent",name:weapon.name,detail:weapon.passiveName||"武器效果已触发"});
      effect(run,"burst",run.player.x,run.player.y,weapon.color,{radius:24,life:.22});
    }
  }
}

function restoreWeaponEnergy(run, value) {
  const p = run.player;
  p.energy = Math.min(p.maxEnergy, p.energy + value);
}

function healFromWeapon(run, weapon, hp) {
  // Weapon healing can change health, but never recursively trigger itself.
  healCharacter(run, hp * (1 + weaponStat(run, weapon, "healing") / 100), "weapon");
}

function weaponSplash(run, target, value, color, radius = 58) {
  effect(run, "burst", target.x, target.y, color, {radius, life: 0.27});
  for (const enemy of run.enemies) {
    if (distance(enemy, target) <= radius + enemy.radius) damageEnemy(run, enemy, value, true, target, true, null);
  }
}

function applyWeaponRule(run, weapon, state, rule, index, data) {
  const p = run.player;
  const now = run.time;
  const sourceAtk = weapon.baseAttack * (1 + weaponStat(run, weapon, "atk") / 100);
  const amount = rule.value;
  const attackScaled = sourceAtk * amount / 100;
  const buff = (stat = rule.stat, value = amount, key = index) =>
    setWeaponBuff(state, key, stat, value, now, rule.duration, rule.stacks || 1, rule.shieldDouble);
  switch (rule.stat) {
    case "energy": restoreWeaponEnergy(run, amount); break;
    case "resetSkill":
      if (p.gallery?.stage) p.gallery.cooldownReset = true;
      else if (p.skillWait > 0) p.skillWait = 0;
      else return false;
      if (now - state.lastPing > 1) {
        const text = p.gallery?.stage ? "武器被动触发 · 本轮连段结束后跳过冷却" : "武器被动触发 · F 技能已就绪";
        run.events.push({type: "message", text});
        state.lastPing = now;
      }
      break;
    case "healPct": healFromWeapon(run, weapon, p.maxHp * amount / 100); break;
    case "healAttack": healFromWeapon(run, weapon, attackScaled); break;
    case "riposte":
      healFromWeapon(run, weapon, sourceAtk * rule.heal / 100);
      weaponSplash(run, p, attackScaled, weapon.color, 98);
      break;
    case "temporaryShield":
      // Baseline shields are removed; only specific support/shielder character skills grant shields.
      break;
    case "splash": weaponSplash(run, data.enemy, attackScaled, weapon.color); break;
    case "direct": damageEnemy(run, data.enemy, attackScaled, true, p, true, null); break;
    case "hpSplash": weaponSplash(run, data.enemy, p.maxHp * amount / 100, weapon.color); break;
    case "iceSplash":
      weaponSplash(run, data.enemy, data.enemy.slow > 0 ? sourceAtk * rule.slowedValue / 100 : attackScaled, "#92e4ff");
      break;
    case "armorDamage": damageEnemy(run, data.enemy, p.maxArmor * amount / 100, true, p, true, null); break;
    case "bounce": {
      const visited = new Set();
      let target = data.enemy;
      for (let i = 0; i <= rule.stacks && target; i++) {
        visited.add(target);
        damageEnemy(run, target, attackScaled, true, p, true, null);
        const next = run.enemies.find(other => other.hp > 0 && !visited.has(other) && distance(other, target) <= 150);
        if (next) effect(run, "link", target.x, target.y, weapon.color, {toX: next.x, toY: next.y, life: 0.2});
        target = next;
      }
      break;
    }
    case "vortex":
      run.deploys.push({kind: "weapon-vortex", x: data.enemy.x, y: data.enemy.y, wait: 0, life: rule.duration,
        shot: attackScaled, color: weapon.color, weapon});
      break;
    case "chord":
      buff("chordCount", 1);
      if (weaponBuffCount(run, state, "chordCount") >= rule.stacks) {
        state.buffs.delete(index);
        weaponSplash(run, p, attackScaled, weapon.color, 92);
      }
      break;
    case "seedEnergy": {
      const seeds = weaponBuffCount(run, state, "seeds");
      if (!seeds) return false;
      for (const [key, entry] of state.buffs) if (entry.stat === "seeds") state.buffs.delete(key);
      run.weaponTimers.push({next: now + 2, ticks: 1, energy: seeds * amount, weapon});
      break;
    }
    case "amber":
      run.weaponTimers.push({next: now + rule.interval, ticks: rule.ticks, interval: rule.interval,
        energy: amount, heal: rule.heal, weapon});
      break;
    case "energyCycle":
      p.energy = Math.max(0, p.energy - amount);
      run.weaponTimers.push({next: now + 2, ticks: 3, interval: 2, energy: amount, weapon});
      break;
    case "markAtk":
    case "markMastery": {
      const marks = weaponBuffCount(run, state, "marks");
      if (!marks) return false;
      for (const [key, entry] of state.buffs) if (entry.stat === "marks") state.buffs.delete(key);
      buff(rule.stat === "markAtk" ? "atk" : "mastery", marks * amount);
      if (rule.stat === "markAtk") buff("element", marks * rule.extra, index + "-element");
      else run.weaponTimers.push({next: now + 2, ticks: 1, energy: marks * rule.extra, weapon});
      break;
    }
    case "music": {
      const [stat, value] = [["atk", 60], ["element", 48], ["mastery", 240]][Math.floor(Math.random() * 3)];
      buff(stat, value);
      run.events.push({type: "message", text: "登场乐 · " + WEAPON_STAT_LABELS[stat] + " +" + value + (stat === "mastery" ? "" : "%")});
      break;
    }
    case "cycleStep": state.cycle = ((state.cycle || 0) + 1) % 3; break;
    case "polarTag": buff("polarTag", 1, index + "-" + data.action.kind); break;
    case "moonEnergy":
      if (!weaponBuffCount(run, state, "moonActive")) return false;
      restoreWeaponEnergy(run, amount);
      break;
    case "currentShots":
      state.buffs.set(index, {stat: "currentShots", value: 1, ends: Array(amount).fill(now + rule.duration)});
      break;
    case "currentSplash":
      for (const entry of state.buffs.values()) if (entry.stat === "currentShots") entry.ends.pop();
      weaponSplash(run, data.enemy, attackScaled, weapon.color);
      break;
    case "quellerClock": state.quellerAt = now; buff(); break;
    case "sunMark":
      state.sun = {enemy: data.enemy.id, until: now + rule.duration};
      damageEnemy(run, data.enemy, attackScaled, true, p, true, null);
      effect(run, "burst", data.enemy.x, data.enemy.y, "#ffd37b", {radius: 35, life: 0.28});
      break;
    case "forestLesson":
      buff("mastery");
      run.weaponTimers.push({next: now + rule.duration, ticks: 1, forestHit: sourceAtk, weapon});
      break;
    default: buff();
  }
  return true;
}

function tickWeaponPassives(run) {
  const p = run.player;
  for (const timer of run.weaponTimers) {
    if (timer.ticks <= 0 || run.time < timer.next) continue;
    if (timer.energy) restoreWeaponEnergy(run, timer.energy);
    if (timer.heal) healFromWeapon(run, timer.weapon, p.maxHp * timer.heal / 100);
    if (timer.forestHit) {
      const target = run.enemies.find(enemy => enemy.hp > 0 && distance(enemy, p) <= 180);
      if (target) damageEnemy(run, target, timer.forestHit, true, p, true, null);
    }
    timer.ticks--;
    timer.next += timer.interval || 0;
  }
  run.weaponTimers = run.weaponTimers.filter(timer => timer.ticks > 0);
  if (p.weaponShieldUntil <= run.time) p.weaponShield = 0;
  const weapon = arsenalWeapon(run);
  const spine = weapon?.passives.find(rule => rule.stat === "spine");
  if (spine) {
    const state = weaponRuntime(run, weapon);
    state.nextSpine ??= run.time + spine.interval;
    if (run.time >= state.nextSpine) {
      state.fieldStacks = Math.min(spine.stacks, state.fieldStacks + 1);
      state.nextSpine = run.time + spine.interval;
    }
  }
  syncWeaponLimits(run);
}

function weaponRecharge(run) {
  const weapon = arsenalWeapon(run);
  const convert = weapon?.passives.find(rule => rule.stat === "masteryRecharge");
  return 1 + (weaponStat(run, weapon, "recharge") + relicStat(run,"recharge") +
    (convert ? convert.value * weaponStat(run, weapon, "mastery") : 0)) / 100;
}

function takeWeaponDamage(run, incoming) {
  const p = run.player;
  const weapon = arsenalWeapon(run);
  const spine = weapon?.passives.find(rule => rule.stat === "spine");
  const state = weapon && weaponRuntime(run, weapon);
  const amount = spine ? incoming * (1 + state.fieldStacks * spine.extra / 100) : incoming;
  if (spine) state.fieldStacks = Math.max(0, state.fieldStacks - 1);
  const resilience = 1 + weaponStat(run, weapon, "shield") / 100;
  const absorbed = Math.min(amount, (p.weaponShield + p.armor) * resilience);
  const loss = absorbed / resilience;
  const barrier = Math.min(p.weaponShield, loss);
  p.weaponShield -= barrier;
  p.armor -= Math.min(p.armor, loss - barrier);
  return amount - absorbed;
}

function formatWeaponAttributes(weapon) {
  return "1 级基础攻击力 " + weapon.baseAttack + " · " +
    (weapon.substat === "无" ? "无副属性" : weapon.substat + " " + weapon.subvalue);
}

function describeWeaponRule(rule) {
  const event = rule.event === "hit" && rule.attack ? ATTACK_LABELS[rule.attack] + "命中" : WEAPON_EVENTS[rule.event];
  const limit = ["spine", "fieldElement", "flight", "chord"].includes(rule.stat) ? ""
    : rule.stacks && rule.stat !== "bounce" ? "，最多 " + rule.stacks + " 层" : "";
  const duration = rule.duration && !["chord", "marks", "seeds"].includes(rule.stat) ? "，持续 " + rule.duration + " 秒" : "";
  const wait = rule.cooldown ? "，间隔 " + rule.cooldown + " 秒" : "";
  const chance = rule.chance ? "有 " + Math.round(rule.chance * 100) + "% 概率" : "";
  const condition = rule.reactions ? rule.reactions.map(id=>REACTION_INFO[id]?.name||id).join("、")+"触发后，" : rule.different ? "主角和伙伴元素不同时，" : rule.partner ? "与伙伴同行时，" : rule.enemyBelow ? "命中生命低于 " + rule.enemyBelow + "% 的敌人后，" :
    rule.crit ? "暴击时，" :
    rule.hpAbove ? "生命高于 " + rule.hpAbove + "% 时，" :
    rule.hpBelow ? "生命低于 " + rule.hpBelow + "% 时，" :
    rule.near ? "附近有敌人时，" :
    rule.nearbyCount ? "附近至少 " + rule.nearbyCount + " 个敌人时，" :
    rule.fewerThan ? "附近少于 " + rule.fewerThan + " 个敌人时，" :
    rule.fullEnergy ? "能量满时额外" :
    rule.shield ? "临时护盾存在时，" : event ? event + "后，" : "";
  const detailed = WEAPON_STAT_LABELS[rule.stat];
  if (detailed) {
    const increase = rule.value < 0 ? "降低 " : "提高 ";
    return condition + chance + detailed + increase + Math.abs(rule.value) +
      (rule.stat === "mastery" ? " 点" : "%") + duration + limit + wait + (rule.shieldDouble ? "，有技能护盾时翻倍" : "");
  }
  const amount = rule.value;
  const special = {
    targetBonus: "对"+(rule.body==="slime"?"史莱姆":(rule.auras||[]).map(id=>ELEMENT_INFO[id]?.label||id).join("、")+"附着目标")+"增伤 "+amount+"%",
    farBonus:"距目标至少 "+(rule.minRange||160)+" 时增伤 "+amount+"%",
    energy: "武器无需能量（效果已停用）",
    resetSkill: "重置 F 技能冷却",
    healPct: "恢复 " + amount + "% 最大生命",
    healAttack: "回复相当于 " + amount + "% 攻击力的生命",
    riposte: "回复生命，并以 " + amount + "% 攻击力反击周围敌人",
    temporaryShield: "仅特定辅助角色技能可提供护盾（武器效果已停用）",
    splash: "追加 " + amount + "% 攻击力的范围伤害",
    direct: "对目标追加 " + amount + "% 攻击力的伤害",
    hpSplash: "追加相当于 " + amount + "% 生命上限的范围伤害",
    iceSplash: "落下冰晶，造成 " + amount + "% 攻击力的伤害，受减速的目标提高至 " + rule.slowedValue + "%",
    armorDamage: "旧护甲加成（已停用）",
    bounce: "弹射追加 " + amount + "% 攻击力的伤害",
    vortex: "生成吸引敌人的旋风，每 0.5 秒造成 " + amount + "% 攻击力伤害",
    hpAttack: "按 " + amount + "% 生命上限追加伤害",
    normalHpAttack: "普攻按 " + amount + "% 生命上限追加伤害",
    burstEnergy: "能量上限越高，爆发伤害越高，最高 " + rule.limit + "%",
    fieldElement: "每 " + rule.interval + " 秒提高 " + amount + "% 元素类伤害，最多 " + rule.stacks + " 层",
    chord: "累计 " + rule.stacks + " 个和音后造成范围伤害",
    seeds: "积攒种子",
    seedEnergy: "消耗种子，每颗延迟回复 " + amount + " 点能量",
    amber: "每 2 秒回复 " + amount + " 点能量和 " + rule.heal + "% 生命，共三次",
    energyCycle: "消耗 " + amount + " 点能量，随后分三次各回复 " + amount + " 点",
    marks: "积攒治疗标记",
    markAtk: "消耗治疗标记，获得攻击力和元素类伤害",
    markMastery: "消耗治疗标记，提升元素精通并回复能量",
    music: "随机强化攻击力、元素类伤害或元素精通",
    cycle: "三个档位分别提高 6%、10% 和 14% 伤害",
    cycleStep: "切换到下一伤害档位",
    flight: "每飞行 " + rule.interval + " 秒追加 " + amount + "% 伤害，最多 " + rule.stacks + " 次",
    shortFlight: rule.interval + " 秒内命中增伤 " + amount + "%，较慢命中降低 " + Math.abs(rule.extra) + "%",
    thunderNormal: "获得普攻叠层",
    thunderSkill: "获得技能叠层",
    thunder: "能量未满额外算一层，普攻按层数提高 12%、24% 或 40% 伤害",
    polarTag: "按命中方式积攒独立层数",
    polar: "普攻、重击、技能与爆发分别叠层，最多提高 48% 攻击力",
    kagura: "技能增伤叠满后另获 " + amount + "% 元素类伤害加成",
    jadeSpear: "攻击力增益叠满七层时，额外提高 " + amount + "% 伤害",
    spine: "在场时叠加输出与受伤倍率，受击掉一层",
    moonActive: "开启普攻回能窗口",
    moonEnergy: "爆发后的回能窗口内恢复 " + amount + " 点能量",
    masteryRecharge: "元素精通转化为充能效率",
    basicAttack: "普攻与重击追加 " + amount + "% 攻击力的伤害",
    afterSkill: "激活下一段范围伤害",
    currentShots: "储存 " + amount + " 次范围伤害",
    currentSplash: "消耗一次储存，额外造成范围伤害",
    quellerClock: "启动递增攻击力",
    queller: "技能效果期间每秒获得 " + amount + "% 攻击力，最多 " + rule.stacks + " 次",
    sunMark: "追加 " + amount + "% 攻击力的伤害并灼心标记目标",
    sunDamage: "重击灼心目标的伤害提高 " + amount + "%",
    forestLesson: "提高 " + amount + " 点元素精通，结束时打击一名附近敌人",
    guardMark: "获得一层疗护",
    guardHealth: "一层疗护提高 12% 最大生命，两层提高 24%"
  };
  return condition + chance + special[rule.stat] + duration + limit + wait;
}

function weaponPassiveText(weapon, limit = Infinity) {
  if (!weapon.passiveName) return "无精炼被动";
  if (!weapon.passives.length) return "精炼 1 · " + weapon.passiveName + " · 原触发条件尚未接入";
  return "基础被动 · " + weapon.passiveName + " · "+
    weapon.passives.slice(0, limit).map(describeWeaponRule).join("。") + (weapon.passives.length > limit ? "等" : "");
}
