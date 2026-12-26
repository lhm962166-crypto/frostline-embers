"use strict";

const FORM_SPRITES = {motorcycle: 0, flyingGun: 1, wolf: 2};
const FORM_CELL = {width: 56, height: 47, anchorX: 26, anchorY: 39, scale: 2};

function startFormSpriteAttack(run, action, context, beat = 0) {
  const motion = run.player.gallery.formMotion;
  if (!motion) return;
  const weaponMotion = run.player.weaponMotion;
  const claw = action.moves.find(move => move.visual === "form-wolf-claw");
  const attack = {
    aim: context.angle, beat, heavy: context.kind !== "normal", plunge: context.kind === "plunge", startedAt: run.time,
    until: run.time + weaponMotion.duration + 0.07, clawAt: claw ? run.time + weaponMotion.impact + claw.at : null,
    releasedAt: null, clawReleasedAt: null
  };
  motion.attack = attack;
  context.formMotion = motion;
  context.formAttack = attack;
}

function releaseFormSpriteAttack(run, move, context) {
  const attack = context.formAttack;
  if (move.visual === "form-wolf-claw") attack.clawReleasedAt = run.time;
  else if (["cut", "area", "bolt", "beam", "dash"].includes(move.kind)) {
    attack.releasedAt = run.time;
    attack.part = move.kind;
  }
  else return;
  attack.until = Math.max(attack.until, run.time + 0.17);
}

function currentFormSpriteAttack(motion, time) {
  return motion.attack?.until > time ? motion.attack : null;
}

function formSpriteFrame(ctx, name, frame, x, y, side, bank, sheet = FORM_SPRITE_SHEET) {
  if (!sheet.naturalWidth) return false;
  const {width, height, anchorX, anchorY, scale} = FORM_CELL;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(side, 1);
  if (bank) ctx.rotate(bank);
  ctx.drawImage(sheet, frame * width, FORM_SPRITES[name] * height, width, height,
    -anchorX * scale, -anchorY * scale, width * scale, height * scale);
  ctx.restore();
  return true;
}

function mountedFormPose(player, time, reducedMotion) {
  const state = player.gallery, motion = state.formMotion;
  const motorcycle = state.form.sprite === "motorcycle";
  const attack = currentFormSpriteAttack(motion, time);
  const flying = !motorcycle;
  const speed = Math.hypot(motion.vx, motion.vy);
  const moving = speed > 18;
  const gear = moving && !reducedMotion ? Math.floor(motion.distance / 6) % 3 + 1 : 0;
  const aim = attack?.aim ?? player.angle;
  const side = motorcycle && !attack && moving && Math.abs(motion.vx) > 22
    ? Math.sign(motion.vx) : Math.cos(aim) < -0.06 ? -1 : 1;
  let frame = gear;
  let lift = flying ? state.form.lift : 0;
  let recoil = 0;
  let bank = 0;
  if (attack) {
    const release = attack.releasedAt;
    const load = release == null;
    const heavy = Boolean(attack.beat || attack.heavy);
    frame = load ? (heavy ? 6 : 4) : (heavy ? 7 : 5);
    if (motorcycle && heavy && load) lift += 3;
    if (flying && !load && !reducedMotion) recoil = Math.round(5 * (1 - clamp((time - release) / 0.15, 0, 1)));
    if (release != null && time - release > 0.115) frame = gear;
  } else if (flying && state.charge) frame = 6;
  if (!reducedMotion) {
    if (flying) {
      lift += Math.round(Math.sin(time * 8) * 2);
      bank = clamp(Math.sin(aim) * 0.31 + motion.vy * 0.00032 * side, -0.39, 0.39);
    } else if (state.travel?.move.air) {
      frame = 6;
      lift += 8;
      bank = -0.11;
    } else if (moving) bank = clamp(motion.vy * 0.00033, -0.12, 0.12);
  }
  return {x: player.x - side * recoil, y: player.y + 12 - lift, side, bank, frame, aim};
}

function mountedSpritePoint(pose, x, y) {
  const localX = (x - FORM_CELL.anchorX) * FORM_CELL.scale;
  const localY = (y - FORM_CELL.anchorY) * FORM_CELL.scale;
  const c = Math.cos(pose.bank), s = Math.sin(pose.bank);
  return {x: pose.x + (localX * c - localY * s) * pose.side, y: pose.y + localX * s + localY * c};
}

