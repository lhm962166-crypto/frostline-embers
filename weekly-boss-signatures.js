"use strict";

// Bespoke interactive mechanics for all 15 Weekly Bosses (b01..b15),
// faithful to Genshin Impact's signature encounter puzzles & adapted for 2D action Roguelike play.

const WEEKLY_AZHDAHA_ELEMENTS = [
  {id: "火", color: "#ff724c"},
  {id: "水", color: "#5cd8ff"},
  {id: "冰", color: "#9eeeff"},
  {id: "雷", color: "#c98bff"}
];

function weeklyActiveBoss(run) {
  const sig = run.weeklySig;
  if (!sig) return null;
  const boss = run.enemies.find(e => e.id === sig.bossId && e.hp > 0);
  if (!boss) { run.weeklySig = null; return null; }
  return boss;
}

function initWeeklyBossSignature(run, boss) {
  const spec = ENEMIES[boss.kind];
  if (!spec?.weekly) return;
  const b = arenaBounds();
  const cx = (b.left + b.right) * .5, cy = (b.top + b.bottom) * .5;
  const sig = {
    kind: boss.kind, bossId: boss.id, timer: 4.5, auxTimer: 7.0,
    targets: [], zones: [], domes: [], waves: [],
    // Player-attached signature statuses
    temp: 0, tempMode: "cold",        // b11 Signora
    bond: 0, crimsonReady: false,     // b14 Arlecchino
    riptide: 0,                       // b13 Childe
    erosion: 0, erosionFuse: 0,       // b04 Eroded Primal Fire
    cutLeft: 0, cutRight: 0,          // b04 Permanent arena cuts
    decree: null, decreeLeft: 0, decreeViolated: false, decreeGaze: 0, // b12 Dottore
    pillars: [], moonDrop: 0,         // b12 Moonfall pillars
    energyCollected: 0,               // b10 Scaramouche
    oasisProgress: 0, oasisActive: false, // b01 Apep
    pocketRealm: false,               // b08 Narwhal
    hotPlatforms: [],                 // b03 Dvalin
    azhdahaEls: [],                   // b05 Azhdaha
    orbitActiveIdx: 0,                // b15 Matrix
    banner: "", bannerColor: spec.color
  };
  if (boss.kind === "b11") {
    sig.targets.push(
      {id: "eye-1", kind: "eye", label: "炎之眼", x: b.left + 88, y: b.top + 82, r: 22, hp: 38, maxHp: 38, color: "#ff7a45"},
      {id: "eye-2", kind: "eye", label: "炎之眼", x: b.right - 88, y: b.bottom - 82, r: 22, hp: 38, maxHp: 38, color: "#ff7a45"}
    );
  } else if (boss.kind === "b02") {
    for (let i = 0; i < 3; i++) {
      const px = cx + (i - 1) * 185, py = cy + (i % 2 ? -78 : 78);
      sig.targets.push({id: "pawn-" + i, kind: "pawn", label: "卒棋石像", x: px, y: py, r: 24, hp: 999, maxHp: 999, color: "#c99bff", baitable: true});
    }
  } else if (boss.kind === "b05") {
    const pick = [...WEEKLY_AZHDAHA_ELEMENTS].sort(() => Math.random() - .5);
    sig.azhdahaEls = [pick[0], pick[1]];
  } else if (boss.kind === "b15") {
    const pts = [[b.left + 95, b.top + 85], [b.right - 95, b.top + 85], [b.right - 95, b.bottom - 85], [b.left + 95, b.bottom - 85]];
    pts.forEach(([x, y], i) => sig.targets.push({
      id: "orbit-" + i, kind: "orbitNode", label: "星轨节点", x, y, r: 20, hp: 48, maxHp: 48, color: "#8ce4ff", idx: i
    }));
  } else if (boss.kind === "b03") {
    sig.zones.push(
      {kind: "updraft", x: b.left + (b.right - b.left) * .33, y: cy, r: 34, color: "#7ff5c8"},
      {kind: "updraft", x: b.left + (b.right - b.left) * .67, y: cy, r: 34, color: "#7ff5c8"}
    );
  }
  run.weeklySig = sig;
}

