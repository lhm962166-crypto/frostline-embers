"use strict";

const CAST_SYMBOLS = {
  coals: ["gem", "ember", "ember"], emberCross: ["blade", "fire"], splitFire: ["blade", "spark", "blade"],
  fireCuts: ["claw", "ember"], raisedEmber: ["blade", "fire", "base"], cinderCrack: ["crack", "spark"],
  featherFire: ["feather", "fire"], fireFeathers: ["wing", "feather"],
  bomb: ["bomb"], burstStar: ["bomb", "star"], star: ["star"], confetti: ["cards", "spark"],
  butterfly: ["butterfly"], ghost: ["ghost"], warmSoul: ["ghost", "ember"],
  seal: ["seal"], scroll: ["scroll"], burningScript: ["scroll", "fire"],
  fuse: ["fuse"], sparkler: ["fuse", "spark"], firework: ["star", "rings", "spark"],
  cards: ["cards"], topHat: ["hat"], lion: ["lion"], paw: ["paw"],
  redSigil: ["eye", "cross"], wing: ["wing"], bloodThorn: ["thorns"],
  wheel: ["wheel", "fire"], tire: ["tracks"], sun: ["sun"], sunCrater: ["sun", "crack"],
  tideKnives: ["blades", "drop"], waterCuts: ["blade", "wave"], waterArrow: ["arrow", "drop"],
  riptide: ["wave", "rings"], mirrorWater: ["mirror", "drop"], raindrop: ["drop", "petal"],
  rainBlade: ["arrow", "rain"], drops: ["drop", "drop"], crest: ["wave", "wave"],
  fin: ["fin", "wave"], shark: ["shark"], foamTeeth: ["shark", "spark"], waterRing: ["wave", "rings"],
  seed: ["seed"], petals: ["petal", "petal"], branch: ["branch", "arrow"], seedBurst: ["seed", "star"],
  mirror: ["mirror"], prism: ["gem", "mirror"], ruler: ["ruler", "base"], square: ["square"],
  cube: ["cube"], hook: ["hook"], pixelBit: ["square", "spark"], cannon: ["barrel"],
  dragon: ["dragon"], veil: ["veil"], sandMoon: ["moon", "spark"], eye: ["eye"],
  claws: ["claw"], wolf: ["wolf"], stiletto: ["blade", "diamond"], lightningCut: ["bolt", "blade"],
  crossSwords: ["blades"], sandBolt: ["bolt", "rings"], judgement: ["cross", "eye"], jackal: ["jackal"],
  swordSeal: ["blade", "seal"], cartridge: ["rounds"], shell: ["rounds", "spark"], rapier: ["arrow", "blade"],
  crosshair: ["crosshair"], electricTrace: ["bolt", "tracks"], backflash: ["bolt", "base"],
  shadowArrow: ["arrow", "moon"], arena: ["square", "rings"], sparkBoot: ["boot", "bolt"], boot: ["boot"],
  lamp: ["lamp"], stormLamp: ["lamp", "bolt"], trident: ["trident"], rainSpark: ["rain", "bolt"],
  reactor: ["reactor"], coil: ["bolt", "rings", "diamond"], beacons: ["beacon", "beacon"],
  shield: ["shield"], rockFlake: ["gem", "crack"], wideBlade: ["blade", "shield"], goldArc: ["blade", "gem"],
  jade: ["jade"], gemCluster: ["gem", "gem", "gem"], jadeShards: ["jade", "spark"],
  bull: ["bull"], hoof: ["hoof"], club: ["club"], umbrella: ["umbrella"], crystalShot: ["rounds", "gem"],
  goldPetal: ["petal", "gem"], moon: ["moon"], horse: ["horse"], canopy: ["umbrella", "moon"],
  moonCrystal: ["moon", "gem"], lotus: ["lotus"], icePearl: ["gem", "rings"], icicles: ["shards"],
  snowBloom: ["snow"], snowWheel: ["wheel", "snow"], iceCuts: ["blade", "shards"],
  frostGuard: ["shield", "snow"], lightSword: ["blade", "sun"], dial: ["dial"], frostFlakes: ["snow", "spark"],
  iceBlock: ["cube", "crack"], divingHelm: ["helm"], airBubbles: ["drop", "rings"],
  fist: ["fist"], knuckles: ["fist", "fist"], iceWedge: ["shards", "arrow"], fissure: ["crack"],
  starIce: ["star", "shards"], shatteredSky: ["crack", "star"], lanceSeal: ["arrow", "seal"],
  iceLance: ["arrow", "shards"], threeLances: ["trident", "shards"], automaton: ["bot"],
  cannonArray: ["bot", "barrel"], coldLens: ["eye", "shards"], windLance: ["arrow", "wave"],
  windCuts: ["feather", "blade"], yaksha: ["yaksha"], jadeSpikes: ["shards", "cross"], windFist: ["fist", "wave"],
  pressure: ["rings", "claw"], whorl: ["spiral"], feather: ["feather"], airFeathers: ["feather", "spark"],
  halo: ["halo"], void: ["void"], northCrest: ["wolf", "blade"], threeFeathers: ["wing", "feather"],
  featherSword: ["blade", "feather"]
};

