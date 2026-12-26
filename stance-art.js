"use strict";

const STANCE_PIXELS = new WeakMap();
const STANCE_INK = "#241d33";
const STANCE_ATLAS = {w: 62, h: 49, x: 30, y: 39, scale: 2};

function stanceFrameNumber(player, profile, time, reducedMotion) {
  const state = player.gallery;
  if (!state.form && state.formLanding) return 9;
  const motion = state.formMotion;
  if (!motion) return 0;
  if (profile.attack === "contact" && time - motion.contactAt < 0.15) return 5;
  const attack = currentFormSpriteAttack(motion, time);
  if (attack) {
    if (attack.releasedAt == null) return 4;
    const age = time - attack.releasedAt;
    if (age < 0.105) return attack.beat % 2 ? 7 : 5;
    if (age < 0.17) return 6;
  }
  if (state.charge) return 4;
  if (profile.flight === "tuck" || state.airUntil > time) return 8;
  if (reducedMotion || Math.hypot(motion.vx, motion.vy) < 17) return 0;
  return 1 + Math.floor(motion.distance / 6) % 3;
}

const STANCE_ATTACK_SHIFT = {
  thrust: [-3, 6, 0.19], archer: [-2, -1, -0.04], drop: [-2, 4, 0.15], reap: [-4, 5, 0.19],
  dual: [-4, 4, 0.19], quick: [-2, 4, 0.09], bite: [-4, 6, 0.13], heavy: [-4, 5, 0.16],
  fire: [0, -4, -0.14], kick: [-4, 6, -0.13], claw: [-3, 6, 0.15], rush: [-3, 8, 0.25],
  cast: [-3, 1, -0.06], command: [-2, 2, -0.06], contact: [0, 5, 0.12]
};

function stancePose(player, time, reducedMotion) {
  const profile = stanceSpriteForPlayer(player);
  if (!profile) return null;
  const frame = stanceFrameNumber(player, profile, time, reducedMotion);
  const phase = player.weaponMotion ? weaponMotionFrame(player.weaponMotion) : null;
  const load = frame === 4 ? (phase?.prep ?? 0.7) : 0;
  const strike = (frame === 5 || frame === 7 || frame === 9) ? 1 : frame === 6 ? 0.36 : 0;
  const moving = frame >= 1 && frame <= 3;
  const [wind, drive, tilt] = STANCE_ATTACK_SHIFT[profile.attack];
  const float = profile.flight && profile.flight !== "plunge" && profile.flight !== "tuck";
  let lift = float ? (frame === 2 ? -2 : frame === 3 ? 1 : 0) : moving ? frame % 2 : 0;
  const state = player.gallery;
  if (frame === 4 && player.weaponMotion && (profile.flight === "tuck" || state.formMotion?.attack?.plunge)) {
    const motion = player.weaponMotion;
    const drop = motionPhase(motion.elapsed / Math.max(0.016, motion.impact));
    lift += profile.flight === "tuck" ? -drop * (state.form?.lift || 0) : (1 - drop) * 23;
  }
  return {
    forward: reducedMotion ? 0 : load * wind + strike * drive,
    lean: reducedMotion ? 0 : strike * tilt - load * 0.08 + (moving ? (float ? 0.11 : 0.06) : 0),
    lift: reducedMotion ? 0 : lift
  };
}