function flashFlyingGun(run, angle, radius, offset = 0) {
  const p = run.player;
  const pose = mountedFormPose(p, run.time, false);
  const point = mountedSpritePoint(pose, pose.frame === 5 || pose.frame === 7 ? 51 : 54, 23);
  effect(run, "form-muzzle", point.x, point.y, "#f7d484", {radius: radius || 7, angle, life: 0.105});
  const x = p.x + Math.cos(angle) * offset;
  const y = p.y + Math.sin(angle) * offset;
  return {x, y, dx: point.x - x, dy: point.y - y};
}

function drawFormVehicle(ctx, player, time, reducedMotion) {
  const state = player.gallery;
  const name = state?.form?.sprite;
  if (!state?.formMotion || !["motorcycle", "flyingGun"].includes(name) || state.formUntil <= time) return false;
  const pose = mountedFormPose(player, time, reducedMotion);
  const {x, y, side, bank, frame} = pose;
  if (!FORM_SPRITE_SHEET.naturalWidth) return false;
  if (frame && !reducedMotion) {
    const exhaust = mountedSpritePoint(pose, name === "motorcycle" ? 8 : 5, name === "motorcycle" ? 27 : 24);
    const fast = Math.abs(state.formMotion.vx) + Math.abs(state.formMotion.vy) > 100;
    if (fast || name === "flyingGun") {
      const tone = name === "motorcycle" ? "#ff9350" : "#98e9d5";
      const size = 8 + frame % 3 * 3 + (fast ? 5 : 0);
      fill(ctx, tone + "b8", Math.round(exhaust.x - (side > 0 ? size : 0)), Math.round(exhaust.y), size, 3);
      fill(ctx, tone + "65", Math.round(exhaust.x - side * (size + 4)), Math.round(exhaust.y + 4), 4, 2);
    }
  }
  const realSprite = avatarCache.get(player.appearance)?.sprite;
  const hasEmptyVehicle = typeof FORM_VEHICLE_SHEET !== "undefined" && FORM_VEHICLE_SHEET.naturalWidth;
  if (hasEmptyVehicle && (typeof hasHeroSpriteSheet === "function" && hasHeroSpriteSheet(player))) {
    // Render empty vehicle + transparent 4x3 animated hero seated cleanly in the saddle (no opaque portrait box!)
    formSpriteFrame(ctx, name, frame, x, y, side, bank, FORM_VEHICLE_SHEET);
    const seatOffsetY = name === "motorcycle" ? -12 : -15;
    const seatOffsetX = name === "motorcycle" ? -side * 4 : -side * 2;
    ctx.save();
    ctx.shadowColor = name === "motorcycle" ? "#ff9350" : "#98e9d5";
    ctx.shadowBlur = reducedMotion ? 0 : 7;
    drawHeroVehicleSheetRider(ctx, player, x + seatOffsetX, y + seatOffsetY, side, bank, 50, time, reducedMotion);
    ctx.restore();
  } else if (hasEmptyVehicle && realSprite) {
    // Render the empty vehicle and seat the character's REAL faithful portrait on top instead of the low-res baked rider.
    formSpriteFrame(ctx, name, frame, x, y, side, bank, FORM_VEHICLE_SHEET);
    const scale = Math.min(48 / realSprite.height, 56 / realSprite.width);
    const rw = Math.round(realSprite.width * scale);
    const rh = Math.round(realSprite.height * scale);
    const seatOffsetY = name === "motorcycle" ? -24 : -26;
    const seatOffsetX = name === "motorcycle" ? -side * 4 : -side * 2;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
    ctx.translate(Math.round(x + seatOffsetX), Math.round(y + seatOffsetY));
    ctx.scale(side, 1);
    if (bank) ctx.rotate(bank * 0.55);
    ctx.shadowColor = name === "motorcycle" ? "#ff9350" : "#98e9d5";
    ctx.shadowBlur = reducedMotion ? 0 : 7;
    drawAvatarStride(ctx, realSprite, rw, rh, 0);
    ctx.restore();
  } else {
    formSpriteFrame(ctx, name, frame, x, y, side, bank);
  }
  if (name === "flyingGun" && state.charge) {
    const ratio = Math.min(1, state.charge.elapsed / state.charge.need);
    for (let i = 0; i < 3; i++) {
      const slot = mountedSpritePoint(pose, 33 + i * 5, 17);
      fill(ctx, ratio >= (i + 1) / 3 ? "#ddfff1" : "#458d88", Math.round(slot.x - 1), Math.round(slot.y), 3, 3);
    }
  }
  return true;
}

