"use strict";

// These motifs are for the arena animations. Partner roles still determine the gameplay effect.
const PARTNER_BURST_MOTIFS = {
  A001: "snowBloom", A002: "lightSword", A003: "stormLamp", A004: "crest",
  A005: "snowWheel", A006: "iceLance", A007: "coil", A008: "burningScript",
  A009: "prism", A010: "jadeShards", A011: "moon", A012: "lamp",
  A013: "dragon", A014: "airFeathers", A015: "branch", A016: "cannonArray",
  A017: "reactor", A018: "mirrorWater", A019: "icePearl", A020: "wing",
  A021: "boot", A022: "butterfly", A023: "shatteredSky", A024: "whorl",
  A025: "shadowArrow", A026: "goldPetal", A027: "fireFeathers", A028: "wheel",
  A029: "lotus", A030: "airBubbles", A031: "crossSwords", A032: "threeFeathers",
  A033: "cannon", A034: "canopy", A035: "crosshair", A036: "drops",
  A037: "topHat", A038: "petals", A039: "seed", A040: "lion",
  A041: "feather", A042: "star", A043: "cube", A044: "branch",
  A045: "moonCrystal", A046: "riptide", A047: "waterRing", A048: "seedBurst",
  A049: "lamp", A050: "branch", A051: "cube", A052: "lightningCut",
  A053: "judgement", A054: "threeLances", A055: "goldArc", A056: "hoof",
  A057: "raisedEmber", A058: "iceBlock", A059: "fin", A060: "wing",
  A061: "electricTrace", A062: "windFist", A063: "featherSword", A064: "iceLance",
  A065: "gemCluster", A066: "jade", A067: "frostGuard", A068: "sunCrater",
  A069: "windLance", A070: "rockFlake", A071: "star", A072: "seal",
  A073: "halo", A074: "void", A075: "firework", A076: "raindrop",
  A077: "raisedEmber", A078: "crossSwords", A079: "wing", A080: "icicles",
  A081: "stormLamp", A082: "whorl", A083: "wheel", A084: "rainBlade",
  A085: "threeLances"
};

// In roster order. Each pair gives the body gesture and how the effect leaves the hand.
const PARTNER_BURST_CHOREOGRAPHY = [
  ["draw","fall"], ["sweep","cross"], ["guard","orbit"], ["open","wave"], ["pivot","orbit"],
  ["thrust","fall"], ["drop","cross"], ["unfold","bloom"], ["flick","cross"], ["draw","fan"],
  ["lift","fall"], ["brace","rise"], ["sweep","fan"], ["flick","wave"], ["open","rise"],
  ["brace","orbit"], ["thrust","cross"], ["guard","wave"], ["present","fall"], ["lift","fan"],
  ["drop","rise"], ["present","orbit"], ["lift","bloom"], ["pivot","fan"], ["draw","orbit"],
  ["pivot","bloom"], ["sweep","rise"], ["drop","bloom"], ["present","rise"], ["draw","wave"],
  ["pivot","cross"], ["open","fan"], ["brace","fan"], ["present","wave"], ["brace","cross"],
  ["thrust","wave"], ["flick","bloom"], ["guard","bloom"], ["unfold","rise"], ["lunge","cross"],
  ["unfold","fan"], ["hop","bloom"], ["draw","cross"], ["unfold","cross"], ["guard","fall"],
  ["pivot","wave"], ["guard","cross"], ["thrust","rise"], ["present","cross"], ["hop","fan"],
  ["flick","orbit"], ["sweep","orbit"], ["lift","cross"], ["thrust","fan"], ["pivot","rise"],
  ["draw","rise"], ["guard","rise"], ["hop","fall"], ["open","wave"], ["draw","fan"],
  ["sweep","cross"], ["pivot","bloom"], ["sweep","wave"], ["drop","fall"], ["present","bloom"],
  ["summon","meteor"], ["hop","wave"], ["sweep","bloom"], ["thrust","orbit"], ["drop","rise"],
  ["open","fall"], ["unfold","orbit"], ["lift","rise"], ["draw","spiral"], ["draw","bloom"],
  ["open","bloom"], ["lunge","bloom"], ["guard","cross"], ["open","fan"], ["sweep","fan"],
  ["lift","orbit"], ["flick","spiral"], ["pivot","orbit"], ["thrust","fall"], ["drop","fan"]
];

const BURST_STANCES = {
  // hand x/y, release x/y, torso angle, lean and lift
  draw: [-13,-30, 25,-25, -0.14,-5,3], sweep: [-18,-23, 26,-17, -0.23,-6,2],
  guard: [2,-19, 16,-20, -0.08,-3,1], open: [16,-35, 24,-24, 0.07,1,6],
  pivot: [-4,-19, 26,-24, -0.23,-3,4], thrust: [-5,-23, 31,-20, -0.10,-4,3],
  drop: [10,-45, 20,-9, -0.17,-2,16], unfold: [1,-18, 20,-30, -0.06,-2,2],
  flick: [10,-16, 26,-31, -0.06,-1,3], lift: [8,-43, 17,-34, -0.11,-3,8],
  brace: [14,-19, 27,-19, 0.17,-5,1], present: [18,-25, 25,-27, 0.07,2,2],
  lunge: [-10,-17, 31,-15, 0.24,-5,2], hop: [8,-29, 22,-24, 0.16,1,17],
  summon: [16,-40, 23,-30, -0.09,-2,4]
};

const BURST_PATHS = {
  fall: {flight: 0.28, zoom: 1.48}, cross: {flight: 0.19, zoom: 1.42},
  orbit: {flight: 0.23, zoom: 1.46}, wave: {flight: 0.26, zoom: 1.36},
  rise: {flight: 0.25, zoom: 1.50}, bloom: {flight: 0.20, zoom: 1.44},
  fan: {flight: 0.21, zoom: 1.39}, spiral: {flight: 0.29, zoom: 1.38},
  meteor: {flight: 0.43, zoom: 1.78}
};

function partnerBurstChoreography(entry) {
  const index = Number(entry.id.slice(1)) - 1;
  const [gesture, path] = PARTNER_BURST_CHOREOGRAPHY[index];
  return {gesture, path, motif: PARTNER_BURST_MOTIFS[entry.id], directionPlan: PARTNER_BURST_DIRECTION[entry.id],
    seed: index * 0.73, lead: 0.41 + (index % 5) * 0.045,
    windup: path === "meteor" ? 0.57 : 0.43 + (index % 6) * 0.033,
    flight: BURST_PATHS[path].flight};
}

