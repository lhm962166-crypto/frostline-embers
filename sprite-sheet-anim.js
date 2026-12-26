"use strict";

// ===== Universal Multi-Frame Sprite Sheet Animation Engine (4x3 Grid: Idle / Walk / Attack) =====
// Loads all 198 4x3 transparent sprite sheets (46 Main-C + 85 Partners + 15 Weekly Bosses + 52 World Leaders)
// with per-cell tight bounding-box & foot-baseline calibration, 1px anti-bleed crop inset,
// accurate avatarMotion progress sync, proportional partner scaling, vehicle-rider & HD burst cut-in support.

const ANIMATED_HERO_UNARMED_SHEETS = typeof ANIMATED_HERO_UNARMED_SHEETS_DATA !== "undefined" ? {...ANIMATED_HERO_UNARMED_SHEETS_DATA} : {};
const ANIMATED_HERO_SHEETS = typeof ANIMATED_HERO_SHEETS_DATA !== "undefined" ? {...ANIMATED_HERO_SHEETS_DATA} : {};
const ANIMATED_PARTNER_SHEETS = typeof ANIMATED_PARTNER_SHEETS_DATA !== "undefined" ? {...ANIMATED_PARTNER_SHEETS_DATA} : {};
const ANIMATED_BOSS_SHEETS = typeof ANIMATED_BOSS_SHEETS_DATA !== "undefined" ? {...ANIMATED_BOSS_SHEETS_DATA} : {};

const SMALL_PARTNER_NAMES = new Set([
  "早柚", "七七", "瑶瑶", "纳西妲", "多莉", "迪奥娜", "卡齐娜", "伊安珊", "希格雯"
]);

const animatedSheetCache = new Map();

function measureCellBox(canvas, sx, sy, cellW, cellH) {
  let top = cellH, bottom = 0, left = cellW, right = 0;
  try {
    const c = canvas.getContext("2d");
    // Inset 1px from cell border so residual edge pixels never skew bounding measurement
    const pad = cellW > 16 && cellH > 16 ? 1 : 0;
    const mw = cellW - pad * 2, mh = cellH - pad * 2;
    const d = c.getImageData(sx + pad, sy + pad, mw, mh).data;
    for (let y = 0; y < mh; y++) {
      const rowOff = y * mw * 4;
      for (let x = 0; x < mw; x++) {
        if (d[rowOff + x * 4 + 3] > 28) {
          const rx = x + pad, ry = y + pad;
          if (ry < top) top = ry;
          if (ry > bottom) bottom = ry;
          if (rx < left) left = rx;
          if (rx > right) right = rx;
        }
      }
    }
  } catch {}
  if (bottom <= top + 8) return {top: 16, bottom: cellH - 12, height: cellH - 28, cx: cellW / 2};
  return {top, bottom: bottom + 1, height: Math.max(24, bottom - top + 1), cx: (left + right) / 2};
}

function loadAnimatedSheet(key, src, cols = 4, rows = 3) {
  if (!key || !src) return null;
  if (animatedSheetCache.has(key)) return animatedSheetCache.get(key);
  const entry = {key, src, cols, rows, ready: false, canvas: null, cellW: 0, cellH: 0, idleBox: null, cellBoxes: null};
  animatedSheetCache.set(key, entry);
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return;
    const off = document.createElement("canvas");
    off.width = w; off.height = h;
    const c = off.getContext("2d");
    c.drawImage(img, 0, 0);
    // Auto-key out opaque solid background only if corners are opaque
    try {
      const id = c.getImageData(0, 0, w, h);
      const d = id.data;
      const cornerAlpha = (d[3] + d[(w - 1) * 4 + 3] + d[((h - 1) * w) * 4 + 3] + d[(w * h - 1) * 4 + 3]) / 4;
      if (cornerAlpha > 220) {
        const br = d[0], bg = d[1], bb = d[2];
        for (let i = 0; i < d.length; i += 4) {
          if (Math.abs(d[i] - br) + Math.abs(d[i + 1] - bg) + Math.abs(d[i + 2] - bb) < 48) d[i + 3] = 0;
        }
        c.putImageData(id, 0, 0);
      }
    } catch {}
    entry.canvas = off;
    entry.cellW = Math.floor(w / cols);
    entry.cellH = Math.floor(h / rows);
    const boxes = [];
    for (let r = 0; r < rows; r++) {
      const rowArr = [];
      for (let col = 0; col < cols; col++) {
        rowArr.push(measureCellBox(off, col * entry.cellW, r * entry.cellH, entry.cellW, entry.cellH));
      }
      boxes.push(rowArr);
    }
    entry.cellBoxes = boxes;
    entry.idleBox = boxes[0][0];
    entry.ready = entry.cellW > 8 && entry.cellH > 8;
  };
  img.src = /^data:|^blob:/i.test(src) ? src : (encodeURI(src) + (src.includes("?") ? "&" : "?") + "v=round72");
  return entry;
}