function drawFormWolf(ctx, player, pose, time, reducedMotion) {
  const state = player.gallery, motion = state?.formMotion;
  if (state?.form?.sprite !== "wolf" || !motion || state.formUntil <= time) return;
  const attack = currentFormSpriteAttack(motion, time);
  const aim = attack?.aim ?? pose.aim;
  const side = Math.cos(aim) < -0.06 ? -1 : 1;
  const moving = Math.hypot(motion.vx, motion.vy) > 18;
  let frame = moving && !reducedMotion ? Math.floor(motion.distance / 6) % 3 + 1 : 0;
  let lunge = 0;
  if (attack?.clawReleasedAt != null) {
    const age = time - attack.clawReleasedAt;
    frame = age < 0.13 ? (attack.beat ? 6 : 5) : 7;
    lunge = (reducedMotion ? 0 : 34) * (1 - motionPhase(age / 0.18));
  } else if (attack?.clawAt != null && time >= attack.clawAt - 0.14) {
    frame = 4;
    lunge = -4;
  }
  const bob = reducedMotion ? 0 : Math.round(Math.sin(time * (moving ? 12 : 5)) * 2);
  const x = player.x - 31 * side + Math.cos(aim) * lunge;
  const y = player.y - 9 + Math.sin(aim) * lunge + bob - pose.lift * 0.25;
  ctx.save();
  ctx.globalAlpha *= 0.86;
  formSpriteFrame(ctx, "wolf", frame, x, y, side, 0);
  ctx.restore();
}

function drawFormSpriteEffect(ctx, item, ratio) {
  const {name, x, y, angle, radius} = item;
  if (name === "form-muzzle") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const length = Math.min(29, 10 + radius) * (1 - ratio * 0.6);
    poly(ctx, "#ffe09b", [[-5,-2], [0,-7], [4,-3], [length,0], [4,3], [1,6], [-5,2]]);
    fill(ctx, "#fff9d4", -3, -1, length * 0.76, 3);
    ctx.restore();
    return true;
  }
  if (name === "form-fire-arc") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const spread = item.sweep * (0.3 + ratio * 0.7);
    for (const [width, inset, color] of [[12, 4, "#a23236"], [7, 7, "#ff7136"], [2.5, 7, "#ffe397"]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius - inset, (radius - inset) * 0.75, 0, -spread, spread);
      ctx.stroke();
    }
    for (const a of [-0.71, -0.32, 0.43]) {
      const p = weaponPoint({x: 0, y: 0}, a + ratio * 0.21, radius - 7);
      fill(ctx, "#ffd284", Math.round(p.x), Math.round(p.y * 0.75), 5, 4);
    }
    ctx.restore();
    return true;
  }
  if (name === "form-wheel-landing") {
    const spread = radius * (0.35 + ratio * 0.65);
    for (let i = 0; i < 11; i++) {
      const a = (i + 0.25) * TAU / 11;
      const p = weaponPoint(item, a, spread);
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.rotate(a);
      poly(ctx, "#df4c33", [[-10,-4], [5,-5], [12,-7], [7,0], [13,4], [-4,5]]);
      poly(ctx, "#ffac51", [[-4,-2], [8,-3], [5,0], [10,2], [-2,3]]);
      fill(ctx, "#ffe1a0", 1, -1, 5, 2);
      ctx.restore();
    }
    return true;
  }
  if (name === "form-wolf-claw") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + (ratio - 0.25) * 0.32 * item.turn);
    ctx.scale(1, item.turn);
    for (let i = -1; i <= 1; i++) {
      const y = i * 21;
      const reach = radius - Math.abs(i) * 12;
      poly(ctx, "#8151bf", [[17,y+11], [47,y+2], [reach-22,y-19], [reach,y-23], [reach-21,y-8], [54,y+9]]);
      poly(ctx, "#efdbff", [[23,y+9], [51,y+3], [reach-19,y-16], [reach-3,y-21], [reach-22,y-11], [54,y+6]]);
    }
    ctx.restore();
    return true;
  }
  return false;
}
