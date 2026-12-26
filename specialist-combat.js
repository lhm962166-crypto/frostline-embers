"use strict";

const ULTIMATE_MAX = 100;
const FULL_CHARGE = 1.05;
const PLUNGE_TIME = 0.24;

function newSpecialist(role) {
  if (!role.special) return null;
  return {
    form: "ranged", overdrive: 0, power: 28, charge: null, lens: null,
    scan: 0, scanWait: 0, scanAction: null, lift: 0, dive: null, heavyDive: false, plungeAction: null,
    diveQueued: false, requireRelease: false
  };
}

function resetSpecialistRoom(state) {
  if (!state) return;
  Object.assign(state, {charge: null, lens: null, scan: 0, scanWait: 0, scanAction: null, lift: 0, dive: null, plungeAction: null,
    heavyDive: false, diveQueued: false, requireRelease: false});
}

function useSpecialSkill(run, role, input) {
  const p = run.player;
  const s = p.special;
  if (role.special === "dropforge" && (s.lift > 0 || s.dive)) return false;
  p.skillWait = role.cooldown;
  if (role.special === "switchrail") {
    s.form = s.form === "ranged" ? "close" : "ranged";
    p.combo = p.comboWindow = 0;
    playAvatarMotion(p, s.form === "close" ? "railClose" : "railOpen");
    executeCrewMove(run, role, s.form === "close" ? ["sweep", 82, 0.83] : ["fan", 3, 0.18], true);
    run.events.push({type: "message", text: s.form === "close" ? "拨轨 · 近战形态" : "拨轨 · 远程形态"});
  } else if (role.special === "lens") {
    playAvatarMotion(p, "lensPlant");
    const point = crewPoint(run, 85);
    s.lens = {...(crewClearPath(run, p, point) ? point : {x: p.x, y: p.y}), life: 6};
    effect(run, "burst", s.lens.x, s.lens.y, role.colors[1], {radius: 76, life: 0.32});
    run.events.push({type: "message", text: "折光棱镜已布置"});
  } else {
    playAvatarMotion(p, "anchorLaunch");
    s.plungeAction = run.weaponAction && {...run.weaponAction, kind: "plunge"};
    s.lift = 1.6;
    s.requireRelease = Boolean(input?.firing && !input.fireTap);
    s.diveQueued = false;
    p.invulnerable = Math.max(p.invulnerable, 0.30);
    effect(run, "burst", p.x, p.y, role.colors[1], {radius: 51, life: 0.25});
    run.events.push({type: "message", text: "已起跳 · 左键瞄准下坠"});
  }
  sound(run, "arm");
  return true;
}

function useSpecialUltimate(run) {
  const role = CREW[run.starter];
  const p = run.player;
  const s = p.special;
  if (!s || s.power < ULTIMATE_MAX || s.dive || s.scan > 0) return;
  s.power = 0;
  const presentation = {
    switchrail: ["crossSwords", "cross", "airFeathers", "beam"],
    lens: ["prism", "lattice", "mirror", "field"],
    dropforge: ["club", "landing", "rockFlake", "area"]
  }[role.special];
  const intro = startBurstIntro(run, "player",
    {color: role.colors[2], look: presentation, shape: presentation[3], windup: 0.28});
  intro.releasedAt = run.time + intro.windup;
  triggerWeaponEvent(run, "burst");
  if (role.special === "switchrail") {
    playAvatarMotion(p, "railCross");
    s.overdrive = 8;
    for (const angle of [-0.47, -0.36, -0.25, 0.25, 0.36, 0.47]) {
      bullet(run, p, p.angle + angle, 735, 48, {
        color: role.colors[2], pierce: true, projectile: "bow", ultimateFree: true, age: 0
      });
    }
    effect(run, "burst", p.x, p.y, role.colors[2], {radius: 75, life: 0.32});
  } else if (role.special === "lens") {
    s.charge = null;
    s.scan = 5;
    s.scanWait = 0;
    s.scanAction = run.weaponAction;
  } else {
    playAvatarMotion(p, "anchorLaunch");
    s.plungeAction = run.weaponAction && {...run.weaponAction, plunge: true};
    s.heavyDive = true;
    s.lift = 0.42;
    s.requireRelease = false;
    s.diveQueued = false;
    p.invulnerable = Math.max(p.invulnerable, 0.30);
  }
  sound(run,"burst-release",{point:p,source:"player",motif:intro.plan[2],shape:presentation[3]});
  run.events.push({type: "message", text: "大招 · " + role.ultimateName});
}

