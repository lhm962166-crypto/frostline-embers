"use strict";

const ROSTER_COLORS = {
  fire: "#ff9b57", water: "#77dcfa", grass: "#a3ed70", lightning: "#d8a1ff",
  stone: "#ffcf72", ice: "#a6eeff", wind: "#8cf4d5", physical: "#f7ebd3"
};

function newRosterState(kit) {
  return {power: 36, element: kit.element, style: kit.held, combo: 0, comboUntil: 0, busy: 0, castName: "", pending: [], fields: [],
    form: null, formUntil: 0, formMotion: null, formLanding: null, formTransition: null, formCast: null,
    stock: 0, rank: 0, charge: null, travel: null, anchor: null, lift: 0,
    airUntil: 0, primedUntil: 0, contactHits: new Map()};
}

function clearRosterRoom(p) {
  const state = p.gallery;
  Object.assign(state, {combo: 0, comboUntil: 0, busy: 0, castName: "", form: null, formUntil: 0, formMotion: null, formLanding: null,
    formTransition: null, formCast: null, stock: 0, rank: 0, charge: null, travel: null, anchor: null,
    lift: 0, airUntil: 0, primedUntil: 0, hydroBeam: null});
  state.contactHits.clear();
  state.pending.length = 0;
  state.fields.length = 0;
}

function rosterForm(run) {
  const state = run.player.gallery;
  return state?.formUntil > run.time ? state.form : null;
}

function rosterAim(p, aim) {
  return aim.visible ? aim : {x: p.x + Math.cos(p.angle) * 320, y: p.y + Math.sin(p.angle) * 320};
}

function rosterMoveRate(run) {
  const chargeRate = run.player.gallery?.charge ? 0.73 : 1;
  return (rosterForm(run)?.moveRate || 1) * chargeRate;
}

function rosterPoint(run, aim, range, p = run.player) {
  const angle = directionTo(p, aim);
  const reach = Math.min(range, distance(aim, p));
  let point = {x: p.x, y: p.y};
  const steps = Math.ceil(reach / 12);
  for (let i = 1; i <= steps; i++) {
    const next = {x: clamp(p.x + Math.cos(angle) * reach * i / steps, FIELD.left + 8, FIELD.right - 8),
      y: clamp(p.y + Math.sin(angle) * reach * i / steps, FIELD.top + 8, FIELD.bottom - 8)};
    if (run.layout.cover.some(rect => overlaps(rect, next.x, next.y))) break;
    point = next;
  }
  return point;
}

function rosterNearest(run, from, range, exclude = null) {
  let nearest = null;
  let reach = range;
  for (const enemy of run.enemies) {
    const d = distance(from, enemy);
    if (enemy.hp > 0 && !exclude?.has(enemy.id) && d < reach && crewClearPath(run, from, enemy)) {
      nearest = enemy;
      reach = d;
    }
  }
  return nearest;
}

function rosterStock(run, amount) {
  const state = run.player.gallery;
  state.stock = clamp(state.stock + amount, 0, run.role.galleryKit.cap || 5);
}

function syncSourceDroplets(run) {
  if (!run.sourceDroplets) return;
  run.sourceDroplets = run.sourceDroplets.filter(d => d.until > run.time);
  if (run.role?.name === "那维莱特" && run.player?.gallery) {
    run.player.gallery.stock = Math.min(run.role.galleryKit?.cap || 6, run.sourceDroplets.length);
  }
}

function spawnSourceDroplets(run, origin, count, spread) {
  if (!run.sourceDroplets) run.sourceDroplets = [];
  const baseAngle = run.player.angle + (count === 6 ? 0.25 : 0);
  for (let i = 0; i < count; i++) {
    const a = baseAngle + (Math.PI * 2 * i) / count + (count === 3 ? 0.5 : 0);
    const dist = spread * (count === 6 ? (i % 2 === 0 ? 0.72 : 1.08) : 0.92);
    let dx = clamp(origin.x + Math.cos(a) * dist, FIELD.left + 26, FIELD.right - 26);
    let dy = clamp(origin.y + Math.sin(a) * dist, FIELD.top + 26, FIELD.bottom - 26);
    if (run.layout?.cover?.some(rect => overlaps(rect, dx, dy))) {
      dx = clamp(run.player.x + Math.cos(a) * 48, FIELD.left + 26, FIELD.right - 26);
      dy = clamp(run.player.y + Math.sin(a) * 48, FIELD.top + 26, FIELD.bottom - 26);
    }
    run.sourceDroplets.push({x: dx, y: dy, born: run.time, until: run.time + 15});
    effect(run, "roster-ring", dx, dy, "#7ceeff", {radius: 22, life: 0.30});
  }
  if (run.sourceDroplets.length > 9) run.sourceDroplets.splice(0, run.sourceDroplets.length - 9);
  syncSourceDroplets(run);
}

