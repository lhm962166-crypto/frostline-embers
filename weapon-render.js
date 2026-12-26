"use strict";

const COMBAT_BOW_SHEET = "原神武器像素图鉴/spritesheets/combat-bows.png?v=hd46";

function weaponPoint(point, angle, along, across = 0) {
  const x = Math.cos(angle), y = Math.sin(angle);
  return {x: point.x + along * x - across * y, y: point.y + along * y + across * x};
}

function weaponArms(player, pose, flipped) {
  const frame = avatarFrame(player, pose);
  const side = flipped ? -1 : 1;
  const x = frame?.x ?? player.x + pose.x, y = frame?.y ?? player.y + 13 - pose.lift + pose.y;
  const shoulderY = y - (frame?.height ?? 56) * 0.48;
  return {center: {x, y: shoulderY + 4}, near: {x: x + side * 8, y: shoulderY},
    far: {x: x - side * 8, y: shoulderY + 2}, hand: avatarHand(player, pose, flipped), side};
}

function drawWeaponArm(ctx, shoulder, hand, side, color = "#66516a") {
  // Keep chibi arm reach natural — never draw long rubber-hose tubes across the body.
  const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y;
  const dist = Math.hypot(dx, dy);
  const hx = Math.round(hand.x), hy = Math.round(hand.y);
  if (dist > 13) {
    // When a weapon grip extends beyond natural chibi arm length, render only a compact cuff/wrist near the grip.
    const ux = dx / dist, uy = dy / dist;
    const wx = Math.round(hx - ux * 5), wy = Math.round(hy - uy * 5);
    line(ctx, "#1b1626", 4.4, wx, wy, hx, hy);
    line(ctx, color, 2.4, wx, wy, hx, hy);
    circle(ctx, Math.round(hx - ux * 2.5), Math.round(hy - uy * 2.5), 1.8, "#c8a96e", "#1b1626", 0.9);
    return;
  }
  const elbow = {x: (shoulder.x + hand.x) * 0.5, y: (shoulder.y + hand.y) * 0.5 + side * 2};
  const sx = Math.round(shoulder.x), sy = Math.round(shoulder.y);
  const ex = Math.round(elbow.x), ey = Math.round(elbow.y);
  line(ctx, "#1b1626", 4.6, sx, sy, ex, ey);
  line(ctx, "#1b1626", 4.0, ex, ey, hx, hy);
  line(ctx, color, 2.6, sx, sy, ex, ey);
  line(ctx, color, 2.2, ex, ey, hx, hy);
  const cuffX = Math.round(ex * 0.3 + hx * 0.7);
  const cuffY = Math.round(ey * 0.3 + hy * 0.7);
  circle(ctx, cuffX, cuffY, 1.8, "#c8a96e", "#1b1626", 0.9);
}

function attachBow(ctx, weapon, hand, angle, frame) {
  const sheet = arsenalSheet({sheet: COMBAT_BOW_SHEET});
  if (!sheet.naturalWidth) return false;
  const mount = sheet.naturalWidth >= 1024 ? [22, 22, 53, 10, 10, 53] : COMBAT_BOW_MOUNTS[weapon.slot];
  if (!mount) return false;
  const [gx, gy, ax, ay, bx, by] = mount;
  const size = 43, scale = size / 64;
  const back = Math.atan2((ay + by) * 0.5 - gy, (ax + bx) * 0.5 - gx);
  const rotate = Math.PI - back;
  const limb = (x, y) => weaponPoint(hand, angle + rotate, (x - gx) * scale, (y - gy) * scale);
  const upper = limb(ax, ay), lower = limb(bx, by);
  const middle = {x: (upper.x + lower.x) * 0.5, y: (upper.y + lower.y) * 0.5};
  const nock = weaponPoint(middle, angle, -frame.draw * 13);
  const side = frame.arms.side;
  if (frame.nocked || frame.recoil > 0.08) {
    drawWeaponArm(ctx, frame.arms.far, nock, side, "#5a5068");
  }
  drawWeaponArm(ctx, frame.arms.near, hand, -side);
  line(ctx, "#252332", 3, upper.x, upper.y, nock.x, nock.y);
  line(ctx, "#eee1c9", 1.2, upper.x, upper.y, nock.x, nock.y);
  line(ctx, "#252332", 3, nock.x, nock.y, lower.x, lower.y);
  line(ctx, "#eee1c9", 1.2, nock.x, nock.y, lower.x, lower.y);
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(angle + rotate);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const cell = Math.round(sheet.naturalWidth / 8) || 64;
  ctx.drawImage(sheet, (weapon.slot % 8) * cell, Math.floor(weapon.slot / 8) * cell, cell, cell,
    -gx * scale, -gy * scale, size, size);
  ctx.restore();
  if (frame.nocked) {
    const arrows = Math.min(3, frame.arrows || 1);
    for (let i = 0; i < arrows; i++) {
      const offset = (i - (arrows - 1) * 0.5) * 3;
      const shaft = weaponPoint(nock, angle, 0, offset);
      const tip = weaponPoint(hand, angle, 9, offset * 1.25);
      line(ctx, "#262331", 3.2, shaft.x, shaft.y, tip.x, tip.y);
      line(ctx, "#f6e6b2", 1.6, shaft.x, shaft.y, tip.x, tip.y);
      ctx.save();
      if (frame.charged) {
        ctx.shadowColor = frame.color;
        ctx.shadowBlur = 8;
        circle(ctx, tip.x, tip.y, 3.6 + frame.draw * 1.8, frame.color + "bb", "#fffdf5", 1.2);
        // Subtle elemental fletching glint at full draw.
        if (frame.draw > 0.72) {
          line(ctx, frame.color, 2, tip.x - Math.cos(angle) * 6, tip.y - Math.sin(angle) * 6, tip.x + Math.cos(angle) * 5, tip.y + Math.sin(angle) * 5);
        }
      } else {
        circle(ctx, tip.x, tip.y, 2.3, "#fff5dd", frame.color, 0.8);
      }
      ctx.restore();
    }
  }
  drawArsenalGrip(ctx, hand);
  if (frame.nocked) drawArsenalGrip(ctx, nock);
  return true;
}