function chargeUltimate(run, dealt, killed) {
  const state = run.player.special || run.player.gallery;
  if (!state || state.overdrive > 0 || state.scan > 0 || state.heavyDive || state.dive?.heavy) return;
  const multiplier = weaponRecharge(run) * characterChargesOnHit(run, dealt, killed);
  state.power = Math.min(ULTIMATE_MAX, state.power + (dealt * 0.17 + (killed ? 4 : 0)) * multiplier);
}

function specialistMoveRate(player) {
  if (!player.special) return 1;
  if (player.special.dive) return 0;
  if (player.special.charge !== null) return 0.76;
  return player.special.lift > 0 ? 1.13 : 1;
}

function stepSpecialistStatus(player, dt, fighting) {
  const state = player.special;
  if (!state) return;
  state.overdrive = Math.max(0, state.overdrive - dt);
  if (state.lens && (state.lens.life -= dt) <= 0) state.lens = null;
  if (!fighting) resetSpecialistRoom(state);
}

function fireChargedShot(run, role, charge) {
  const p = run.player;
  const s = p.special;
  const ratio = Math.min(1, charge / FULL_CHARGE);
  const level = ratio >= 1 ? 2 : ratio >= 0.36 ? 1 : 0;
  const shot = [27, 53, 119][level];
  const color = level === 2 ? role.colors[2] : role.colors[1];
  playAvatarMotion(p, level ? "lensRelease" : "lensSnap");
  const kind=level?"charged":"normal";
  const action=run.weaponAction || {id:p.weapon,kind,start:run.time,energy:p.energy,...coreActionFields(run,kind)};
  bullet(run, p, p.angle, [630, 740, 870][level], shot, {
    radius:[4,6,10][level],color,pierce:level===2,age:0,life:1.25,weaponAction:action
  });
  effect(run, "muzzle", p.x + Math.cos(p.angle) * 20, p.y + Math.sin(p.angle) * 20, color, {angle: p.angle, life: 0.17});
  if (level === 2 && s.lens && distance(p, s.lens) <= 148) {
    bullet(run, s.lens, p.angle, 850, 51, {color: role.colors[1], pierce: true, radius: 6, age: 0});
    effect(run, "link", p.x, p.y, role.colors[1], {toX: s.lens.x, toY: s.lens.y, life: 0.23});
  }
  p.attack = [0.23, 0.29, 0.36][level];
  sound(run, level === 2 ? "heavy" : "fire");
}

function scanBeam(run, role) {
  const p = run.player;
  playAvatarMotion(p, "lensScan");
  let end = {x: p.x, y: p.y};
  for (let i = 12; i <= 560; i += 12) {
    const x = p.x + Math.cos(p.angle) * i;
    const y = p.y + Math.sin(p.angle) * i;
    if (x < FIELD.left || x > FIELD.right || y < FIELD.top || y > FIELD.bottom ||
      run.layout.cover.some(rect => overlaps(rect, x, y, 9))) break;
    end = {x, y};
  }
  const length = distance(p, end);
  for (const enemy of run.enemies) {
    const dx = enemy.x - p.x;
    const dy = enemy.y - p.y;
    const axial = dx * Math.cos(p.angle) + dy * Math.sin(p.angle);
    const cross = Math.abs(dx * Math.sin(p.angle) - dy * Math.cos(p.angle));
    if (enemy.hp > 0 && axial >= 0 && axial <= length + enemy.radius && cross < 21 + enemy.radius) {
      damageEnemy(run, enemy, 64, true, p, false, p.special.scanAction);
    }
  }
  effect(run, "scan-beam", p.x, p.y, role.colors[1], {toX: end.x, toY: end.y, life: 0.29});
}

function plungePoint(run, aim) {
  const p = run.player;
  const maxReach = p.special.heavyDive ? 232 : 171;
  const reach = aim?.visible ? Math.min(maxReach, distance(aim, p)) : Math.min(99, maxReach);
  return crewPoint(run, reach);
}