function startBurstIntro(run, slot, {color, look, shape, windup, angle, profile, focus, variant}) {
  const actor = slot === "partner" ? run.partner : run.player;
  const style = look?.[1];
  const direction = angle ?? actor.angle ?? 0;
  const zoom = style === "wings" && actor.gallery?.birdCast ? 1.79
    : profile ? BURST_PATHS[profile.path].zoom
      : {stance: 1.59, area: 1.40, bolt: 1.50, cut: 1.47, beam: 1.32, field: 1.32}[shape] || 1.39;
  const airborne = profile?.path === "meteor";
  const bird = Boolean(slot === "player" && actor.gallery?.birdCast);
  const id = slot === "player" && actor.gallery ? actor.appearance?.slice(0, 2) : null;
  const actorId = slot === "partner" ? (actor.entry?.id || null) : id;
  const actorName = slot === "partner" ? (actor.entry?.name || "") : (run.role?.name || "");
  const plan = profile?.directionPlan || ALTERNATE_BURST_DIRECTION[id]?.[variant] || MAIN_BURST_DIRECTION[id]
    || SPECIAL_BURST_DIRECTION[run.role?.special] || SPECIAL_BURST_DIRECTION.lens;
  const releaseSpan = airborne ? profile.flight - 0.06
    : BURST_RELEASE_SPANS[plan[2]] ?? (profile ? profile.flight + 0.025 : 0.21);
  const cutLength = windup + releaseSpan;
  const scene = {slot, actor, actorId, actorName, zoom, style, shape, windup, direction, focus, color,
    look, profile, bird, airborne, plan, releaseSpan, cutLength, end: run.time + cutLength + 0.18,
    start: run.time};
  run.burstIntros[slot] = scene;
  const element=slot==="partner"?PARTNER_ELEMENTS[actor.entry.element]:
    run.role.galleryKit?.element || (actor.gallery?.birdCast?"fire":"");
  sound(run,"burst-ready",{point:actor,element,source:slot,actor:slot,windup,shape:shape||profile?.path,motif:plan[2],gesture:plan[0]});
  return scene;
}

function activeBurstCuts(run) {
  if (run.mode !== "battle" || run.player.hp <= 0) return [];
  return Object.values(run.burstIntros).flatMap(scene => {
    const age = run.time - scene.start;
    if (age < 0 || age >= scene.cutLength) return [];
    const alpha = motionPhase(age / 0.058) * motionPhase((scene.cutLength - age) / 0.097);
    return [{scene, age, alpha}];
  });
}

function burstSlowdown(run, reducedMotion) {
  if (reducedMotion) return 1;
  const cut = Math.max(0, ...activeBurstCuts(run).map(item => item.alpha));
  return 1 - cut * 0.46;
}

function burstCutColor(scene) {
  return scene.color || "#9ddcfa";
}