function paintStanceCape(ctx, look, frame, y) {
  const trailing = [0, -3, -4, -2, 1, -4, -2, -5, -2, 1][frame];
  const tip = -14 + trailing;
  const {shadow, fabric, trim, light, detail, outfit} = look;
  if (detail === "wing" || detail === "feathers" || detail === "swordFins") {
    const reach = frame === 5 || frame === 7 ? -24 : tip - 3;
    const tipY = frame === 4 ? -34 : frame === 5 ? -22 : -29;
    poly(ctx, STANCE_INK, [[-3,y-15],[-11,tipY+5],[reach,tipY],[reach+3,-18],
      [reach-2,-11],[-16,-13],[-21,-4],[-10,-8],[-5,-3],[0,-12]]);
    poly(ctx, fabric, [[-4,y-14],[-10,tipY+7],[reach+2,tipY+2],[reach+5,-17],
      [reach+1,-12],[-15,-14],[-17,-7],[-9,-10]]);
    poly(ctx, trim, [[-8,y-12],[-11,tipY+8],[reach+3,tipY+4],[reach+7,-18],
      [-13,-19],[-8,-13],[-17,-12],[-10,-9]]);
    if (detail !== "wing") fill(ctx, light, reach + 7, tipY + 8, 6, 2);
    return;
  }
  if (["coat", "robe", "dress", "plate"].includes(outfit) || ["rainScarf", "veil", "grapple"].includes(detail)) {
    poly(ctx, STANCE_INK, [[3,y-15],[-6,y-17],[-11,y-13],[tip,y-7],[tip-3,y-2],
      [tip+1,y+1],[-7,y-1],[-1,y-6],[4,y-9]]);
    poly(ctx, shadow, [[1,y-14],[-7,y-15],[-10,y-11],[tip-1,y-2],[-8,y-2],[-2,y-6]]);
    line(ctx, trim, 1.5, -8, y-12, tip+1, y-4);
    fill(ctx, fabric, tip + 1, y - 6, 5, 2);
  }
}

const STANCE_FEET = [
  [[-5,0], [5,0]], [[-8,-1], [8,-2]], [[-3,-4], [5,0]], [[0,-3], [8,0]],
  [[-7,0], [2,-2]], [[-6,-1], [10,0]], [[-8,0], [6,-1]], [[-3,-1], [12,0]],
  [[-6,-6], [7,-7]], [[-8,0], [10,0]]
];

function paintStanceBoots(ctx, look, frame, seat) {
  const {shadow, fabric, trim, light, detail} = look;
  const feet = STANCE_FEET[frame];
  for (let i = 0; i < 2; i++) {
    let [x, y] = feet[i];
    y += seat;
    if (look.flight === "float" || look.flight === "sling") {
      x -= i * 3 + frame % 2;
      y -= 2 + i;
    }
    if (look.flight === "board" || look.flight === "deck") x += i ? 2 : -3;
    if ((look.attack === "kick" || look.attack === "drop") && (frame === 5 || frame === 7 || frame === 9) && i) {
      x += frame === 7 ? 6 : 3;
      y -= frame === 9 ? 1 : 5;
    }
    const hip = i ? 4 : -4;
    const tint = i ? fabric : shadow;
    poly(ctx, STANCE_INK, [[hip-3,seat-10],[hip+3,seat-10],[x+2,y-5],[x+5,y-3],[x+5,y+1],[x-4,y+1],[x-4,y-4]]);
    poly(ctx, tint, [[hip-2,seat-9],[hip+2,seat-9],[x+1,y-4],[x+4,y-2],[x+4,y],[x-3,y],[x-2,y-5]]);
    fill(ctx, trim, x - 2, y - 3, 4, 1);
    if (["kiteBoots", "boxer", "lanceVest", "lion", "guard"].includes(detail)) {
      fill(ctx, light, x - 2, y - 5, 4, 2);
      fill(ctx, trim, x + 1, y - 2, 3, 2);
    }
  }
}

