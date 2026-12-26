"use strict";

const FORM_TRANSITION_TIMES = {
  vehicle: [0.24, 0.40], mask: [0.16, 0.32], companion: [0.25, 0.35],
  cat: [0.21, 0.29], air: [0.21, 0.27], outfit: [0.17, 0.24]
};

function formTransitionStyle(form) {
  const sprite = form?.sprite;
  if (!sprite) return null;
  const look = STANCE_SPRITES[sprite];
  if (sprite === "motorcycle" || sprite === "flyingGun" || look?.flight === "board" || look?.flight === "deck") return "vehicle";
  if (sprite === "wolf") return "companion";
  if (look?.attack === "contact") return "cat";
  if (["yaksha", "jackal", "diver"].includes(look?.detail)) return "mask";
  if (look?.flight) return "air";
  return look ? "outfit" : null;
}

function showsPhysicalTransformation(transition) {
  return Boolean(transition?.to && ["vehicle", "mask", "companion", "cat"].includes(transition.style));
}

function formTransitionOrigin(player, form, lift = player.gallery.lift) {
  return {
    form, lift: lift || 0, airUntil: player.gallery.airUntil,
    motion: player.gallery.formMotion && {...player.gallery.formMotion, attack: null}
  };
}

function queueFormEntry(run, action, context, windup) {
  const p = run.player, state = p.gallery;
  const form = action.moves.find(move => move.kind === "stance");
  const style = formTransitionStyle(form);
  if (!style || state.form?.sprite === form.sprite) return;
  const changeAt = run.time + windup + (form.at || 0);
  const transition = {
    style, from: formTransitionOrigin(p, rosterForm(run)), to: form, aim: context.angle,
    start: run.time, plannedAt: changeAt, changedAt: null, duration: FORM_TRANSITION_TIMES[style][0],
    weaponMotion: p.weaponMotion
  };
  context.entryTransition = transition;
  state.formTransition = transition;
}

function commitFormEntry(run, form, context) {
  const p = run.player, state = p.gallery;
  const style = formTransitionStyle(form);
  if (!style || state.form?.sprite === form.sprite) return;
  let transition = context.entryTransition;
  if (!transition || transition.to !== form) {
    transition = {
      style, from: formTransitionOrigin(p, rosterForm(run)), to: form, aim: context.angle,
      start: run.time, plannedAt: run.time, duration: FORM_TRANSITION_TIMES[style][0],
      weaponMotion: p.weaponMotion
    };
  }
  transition.changedAt = run.time;
  state.formTransition = transition;
}

function stepFormTransition(run, previous, previousLift, fighting) {
  const p = run.player, state = p.gallery, current = rosterForm(run);
  const active = state.formTransition;
  if (!fighting) {
    state.formTransition = null;
    return;
  }
  if (active && (run.time >= (active.changedAt ?? active.plannedAt) + active.duration)) state.formTransition = null;
  const style = formTransitionStyle(previous);
  // Form-end passives can renew the same stance during this frame.
  if (!style || current || state.formTransition?.changedAt === null) return;
  const landed = Boolean(state.formLanding);
  state.formTransition = {
    style, from: formTransitionOrigin(p, previous, landed ? 0 : previousLift), to: null,
    start: run.time, changedAt: run.time, aim: p.angle, duration: FORM_TRANSITION_TIMES[style][1],
    weaponMotion: p.weaponMotion, landed
  };
}

function formTransitionPlayer(player, time, from, aim, weaponMotion = null) {
  return {...player, angle: aim, weaponMotion, avatarMotion: null, castPose: null,
    gallery: {...player.gallery, form: from?.form || null, formMotion: from?.motion || null,
      formUntil: from?.form ? time + 1 : 0, formLanding: null, formTransition: null,
      lift: from?.lift || 0, airUntil: from?.airUntil || 0, charge: null}};
}

function transitionHand(ctx, shoulder, hand, color, side) {
  drawWeaponArm(ctx, shoulder, hand, -side, color);
  drawArsenalGrip(ctx, hand);
}