function drawCombatBow(ctx, player, weapon, pose, arms, motion, phase, reducedMotion) {
  const charge = player.gallery?.charge;
  const pulling = charge && charge.gesture === "bow";
  const shooting = motion?.gesture === "bow";
  const draw = pulling ? clamp(charge.elapsed / charge.need, 0, 1) : shooting ? phase.draw : 0;
  const angle = pose.aim + (shooting || pulling ? 0 : arms.side * 0.61);
  const hand = weaponPoint(arms.center, angle, 18 + draw * 4, -arms.side * 4);
  return attachBow(ctx, weapon, hand, angle, {arms, draw, nocked: pulling || shooting && phase.nocked,
    recoil: reducedMotion ? 0 : phase.recoil, arrows: pulling ? 1 : phase.arrows,
    charged: pulling || motion?.heavy, color: ROSTER_COLORS[player.gallery?.element] || weapon.color});
}

function twoHandedPose(weapon, pose, arms, motion, phase) {
  const spear = weapon.kind === "polearm";
  const thrust = motion?.gesture === "spearThrust";
  const drop = motion?.gesture === "greatswordDrop" || motion?.gesture === "spearDrop";
  const direction = (phase.reverse ?? motion?.reverse) ? -1 : 1;
  let angle = pose.aim + arms.side * (spear ? -0.79 : 0.65);
  if (motion && !thrust) {
    const arc = (phase.strike * 1.25 - phase.prep * (motion.heavy ? 1.74 : 1.46)) * direction;
    angle = pose.aim + arms.side * (arc + (drop ? -0.45 : 0.21));
  }
  if (thrust) angle = pose.aim + arms.side * phase.prep * 0.15;
  const raw = arms.hand || arms.near;
  const set = weaponPoint(arms.center, pose.aim, spear ? 7 : 7, arms.side * 4.5);
  const hand = {x: raw.x * 0.32 + set.x * 0.68, y: raw.y * 0.32 + set.y * 0.68};
  const slide = thrust ? phase.strike * 16 - phase.prep * 7 : phase.strike * 7 - phase.prep * 4;
  let grip = weaponPoint(hand, pose.aim, slide, arms.side * (phase.prep * 2.5 - phase.strike * 2.5));
  if (motion?.sequence === "emberBird") {
    const t = motion.elapsed / motion.impact;
    const raise = motionPhase(t / 0.48);
    const swing = motionPhase((t - 0.79) / 0.21);
    const recovery = motionPhase((motion.elapsed - motion.impact) / (motion.duration - motion.impact));
    const ready = pose.aim + arms.side * 0.64;
    const high = -Math.PI / 2 - arms.side * 0.22;
    const sweep = pose.aim + arms.side * 0.23;
    const blendAngle = (a, b, amount) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * amount;
    angle = blendAngle(blendAngle(blendAngle(ready, high, raise), sweep, swing), ready, recovery);
    grip = weaponPoint(hand, pose.aim, (2 + 16 * swing) * (1 - recovery));
    grip.y -= raise * (19 - 15 * swing) * (1 - recovery);
  }
  const lead = weaponPoint(grip, angle, spear ? 6 : 3.5);
  const rear = weaponPoint(grip, angle, spear ? -6 : -4.5);
  return {spear, angle, grip, lead, rear};
}