function drawBurstSignatureBackdrop(ctx, scene, w, h, crest, drift, side, color, launch, reducedMotion) {
  const id = scene.actorId || "";
  const cx = w * 0.5 + side * 95;
  const cy = h * 0.44;
  ctx.save();
  // Dramatic diagonal pixel-art cut-in sash behind all 131 characters.
  const sashTilt = side * 46;
  const sashY = h * 0.48;
  const sashH = 92 + crest * 26;
  poly(ctx, color + "22", [
    [0, sashY - sashH + sashTilt], [w, sashY - sashH - sashTilt],
    [w, sashY + sashH - sashTilt], [0, sashY + sashH + sashTilt]
  ]);
  line(ctx, color + "88", 2, 0, sashY - sashH + sashTilt, w, sashY - sashH - sashTilt);
  line(ctx, "#fff2d080", 1.5, 0, sashY + sashH + sashTilt, w, sashY + sashH - sashTilt);

  if (id === "08") {
    // Arlecchino: crimson blood-moon + glowing X-iris vignette.
    const moonR = 112 + crest * 24;
    glow(ctx, "#d91e3688", cx, cy - 16, moonR * 1.9);
    circle(ctx, cx, cy - 16, moonR, "#7d0c1e", "#ff4a5f", 3.5);
    circle(ctx, cx, cy - 16, moonR * 0.72, "#24060d", "#ff6d7a88", 2);
    line(ctx, "#ff3b52", 5, cx - moonR * 0.58, cy - 16 - moonR * 0.58, cx + moonR * 0.58, cy - 16 + moonR * 0.58);
    line(ctx, "#ff3b52", 5, cx + moonR * 0.58, cy - 16 - moonR * 0.58, cx - moonR * 0.58, cy - 16 + moonR * 0.58);
    line(ctx, "#ffd6dc", 2, cx - moonR * 0.44, cy - 16 - moonR * 0.44, cx + moonR * 0.44, cy - 16 + moonR * 0.44);
    line(ctx, "#ffd6dc", 2, cx + moonR * 0.44, cy - 16 - moonR * 0.44, cx - moonR * 0.44, cy - 16 + moonR * 0.44);
  } else if (id === "38" || id === "A023" || id === "A074") {
    // Skirk / Columbina / Venti: deep cosmic indigo starfield + fractured void rift.
    fill(ctx, "#06071acc", 0, 0, w, h);
    for (let i = 0; i < (reducedMotion ? 14 : 28); i++) {
      const sx = (i * 173 + 61) % w;
      const sy = 44 + (i * 97) % (h - 96);
      const r = i % 4 === 0 ? 4 : 2;
      fill(ctx, i % 3 === 0 ? "#dff4ff" : "#9db8ff", sx, sy, r, r);
      if (i % 5 === 0) {
        line(ctx, "#c9e4ff99", 1.2, sx - 6, sy + 1, sx + 8, sy + 1);
        line(ctx, "#c9e4ff99", 1.2, sx + 1, sy - 6, sx + 1, sy + 8);
      }
    }
    const spread = 155 + crest * 70 + launch * 90;
    poly(ctx, "#050516", [
      [cx - spread * 1.4, cy + 72], [cx - spread * 0.45, cy + 16], [cx + spread * 0.2, cy - 28],
      [cx + spread * 1.45, cy - 88], [cx + spread * 0.48, cy + 8], [cx - spread * 0.28, cy + 52]
    ], "#8eb8ff", 2.8);
    line(ctx, "#ffffffcc", 2, cx - spread * 1.2, cy + 62, cx + spread * 1.25, cy - 76);
  } else if (id === "22" || id === "A052") {
    // Raiden Shogun: electro chakra ring + screen-wide horizontal Musou no Hitotachi cleave.
    const ringR = 130 + crest * 20;
    glow(ctx, "#9e5cff66", cx, cy, ringR * 1.5);
    partnerArc(ctx, cx, cy, ringR, 1, 0, TAU, "#c78fff", 3.5);
    partnerArc(ctx, cx, cy, ringR * 0.84, 1, drift * 0.8, Math.PI * 1.75, "#f3dcff", 1.8);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + drift * 0.5;
      circle(ctx, cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR, 7, "#24113f", "#e8c4ff", 2);
    }
    if (launch > 0) {
      const slashW = 8 + (1 - Math.min(1, launch * 2.4)) * 22;
      poly(ctx, "#0c061d", [[0, cy + 28], [w, cy - 52], [w, cy - 52 + slashW], [0, cy + 28 + slashW]], "#d69eff", 2.5);
      line(ctx, "#ffffff", Math.max(2, slashW * 0.35), 0, cy + 28 + slashW * 0.5, w, cy - 52 + slashW * 0.5);
    }
  } else if (id === "09") {
    // Mavuika: blazing golden solar corona + radiating sun-flares.
    const sunR = 104 + crest * 34;
    glow(ctx, "#ff8b2b99", cx, cy + 26, sunR * 2.2);
    circle(ctx, cx, cy + 26, sunR, "#ffae3b55", "#ffe28a", 3.5);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + drift * 0.35;
      const inner = sunR * 0.88, outer = sunR * (1.45 + (i % 2) * 0.45);
      line(ctx, i % 2 ? "#ffd46b" : "#ff6b2b", i % 2 ? 3.5 : 2,
        cx + Math.cos(a) * inner, cy + 26 + Math.sin(a) * inner,
        cx + Math.cos(a) * outer, cy + 26 + Math.sin(a) * outer);
    }
  } else if (id === "03") {
    // Hu Tao: crimson-gold spirit flame halo + fluttering pixel butterflies.
    glow(ctx, "#ff5b3666", cx, cy, 210);
    partnerArc(ctx, cx, cy + 18, 138 + crest * 22, 0.56, drift * 1.4, Math.PI * 1.72, "#ff683b", 3.2);
    partnerArc(ctx, cx, cy + 18, 106 + crest * 16, 0.56, -drift * 1.8, Math.PI * 1.35, "#ffd078", 2);
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7 + drift * 1.2;
      const bx = cx + Math.cos(a) * (120 + (i % 3) * 32);
      const by = cy + Math.sin(a) * 68 - 18;
      drawCastSymbol(ctx, "butterfly", bx, by, 10 + (i % 2) * 5, i % 2 ? "#ff6842" : "#ffcb77", a);
    }
  } else if (id === "10" || id === "11" || id === "12") {
    // Childe / Ayato / Neuvillette: cerulean hydro-mirror horizon + twin orbiting spheres.
    const horizon = h * 0.62;
    fill(ctx, "#0b2a4d55", 0, horizon, w, h - horizon);
    line(ctx, "#8ee4ffaa", 2, 0, horizon, w, horizon);
    for (let i = 0; i < 4; i++) {
      const y = horizon + 18 + i * 24;
      line(ctx, "#5ecbff55", 1.5, w * 0.12 + i * 30, y, w * 0.88 - i * 24, y);
    }
    const orbR = 96 + crest * 24;
    for (const s of [-1, 1]) {
      const ox = cx + Math.cos(drift * 1.8 + (s > 0 ? 0 : Math.PI)) * orbR;
      const oy = cy - 10 + Math.sin(drift * 1.8 + (s > 0 ? 0 : Math.PI)) * 34;
      glow(ctx, "#6be2ff88", ox, oy, 42);
      circle(ctx, ox, oy, 14, "#b8f4ff", "#ffffff", 2);
    }
  } else if (id === "21") {
    // Cyno: violet-gold desert night + giant jackal-eye emblem.
    glow(ctx, "#9955ff66", cx, cy - 22, 190);
    poly(ctx, "#230f3d88", [[cx - 98, cy - 22], [cx, cy - 68], [cx + 98, cy - 22], [cx, cy + 24]], "#d79eff", 3);
    circle(ctx, cx, cy - 22, 22, "#ffcb59", "#ffffff", 2.5);
    fill(ctx, "#1b0b2e", cx - 4, cy - 38, 8, 32);
  } else if (id === "41") {
    // Xiao: dark-teal karma abyss + glowing Yaksha mask crest.
    glow(ctx, "#26d0a866", cx, cy - 12, 200);
    poly(ctx, "#09262299", [
      [cx - 64, cy - 64], [cx, cy - 92], [cx + 64, cy - 64],
      [cx + 46, cy + 36], [cx, cy + 68], [cx - 46, cy + 36]
    ], "#4ef2c8", 3);
    poly(ctx, "#66ffd9", [[cx - 34, cy - 24], [cx - 8, cy - 10], [cx - 28, cy + 2]]);
    poly(ctx, "#66ffd9", [[cx + 34, cy - 24], [cx + 8, cy - 10], [cx + 28, cy + 2]]);
  } else if (id === "15" || id === "A044") {
    // Alhaitham / Nahida: emerald geometric sanctuary lattice.
    glow(ctx, "#52e37d55", cx, cy, 210);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + drift * 0.4;
      const px = cx + Math.cos(a) * 142, py = cy + Math.sin(a) * 86;
      poly(ctx, "#3fe87c38", [[px, py - 24], [px + 18, py], [px, py + 24], [px - 18, py]], "#b8ffd0", 2);
      line(ctx, "#6fff9f66", 1.5, cx, cy, px, py);
    }
  } else if (id === "A034") {
    // Furina: sapphire theater velvet curtains + golden spotlights + bubbles.
    poly(ctx, "#10235caa", [[0, 0], [116, 0], [72, h], [0, h]], "#ffd77088", 2);
    poly(ctx, "#10235caa", [[w, 0], [w - 116, 0], [w - 72, h], [w, h]], "#ffd77088", 2);
    for (let i = 0; i < 3; i++) {
      const sx = w * (0.28 + i * 0.22);
      poly(ctx, "#7fd8ff26", [[sx - 16, 0], [sx + 16, 0], [sx + 92, h], [sx - 92, h]]);
    }
    for (let i = 0; i < 8; i++) {
      const bx = 130 + ((i * 119 + drift * 60) % (w - 260));
      const by = h - 70 - ((i * 83 + drift * 110) % (h - 120));
      circle(ctx, bx, by, 8 + (i % 3) * 5, "#9ee8ff33", "#e8fbff", 1.6);
    }
  } else if (id === "34" || id === "35" || id === "A063") {
    // Ayaka / Eula / Kazuha: swirling frost-petal / autumn-maple tempest.
    const petalColor = id === "A063" ? "#ff7744" : "#9fe8ff";
    const motif = id === "A063" ? "maple" : "snowBloom";
    for (let i = 0; i < (reducedMotion ? 6 : 12); i++) {
      const a = i * TAU / 12 + drift * 1.4;
      const dist = 85 + (i % 4) * 54;
      drawCastSymbol(ctx, motif, cx + Math.cos(a) * dist * 1.4, cy + Math.sin(a) * dist * 0.72,
        9 + (i % 3) * 4, i % 3 ? petalColor : "#ffffff", a);
    }
  } else if (id === "31") {
    // Navia: golden rose-cannon sunburst.
    glow(ctx, "#ffcf5477", cx, cy, 200);
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10 + drift * 0.3;
      poly(ctx, "#ffe17d2e", [
        [cx, cy],
        [cx + Math.cos(a - 0.08) * 320, cy + Math.sin(a - 0.08) * 220],
        [cx + Math.cos(a + 0.08) * 320, cy + Math.sin(a + 0.08) * 220]
      ]);
    }
  }
  ctx.restore();
}