function transitionPixels(ctx, x, y, ratio, color, up = false) {
  const reach = 8 + ratio * 24;
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? -1 : 1;
    const dx = side * (i * 4 + reach * 0.53);
    const dy = (i % 3 - 1) * 3 + (up ? -9 : 3) * ratio;
    fill(ctx, i % 3 ? color : "#fff0d4", Math.round(x + dx), Math.round(y + dy), i < 2 ? 4 : 3, 2);
  }
}

function drawEmptyFormVehicle(ctx, form, x, y, side, ratio, frame, bank) {
  if (ratio <= 0) return;
  const look = STANCE_SPRITES[form.sprite];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 65, y - 42 * ratio, 130, 46 + 42 * ratio);
  ctx.clip();
  ctx.globalAlpha *= Math.min(1, ratio * 1.7);
  if (form.sprite === "motorcycle" || form.sprite === "flyingGun") {
    formSpriteFrame(ctx, form.sprite, frame, x, y, side, bank, FORM_VEHICLE_SHEET);
  } else if (look) {
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(side * 2, 2);
    ctx.rotate(bank);
    if (look.flight === "board") paintSharkBoard(ctx, look, frame);
    else paintCannonDeck(ctx, look, frame);
  }
  ctx.restore();
}

function drawVehicleTransition(ctx, player, transition, time, prep, progress, free) {
  const entering = Boolean(transition.to), form = transition.to || transition.from.form;
  if (FORM_SPRITES[form.sprite] != null && !FORM_VEHICLE_SHEET.naturalWidth) return false;
  const side = Math.cos(transition.aim) < -0.06 ? -1 : 1;
  const lift = form.lift || 0;
  const seat = 20 + lift;
  const riderDetached = entering ? prep < 1 || progress < 0.52 : progress >= 0.22 || free;
  if (!riderDetached || entering && free) {
    const visibleMount = entering ? formTransitionOrigin(player, form) : transition.from;
    const mounted = entering && free ? player : formTransitionPlayer(player, time, {
      ...visibleMount, motion: {...visibleMount.motion, vx: 0, vy: 0}
    }, transition.aim);
    drawPlayerBody(ctx, mounted, time, false);
    return true;
  }
  const x = player.x, y = player.y;
  const color = ROSTER_COLORS[player.gallery.element];
  const rider = entering && transition.from.form
    ? formTransitionPlayer(player, time, transition.from, transition.aim)
    : formTransitionPlayer(player, time, null, free ? player.angle : transition.aim, free ? player.weaponMotion : null);
  const airborne = Math.max(0, (prep - 0.27) / 0.73);
  const jump = entering ? motionPhase(airborne) : motionPhase(clamp((progress - 0.22) / 0.69, 0, 1));
  const landing = entering ? motionPhase(progress / 0.52) : jump;
  const vehicleX = entering ? side * 25 * (1 - motionPhase(prep)) : side * 35 * jump;
  const vehicleY = y + 12 - lift + (entering ? (1 - prep) * Math.min(lift, 7) : jump * Math.min(lift, 18));
  const material = entering ? motionPhase(prep * 1.6) : 1 - motionPhase((progress - 0.45) / 0.55);
  drawEmptyFormVehicle(ctx, form, x + vehicleX, vehicleY, side, material, Math.floor(time * 15) % 4, side * 0.02);
  const footX = entering
    ? side * (-11 * Math.sin(jump * Math.PI / 2) * (1 - landing))
    : -side * 17 * jump * (1 - motionPhase((progress - 0.85) / 0.15));
  const rise = entering ? jump * (seat + 16 * (1 - landing)) : seat * (1 - landing) + 13 * Math.sin(jump * Math.PI);
  const crouch = entering ? Math.sin(Math.min(1, prep * 3.1) * Math.PI) : Math.sin(Math.max(0, progress - 0.74) * Math.PI / 0.26);
  drawPlayerBody(ctx, rider, time, false, {
    x: footX, lift: rise, tilt: entering ? 0.21 * jump - 0.13 * crouch : -0.22 * Math.sin(jump * Math.PI),
    height: 1 - 0.13 * crouch - (entering ? 0.19 * landing : 0), sheathe: !free, aim: free ? player.angle : transition.aim
  });
  if (!free && entering && airborne > 0.28) {
    const hand = {x: x + vehicleX + side * 24, y: vehicleY - 35};
    const shoulder = {x: x + footX + side * 7, y: y - 13 - rise};
    transitionHand(ctx, shoulder, hand, STANCE_SPRITES[form.sprite]?.fabric || "#8a4750", side);
  }
  ctx.save();
  ctx.globalAlpha *= 0.7 * (entering ? 1 - Math.abs(prep - 0.65) : Math.sin(progress * Math.PI));
  transitionPixels(ctx, x + vehicleX, vehicleY - 3, entering ? prep : progress, color);
  ctx.restore();
  return true;
}