function paintStanceJacket(ctx, look, frame, seat) {
  const {shadow, fabric, trim, light, outfit, attack} = look;
  const reach = frame === 5 || frame === 7 ? 3 : frame === 4 ? -1 : 0;
  const waist = seat - 9;
  const hem = outfit === "robe" || outfit === "dress" ? seat - 3 : waist + 2;
  const bulk = outfit === "plate" ? 3 : outfit === "robe" ? 2 : 0;
  poly(ctx, STANCE_INK, [[-4,seat-19],[-8-bulk,seat-16],[-10-bulk,seat-11],[-7,waist],
    [-8-bulk,hem],[8,hem],[9,waist],[12+reach,seat-12],[9,seat-16],[4,seat-19]]);
  poly(ctx, fabric, [[-4,seat-18],[-8-bulk,seat-15],[-9-bulk,seat-12],[-5,waist-1],
    [-6-bulk,hem-1],[7,hem-1],[7,waist-1],[11+reach,seat-12],[8,seat-15],[4,seat-18]]);
  poly(ctx, shadow, [[-6,seat-16],[-7-bulk,seat-11],[-5,waist-1],[-5,hem-1],[0,hem-1],[0,seat-12]]);
  fill(ctx, trim, -6, waist, 12, 2);
  fill(ctx, light, 1, waist, 3, 2);
  poly(ctx, light, [[-4,seat-17],[2,seat-15],[5,seat-17],[4,seat-14],[2,seat-12],[-2,seat-14]]);
  const elbowX = (attack === "fire" || attack === "thrust" || attack === "command" ? 10 : 8) + reach;
  const elbowY = seat - (frame === 4 && attack === "archer" ? 15 : 12);
  line(ctx, STANCE_INK, 5, 5, seat-15, elbowX, elbowY);
  line(ctx, trim, 2, 5, seat-15, elbowX, elbowY);
  fill(ctx, light, elbowX, elbowY - 1, 3, 2);
  if (outfit === "plate") {
    poly(ctx, trim, [[-11,seat-15],[-7,seat-18],[-4,seat-16],[-5,seat-12],[-10,seat-12]]);
    fill(ctx, light, -9, seat-15, 4, 1);
  }
}

function paintStanceHead(ctx, look, sprite, seat) {
  const {buffer, left, top, width, height} = sprite;
  const crop = Math.ceil(height * look.head);
  const drawW = clamp(Math.round(width * 29 / height), 16, 31);
  const drawH = Math.round(crop * drawW / width);
  ctx.drawImage(buffer, left, top, width, crop, -Math.round(drawW / 2), seat - 16 - drawH, drawW, drawH);
}

function paintStanceMask(ctx, look, seat) {
  const {detail, shadow, fabric, trim, light} = look;
  const y = seat - 21;
  if (detail === "jackal") {
    poly(ctx, STANCE_INK, [[-8,y+5],[-10,y-1],[-10,y-12],[-5,y-8],[-3,y-4],[2,y-4],
      [5,y-12],[9,y-10],[9,y-2],[12,y+3],[8,y+5],[6,y+8],[0,y+9],[-3,y+6]]);
    poly(ctx, fabric, [[-8,y-2],[-8,y-9],[-4,y-5],[-1,y-2],[4,y-3],[6,y-10],[7,y-4],
      [7,y],[10,y+2],[7,y+4],[5,y+6],[1,y+8],[-2,y+5],[-7,y+4]]);
    fill(ctx, trim, -3, y + 1, 5, 2);
    fill(ctx, light, 5, y + 1, 3, 2);
    fill(ctx, light, 4, y + 6, 2, 3);
  } else if (detail === "yaksha") {
    poly(ctx, STANCE_INK, [[-8,y+2],[-7,y-6],[-4,y-7],[-3,y-3],[3,y-4],
      [7,y-8],[9,y-5],[8,y-2],[10,y+3],[6,y+5],[5,y+8],[0,y+9],[-5,y+6]]);
    poly(ctx, shadow, [[-7,y+2],[-6,y-4],[-4,y-5],[-2,y-1],[4,y-2],[7,y-5],[7,y+2],[8,y+3],
      [4,y+5],[3,y+7],[-2,y+7],[-4,y+4]]);
    poly(ctx, trim, [[-5,y],[-1,y+2],[3,y+1],[7,y-1],[6,y+2],[3,y+4],[0,y+3],[-3,y+4]]);
    fill(ctx, light, -4, y + 2, 2, 1);
    fill(ctx, light, 4, y + 1, 2, 1);
    fill(ctx, light, 3, y + 5, 1, 3);
  } else if (detail === "diver") {
    poly(ctx, STANCE_INK, [[-10,y-5],[-6,y-10],[3,y-11],[9,y-7],[11,y+2],
      [7,y+7],[-5,y+7],[-10,y+3]]);
    poly(ctx, fabric, [[-8,y-5],[-5,y-8],[3,y-9],[7,y-6],[9,y+2],[6,y+5],[-5,y+5],[-8,y+2]]);
    fill(ctx, light, -6, y - 5, 12, 8);
    fill(ctx, shadow, -4, y - 4, 9, 6);
    fill(ctx, trim, -3, y - 3, 7, 2);
    fill(ctx, light, -10, y, 3, 4);
    fill(ctx, light, 8, y, 3, 4);
  }
}