function castRoster(run, action, kind, aim, scale = 1, terms = {}) {
  const p = run.player, state = p.gallery, kit = run.role.galleryKit;
  const form = rosterForm(run);
  const basic = kind === "normal" || kind === "charged";
  const weapon = WEAPONS[p.weapon];
  const gesture = weaponMotionName(p, weapon, action, kind, terms.beat);
  const weaponWindup = rosterWeaponWindup(action, kind, gesture, terms.drawLevel > 0);
  const windup = kind === "burst" ? Math.max(0.46, weaponWindup) : weaponWindup;
  const passive = {name: action.name, charge: terms.charge, follow: terms.follow, mult: 1, crit: 0, parts: {}, ...terms};
  if (kind !== "charged") characterCast(run, kind, passive);
  if (action.cost) rosterStock(run, -action.cost);
  const weaponAction = run.weaponAction && {...run.weaponAction, name: action.name, plunge: action.motion === "rosterDrop",
    lifeCost: passive.lifeCost || 0, talentCrit: passive.crit};
  const tcMult = typeof talentAndConstellationMult === "function" ? talentAndConstellationMult(run, kind) : 1;
  const context = {angle: p.angle, aim: {...aim}, origin: {x: p.x, y: p.y}, action: weaponAction, gesture,
    power: scale * passive.mult * tcMult * (basic ? weapon.shot : 1), parts: passive.parts,
    color: ROSTER_COLORS[kit.element], kind, form, hit: new Set()};
  const variant = kind === "skill" ? (terms.follow ? "follow" : kind)
    : kind === "burst" ? action === kit.formBurst ? "alternate" : action === kit.primedBurst ? "primed" : kind
      : kind === "plunge" ? "plunge" : "";
  if (variant) {
    context.look = castLook(p, variant);
    if (context.look) {
      if (kind === "skill") context.skillStyle = rosterSkillPresentation(p, variant, context.look);
      context.targets = new Map();
      beginCastPresentation(run, action, context, windup);
    }
  } else if (basic && form && state.formCast?.skillStyle) {
    context.look = state.formCast.look;
    context.skillStyle = state.formCast.skillStyle;
    context.targets = new Map();
  } else if (formPresentation(form) && (action.motion === "rosterDrop" || form.weaponStyle === "claws")) {
    context.look = castLook(p, action.motion === "rosterDrop" ? "skill" : "burst");
    context.targets = new Map();
  }
  if (kind === "burst") {
    const first = action.moves.find(move => CAST_RELEASE_KINDS.has(move.kind));
    const shape = action.moves.some(move => move.kind === "stance") ? "stance" : first?.kind;
    const plan = MAIN_BURST_DIRECTION[p.appearance?.slice(0, 2)];
    // The camera follows a leaping strike through takeoff. Its impact effect waits for the landing.
    const cueMove = first?.kind === "dash" && plan?.[2] === "crater"
      ? action.moves.find(move => move.kind === "area") || first : first;
    context.intro = startBurstIntro(run, "player", {color: context.color, look: context.look, shape,
      windup: windup + (cueMove?.at || 0), variant});
    context.intro.cueMove = cueMove;
  }
  if (action.motion) playAvatarMotion(p, action.motion, p.angle);
  // Weapon motion takes the same base windup as the pending gameplay moves.
  // Cast pose impact already includes a move's offset, so adding it again
  // used to delay some visible weapon strikes relative to their damage.
  startRosterWeaponMotion(run, action, kind, gesture, windup, terms);
  if (kind === "burst") syncCastAvatarMotion(p, action, p.weaponMotion.impact);
  if (kind === "skill" && windup > 0) {
    const first = action.moves.find(move => CAST_RELEASE_KINDS.has(move.kind));
    syncCastAvatarMotion(p, action, windup + (first?.at || 0));
  }
  if (form?.sprite && (basic || kind === "plunge" || form.sprite === "flyingGun" && kind === "burst"
    || STANCE_SPRITES[form.sprite] && kind === "skill" && terms.follow)) {
    startFormSpriteAttack(run, action, context, terms.beat);
  }
  if (!basic) {
    state.charge = null;
    state.busy = run.time + windup + (action.recovery ?? 0.08);
    state.castName = action.name;
    triggerWeaponEvent(run, kind, {action: context.action});
    if (!context.look && windup >= 0.12) {
      effect(run, "roster-gather", p.x, p.y, context.color,
        {follow: p, angle: p.angle, life: windup, radius: kind === "burst" ? 34 : 24});
    }
  }
  context.audioReleased=false;
  if (kind==="skill") sound(run,"cast-ready",{point:p,element:kit.element,weapon:weapon.kind,source:"player",skillMark:context.skillStyle?.mark});
  queueFormEntry(run, action, context, windup);
  for (const move of action.moves) {
    const time = run.time + windup + (move.at || 0);
    if (time > run.time) state.pending.push({time, move, context});
    else executeRosterMove(run, move, context);
  }
  if (run.role?.name === "那维莱特" && (kind === "skill" || kind === "burst")) {
    const dropOrigin = kind === "skill" ? rosterPoint(run, aim, 260) : rosterPoint(run, aim, 175);
    spawnSourceDroplets(run, dropOrigin, kind === "burst" ? 6 : 3, kind === "burst" ? 96 : 62);
  }
}