function drawBurstCutFrame(ctx, run, cuts, reducedMotion) {
  const primary = cuts[0];
  const {scene, age} = primary;
  const color = burstCutColor(scene);
  const w = FIELD.width, h = FIELD.height;
  const crest = motionPhase(age / scene.windup);
  const launch = scene.releasedAt == null ? 0 : Math.max(0, run.time - scene.releasedAt);
  const tint = ctx.createLinearGradient(0, 55, w, h);
  tint.addColorStop(0, "#08091b");
  tint.addColorStop(0.43, "#101126");
  tint.addColorStop(0.83, color + "6b");
  tint.addColorStop(1, "#10101f");
  fill(ctx, "#090a18", 0, 0, w, h);
  fill(ctx, tint, 0, 0, w, h);
  glow(ctx, color + "46", w * 0.62, 276, 353);

  const effect = scene.plan[2];
  const tracks = ["lattice","prism","rift"].includes(effect) ? "grid"
    : ["arrows","volley","drawCut","wave","column"].includes(effect) ? "line"
      : scene.profile?.path || CAST_DISTRIBUTIONS[scene.style] || "orbit";
  const side = Math.cos(scene.direction) < 0 ? -1 : 1;
  const drift = reducedMotion ? 0 : age;
  const vanishX = w * 0.5 + side * 160;
  const vanishY = scene.airborne ? 130 : 268;
  drawBurstSignatureBackdrop(ctx, scene, w, h, crest, drift, side, color, launch, reducedMotion);
  ctx.save();
  if (scene.bird) {
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 6; i++) {
      const y = 120 + i * 62;
      const shift = drift * (53 + i * 11) * side;
      poly(ctx, i % 2 ? "#e44b341f" : "#94402d5e", [[-108,y+142],[171+shift,y+87],[392+shift,y+64],
        [667+shift,y-45],[1002,y-149],[1002,y+7],[678+shift,y+35],[429+shift,y+122],[117+shift,y+158]]);
    }
  } else if (scene.airborne) {
    ctx.globalAlpha = 0.40;
    for (let i = 0; i < 6; i++) {
      const radius = 92 + i * 43;
      const corners = Array.from({length: 6}, (_, n) => {
        const a = n * TAU / 6 + i * 0.11 + drift * 0.13;
        return [vanishX + Math.cos(a) * radius, 194 + Math.sin(a) * radius * 0.73];
      });
      poly(ctx, null, corners, color + (i % 2 ? "67" : "39"), i % 3 ? 1.6 : 3.1);
    }
    for (let i = 0; i < 11; i++) {
      const x = i * 103 + 44, y = 356 + Math.sin(i * 1.73) * 78;
      drawStoneMeteor(ctx, x, y + (reducedMotion ? 0 : Math.sin(i + drift * 2) * 9), 9 + (i % 3) * 5, color);
    }
  } else if (tracks === "grid" || tracks === "cross") {
    ctx.globalAlpha = 0.39;
    for (let i = -8; i <= 8; i++) {
      const origin = w * 0.5 + i * 146;
      line(ctx, color + "67", i % 3 ? 1.2 : 2.4, vanishX, vanishY, origin, h + 10);
    }
    for (let i = 0; i < 8; i++) {
      const u = ((i / 8 + drift * 0.44) % 1) ** 1.7;
      const y = vanishY + u * (h - vanishY + 100);
      line(ctx, color + "6b", 1 + 2 * u, 0, y, w, y);
    }
  } else if (["rain","hail","storm","arrows","volley","column","drawCut"].includes(effect)) {
    ctx.globalAlpha = 0.54;
    const vertical = ["rain","hail","storm"].includes(effect);
    for (let i = 0; i < 9; i++) {
      const q = ((i * 0.14 + drift * 1.13) % 1) * 650;
      const x = vertical ? i * 131 - 6 : q * 1.7 - 70;
      const y = vertical ? q - 170 : 68 + i * 59;
      line(ctx, i % 3 ? color + "55" : "#fff0be8c", i % 3 + 1.2,
        x, y, x + (vertical ? -43 : 163) * side, y + (vertical ? 179 : -12));
    }
  } else if (["stage","seal","lantern","bloom"].includes(effect)) {
    ctx.globalAlpha = 0.38;
    for (let i = 0; i < 5; i++) {
      const x = 180 + i * 157;
      poly(ctx, color + "36", [[x-11,53],[x+10,53],[x+113,457],[x-132,484]]);
      drawCastSymbol(ctx, scene.look?.[0] || scene.profile?.motif, x - 31 * side, 143 + i % 2 * 56,
        22 + i % 3 * 8, color, (i - 2) * 0.37);
    }
  } else {
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 5; i++) {
      const r = 146 + i * 83 + crest * 27;
      partnerArc(ctx, vanishX, vanishY, r, 0.7, drift * 0.9 + i * 0.2, Math.PI * 1.45, color, i % 2 ? 1.2 : 2.2);
    }
  }
  ctx.restore();

  for (let i = 0; i < (reducedMotion ? 15 : 34); i++) {
    const a = i * 2.39996;
    const q = (i * 0.237 + drift * (scene.bird ? 1.35 : 0.66)) % 1;
    const fleck = (0.4 + q) * (i % 4 + 1.5);
    const horizontal = tracks === "wave" || tracks === "line" || scene.bird;
    const x = horizontal ? (w + 160) * q - 80 : vanishX + Math.cos(a) * (95 + q * 525);
    const y = horizontal ? 47 + (i * 73) % 465 : vanishY + Math.sin(a) * (65 + q * 335);
    const tailX = horizontal ? x - side * (9 + q * 40) : x - (x - vanishX) * 0.085;
    const tailY = horizontal ? y + 7 : y - (y - vanishY) * 0.085;
    line(ctx, i % 4 ? color + "75" : "#fff0bead", fleck, x, y, tailX, tailY);
  }

  for (const [i, cut] of cuts.entries()) {
    drawBurstCutActor(ctx, run, cut, cuts.length === 2 ? (i === 0 ? 285 : 659) : 480, cuts.length === 2, reducedMotion);
  }

  if (launch > 0 && launch < 0.17 && !reducedMotion) {
    const flashAlpha = Math.sin(clamp(launch / 0.17, 0, 1) * Math.PI) * 0.34;
    ctx.save();
    ctx.globalAlpha = flashAlpha;
    fill(ctx, "#fff6de", 0, 0, w, h);
    ctx.restore();
  }

  const bar = reducedMotion ? 30 : 36 + 15 * (1 - crest);
  fill(ctx, "#060714", 0, 0, w, bar);
  fill(ctx, "#060714", 0, h - bar, w, bar);
  line(ctx, color + "aa", 1.5, 0, bar, w, bar);
  line(ctx, color + "aa", 1.5, 0, h - bar, w, h - bar);
  if (scene.actorName) {
    const tag = cuts.length === 2
      ? `◆ ${cuts[0].scene.actorName || ""} × ${cuts[1].scene.actorName || ""} · 协奏爆发`
      : `◆ ${scene.actorName} · ${scene.slot === "partner" ? "伙伴协同爆发" : "元素爆发"}`;
    ctx.save();
    ctx.font = "bold 14px 'Microsoft YaHei', sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff1d0";
    ctx.fillText(tag, 26, h - bar * 0.5);
    ctx.restore();
  }
}