const STANCE_TRIM = {
  butterfly: [[-7,-17,3,2],[-10,-19,3,3],[-12,-17,4,2],[-9,-14,3,2]],
  fuse: [[-11,-15,4,2],[-12,-13,7,2],[-11,-10,5,3],[8,-17,3,2]],
  lion: [[-10,-23,3,3],[8,-23,3,3],[-8,-19,16,2],[8,-12,4,3]],
  rainScarf: [[-9,-16,17,2],[-13,-15,6,3],[-16,-13,7,2]],
  waveSleeves: [[-11,-15,5,2],[-13,-13,5,3],[7,-15,7,2],[9,-13,6,3]],
  quiver: [[-13,-18,3,13],[-14,-20,2,4],[-11,-22,2,6],[8,-14,5,3]],
  mirrors: [[-11,-16,4,7],[-9,-18,4,4],[7,-15,6,3]],
  case: [[-13,-14,7,10],[-11,-17,4,3],[-12,-8,5,1],[5,-14,3,4]],
  veil: [[-8,-18,14,2],[-11,-16,6,2],[-15,-13,6,2],[7,-17,4,2]],
  backplate: [[-13,-24,3,11],[-12,-27,7,3],[-13,-13,6,2],[7,-17,4,3]],
  holster: [[-11,-10,4,7],[-10,-12,4,3],[0,-16,7,2],[3,-14,5,2]],
  armwrap: [[7,-16,5,2],[9,-13,5,2],[-10,-16,5,2],[3,-12,3,2]],
  hornPads: [[-12,-15,5,4],[8,-15,6,4],[-8,-18,4,2],[4,-18,4,2]],
  kiteBoots: [[-11,-14,6,2],[7,-14,6,3],[8,-9,4,2],[-11,-9,5,2]],
  guard: [[-13,-16,5,5],[-11,-20,4,3],[5,-16,7,4],[-2,-13,5,3]],
  roseSteel: [[-13,-16,6,3],[8,-16,5,3],[-11,-13,4,4],[3,-14,4,3]],
  rope: [[-11,-14,23,2],[-10,-11,20,2],[-9,-16,4,7],[6,-16,4,7]],
  crystal: [[-10,-17,4,5],[-11,-14,7,2],[7,-12,5,3],[8,-13,3,5]],
  moon: [[-10,-18,3,6],[-8,-19,5,2],[-9,-11,6,2],[5,-16,5,2]],
  boxer: [[-13,-15,5,7],[9,-15,7,6],[10,-12,5,2],[-11,-13,4,2]],
  iceTail: [[-12,-11,3,9],[-14,-9,2,5],[7,-16,5,3],[8,-13,5,2]],
  lanceVest: [[-13,-16,7,4],[-10,-12,4,3],[6,-17,5,5],[-3,-15,5,2]],
  mantle: [[-13,-17,8,4],[-15,-14,8,4],[6,-17,7,4],[7,-12,4,2]],
  jetCoat: [[-12,-19,6,5],[-12,-14,4,5],[7,-18,4,5],[8,-13,3,3]]
};

