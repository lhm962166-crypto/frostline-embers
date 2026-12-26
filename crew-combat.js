"use strict";

function crewPoint(run, range) {
  const p = run.player;
  return {
    x: clamp(p.x + Math.cos(p.angle) * range, FIELD.left + 18, FIELD.right - 18),
    y: clamp(p.y + Math.sin(p.angle) * range, FIELD.top + 18, FIELD.bottom - 18)
  };
}

function crewClearPath(run, from, to) {
  return !run.layout.cover.some(rect => [0.25, 0.5, 0.75, 1].some(t =>
    overlaps(rect, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)));
}

function attackCrew(run, role) {
  const p = run.player;
  const state = p.special;
  const combo = state?.form === "close" && role.closeCombo ? role.closeCombo : role.combo;
  if (p.comboWindow <= 0) p.combo = 0;
  const step = combo[p.combo];
  p.combo = (p.combo + 1) % combo.length;
  p.attack = CREW_MOVES[step[0]].delay;
  p.comboWindow = p.attack + 0.48;
  if (role.special === "switchrail") {
    playAvatarMotion(p, step[0] === "jab" ? "railThrust" : step[0] === "sweep" ? "railSlash" : "railShot");
  } else if (role.special === "dropforge") {
    playAvatarMotion(p, step[0] === "slam" ? "anchorSmash" : "anchorSwing");
  } else {
    playAvatarMotion(p, ["sweep", "slam", "ring", "jab", "dash"].includes(step[0]) ? "swing" : "shot");
  }
  executeCrewMove(run, role, step, false);
  if (state?.overdrive > 0) {
    state.form = state.form === "ranged" ? "close" : "ranged";
    p.combo = 0;
  }
}

function useCrewSkill(run, input) {
  const p = run.player;
  const role = run.role;
  if (p.skillWait > 0) return;
  if (role.special) {
    if (useSpecialSkill(run, role, input)) triggerWeaponEvent(run, "skill");
    return;
  }
  if (!role.skill) return;
  playAvatarMotion(p, "cast");
  p.skillWait = role.cooldown;
  triggerWeaponEvent(run, "skill");
  for (const move of role.skill) executeCrewMove(run, role, move, true);
  sound(run, "core");
  run.events.push({type: "message", text: role.skillName + "已释放"});
}

function executeCrewMove(run, role, [kind, a, b], skill) {
  const p = run.player;
  const color = role.colors[1];
  const boosted = (p.skillBoost > 0 || p.special?.overdrive > 0) && !skill;
  const damage = Math.round((CREW_MOVES[kind].power || 0) * (skill ? 1.55 : boosted ? 1.32 : 1));
  const core = !skill && p.armed;
  const angle = p.angle;
  function hit(enemy, value, piercing, from) {
    damageEnemy(run, enemy, value, piercing, from);
  }

  if (kind === "guard") {
    p.armor = Math.min(p.maxArmor, p.armor + 30);
    p.invulnerable = Math.max(p.invulnerable, 0.55);
    effect(run, "burst", p.x, p.y, color, {radius: 55});
    return;
  }
  if (kind === "refill") {
    giveSupplies(run, {energy: 36});
    return;
  }
  if (kind === "surge") {
    p.skillBoost = 5;
    return;
  }

  if (kind === "fan" || kind === "bolt" || kind === "needle" || kind === "return") {
    const count = kind === "fan" ? a : 1;
    const speed = kind === "fan" ? 645 : a;
    const throwAngle = angle + ((kind === "needle" || kind === "return") ? b || 0 : 0);
    for (let i = 0; i < count; i++) {
      const offset = kind === "fan" ? (i - (count - 1) / 2) * b : 0;
      bullet(run, p, throwAngle + offset, speed, damage, {
        color, speed, core, radius: kind === "bolt" ? 7 : 4, age: 0,
        pierce: kind === "needle", splash: kind === "bolt" ? b : 0,
        returning: kind === "return", triggerOnHit: true,
        projectile: kind === "needle" || role.group === "marks" && kind === "fan" ? "bow" : null,
        life: 1.18
      });
    }
    sound(run, kind === "bolt" ? "heavy" : "fire");
    return;
  }

  if (kind === "chain") {
    const origin = {x: p.x, y: p.y};
    const linked = new Set();
    let from = origin;
    for (let i = 0; i < (b || 4); i++) {
      const radius = i ? Math.max(90, a * 0.71) : a;
      let target = null;
      let best = radius;
      for (const enemy of run.enemies) {
        if (enemy.hp <= 0 || linked.has(enemy) || (!i && Math.cos(directionTo(p, enemy) - angle) < 0.22)) continue;
        const range = distance(from, enemy);
        if (range >= best || !crewClearPath(run, from, enemy)) continue;
        best = range;
        target = enemy;
      }
      if (!target) break;
      linked.add(target);
      effect(run, "link", from.x, from.y, color, {toX: target.x, toY: target.y, life: 0.23});
      hit(target, Math.max(18, damage - i * 7), true, from);
      from = target;
    }
    if (!linked.size) {
      const far = crewPoint(run, a * 0.6);
      effect(run, "link", p.x, p.y, color, {toX: far.x, toY: far.y, life: 0.15});
    }
    sound(run, "fire");
    return;
  }

  if (kind === "field" || kind === "turret") {
    const aimRange = kind === "field" ? (skill ? 118 : 89) : 72;
    const target = crewPoint(run, aimRange);
    const point = crewClearPath(run, p, target) ? target : {x: p.x, y: p.y};
    const deployKind = kind === "field" ? "crew-field" : "crew-turret";
    const active = run.deploys.filter(item => item.kind === deployKind);
    if (active.length >= 3) active[0].life = 0;
    run.deploys.push({kind: deployKind, ...point, life: kind === "field" ? b : a, wait: 0, angle, color,
      range: kind === "field" ? a : b, shot: damage, core, weaponAction: run.weaponAction});
    sound(run, "arm");
    return;
  }

  const origin = {x: p.x, y: p.y};
  if (kind === "dash") {
    const ticks = Math.ceil(a / 11);
    for (let i = 0; i < ticks; i++) slide(run, p, Math.cos(angle) * a / ticks, Math.sin(angle) * a / ticks);
    effect(run, "link", origin.x, origin.y, color, {toX: p.x, toY: p.y, life: 0.24});
    p.invulnerable = Math.max(p.invulnerable, 0.19);
  }
  const pivot = kind === "slam" ? crewPoint(run, Math.floor(a * 0.56)) : p;
  const range = kind === "slam" ? a * 0.58 : kind === "dash" ? 57 : a;
  const spread = kind === "sweep" ? b : kind === "jab" ? 0.18 : Math.PI;
  if (spread === Math.PI || kind === "slam") effect(run, "burst", pivot.x, pivot.y, color, {radius: range, life: 0.35});
  else effect(run, "slash", p.x, p.y, color, {radius: range, angle, extent: spread, life: 0.23});
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || distance(enemy, pivot) > range + enemy.radius) continue;
    const facing = Math.abs(Math.atan2(Math.sin(directionTo(p, enemy) - angle), Math.cos(directionTo(p, enemy) - angle)));
    if (kind !== "slam" && facing > spread && distance(enemy, p) > enemy.radius + p.radius) continue;
    if (!crewClearPath(run, p, enemy)) continue;
    hit(enemy, damage, kind !== "sweep", p);
  }
  sound(run, kind === "slam" || kind === "ring" ? "heavy" : "fire");
}