function useRosterSkill(run, aim) {
  const p = run.player, kit = run.role.galleryKit, state = p.gallery;
  if (state.busy > run.time || state.travel) return;
  const alternate = rosterFollowReady(run);
  if (!alternate && p.skillWait > 0) return;
  const act = alternate ? kit.follow : kit.ability;
  if (!alternate) p.skillWait = kit.cooldown * (rosterForm(run)?.cooldown || 1);
  else state.rank++;
  castRoster(run, act, "skill", aim, 1 + (act.rankBonus || 0) * Math.max(0, state.rank - 1), {follow: alternate});
}

function rosterFollowReady(run) {
  const {follow} = run.role.galleryKit || {};
  const state = run.player.gallery;
  return Boolean(follow && (follow.anchor ? state.anchor?.until > run.time : rosterForm(run))
    && state.stock >= (follow.minStock ?? follow.cost ?? 0) && (follow.limit == null || state.rank < follow.limit));
}

function useRosterBurst(run, aim) {
  const state = run.player.gallery;
  const action = rosterBurst(run);
  const threshold = action.threshold || ULTIMATE_MAX;
  if (state.power < threshold || state.busy > run.time || state.travel) return;
  const charge = state.power;
  state.power = 0;
  state.primedUntil = 0;
  castRoster(run, action, "burst", aim, 1, {charge});
}

function rosterBurst(run) {
  const kit = run.role.galleryKit;
  return (run.player.gallery.primedUntil > run.time && kit.primedBurst)
    || (rosterForm(run) && kit.formBurst) || kit.burst;
}

function rosterCharged(run, act, aim, scale, charge = null) {
  const p = run.player, weapon = WEAPONS[p.weapon];
  const cost = 0;
  const energy = p.energy;
  const lifeCost = act.lifeCost && p.hp / p.maxHp > 0.60 ? act.lifeCost * p.maxHp : 0;
  const terms = characterCast(run, "charged", {cost, delay: act.delay || 0.58, mult: 1, crit: 0, parts: {},
    usedFocus: charge?.usedFocus, lifeCost, drawLevel: charge ? Math.min(1, charge.elapsed / charge.need) : 0});
  if (lifeCost) {
    const before = p.hp;
    p.hp = Math.max(1, p.hp - lifeCost);
    characterEvent(run, "life", {before, amount: p.hp - before, source: "charged"});
  }
  p.attack = terms.delay;
  withWeaponAction(run, "charged", () => castRoster(run, act, "charged", aim, scale, terms), energy);
  return true;
}

function defaultRosterCharge(run) {
  const weapon = WEAPONS[run.player.weapon];
  if (weapon.kind === "bow") {
    return {hold: 0.46, windup: 0.03, delay: weapon.delay * 1.65, motion: "shot", arsenalHeavy: true,
      moves: [{kind: "bolt", speed: weapon.speed, power: 1.52, radius: weapon.radius + 2,
        spread: weapon.spread, pierce: weapon.pierce, visual: "bow", life: 1.25}]};
  }
  if (weapon.range) {
    return {windup: weapon.kind === "greatsword" ? 0.16 : 0.12, delay: weapon.delay * 1.65,
      motion: weapon.kind === "polearm" ? "rosterThrust" : "rosterHeavy",
      moves: [{kind: "cut", range: weapon.range + 14, sweep: Math.acos(weapon.reach), power: 1.52,
        visual: weapon.kind === "polearm" ? "roster-jab" : "roster-cut", physical: true}]};
  }
  return {windup: 0.14, delay: weapon.delay * 1.65, motion: "rosterThrow", arsenalHeavy: true,
    moves: [{kind: "bolt", speed: weapon.speed, power: 1.52, radius: weapon.radius + 2,
      spread: weapon.spread, pierce: weapon.pierce, blast: weapon.splash}]};
}

