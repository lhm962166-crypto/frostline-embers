"use strict";

const GALLERY_KITS = {
  "01-迪卢克.png": {
    element: "fire",
    normalDetail: "挥舞双手剑。可在前两次燃径突进后穿插普攻。",
    skillName: "燃径三踏",
    skillDetail: "F 依次横斩、回扫、踏步重斩。每段可重新瞄准，前两段之后能穿插普攻，第三段命中会点燃。",
    cooldown: 8,
    ultimateName: "余烬翼阵",
    ultimateDetail: "短暂聚火后挥剑放出火鸟。火鸟展开双翼，穿透并点燃前方沿途敌人。"
  }
};

const EMBER = "#ff8c4b";
const EMBER_STEPS = [
  {distance: 90, time: 0.14, windup: 0.06, damage: 37, radius: 42, sweep: 1.18, turn: 1, motion: "emberStep"},
  {distance: 110, time: 0.16, windup: 0.09, damage: 48, radius: 52, sweep: 1.50, turn: -1, motion: "emberHook"},
  {distance: 132, time: 0.18, windup: 0.14, damage: 64, radius: 65, sweep: 0.83, turn: 1, motion: "emberBreak"}
];
const EMBER_CHAIN_WINDOW = 1.85;
const EMBER_BIRD_WINDUP = 0.55;

function newGalleryCombat(role) {
  if (role.galleryKit?.normals) return newRosterState(role.galleryKit);
  return role.galleryKit
    ? {power: 36, stage: 0, until: 0, dash: null, birdCast: null, queue: [], cooldownReset: false,
      swing: null, swingTurn: 1}
    : null;
}

function prepareEmberSwing(run, weapon, heavy) {
  const p = run.player;
  const turn = heavy ? 1 : p.gallery.swingTurn;
  const motion = heavy ? "emberHeavySwing" : turn < 0 ? "emberReturnSwing" : "emberSwing";
  const impact = heavy ? 0.17 : 0.085;
  playAvatarMotion(p, motion, p.angle);
  beginWeaponMotion(p, "greatsword", p.angle, impact, AVATAR_MOTIONS[motion].time, {turn, heavy});
  p.gallery.swing = {weapon, heavy, turn, angle: p.angle, action: run.weaponAction, time: run.time + impact};
  if (!heavy) p.gallery.swingTurn = -turn;
}

function finishEmberChain(player, role) {
  const state = player.gallery;
  if (state.stage && !state.cooldownReset) player.skillWait = Math.max(player.skillWait, role.cooldown);
  state.stage = 0;
  state.until = 0;
  state.dash = null;
  state.queue.length = 0;
  state.cooldownReset = false;
}

function queueEmberDash(run) {
  const {player: p, role} = run;
  const state = p.gallery;
  if (p.skillWait > 0 || state.birdCast) return;
  if (!state.dash && state.stage && run.time >= state.until) {
    finishEmberChain(p, role);
    return;
  }
  if (state.stage + state.queue.length >= EMBER_STEPS.length) return;
  state.queue.push({
    angle: p.angle,
    action: run.weaponAction && {...run.weaponAction, element: "fire"}
  });
}

function beginEmberDash(run) {
  const p = run.player;
  const state = p.gallery;
  const queued = state.queue.shift();
  const step = EMBER_STEPS[state.stage++];
  const variant = state.stage === 3 ? "finisher" : state.stage === 2 ? "follow" : "skill";
  const visuals = {look: castLook(p, variant), angle: queued.angle, color: EMBER, kind: "skill", targets: new Map()};
  visuals.skillStyle = rosterSkillPresentation(p, variant, visuals.look);
  sound(run,"cast-ready",{point:p,element:"fire",weapon:"greatsword",source:"player",skillMark:visuals.skillStyle?.mark});
  state.until = run.time + step.windup + step.time + EMBER_CHAIN_WINDOW;
  state.dash = {...step, ...queued, remaining: step.time, hit: new Set(), trailWait: 0, visuals};
  p.dashLeft = 0;
  p.vx = p.vy = 0;
  buildCastTell(run, visuals, {kind: "dash", distance: step.distance, radius: step.radius}, step.windup, true);
  playAvatarMotion(p, step.motion, queued.angle);
  beginWeaponMotion(p, "greatsword", queued.angle, step.windup, AVATAR_MOTIONS[step.motion].time,
    {turn: step.turn, heavy: state.stage === EMBER_STEPS.length});
  characterCast(run, "skill", {name: run.role.skillName, follow: state.stage > 1});
  triggerWeaponEvent(run, "skill", {action: queued.action});
}