function paintStanceInsignia(ctx, look, frame, seat) {
  const {detail, trim, light, fabric, shadow} = look;
  for (const [x,y,w,h] of STANCE_TRIM[detail] || []) {
    fill(ctx, STANCE_INK, x-1, y+seat-1, w+2, h+2);
    fill(ctx, trim, x, y+seat, w, h);
    fill(ctx, light, x, y+seat, Math.max(1, Math.floor(w * 0.6)), 1);
  }
  if (["gauge", "diver", "lantern", "reactor"].includes(detail)) {
    const x = detail === "reactor" ? -13 : 8;
    const y = seat - (detail === "lantern" && (frame === 5 || frame === 7) ? 17 : 14);
    fill(ctx, STANCE_INK, x, y-3, 7, 10);
    fill(ctx, shadow, x + 1, y - 2, 5, 8);
    fill(ctx, trim, x + 1, y - 1, 5, 6);
    fill(ctx, light, x + 2, y, 3, 3);
    fill(ctx, fabric, x + 2, y + 4, 3, 1);
  }
  paintStanceMask(ctx, look, seat);
}

function paintStanceCat(ctx, look, frame) {
  const {shadow, fabric, trim, light} = look;
  const hop = frame === 2 ? -3 : frame === 3 ? -1 : 0;
  const stretch = frame === 5 ? 4 : 0;
  ctx.translate(stretch, hop);
  poly(ctx, STANCE_INK, [[-8,-7],[-14,-7],[-17,-10],[-16,-14],[-13,-14],
    [-12,-10],[-7,-10],[-4,-15],[8,-15],[12,-10],[12,-5],[8,-3],[3,-3],
    [4,-1],[0,0],[-3,-3],[-7,-3],[-8,0],[-12,0],[-12,-3],[-9,-5]]);
  poly(ctx, shadow, [[-8,-8],[-13,-8],[-16,-10],[-15,-13],[-14,-10],[-12,-9],
    [-6,-9],[-4,-13],[8,-13],[11,-9],[10,-5],[6,-4],[-6,-4],[-8,-2],[-10,-2]]);
  fill(ctx, trim, -4, -8, 10, 4);
  fill(ctx, fabric, -7, -13, 17, 7);
  poly(ctx, STANCE_INK, [[-9,-12],[-10,-16],[-12,-17],[-12,-19],[-8,-20],[-8,-27],
    [-3,-29],[7,-26],[7,-21],[11,-20],[13,-18],[11,-16],[9,-12]]);
  poly(ctx, shadow, [[-8,-17],[-10,-18],[-7,-19],[-7,-26],[-3,-27],[6,-24],[6,-21],
    [11,-19],[10,-18],[7,-16],[6,-13],[-7,-13]]);
  fill(ctx, fabric, -7, -20, 14, 3);
  fill(ctx, light, -4, -19, 4, 2);
  fill(ctx, light, 1, -14, 2, 2);
  fill(ctx, light, 6, -14, 2, 2);
  fill(ctx, trim, 4, -11, 2, 1);
  if (frame === 5) fill(ctx, light, 7, -9, 6, 2);
}