function stepRosterAttack(run, input, dt) {
  const p = run.player, kit = run.role.galleryKit, state = p.gallery;
  const form = rosterForm(run), held = Boolean(input.heavy);
  if (form?.allowAttacks === false) return true;
  if (state.charge) {
    const charge = state.charge;
    if (charge.form !== form || charge.weapon !== p.weapon) {
      state.charge = null;
      return true;
    }
    charge.elapsed += dt;
    if (charge.elapsed >= charge.need || (!held && !charge.auto)) {
      state.charge = null;
      const ratio = Math.min(1, charge.elapsed / charge.need);
      if (ratio >= 0.2) {
        const fired = rosterCharged(run, charge.act, rosterAim(p, input.aim), 0.52 + 0.48 * ratio, charge);
        if (fired && charge.quick) rosterStock(run, -1);
      }
    }
    return true;
  }
  if ((held || input.heavyTap) && p.attack === 0) {
    const charged = form?.charged || kit.charged || defaultRosterCharge(run);
    if (!charged.hold) rosterCharged(run, charged, rosterAim(p, input.aim), 1);
    else {
      let quick = Boolean(state.stock && charged.quick);
      let need = charged.hold * (form?.chargeRate || 1) * (quick ? 0.5 : 1);
      let absorbed = 0;
      if (run.role?.name === "那维莱特" && run.sourceDroplets?.length) {
        syncSourceDroplets(run);
        const nearby = run.sourceDroplets
          .map((d, idx) => ({d, idx, dist: distance(p, d)}))
          .filter(item => item.dist <= 360)
          .sort((a, b) => a.dist - b.dist)
          .slice(0, 3);
        if (nearby.length) {
          absorbed = nearby.length;
          const dropSet = new Set(nearby.map(item => item.d));
          run.sourceDroplets = run.sourceDroplets.filter(d => !dropSet.has(d));
          syncSourceDroplets(run);
          for (const item of nearby) {
            effect(run, "link", item.d.x, item.d.y, "#7ceeff", {toX: p.x, toY: p.y - 16, life: 0.34});
            effect(run, "roster-ring", item.d.x, item.d.y, "#a4f4ff", {radius: 26, life: 0.28});
          }
          healCharacter(run, Math.round(p.maxHp * 0.10 * absorbed), "charged");
          effect(run, "roster-ring", p.x, p.y, "#7ceeff", {radius: 38, life: 0.32});
          need = absorbed >= 3 ? 0.10 : charged.hold * Math.max(0.28, 1 - absorbed * 0.28);
          quick = false;
        } else {
          quick = false;
          need = charged.hold * (form?.chargeRate || 1);
        }
      }
      state.charge = {elapsed: 0, need, quick, absorbed, act: charged, auto: !held, form, weapon: p.weapon,
        gesture: weaponMotionName(p, WEAPONS[p.weapon], charged, "charged")};
      p.weaponMotion = null;
      characterCast(run, "chargeStart", state.charge);
      playAvatarMotion(p, "rosterRaise");
    }
    return true;
  }
  return held || input.heavyTap;
}

function attackRoster(run, aim) {
  const p = run.player, state = p.gallery, kit = run.role.galleryKit;
  const form = rosterForm(run), weapon = WEAPONS[p.weapon];
  if (form?.plunge) {
    if (state.airUntil > run.time) {
      state.airUntil = 0;
      const plunge = {motion: "rosterDrop", windup: 0.10, moves: [{kind: "area", radius: 111, power: 1.37,
        visual: "roster-impact"}]};
      withWeaponAction(run, "plunge", () => castRoster(run, plunge, "plunge", aim, weapon.shot));
      p.attack = 0.53;
    } else {
      state.airUntil = run.time + 1.85;
      p.attack = 0.24;
      playAvatarMotion(p, "rosterLeap");
    }
    return;
  }
  const chain = form?.normals || kit.normals;
  if (run.time > state.comboUntil) state.combo = 0;
  const beat = state.combo % chain.length;
  const normal = chain[beat];
  state.combo = (state.combo + 1) % chain.length;
  state.comboUntil = run.time + 1.12;
  const before = p.energy;
  const baseDelay={sword:.31,greatsword:.60,polearm:.42,bow:.37,catalyst:.30}[weapon.kind]||weapon.delay;
  p.attack = normal.delay * (form?.speed || 1)*(form?1:clamp(weapon.delay/baseDelay,.86,1.17));
  withWeaponAction(run, "normal", () => castRoster(run, normal, "normal", aim, form?.boost || 1, {beat}), before);
}

function rosterHit(run, enemy, value, source, move, context) {
  const p = run.player;
  const state = p.gallery;
  const elemental = move.physical !== true && (context.kind !== "normal" || context.form || run.weaponKind === "catalyst" || move.element);
  const action = context.action && {...context.action, part: move.kind,
    coreAngle:move.kind==="bolt" && Number.isFinite(source.angle) ? source.angle : context.angle,
    element: elemental ? (move.element || run.role.galleryKit.element) : null};
  const first = !context.hit.has(enemy.id);
  const consume = move.consumeMark && enemy.rosterMark > run.time;
  if (move.mark) {
    const mark = characterEvent(run, "mark", {duration: 5, enemy});
    enemy.rosterMark = run.time + mark.duration;
  }
  const hp = enemy.hp;
  damageEnemy(run, enemy, value * (consume ? 1.28 : 1), move.pierce || move.kind !== "bolt",
    source, context.kind !== "burst", action);
  if (enemy.hp < hp) {
    castImpact(run, context, enemy, move, source);
    if (context.formAttack && STANCE_SPRITES[context.form?.sprite]) {
      stanceSpriteHit(run, context, enemy, move);
    }
  }
  if (move.chill) enemy.slow = Math.max(enemy.slow || 0, move.chill);
  if (move.burn) igniteGalleryEnemy(enemy, move.burn, 3);
  if (consume) {
    enemy.rosterMark = 0;
    effect(run, "roster-ring", enemy.x, enemy.y, context.color, {radius: 29, life: 0.28});
  }
  if (first && move.gain) rosterStock(run, move.gain);
  if (first && move.heal) healCharacter(run, p.maxHp * move.heal, context.kind);
  if (first && context.kind === "normal" && context.form?.hitGain) rosterStock(run, context.form.hitGain);
  if (first && context.form?.guardHeal && state.fields.some(field => field.move.healAura)) {
    healCharacter(run, 3, context.kind);
  }
  if (move.pull && enemy.hp > 0 && !ENEMIES[enemy.kind].boss) {
    const angle = directionTo(enemy, source);
    slide(run, enemy, Math.cos(angle) * move.pull, Math.sin(angle) * move.pull);
  }
  context.hit.add(enemy.id);
  if (first && context.kind !== "burst" && !context.coordinated) {
    const helper = state.fields.find(field => field.move.coordinated && field.next <= run.time && field.until > run.time);
    if (helper) {
      helper.next = run.time + helper.move.interval;
      rosterBlast(run, enemy, helper.move, {...helper.context, coordinated: true}, helper.power);
    }
  }
}