function registerLiveAnimatedSheet(kind, name, url, cols = 4, rows = 3) {
  const map = kind === "boss" ? ANIMATED_BOSS_SHEETS
    : kind === "partner" ? ANIMATED_PARTNER_SHEETS
    : kind === "hero-unarmed" ? ANIMATED_HERO_UNARMED_SHEETS
    : ANIMATED_HERO_SHEETS;
  const cacheKey = `${kind}:${name}`;
  animatedSheetCache.delete(cacheKey);
  map[name] = url;
  const entry = loadAnimatedSheet(cacheKey, url, cols, rows);
  if (entry && kind === "hero-unarmed") entry.unarmed = true;
}

function heroNameFromAppearance(appearance) {
  if (!appearance) return "";
  const m = String(appearance).match(/^\d+-(.+)\.\w+$/);
  return m ? m[1] : String(appearance).replace(/\.\w+$/, "");
}

const ANIMATED_SHEET_STORAGE_KEY = "frostline-anim-sheets-v1";
let animatedSheetsEnabled = (() => {
  try { return localStorage.getItem(ANIMATED_SHEET_STORAGE_KEY) !== "0"; } catch { return true; }
})();

function setAnimatedSheetsEnabled(flag) {
  animatedSheetsEnabled = Boolean(flag);
  try { localStorage.setItem(ANIMATED_SHEET_STORAGE_KEY, animatedSheetsEnabled ? "1" : "0"); } catch {}
}

function getHeroSpriteSheet(player) {
  if (!animatedSheetsEnabled) return null;
  const name = heroNameFromAppearance(player?.appearance);
  const unarmedSrc = ANIMATED_HERO_UNARMED_SHEETS[name] || ANIMATED_HERO_UNARMED_SHEETS[player?.appearance];
  if (unarmedSrc) {
    const uSheet = loadAnimatedSheet("hero-unarmed:" + name, unarmedSrc, 4, 3);
    if (uSheet?.ready) {
      uSheet.unarmed = true;
      return uSheet;
    }
  }
  const src = ANIMATED_HERO_SHEETS[name] || ANIMATED_HERO_SHEETS[player?.appearance];
  if (!src) return null;
  const sheet = loadAnimatedSheet("hero:" + name, src, 4, 3);
  if (sheet?.ready) {
    sheet.unarmed = false;
    return sheet;
  }
  return null;
}

function hasHeroSpriteSheet(player) {
  return Boolean(getHeroSpriteSheet(player));
}

function hasUnarmedHeroSpriteSheet(player) {
  return Boolean(getHeroSpriteSheet(player)?.unarmed);
}

// Calibrated screen-space hand grip anchor for unarmed 4x3 hero sprite sheets
// so all 254 HD Roguelike weapons render directly in the hero's empty hand and swing with attacks!
function heroUnarmedHandAnchor(player, pose, flipped, time) {
  const sheet = getHeroSpriteSheet(player);
  if (!sheet || !sheet.unarmed) return null;
  const gameTime = typeof run !== "undefined" && Number.isFinite(run?.time) ? run.time : time;
  const atk = heroAttackState(player, gameTime);
  const walking = !atk.attacking && Math.hypot(player.vx || 0, player.vy || 0) > 18;
  const side = flipped ? -1 : 1;
  const baseX = Math.round(player.x + (pose?.x || 0));
  const baseY = Math.round(player.y + 13 - (pose?.lift || 0) + (pose?.y || 0));
  const bodyScale = typeof avatarBodyScale === "function" ? avatarBodyScale(player.appearance) : 1;
  const h = Math.max(54, Math.round(64 * bodyScale * 1.04));

  const wKind = (typeof WEAPONS !== "undefined" && WEAPONS[player.weapon]?.kind) || "sword";
  const reachMult = wKind === "bow" ? 0.26 : wKind === "catalyst" ? 0.25 : wKind === "polearm" ? 0.23 : 0.22;
  const heightMult = wKind === "bow" ? 0.39 : wKind === "catalyst" ? 0.40 : 0.36;
  let ox = side * Math.round(h * reachMult);
  let oy = -Math.round(h * heightMult);
  if (atk.attacking) {
    const prog = atk.prog != null ? atk.prog : ((time * 3.8) % 1);
    const thrust = Math.sin(prog * Math.PI);
    const aim = Number.isFinite(pose?.aim) ? pose.aim : (flipped ? Math.PI : 0);
    ox += Math.round(Math.cos(aim) * (5 + thrust * 8));
    oy += Math.round(Math.sin(aim) * (4 + thrust * 6)) - Math.round(thrust * 3);
  } else if (walking) {
    const bob = Math.sin(time * 9.5);
    ox += side * Math.round(bob * 2.5);
    oy += Math.round(Math.abs(bob) * -2);
  } else {
    oy += Math.round(Math.sin(time * 5.2) * 1.2);
  }
  return {x: baseX + ox, y: baseY + oy};
}