function drawTwoHandedWeapon(ctx, weapon, pose, arms, motion, phase, transformed, playerAppearanceId = "", hasActiveForm = false) {
  const {spear, angle, grip, lead, rear} = twoHandedPose(weapon, pose, arms, motion, phase);
  const throwing = motion?.gesture === "spearThrow";
  drawWeaponArm(ctx, arms.far, rear, arms.side, "#514660");
  drawWeaponArm(ctx, arms.near, lead, -arms.side, "#66566d");
  if (transformed === "club") {
    // 荒泷一斗：鬼王金碎棒（黑金重棒 + 岩金尖刺 + 炽橙鬼气辉光）
    ctx.save();
    ctx.translate(Math.round(grip.x), Math.round(grip.y));
    ctx.rotate(angle);
    ctx.shadowColor = "#ffaa44";
    ctx.shadowBlur = 9;
    poly(ctx, "#23141c", [[-10,-3],[6,-3.5],[12,-7],[38,-9],[43,0],[38,9],[12,7],[6,3.5],[-10,3]]);
    poly(ctx, "#7a3b2a", [[8,-5],[37,-7],[41,0],[37,7],[8,5]]);
    poly(ctx, "#ffd166", [[12,-6],[22,-10],[25,-6],[34,-8],[39,0],[34,8],[25,6],[22,10],[12,6]], "#2b1a12", 1);
    line(ctx, "#fff6cc", 2, 11, -3, 37, -3);
    fill(ctx, "#f0b85a", -1, -4, 4, 8);
    ctx.restore();
  } else if (transformed === "reap" || (spear && playerAppearanceId === "08" && hasActiveForm)) {
    // 阿蕾奇诺：赤月之形·死神巨镰（暗红长柄 + 弯月赤锋 + 血焰核心）
    ctx.save();
    ctx.translate(Math.round(grip.x), Math.round(grip.y));
    ctx.rotate(angle);
    ctx.shadowColor = "#ff2e4c";
    ctx.shadowBlur = 10;
    line(ctx, "#1b0d14", 6.5, -24, 0, 32, 0);
    line(ctx, "#8c2438", 3.2, -22, 0, 31, 0);
    line(ctx, "#ff6b7a", 1.2, -16, -1, 28, -1);
    // Crescent crimson scythe blade
    poly(ctx, "#1a0a10", [[24,-2],[34,-6],[38,-22],[28,-36],[14,-40],[26,-26],[25,-12],[18,-2]]);
    poly(ctx, "#cc1e3a", [[26,-3],[33,-9],[35,-22],[26,-33],[19,-35],[28,-23],[27,-11]]);
    line(ctx, "#ffd1d9", 1.8, 34, -19, 25, -33);
    circle(ctx, 29, -4, 3.2, "#ff8ca0", "#1a0a10", 1);
    ctx.restore();
  } else {
    const size = spear ? 64 : transformed === "longblade" ? 78 : 58;
    const gx = spear ? 0.42 : 0.24, gy = 1 - gx;
    if (!spear) line(ctx, "#342932", 5, rear.x, rear.y, grip.x, grip.y);
    if (!throwing || phase.nocked || phase.recoil < 0.3) {
      ctx.save();
      ctx.translate(grip.x, grip.y);
      ctx.rotate(angle + Math.PI / 4);
      const drawn = drawArsenalSprite(ctx, weapon, -size * gx, -size * gy, size);
      if (transformed === "longblade") {
        // 诺艾尔：大扫除·璀璨金色岩光巨刃
        ctx.save();
        ctx.rotate(-Math.PI * 0.75);
        ctx.shadowColor = "#ffd966";
        ctx.shadowBlur = 12;
        poly(ctx, "#d99e2e", [[-8,12],[0,size*0.92],[8,12],[0,6]], "#fff7d1", 1.5);
        poly(ctx, "#ffec99", [[-4,14],[0,size*0.86],[4,14],[0,9]]);
        line(ctx, "#ffffff", 2, 0, 14, 0, size * 0.80);
        ctx.restore();
      }
      ctx.restore();
      if (!drawn) {
        const tip = weaponPoint(grip, angle, spear ? 30 : 41);
        line(ctx, weapon.color, spear ? 5 : 9, rear.x, rear.y, tip.x, tip.y);
      }
    }
  }
  drawArsenalGrip(ctx, lead);
  drawArsenalGrip(ctx, rear);
}

const CATALYST_HAND_POSES = {
  bombToss: [14,-10,4,-15,2,6,"bomb"], bombLob: [10,-14,5,-22,6,11,"bomb"],
  fireworks: [13,-11,8,-11,14,9,"bomb"],
  fireSeal: [15,-3,4,-6,5,10,"seal"], sealStamp: [15,-8,8,-13,7,12,"seal"],
  waterPush: [14,2,4,-7,6,10,"water"], waterColumn: [16,-10,11,-14,12,10,"water"],
  waterBeam: [20,0,10,-3,13,9,"water"], waterToss: [14,4,7,2,9,9,"water"],
  waterLob: [17,-7,7,-11,9,8,"water"], sandSweep: [17,1,7,-5,14,10,"wind"],
  experiment: [15,6,4,-4,8,9,"electric"], experimentPulse: [21,1,6,-9,15,11,"electric"],
  gemPair: [16,2,5,-8,19,17,"gem"], gemThrow: [20,2,6,-9,9,10,"gem"],
  gemWall: [23,1,4,-8,18,12,"gem"],
  punch: [17,1,7,-4,4,10,"fist"], frostFist: [21,-1,9,-6,4,10,"fist"],
  uppercut: [17,-6,6,-10,2,9,"fist"], windPalm: [22,0,5,-5,12,12,"wind"],
  windBlade: [15,-1,7,-9,13,11,"wind"], windCross: [18,0,6,-10,18,15,"wind"],
  kick: [10,1,3,0,15,13,"kick"], roundKick: [12,-2,5,0,21,16,"kick"],
  headbutt: [9,3,4,-2,3,15,"kick"], stomp: [12,-5,2,-1,17,14,"kick"]
};