function drawBurstCutActor(ctx, run, {scene, age, alpha}, center, paired, reducedMotion) {
  const {actor, slot, direction, profile, bird, airborne} = scene;
  const t = clamp(age / scene.windup, 0, 1);
  const launch = scene.releasedAt == null ? 0 : Math.max(0, run.time - scene.releasedAt);
  const release = clamp(launch / scene.releaseSpan, 0, 1);
  const side = Math.cos(direction) < 0 ? -1 : 1;
  const color = burstCutColor(scene);
  const [cue, camera, effect] = scene.plan;
  const shot = burstShotFrame(camera, t, release, paired, side, reducedMotion);
  const acting = burstActingPose(cue, t, release, side, reducedMotion);
  const scale = (paired ? 3.30 : slot === "player" ? 4.55 : 5.08) * shot.zoom;
  const floor = (paired ? 433 : 445) + shot.y;
  const x = center - (paired ? 18 : 71) * side + shot.x;
  const y = floor - 32;
  ctx.save();
  ctx.globalAlpha *= paired ? alpha : 1;

  glow(ctx, color + "69", x + 20 * side, y - 112, paired ? 162 : 242);
  ctx.save();
  ctx.globalAlpha *= 0.26 + 0.26 * t;
  partnerArc(ctx, x, floor + 6, (paired ? 113 : 142) * (0.62 + t * 0.38), 0.26, 0, TAU, color, 2.5);
  ctx.restore();

  ctx.save();
  const useCutSheet = typeof drawBurstSheetCutIn === "function" && (
    (slot === "player" && typeof hasHeroSpriteSheet === "function" && hasHeroSpriteSheet(actor) && !actor.gallery?.formTransition)
    || (slot === "partner" && typeof hasPartnerSpriteSheet === "function" && hasPartnerSpriteSheet(actor))
  );
  if (useCutSheet) {
    ctx.translate(Math.round(x), Math.round(floor + 4));
    ctx.rotate(shot.roll);
    const cutH = Math.round((paired ? 186 : slot === "player" ? 248 : 236) * shot.zoom);
    const cutProg = launch > 0 ? (0.55 + release * 0.45) : (t * 0.55);
    drawBurstSheetCutIn(ctx, slot, actor, 0, 0, cutH, side, bird ? null : acting, cutProg, reducedMotion);
  } else {
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(shot.roll);
    ctx.scale(scale, scale);
    ctx.translate(-actor.x, -actor.y);
    if (slot === "player") {
      if (!drawFormTransition(ctx, actor, run.time, reducedMotion)) {
        drawPlayerBody(ctx, actor, run.time, reducedMotion, bird ? null : acting);
      }
    } else drawPartner(ctx, run, reducedMotion, true);
  }
  ctx.restore();
  if (launch <= 0) drawBurstCue(ctx, scene, acting, x, y, scale, t, reducedMotion);

  if (bird && launch > 0) {
    const reach = launch * (paired ? 590 : 1050);
    const birdX = x + side * (118 + reach), birdY = y - 129 - launch * 214;
    ctx.save();
    ctx.translate(birdX, birdY);
    ctx.scale(paired ? 1.6 : 2.2, paired ? 1.6 : 2.2);
    drawEmberBird(ctx, {x: 0, y: 0, age: launch + 0.075, angle: side < 0 ? Math.PI : 0,
      life: 1.1}, reducedMotion);
    ctx.restore();
    glow(ctx, "#ff91435d", birdX - side * 58, birdY, 111);
  } else if (airborne) {
    const q = clamp(launch / profile.flight, 0, 1);
    const descend = q * q * (1.38 - 0.38 * q);
    const size = (paired ? 42 : 63) * (0.33 + 0.55 * motionPhase(t / 0.73) + q * 0.28);
    const target = center + side * (paired ? 88 : 177);
    const rockX = target + side * (1 - descend) * 75;
    const rockY = 132 + descend * (floor - 155);
    glow(ctx, "#ffc26b72", rockX, rockY, 86 + size * 0.63);
    if (launch > 0 && !reducedMotion) {
      poly(ctx, color + "78", [[rockX-size*0.68,rockY],[rockX+side*89,rockY-174],
        [rockX+side*132,rockY-216],[rockX+size*0.72,rockY-20]]);
    } else {
      for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7 + t;
        const radius = 124 - t * 81;
        drawStoneMeteor(ctx, rockX + Math.cos(a) * radius, rockY + Math.sin(a) * radius * 0.58,
          (6 + i % 3 * 3) * (1 - t * 0.22), color);
      }
    }
    drawStoneMeteor(ctx, rockX, rockY, size, color);
  } else if (launch > 0) {
    const at = x + ((effect === "ward" || effect === "mask") ? 34 : (paired ? 76 : 108)) * side;
    const height = ["crater","seal"].includes(effect) ? 75 : 131;
    drawBurstRelease(ctx, scene, at, floor - height, paired ? 62 : 103, release, reducedMotion);
  }
  ctx.restore();
}