function drawMaskTransition(ctx, player, transition, time, prep, progress, free) {
  const entering = Boolean(transition.to), look = STANCE_SPRITES[(transition.to || transition.from.form).sprite];
  const side = Math.cos(transition.aim) < -0.06 ? -1 : 1;
  const masked = entering ? prep >= 1 : progress < 0.24;
  const reach = entering ? motionPhase(prep) : Math.pow(clamp((progress - 0.24) / 0.66, 0, 1), 0.68);
  const oldLift = entering ? 0 : transition.from.lift * (1 - progress);
  const body = masked ? entering ? player : formTransitionPlayer(player, time, {...transition.from, lift: oldLift}, transition.aim)
    : formTransitionPlayer(player, time, null, free ? player.angle : transition.aim, free ? player.weaponMotion : null);
  const extraLift = entering ? 0 : masked ? 0 : oldLift;
  drawPlayerBody(ctx, body, time, false, {lift: extraLift, tilt: entering ? -0.07 * reach : 0.05 * reach,
    sheathe: !free && (!entering || prep < 1), aim: free ? player.angle : transition.aim});
  const lift = masked && entering ? player.gallery.lift : oldLift;
  const x = player.x, y = player.y - lift;
  const fromFace = entering ? 1 - reach : reach;
  const hand = {x: x + side * (3 + fromFace * (entering ? 16 : 23)), y: y - 25 + fromFace * 16};
  const shoulder = {x: x + side * 8, y: y - 12};
  const showArm = entering ? prep < 1 || progress < 0.42 : progress < 0.9;
  if (!free && showArm) transitionHand(ctx, shoulder, hand, look.fabric, side);
  if (!masked && (entering || progress < 0.93)) {
    ctx.save();
    ctx.globalAlpha *= entering ? Math.min(1, prep * 5) : 1 - motionPhase((progress - 0.65) / 0.28);
    const scale = 2 - fromFace * 0.65;
    ctx.translate(Math.round(hand.x - side * 3), Math.round(hand.y - 4 + 21 * scale));
    ctx.scale(side * scale, scale);
    paintStanceMask(ctx, look, 0);
    ctx.restore();
  }
  return true;
}

function drawCompanionTransition(ctx, player, transition, time, prep, progress) {
  const entering = Boolean(transition.to);
  const old = formTransitionPlayer(player, time, null, player.angle, player.weaponMotion);
  drawPlayerBody(ctx, old, time, false);
  const strength = entering ? motionPhase(prep * 0.48 + progress * 0.52) : 1 - motionPhase(progress);
  const side = Math.cos(transition.aim) < -0.06 ? -1 : 1;
  const phase = entering ? prep + progress : progress * 2;
  ctx.save();
  ctx.globalAlpha *= strength * 0.86;
  const frame = Math.floor(phase * 5) % 3 + 1;
  formSpriteFrame(ctx, "wolf", frame, player.x - side * (31 + (1 - strength) * 42),
    player.y - 9 - (1 - strength) * 11, side, 0);
  ctx.restore();
  return true;
}