function onWeeklyBossPhase(run, boss) {
  const sig = run.weeklySig;
  if (!sig || sig.bossId !== boss.id) return;
  const b = arenaBounds();
  const cx = (b.left + b.right) * .5, cy = (b.top + b.bottom) * .5;
  const phase = boss.bossPhase || 1;
  if (sig.kind === "b11" && phase >= 2) {
    sig.tempMode = "heat";
    sig.temp = 0;
    sig.targets = [
      {id: "ice-eye-1", kind: "eye", label: "霜之眼", x: b.left + 92, y: b.bottom - 86, r: 22, hp: 42, maxHp: 42, color: "#8ae8ff"},
      {id: "ice-eye-2", kind: "eye", label: "霜之眼", x: b.right - 92, y: b.top + 86, r: 22, hp: 42, maxHp: 42, color: "#8ae8ff"}
    ];
    run.events.push({type: "message", text: "「女士」转入炎之魔女 · 击破【霜之眼】清空炽热！"});
  } else if (sig.kind === "b04") {
    if (phase === 2) {
      sig.cutLeft = 105;
      run.events.push({type: "message", text: "炎剑切地！左侧战场永久崩塌为深渊裂谷！"});
    } else if (phase >= 3) {
      sig.cutRight = 105;
      run.events.push({type: "message", text: "净世葬歌！右侧战场永久崩塌，活动空间收窄！"});
    }
    run.feel.shake = Math.max(run.feel.shake || 0, .35);
    run.feel.shakeStrength = Math.max(run.feel.shakeStrength || 0, 6);
  } else if (sig.kind === "b05" && sig.azhdahaEls.length >= 2) {
    const el = sig.azhdahaEls[Math.min(phase - 2, 1)];
    if (el) {
      ENEMIES.b05.color = el.color;
      ENEMIES.b05.auraElement = el.id;
      sig.waves.push({kind: "tremor", x: boss.x, y: boss.y, r: 30, maxR: 420, speed: 240, color: el.color, hit: false});
      run.events.push({type: "message", text: `若陀龙王汲取【${el.id}元素】· 闪避跃过地脉震波！`});
    }
  } else if (sig.kind === "b01" && phase === 2) {
    sig.oasisActive = true;
    sig.oasisProgress = 0;
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + .4;
      sig.targets.push({
        id: "spore-" + i, kind: "spore", label: "增殖孢兽",
        x: clamp(cx + Math.cos(a) * 185, b.left + 45, b.right - 45),
        y: clamp(cy + Math.sin(a) * 120, b.top + 45, b.bottom - 45),
        r: 20, hp: 55, maxHp: 55, color: "#a4f06c"
      });
    }
    run.events.push({type: "message", text: "守护绿洲之心 · 清除 4 只增殖孢兽反伤草龙！"});
  } else if (sig.kind === "b08" && phase === 2) {
    sig.pocketRealm = true;
    sig.targets = [{
      id: "shadow-knight", kind: "shadowKnight", label: "极恶黑影骑士",
      x: cx, y: cy - 30, r: 28, hp: 135, maxHp: 135, color: "#b578ff", cd: 1.4
    }];
    run.events.push({type: "message", text: "吞入鲸腹异界 · 击败【极恶黑影骑士】撕裂星渊！"});
  } else if (sig.kind === "b03" && phase >= 2) {
    sig.hotPlatforms = phase === 2 ? [0] : [0, 2];
    run.events.push({type: "message", text: "终天闭幕曲 · 踩踏青色风场规避裂纹灼烧台！"});
  }
}

function weeklyBossDamageTrue(run, boss, ratio, msg, color = "#ffe28a") {
  const dmg = Math.max(18, Math.round(boss.maxHp * ratio));
  boss.hp = Math.max(1, boss.hp - dmg);
  boss.mobStagger = Math.max(boss.mobStagger || 0, 2.2);
  boss.mobWeakUntil = Math.max(boss.mobWeakUntil || 0, run.time + 2.6);
  boss.mobAttack = null;
  boss.wait = Math.max(boss.wait || 0, 2.4);
  effect(run, "boss-crash", boss.x, boss.y, color, {radius: boss.radius + 44, angle: boss.angle || 0, life: .62});
  sparks(run, boss.x, boss.y, color, 28);
  addDamageNumber(run, boss, dmg, {source: "player", crit: true});
  run.feel.stop = Math.max(run.feel.stop || 0, .09);
  run.feel.shake = Math.max(run.feel.shake || 0, .28);
  run.feel.shakeStrength = Math.max(run.feel.shakeStrength || 0, 5.2);
  if (msg) run.events.push({type: "message", text: msg});
}

function weeklyBossMoveModifier(run, input) {
  const sig = run.weeklySig;
  if (!sig || sig.kind !== "b12" || sig.decree !== "恒月" || sig.decreeLeft <= 0) return input;
  return {...input, x: -input.x, y: -input.y};
}

function weeklyBossInsideDome(run, point) {
  const sig = run.weeklySig;
  if (!sig?.domes?.length) return false;
  return sig.domes.some(d => distance(point, d) <= d.r + (point.radius || 0) * .5);
}

function onWeeklyBossPlayerHeal(run, amount) {
  const sig = run.weeklySig;
  if (!sig || sig.kind !== "b14" || sig.bond <= 0 || amount <= 0) return;
  sig.bond = Math.max(0, sig.bond - amount * 4.5);
  if (sig.bond <= 0 && !sig.crimsonReady) {
    sig.crimsonReady = true;
    effect(run, "burst", run.player.x, run.player.y, "#ff3852", {radius: 44, life: .4});
    run.events.push({type: "message", text: "治疗清除生命之契！获得【血汐冲击】——下次命中重创仆人！"});
  }
}

function onWeeklyBossDash(run) {
  const sig = run.weeklySig;
  if (!sig) return;
  const p = run.player;
  if (sig.kind === "b04" && sig.erosion > 0) {
    sig.erosion = 0;
    sig.erosionFuse = 0;
    sparks(run, p.x, p.y, "#9fffe0", 10);
    run.events.push({type: "message", text: "闪避净化【蚀破】层数！"});
  }
  if (sig.kind === "b12" && sig.decree === "霜月" && sig.decreeLeft > 0 && (sig.decreeGrace || 0) <= 0) {
    sig.decreeViolated = true;
    hurtPlayer(run, 12, {kind: "b12", element: "冰", label: "霜月律令惩罚", tip: "霜月期间禁止冲刺，请慢步走位"});
    sparks(run, p.x, p.y, "#9be8ff", 16);
  }
}