function burstCamera(run, reducedMotion) {
  const idle = {scale: 1, x: 0, y: 0};
  if (run.mode !== "battle" || run.player.hp <= 0) return idle;
  const active = [];
  for (const [slot, scene] of Object.entries(run.burstIntros)) {
    if (run.time >= scene.end) {
      delete run.burstIntros[slot];
      continue;
    }
    const weight = motionPhase((run.time - scene.start) / Math.min(0.17, scene.windup * 0.54))
      * motionPhase((scene.end - run.time) / 0.23);
    if (weight > 0) active.push({scene, weight});
  }
  if (reducedMotion || !active.length) return idle;
  let x = 0, y = 0, total = 0, zoom = 1;
  for (const {scene, weight} of active) {
    const {actor, direction, focus, style} = scene;
    const forward = ["wings", "wake", "breath", "drawCut", "chase"].includes(style) ? 58 : 23;
    x += (actor.x + (focus ? clamp((focus.x - actor.x) * 0.24, -74, 74) : Math.cos(direction) * forward)) * weight;
    const lift = scene.airborne ? 45 * motionPhase((scene.end - run.time - 0.19) / 0.31) : 19;
    y += (actor.y - lift + (focus ? clamp((focus.y - actor.y) * 0.24, -40, 40) : Math.sin(direction) * forward)) * weight;
    total += weight;
    zoom = Math.max(zoom, 1 + (scene.zoom - 1) * weight);
  }
  if (active.length > 1) zoom = 1 + (zoom - 1) * 0.65;
  const travel = clamp(total, 0, 1);
  const offsetX = (FIELD.width / 2 - x / total * zoom) * travel;
  const offsetY = (FIELD.height / 2 - y / total * zoom) * travel;
  const viewX = Math.round(clamp(offsetX, FIELD.width * (1 - zoom), 0));
  const viewY = Math.round(clamp(offsetY, FIELD.height * (1 - zoom), 0));
  return {scale: zoom, x: viewX, y: viewY, focusX: x / total * zoom + viewX, focusY: y / total * zoom + viewY};
}

function partnerBurstPose(partner, time, reducedMotion) {
  const scene = partner.burstMotion;
  if (!scene || time >= scene.end) return null;
  const {profile, start, direction} = scene;
  const [hx, hy, rx, ry, tilt, lean, lift] = BURST_STANCES[profile.gesture];
  const elapsed = time - start;
  const p = elapsed / profile.windup;
  const load = motionPhase(p / profile.lead);
  const release = motionPhase((p - profile.lead) / (1 - profile.lead));
  const settle = motionPhase((elapsed - profile.windup - 0.045) / 0.19);
  const strength = reducedMotion ? 0.56 : 1;
  const amount = load * (1 - settle) * strength;
  const facing = Math.cos(direction) < 0 ? -1 : 1;
  const cue = profile.directionPlan[0];
  const acting = burstActingPose(cue, clamp(p,0,1), release, facing, reducedMotion);
  const reach = Math.sin(Math.PI * load) * (1 - settle);
  return {profile, facing, amount, load, release, settle,
    tilt: tilt * amount * (1 - 1.65 * release) + acting.tilt * (1 - settle),
    x: facing * amount * (lean + release * 7) + acting.x * (1 - settle),
    lift: (strength * lift * Math.sin(Math.PI * clamp(p,0,1) * 0.79) + acting.lift) * (1 - settle),
    gripX: (8 + ((hx + (rx - hx) * release) - 8) * amount) * facing
      + acting.gripX * reach * 0.27 + acting.handX * amount * 0.43,
    gripY: -23 + ((hy + (ry - hy) * release) + 23) * amount
      + (acting.gripY + 23) * reach * 0.33 + acting.handY * amount * 0.48};
}

function drawPartnerBurstGesture(ctx, partner, pose, baseY, color, reducedMotion) {
  if (pose.amount <= 0.035) return;
  const {profile, facing, gripX, gripY, amount, release} = pose;
  const shoulder = {x: partner.x + pose.x + facing * 6, y: baseY - 26};
  const hand = {x: partner.x + pose.x + gripX, y: baseY + gripY};
  const q = Math.max(0, pose.load - release * 0.66);
  ctx.save();
  ctx.globalAlpha = Math.min(1, amount * 2.4);
  // Expanding elemental burst ring beneath the partner during burst cast.
  ctx.save();
  ctx.globalAlpha *= 0.58;
  circle(ctx, partner.x + pose.x, baseY - 2, 22 + q * 16 + release * 10, color + "24", color, 2.5);
  ctx.restore();
  drawWeaponArm(ctx, shoulder, hand, -facing, color + "cc");
  // Show the partner's real equipped weapon glowing with burst energy.
  const weapon = partner.weapon || (partner.entry?.weaponId ? WEAPONS[partner.entry.weaponId] : null);
  if (weapon?.kind) {
    ctx.save();
    ctx.translate(Math.round(hand.x), Math.round(hand.y));
    ctx.rotate((facing < 0 ? -1 : 1) * (-0.55 + release * 0.85));
    ctx.shadowColor = color;
    ctx.shadowBlur = reducedMotion ? 0 : 9;
    drawArsenalSprite(ctx, weapon, -15, -15, 30);
    ctx.restore();
  }
  drawArsenalGrip(ctx, hand);
  if (release < 1) {
    drawCastSymbol(ctx, profile.motif, hand.x + facing * 6, hand.y - 6, 4 + q * 7, color);
    if (!reducedMotion) {
      for (let i = 0; i < 6; i++) {
        const a = profile.seed + i * TAU / 6 + q * 1.4;
        const radius = 22 * (1 - q * 0.58);
        const x = hand.x + Math.cos(a) * radius, y = hand.y + Math.sin(a) * radius * 0.8;
        fill(ctx, i % 2 ? color : "#fff2cb", Math.round(x), Math.round(y), 2.5 + q, 2.5 + q);
      }
    }
  }
  ctx.restore();
}