const CAST_POLYGONS = {
  gem: [[0,-0.96],[0.74,-0.2],[0.48,0.66],[0,0.93],[-0.56,0.41],[-0.77,-0.24]],
  diamond: [[0,-0.94],[0.77,0],[0,0.94],[-0.77,0]],
  blade: [[0,-1],[0.22,-0.67],[0.15,0.4],[0.53,0.44],[0.53,0.60],[0.13,0.60],[0.13,0.93],[-0.13,0.93],[-0.13,0.60],[-0.53,0.60],[-0.53,0.44],[-0.15,0.4],[-0.22,-0.67]],
  fire: [[0,-1],[0.28,-0.42],[0.25,-0.14],[0.58,-0.33],[0.67,0.16],[0.44,0.76],[0,0.91],[-0.6,0.67],[-0.73,0.18],[-0.37,-0.40],[-0.36,0.02]],
  feather: [[0.78,-0.90],[0.98,-0.20],[0.70,0.21],[0.50,0.05],[0.50,0.44],[0.14,0.64],[-0.62,0.94],[-0.3,0.38],[-0.37,0.1],[-0.04,-0.32],[0.09,-0.1],[0.28,-0.53]],
  wing: [[0,-0.06],[0.31,-0.45],[0.96,-0.92],[0.90,-0.41],[0.65,-0.05],[0.93,-0.17],[0.67,0.33],[0.38,0.47],[0.51,0.52],[0.13,0.76],[0,0.57],[-0.13,0.76],[-0.51,0.52],[-0.38,0.47],[-0.67,0.33],[-0.93,-0.17],[-0.65,-0.05],[-0.90,-0.41],[-0.96,-0.92],[-0.31,-0.45]],
  butterfly: [[0,-0.10],[0.48,-0.83],[0.98,-0.72],[0.85,-0.11],[0.51,0.14],[0.72,0.52],[0.49,0.81],[0,0.3],[-0.49,0.81],[-0.72,0.52],[-0.51,0.14],[-0.85,-0.11],[-0.98,-0.72],[-0.48,-0.83]],
  ghost: [[-0.69,0.54],[-0.52,0.11],[-0.57,-0.46],[-0.34,-0.83],[0.27,-0.87],[0.54,-0.54],[0.69,0.08],[0.92,0.38],[0.58,0.64],[0.49,0.94],[0.15,0.68],[-0.15,0.86],[-0.34,0.61]],
  bolt: [[0.04,-1],[0.76,-1],[0.14,-0.17],[0.67,-0.17],[-0.55,1],[-0.18,0.06],[-0.68,0.06]],
  arrow: [[0,-1],[0.48,-0.53],[0.12,-0.54],[0.12,0.66],[0.32,0.91],[0,0.82],[-0.32,0.91],[-0.12,0.66],[-0.12,-0.54],[-0.48,-0.53]],
  drop: [[0,-0.98],[0.58,-0.22],[0.69,0.28],[0.38,0.77],[0,0.91],[-0.46,0.68],[-0.68,0.25],[-0.58,-0.27]],
  fin: [[-0.97,0.52],[-0.64,0.27],[-0.16,-0.70],[0.31,-0.87],[0.18,-0.41],[0.43,0.22],[0.92,0.48]],
  shark: [[1,0.04],[0.6,-0.36],[0.04,-0.36],[-0.11,-0.83],[-0.52,-0.36],[-0.91,-0.66],[-0.74,0],[-0.94,0.63],[-0.46,0.36],[0.26,0.47],[0.77,0.22]],
  wave: [[-1,0.21],[-0.53,-0.40],[-0.02,-0.32],[0.36,-0.80],[0.93,-0.61],[0.5,-0.16],[0.97,0.06],[0.51,0.49],[0.12,0.29],[-0.32,0.64],[-0.63,0.49]],
  seed: [[-0.72,0.37],[-0.67,-0.29],[-0.26,-0.70],[0.56,-0.78],[0.75,-0.17],[0.66,0.43],[0.16,0.78],[-0.43,0.73]],
  mirror: [[-0.49,-0.81],[0.63,-0.91],[0.88,-0.30],[0.47,0.84],[-0.63,0.83],[-0.88,0.30]],
  veil: [[-0.91,-0.79],[0.68,-0.72],[0.83,-0.03],[0.43,0.37],[0.62,0.82],[-0.81,0.71],[-0.58,0.33],[-0.79,0.02]],
  hat: [[-0.59,-0.95],[0.61,-0.95],[0.53,0.1],[0.96,0.1],[0.96,0.49],[-0.93,0.49],[-0.93,0.10],[-0.51,0.10]],
  boot: [[-0.42,-0.91],[0.21,-0.91],[0.29,0.05],[0.80,0.10],[0.94,0.59],[0.33,0.72],[-0.55,0.68]],
  shield: [[-0.83,-0.64],[0,-0.92],[0.83,-0.64],[0.70,0.28],[0.35,0.68],[0,0.98],[-0.35,0.68],[-0.70,0.28]],
  club: [[-0.59,-0.86],[0.68,-0.86],[0.83,-0.53],[0.53,0.28],[0.21,0.47],[0.18,0.98],[-0.18,0.98],[-0.21,0.47],[-0.53,0.28],[-0.79,-0.53]],
  shards: [[-0.72,0.72],[-0.85,0.02],[-0.11,-0.98],[-0.02,-0.26],[0.62,-0.73],[0.43,-0.05],[0.93,-0.25],[0.73,0.48],[0.12,0.91]],
  fist: [[-0.82,0.61],[-0.93,-0.18],[-0.56,-0.54],[-0.37,-0.30],[-0.24,-0.81],[0.17,-0.85],[0.32,-0.64],[0.73,-0.59],[0.88,-0.27],[0.72,0.36],[0.32,0.8],[-0.36,0.84]],
  thorns: [[0,-0.95],[0.25,-0.30],[0.92,-0.63],[0.59,0],[0.97,0.49],[0.23,0.36],[0,0.96],[-0.25,0.36],[-0.97,0.49],[-0.59,0],[-0.92,-0.63],[-0.25,-0.30]],
  jackal: [[-0.78,-1],[-0.37,-0.59],[0.36,-0.59],[0.78,-1],[0.71,-0.18],[0.5,0.07],[0.14,0.91],[-0.14,0.91],[-0.5,0.07],[-0.71,-0.18]],
  yaksha: [[-0.92,-0.90],[-0.57,-0.46],[0,-0.70],[0.57,-0.46],[0.92,-0.90],[0.79,-0.05],[0.51,0.47],[0.39,0.86],[0,0.60],[-0.39,0.86],[-0.51,0.47],[-0.79,-0.05]],
  wolf: [[-0.79,-0.91],[-0.33,-0.61],[0.31,-0.61],[0.80,-0.91],[0.87,-0.18],[0.62,0.25],[0.35,0.37],[0,0.88],[-0.35,0.37],[-0.62,0.25],[-0.87,-0.18]],
  lion: [[-0.99,-0.57],[-0.54,-0.79],[-0.19,-0.83],[0.11,-0.99],[0.72,-0.77],[0.98,-0.35],[0.86,0.30],[0.48,0.65],[0,0.89],[-0.62,0.66],[-0.89,0.26]],
  bull: [[-0.99,-0.79],[-0.59,-0.54],[0.57,-0.54],[0.99,-0.79],[0.96,-0.06],[0.65,0.16],[0.56,0.69],[0.01,0.89],[-0.56,0.69],[-0.65,0.16],[-0.96,-0.06]],
  dragon: [[-0.96,-0.41],[-0.52,-0.75],[-0.19,-0.54],[0.17,-0.91],[0.30,-0.45],[0.70,-0.50],[0.90,-0.20],[0.55,0.14],[0.89,0.34],[0.45,0.74],[-0.27,0.84],[-0.55,0.64],[-0.36,0.30],[-0.85,0.20]],
  horse: [[-0.79,0.83],[-0.68,-0.09],[-0.29,-0.50],[0.03,-0.93],[0.31,-0.63],[0.66,-0.58],[0.93,-0.23],[0.52,0.20],[0.11,0.15],[0.20,0.86]]
};