function onWeeklyBossPlayerHurt(run, value, hitInfo) {
  const sig = run.weeklySig;
  const boss = weeklyActiveBoss(run);
  if (!sig || !boss) return value;
  const p = run.player;
  let mult = 1;
  if (sig.kind === "b13") {
    if (sig.riptide > 0) {
      mult = 1.45;
      effect(run, "burst", p.x, p.y, "#52d9ff", {radius: 42, life: .35});
    }
    sig.riptide = 8.0;
  } else if (sig.kind === "b14") {
    if (sig.bond > 0) mult = 1.35;
    sig.bond = Math.min(100, sig.bond + 38);
  } else if (sig.kind === "b04") {
    sig.erosion = Math.min(5, sig.erosion + 1);
    sig.erosionFuse = 1.75;
  } else if (sig.kind === "b11") {
    sig.temp = Math.min(100, sig.temp + 16);
  }
  return value * mult;
}

function onWeeklyBossHitEnemy(run, enemy, dealt, origin) {
  const sig = run.weeklySig;
  if (!sig) return 1;
  const boss = weeklyActiveBoss(run);
  if (!boss) return 1;
  let bonusMult = 1;
  // b14 Arlecchino: Blood-Debt Directive (血汐冲击) counterattack!
  if (sig.kind === "b14" && enemy.id === boss.id && sig.crimsonReady) {
    sig.crimsonReady = false;
    weeklyBossDamageTrue(run, boss, .10, "血汐冲击！重创「仆人」并强行打断！", "#ff3b52");
  }
  // b03 Dvalin: exposed purple blood-clot weakpoint (2.0x) when staggered!
  if (sig.kind === "b03" && enemy.id === boss.id && (boss.mobStagger > 0 || boss.mobWeakUntil > run.time)) {
    bonusMult = 1.65;
  }
  // Check if attack origin/impact also hits any weekly interactive target near player/enemy.
  const hitPoint = origin || enemy;
  for (let i = sig.targets.length - 1; i >= 0; i--) {
    const t = sig.targets[i];
    if (t.baitable) continue;
    if (distance(hitPoint, t) <= t.r + 58 || distance(run.player, t) <= t.r + 54) {
      damageWeeklyTarget(run, boss, sig, i, Math.max(18, dealt * .75));
    }
  }
  return bonusMult;
}

function damageWeeklyTarget(run, boss, sig, idx, dmg) {
  const t = sig.targets[idx];
  if (!t) return;
  t.hp -= dmg;
  sparks(run, t.x, t.y, t.color, 6);
  if (t.hp > 0) return;
  sig.targets.splice(idx, 1);
  effect(run, "burst", t.x, t.y, t.color, {radius: 46, life: .42});
  if (t.kind === "eye") {
    sig.temp = 0;
    run.hazards = run.hazards.filter(h => distance(h, t) > 150);
    run.events.push({type: "message", text: `击碎【${t.label}】！温度清零并净化周边地面！`});
  } else if (t.kind === "shogunClone") {
    if (t.isTrue) {
      sig.targets = sig.targets.filter(x => x.kind !== "shogunClone");
      weeklyBossDamageTrue(run, boss, .08, "识破 X 斩真身！雷电将军陷入瘫痪！", "#d89eff");
    } else {
      hurtPlayer(run, 10, {kind: "b06", element: "雷", label: "幻影反噬", tip: "观察并击打劈出十字 X 斩的真身"});
    }
  } else if (t.kind === "raidenOrb") {
    sig.domes.push({x: t.x, y: t.y, r: 78, life: 4.2, maxLife: 4.2, color: "#ffe28a", label: "护罩 · 免疫无想一刀"});
    run.events.push({type: "message", text: "雷之结界球展开！速入金色护罩躲避无想一刀！"});
  } else if (t.kind === "turret") {
    if (!sig.targets.some(x => x.kind === "turret")) {
      weeklyBossDamageTrue(run, boss, .11, "全部灭度机击毁！正机之神坠地瘫痪！", "#9ef78a");
    }
  } else if (t.kind === "spore") {
    sig.oasisProgress = Math.min(100, sig.oasisProgress + 25);
    if (sig.oasisProgress >= 100 && sig.oasisActive) {
      sig.oasisActive = false;
      healCharacter(run, 12, "oasis");
      weeklyBossDamageTrue(run, boss, .12, "绿洲之心苏醒！净化反伤草龙并回复生命！", "#9bf272");
    }
  } else if (t.kind === "vortex") {
    weeklyBossDamageTrue(run, boss, .08, "击破星渊涡眼！吞星之鲸露出破绽！", "#a685ff");
  } else if (t.kind === "shadowKnight") {
    sig.pocketRealm = false;
    weeklyBossDamageTrue(run, boss, .12, "击溃极恶黑影骑士！鲸腹异界碎裂，巨鲸瘫痪！", "#9ce4ff");
  } else if (t.kind === "dottoreClone") {
    weeklyBossDamageTrue(run, boss, .08, "击破多托雷切片！连锁真伤反噬本体！", "#c78cff");
  } else if (t.kind === "orbitNode") {
    weeklyBossDamageTrue(run, boss, .09, "星轨节点过载反转！激光反噬矩阵核心！", "#8ce4ff");
    t.hp = t.maxHp;
    sig.targets.push(t);
    sig.orbitActiveIdx = (sig.orbitActiveIdx + 1) % 4;
  }
}