function drawCastingFocus(ctx, point, angle, shape, color, power) {
  const {x, y} = point;
  const size = 4.2 + power * 5.0;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 4 + power * 6;
  if (shape === "bomb") {
    // 可莉：蹦蹦炸弹质感（立体红球 + 金色高光 + 灼亮引信火花）
    circle(ctx, x, y, size, "#c23b45", "#241724", 2);
    circle(ctx, x - size * 0.25, y - size * 0.25, size * 0.35, "#ff9978", null, 0);
    line(ctx, "#ffc47e", 2, x + size * 0.45, y - size * 0.58, x + size * 0.85, y - size * 1.18);
    circle(ctx, x + size * 0.85, y - size * 1.18, 2.2, "#fff7b8", "#ff8c3a", 1);
  } else if (shape === "seal" || shape === "gem") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(shape === "seal" ? angle * 0.28 : angle);
    if (shape === "seal") {
      // 烟绯：丹火印法篆（暗红金边方印 + 灼金核心）
      fill(ctx, "#66283c", -size, -size, size * 2, size * 2);
      ctx.strokeStyle = "#ffd98a";
      ctx.lineWidth = 2;
      ctx.strokeRect(-size, -size, size * 2, size * 2);
      line(ctx, "#fff3c4", 2, -size * 0.55, 0, size * 0.55, 0);
      line(ctx, color, 1.5, 0, -size * 0.55, 0, size * 0.55);
    } else {
      // 凝光：璇玑岩晶（多面菱晶 + 锐利高光）
      poly(ctx, color, [[-size,0],[0,-size*1.15],[size,0],[0,size*1.15]], "#2d201a", 2);
      poly(ctx, "#fff5cc", [[-size*0.55,0],[0,-size*0.75],[0,0]], null);
      fill(ctx, "#fffdf5", -1.5, -size * 0.58, 3, 3);
    }
    ctx.restore();
  } else if (shape === "electric") {
    circle(ctx, x, y, size, "#3d335e", color, 2);
    line(ctx, "#fcf0ff", 2.2, x - size * 0.65, y + size * 0.3, x, y - size * 0.55);
    line(ctx, color, 2.2, x, y - size * 0.55, x + size * 0.65, y + size * 0.4);
    circle(ctx, x, y - size * 0.5, 1.8, "#ffffff");
  } else if (shape === "fist") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    poly(ctx, color + "b8", [[-size,-size*0.6],[size*0.35,-size*1.05],[size*1.1,0],[size*0.35,size*1.05],[-size,size*0.6]], "#fffdf5", 1.8);
    line(ctx, "#f4ffff", 2.2, -size * 0.05, -size * 0.40, size * 0.6, 0);
    ctx.restore();
  } else if (shape === "wind" || shape === "kick") {
    ctx.beginPath();
    ctx.arc(x, y, size + 2.5, angle - 0.85, angle + 1.65);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, size + 1.2, angle - 0.6, angle + 1.2);
    ctx.strokeStyle = "#f2fffd";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    circle(ctx, x, y, size, color + "58", color, 2);
    circle(ctx, x, y, size * 0.48, "#f5ffff", null, 0);
  }
  ctx.restore();
}