function rosterBlast(run, source, move, context, power) {
  if (power>0&&!move.physical&&(context.kind!=="normal"||context.form||run.weaponKind==="catalyst"||move.element))
    terrainAreaStrike(run,source,move.radius,move.element||run.role.galleryKit.element,"player");
  effect(run, move.visual || "roster-ring", source.x, source.y, context.color,
    {radius: move.radius, life: move.fxTime || 0.32, angle: context.angle, castUnderlay: !!context.look});
  castVisual(run, context, "release", source, {radius: move.radius, operation: "area", life: move.fxTime || 0.35});
  for (const enemy of run.enemies) {
    if (enemy.hp > 0 && distance(source, enemy) <= move.radius + enemy.radius && crewClearPath(run, source, enemy)) {
      rosterHit(run, enemy, power, source, move, context);
    }
  }
}

function rosterLine(run, source, move, context, power) {
  const end = rosterPoint(run, {x: source.x + Math.cos(context.angle) * move.range,
    y: source.y + Math.sin(context.angle) * move.range}, move.range, source);
  const range = distance(source, end);
  if (power>0&&!move.physical&&(context.kind!=="normal"||context.form||run.weaponKind==="catalyst"||move.element))
    terrainLineStrike(run,source,end,move.element||run.role.galleryKit.element,"player");
  effect(run, "scan-beam", source.x, source.y, context.color, {toX: end.x, toY: end.y, life: 0.19, castUnderlay: !!context.look});
  if (context.kind === "charged" && run.role?.name === "那维莱特") {
    effect(run, "scan-beam", source.x, source.y, "#e8fbff", {toX: end.x, toY: end.y, life: 0.15});
    effect(run, "roster-ring", end.x, end.y, "#7ceeff", {radius: 26, life: 0.18});
  }
  castVisual(run, context, "release", source, {operation: "beam", width: move.width, toX: end.x, toY: end.y, life: 0.26});
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || !crewClearPath(run, source, enemy)) continue;
    const offset = directionTo(source, enemy) - context.angle, reach = distance(source, enemy);
    const forward = reach * Math.cos(offset);
    if (forward >= -enemy.radius && forward <= range + enemy.radius
      && Math.abs(reach * Math.sin(offset)) <= move.width + enemy.radius) {
      rosterHit(run, enemy, power, source, move, context);
    }
  }
}