function paintSharkBoard(ctx, look, frame) {
  const bite = frame === 5 || frame === 7;
  const tail = [-3, -1, -5, -3][frame % 4];
  poly(ctx, STANCE_INK, [[-19,-3],[-25,tail-5],[-23,tail+3],[-19,tail+7],[-16,2],[-8,5],
    [7,7],[20,6],[26,3],[28,-2],[24,-6],[15,-8],[3,-8],[-5,-15],[-9,-13],[-12,-7]]);
  poly(ctx, "#366bb2", [[-18,-2],[-23,tail-2],[-21,tail+4],[-18,tail+5],[-16,1],[-8,4],
    [6,6],[20,5],[25,3],[26,-2],[23,-5],[15,-7],[2,-7],[-6,-13],[-8,-12],[-10,-6]]);
  poly(ctx, look.trim, [[-18,0],[-12,-4],[-5,-5],[5,-4],[14,-5],[23,-3],[25,-1],[17,0],[8,4],[-5,3]]);
  poly(ctx, "#e1fcfc", [[-9,1],[7,1],[14,0],[24,-1],[26,1],[23,4],[17,5],[6,5],[-5,3]]);
  fill(ctx, STANCE_INK, 18, -4, 3, 2);
  fill(ctx, look.light, 19, -4, 1, 1);
  if (bite) {
    poly(ctx, STANCE_INK, [[10,1],[23,-1],[28,-3],[28,4],[22,8],[12,6]]);
    poly(ctx, "#8a4e70", [[12,2],[24,-1],[27,-2],[26,4],[22,6],[13,5]]);
    for (const x of [17, 21, 25]) poly(ctx, "#feffe9", [[x-1,1],[x+1,0],[x,4]]);
  } else fill(ctx, STANCE_INK, 16, 1, 8, 1);
}

function paintCannonDeck(ctx, look, frame) {
  const push = frame === 5 || frame === 7 ? 4 : 0;
  const height = frame === 2 ? 2 : 0;
  poly(ctx, STANCE_INK, [[-27,-4],[-19,-10],[-9,-9],[10,-10],[25,-6],[29,3],
    [22,7],[13,7],[7,9],[-17,9],[-26,5]]);
  poly(ctx, look.shadow, [[-25,-4],[-18,-9],[-8,-8],[10,-9],[24,-5],[27,2],
    [21,5],[13,6],[6,8],[-16,8],[-24,4]]);
  poly(ctx, look.fabric, [[-22,-3],[-16,-7],[-5,-6],[10,-7],[23,-4],[25,0],[17,3],[-15,4]]);
  line(ctx, look.trim, 2, -21, 2, 19, 3);
  for (const x of [-20, 15]) {
    fill(ctx, STANCE_INK, x, 2, 8, 8 + height);
    fill(ctx, look.trim, x + 1, 4, 6, 4 + height);
    fill(ctx, "#c5f6ff", x + 2, 5, 4, 2 + height);
  }
  fill(ctx, STANCE_INK, 9, -12, 18 + push, 8);
  fill(ctx, look.trim, 11, -11, 16 + push, 3);
  fill(ctx, look.light, 25 + push, -10, 3, 3);
  fill(ctx, look.fabric, 7, -8, 21 + push, 3);
}

function paintRigDevice(ctx, look, frame, seat) {
  if (look.detail !== "grapple" && look.detail !== "jetCoat") return;
  const {shadow, trim, light, fabric} = look;
  if (look.detail === "jetCoat") {
    for (const x of [-13, 9]) {
      poly(ctx, STANCE_INK, [[x-2,seat-20],[x+4,seat-23],[x+6,seat-16],[x+2,seat-7],[x,seat-8]]);
      poly(ctx, trim, [[x,seat-19],[x+4,seat-21],[x+4,seat-16],[x+2,seat-10]]);
      fill(ctx, light, x + 1, seat - 17, 2, 4);
    }
    return;
  }
  const kick = frame === 5 || frame === 7 ? -2 : 0;
  line(ctx, light, 1, -6, seat - 11, -23, seat - 15 - frame % 3);
  fill(ctx, STANCE_INK, -25, seat - 18 - frame % 3, 5, 5);
  fill(ctx, trim, -24, seat - 17 - frame % 3, 3, 3);
  poly(ctx, STANCE_INK, [[5,seat-15],[13,seat-16],[23+kick,seat-13],
    [23+kick,seat-8],[12,seat-8],[10,seat-5],[6,seat-8]]);
  fill(ctx, fabric, 7, seat - 13, 13 + kick, 4);
  fill(ctx, shadow, 12, seat - 14, 9 + kick, 3);
  fill(ctx, trim, 14, seat - 13, 7 + kick, 2);
  fill(ctx, light, 21 + kick, seat - 12, 2, 3);
}

