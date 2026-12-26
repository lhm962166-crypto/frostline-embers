"use strict";

const CHARACTER_AURAS = {
  crawler: "ice", turret: "lightning", skater: "ice", shield: "stone", repair: "water",
  lobber: "fire", weeklyGuardian: "ice", weeklySentinel: "fire"
};
const GAME_ELEMENT_AURAS = {"火": "fire", "水": "water", "冰": "ice", "雷": "lightning", "风": "wind", "草": "grass", "岩": "stone"};

function enemyAura(enemy) {
  return GAME_ELEMENT_AURAS[ENEMIES[enemy?.kind]?.auraElement] || CHARACTER_AURAS[enemy?.kind] || "";
}

function newCharacterPassives(name) {
  const rules = CHARACTER_TALENTS[name];
  if (!rules) return null;
  const byEvent = Object.create(null);
  for (const rule of rules) {
    for (const event of [].concat(rule.event)) (byEvent[event] ||= []).push(rule);
  }
  return {rules, byEvent, ready: new Map(), flags: new Map(), buffs: new Map(), shown: new Map(),
    tick: 0, form: null};
}

function characterNotice(run, name, detail, interval = 1.35) {
  const state = run.player.talents;
  const previous = state.shown.get(name);
  if (previous && previous.time + (previous.detail === detail ? interval : 0.23) > run.time) return;
  state.shown.set(name, {time: run.time, detail});
  run.events.push({type: "talent", name, detail});
}

function characterEvent(run, event, data = {}) {
  const state = run.player.talents;
  const rules = state?.byEvent[event];
  if (!rules) return data;
  data.event = event;
  for (const rule of rules) {
    if ((state.ready.get(rule) ?? -Infinity) > run.time || (rule.when && !rule.when(run, data))) continue;
    const outcome = rule.apply(run, data);
    if (!outcome) continue;
    if (rule.cooldown) state.ready.set(rule, run.time + rule.cooldown);
    characterNotice(run, rule.name, outcome, event === "beforeHit" ? 3.1 : 1.35);
  }
  return data;
}

function talentFlag(run, key) {
  const record = run.player.talents?.flags.get(key);
  return record?.until > run.time ? record.amount : 0;
}

function setTalentFlag(run, key, amount, seconds) {
  run.player.talents.flags.set(key, {amount, until: run.time + seconds});
}

function takeTalentFlag(run, key) {
  const value = talentFlag(run, key);
  run.player.talents.flags.delete(key);
  return value;
}

function talentBuff(run, key, stat, amount, seconds, options = {}) {
  const buffs = run.player.talents.buffs;
  const current = buffs.get(key);
  const count = current?.until > run.time ? current.count : 0;
  const stacks = Math.min(options.cap || 1, count + 1);
  buffs.set(key, {stat, amount, count: stacks, until: run.time + seconds, ...options});
  return stacks;
}

function characterStat(run, stat, hit = {}) {
  let total = 0;
  const buffs = run.player.talents?.buffs;
  if (!buffs) return total;
  for (const value of buffs.values()) {
    if (value.stat === stat && value.until > run.time && (!value.kinds || value.kinds.includes(hit.kind))
      && (!value.element || value.element === hit.element) && (!value.form || !!rosterForm(run))
      && (!value.charging || !!run.player.gallery.charge)) {
      total += value.amount * value.count;
    }
  }
  return total;
}

function characterCast(run, kind, data = {}) {
  if (run.player.talents && run.mode === "battle") characterEvent(run, kind, data);
  if(["skill","burst"].includes(kind)&&run.mode==="battle") relicEvent(run,"cast","player",{...data,kind});
  return data;
}

function characterHeavyCost(run, price) {
  const rules = run.player.talents?.byEvent.charged;
  if (!rules || run.mode !== "battle") return price;
  return rules.reduce((cost, rule) => rule.price ? rule.price(run, cost) : cost, price);
}

function stepCharacterPassives(run, fighting) {
  const state = run.player.talents;
  if (!state) return;
  const form = rosterForm(run);
  if (state.form && !form && fighting) characterEvent(run, "formEnd", {form: state.form});
  state.form = rosterForm(run);
  if (state.tick > run.time) return;
  state.tick = run.time + 0.12;
  for (const [key, buff] of state.buffs) if (buff.until <= run.time) state.buffs.delete(key);
  characterEvent(run, "tick", {fighting, form: state.form});
}