function drawCatalystAction(ctx, player, weapon, pose, arms, motion, phase) {
  const charge = player.gallery?.charge;
  const gesture = charge?.gesture || motion?.gesture;
  const profile = CATALYST_HAND_POSES[gesture];
  const color = ROSTER_COLORS[player.gallery?.element] || weapon.color;
  if (!profile) {
    if (player.gallery?.style === "hands") return true;
    // The equipped icon stays visible beside the caster while the hands are free for the spell.
    const point = {x: arms.center.x - arms.side * 24, y: arms.center.y - 1};
    return drawArsenalSprite(ctx, weapon, point.x - 8, point.y - 9, 18);
  }
  const [reach, level, pull, lift, width, drive, shape] = profile;
  const charging = charge ? clamp(charge.elapsed / charge.need, 0, 1) : 0;
  const strength = charge ? charging : Math.max(phase.prep, phase.strike * 0.85, phase.recoil * 0.42);
  const angle = pose.aim, front = motion?.beat % 2 ? -arms.side : arms.side;
  const palm = weaponPoint(arms.center, angle, reach + phase.strike * drive - phase.prep * pull, front * (width * 0.42));
  palm.y += level + phase.prep * lift;
  const support = weaponPoint(arms.center, angle, shape === "water" ? reach - 1 : reach * 0.52,
    -front * width * 0.68);
  const martial = ["fist", "kick"].includes(shape);
  if (!martial) {
    const charm = {x: arms.center.x - arms.side * 24, y: arms.center.y - 1};
    drawArsenalSprite(ctx, weapon, charm.x - 8, charm.y - 9, 18);
  }
  drawWeaponArm(ctx, front === arms.side ? arms.far : arms.near, support, front, "#59506a");
  drawWeaponArm(ctx, front === arms.side ? arms.near : arms.far, palm, -front);
  drawArsenalGrip(ctx, support);
  drawArsenalGrip(ctx, palm);
  if (gesture === "kick" || gesture === "roundKick" || gesture === "stomp") {
    const hip = {...arms.center, y: arms.center.y + 10};
    const foot = weaponPoint(hip, angle, 7 + phase.strike * 22, front * (4 + phase.prep * 9));
    if (phase.strike > 0.07) {
      drawWeaponArm(ctx, hip, foot, front, "#7c5d6d");
      drawArsenalGrip(ctx, foot);
      drawCastingFocus(ctx, foot, angle, "kick", color, strength);
    }
    return true;
  }
  if (gesture === "headbutt" && phase.strike > 0.12) {
    drawCastingFocus(ctx, weaponPoint({...arms.center, y: arms.center.y - 10}, angle, 20), angle, "kick", color, strength);
    return true;
  }
  if (shape === "bomb" && !charge && !phase.nocked && !phase.prep) return true;
  const focus = weaponPoint(palm, angle, shape === "fist" ? 5 : 7);
  if (strength > 0.05) drawCastingFocus(ctx, focus, angle, shape, color, strength);
  if (gesture === "gemPair" || gesture === "waterBeam" || gesture === "windCross") {
    drawCastingFocus(ctx, weaponPoint(support, angle, 6), angle, shape, color, strength * 0.87);
  }
  return true;
}

function paintFormBlade(ctx, style, color) {
  if (style === "twin") {
    // 达达利亚：流线型双持水刃（深海蓝描边 + 亮水青波刃 + 白浪核心 + 水花护手）
    ctx.save();
    ctx.shadowColor = "#5ee7ff";
    ctx.shadowBlur = 7;
    poly(ctx, "#10283e", [[-2,-3],[4,-7],[11,-8],[20,-6],[29,-3],[36,0],[27,4],[17,6],[7,5],[-2,3]]);
    poly(ctx, "#2388c9", [[2,-3],[10,-6],[20,-5],[32,0],[22,3],[10,4],[2,2]]);
    poly(ctx, "#7ce8ff", [[6,-2],[14,-4],[25,-2],[33,0],[23,1],[11,2]]);
    line(ctx, "#f0fdff", 1.8, 7, -1, 31, -0.5);
    // Crescent guard & pommel crest
    poly(ctx, "#1c4a75", [[0,-8],[5,-5],[5,5],[0,8],[2,0]], "#0c1d30", 1);
    fill(ctx, "#aef4ff", 2, -6, 2, 12);
    circle(ctx, -3, 0, 2.5, "#6ee2ff", "#0e2236", 1);
    ctx.restore();
  } else if (style === "waterEdge") {
    // 神里绫人：瞬水波乱·修长微曲水太刀
    ctx.save();
    ctx.shadowColor = "#75e3ff";
    ctx.shadowBlur = 7;
    poly(ctx, "#14304a", [[-2,-3],[6,-5],[24,-6],[39,-8],[47,-5],[38,0],[22,3],[6,3],[-2,2]]);
    poly(ctx, "#46b8e8", [[3,-2],[22,-4],[44,-5],[37,-1],[20,1],[3,1]]);
    poly(ctx, "#e8fbff", [[6,-3],[25,-5],[44,-5],[32,-2],[10,-2]]);
    poly(ctx, "#d8b86a", [[1,-7],[5,-6],[5,6],[1,7]], "#241d15", 1);
    fill(ctx, "#fff5cc", 2, -5, 1.5, 10);
    ctx.restore();
  } else if (style === "iceEdge") {
    // 丝柯克：双持星裂冰晶渊刃（暗紫星渊 + 锯齿冰棱 + 青白裂纹核心）
    ctx.save();
    ctx.shadowColor = "#b096ff";
    ctx.shadowBlur = 8;
    poly(ctx, "#1b1433", [[-3,-3],[4,-8],[13,-5],[21,-9],[30,-5],[40,-3],[46,0],[36,5],[24,4],[14,7],[5,4],[-3,3]]);
    poly(ctx, "#5b48a8", [[1,-3],[10,-5],[21,-7],[33,-3],[43,0],[33,3],[21,2],[10,5],[1,2]]);
    poly(ctx, "#99d4ff", [[6,-2],[18,-4],[31,-2],[42,0],[29,1.5],[15,2]]);
    poly(ctx, "#f2faff", [[12,-1],[28,-3],[41,0],[27,0.5]]);
    // Abyss star-crystal crossguard & tail shard
    poly(ctx, "#32245e", [[-2,-8],[6,-4],[6,4],[-2,8],[1,0]], "#140e26", 1);
    poly(ctx, "#b8efff", [[0,-6],[4,0],[0,6]], null);
    circle(ctx, -4, 0, 2.2, "#c6b2ff", "#1a1330", 1);
    ctx.restore();
  } else {
    // 雷电将军：梦想一心·雷光御太刀（紫电凝刃 + 炽白雷芯 + 金紫巴纹刀镡）
    ctx.save();
    ctx.shadowColor = "#c86eff";
    ctx.shadowBlur = 9;
    poly(ctx, "#230f38", [[-2,-3],[5,-5],[26,-5],[44,-9],[48,-6],[40,1],[24,4],[5,3],[-2,2]]);
    poly(ctx, "#8f3ee0", [[3,-2],[25,-3],[44,-7],[39,-1],[23,2],[3,1]]);
    poly(ctx, "#eab8ff", [[6,-1.5],[28,-3],[43,-6],[36,-2],[18,0]]);
    line(ctx, "#fffaff", 1.8, 7, -1, 41, -5.5);
    // Ornate golden-violet tsuba guard
    poly(ctx, "#3b2059", [[0,-8],[5,-7],[6,0],[5,7],[0,8]], "#1c0e2b", 1);
    fill(ctx, "#ffd97d", 2, -6, 2, 12);
    circle(ctx, -3, 0, 2.4, "#d98cff", "#1c0e2b", 1);
    ctx.restore();
  }
}