function startPlunge(run, aim) {
  const p = run.player;
  const s = p.special;
  const point = plungePoint(run, aim);
  playAvatarMotion(p, "anchorDive");
  s.dive = {height: Math.max(22, specialistLift(p)), heavy: s.heavyDive, time: PLUNGE_TIME, point};
  s.lift = 0;
  s.diveQueued = false;
  p.invulnerable = Math.max(p.invulnerable, PLUNGE_TIME + 0.13);
  p.dashLeft = 0;
  p.vx = p.vy = 0;
  sound(run, "dash");
}

function landPlunge(run, role, dive) {
  const p = run.player;
  playAvatarMotion(p, dive.heavy ? "anchorQuake" : "anchorLand");
  const radius = dive.heavy ? 138 : 98;
  effect(run, "burst", p.x, p.y, role.colors[1], {radius, life: 0.46});
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || distance(p, enemy) > radius + enemy.radius || !crewClearPath(run, p, enemy)) continue;
    damageEnemy(run, enemy, dive.heavy ? 171 : 96, true, p, !dive.heavy, p.special.plungeAction);
  }
  if (dive.heavy) {
    run.deploys.push({kind: "crew-shockwave", x: p.x, y: p.y, radius: 138, wait: 0.36, life: 0.92,
      color: role.colors[1], pulses: 2, weaponAction: p.special.plungeAction});
  }
  p.special.dive = null;
  p.special.heavyDive = false;
  p.attack = dive.heavy ? 0.45 : 0.31;
  sound(run, "heavy");
}

function stepPlungeWave(run, wave) {
  wave.radius += 33;
  effect(run, "burst", wave.x, wave.y, wave.color, {radius: wave.radius, life: 0.38});
  for (const enemy of run.enemies) {
    if (enemy.hp > 0 && distance(wave, enemy) <= wave.radius + enemy.radius && crewClearPath(run, wave, enemy)) {
      damageEnemy(run, enemy, 56, true, wave, false, wave.weaponAction);
    }
  }
  wave.wait = 0.36;
  if (--wave.pulses === 0) wave.life = 0;
}

function stepSpecialistAttack(run, input, dt) {
  const p = run.player;
  const s = p.special;
  if (!s) return false;
  const role = CREW[run.starter];
  if (s.dive) {
    const dive = s.dive;
    const ratio = Math.min(1, dt / dive.time);
    slide(run, p, (dive.point.x - p.x) * ratio, (dive.point.y - p.y) * ratio);
    dive.time -= dt;
    if (dive.time <= 0) landPlunge(run, role, dive);
    return true;
  }
  if (s.lift > 0) {
    s.lift = Math.max(0, s.lift - dt);
    if (!input.firing) s.requireRelease = false;
    if (!s.heavyDive && !s.requireRelease && (input.firing || input.fireTap)) s.diveQueued = true;
    if ((s.heavyDive && s.lift <= 0.1) || (s.diveQueued && s.lift <= 1.43)) startPlunge(run, input.aim);
    return true;
  }
  if (s.scan > 0) {
    s.scanWait -= dt;
    if (s.scanWait <= 0) {
      scanBeam(run, role);
      s.scan--;
      s.scanWait += 0.24;
    }
    return true;
  }
  if (role.special !== "lens" || WEAPONS[p.weapon].native !== role.id) {
    s.charge = null;
    return false;
  }
  if (s.charge === null && (input.firing || input.fireTap) && p.attack === 0) s.charge = 0;
  if (s.charge !== null && input.firing) {
    const rate = s.lens && distance(p, s.lens) <= 148 ? 2 : 1;
    s.charge = Math.min(FULL_CHARGE, s.charge + rate * dt);
  } else if (s.charge !== null) {
    fireChargedShot(run, role, s.charge);
    s.charge = null;
  }
  return true;
}

function specialistLift(player) {
  const state = player.special;
  if (!state) return 0;
  if (state.dive) return state.dive.height * Math.max(0, state.dive.time / PLUNGE_TIME);
  if (state.lift <= 0) return 0;
  return Math.min(36, state.lift * 115, (state.heavyDive ? 0.42 - state.lift : 1.6 - state.lift) * 145);
}
