"use strict";

// ===== Stage 1 (71 -> 79): Soul-Knight Combat Depth =====
// 1. Melee Bullet Cleave & Heavy Deflect (近战劈弹幕 & 重击弹反)
// 2. Destructible Room Props: Wooden Crates + Fire/Ice/Electro Explosive Barrels (可破坏箱桶)
// 3. Persistent Battlefield Decals: Scorch Craters, Frost Cracks, Slash Scars & Fallen Mob Remnants (战场持久化痕迹)

const PROP_SPECS = {
  crate:       {name: "补给木箱", hp: 22, r: 16, color: "#a87442", trim: "#5c3b20", kind: "crate"},
  barrel_fire: {name: "赤焰火药桶", hp: 18, r: 15, color: "#d64838", trim: "#4f1a16", kind: "fire", blastR: 118, dmg: 48},
  barrel_ice:  {name: "寒霜晶桶", hp: 18, r: 15, color: "#5ec8e8", trim: "#1c4a62", kind: "ice", blastR: 112, dmg: 28},
  barrel_elec: {name: "雷能储罐", hp: 18, r: 15, color: "#a86cf0", trim: "#381c5e", kind: "lightning", blastR: 118, dmg: 36}
};

function initRoomDestructibles(run, room) {
  if (!room) return;
  if (!Array.isArray(room.decals)) room.decals = [];
  if (room.propsInit) return;
  room.propsInit = true;
  room.props = [];
  if (room.type !== "battle" || room.cleared || run.practice || run.terrainTrial || run.elementTrial) return;

  const count = room.elite ? 5 : 4;
  const pool = ["crate", "barrel_fire", "barrel_ice", "crate", "barrel_elec", "barrel_fire"];
  const doors = [
    {x: 480, y: 92}, {x: 480, y: 492}, {x: 112, y: 286}, {x: 848, y: 286}
  ];
  for (let i = 0; i < count; i++) {
    const type = pool[(i + Math.floor(Math.random() * pool.length)) % pool.length];
    const spec = PROP_SPECS[type];
    let placed = null;
    for (let tries = 0; tries < 24; tries++) {
      const x = 185 + Math.random() * 590;
      const y = 155 + Math.random() * 255;
      if (!openAt(run, x, y, spec.r + 14)) continue;
      if (doors.some(d => Math.hypot(x - d.x, y - d.y) < 92)) continue;
      if (Math.hypot(x - run.player.x, y - run.player.y) < 88) continue;
      if (room.props.some(pr => Math.hypot(x - pr.x, y - pr.y) < 84)) continue;
      placed = {x: Math.round(x), y: Math.round(y)};
      break;
    }
    if (placed) {
      room.props.push({
        id: `prop-${i}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        x: placed.x,
        y: placed.y,
        r: spec.r,
        hp: spec.hp,
        maxHp: spec.hp,
        shake: 0,
        flash: 0
      });
    }
  }
}

function addBattleDecal(run, x, y, kind, color, radius = 22, angle = 0) {
  const room = run?.room;
  if (!room) return;
  if (!Array.isArray(room.decals)) room.decals = [];
  room.decals.push({x, y, kind, color, radius, angle, alpha: 0.72});
  if (room.decals.length > 48) room.decals.shift();
}

function damageRoomProp(run, prop, amount, fromPlayer = true) {
  if (!prop || prop.hp <= 0) return;
  const spec = PROP_SPECS[prop.type];
  if (!spec) return;
  prop.hp = Math.max(0, prop.hp - Math.max(8, Math.round(amount || 12)));
  prop.shake = 0.22;
  prop.flash = 0.12;
  sparks(run, prop.x, prop.y - 6, spec.color, 6);
  sound(run, "hit", {point: prop, source: fromPlayer ? "player" : "enemy", material: spec.kind === "crate" ? "wood" : "metal"});
  if (prop.hp > 0) return;

  // Prop destroyed!
  const room = run.room;
  if (spec.kind === "crate") {
    addBattleDecal(run, prop.x, prop.y, "remnant", "#7a5330", 18, Math.random() * TAU);
    sparks(run, prop.x, prop.y, "#c99257", 14);
    if (room) {
      const roll = Math.random();
      if (roll < 0.56) {
        const coins = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < coins; i++) {
          room.drops.push({x: prop.x + (Math.random() - 0.5) * 20, y: prop.y + (Math.random() - 0.5) * 16, kind: "coin", value: 2, bornAt: run.time});
        }
      } else if (roll < 0.85) {
        run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12);
        run.events.push({type: "message", text: "打碎木箱 · 发现应急药草，生命 +12！"});
        effect(run, "ring", run.player.x, run.player.y, "#9bf0b4", {radius: 28, life: 0.32});
      } else if (typeof rollRunFoodId === "function" && typeof addRunFood === "function") {
        const fid = rollRunFoodId(run);
        if (fid) addRunFood(run, fid, 1, false);
      }
    }
    return;
  }

  // Explosive Element Barrel (Fire / Ice / Electro)
  const r = spec.blastR || 115;
  effect(run, "burst", prop.x, prop.y, spec.color, {radius: r, life: 0.36});
  effect(run, "ring", prop.x, prop.y, "#fff0c8", {radius: r, life: 0.28});
  sparks(run, prop.x, prop.y, spec.color, 22);
  addBattleDecal(run, prop.x, prop.y, spec.kind === "ice" ? "frost" : "scorch", spec.color, Math.round(r * 0.42), Math.random() * TAU);
  if (run.feel) {
    run.feel.shake = Math.max(run.feel.shake || 0, 0.22);
    run.feel.shakeStrength = Math.max(run.feel.shakeStrength || 0, 5.2);
  }
  sound(run, "cast-release", {point: prop, source: "player", element: spec.kind, big: true});
  run.events.push({type: "message", text: `引爆 ${spec.name}！`});

  // Damage enemies in blast radius
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || distance(prop, enemy) > r + enemy.radius) continue;
    if (spec.kind === "ice") enemy.rosterFrozenUntil = Math.max(enemy.rosterFrozenUntil || 0, run.time + 2.2);
    if (spec.kind === "lightning") enemy.slow = Math.max(enemy.slow || 0, 2.0);
    damageEnemy(run, enemy, spec.dmg, true, prop, true, {kind: "terrain", source: "terrain", element: spec.kind});
  }
  // Chain-detonate adjacent barrels!
  for (const other of (room?.props || [])) {
    if (other !== prop && other.hp > 0 && distance(prop, other) <= r + other.r) {
      damageRoomProp(run, other, 30, fromPlayer);
    }
  }
}

function hitRoomPropsWithShot(run, shot) {
  const props = run.room?.props;
  if (!props?.length || shot.life <= 0) return false;
  for (const prop of props) {
    if (prop.hp <= 0) continue;
    if (distance(shot, prop) < shot.radius + prop.r) {
      damageRoomProp(run, prop, shot.enemy ? 8 : Math.max(10, shot.damage * 0.55), !shot.enemy);
      if (!shot.pierce && !shot.returning) shot.life = 0;
      return true;
    }
  }
  return false;
}

// Melee Bullet Cleave & Heavy Deflect (Soul Knight signature mechanic!)
function cleaveEnemyBullets(run, origin, angle, range, minCos, deflect = false) {
  if (!run || !origin) return 0;
  const isForgedSword = run.player?.forgedWeapon?.id === "forged_skyblade";
  const canDeflect = deflect || isForgedSword;
  let cleaved = 0;
  for (const shot of run.shots) {
    if (!shot.enemy || shot.life <= 0) continue;
    const d = distance(origin, shot);
    if (d > range + shot.radius + 10) continue;
    if (d > 14 && Math.cos(directionTo(origin, shot) - angle) < minCos) continue;
    cleaved++;
    sparks(run, shot.x, shot.y, canDeflect ? "#a8f8ff" : "#fff2c6", 7);
    if (canDeflect) {
      shot.enemy = false;
      shot.vx = -shot.vx * 1.45;
      shot.vy = -shot.vy * 1.45;
      shot.angle = Math.atan2(shot.vy, shot.vx);
      shot.damage = Math.max(24, Math.round((shot.damage || 12) * 1.7));
      shot.color = "#8ef6ff";
      shot.life = 1.65;
      shot.hit = new Map();
      effect(run, "ring", shot.x, shot.y, "#9ef6ff", {radius: 22, life: 0.22});
    } else {
      shot.life = 0;
      effect(run, "ring", shot.x, shot.y, "#fff0c4", {radius: 16, life: 0.16});
    }
  }
  if (cleaved > 0) {
    sound(run, "hit", {point: origin, source: "player", material: "metal", weapon: "sword", critical: canDeflect});
    if (typeof run.partnerToasts !== "undefined") {
      run.partnerToasts = run.partnerToasts || [];
      run.partnerToasts.push({
        x: origin.x, y: origin.y - 34,
        text: canDeflect ? (cleaved > 1 ? `弹反 ×${cleaved}！` : "弹反！") : "劈弹！",
        color: canDeflect ? "#8ef8ff" : "#ffe9a8",
        bornAt: run.time, life: 0.72
      });
    }
  }
  // Also cleave destructible props in melee arc!
  for (const prop of (run.room?.props || [])) {
    if (prop.hp <= 0) continue;
    const d = distance(origin, prop);
    if (d <= range + prop.r && (d < 18 || Math.cos(directionTo(origin, prop) - angle) >= minCos)) {
      damageRoomProp(run, prop, deflect ? 22 : 14, true);
    }
  }
  return cleaved;
}

function stepRoomProps(run, dt) {
  const props = run.room?.props;
  if (!props?.length) return;
  for (const prop of props) {
    if (prop.shake > 0) prop.shake = Math.max(0, prop.shake - dt);
    if (prop.flash > 0) prop.flash = Math.max(0, prop.flash - dt);
  }
}

function drawBattleDecals(ctx, run) {
  const decals = run.room?.decals;
  if (!decals?.length) return;
  ctx.save();
  for (const d of decals) {
    ctx.save();
    ctx.translate(Math.round(d.x), Math.round(d.y));
    ctx.rotate(d.angle || 0);
    if (d.kind === "scorch") {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, d.radius);
      g.addColorStop(0, "rgba(18,14,14,0.58)");
      g.addColorStop(0.65, "rgba(38,24,18,0.32)");
      g.addColorStop(1, "rgba(38,24,18,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, d.radius, d.radius * 0.68, 0, 0, TAU); ctx.fill();
    } else if (d.kind === "frost") {
      ctx.strokeStyle = "rgba(168,240,255,0.48)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const a = (TAU * i) / 6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * d.radius, Math.sin(a) * d.radius * 0.68); ctx.stroke();
      }
      ctx.fillStyle = "rgba(140,224,250,0.18)";
      ctx.beginPath(); ctx.ellipse(0, 0, d.radius * 0.78, d.radius * 0.52, 0, 0, TAU); ctx.fill();
    } else if (d.kind === "slash") {
      ctx.strokeStyle = "rgba(255,244,210,0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-d.radius, 0); ctx.lineTo(d.radius, 0); ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(20,16,22,0.34)";
      ctx.beginPath(); ctx.ellipse(0, 0, d.radius, d.radius * 0.55, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawRoomProp(ctx, prop, time, reducedMotion) {
  if (!prop || prop.hp <= 0) return;
  const spec = PROP_SPECS[prop.type];
  if (!spec) return;
  const wob = prop.shake > 0 && !reducedMotion ? Math.sin(time * 55) * prop.shake * 10 : 0;
  ctx.save();
  shadow(ctx, prop.x, prop.y + 8, prop.r * 0.95, 5.5);
  ctx.translate(Math.round(prop.x + wob), Math.round(prop.y));
  const flash = prop.flash > 0;
  if (spec.kind === "crate") {
    fill(ctx, spec.trim, -14, -20, 28, 26);
    fill(ctx, flash ? "#fff5dc" : spec.color, -12, -18, 24, 22);
    line(ctx, spec.trim, 2, -12, -18, 12, 4);
    line(ctx, spec.trim, 2, 12, -18, -12, 4);
    fill(ctx, "#d8a86a", -12, -18, 24, 3);
  } else {
    // Cylindrical pixel elemental barrel
    fill(ctx, spec.trim, -13, -22, 26, 28);
    fill(ctx, flash ? "#ffffff" : spec.color, -11, -20, 22, 24);
    fill(ctx, "#262830", -12, -15, 24, 3);
    fill(ctx, "#262830", -12, -3, 24, 3);
    // Top rim highlight
    ctx.fillStyle = flash ? "#ffffff" : "#f2efe4";
    ctx.beginPath(); ctx.ellipse(0, -20, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = spec.trim; ctx.lineWidth = 1.4; ctx.stroke();
    // Glowing hazard emblem
    circle(ctx, 0, -9, 4.2, "#fff5c8", spec.trim, 1);
  }
  // Tiny HP bar when damaged
  if (prop.hp < prop.maxHp) {
    fill(ctx, "rgba(12,16,20,0.8)", -13, -29, 26, 4);
    fill(ctx, spec.color, -12, -28, Math.round(24 * (prop.hp / prop.maxHp)), 2);
  }
  ctx.restore();
}

// ===== Stage 2: Dual-Weapon Mythic Fusion Procs (局内融合神武形态质变) =====
const FORGED_MYTHIC_WEAPONS = {
  sword:      {id: "forged_skyblade", name: "星穹双刃", color: "#8ef6ff", desc: "普攻向前发射双道穿透风刃，且普攻挥砍即可弹反敌方弹幕！"},
  greatsword: {id: "forged_pyroclaymore", name: "焚天裂地剑", color: "#ff9a5a", desc: "重击与每第2下普攻轰出三道扇形烈焰冲击波！"},
  polearm:    {id: "forged_thunderlance", name: "贯虹雷枪", color: "#cfa2ff", desc: "命中敌人自动引发3目标连锁雷电弹射！"},
  bow:        {id: "forged_starbow", name: "群星齐射弓", color: "#ffe58a", desc: "每次射击额外齐射2支穿透追踪星矢！"},
  catalyst:   {id: "forged_omnibook", name: "万象元素典", color: "#9ef0c8", desc: "每第3次攻击在目标处引爆随机元素新星核爆！"}
};

function triggerForgedWeaponProc(run, kind, hitEnemy = null) {
  const fw = run?.player?.forgedWeapon;
  if (!fw || run.mode !== "battle" || run.bossScene) return;
  const p = run.player;
  p.forgedCount = (p.forgedCount || 0) + 1;
  if (fw.id === "forged_skyblade" && (p.forgedCd || 0) <= run.time) {
    p.forgedCd = run.time + 0.34;
    for (const off of [-0.14, 0.14]) {
      bullet(run, p, p.angle + off, 520, 22, {color: "#8ef6ff", radius: 6, pierce: true, life: 0.72, projectile: "sword"});
    }
  } else if (fw.id === "forged_pyroclaymore" && (kind === "charged" || p.forgedCount % 2 === 0) && (p.forgedCd || 0) <= run.time) {
    p.forgedCd = run.time + 0.45;
    for (const off of [-0.28, 0, 0.28]) {
      bullet(run, p, p.angle + off, 430, 28, {color: "#ff9254", radius: 8, pierce: true, life: 0.65, splash: 42});
    }
    addBattleDecal(run, p.x + Math.cos(p.angle) * 48, p.y + Math.sin(p.angle) * 48, "scorch", "#ff9254", 24, p.angle);
  } else if (fw.id === "forged_thunderlance" && hitEnemy && (p.forgedCd || 0) <= run.time) {
    p.forgedCd = run.time + 0.55;
    if (typeof growthPulse === "function") growthPulse(run, hitEnemy, 3, 20, 195, null, "#cfa2ff");
  } else if (fw.id === "forged_starbow" && (p.forgedCd || 0) <= run.time) {
    p.forgedCd = run.time + 0.36;
    for (const off of [-0.22, 0.22]) {
      bullet(run, p, p.angle + off, 580, 20, {color: "#ffe58a", radius: 5, pierce: true, life: 0.9, projectile: "bow"});
    }
  } else if (fw.id === "forged_omnibook" && p.forgedCount % 3 === 0 && (p.forgedCd || 0) <= run.time) {
    p.forgedCd = run.time + 0.6;
    const center = hitEnemy || {x: p.x + Math.cos(p.angle) * 140, y: p.y + Math.sin(p.angle) * 140};
    const els = [["fire", "#ff8a62"], ["ice", "#8ef2ff"], ["lightning", "#cfa2ff"]];
    const [el, col] = els[p.forgedCount % els.length];
    effect(run, "burst", center.x, center.y, col, {radius: 96, life: 0.34});
    addBattleDecal(run, center.x, center.y, el === "ice" ? "frost" : "scorch", col, 32, Math.random() * TAU);
    for (const e of run.enemies) {
      if (e.hp > 0 && distance(center, e) <= 96 + e.radius) {
        damageEnemy(run, e, 30, true, center, false, {kind: "growth", source: "growth", element: el, noTalent: true, noRelic: true});
      }
    }
  }
}