function drawFormBlades(ctx, player, pose, arms, phases, style) {
  const color = ROSTER_COLORS[player.gallery.element];
  // 雷电将军：梦想一心期间身后浮现「诸愿百眼之轮」光环
  if (style === "sword" && player.appearance?.startsWith("22")) {
    const rx = arms.center.x, ry = arms.center.y - 6;
    const rot = (player.weaponMotion?.elapsed || 0) * 1.1;
    ctx.save();
    ctx.shadowColor = "#d07dff";
    ctx.shadowBlur = 9;
    circle(ctx, rx, ry, 27, null, "#b85cffaa", 2.2);
    circle(ctx, rx, ry, 23, null, "#f4d8ff88", 1);
    for (let k = 0; k < 6; k++) {
      const a = rot + k * TAU / 6;
      const gx = rx + Math.cos(a) * 27, gy = ry + Math.sin(a) * 27;
      poly(ctx, "#ffe8ff", [[gx, gy - 3], [gx + 2.5, gy], [gx, gy + 3], [gx - 2.5, gy]]);
    }
    ctx.restore();
  }
  // Both 达达利亚 (twin) AND 丝柯克 (iceEdge) wield dual blades!
  const count = (style === "twin" || style === "iceEdge") ? 2 : 1;
  const turn = phases.reverse ? -1 : 1;
  for (let i = 0; i < count; i++) {
    const side = i ? -arms.side : arms.side;
    const angleOffset = count === 2 ? (i ? -0.46 : 0.34) : 0.38;
    const angle = pose.aim + side * (angleOffset + turn * (phases.strike * 0.98 - phases.prep * 0.86));
    const hand = weaponPoint(arms.center, pose.aim, 13 + phases.strike * 12 - phases.prep * 4, side * (10 + phases.strike * 2));
    drawWeaponArm(ctx, i ? arms.far : arms.near, hand, side);
    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.rotate(angle);
    if (i) ctx.scale(1, -1); // Mirror off-hand blade curve for natural dual-wield silhouette.
    paintFormBlade(ctx, style, color);
    ctx.restore();
    drawArsenalGrip(ctx, hand);
  }
}

function formPistolSocket(pose, arms, motion, phase) {
  const side = motion?.beat % 2 ? -arms.side : arms.side;
  const hand = weaponPoint(arms.center, pose.aim, 12 + phase.strike * 17 - phase.prep * 5, side * 10);
  return {side, hand, barrel: weaponPoint(hand, pose.aim, 17 - phase.recoil * 3)};
}