function stanceSpriteTexture(look, sprite, frame) {
  let frames = STANCE_PIXELS.get(look);
  if (!frames) {
    frames = [];
    STANCE_PIXELS.set(look, frames);
  }
  if (frames[frame]) return frames[frame];
  const canvas = document.createElement("canvas");
  canvas.width = STANCE_ATLAS.w;
  canvas.height = STANCE_ATLAS.h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.translate(STANCE_ATLAS.x, STANCE_ATLAS.y);
  const seat = look.flight === "deck" ? -7 : look.flight === "board" ? -6 : frame === 9 ? 3 : 0;
  if (look.detail === "cat") {
    paintStanceCat(ctx, look, frame);
  } else {
    if (look.flight === "board") paintSharkBoard(ctx, look, frame);
    if (look.flight === "deck") paintCannonDeck(ctx, look, frame);
    paintStanceCape(ctx, look, frame, seat);
    paintStanceBoots(ctx, look, frame, seat);
    paintStanceJacket(ctx, look, frame, seat);
    paintStanceHead(ctx, look, sprite, seat);
    paintStanceInsignia(ctx, look, frame, seat);
    paintRigDevice(ctx, look, frame, seat);
  }
  frames[frame] = canvas;
  return canvas;
}

function drawStanceAvatar(ctx, player, pose, look, time, reducedMotion) {
  const source = avatarFrame(player, pose);
  if (!source) return false;
  const frame = stanceFrameNumber(player, look, time, reducedMotion);
  const texture = stanceSpriteTexture(look, source.sprite, frame);
  const {w, h, x, y, scale} = STANCE_ATLAS;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const mount = look.flight === "board" || look.flight === "deck";
  const side = Math.cos(pose.aim) < -0.06 ? -1 : 1;
  const lean = mount ? clamp(pose.tilt, -0.14, 0.14) : pose.tilt;
  ctx.translate(source.x, source.y);
  ctx.scale(side, 1);
  if (lean) ctx.rotate(lean);
  ctx.drawImage(texture, -x * scale, -y * scale, w * scale, h * scale);
  paintStanceEquipment(ctx, player, look, frame);
  ctx.restore();
  return true;
}

function paintStanceEquipment(ctx, player, look, frame) {
  const stock = player.gallery.stock;
  if (["gauge", "diver", "grapple", "holster", "reactor"].includes(look.detail)) {
    const x = look.detail === "reactor" ? -25 : look.detail === "grapple" ? 25 : 18;
    const y = look.detail === "grapple" ? -21 : -23;
    const count = look.detail === "holster" ? 2 : 3;
    for (let i = 0; i < count; i++) {
      fill(ctx, i < stock ? look.light : look.shadow, x + i * 3, y, 2, 3);
    }
  }
  if (look.detail === "swordFins") {
    const length = 13 + Math.min(10, stock) * 2;
    const y = -21 + (frame >= 1 && frame <= 3 ? frame - 2 : 0);
    poly(ctx, STANCE_INK, [[-32,y-length],[-26,y-length+7],[-28,y+6],[-24,y+10],
      [-33,y+11],[-39,y+8],[-34,y+5],[-36,y-length+7]]);
    poly(ctx, look.trim, [[-32,y-length+2],[-28,y-length+7],[-30,y+7],[-34,y+7],[-34,y-length+7]]);
    line(ctx, look.light, 1.6, -32, y - length + 5, -32, y + 3);
    fill(ctx, look.light, -35, y + 7, 8, 2);
  }
  if (look.detail === "deck" && [4, 5, 6, 7].includes(frame)) {
    const reach = frame === 4 ? 1 : 15;
    const angle = frame === 7 ? 0.65 : frame === 4 ? -0.77 : -0.12;
    ctx.save();
    ctx.translate(30 + reach, -22);
    ctx.rotate(angle);
    poly(ctx, STANCE_INK, [[0,-3],[11,-5],[25,-5],[34,0],[25,5],[11,5],[0,3]]);
    poly(ctx, look.fabric, [[2,-2],[13,-3],[24,-3],[31,0],[24,3],[13,3],[2,2]]);
    line(ctx, look.light, 2, 12, -1, 27, -1);
    fill(ctx, look.trim, 7, -5, 4, 10);
    ctx.restore();
  }
}