function drawBurstWindup(ctx, item, ground, progress, reducedMotion) {
  const [motif, style, accent, gesture] = item.look;
  const height = {draw: 37, lift: 49, hop: 44, drop: 22, brace: 21, open: 36, sweep: 26}[gesture] || 29;
  const spread = 31 - 17 * progress;
  const angle = reducedMotion ? 0 : progress * 1.8;
  const position = weaponPoint({x: ground.x, y: ground.y - height - (ground.gallery?.lift || 0)},
    item.angle, gesture === "lift" ? 3 : 19);
  const color = item.color;
  const kind = CAST_DISTRIBUTIONS[style];
  ctx.save();
  ctx.globalAlpha *= 0.52 + progress * 0.45;
  if (!showsPhysicalTransformation(ground.gallery?.formTransition)) {
    drawCastSymbol(ctx, motif, position.x, position.y, 7 + progress * 11, color);
  }
  for (let i = 0; i < (reducedMotion ? 3 : 6); i++) {
    const a = i * TAU / 6 + angle;
    const offset = i - 2.5;
    let x = position.x + Math.cos(a) * spread, y = position.y + Math.sin(a) * spread * 0.72;
    if (kind === "rain") {
      x = position.x + offset * 12;
      y = position.y - (1 - progress) * (18 + (i % 3) * 12);
    } else if (kind === "line" || kind === "fan") {
      const point = weaponPoint(position, item.angle, -spread * (1 + i * 0.12), offset * (3 + spread * 0.24));
      x = point.x;
      y = point.y;
    } else if (kind === "grid" || kind === "cross") {
      x = position.x + (i % 3 - 1) * spread;
      y = position.y + (i < 3 ? -1 : 1) * spread * 0.54;
    }
    if (i % 2) drawCastSymbol(ctx, accent, x, y, 3.7 + progress * 2.3, color, a);
    else line(ctx, "#fff2cb", 1.6, x, y, x + (position.x - x) * 0.28, y + (position.y - y) * 0.28);
  }
  ctx.restore();
}

function drawStoneMeteor(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(size, size);
  const rim = [[-0.96,-0.28],[-0.62,-0.84],[0.14,-0.93],[0.81,-0.63],[1,-0.04],
    [0.78,0.51],[0.19,0.92],[-0.52,0.68],[-0.92,0.28]];
  poly(ctx, "#8f5137", rim, color, 0.06);
  poly(ctx, "#e8aa59", [[-0.96,-0.28],[-0.62,-0.84],[0.14,-0.93],[0.81,-0.63],[0.37,-0.18],[-0.31,0.06]], "#643929", 0.045);
  poly(ctx, "#be753e", [[-0.31,0.06],[0.37,-0.18],[1,-0.04],[0.78,0.51],[0.19,0.92],[0.06,0.36]], "#70422c", 0.048);
  poly(ctx, "#ffcd74", [[-0.52,-0.46],[-0.08,-0.66],[0.35,-0.52],[-0.08,-0.29]], "#6e4531", 0.045);
  poly(ctx, "#ffe8a3", [[-0.22,-0.33],[0.06,-0.50],[0.40,-0.34],[0.10,-0.14]]);
  line(ctx, "#ffe49b", 0.07, -0.30,0.06, 0.11,0.23);
  line(ctx, "#ffe49b", 0.07, 0.11,0.23, 0.46,0.03);
  line(ctx, "#ffe49b", 0.07, 0.46,0.03, 0.8,0.05);
  ctx.restore();
}

function drawPartnerBurstTravel(ctx, item, reducedMotion) {
  const {profile, color} = item;
  const t = clamp(item.age / item.life, 0, 1);
  const dest = item.to || {x: item.toX, y: item.toY};
  ctx.save();
  if (item.phase === "omen") {
    const {x, y} = item.follow;
    ctx.globalAlpha = motionPhase(t / 0.45) * 0.9;
    partnerArc(ctx, x, y, 20 + 12 * t, 0.45, 0, TAU, color, 2);
    const stoneX = x + 56, stoneY = y - 144;
    const arrive = motionPhase((t - 0.2) / 0.8);
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 + t * 0.6;
      const distance = (1 - arrive) * (30 + i * 3);
      drawStoneMeteor(ctx, stoneX + Math.cos(a) * distance, stoneY + Math.sin(a) * distance, 4 + 2 * arrive, color);
    }
    drawStoneMeteor(ctx, stoneX, stoneY, 5 + arrive * 18, color);
  } else if (profile.path === "meteor") {
    const speed = t * t * (1.45 - 0.45 * t);
    const x = dest.x + (1 - speed) * 56, y = dest.y - (1 - speed) * 144;
    const size = 23 + t * 13;
    const shadowY = dest.y + 2;
    partnerArc(ctx, dest.x, shadowY, 18 + 19 * t, 0.55, 0, TAU, color, 1.5 + t * 2);
    if (!reducedMotion) {
      poly(ctx, color + "56", [[x-18,y-4],[x+36,y-92],[x+52,y-105],[x+24,y+2]]);
      line(ctx, "#fff1b1", 2, x + 6, y - 10, x + 38, y - 89);
    }
    drawStoneMeteor(ctx, x, y, size, color);
  } else {
    const count = reducedMotion ? 3 : 5;
    const angle = Math.atan2(dest.y - item.y, dest.x - item.x);
    for (let i = count - 1; i >= 0; i--) {
      const q = clamp(t * (1 + i * 0.075) - i * 0.068, 0, 1);
      const p = {x: item.x + (dest.x - item.x) * q, y: item.y + (dest.y - item.y) * q};
      const arch = reducedMotion ? 0 : Math.sin(q * Math.PI);
      switch (profile.path) {
        case "fall": p.x = dest.x + (item.x - dest.x) * (1 - q) ** 3 + (i - 2) * 11 * arch;
          p.y -= 55 * arch; break;
        case "rise": p.y -= (20 + i * 9) * arch; break;
        case "wave": p.y += Math.sin(q * TAU + i) * 18 * arch; break;
        case "fan": p.y -= (11 + i * 12) * arch;
          p.x += (i - 2) * 11 * arch; break;
        case "cross": p.x += (i % 2 ? -14 : 14) * arch;
          p.y += (i % 2 ? -23 : 23) * arch; break;
        case "orbit":
        case "spiral": {
          const turn = q * (profile.path === "spiral" ? 9 : 5) + i * 0.9;
          p.x += Math.cos(turn) * 24 * arch;
          p.y += Math.sin(turn) * 24 * arch; break;
        }
        case "bloom": p.y -= Math.abs(i - 2) * 18 * arch; break;
      }
      ctx.globalAlpha = (i === 0 ? 0.95 : 0.68 - i * 0.08) * Math.min(1, 0.3 + q * 7);
      drawCastSymbol(ctx, profile.motif, p.x, p.y, (i === 0 ? 12 : 6) + arch * 3,
        color, angle + profile.seed + i * 0.34);
    }
  }
  ctx.restore();
}