function transitionBodyClip(ctx, x, y, fraction, upper) {
  ctx.beginPath();
  const edge = Math.round(y + 25 - 110 * fraction);
  for (let i = 0; i < 12; i++) {
    const threshold = edge + (i % 4 - 1) * 3;
    ctx.rect(x - 144 + i * 24, upper ? y - 150 : threshold, 24, upper ? threshold - (y - 150) : y + 70 - threshold);
  }
  ctx.clip();
}

function drawOutfitTransition(ctx, player, transition, time, prep, progress, free) {
  const entering = Boolean(transition.to), kind = transition.style;
  const older = formTransitionPlayer(player, time, transition.from, transition.aim);
  const lift = (transition.to?.lift || transition.from.lift || 0);
  const blended = motionPhase(progress);
  const torso = free ? 0 : Math.sin((entering && prep < 1 ? prep * 0.5 : 0.5 + progress * 0.5) * Math.PI);
  const nudged = {tilt: torso * -0.09, height: 1 - torso * 0.08, aim: free ? player.angle : transition.aim};
  if (transition.landed && progress < 0.34) {
    drawPlayerBody(ctx, player, time, false);
    return true;
  }
  if (entering && prep < 1) {
    drawPlayerBody(ctx, older, time, false, {...nudged, lift: kind === "air" ? prep * lift * 0.42 : 0});
  } else {
    const split = free ? Math.max(progress, 0.57) : progress;
    for (const [skin, upper] of [[older, true], [player, false]]) {
      const offset = kind !== "air" ? 0 : entering ? lift * (upper ? blended : blended - 1) : lift * (upper ? -blended : 1 - blended);
      ctx.save();
      transitionBodyClip(ctx, player.x, player.y, split, upper);
      drawPlayerBody(ctx, skin, time, false, {...nudged, lift: offset});
      ctx.restore();
    }
  }
  const cue = entering && prep < 1 ? prep : progress;
  const color = ROSTER_COLORS[player.gallery.element];
  if (kind === "cat") {
    const f = entering && prep < 1 ? prep * 0.5 : 0.5 + progress * 0.5;
    const height = 7 + 18 * Math.sin(f * Math.PI);
    ctx.save();
    ctx.globalAlpha *= Math.sin(f * Math.PI);
    const x = Math.round(player.x), y = Math.round(player.y - height);
    fill(ctx, "#24192a", x - 13, y - 13, 26, 16);
    fill(ctx, "#702744", x - 13, y - 3, 26, 4);
    fill(ctx, "#201829", x - 21, y + 2, 42, 4);
    fill(ctx, "#ffe6a3", x - 3, y - 3, 5, 4);
    ctx.restore();
  } else if (kind !== "air" || !entering) {
    ctx.save();
    ctx.globalAlpha *= (1 - cue) * 0.55;
    transitionPixels(ctx, player.x, player.y + 8 - (entering ? progress * 45 : 0), cue, color, entering);
    ctx.restore();
  }
  return true;
}

function drawFormTransition(ctx, player, time, reducedMotion) {
  const transition = player.gallery?.formTransition;
  if (reducedMotion || !transition) return false;
  const {start, changedAt, plannedAt, duration} = transition;
  const prep = changedAt != null ? 1 : clamp((time - start) / Math.max(0.016, plannedAt - start), 0, 0.995);
  const progress = changedAt == null ? 0 : clamp((time - changedAt) / duration, 0, 1);
  if (progress >= 1) return false;
  const free = Boolean(player.weaponMotion && player.weaponMotion !== transition.weaponMotion);
  if (transition.style === "vehicle" && (transition.to?.sprite === "motorcycle" || transition.to?.sprite === "flyingGun")) {
    return drawVehicleTransition(ctx, player, transition, time, prep, progress, free);
  }
  // Keep the crisp HD character sprite + rebuilt Pulonia/SharkBoard mount visible during transitions.
  return false;
}