function executeRosterMove(run, move, context) {
  const p = run.player, state = p.gallery;
  const placed = move.fromField && state.fields.find(field => field.move.unique === move.fromField);
  if ((move.fromField && !placed) || (move.needsStock && !state.stock)) return;
  const angle = (move.track ? p.angle : context.angle) + (move.angle || 0);
  const source = placed || (move.atAnchor && state.anchor) || (move.origin ? context.origin
    : move.target ? castTarget(run, move, context) || rosterPoint(run, context.aim, move.target) : p);
  if (context.formMotion && context.formMotion === state.formMotion && rosterForm(run) === context.form) {
    releaseFormSpriteAttack(run, move, context);
  }
  releaseCastPresentation(run, move, context, source, angle);
  if (CAST_RELEASE_KINDS.has(move.kind) && (!context.audioReleased ||
      context.kind!=="normal" && move.power>0 && run.time-(context.audioAt??-10)>.14)) {
    const first=!context.audioReleased;
    const basic=["normal","charged"].includes(context.kind);
    const element=move.physical?"physical":move.element||run.role.galleryKit.element;
    const weapon=WEAPONS[p.weapon].kind;
    const name=basic?"attack":context.kind==="burst"&&first?"burst-release":"cast-release";
    sound(run,name,{point:source,source:"player",weapon,element,shape:move.kind,
      heavy:context.kind==="charged",big:context.kind==="burst",actor:"player",
      motif:context.intro?.plan?.[2],skillMark:context.skillStyle?.mark});
    context.audioReleased=true;context.audioAt=run.time;
  }
  const power = (move.power || 0) * context.power * (context.parts?.[move.kind] || 1)
    * (1 + (move.stockScale || 0) * state.stock);
  if (move.spend) rosterStock(run, -state.stock);
  switch (move.kind) {
    case "cut": {
      const color = move.physical ? ROSTER_COLORS.physical : context.color;
      effect(run, move.visual || "roster-cut", source.x, source.y, color, {radius: move.range,
        angle, sweep: move.sweep, turn: move.turn || 1, life: move.fxTime || 0.23, castUnderlay: !!context.look});
      castVisual(run, context, "release", source, {radius: move.range, angle, sweep: move.sweep,
        turn: move.turn || 1, operation: "cut", life: 0.28});
      if (source === p && ["sword", "greatsword", "polearm"].includes(run.weaponKind) && typeof cleaveEnemyBullets === "function") {
        cleaveEnemyBullets(run, source, angle, move.range, Math.cos(move.sweep), context.kind === "charged");
      }
      for (const enemy of run.enemies) {
        if (enemy.hp <= 0 || distance(source, enemy) > move.range + enemy.radius
          || (distance(source, enemy) > enemy.radius && Math.cos(directionTo(source, enemy) - angle) < Math.cos(move.sweep))
          || !crewClearPath(run, source, enemy)) continue;
        rosterHit(run, enemy, power, source, move, context);
      }
      break;
    }
    case "bolt":
      fireRosterBolts(run, source, angle, move, context, power);
      break;
    case "beam":
      rosterLine(run, source, move, {...context, angle}, power);
      break;
    case "hydroBeam": {
      const end = rosterPoint(run, {x: p.x + Math.cos(p.angle) * move.range,
        y: p.y + Math.sin(p.angle) * move.range}, move.range, p);
      sound(run, "cast-release", {point: p, source: "player", weapon: "catalyst", element: "water", shape: "beam", heavy: true, actor: "player"});
      const cExt = typeof constellationBonuses === "function" ? (constellationBonuses(run).beamExtend || 0) : 0;
      const beamDur = (move.duration || 2.65) + cExt;
      state.hydroBeam = {
        born: run.time,
        until: run.time + beamDur,
        duration: beamDur,
        range: move.range || 480,
        width: move.width || 32,
        interval: move.interval || 0.14,
        nextTick: run.time,
        power,
        move,
        context,
        end
      };
      break;
    }
    case "area":
      rosterBlast(run, source, move, context, power);
      break;
    case "field": {
      if (move.unique) state.fields = state.fields.filter(field => field.move.unique !== move.unique);
      const burst = move.power ? power : 0;
      state.fields.push({x: source.x, y: source.y, until: run.time + move.duration,
        next: run.time + (move.first ?? move.interval), move, context, power: burst});
      break;
    }
    case "dash":
      p.dashLeft = 0;
      p.vx = p.vy = 0;
      state.travel = {angle, left: move.duration, speed: move.distance / move.duration,
        power, move, context, hit: new Set(), trailAt: run.time};
      if (move.air) playAvatarMotion(p, "rosterLeap");
      break;
    case "stance":
      commitFormEntry(run, move, context);
      state.form = move;
      state.formCast = context.kind === "skill" ? context : null;
      state.formAt = run.time;
      state.formUntil = run.time + move.duration;
      state.formMotion = move.sprite ? {distance: 0, vx: 0, vy: 0,
        attack: context.kind === "normal" && context.formAttack?.part === "dash" ? context.formAttack : null} : null;
      state.formLanding = null;
      state.combo = state.rank = 0;
      state.contactHits.clear();
      if (move.stock != null) state.stock = move.stock;
      if (move.lifeCost) {
        const before = p.hp;
        p.hp = Math.max(1, p.hp - p.maxHp * move.lifeCost);
        characterEvent(run, "life", {before, amount: p.hp - before, source: context.kind});
      }
      if (move.refillSkill) p.skillWait = 0;
      const formLook = formPresentation(move);
      if (formLook) {
        castVisual(run, {...context, look: [formLook[0], context.look?.[1] || "rise", formLook[0], "lift"]}, "shape", p,
          {life: 0.40, radius: 48, physicalChange: showsPhysicalTransformation(state.formTransition)});
      }
      characterCast(run, "form", {form: move, kind: context.kind, action: context.action});
      break;
    case "extend":
      if (rosterForm(run)) state.formUntil += move.duration;
      break;
    case "primeBurst":
      state.primedUntil = run.time + move.duration;
      break;
    case "endForm":
      if (context.formAttack?.releasedAt != null && STANCE_SPRITES[context.form?.sprite]?.flight === "tuck") {
        state.formLanding = {form: context.form, until: run.time + 0.14};
      }
      state.formUntil = 0;
      state.airUntil = 0;
      break;
    case "guard":
      p.weaponShield = Math.max(p.weaponShield, move.amount*(1+relicStat(run,"shield")/100));
      relicEvent(run,"shield","team",{kind:context.kind});
      p.weaponShieldUntil = Math.max(p.weaponShieldUntil, run.time + move.duration);
      break;
    case "stock":
      rosterStock(run, move.amount);
      break;
    case "anchor":
      state.anchor = {x: source.x, y: source.y, until: run.time + move.duration, look: context.look};
      break;
    case "clearAnchor":
      state.anchor = null;
      break;
    case "blink":
      if (state.anchor?.until > run.time) {
        const destination = rosterPoint(run, state.anchor, 320);
        const reach = distance(p, destination);
        state.travel = {angle: directionTo(p, destination), left: 0.12, speed: reach / 0.12,
          power: 0, move, context, hit: new Set(), trailAt: run.time};
        state.anchor = null;
      }
      break;
  }
}