function getPartnerSpriteSheet(partner) {
  if (!animatedSheetsEnabled) return null;
  const name = partner?.entry?.name;
  const src = name ? (ANIMATED_PARTNER_SHEETS[name] || ANIMATED_PARTNER_SHEETS[partner?.entry?.id]) : null;
  if (!src) return null;
  const sheet = loadAnimatedSheet("partner:" + name, src, 4, 3);
  return sheet?.ready ? sheet : null;
}

function hasPartnerSpriteSheet(partner) {
  return Boolean(getPartnerSpriteSheet(partner));
}

function partnerDesiredHeight(partner) {
  const name = partner?.entry?.name || "";
  return SMALL_PARTNER_NAMES.has(name) ? 50 : 58;
}

// Accurately read avatarMotion.elapsed vs AVATAR_MOTIONS[key].time (fixes courtyard dummy & combat attack sync)
function heroAttackState(player, gameTime) {
  const motion = player?.avatarMotion;
  if (motion && motion.key) {
    const dur = motion.timing?.end
      ?? (typeof AVATAR_MOTIONS !== "undefined" ? AVATAR_MOTIONS[motion.key]?.time : 0)
      ?? 0.36;
    if (dur > 0 && motion.elapsed >= 0 && motion.elapsed < dur) {
      return {attacking: true, prog: Math.max(0, Math.min(0.999, motion.elapsed / dur)), key: motion.key};
    }
  }
  const busy = (player?.gallery?.busy || 0) > gameTime;
  const atk = (player?.attack || 0) > 0.04;
  if (busy || atk) return {attacking: true, prog: null, key: motion?.key || null};
  return {attacking: false, prog: 0, key: null};
}

// Helper: draw one cell with 1px inner crop inset so bilinear scaling never pulls neighbor-cell border pixels
function drawSheetCellSafe(ctx, sheet, row, col, anchorX, anchorY, scale) {
  const inset = sheet.cellW > 16 && sheet.cellH > 16 ? 1 : 0;
  const sx = col * sheet.cellW + inset;
  const sy = row * sheet.cellH + inset;
  const sw = sheet.cellW - inset * 2;
  const sh = sheet.cellH - inset * 2;
  const dx = anchorX + Math.round(inset * scale);
  const dy = anchorY + Math.round(inset * scale);
  const dw = Math.round(sw * scale);
  const dh = Math.round(sh * scale);
  ctx.drawImage(sheet.canvas, sx, sy, sw, sh, dx, dy, dw, dh);
}

const PHANTOM_SKILL_MOTIONS = new Set([
  "rosterHeavy", "rosterRaise", "rosterBeam", "rosterThrust", "rosterLeap",
  "emberBreak", "emberHook", "emberStep"
]);