function drawWeaponSlashTrail(ctx, player, weapon, pose, arms, motion, phase, reducedMotion) {
  if (reducedMotion || !motion || phase.strike < 0.08) return;
  const color = ROSTER_COLORS[player.gallery?.element] || weapon.color || "#ffe5a3";
  const style = motion.style;
  const alpha = clamp(phase.strike * 1.15 - phase.recoil * 0.35, 0, 1);
  if (alpha <= 0.04) return;
  const heavy = Boolean(motion.heavy);
  const arcScale = (style?.arcScale || 1) * (heavy ? 1.18 : 1);
  const dir = phase.reverse ? -1 : 1;
  const isThrust = motion.gesture === "spearThrust" || style?.trail === "pierce";
  ctx.save();
  ctx.globalAlpha = alpha * (heavy ? 0.92 : 0.78);
  if (isThrust) {
    // Sharp directional lance/rapier energy streak.
    const reach = (weapon.kind === "polearm" ? 58 : 44) * arcScale * phase.strike;
    const tip = weaponPoint(arms.center, pose.aim, 18 + reach);
    const base = weaponPoint(arms.center, pose.aim, 10);
    line(ctx, color, heavy ? 8 : 5, base.x, base.y, tip.x, tip.y);
    line(ctx, "#fffdf5", heavy ? 3 : 1.8, base.x, base.y, tip.x, tip.y);
    circle(ctx, tip.x, tip.y, heavy ? 5 : 3.2, "#fffdf5", color, 1.5);
  } else if (["sword", "greatsword", "spearSweep", "greatswordDrop", "spearDrop", "twin"].includes(motion.gesture)) {
    // Dynamic tapered elemental crescent slash arc.
    const radius = (weapon.kind === "greatsword" ? 48 : weapon.kind === "polearm" ? 46 : 36) * (heavy ? 1.14 : 1);
    const halfSweep = (weapon.kind === "greatsword" ? 1.12 : 0.94) * arcScale;
    const startA = pose.aim - halfSweep * dir;
    const endA = pose.aim + halfSweep * (0.2 + 0.8 * phase.strike) * dir;
    const ccw = dir < 0;
    ctx.beginPath();
    ctx.arc(arms.center.x, arms.center.y, radius, startA, endA, ccw);
    ctx.strokeStyle = color + "aa";
    ctx.lineWidth = (heavy ? 13 : 8.5) * (0.55 + 0.45 * phase.strike);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(arms.center.x, arms.center.y, radius + 1.5, startA, endA, ccw);
    ctx.strokeStyle = "#fffdf2";
    ctx.lineWidth = heavy ? 3.2 : 2.1;
    ctx.lineCap = "round";
    ctx.stroke();
    // Bright tip spark at leading edge of the slash.
    const tipX = arms.center.x + Math.cos(endA) * radius;
    const tipY = arms.center.y + Math.sin(endA) * radius;
    circle(ctx, tipX, tipY, heavy ? 4.2 : 2.8, "#fffdf5", color, 1.2);
    // 达达利亚：双水刃交叉反弧水浪斩痕
    if (motion.gesture === "twin" && player.appearance?.startsWith("10")) {
      ctx.beginPath();
      ctx.arc(arms.center.x, arms.center.y, radius * 0.86, pose.aim + halfSweep * dir, pose.aim - halfSweep * (0.2 + 0.8 * phase.strike) * dir, !ccw);
      ctx.strokeStyle = "#7cf0ffaa";
      ctx.lineWidth = 5.5 * phase.strike;
      ctx.stroke();
    }
    // 丝柯克：七相一闪深渊紫青空间裂隙斩痕
    if (motion.style?.name === "voidCut" && player.gallery?.form?.weaponStyle === "iceEdge") {
      ctx.beginPath();
      ctx.arc(arms.center.x, arms.center.y, radius * 1.12, startA + 0.12 * dir, endA - 0.08 * dir, ccw);
      ctx.strokeStyle = "#6c48d6cc";
      ctx.lineWidth = 4.5 * phase.strike;
      ctx.stroke();
    }
    // 迪卢克：黎明烈焰凤羽火星尾迹
    if (player.appearance?.startsWith("01")) {
      for (let k = 0; k < 3; k++) {
        const ea = startA + (endA - startA) * ((k + 1) / 3.5);
        const ex = arms.center.x + Math.cos(ea) * (radius + (k % 2 ? 6 : -4));
        const ey = arms.center.y + Math.sin(ea) * (radius + (k % 2 ? 6 : -4));
        poly(ctx, k % 2 ? "#fff0a8" : "#ff6b35", [[ex, ey - 4], [ex + 3, ey], [ex, ey + 4], [ex - 3, ey]]);
      }
    }
    // 神里绫人：瞬水剑水波涟漪光点
    if (player.appearance?.startsWith("11")) {
      ctx.beginPath();
      ctx.arc(arms.center.x, arms.center.y, radius * 1.09, startA, endA, ccw);
      ctx.strokeStyle = "#a8f0ff99";
      ctx.lineWidth = 3 * phase.strike;
      ctx.stroke();
    }
  }
  // Expanding shockwave ring for heavy attacks or characters with echoRing signature.
  if ((heavy || style?.echoRing) && phase.recoil > 0.12) {
    const ringR = 14 + (1 - phase.strike) * 34;
    ctx.globalAlpha = clamp(phase.recoil * 0.68, 0, 0.72);
    circle(ctx, arms.center.x, arms.center.y + 8, ringR, null, color, heavy ? 3 : 2);
  }
  ctx.restore();
}