function stanceBoltLaunch(run, move, context, angle) {
  const p = run.player;
  const form = rosterForm(run);
  const look = STANCE_SPRITES[form?.sprite];
  if (!look) return null;
  const pistol = form.weaponStyle === "pistol";
  if (!pistol && look.flight !== "sling" && look.flight !== "deck") return null;
  if (context.form !== form && (look.flight !== "deck" || context.kind !== "skill")) return null;
  const pose = avatarPose(p, false, run.time);
  if (pistol) {
    const arms = weaponArms(p, pose, Math.cos(pose.aim) < -0.06);
    const {barrel} = formPistolSocket(pose, arms, p.weaponMotion, {prep: 0, strike: 1, recoil: 0});
    effect(run, "form-muzzle", barrel.x, barrel.y, look.light, {angle, radius: move.radius || 6, life: 0.08});
    return {x: p.x, y: p.y, dx: barrel.x - p.x, dy: barrel.y - p.y};
  }
  const frame = stanceFrameNumber(p, look, run.time, false);
  const fired = frame === 5 || frame === 7;
  const sling = look.flight === "sling";
  const localX = sling ? (fired ? 40 : 44) : 54 + (fired ? 8 : 0);
  const localY = sling ? -22 : -19;
  const side = Math.cos(pose.aim) < -0.06 ? -1 : 1;
  const lean = sling ? pose.tilt : clamp(pose.tilt, -0.14, 0.14);
  const dx = pose.x + (localX * Math.cos(lean) - localY * Math.sin(lean)) * side;
  // A stance and its first bolt can execute before the movement step updates lift.
  const lift = pose.lift + Math.max(0, (form.lift || 0) - p.gallery.lift);
  const dy = pose.y + 13 - lift + localX * Math.sin(lean) + localY * Math.cos(lean);
  effect(run, "form-muzzle", p.x + dx, p.y + dy, look.light, {angle, radius: move.radius || 7, life: 0.10});
  return {x: p.x, y: p.y, dx, dy};
}

function stanceSpriteHit(run, context, enemy, move) {
  const look = STANCE_SPRITES[context.form.sprite];
  if (!look || (context.formAttack.flashes?.get(enemy.id) ?? -Infinity) > run.time) return;
  context.formAttack.flashes ||= new Map();
  context.formAttack.flashes.set(enemy.id, run.time + 0.10);
  effect(run, "stance-hit", enemy.x, enemy.y - 7, look.trim,
    {angle: context.angle, highlight: look.light, targetId: enemy.id,
      radius: move.kind === "area" ? 15 : 11, life: 0.19});
}

function drawStanceHit(ctx, item, ratio) {
  const {x, y, angle, color, highlight, radius} = item;
  for (const arm of [-1, 0.4, 1.5]) {
    const p = weaponPoint(item, angle + arm * 1.2, 3 + ratio * radius);
    const back = weaponPoint(p, angle + arm * 1.2, -3 - ratio * 4);
    line(ctx, color, 3, p.x, p.y, back.x, back.y);
  }
  fill(ctx, highlight, Math.round(x - 2), Math.round(y - 2), 4, 4);
}