// Zero idle double-weapon glitch!
// During idle/walk/basic swing: completely hidden so hero's baked 4x3 hand weapon never conflicts with a second weapon.
// During high-rarity (4★/5★) skill / charged / burst release: flashes a sleek 0.28s translucent weapon phantom along aim!
function drawHoveringEquippedWeapon(ctx, player, spec, flipped, time, reducedMotion) {
  if (!spec || !spec.kind || typeof drawArsenalSprite !== "function") return;
  if (reducedMotion) return;
  const isHighTier = (spec.rarity || 1) >= 4 || Boolean(player.forgedWeapon);
  if (!isHighTier) return;

  const gameTime = typeof run !== "undefined" && Number.isFinite(run?.time) ? run.time : time;
  const atk = heroAttackState(player, gameTime);
  if (!atk.attacking) return;
  const isSkillOrHeavy = PHANTOM_SKILL_MOTIONS.has(atk.key) || ((player.gallery?.busy || 0) > gameTime);
  if (!isSkillOrHeavy) return;

  const prog = atk.prog != null ? atk.prog : ((time * 3.5) % 1);
  // Crisp fade-in and fade-out phantom pulse (~0.28s visual peak)
  const pulse = Math.sin(prog * Math.PI);
  if (pulse < 0.08) return;

  const dir = flipped ? -1 : 1;
  const rarityColor = player.forgedWeapon?.color || (spec.rarity >= 5 ? "#ffd978" : "#cfa4ff");
  const aim = Number.isFinite(player.angle) ? player.angle : (flipped ? Math.PI : 0);
  const reach = 24 + pulse * 22;
  const wx = player.x + Math.cos(aim) * reach;
  const wy = player.y - 18 + Math.sin(aim) * (reach * 0.78);
  const rot = aim + Math.PI / 4 + (spec.kind === "bow" ? 0 : (prog - 0.5) * 0.95 * dir);
  const size = spec.kind === "greatsword" || spec.kind === "polearm" ? 42 : 34;

  ctx.save();
  ctx.globalAlpha = 0.68 * pulse;
  ctx.translate(Math.round(wx), Math.round(wy));
  const auraR = 20;
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
  g.addColorStop(0, rarityColor + "70");
  g.addColorStop(1, rarityColor + "00");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, auraR, 0, TAU); ctx.fill();
  ctx.rotate(rot);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.shadowColor = rarityColor;
  ctx.shadowBlur = 12;
  drawArsenalSprite(ctx, spec, -Math.round(size / 2), -Math.round(size / 2), size);
  ctx.restore();
}

function drawHeroSpriteSheet(ctx, player, flipped, x, y, targetW, targetH, time, pace) {
  const sheet = getHeroSpriteSheet(player);
  if (!sheet) return false;

  const gameTime = typeof run !== "undefined" && Number.isFinite(run?.time) ? run.time : time;
  const atk = heroAttackState(player, gameTime);
  const walking = !atk.attacking && (pace > 0.14 || Math.hypot(player.vx || 0, player.vy || 0) > 18);
  const row = atk.attacking ? 2 : walking ? 1 : 0;

  let col;
  if (atk.attacking && atk.prog != null) {
    col = Math.floor(atk.prog * sheet.cols);
  } else {
    const fps = atk.attacking ? 11.5 : walking ? 9.5 : 5.2;
    col = Math.floor(time * fps) % sheet.cols;
  }

  const ib = sheet.idleBox;
  const cb = sheet.cellBoxes?.[row]?.[col] || ib;
  const desiredH = Math.max(54, targetH * 1.04);
  const scale = desiredH / Math.max(24, ib.height);
  // Keep foot baseline grounded per frame; blend horizontal anchor so attack lunges lean forward naturally
  const effCx = row === 2 ? (ib.cx * 0.72 + cb.cx * 0.28) : (ib.cx * 0.5 + cb.cx * 0.5);
  const anchorX = -Math.round(effCx * scale);
  const anchorY = -Math.round(cb.bottom * scale);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(x), Math.round(y));
  if (flipped) ctx.scale(-1, 1);
  drawSheetCellSafe(ctx, sheet, row, col, anchorX, anchorY, scale);
  ctx.restore();
  return true;
}

// Render transparent 4x3 hero seated cleanly atop vehicle mounts (Mavuika motorcycle / Chasca flyingGun)
function drawHeroVehicleSheetRider(ctx, player, x, y, side, bank, targetH, time, reducedMotion) {
  const sheet = getHeroSpriteSheet(player);
  if (!sheet) return false;
  const row = 1; // Riding stride / dynamic forward pose
  const col = reducedMotion ? 0 : Math.floor(time * 7.5) % sheet.cols;
  const ib = sheet.idleBox;
  const cb = sheet.cellBoxes?.[row]?.[col] || ib;
  const scale = targetH / Math.max(24, ib.height);
  const anchorX = -Math.round(cb.cx * scale);
  const anchorY = -Math.round(cb.bottom * scale);
  const visibleH = Math.round(cb.height * scale);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(side, 1);
  if (bank) ctx.rotate(bank * 0.55);
  // Clip softly above boots so the rider sits INTO the saddle instead of standing rigidly on top of the seat
  ctx.beginPath();
  ctx.rect(-Math.round(sheet.cellW * scale * 0.6), -visibleH - 18, Math.round(sheet.cellW * scale * 1.2), visibleH + 8);
  ctx.clip();
  drawSheetCellSafe(ctx, sheet, row, col, anchorX, anchorY + 7, scale);
  ctx.restore();
  return true;
}