function fireRosterBolts(run, source, angle, move, context, damage) {
  const weapon=WEAPONS[context.action?.id||run.player.weapon];
  const customize=source===run.player&&!context.form&&["normal","charged"].includes(context.kind)&&["bow","catalyst"].includes(weapon.kind);
  if(customize) {
    const addedSpread=!move.spread&&weapon.spread;
    if(addedSpread)damage/=Math.pow(addedSpread.length,.7);
    move={...move,speed:move.speed*clamp(weapon.speed/(weapon.kind==="bow"?795:455),.85,1.15),
      spread:move.spread||weapon.spread,pierce:move.pierce||weapon.pierce,blast:move.blast||weapon.splash};
  }
  const offsets = move.spread || [0];
  const gesture = source === run.player ? context.gesture : null;
  const bomb = gesture === "bombToss" || gesture === "bombLob";
  const launch = gesture === "bow" ? {x: source.x, y: source.y, offset: 22} : null;
  const spriteLaunch = source === run.player && context.form?.sprite === "flyingGun"
    && context.formMotion === run.player.gallery.formMotion && rosterForm(run) === context.form
    ? flashFlyingGun(run, angle, move.radius)
    : source === run.player ? stanceBoltLaunch(run, move, context, angle) : null;
  for (const offset of offsets) {
    const core = context.kind === "normal" || context.kind === "charged";
    bullet(run, source, angle + offset, move.speed, damage, {offset: 0, color: context.color,
      radius: move.radius || 6, life: move.life || 0.95, pierce: Boolean(move.pierce),
      projectile: launch ? "bow" : bomb ? "roster-bomb" : gesture === "spearThrow" ? "roster-spear" : move.visual || "roster-orb",
      launch, spriteLaunch, castLook: context.look, skillStyle: context.skillStyle, core: core && run.player.armed,
      roster: {move, context}, ultimateFree: context.kind === "burst"});
  }
}

function steerRosterShot(run, shot, dt) {
  const move = shot.roster.move;
  if (!move.home) return;
  const target = rosterNearest(run, shot, move.home, shot.hit);
  if (!target) return;
  const delta = directionTo(shot, target) - shot.angle;
  shot.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 9, dt * 9);
  shot.vx = Math.cos(shot.angle) * move.speed;
  shot.vy = Math.sin(shot.angle) * move.speed;
}

function endRosterShot(run, shot) {
  const {move, context} = shot.roster;
  if (move.blast) rosterBlast(run, shot, {...move, radius: move.blast, visual: "roster-ring"},
    context, shot.damage * (move.blastScale ?? 0.7));
  if (move.split) for (const turn of [-0.56, 0, 0.56]) fireRosterBolts(run, shot, shot.angle + turn,
    {kind: "bolt", speed: 535, home: 225, life: 0.52, radius: 4, visual: move.split},
    context, shot.damage * 0.27);
}

function strikeRosterShot(run, shot, enemy) {
  const {move, context} = shot.roster;
  rosterHit(run, enemy, shot.damage, shot, move, context);
  if (!shot.pierce) endRosterShot(run, shot);
}