function stepWeeklyBossSignature(run, dt) {
  const sig = run.weeklySig;
  const boss = weeklyActiveBoss(run);
  if (!sig || !boss || run.bossScene) return;
  const p = run.player;
  const b = arenaBounds();
  const cx = (b.left + b.right) * .5, cy = (b.top + b.bottom) * .5;
  const phase = boss.bossPhase || 1;
  sig.timer -= dt;
  sig.auxTimer -= dt;

  // Allow player shots to damage interactive weekly targets!
  for (const shot of run.shots) {
    if (shot.enemy || shot.life <= 0) continue;
    for (let i = sig.targets.length - 1; i >= 0; i--) {
      const t = sig.targets[i];
      if (t.baitable || t.pickup) continue;
      if (distance(shot, t) <= t.r + (shot.radius || 5)) {
        shot.life = 0;
        damageWeeklyTarget(run, boss, sig, i, shot.damage || 16);
        break;
      }
    }
  }

  // Update domes & waves
  for (let i = sig.domes.length - 1; i >= 0; i--) {
    sig.domes[i].life -= dt;
    if (sig.domes[i].life <= 0) sig.domes.splice(i, 1);
  }
  for (let i = sig.waves.length - 1; i >= 0; i--) {
    const w = sig.waves[i];
    w.r += w.speed * dt;
    if (!w.hit && Math.abs(distance(p, w) - w.r) < 16 && p.dashLeft <= 0) {
      w.hit = true;
      hurtPlayer(run, 14, {kind: sig.kind, element: "岩", label: "地脉震波", tip: "按 Space 闪避跃过扩散震波"});
    }
    if (w.r >= w.maxR) sig.waves.splice(i, 1);
  }

  // 1. b11 Signora: Temperature meter + Eye cooling/respawn
  if (sig.kind === "b11") {
    const nearEye = sig.targets.some(t => t.kind === "eye" && distance(p, t) < 78);
    sig.temp = clamp(sig.temp + (nearEye ? -24 : 7.5) * dt, 0, 100);
    if (sig.temp >= 100) {
      sig.auxTimer -= dt * 2;
      if (sig.auxTimer <= 0) {
        sig.auxTimer = 1.6;
        hurtPlayer(run, 8, {kind: "b11", element: sig.tempMode === "cold" ? "冰" : "火", label: sig.tempMode === "cold" ? "严寒失温" : "炽热灼烧"});
      }
    }
    if (sig.timer <= 0 && sig.targets.filter(t => t.kind === "eye").length < 2) {
      sig.timer = 11;
      const isCold = sig.tempMode === "cold";
      sig.targets.push({
        id: "eye-" + Math.round(run.time), kind: "eye", label: isCold ? "炎之眼" : "霜之眼",
        x: Math.random() < .5 ? b.left + 92 : b.right - 92, y: Math.random() < .5 ? b.top + 86 : b.bottom - 86,
        r: 22, hp: 38, maxHp: 38, color: isCold ? "#ff7a45" : "#8ae8ff"
      });
    }
  }

  // 2. b14 Arlecchino: Bond of Life + Cleansing Blood Dew -> Crimson Tide Counter!
  if (sig.kind === "b14") {
    if (sig.bond > 0) {
      if (sig.auxTimer <= 0) {
        sig.auxTimer = 1.5;
        p.hp = Math.max(1, p.hp - 2);
      }
    }
    if (sig.timer <= 0 && sig.targets.length < 2) {
      sig.timer = 7.5;
      sig.targets.push({
        id: "dew-" + Math.round(run.time), kind: "dew", label: "净血泉露", pickup: true,
        x: clamp(cx + (Math.random() - .5) * 460, b.left + 60, b.right - 60),
        y: clamp(cy + (Math.random() - .5) * 240, b.top + 60, b.bottom - 60),
        r: 18, hp: 1, maxHp: 1, color: "#ff5c78"
      });
    }
    for (let i = sig.targets.length - 1; i >= 0; i--) {
      const t = sig.targets[i];
      if (t.pickup && distance(p, t) < p.radius + t.r + 8) {
        sig.targets.splice(i, 1);
        healCharacter(run, 10, "blood-dew");
        if (sig.bond > 0) {
          sig.bond = 0;
          sig.crimsonReady = true;
          effect(run, "burst", p.x, p.y, "#ff3852", {radius: 44, life: .4});
          run.events.push({type: "message", text: "生命之契已清除！获得【血汐冲击】——下次命中重创仆人！"});
        }
      }
    }
  }

  // 3. b13 Childe: Riptide edge cleanse + Phase 3 Giant Narwhal leap
  if (sig.kind === "b13") {
    if (sig.riptide > 0) {
      sig.riptide = Math.max(0, sig.riptide - dt);
      if (p.x <= b.left + 32 || p.x >= b.right - 32) {
        sig.riptide = 0;
        p.dash = 0;
        effect(run, "burst", p.x, p.y, "#78f0ff", {radius: 42, life: .38});
        run.events.push({type: "message", text: "贴边净化【断流】标记！闪避冷却已重置！"});
      }
    }
    if (phase >= 3 && sig.timer <= 0) {
      sig.timer = 11.5;
      hazard(run, {x: p.x, y: p.y, kind: "circle", radius: 96, tell: 1.35, duration: .35, damage: 24, color: "#4ac8ff", source: boss.id});
      run.events.push({type: "message", text: "「公子」召唤巨鲸砸地！速离超大水渊预警区！"});
    }
  }

  // 4. b06 Raiden Shogun: 4 Clones (1 True X-Slash) + Musou Protective Orb
  if (sig.kind === "b06" && phase >= 2 && sig.timer <= 0) {
    sig.timer = 13.5;
    if (phase === 2) {
      const corners = [[b.left + 115, b.top + 95], [b.right - 115, b.top + 95], [b.left + 115, b.bottom - 95], [b.right - 115, b.bottom - 95]];
      const trueIdx = Math.floor(Math.random() * 4);
      sig.targets = corners.map(([x, y], i) => ({
        id: "clone-" + i, kind: "shogunClone", label: i === trueIdx ? "雷影(X斩真身)" : "雷影分身",
        x, y, r: 24, hp: 32, maxHp: 32, color: "#c98bff", isTrue: i === trueIdx
      }));
      run.events.push({type: "message", text: "四影辨真！击破劈出【十字 X 斩】的真身使其瘫痪！"});
    } else {
      sig.targets = [{id: "raiden-orb", kind: "raidenOrb", label: "雷之结界球", x: cx, y: cy, r: 24, hp: 40, maxHp: 40, color: "#ffe28a"}];
      run.events.push({type: "message", text: "梦想之一太刀蓄力！速打【雷之结界球】展开护罩！"});
    }
  }

  // 5. b12 Dottore: Three Moons Decree + Moonfall Pillars
  if (sig.kind === "b12") {
    if (sig.decreeGrace > 0) sig.decreeGrace = Math.max(0, sig.decreeGrace - dt);
    if (sig.decreeLeft > 0) {
      sig.decreeLeft -= dt;
      if (sig.decree === "虹月" && (sig.decreeGrace || 0) <= 0) {
        const toBoss = directionTo(p, boss);
        const diff = Math.abs(Math.atan2(Math.sin(p.angle - toBoss), Math.cos(p.angle - toBoss)));
        if (diff < .58) {
          sig.decreeGaze += dt;
          if (sig.decreeGaze > .62) {
            sig.decreeGaze = 0;
            sig.decreeViolated = true;
            hurtPlayer(run, 12, {kind: "b12", element: "雷", label: "虹月凝视惩罚", tip: "虹月律令期间请背对或侧对博士"});
          }
        } else sig.decreeGaze = Math.max(0, sig.decreeGaze - dt * 2);
      }
      if (sig.decreeLeft <= 0) {
        if (!sig.decreeViolated) {
          weeklyBossDamageTrue(run, boss, .08, `成功遵守【${sig.decree}】律令！月力反噬博士！`, "#b8c8ff");
        }
        sig.decree = null;
      }
    } else if (sig.timer <= 0) {
      sig.timer = 13.0;
      const list = ["恒月", "虹月", "霜月"];
      sig.decree = list[Math.floor(Math.random() * 3)];
      sig.decreeLeft = 6.0;
      sig.decreeGrace = .75;
      sig.decreeViolated = false;
      sig.decreeGaze = 0;
      const tips = {恒月: "移动方向反转！", 虹月: "禁止正面朝向博士！", 霜月: "禁止按 Space 冲刺！"};
      run.events.push({type: "message", text: `三月律令·【${sig.decree}】：${tips[sig.decree]}（撑过6秒反制）`});
    }
    if (phase >= 2 && sig.auxTimer <= 0) {
      sig.auxTimer = 14;
      sig.pillars = [{x: cx - 150, y: cy, r: 28}, {x: cx + 150, y: cy, r: 28}];
      sig.moonDrop = 3.2;
      run.events.push({type: "message", text: "月陨冲击！速躲至【古月石柱】旁阴影护区！"});
    }
    if (sig.moonDrop > 0) {
      sig.moonDrop -= dt;
      if (sig.moonDrop <= 0) {
        const safe = sig.pillars.some(pl => distance(p, pl) < 76);
        if (!safe) hurtPlayer(run, 24, {kind: "b12", element: "雷", label: "月陨冲击"});
        effect(run, "boss-crash", cx, cy, "#b8c8ff", {radius: 260, life: .55});
        run.feel.shake = Math.max(run.feel.shake || 0, .3);
        sig.pillars = [];
      }
    }
  }

  // 6. b02 Chess Gate: Bait Boss rush into Pawn statues!
  if (sig.kind === "b02") {
    for (let i = sig.targets.length - 1; i >= 0; i--) {
      const pawn = sig.targets[i];
      if (pawn.kind === "pawn" && distance(boss, pawn) < boss.radius + pawn.r + 12
        && (boss.mobAttack?.style?.shape === "rush" || boss.mobDash)) {
        sig.targets.splice(i, 1);
        weeklyBossDamageTrue(run, boss, .10, "引车撞卒成功！王棋护盾碎裂并陷入瘫痪！", "#d8b0ff");
      }
    }
    if (sig.timer <= 0 && sig.targets.length < 2) {
      sig.timer = 11;
      sig.targets.push({
        id: "pawn-" + Math.round(run.time), kind: "pawn", label: "卒棋石像", baitable: true,
        x: clamp(cx + (Math.random() - .5) * 340, b.left + 80, b.right - 80),
        y: clamp(cy + (Math.random() - .5) * 180, b.top + 80, b.bottom - 80),
        r: 24, hp: 999, maxHp: 999, color: "#c99bff"
      });
    }
  }

  // 7. b04 Eroded Primal Fire: Erosion fuse + Permanent Lava Chasms
  if (sig.kind === "b04") {
    if (sig.erosion > 0) {
      sig.erosionFuse -= dt;
      if (sig.erosionFuse <= 0) {
        const trueDmg = sig.erosion * 3;
        sig.erosion = 0;
        p.hp = Math.max(1, p.hp - trueDmg);
        addDamageNumber(run, p, trueDmg, {source: "incoming"});
        effect(run, "burst", p.x, p.y, "#ff4d2e", {radius: 36, life: .35});
      }
    }
    if ((sig.cutLeft > 0 && p.x < b.left + sig.cutLeft) || (sig.cutRight > 0 && p.x > b.right - sig.cutRight)) {
      if (sig.auxTimer <= 0) {
        sig.auxTimer = .85;
        hurtPlayer(run, 10, {kind: "b04", element: "火", label: "深渊裂谷灼烧"});
      }
    }
  }

  // 8. b10 Scaramouche: Akasha Energy Blocks + Phase 3 Nirvana Engines
  if (sig.kind === "b10") {
    if (sig.timer <= 0 && sig.targets.filter(t => t.kind === "energy").length < 2) {
      sig.timer = 6.2;
      sig.targets.push({
        id: "en-" + Math.round(run.time), kind: "energy", label: "虚空能量块", pickup: true,
        x: clamp(cx + (Math.random() - .5) * 460, b.left + 65, b.right - 65),
        y: clamp(cy + (Math.random() - .5) * 230, b.top + 65, b.bottom - 65),
        r: 17, hp: 1, maxHp: 1, color: "#8df79b"
      });
    }
    for (let i = sig.targets.length - 1; i >= 0; i--) {
      const t = sig.targets[i];
      if (t.kind === "energy" && distance(p, t) < p.radius + t.r + 8) {
        sig.targets.splice(i, 1);
        sig.energyCollected++;
        sparks(run, p.x, p.y, "#8df79b", 10);
        if (sig.energyCollected >= 3) {
          sig.energyCollected = 0;
          effect(run, "boss-core-beam", p.x, p.y, "#8df79b", {toX: boss.x, toY: boss.y, width: 16, life: .45});
          weeklyBossDamageTrue(run, boss, .10, "新·阿卡莎终端激光发射！轰碎正机之神护盾！", "#8df79b");
        }
      }
    }
    if (phase >= 3 && sig.auxTimer <= 0 && !sig.targets.some(t => t.kind === "turret")) {
      sig.auxTimer = 16;
      for (let i = 0; i < 3; i++) {
        sig.targets.push({
          id: "turret-" + i, kind: "turret", label: "灭度机",
          x: cx + (i - 1) * 185, y: b.top + 105, r: 22, hp: 45, maxHp: 45, color: "#c98bff"
        });
      }
      run.events.push({type: "message", text: "刹那生灭！限时击毁 3 座【灭度机】击落正机之神！"});
    }
  }

  // 9. b01 Apep: Phase 3 Emerald Protective Dome
  if (sig.kind === "b01" && phase >= 3 && sig.timer <= 0) {
    sig.timer = 13;
    const dx = clamp(cx + (Math.random() - .5) * 260, b.left + 90, b.right - 90);
    const dy = clamp(cy + (Math.random() - .5) * 140, b.top + 90, b.bottom - 90);
    sig.domes.push({x: dx, y: dy, r: 78, life: 4.0, maxLife: 4.0, color: "#80f58c", label: "翡翠守护之罩"});
    run.events.push({type: "message", text: "末日余波降临！速入【翡翠守护之罩】避险！"});
  }

  // 10. b08 Narwhal: Vortex Eye + Pocket Realm Shadow Knight
  if (sig.kind === "b08") {
    if (phase === 1 && sig.timer <= 0 && !sig.targets.some(t => t.kind === "vortex")) {
      sig.timer = 10.5;
      sig.targets.push({
        id: "vortex", kind: "vortex", label: "星渊涡眼",
        x: clamp(cx + (Math.random() - .5) * 320, b.left + 80, b.right - 80),
        y: clamp(cy + (Math.random() - .5) * 180, b.top + 80, b.bottom - 80),
        r: 25, hp: 52, maxHp: 52, color: "#9c70ff"
      });
    }
    const knight = sig.targets.find(t => t.kind === "shadowKnight");
    if (knight) {
      const a = directionTo(knight, p);
      knight.x += Math.cos(a) * 105 * dt;
      knight.y += Math.sin(a) * 105 * dt;
      knight.cd -= dt;
      if (knight.cd <= 0 && distance(knight, p) < 120) {
        knight.cd = 1.65;
        effect(run, "burst", knight.x, knight.y, "#c28bff", {radius: 68, life: .35});
        if (distance(knight, p) < 70) hurtPlayer(run, 14, {kind: "b08", element: "雷", label: "极恶黑影斩"});
      }
    }
  }

  // 11. b03 Dvalin: Burning Platforms + Wind Updraft Launch
  if (sig.kind === "b03") {
    const third = (b.right - b.left) / 3;
    const platIdx = clamp(Math.floor((p.x - b.left) / third), 0, 2);
    if (sig.hotPlatforms.includes(platIdx) && sig.auxTimer <= 0) {
      sig.auxTimer = 1.1;
      hurtPlayer(run, 7, {kind: "b03", element: "风", label: "裂纹青炎灼烧", tip: "踩踏风场滑翔至安全风台"});
    }
    for (const z of sig.zones) {
      if (z.kind === "updraft" && distance(p, z) < z.r + p.radius) {
        p.vx += (p.x < cx ? 260 : -260) * dt * 6;
        p.dash = Math.min(p.dash, .1);
      }
    }
  }

  // 12. b09 Andrius: Phantom Frost-Wolf Cross-Hunt
  if (sig.kind === "b09" && phase >= 2 && sig.timer <= 0) {
    sig.timer = 10.5;
    for (let i = 0; i < 2; i++) {
      const fromX = i === 0 ? b.left + 30 : b.right - 30;
      const fromY = clamp(p.y + (i ? -65 : 65), b.top + 50, b.bottom - 50);
      const ang = directionTo({x: fromX, y: fromY}, p);
      bullet(run, {x: fromX, y: fromY}, ang, 310, 15, {enemy: true, life: 2.2, radius: 12, color: "#9ceeff", mobShot: "ice"});
    }
    run.events.push({type: "message", text: "风雪狼影交叉扑袭！注意侧翼双影！"});
  }

  // 13. b07 Dottore Clone: Linked Clones
  if (sig.kind === "b07" && phase >= 2 && sig.timer <= 0 && !sig.targets.some(t => t.kind === "dottoreClone")) {
    sig.timer = 13.5;
    for (const s of [-1, 1]) {
      sig.targets.push({
        id: "dclone-" + s, kind: "dottoreClone", label: "切片投影",
        x: cx + s * 195, y: cy + s * 65, r: 23, hp: 55, maxHp: 55, color: "#c98bff"
      });
    }
    run.events.push({type: "message", text: "切片投影展开！击碎切片可引发连锁真伤反噬！"});
  }
}