function stepGalleryMovement(run, dt, fighting) {
  const {player: p, role} = run;
  const state = p.gallery;
  if (!state) return false;
  if (role.galleryKit.normals) return stepRosterMovement(run, dt, fighting);
  if (!fighting) {
    if (state.stage || state.queue.length) finishEmberChain(p, role);
    if (state.birdCast) p.avatarMotion = state.birdCast = null;
    state.swing = null;
    p.weaponMotion = null;
    p.castPose = null;
    return false;
  }
  if (state.swing && run.time >= state.swing.time) {
    const swing = state.swing;
    state.swing = null;
    swingArsenal(run, swing.weapon, swing);
  }
  if (state.birdCast) {
    p.angle = state.birdCast.angle;
    state.birdCast.left -= dt;
    if (state.birdCast.left <= 0) releaseEmberBird(run);
    return true;
  }
  if (!state.dash && state.queue.length && !state.swing) beginEmberDash(run);
  const dash = state.dash;
  if (!dash) {
    if (state.stage && run.time >= state.until) finishEmberChain(p, role);
    return false;
  }

  p.angle = dash.angle;
  if (dash.windup > 0) {
    dash.windup -= dt;
    if (dash.windup > 0.0001) return true;
    dash.windup = 0;
    const heavy = state.stage === EMBER_STEPS.length;
    p.invulnerable = Math.max(p.invulnerable, dash.time);
    effect(run, "ember-cut", p.x, p.y, EMBER, {angle: dash.angle, sweep: dash.sweep,
      turn: dash.turn, radius: dash.radius, travel: dash.distance * 0.35, heavy, life: heavy ? 0.32 : 0.22});
    releaseCastPresentation(run, {kind: "dash"}, dash.visuals, p, dash.angle);
    sound(run,"cast-release",{point:p,element:"fire",weapon:"greatsword",shape:"dash",big:heavy,source:"player",skillMark:dash.visuals.skillStyle?.mark});
  }
  const before = {x: p.x, y: p.y};
  const travel = dash.distance / dash.time * Math.min(dt, dash.remaining);
  const sweepCos = Math.cos(dash.sweep);
  slide(run, p, Math.cos(dash.angle) * travel, Math.sin(dash.angle) * travel);
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || dash.hit.has(enemy.id)) continue;
    const range = distance(p, enemy);
    if (range > dash.radius + enemy.radius
      || (range > enemy.radius && Math.cos(directionTo(p, enemy) - dash.angle) < sweepCos)
      || !crewClearPath(run, p, enemy)) continue;
    dash.hit.add(enemy.id);
    const beforeHit = enemy.hp;
    damageEnemy(run, enemy, dash.damage, true, p, true, dash.action);
    if (enemy.hp < beforeHit) castImpact(run, dash.visuals, enemy, {kind: "cut"});
    if (state.stage === EMBER_STEPS.length) igniteGalleryEnemy(enemy, 7, 3);
    sparks(run, enemy.x, enemy.y, "#ffae61", 5);
  }
  dash.remaining -= dt;
  dash.trailWait -= dt;
  if (dash.trailWait <= 0 && distance(p, before) > 0) {
    effect(run, "ember-trail", before.x, before.y, EMBER,
      {toX: p.x, toY: p.y, radius: dash.radius * 0.46, life: 0.23, angle: dash.angle,
        skillStyle: dash.visuals.skillStyle});
    dash.trailWait = 0.031;
  }
  if (dash.remaining <= 0.0001 || Math.hypot(p.x - before.x, p.y - before.y) < travel * 0.35) {
    if (state.stage === EMBER_STEPS.length) {
      effect(run, "ember-flare", p.x, p.y, EMBER, {angle: dash.angle, radius: 37, life: 0.24});
      finishEmberChain(p, role);
    } else {
      state.dash = null;
      state.until = run.time + EMBER_CHAIN_WINDOW;
    }
  }
  return true;
}