function drawCastSymbol(ctx, name, x, y, size, color, angle = 0) {
  const symbols = CAST_SYMBOLS[name] || [];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.lineCap = "square";
  for (const [i, symbol] of symbols.entries()) {
    ctx.save();
    if (i) {
      ctx.translate(i % 2 ? 0.65 : -0.66, 0.35 - i * 0.24);
      ctx.scale(0.47, 0.47);
      ctx.rotate(i % 2 ? 0.31 : -0.29);
    }
    drawCastPrimitive(ctx, symbol, color);
    ctx.restore();
  }
  ctx.restore();
}

function fillCastRect(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function drawCastPrimitive(ctx, symbol, color) {
  const ivory = "#fff4db", dark = "#302139";
  const outline = CAST_POLYGONS[symbol];
  if (outline) {
    poly(ctx, color + "bd", outline, dark, 0.13);
    if (["wolf", "jackal", "yaksha", "lion", "ghost", "bull", "dragon", "shark"].includes(symbol)) {
      const offset = symbol === "shark" || symbol === "dragon" ? 0.49 : 0.24;
      fillCastRect(ctx, ivory, offset - 0.12, -0.19, 0.20, 0.16);
      if (offset < 0.4) fillCastRect(ctx, ivory, -offset - 0.08, -0.19, 0.20, 0.16);
      if (symbol === "yaksha" || symbol === "jackal") line(ctx, ivory, 0.10, -0.24, 0.32, 0.24, 0.32);
    } else line(ctx, ivory, 0.10, -0.15, -0.2, 0.28, 0.22);
    return;
  }
  if (["star", "sun", "spark", "petal", "lotus", "snow", "paw", "wheel", "halo", "rings", "spiral", "void"].includes(symbol)) {
    const spoke = symbol === "snow" ? 6 : symbol === "sun" || symbol === "wheel" ? 8 : 5;
    const black = symbol === "void";
    if (symbol !== "spark") circle(ctx, 0, 0, symbol === "halo" ? 0.9 : 0.57, black ? "#201e3a" : color + "35", color, 0.11);
    for (let i = 0; i < spoke; i++) {
      const a = i * TAU / spoke;
      if (symbol === "snow" || symbol === "spark" || symbol === "wheel") {
        line(ctx, i % 2 ? color : ivory, 0.105, Math.cos(a) * 0.16, Math.sin(a) * 0.16, Math.cos(a), Math.sin(a));
      } else if (symbol === "halo" || symbol === "rings" || symbol === "spiral" || black) {
        ctx.beginPath();
        ctx.arc(0, 0, symbol === "spiral" ? 0.32 + i * 0.13 : 0.63 + (i % 2) * 0.26, a, a + 0.54);
        ctx.strokeStyle = i % 2 ? color : ivory;
        ctx.lineWidth = 0.095;
        ctx.stroke();
      } else {
        poly(ctx, i % 2 ? color : color + "b5", [[Math.cos(a) * 0.27, Math.sin(a) * 0.27],
          [Math.cos(a - 0.32) * 0.83, Math.sin(a - 0.32) * 0.83], [Math.cos(a) * 1.02, Math.sin(a) * 1.02],
          [Math.cos(a + 0.32) * 0.83, Math.sin(a + 0.32) * 0.83]]);
      }
    }
    return;
  }
  if (["square", "seal", "cube", "ruler", "cards", "scroll", "reactor", "bot", "beacon", "lamp", "dial", "helm", "jade"].includes(symbol)) {
    const machine = ["reactor", "bot", "lamp", "beacon"].includes(symbol);
    const angular = ["cube", "jade", "ruler"].includes(symbol);
    const round = symbol === "dial" || symbol === "helm";
    if (round) {
      circle(ctx, 0, 0, 0.84, dark, color, 0.16);
      circle(ctx, 0, 0, 0.53, color + "60", ivory, 0.11);
      line(ctx, ivory, 0.11, 0, 0, 0.32, -0.35);
    } else {
      ctx.rotate(symbol === "cards" ? -0.21 : 0);
      poly(ctx, dark, angular ? [[0,-0.96],[0.83,-0.53],[0.83,0.48],[0,0.96],[-0.83,0.49],[-0.83,-0.53]]
        : [[-0.86,-0.69],[0.72,-0.69],[0.92,-0.39],[0.92,0.78],[-0.86,0.78]], color, 0.14);
      if (machine) {
        fillCastRect(ctx, color + "af", -0.44, -0.42, 0.88, 0.70);
        fillCastRect(ctx, ivory, -0.28, -0.19, 0.56, 0.12);
        line(ctx, color, 0.12, 0,-0.73, 0,-1.02);
      } else {
        line(ctx, color, 0.1, -0.71,-0.42, 0.71,-0.42);
        line(ctx, ivory, 0.1, -0.5,0, 0.52,0);
        line(ctx, color, 0.1, -0.48,0.38, 0.43,0.38);
      }
    }
    return;
  }
  if (symbol === "bomb" || symbol === "ember" || symbol === "fuse") {
    circle(ctx, 0, 0.14, symbol === "fuse" ? 0.45 : 0.73, color + "b8", dark, 0.17);
    line(ctx, ivory, 0.12, 0.12,-0.50, 0.38,-0.86, 0.68,-0.76);
    circle(ctx, 0.71, -0.74, 0.14, ivory);
    return;
  }
  if (symbol === "eye" || symbol === "moon") {
    if (symbol === "moon") {
      poly(ctx, color, [[0.73,-0.83],[-0.10,-0.63],[-0.54,-0.04],[-0.40,0.54],[0.37,0.82],[0.70,0.52],
        [-0.20,0.51],[-0.86,0.06],[-0.77,-0.54],[-0.24,-0.92]], dark, 0.12);
    } else {
      poly(ctx, dark, [[-1,0],[-0.51,-0.47],[0,-0.62],[0.52,-0.47],[1,0],[0.51,0.46],[0,0.58],[-0.51,0.47]], color, 0.12);
      poly(ctx, ivory, [[0,-0.48],[0.25,0],[0,0.48],[-0.25,0]]);
    }
    return;
  }
  if (symbol === "claw" || symbol === "crack" || symbol === "tracks" || symbol === "rain") {
    for (let i = -1; i <= 1; i++) {
      const dx = i * 0.34;
      line(ctx, i ? color : ivory, 0.13, -0.54 + dx, -0.81, -0.15 + dx, -0.18);
      line(ctx, color, 0.11, -0.15 + dx, -0.18, 0.41 + dx, 0.74);
    }
    return;
  }
  if (symbol === "branch" || symbol === "trident" || symbol === "blades" || symbol === "cross" || symbol === "crosshair") {
    for (const sign of [-1, 1]) {
      line(ctx, color, 0.13, 0,0.7, sign * 0.82,-0.65);
      line(ctx, ivory, 0.10, -sign * 0.14,0.46, sign * 0.37,-0.81);
    }
    if (symbol === "crosshair") circle(ctx, 0, 0, 0.83, null, color, 0.09);
    return;
  }
  if (symbol === "umbrella") {
    poly(ctx, color, [[-0.99,0.01],[-0.78,-0.46],[-0.15,-0.82],[0.44,-0.72],[0.95,0.01],[0.50,-0.11],[0,-0.01],[-0.50,-0.12]], dark, 0.1);
    line(ctx, ivory, 0.12, 0,-0.58, 0,0.92);
    return;
  }
  if (symbol === "hook") {
    ctx.beginPath(); ctx.arc(0.18,-0.27,0.56,-0.5,Math.PI * 1.47); ctx.strokeStyle = color; ctx.lineWidth = 0.15; ctx.stroke();
    line(ctx, ivory, 0.12, -0.32,-0.22, -0.9,0.77);
    return;
  }
  // Machinery barrels, cartridge sleeves and ground stamps.
  const tall = symbol === "rounds";
  fillCastRect(ctx, dark, -0.77, -0.6, 1.56, 1.24);
  fillCastRect(ctx, color + "a5", -0.63, -0.48, 1.26, 0.98);
  for (let i = -1; i <= 1; i++) {
    fillCastRect(ctx, i ? color : ivory, tall ? i * 0.35 - 0.12 : -0.73, tall ? -0.56 : i * 0.32,
      tall ? 0.22 : 1.43, tall ? 1.07 : 0.12);
  }
}

function drawCastGeometry(ctx, item, ratio, reducedMotion) {
  const color = item.color;
  const radius = item.radius;
  const aim = item.angle || 0;
  const tell = item.phase === "tell";
  if (item.width && item.toX != null) {
    const width = item.width;
    if (tell) {
      line(ctx, color + "1e", width * 2, item.x, item.y, item.toX, item.toY);
      line(ctx, color + "75", 1.3, item.x, item.y, item.toX, item.toY);
    } else {
      line(ctx, color + "2c", width * 2, item.x, item.y, item.toX, item.toY);
      line(ctx, color, Math.max(3, width * 0.54 * (1 - ratio)), item.x, item.y, item.toX, item.toY);
      line(ctx, "#fff6ed", Math.max(1.5, width * 0.14 * (1 - ratio)), item.x, item.y, item.toX, item.toY);
      if (item.burst) {
        const edge = width * (0.58 + ratio * 0.29);
        for (const side of [-1, 1]) {
          const from = weaponPoint(item, aim, 0, side * edge);
          const to = weaponPoint({x: item.toX, y: item.toY}, aim, 0, side * edge);
          line(ctx, color + "a0", 1.6, from.x, from.y, to.x, to.y);
        }
      }
      if (!reducedMotion) {
        const dist = distance(item, {x: item.toX, y: item.toY});
        for (let i = 1; i < 4; i++) {
          const a = (i * 0.17 + ratio * 0.38) % 1;
          const p = weaponPoint(item, aim, dist * a, (i % 2 ? 1 : -1) * width * 0.42);
          drawCastSymbol(ctx, item.look[2], p.x, p.y, 3 + width * 0.12, color, aim);
        }
      }
    }
  } else if (item.sweep != null) {
    const amount = tell ? 1 : Math.min(1, 0.42 + ratio * 3.7);
    const turn = item.turn || 1;
    const from = aim - turn * item.sweep;
    const to = from + turn * item.sweep * 2 * amount;
    ctx.beginPath();
    ctx.arc(item.x, item.y, radius, from, to, turn < 0);
    ctx.strokeStyle = tell ? color + "78" : color + "7e";
    ctx.lineWidth = tell ? 2 : 13 * (1 - ratio) + 3;
    ctx.stroke();
    if (!tell) {
      ctx.strokeStyle = "#fff2d9";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      if (item.burst) {
        ctx.beginPath();
        ctx.arc(item.x, item.y, Math.max(2, radius - 13 - 14 * ratio), from, to, turn < 0);
        ctx.strokeStyle = color + "b2";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      const tip = weaponPoint(item, to, radius);
      drawCastSymbol(ctx, item.look[2], tip.x, tip.y, 6 + radius * 0.035, color, to);
    }
  } else if (tell) {
    circle(ctx, item.x, item.y, radius, color + "17", color + "84", 1.7);
    const inner = Math.max(2, radius * (1 - ratio * 0.72));
    circle(ctx, item.x, item.y, inner, null, color + "9c", 1.8);
  } else if (item.operation === "area") {
    const outer = Math.max(2, radius * (0.61 + ratio * 0.39));
    circle(ctx, item.x, item.y, outer, color + "15", color + "92", 2.3);
  }
}

const CAST_DISTRIBUTIONS = {
  edge: "line", cross: "cross", split: "cross", wings: "fan", bounce: "bounce", orbit: "orbit", spiral: "orbit",
  fan: "fan", stamp: "stamp", pages: "stamp", nock: "line", firework: "rain", flip: "stamp", smoke: "orbit",
  pounce: "line", landing: "rain", rush: "line", rollout: "orbit", wake: "line", whorl: "orbit", step: "line",
  rain: "rain", waterfall: "rain", flood: "line", surf: "line", chase: "line", lob: "bounce", fork: "fan",
  refraction: "cross", lattice: "grid", scan: "grid", grid: "grid", tether: "line", rail: "line", breath: "fan",
  curtains: "stamp", rake: "cross", howl: "orbit", pin: "stamp", blink: "line", pulse: "orbit", mask: "orbit",
  watch: "orbit", drawCut: "cross", load: "line", volley: "fan", backstep: "line", thread: "line", kindle: "orbit",
  rhythm: "rain", deploy: "grid", overload: "cross", shell: "orbit", screen: "grid", scatter: "fan", salute: "rain",
  crescent: "orbit", doubleRing: "orbit", hail: "rain", blossom: "orbit", wheel: "orbit", hourglass: "stamp",
  upper: "rain", hammer: "line", rift: "cross", hover: "orbit", vortex: "orbit", rise: "rain", collapse: "stamp"
};

function drawCastVisual(ctx, item, reducedMotion) {
  const ratio = clamp(item.age / item.life, 0, 1);
  const stage = item.phase, color = item.color, radius = item.radius;
  const ground = item.follow || item;
  const type = CAST_DISTRIBUTIONS[item.look[1]];
  const reduced = reducedMotion ? 0.45 : 1;
  ctx.save();
  if (stage === "flight") {
    if (item.skillStyle) {
      const hold = item.hold || 0;
      if (ratio > hold) {
        drawSkillTrail(ctx,item.skillStyle,item,{x:item.toX,y:item.toY},(ratio-hold)/(1-hold),color,reducedMotion);
      }
      ctx.restore();
      return;
    }
    const progress = motionPhase(ratio);
    const x = item.x + (item.toX - item.x) * progress;
    const groundY = item.y + (item.toY - item.y) * progress;
    const y = groundY - (reducedMotion ? 17 : 39) * Math.sin(progress * Math.PI);
    circle(ctx, x, groundY, 8 - Math.sin(progress * Math.PI) * 3, "#21162c55");
    drawCastSymbol(ctx, item.look[0], x, y, item.radius, color, ratio * reduced * 1.4);
    ctx.restore();
    return;
  }
  if (stage === "trail") {
    ctx.globalAlpha *= (1 - ratio) * 0.54;
    const back = weaponPoint(item, item.angle, -13 - ratio * 12);
    const motif = item.look[1] === "tether" ? item.look[0] : item.look[2];
    line(ctx, color + "7e", radius * 0.26, back.x, back.y, item.x, item.y);
    drawCastSymbol(ctx, motif, back.x, back.y, Math.max(3.8, radius * 0.44), color, item.angle);
    ctx.restore();
    return;
  }
  if (stage === "prepare" || stage === "tell") {
    ctx.globalAlpha *= 0.42 + ratio * 0.55;
    drawCastGeometry(ctx, item, ratio, reducedMotion);
    if (stage === "prepare") {
      if (item.burst) {
        if (!ground.gallery?.birdCast) drawBurstWindup(ctx, item, ground, ratio, reducedMotion);
        ctx.restore();
        return;
      }
      if (item.skillStyle) {
        if (!showsPhysicalTransformation(ground.gallery?.formTransition)) {
          const pose = avatarPose(ground, reducedMotion);
          const hand = avatarHand(ground, pose, Math.cos(item.angle) < 0)
            || weaponPoint({x:ground.x+pose.x,y:ground.y+pose.y-21-pose.lift},item.angle,15);
          drawSkillPrepare(ctx,item.skillStyle,hand,color,item.angle,ratio,21,reducedMotion);
        }
        ctx.restore();
        return;
      }
      const higher = item.look[3] === "lift" || item.look[3] === "lob" || item.look[3] === "open";
      const y = ground.y - (higher ? 40 : 20) - (ground.gallery?.lift || 0);
      const center = weaponPoint({x: ground.x, y}, item.angle, higher ? 7 : 19);
      if (reducedMotion || !showsPhysicalTransformation(ground.gallery?.formTransition)) {
        drawCastSymbol(ctx, item.look[0], center.x, center.y, (item.burst ? 15 : 11) + ratio * 8, color);
      }
      for (let i = 0; i < (item.burst ? 5 : 3); i++) {
        const point = weaponPoint(center, i * TAU / (item.burst ? 5 : 3) - ratio * reduced,
          radius * (0.95 - ratio * 0.51));
        fill(ctx, i % 2 ? color : "#fff8dc", Math.round(point.x), Math.round(point.y), 3, 3);
      }
    } else if (!item.width && item.sweep == null) {
      drawCastSymbol(ctx, item.look[0], item.x, item.y, Math.max(8, Math.min(18, radius * 0.21)), color);
    }
    ctx.restore();
    return;
  }

  ctx.globalAlpha *= Math.max(0, 1 - ratio * ratio);
  drawCastGeometry(ctx, item, ratio, reducedMotion);
  if (item.skillStyle && (stage === "hit" || stage === "release" || stage === "shape")) {
    if (!item.physicalChange || reducedMotion) drawRosterSkillLayer(ctx,item,ratio,reducedMotion);
    ctx.restore();
    return;
  }
  if (item.burst && stage === "release" && item.operation === "area") {
    drawBurstPattern(ctx, "strike", item.x, item.y, radius,
      reducedMotion ? 1 : Math.min(1, ratio * 2.6), color, item.look[2], true, item.angle);
  }
  const hit = stage === "hit";
  const symbol = hit ? item.look[2] : item.look[type === "grid" || type === "line" ? 0 : 2];
  const span = Math.min(hit ? 33 : 58, radius) * (0.43 + ratio * 0.64);
  const count = reducedMotion ? 2 : item.burst ? 5 : 3;
  const center = {x: item.x, y: item.y - (hit ? 6 : 0)};
  if (hit) {
    const flash = weaponPoint(center, item.angle + (item.targetId % 2 ? -0.72 : 0.72), 9 + ratio * 7);
    if (item.burst) {
      const origin = weaponPoint(flash, item.angle, -span * 0.52);
      const tip = weaponPoint(flash, item.angle, span * 0.88);
      line(ctx, color, 4 * (1 - ratio) + 1, origin.x, origin.y, tip.x, tip.y);
      line(ctx, "#fff3d7", 1.5, origin.x, origin.y, flash.x, flash.y);
    }
    drawCastSymbol(ctx, symbol, flash.x, flash.y, 5.6 + span * 0.24, color);
    for (let i = 0; i < count; i++) {
      const p = weaponPoint(flash, item.angle + (i - (count - 1) * 0.5) * 0.67, span * (0.53 + ratio * 0.48));
      fill(ctx, i % 2 ? color : "#fff5dc", Math.round(p.x), Math.round(p.y), 2.6, 2.6);
    }
    ctx.restore();
    return;
  }
  if (stage === "shape") {
    const big = 12 + (1 - ratio) * 13;
    circle(ctx, center.x, center.y + 9, 26 + ratio * 41, color + "14", color, 3.5 * (1 - ratio) + 1);
    if (reducedMotion || !item.physicalChange) drawCastSymbol(ctx, symbol, center.x, center.y - 18, big, color, 0);
  } else if (!item.width && item.sweep == null) {
    drawCastSymbol(ctx, symbol, center.x, center.y - (type === "rain" ? (1 - ratio) * 27 : 0),
      9 + span * 0.27, color, 0);
  }
  for (let i = 0; i < count; i++) {
    let p;
    const side = i % 2 ? 1 : -1;
    if (type === "grid") p = weaponPoint(center, item.angle, side * span, (i % 3 - 1) * span * 0.71);
    else if (type === "line" || type === "fan") p = weaponPoint(center, item.angle, span * (0.3 + i / count), side * span * i * 0.17);
    else if (type === "cross") p = weaponPoint(center, item.angle + side * 0.85, span * (i % 3 - 1), span * 0.16);
    else if (type === "rain") p = {x: center.x + (i - count * 0.43) * span * 0.46, y: center.y - (1 - ratio) * (16 + i * 5)};
    else p = weaponPoint(center, i * TAU / count + ratio * reduced + (item.targetId || 0) % 7 * 0.08, span);
    if (i % 2 === 0) drawCastSymbol(ctx, symbol, p.x, p.y, 4.2 + span * 0.035, color,
      type === "line" ? item.angle + Math.PI / 2 : 0);
    else fill(ctx, "#fff1ca", Math.round(p.x), Math.round(p.y), 3, 4);
  }
  ctx.restore();
}

function drawCastFormGround(ctx, player, time, reducedMotion) {
  const form = player.gallery?.form;
  if (form?.sprite) return;
  const look = formPresentation(form);
  if (!look) return;
  const color = ROSTER_COLORS[player.gallery.element];
  const [symbol, style] = look;
  const radius = style === "mount" ? 33 : style === "guard" ? 27 : 23;
  const tick = reducedMotion ? 0 : time * 2.2;
  if (style === "wings") {
    ctx.save();
    ctx.globalAlpha *= 0.86;
    drawCastSymbol(ctx, symbol, player.x - Math.cos(player.angle) * 6,
      player.y - (player.gallery.lift || 0) - 19, 26 + Math.sin(tick) * 2, "#e85f69");
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= style === "guard" && !player.weaponShield ? 0.28 : 0.75;
  ctx.translate(player.x, player.y + 10);
  ctx.scale(1, 0.55);
  ctx.rotate(tick);
  circle(ctx, 0, 0, radius, color + "12", color + "75", 1.6);
  if (style !== "weapon" && style !== "blade") {
    for (let i = 0; i < 4; i++) {
      const p = weaponPoint({x: 0, y: 0}, i * Math.PI / 2, radius);
      drawCastSymbol(ctx, symbol, p.x, p.y, 4.2, color);
    }
  }
  ctx.restore();
}

function drawCastFormFront(ctx, player, pose, time, reducedMotion) {
  if (player.gallery?.form?.sprite) return;
  const look = formPresentation(player.gallery?.form);
  if (!look) return;
  const [symbol, style] = look;
  const color = ROSTER_COLORS[player.gallery.element];
  const {x, y} = player;
  const aim = pose.aim;
  const tick = reducedMotion ? 0 : time * 3.8;
  const height = y - pose.lift;
  const pulse = reducedMotion ? 0 : Math.sin(tick) * 3;
  const center = {x: x + pose.x, y: height + pose.y};
  if (style === "mask") {
    const frame = avatarFrame(player, pose);
    // Keep the mask over the eyes while footing and hands keep their own motion.
    const faceY = frame ? frame.y - frame.height * 0.67 : center.y - 24;
    const side = Math.cos(aim) < -0.06 ? -1 : 1;
    drawCastSymbol(ctx, symbol, center.x + side * 3, faceY, symbol === "divingHelm" ? 15 : 13, color);
    return;
  }
  if (style === "companion" || style === "tether") {
    const beside = weaponPoint({...center, y: center.y - 29 + pulse}, aim, style === "tether" ? 24 : -24, 11);
    if (style === "tether") line(ctx, color + "ad", 2, center.x, center.y - 8, beside.x, beside.y);
    const stock = ["lightSword", "dial"].includes(symbol) ? player.gallery.stock || 0 : 0;
    drawCastSymbol(ctx, symbol, beside.x, beside.y, (symbol === "wolf" ? 19 : 12) + stock * 1.2, color);
  } else if (style === "halo" || style === "orbit" || style === "guard") {
    const count = style === "halo" ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const a = tick + i * TAU / count;
      const orbit = style === "halo" ? 24 : 25;
      const p = {x: center.x + Math.cos(a) * orbit, y: center.y - (style === "halo" ? 39 : 18) + Math.sin(a) * 8};
      if (style !== "guard" || player.weaponShield > 0) drawCastSymbol(ctx, symbol, p.x, p.y, style === "guard" ? 10 : 6.8, color);
    }
  } else if (style === "blade" || style === "weapon") {
    const p = weaponPoint({...center, y: center.y - 12}, aim, 24, -8);
    drawCastSymbol(ctx, symbol, p.x, p.y, style === "blade" ? 8.8 : 6.5, color, 0);
  } else if (style === "aerial" || style === "mount") {
    drawCastSymbol(ctx, symbol, center.x + 1, center.y + (style === "mount" ? 11 : 21), style === "mount" ? 15 : 11, color);
  }
}

function castVisualOnGround(item) {
  return item.name === "cast-visual" && (item.phase === "tell" || item.phase === "shape"
    || (item.phase === "release" && ["area", "field"].includes(item.operation)));
}

function drawCastCat(ctx, player, pose, time, reducedMotion) {
  const x = player.x + pose.x, y = player.y - pose.lift + pose.y;
  const color = "#da7b7d";
  const bob = reducedMotion ? 0 : Math.round(Math.sin(time * 14) * 2);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  if (Math.cos(pose.aim) < -0.06) ctx.scale(-1, 1);
  poly(ctx, "#4d334f", [[-17,7],[-20,-6],[-14,-16],[-10,-27],[-3,-21],[6,-22],[14,-28],[18,-17],[20,-7],[15,7],[9,11],[-12,11]], "#21172b", 3);
  fill(ctx, "#241d39", -17, -13, 35, 5);
  fill(ctx, color, -13, -12, 27, 3);
  fill(ctx, "#fff3c9", -3, -5, 4, 4);
  fill(ctx, "#fff3c9", 8, -5, 4, 4);
  fill(ctx, "#f3ac94", 3, 1, 4, 2);
  ctx.restore();
}