function drawWeeklyBossSignatureGround(ctx, run, reducedMotion) {
  const sig = run.weeklySig;
  const boss = weeklyActiveBoss(run);
  if (!sig || !boss) return;
  const b = arenaBounds();
  const w = b.right - b.left, h = b.bottom - b.top;

  // b03 Dvalin burning platforms + wind updrafts
  if (sig.kind === "b03") {
    const third = w / 3;
    for (const idx of sig.hotPlatforms) {
      fill(ctx, "#3af0d222", b.left + idx * third, b.top, third, h);
      for (let i = 0; i < 5; i++) {
        const y = b.top + 45 + i * (h / 5);
        line(ctx, "#66ffe866", 2, b.left + idx * third + 16, y, b.left + (idx + 1) * third - 16, y + 18);
      }
    }
    for (const z of sig.zones) {
      circle(ctx, z.x, z.y, z.r, "#7ff5c828", "#9effdbcc", 2.4);
      sceneLabel(ctx, "风场", z.x, z.y + 4, "#c9ffeb", 10);
    }
  }
  // b04 Eroded Primal Fire permanent lava chasms
  if (sig.kind === "b04") {
    if (sig.cutLeft > 0) {
      fill(ctx, "#3d0b08cc", b.left, b.top, sig.cutLeft, h);
      line(ctx, "#ff683b", 3.5, b.left + sig.cutLeft, b.top, b.left + sig.cutLeft, b.bottom);
    }
    if (sig.cutRight > 0) {
      fill(ctx, "#3d0b08cc", b.right - sig.cutRight, b.top, sig.cutRight, h);
      line(ctx, "#ff683b", 3.5, b.right - sig.cutRight, b.top, b.right - sig.cutRight, b.bottom);
    }
  }
  // b13 Childe edge cleanse barriers
  if (sig.kind === "b13" && sig.riptide > 0) {
    fill(ctx, "#5ee8ff33", b.left, b.top, 28, h);
    fill(ctx, "#5ee8ff33", b.right - 28, b.top, 28, h);
    line(ctx, "#a8f7ff", 3, b.left + 28, b.top, b.left + 28, b.bottom);
    line(ctx, "#a8f7ff", 3, b.right - 28, b.top, b.right - 28, b.bottom);
  }
  // b05 Azhdaha expanding earth tremor rings
  for (const wave of sig.waves) {
    circle(ctx, wave.x, wave.y, wave.r, null, wave.color, 6);
    circle(ctx, wave.x, wave.y, wave.r, null, "#fff4d0", 2);
  }
  // b12 Moonfall pillars & shadow safe zones
  for (const pl of sig.pillars) {
    circle(ctx, pl.x, pl.y, 76, "#78e8ff28", "#9ef2ffcc", 2);
    poly(ctx, "#364463", [[pl.x-16,pl.y+12],[pl.x-12,pl.y-24],[pl.x+12,pl.y-24],[pl.x+16,pl.y+12]], "#c9ddff", 2);
    sceneLabel(ctx, `躲避区 ${sig.moonDrop.toFixed(1)}s`, pl.x, pl.y + 32, "#d8f4ff", 10);
  }
  // b15 Star-Orbit laser web
  if (sig.kind === "b15" && sig.targets.length >= 2) {
    for (let i = 0; i < sig.targets.length; i++) {
      const a = sig.targets[i], n = sig.targets[(i + 1) % sig.targets.length];
      line(ctx, i === sig.orbitActiveIdx ? "#ffe28a" : "#70c8ff66", i === sig.orbitActiveIdx ? 3 : 1.5, a.x, a.y, n.x, n.y);
    }
  }
  // Protective domes (Raiden / Apep)
  for (const d of sig.domes) {
    circle(ctx, d.x, d.y, d.r, d.color + "30", d.color, 3);
    sceneLabel(ctx, d.label, d.x, d.y - d.r - 10, "#fff8d8", 10);
  }
  // Interactive weekly targets (eyes, pawns, clones, orbs, turrets, spores, vortex, shadow knight, orbit nodes)
  for (const t of sig.targets) {
    const activeOrbit = t.kind === "orbitNode" && t.idx === sig.orbitActiveIdx;
    const c = activeOrbit ? "#ffe28a" : t.color;
    glow(ctx, c + "55", t.x, t.y, t.r * 1.9);
    if (t.kind === "shogunClone" && t.isTrue) {
      line(ctx, "#fff6d6", 3, t.x - 22, t.y - 22, t.x + 22, t.y + 22);
      line(ctx, "#fff6d6", 3, t.x + 22, t.y - 22, t.x - 22, t.y + 22);
    }
    circle(ctx, t.x, t.y, t.r, c + "44", c, 2.5);
    poly(ctx, c, [[t.x, t.y - t.r * .65], [t.x + t.r * .6, t.y], [t.x, t.y + t.r * .65], [t.x - t.r * .6, t.y]], "#171222", 1.8);
    sceneLabel(ctx, t.label, t.x, t.y - t.r - 10, "#fff6db", 10);
    if (!t.baitable && !t.pickup && t.hp < t.maxHp) {
      fill(ctx, "#1b1624", t.x - 18, t.y + t.r + 4, 36, 4);
      fill(ctx, c, t.x - 17, t.y + t.r + 5, 34 * clamp(t.hp / t.maxHp, 0, 1), 2);
    }
  }
}

