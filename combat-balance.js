"use strict";

// Fixed progression by route depth. Equipment remains useful in every region.
function encounterHealth(run, spec, elite) {
  if (run.relicDomain && !spec.boss) return Math.max(125,Math.round((spec.hp*2+35)*[0,.73,1,1.3][run.relicDomain.level]));
  if (run.terrainTrial && !spec.boss) return Math.max(240, Math.round(spec.hp*2.2+40));
  if (run.elementTrial && !spec.boss) return Math.max(320, Math.round(spec.hp * 2.5 + 40));
  if (run.practice && !spec.boss) return Math.max(135, Math.round(spec.hp * 1.65 + 45));

  let health;
  if (spec.boss) {
    health = spec.weekly ? spec.hp * 9.2 : spec.hp * 10 + 260;
  } else {
    const light=spec.body==="slime"||spec.body==="float";
    const minimum = spec.category === "精英敌人" ? 390 : spec.category === "普通精英" ? 315 : light ? 205 : 245;
    health = Math.max(minimum,spec.hp*(light?3.0:3.65)+55);
    if (elite) health *= 1.40;
  }
  health*=difficultyFor(run).health;
  if(run.endless) return Math.round(health*(1.08+Math.min(1.8,(run.endless.wave-1)*.045)));
  const quick=run.adventureMode==="quick";
  const progression = 1 + (quick ? .11 : .065) * clamp(run.areaIndex, 0, 7);
  return Math.round(health * progression * (quick ? (spec.boss ? .92 : .95) : 1));
}

const DAMAGE_CURVES = {
  normal: {scale: .86, knee: 58, headroom: 56, budget: 126},
  charged: {scale: .92, knee: 76, headroom: 52, budget: 132},
  plunge: {scale: .95, knee: 85, headroom: 75},
  skill: {scale: .98, knee: 85, headroom: 85},
  burst: {scale: 1, knee: 118, headroom: 122},
  other: {scale: .95, knee: 75, headroom: 74}
};

function damageCurve(action) {
  return DAMAGE_CURVES[action?.kind] || DAMAGE_CURVES.other;
}

function balanceOutgoingDamage(value, action) {
  if (action?.kind === "partner" || ["reaction","terrain","relic","growth"].includes(action?.source)) return Math.max(0, value);
  const {scale, knee, headroom} = damageCurve(action);
  const damage = Math.max(0, value * scale);
  if (damage <= knee) return damage;
  // Strong passives and critical hits continue to increase damage smoothly.
  return knee + headroom * (1 - Math.exp(-(damage - knee) / headroom));
}

function attackDamageRemaining(enemy, action) {
  const budget = damageCurve(action).budget;
  if (!budget || !Number.isFinite(action?.start)) return Infinity;
  enemy.attackDamage ??= new Map();
  const key = action.kind + "/" + action.start;
  return Math.max(0, budget - (enemy.attackDamage.get(key) || 0));
}

function recordAttackDamage(enemy, action, dealt) {
  if (!damageCurve(action).budget || !Number.isFinite(action?.start) || dealt <= 0) return;
  const key = action.kind + "/" + action.start;
  enemy.attackDamage.set(key, (enemy.attackDamage.get(key) || 0) + dealt);
  // Keep enough recent actions for arrows and other delayed follow-up hits.
  if (enemy.attackDamage.size > 48) enemy.attackDamage.delete(enemy.attackDamage.keys().next().value);
}

function enemyExposure(enemy, time) {
  if (enemy.mobWeakUntil > time) return 1.5;
  if (enemy.mobWard > 0) return 1;
  if (enemy.mobStagger > 0) return 1.25;
  if (enemy.mobAttack?.phase === "recover") return ENEMIES[enemy.kind].boss ? 1.12 : 1.18;
  return 1;
}

function balanceIncomingDamage(run, value) {
  const noBaseArmorScale = 0.78;
  if(run.endless) return value*noBaseArmorScale*difficultyFor(run).incoming*(1+Math.min(.55,(run.endless.wave-1)*.015));
  if(run.relicDomain) return value*noBaseArmorScale*[0,.72,1,1.18][run.relicDomain.level];
  if (run.practice || run.elementTrial || run.terrainTrial) return value * .42;
  return value * noBaseArmorScale * difficultyFor(run).incoming * (1 + .035 * clamp(run.areaIndex, 0, 7));
}