// High-definition native 256x256 source Burst Cut-In rendering (replaces 4.55x-5.08x scaled tiny gameplay draw)
function drawBurstSheetCutIn(ctx, kind, actor, x, y, targetH, side, acting, t, reducedMotion) {
  const sheet = kind === "partner" ? getPartnerSpriteSheet(actor) : getHeroSpriteSheet(actor);
  if (!sheet) return false;
  const row = 2; // Row 3 Attack / Skill release frames
  const col = Math.min(sheet.cols - 1, Math.max(0, Math.floor(Math.min(0.999, Math.max(0, t)) * sheet.cols)));
  const ib = sheet.idleBox;
  const cb = sheet.cellBoxes?.[row]?.[col] || ib;
  const scale = targetH / Math.max(24, ib.height);
  const anchorX = -Math.round(cb.cx * scale);
  const anchorY = -Math.round(cb.bottom * scale);

  const actX = (acting?.x || 0) * (reducedMotion ? 0.25 : 2.2);
  const actLift = (acting?.lift || 0) * (reducedMotion ? 0.25 : 2.2);
  const actTilt = (acting?.tilt || 0) * (reducedMotion ? 0.15 : 0.45);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(x + actX), Math.round(y - actLift));
  if (actTilt) ctx.rotate(actTilt);
  if (side < 0) ctx.scale(-1, 1);
  drawSheetCellSafe(ctx, sheet, row, col, anchorX, anchorY, scale);
  ctx.restore();
  return true;
}

function drawPartnerSpriteSheet(ctx, partner, x, baseY, time, reducedMotion) {
  const sheet = getPartnerSpriteSheet(partner);
  if (!sheet) return false;

  const attacking = Boolean(partner.cast) || (partner.castUntil || 0) > time;
  const walking = !attacking && Boolean(partner.walking);
  const row = attacking ? 2 : walking ? 1 : 0;
  const fps = reducedMotion ? 2 : (attacking ? 10 : walking ? 9 : 5.2);
  const col = Math.floor(time * fps) % sheet.cols;

  const ib = sheet.idleBox;
  const cb = sheet.cellBoxes?.[row]?.[col] || ib;
  const desiredH = partnerDesiredHeight(partner);
  const scale = desiredH / Math.max(24, ib.height);
  const effCx = row === 2 ? (ib.cx * 0.72 + cb.cx * 0.28) : (ib.cx * 0.5 + cb.cx * 0.5);
  const anchorX = -Math.round(effCx * scale);
  const anchorY = -Math.round(cb.bottom * scale);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(x), Math.round(baseY));
  if (partner.facing < 0) ctx.scale(-1, 1);
  drawSheetCellSafe(ctx, sheet, row, col, anchorX, anchorY, scale);
  ctx.restore();
  return true;
}

function drawMobSpriteSheet(ctx, w, h, spec, enemy, time, reducedMotion) {
  const name = spec?.name;
  const src = name ? (ANIMATED_BOSS_SHEETS[name] || ANIMATED_BOSS_SHEETS[enemy?.kind]) : null;
  if (!src) return false;
  const sheet = loadAnimatedSheet("boss:" + name, src, 4, 3);
  if (!sheet?.ready) return false;

  const move = enemy?.mobAttack;
  const phase = move?.phase;
  const attacking = phase === "windup" || phase === "active" || phase === "link";
  const walking = !attacking && Boolean(enemy?.mobWalking);
  const row = attacking ? 2 : walking ? 1 : 0;

  let col;
  if (attacking && move?.duration > 0) {
    const prog = Math.max(0, Math.min(0.999, 1 - (move.left / move.duration)));
    col = Math.floor(prog * sheet.cols);
  } else {
    const fps = reducedMotion ? 2 : (attacking ? 10 : walking ? 8 : 5);
    col = Math.floor(time * fps) % sheet.cols;
  }

  const ib = sheet.idleBox;
  const cb = sheet.cellBoxes?.[row]?.[col] || ib;
  const scale = (h * 1.06) / Math.max(24, ib.height);
  const anchorX = -Math.round(cb.cx * scale);
  const anchorY = -Math.round(cb.bottom * scale);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  drawSheetCellSafe(ctx, sheet, row, col, anchorX, anchorY, scale);
  ctx.restore();
  return true;
}