function leaveCharacterRoom(player) {
  if (player.talents) player.talents.form = null;
}

function talentEnergy(run, amount) {
  const p = run.player;
  const previous = p.energy;
  p.energy = Math.min(p.maxEnergy, p.energy + amount);
  return Math.round(p.energy - previous);
}

function talentCharge(run, amount) {
  const state = run.player.gallery;
  const previous = state.power;
  state.power = clamp(state.power + amount, 0, ULTIMATE_MAX);
  return Math.round(state.power - previous);
}

function talentShorten(run, key, amount) {
  const p = run.player;
  const previous = p[key];
  p[key] = Math.max(0, previous - amount);
  return previous - p[key];
}

function healCharacter(run, amount, source = "other") {
  const p = run.player;
  if (!amount || p.hp <= 0) return 0;
  if (typeof onWeeklyBossPlayerHeal === "function") onWeeklyBossPlayerHeal(run, amount);
  if (p.hp >= p.maxHp) return 0;
  const actor=source==="partner"?"partner":"player";
  amount*=1+(relicStat(run,"heal",actor)+(actor==="partner"?relicStat(run,"heal")*.25:0))/100;
  const heal = characterEvent(run, "heal", {amount, source});
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + heal.amount);
  if (p.hp > before) {
    characterEvent(run, "life", {before, amount: p.hp - before, source});
    relicEvent(run,"heal",source==="partner"?"team":"player",{amount:p.hp-before,source});
    if (typeof constellationBonuses === "function" && constellationBonuses(run).healDroplet
      && typeof spawnSourceDroplets === "function" && (run._c4DropCd || 0) <= run.time) {
      run._c4DropCd = run.time + 4.0;
      spawnSourceDroplets(run, p, 1, 56);
    }
  } 
  return Math.max(0, p.hp - before);
}

function prepareCharacterHit(run, enemy, value, action, elementPlan) {
  if (!run.player.talents || !action || action.noTalent || run.mode !== "battle") return null;
  const element=elementPlan?.element || action.element;
  const reaction=elementPlan?.reaction || "";
  const data = {enemy, action, kind: action.source === "core" ? "core" : action.kind, element, reaction,
    value, bonus: 0, critBonus: 0,
    marked: enemy.rosterMark > run.time || enemy.talentMark > run.time,
    form: rosterForm(run), first: enemy.talentAction !== action.start + "/" + action.kind};
  data.bonus = characterStat(run, "damage", data);
  data.critBonus = characterStat(run, "crit", data);
  return characterEvent(run, "beforeHit", data);
}

function finishCharacterHit(run, data, dealt, crit, killed) {
  if (!data || dealt <= 0) return;
  const {enemy, action, element, reaction} = data;
  enemy.talentAction = action.start + "/" + action.kind;
  Object.assign(data, {dealt, crit, killed});
  characterEvent(run, "hit", data);
  if (reaction && (enemy.talentReactionAt ?? 0) <= run.time) {
    enemy.talentReactionAt = run.time + 0.40;
    characterEvent(run, "reaction", data);
  }
  if (killed) characterEvent(run, "kill", data);
}

function characterChargesOnHit(run, dealt, killed) {
  const gallery = run.player.gallery;
  if (!run.player.talents || !gallery) return 1;
  const event = characterEvent(run, "recharge", {dealt, killed, mult: 1});
  return event.mult * (1 + characterStat(run, "recharge") / 100);
}

function characterSupplies(run, payload) {
  if (!run.player.talents || !payload.source) return payload;
  return characterEvent(run, payload.source === "drop" ? "pickup" : "supply", payload);
}

function characterBuyPrice(run, offer) {
  const rules = run.player.talents?.byEvent.purchase;
  if (!rules || !offer.price) return offer;
  const discounts = rules.filter(rule => !rule.when || rule.when(run, offer));
  if (!discounts.length) return offer;
  const discount = discounts.reduce((sum, rule) => sum + rule.discount, 0);
  const price = Math.max(1, offer.price - discount);
  return {...offer, price, talentDiscounts: discounts, originalPrice: offer.price};
}

function characterPurchased(run, offer) {
  if (!offer.talentDiscounts || offer.price === offer.originalPrice) return;
  for (const rule of offer.talentDiscounts) characterNotice(run, rule.name, "购买少付 " + (offer.originalPrice - offer.price) + " 金币");
}