// The same shape vocabulary links the close-up and the impact on the map.
function drawBurstPattern(ctx, shape, x, y, range, progress, color, motif, onMap, heading = 0) {
  const r = range * (0.54 + 0.46 * progress);
  const light = "#fff3d7";
  const tilt = onMap ? 0.88 : 0.76;
  if (shape === "guard") {
    const corners = Array.from({length: 6}, (_, i) => {
      const a = i * TAU / 6 - Math.PI / 2;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r * tilt];
    });
    poly(ctx, color + "1c", corners, color, onMap ? 2 : 4);
    for (const [px, py] of corners) drawCastSymbol(ctx, motif, px, py, onMap ? 7 : 9, color);
  } else if (shape === "cut" || shape === "beam" || shape === "bolt") {
    const a = onMap ? heading : shape === "cut" ? -0.62 : -0.24;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    for (let i = -1; i <= 1; i++) {
      const yOffset = i * r * 0.24;
      const reach = r * (1.3 - Math.abs(i) * 0.26);
      poly(ctx, i === 0 ? color : color + "85",
        [[-reach, yOffset + 4], [reach * 0.35, yOffset - 4], [reach, yOffset - 6], [reach * 0.54, yOffset + 3]]);
    }
    line(ctx, light, 1.5, -r * 0.22, 0, r * 0.88, -3);
    ctx.restore();
  } else {
    const count = shape === "field" || shape === "strike" ? 8 : 5;
    partnerArc(ctx, x, y, r, tilt, 0, TAU, color + "ac", onMap ? 2 : 3);
    partnerArc(ctx, x, y, r * 0.82, tilt, progress * 2, Math.PI * 1.36, color + "80", 1.3);
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count + heading;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * tilt;
      const lift = (1 - progress) * r * (shape === "strike" ? 0.54 : -0.32);
      if (shape === "heal" && onMap) drawPartnerRoleMark(ctx, "治疗", px, py + lift, 8, light);
      else drawCastSymbol(ctx, motif, px, py - lift, onMap ? 7 : 10, color, a + Math.PI / 2);
    }
  }
}

const PARTNER_BURST_SHAPES = {辅助: "field", 治疗: "heal", 护盾: "guard", 副C: "strike"};

function drawPartnerBurstImpact(ctx, item, reducedMotion) {
  const t = clamp(item.age / item.life, 0, 1);
  const shape = PARTNER_BURST_SHAPES[item.role];
  const motif = item.motif;
  const x = item.follow?.x ?? item.x, y = item.follow?.y ?? item.y;
  const settle = reducedMotion ? 1 : motionPhase(Math.min(1, t * 2.4));
  ctx.save();
  if (item.profile?.path === "meteor") {
    ctx.globalAlpha *= (1 - t) * 0.88;
    const dust = 13 + settle * 42;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.55);
    glow(ctx, "#ffda8370", 0, 0, dust);
    ctx.restore();
    partnerArc(ctx, x, y, 17 + settle * 58, 0.6, 0, TAU, item.color, 2.8 * (1 - t) + 1);
    partnerArc(ctx, x, y + 1, 11 + settle * 43, 0.57, 0.1, Math.PI * 1.78, "#ffe4a2", 2 * (1 - t) + 0.6);
    for (let i = 0; i < 8; i++) {
      const a = TAU * i / 8 + 0.24;
      const p = weaponPoint({x, y}, a, 18 + settle * (24 + i % 3 * 12));
      const root = weaponPoint({x, y}, a, 11);
      line(ctx, "#e3a968", 2, root.x, root.y, p.x, y + (p.y - y) * 0.7);
      drawStoneMeteor(ctx, p.x, p.y - (reducedMotion ? 0 : Math.sin(Math.PI * t) * (14 + i % 3 * 10)),
        (i % 3 + 4) * (1 - t * 0.55), item.color);
      const grit = weaponPoint({x, y}, a + 0.27, dust * (0.63 + (i % 3) * 0.22));
      fill(ctx, i % 2 ? "#fff1c0" : "#a86943", grit.x, grit.y - 3, 4, 3);
    }
    ctx.restore();
    return;
  }
  if (item.phase === "spark") {
    ctx.globalAlpha *= (1 - t) * 0.9;
    drawCastSymbol(ctx, motif, x, y - 8 - t * 16, 8 + settle * 9, item.color, item.seed);
  } else {
    ctx.globalAlpha *= (1 - t) * 0.88;
    drawBurstPattern(ctx, shape, x, y, item.radius, settle, item.color, motif, true,
      item.seed + item.pulse * 0.24);
    drawCastSymbol(ctx, motif, x, y - 28 - settle * 10, 15 + settle * 13, item.color);
    if (item.role !== "副C") drawPartnerRoleMark(ctx, item.role, x, y + 4, 21, "#fff3d7");
  }
  ctx.restore();
}