function gatherEmberBird(run) {
  const p = run.player;
  const state = p.gallery;
  if (state.power < ULTIMATE_MAX || state.dash || state.queue.length || state.birdCast) return false;
  const visuals = {look: castLook(p, "burst"), angle: p.angle, color: EMBER, kind: "burst", targets: new Map()};
  state.birdCast = {angle: p.angle, left: EMBER_BIRD_WINDUP, visuals,
    action: run.weaponAction && {...run.weaponAction, element: "fire"}};
  state.swing = null;
  p.dashLeft = 0;
  p.vx = p.vy = 0;
  buildCastTell(run, visuals, null, EMBER_BIRD_WINDUP, true);
  visuals.intro = startBurstIntro(run, "player",
    {color: EMBER, look: visuals.look, shape: "bolt", windup: EMBER_BIRD_WINDUP});
  playAvatarMotion(p, "emberGather", p.angle);
  beginWeaponMotion(p, "greatsword", p.angle, EMBER_BIRD_WINDUP, EMBER_BIRD_WINDUP + 0.26,
    {heavy: true, sequence: "emberBird"});
  return true;
}

function releaseEmberBird(run) {
  const p = run.player;
  const state = p.gallery;
  const {angle, action, visuals} = state.birdCast;
  state.birdCast = null;
  state.power = 0;
  playAvatarMotion(p, "emberBird", angle);
  characterCast(run, "burst", {name: run.role.ultimateName, charge: ULTIMATE_MAX});
  triggerWeaponEvent(run, "burst", {action});
  releaseCastPresentation(run, {kind: "bolt"}, visuals, p, angle);
  const pose = avatarPose(p, false, run.time);
  const blade = twoHandedPose(WEAPONS[p.weapon], pose, weaponArms(p, pose, Math.cos(angle) < -0.06),
    p.weaponMotion, weaponMotionFrame(p.weaponMotion));
  const tip = weaponPoint(blade.grip, blade.angle, 26);
  bullet(run, p, angle, 462, 119, {color: EMBER, radius: 35, life: 1.17, age: 0, offset: 0,
    pierce: true, projectile: "ember-bird", ultimateFree: true, weaponAction: action, visuals,
    spriteLaunch: {x: p.x, y: p.y, dx: tip.x - p.x, dy: tip.y - p.y}});
  effect(run, "ember-cut", blade.grip.x, blade.grip.y, EMBER, {angle, sweep: 1.08,
    turn: Math.cos(angle) < 0 ? -1 : 1, radius: 69, travel: 18, life: 0.25, heavy: true});
  effect(run, "ember-flare", tip.x, tip.y, EMBER, {angle, radius: 62, life: 0.30});
  sparks(run, p.x, p.y, "#ffcb78", 12);
  sound(run,"burst-release",{point:p,element:"fire",weapon:"greatsword",shape:"bolt",source:"player",motif:visuals.intro?.plan?.[2]||"bird"});
  run.events.push({type: "message", text: "大招 · " + run.role.ultimateName});
}

function endEmberBird(run, shot) {
  effect(run, "ember-flare", shot.x, shot.y, EMBER, {angle: shot.angle, radius: 50, life: 0.28});
  sparks(run, shot.x, shot.y, "#ff9b58", 10);
}

function igniteGalleryEnemy(enemy, damage, ticks) {
  if (enemy.hp <= 0) return;
  const previous = enemy.galleryBurn;
  enemy.galleryBurn = {
    damage: Math.max(damage, previous?.damage || 0),
    ticks: Math.max(ticks, previous?.ticks || 0),
    wait: previous?.wait ?? 0.38
  };
}

function stepGalleryBurn(run, enemy, dt) {
  const burn = enemy.galleryBurn;
  if (!burn || enemy.hp <= 0) return;
  burn.wait -= dt;
  if (burn.wait > 0) return;
  damageEnemy(run, enemy, burn.damage, true, null, false, null);
  effect(run, "ember-trail", enemy.x - 5, enemy.y, EMBER,
    {toX: enemy.x + 2, toY: enemy.y - 15, radius: 7, life: 0.29});
  burn.wait += 0.38;
  if (--burn.ticks === 0 || enemy.hp <= 0) enemy.galleryBurn = null;
}