function stepRosterMovement(run, dt, fighting) {
  const p = run.player, state = p.gallery;
  if (!fighting) {
    if (state.pending.length || state.fields.length || state.travel || state.charge || state.form || state.anchor
      || state.formLanding || state.formTransition) {
      clearRosterRoom(p);
    }
    if (run.sourceDroplets?.length) {
      run.sourceDroplets.length = 0;
      if (run.role?.name === "那维莱特") state.stock = 0;
    }
    p.weaponMotion = null;
    p.castPose = null;
    return false;
  }
  if (run.sourceDroplets?.length) syncSourceDroplets(run);
  if (state.hydroBeam) {
    const hb = state.hydroBeam;
    if (run.time >= hb.until || p.hp <= 0) {
      state.hydroBeam = null;
    } else {
      const angle = p.angle;
      const origin = {x: p.x + Math.cos(angle) * 16, y: p.y + Math.sin(angle) * 16};
      const end = rosterPoint(run, {x: p.x + Math.cos(angle) * hb.range,
        y: p.y + Math.sin(angle) * hb.range}, hb.range, p);
      hb.origin = origin;
      hb.end = end;
      hb.angle = angle;
      if (run.time >= hb.nextTick) {
        hb.nextTick = run.time + hb.interval;
        const range = distance(p, end);
        terrainLineStrike(run, p, end, "water", "player");
        for (const enemy of run.enemies) {
          if (enemy.hp <= 0 || !crewClearPath(run, p, enemy)) continue;
          const offset = directionTo(p, enemy) - angle, reach = distance(p, enemy);
          const forward = reach * Math.cos(offset);
          if (forward >= -enemy.radius && forward <= range + enemy.radius
            && Math.abs(reach * Math.sin(offset)) <= hb.width + enemy.radius) {
            rosterHit(run, enemy, hb.power, p, {...hb.move, kind: "beam"}, {...hb.context, angle, hit: new Set()});
          }
        }
      }
    }
  }
  if (state.formLanding?.until <= run.time) state.formLanding = null;
  const due = state.pending.filter(event => event.time <= run.time + 0.00001);
  if (due.length) {
    state.pending = state.pending.filter(event => event.time > run.time + 0.00001);
    for (const event of due) {
      if (event.tell) buildCastTell(run, event.context, event.move, event.wait || 0.16, false);
      else executeRosterMove(run, event.move, event.context);
    }
  }
  for (const field of state.fields) {
    if (field.move.coordinated || field.next > run.time || field.until <= run.time) continue;
    const {move, context, power} = field;
    field.next += move.interval;
    const center = move.follow ? p : field;
    const target = move.seek ? rosterNearest(run, center, move.seek) : null;
    if (move.seek && !target) continue;
    if (move.fire) {
      fireRosterBolts(run, center, target ? directionTo(center, target) : context.angle, move.fire, context, power);
    } else if (power) {
      rosterBlast(run, target || center, move, context, power * (1 + (move.stockScale || 0) * state.stock));
    }
    if (move.gain) rosterStock(run, move.gain);
  }
  state.fields = state.fields.filter(field => field.until > run.time);
  const form = rosterForm(run);
  if (!form && state.form) {
    state.form = null;
    state.formCast = null;
  }
  state.lift = (form?.lift || 0) + (state.airUntil > run.time ? 23 : 0);
  if (form?.contact !== undefined) {
    for (const enemy of run.enemies) {
      if (enemy.hp <= 0 || distance(p, enemy) > p.radius + enemy.radius + 13 || !crewClearPath(run, p, enemy)
        || (state.contactHits.get(enemy.id) ?? -Infinity) > run.time) continue;
      state.contactHits.set(enemy.id, run.time + (form.contact ? 4 : 1.35));
      if (form.contactStock) rosterStock(run, form.contactStock);
      const hp = enemy.hp;
      if (form.contact) damageEnemy(run, enemy, form.contact, true, p, false, null);
      if (form.sprite === "幻帽巡场" && enemy.hp < hp) state.formMotion.contactAt = run.time;
      const color = ROSTER_COLORS[run.role.galleryKit.element];
      effect(run, "roster-ring", enemy.x, enemy.y, color, {radius: 35, life: 0.26});
      if (enemy.hp < hp) {
        if (state.formCast) castImpact(run, state.formCast, enemy, {kind: "stance"}, p);
        else castVisual(run, {look: castLook(p, "burst"), color, angle: p.angle, kind: "burst"},
          "hit", enemy, {radius: 26, life: 0.29, targetId: enemy.id});
      }
    }
  }
  const travel = state.travel;
  if (!travel) return state.busy > run.time;
  const {angle, speed, move, context, power} = travel;
  const elapsed = Math.min(dt, travel.left);
  slide(run, p, Math.cos(angle) * speed * elapsed, Math.sin(angle) * speed * elapsed);
  if (travel.trailAt <= run.time) {
    effect(run, "afterimage", p.x, p.y, context.color, {radius: move.air ? 20 : 13, life: 0.24});
    castVisual(run, context, "trail", p, {radius: move.air ? 20 : 11, angle, life: 0.15});
    travel.trailAt = run.time + 0.035;
  }
  if (power > 0) for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || travel.hit.has(enemy.id) || distance(p, enemy) > move.radius + enemy.radius
      || !crewClearPath(run, p, enemy)) continue;
    travel.hit.add(enemy.id);
    rosterHit(run, enemy, power, p, move, context);
  }
  travel.left -= dt;
  if (travel.left <= 0.0001) state.travel = null;
  return true;
}

function rosterLure(run, enemy) {
  if (ENEMIES[enemy.kind].boss) return null;
  return run.player.gallery?.fields?.find(field => field.move.lure
    && distance(field, enemy) < field.move.radius + 85 && crewClearPath(run, enemy, field));
}

function rosterShieldShot(run, shot) {
  if (!run.role.galleryKit?.normals) return false;
  for (const field of run.player.gallery.fields) {
    if (!field.move.wall) continue;
    const angle = directionTo(field, shot) - field.context.angle;
    const radius = distance(field, shot);
    if (Math.abs(Math.cos(angle) * radius) > 8 + shot.radius
      || Math.abs(Math.sin(angle) * radius) > 45 + shot.radius) continue;
    effect(run, "roster-ring", shot.x, shot.y, field.context.color, {radius: 13, life: 0.19});
    castVisual(run, field.context, "hit", shot, {radius: 15, life: 0.22, operation: "guard", angle: shot.angle});
    return true;
  }
  return false;
}