function drawWeeklyBossSignatureOverlay(ctx, run, reducedMotion) {
  const sig = run.weeklySig;
  const boss = weeklyActiveBoss(run);
  if (!sig || !boss) return;
  const p = run.player;
  const w = FIELD.width, h = FIELD.height;

  // b08 Pocket Realm deep cosmic vignette
  if (sig.pocketRealm) {
    fill(ctx, "#19083048", 0, 0, w, h);
  }
  // b12 Decree top banner & moon tint
  if (sig.decree && sig.decreeLeft > 0) {
    const dColor = sig.decree === "恒月" ? "#9ab5ff" : sig.decree === "虹月" ? "#ff6884" : "#9ceeff";
    fill(ctx, "#111629e6", w * .5 - 170, FIELD.top + 8, 340, 26);
    line(ctx, dColor, 2, w * .5 - 170, FIELD.top + 34, w * .5 + 170, FIELD.top + 34);
    const rule = sig.decree === "恒月" ? "方向键反转" : sig.decree === "虹月" ? "禁止面向博士" : "禁止 Space 冲刺";
    sceneLabel(ctx, `☾ 三月律令·【${sig.decree}】${rule} (${sig.decreeLeft.toFixed(1)}s)`, w * .5, FIELD.top + 22, dColor, 11);
  }
  // b10 Scaramouche Akasha energy pips
  if (sig.kind === "b10" && sig.energyCollected > 0) {
    sceneLabel(ctx, `虚空终端充能 ${sig.energyCollected}/3`, p.x, p.y - 44, "#9effa8", 10);
  }
  // Player overhead signature meters
  if (sig.kind === "b11" && sig.temp > 2) {
    const col = sig.tempMode === "cold" ? "#7ae4ff" : "#ff6d3b";
    fill(ctx, "#181d29e0", p.x - 24, p.y - 44, 48, 6);
    fill(ctx, col, p.x - 23, p.y - 43, 46 * (sig.temp / 100), 4);
    sceneLabel(ctx, sig.tempMode === "cold" ? "严寒" : "炽热", p.x, p.y - 51, col, 9);
  }
  if (sig.kind === "b14") {
    if (sig.bond > 0) {
      fill(ctx, "#1a080ee6", p.x - 24, p.y - 44, 48, 6);
      fill(ctx, "#ff334d", p.x - 23, p.y - 43, 46 * (sig.bond / 100), 4);
      sceneLabel(ctx, "生命之契", p.x, p.y - 51, "#ff6b7f", 9);
    } else if (sig.crimsonReady) {
      circle(ctx, p.x, p.y - 8, p.radius + 11, null, "#ff3852", 2.2);
      sceneLabel(ctx, "✦ 血汐冲击就绪", p.x, p.y - 46, "#ff8ca0", 10);
    }
  }
  if (sig.kind === "b13" && sig.riptide > 0) {
    circle(ctx, p.x, p.y - 6, p.radius + 10, null, "#5ce8ff", 2);
    sceneLabel(ctx, `断流 ${sig.riptide.toFixed(1)}s · 贴边净化`, p.x, p.y - 46, "#8cf2ff", 10);
  }
  if (sig.kind === "b04" && sig.erosion > 0) {
    sceneLabel(ctx, `蚀破 ×${sig.erosion} (${sig.erosionFuse.toFixed(1)}s 闪避净化)`, p.x, p.y - 46, "#ff7d52", 10);
  }
  if (sig.kind === "b03" && (boss.mobStagger > 0 || boss.mobWeakUntil > run.time)) {
    glow(ctx, "#d88cff88", boss.x, boss.y - boss.radius * 1.1, 26);
    sceneLabel(ctx, "✦ 紫晶血栓暴露 (伤害大幅提升)", boss.x, boss.y - boss.radius * 1.5, "#f0c8ff", 10);
  }
}