function drawCombatEquipment(ctx, player, weapon, pose, flipped, reducedMotion, style, time) {
  if (!player.appearance || !weapon.kind || ["airgun", "board", "wheel", "flightdeck"].includes(style)) return false;
  const motion = player.weaponMotion;
  const phase = weaponMotionFrame(motion);
  if (reducedMotion) {
    phase.recoil = 0;
    phase.prep *= 0.44;
    phase.strike *= 0.62;
  }
  const arms = weaponArms(player, pose, flipped);
  if (style === "claws" || style === "pistol") {
    const color = ROSTER_COLORS[player.gallery.element];
    const swingSide = motion?.beat % 2 ? -arms.side : arms.side;
    const pistol = style === "pistol" ? formPistolSocket(pose, arms, motion, phase) : null;
    for (const side of [arms.side, -arms.side]) {
      const reach = side === swingSide ? 12 + phase.strike * 17 - phase.prep * 5 : 12;
      const hand = pistol?.side === side ? pistol.hand : weaponPoint(arms.center, pose.aim, reach, side * 10);
      drawWeaponArm(ctx, side === arms.side ? arms.near : arms.far, hand, side);
      drawArsenalGrip(ctx, hand);
      if (style === "claws") {
        // 赛诺：冥途雷爪立体爪套与紫电爪芒
        ctx.save();
        ctx.translate(Math.round(hand.x), Math.round(hand.y));
        ctx.rotate(pose.aim);
        ctx.shadowColor = "#c88bff";
        ctx.shadowBlur = 7;
        poly(ctx, "#211636", [[-3,-6],[4,-7],[7,-3],[7,3],[4,7],[-3,6]], "#0f0a1c", 1.2);
        fill(ctx, "#d8a85a", -1, -5, 2, 10);
        for (const dy of [-4.5, 0, 4.5]) {
          const tip = 13 + phase.strike * 9;
          poly(ctx, "#8c52ff", [[4, dy - 1.4], [tip, dy], [4, dy + 1.4]]);
          line(ctx, "#f4e6ff", 1.3, 4, dy, tip - 1, dy);
        }
        ctx.restore();
      } else if (side === swingSide) {
        // 克洛琳德：猎影燧发猎枪（黄铜枪身 + 蓝钢枪管 + 击发电火花）
        ctx.save();
        ctx.translate(Math.round(hand.x), Math.round(hand.y));
        ctx.rotate(pose.aim);
        poly(ctx, "#171422", [[-3,-3],[16,-3.5],[19,-2],[19,2],[14,3.5],[2,4],[-3,3]]);
        fill(ctx, "#3d4e70", 2, -2.5, 15, 4);
        fill(ctx, "#d9b566", -1, -2, 6, 4);
        fill(ctx, "#a8c7ff", 15, -1.5, 4, 3);
        if (phase.strike > 0.1) {
          ctx.shadowColor = "#99ccff";
          ctx.shadowBlur = 8;
          poly(ctx, "#eef8ff", [[18,-1],[28+phase.strike*8,0],[18,1]]);
        }
        ctx.restore();
      } else {
        // 克洛琳德副手：修长刺剑（双持剑枪）
        ctx.save();
        ctx.translate(Math.round(hand.x), Math.round(hand.y));
        ctx.rotate(pose.aim - side * 0.25);
        poly(ctx, "#1b1d30", [[0,-1.5],[23,0],[0,1.5]]);
        line(ctx, "#dce8ff", 1.4, 2, 0, 21, 0);
        fill(ctx, "#d9b566", -1, -4, 3, 8);
        ctx.restore();
      }
    }
    return true;
  }
  if (["twin", "sword", "waterEdge", "iceEdge"].includes(style)) {
    drawWeaponSlashTrail(ctx, player, weapon, pose, arms, motion, phase, reducedMotion);
    drawFormBlades(ctx, player, pose, arms, phase, style);
    return true;
  }
  if (weapon.kind === "bow") return drawCombatBow(ctx, player, weapon, pose, arms, motion, phase, reducedMotion);
  if (weapon.kind === "greatsword" || weapon.kind === "polearm") {
    drawWeaponSlashTrail(ctx, player, weapon, pose, arms, motion, phase, reducedMotion);
    drawTwoHandedWeapon(ctx, weapon, pose, arms, motion, phase, style, player.appearance?.slice(0, 2) || "", Boolean(player.gallery?.form));
    return true;
  }
  if (weapon.kind === "catalyst") return drawCatalystAction(ctx, player, weapon, pose, arms, motion, phase);
  if (motion?.gesture === "sword" && arms.hand) {
    drawWeaponSlashTrail(ctx, player, weapon, pose, arms, motion, phase, reducedMotion);
    const wrist = weaponPoint(arms.hand, pose.aim, phase.strike * 8 - phase.prep * 3);
    const aimed = {...pose, angle: (phase.strike * 1.28 - phase.prep * 1.36) * (phase.reverse ? -1 : 1)};
    drawWeaponArm(ctx, arms.near, wrist, -arms.side);
    ctx.save();
    drawArsenalInHand(ctx, player, weapon, time, reducedMotion, aimed, wrist, flipped);
    ctx.restore();
    drawArsenalGrip(ctx, wrist);
    return true;
  }
  return false;
}
