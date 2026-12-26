"use strict";

// Each shot moves through an opening frame, a held frame, and a release frame.
// Coordinates are the actor's shift relative to the default framing.
const BURST_SHOTS = {
  rise: [[-18,55,0.78,-0.03],[0,5,1.03,0],[25,-18,0.90,0.018]],
  bounce: [[-45,10,0.82,0.02],[12,-35,0.95,-0.03],[21,15,0.90,0.016]],
  slide: [[-80,6,1.00,0],[-4,0,1.06,0],[49,4,0.94,0.015]],
  press: [[5,17,0.77,0],[-19,13,1.14,-0.015],[26,-5,0.90,0]],
  chase: [[50,7,0.96,-0.05],[-38,3,0.93,-0.025],[-77,-10,0.82,-0.01]],
  orbit: [[-65,4,0.90,-0.07],[15,0,0.99,0.04],[-14,18,0.95,-0.01]],
  drop: [[12,-43,0.84,0.03],[-18,-12,1.07,-0.02],[8,49,0.83,0]],
  reveal: [[-40,33,1.09,0],[15,1,1.04,-0.02],[-47,-5,0.91,0]],
  side: [[-57,23,0.86,0],[-34,5,0.95,0],[77,4,1.01,0]],
  pullback: [[13,37,1.10,-0.015],[-9,7,0.92,0],[-56,0,0.78,0]],
  split: [[-40,18,0.92,0.045],[21,14,1.02,-0.035],[-61,-5,0.86,0.015]],
  overhead: [[-10,-37,0.84,0],[5,12,0.91,0.025],[-19,35,0.81,0]],
  still: [[0,15,0.96,0],[3,12,1.00,0],[-10,12,0.95,0]]
};

// Lean, crouch/lift, torso turn and framing of the gesture near the casting hand.
const BURST_ACTING = {
  raise: [-3, 5, -0.055, 11, -53], toss: [-4, 4, -0.09, 17, -33],
  beckon: [1, 1, 0.045, 19, -29], unfold: [1, 0, 0.05, 15, -31],
  draw: [-5, -1, -0.065, 22, -30], flourish: [2, 4, 0.13, 22, -38],
  vault: [2, 11, 0.04, 21, -35], cross: [-4, -2, 0.06, 7, -32],
  sheath: [-1, -1, -0.065, 13, -20], gather: [-1, 3, -0.028, 18, -29],
  mark: [2, 2, 0.055, 22, -35], point: [3, 1, 0.05, 26, -34],
  step: [6, 2, 0.05, 21, -25], mask: [0, 2, -0.035, 10, -43],
  unsheathe: [-4, 2, -0.09, 5, -32], brace: [-3, -3, 0.09, 24, -26],
  open: [0, 5, 0.06, 22, -38], turn: [3, 3, 0.14, 19, -27],
  fist: [-6, -3, -0.13, 18, -24], press: [3, 1, 0.08, 20, -18],
  pour: [3, 2, 0.08, 23, -26], present: [1, 2, 0.04, 21, -30],
  thrust: [-4, 1, -0.07, 21, -22]
};

// Relative hand and body accents during preparation, measured in sprite pixels.
// The last accent is held until release. Partner hands follow the same path on the map.
const BURST_GESTURE_KEYS = {
  raise: [[0.23,-4,3,-3,-2],[0.63,1,-8,0,4],[1,0,-5,2,3]],
  toss: [[0.28,-11,5,-4,-2],[0.69,-7,-6,-2,2],[1,13,-11,4,2]],
  beckon: [[0.24,9,4,3,0],[0.56,-4,-3,0,2],[1,4,-1,2,0]],
  unfold: [[0.28,-12,6,-2,-1],[0.68,-3,4,0,1],[1,12,-5,3,0]],
  draw: [[0.29,10,7,3,0],[0.65,7,-2,-4,-2],[1,-7,0,-6,-1]],
  flourish: [[0.24,11,3,2,-2],[0.63,-8,-10,-4,3],[1,10,-7,6,2]],
  vault: [[0.24,-6,9,-2,-8],[0.59,1,-8,8,9],[1,7,-2,7,6]],
  cross: [[0.26,13,7,3,-2],[0.69,-7,0,-3,-3],[1,-4,-4,0,3]],
  sheath: [[0.25,8,-2,1,2],[0.62,-11,10,-4,-4],[1,-9,6,-3,-3]],
  gather: [[0.25,8,1,3,1],[0.66,-4,1,-2,2],[1,-7,-5,-2,4]],
  mark: [[0.24,-4,4,-3,0],[0.53,8,-4,1,2],[1,7,-10,4,3]],
  point: [[0.23,-7,8,-2,-1],[0.55,-2,-8,-2,4],[1,11,-1,5,1]],
  step: [[0.28,-3,7,-9,-4],[0.64,-9,2,0,5],[1,8,-3,8,3]],
  mask: [[0.25,11,12,0,-2],[0.60,4,3,-2,4],[1,-4,-3,-1,2]],
  unsheathe: [[0.30,-6,12,-4,-2],[0.64,-4,-5,-1,3],[1,12,-11,5,4]],
  brace: [[0.24,7,2,2,-3],[0.66,-6,3,-5,-5],[1,4,0,3,-2]],
  open: [[0.27,-10,9,-3,-3],[0.58,4,-4,1,4],[1,12,-1,5,4]],
  turn: [[0.25,10,4,-6,-1],[0.62,-12,-6,4,4],[1,6,0,7,1]],
  fist: [[0.23,-12,2,-6,0],[0.66,-14,6,-7,-4],[1,-5,-5,-1,4]],
  press: [[0.22,-3,-7,-2,2],[0.63,3,-3,0,1],[1,9,11,5,-5]],
  pour: [[0.26,-9,9,-3,-2],[0.68,3,-5,1,3],[1,10,4,3,0]],
  present: [[0.24,-9,8,-3,0],[0.63,-2,2,1,1],[1,8,-3,3,3]],
  thrust: [[0.28,6,7,-3,-2],[0.64,-12,2,-6,-1],[1,10,-2,7,2]]
};

const BURST_RELEASE_SPANS = {
  bird: 0.16, meteor: 0.37, familiar: 0.24, fireworks: 0.24, rain: 0.24, hail: 0.24,
  stage: 0.26, dragon: 0.25, mask: 0.26, pendulum: 0.26, rift: 0.22, column: 0.23
};

function burstShotFrame(shot, stage, release, paired, side, reducedMotion) {
  if (reducedMotion) return {x: 0, y: 13, zoom: 0.94, roll: 0};
  const [opening, held, ending] = BURST_SHOTS[shot];
  const a = release > 0 ? held : opening, b = release > 0 ? ending : held;
  const q = motionPhase(release > 0 ? release : stage);
  const [x, y, zoom, roll] = a.map((v, i) => v + (b[i] - v) * q);
  return {x: x * side * (paired ? 0.43 : 1), y: y * (paired ? 0.6 : 1), zoom, roll: roll * side};
}

function burstActingPose(cue, t, release, side, reducedMotion) {
  const [lean, lift, tilt, gripX, gripY] = BURST_ACTING[cue];
  const load = motionPhase(t / 0.69) * (1 - 0.88 * release);
  const force = reducedMotion ? 0.42 : 1;
  const anticipation = cue === "vault" ? Math.sin(Math.PI * clamp(t / 0.94, 0, 1)) : load;
  let previous = [0,0,0,0,0], next = previous;
  for (const key of BURST_GESTURE_KEYS[cue]) {
    next = key;
    if (t <= key[0]) break;
    previous = key;
  }
  const blend = motionPhase((t - previous[0]) / Math.max(0.01, next[0] - previous[0]));
  const [handX, handY, shift, height] = next.slice(1).map((v,i) => previous[i+1] + (v - previous[i+1]) * blend);
  return {x: (lean * anticipation + (shift + release * 7) * load) * side * force,
    lift: (lift * anticipation + height * load) * force, tilt: tilt * load * side * force,
    gripX: (gripX + handX * force) * side, gripY: gripY + handY * force, handX: handX * side, handY, load};
}

function drawBurstCue(ctx, scene, pose, x, y, scale, t, reducedMotion) {
  if (scene.bird || scene.airborne || t > 1) return;
  const cue = scene.plan[0];
  const side = Math.cos(scene.direction) < 0 ? -1 : 1;
  const color = burstCutColor(scene);
  const [count, strength] = scene.plan.slice(3);
  const sx = x + (pose.gripX + pose.x) * scale, sy = y + (pose.gripY - pose.lift) * scale;
  const p = motionPhase(t);
  const appear = motionPhase((t - 0.13) / 0.26);
  if (!appear) return;
  const size = (11 + 17 * p) * strength;
  ctx.save();
  ctx.globalAlpha *= appear * (0.74 + t * 0.26);
  if (cue === "mask") {
    drawCastSymbol(ctx, scene.look?.[0] || scene.profile?.motif, x + side * (39 - p * 31), y - (42 + p * 6) * scale,
      size * 0.96, color, side * (1 - p) * 0.5);
  } else if (cue === "draw" || cue === "sheathe" || cue === "unsheathe" || cue === "thrust") {
    const reach = size * (1.6 + 2.1 * p);
    const up = cue === "unsheathe" ? -size * 0.62 : 0;
    line(ctx, color + "78", 5.5, sx - reach * 0.4 * side, sy - up, sx + reach * side, sy + up);
    line(ctx, "#fff1d9", 1.6, sx, sy, sx + reach * side, sy + up);
    drawCastSymbol(ctx, cue === "draw" ? "star" : scene.look?.[0] || scene.profile?.motif,
      sx + reach * side, sy + up, size * 0.47, color);
  } else if (cue === "mark" || cue === "unfold" || cue === "flourish") {
    const marks = Math.min(6, count + 1);
    for (let i = 0; i < marks; i++) {
      const q = motionPhase((t - 0.066 * i) / 0.5);
      if (q === 0) continue;
      const dx = (i - (marks - 1) / 2) * size * 0.93;
      drawCastSymbol(ctx, scene.look?.[0] || scene.profile?.motif,
        sx + dx * q, sy - 10 - Math.sin(i / marks * Math.PI) * size * 1.1,
        size * (0.35 + q * 0.21), color, side * (q - 1) * 0.7);
    }
  } else {
    const turn = reducedMotion ? 0 : t * (cue === "turn" ? 4.1 : 1.55);
    for (let i = 0; i < Math.min(8, count + 2); i++) {
      const a = i * 2.39996 + turn;
      const radius = size * (2.4 - p * 1.76) * (0.76 + i % 3 * 0.16);
      const px = sx + Math.cos(a) * radius, py = sy + Math.sin(a) * radius * 0.73;
      line(ctx, i % 2 ? color : "#fff3d4", 1.7, px, py, px + (sx - px) * 0.30, py + (sy - py) * 0.30);
    }
    glow(ctx, color + "56", sx, sy, size * 1.31);
    drawCastSymbol(ctx, scene.look?.[0] || scene.profile?.motif, sx, sy, size * 0.73, color, turn * 0.3);
  }
  ctx.restore();
}

function drawBurstRelease(ctx, scene, x, y, span, t, reducedMotion) {
  const [, , effect, count, strength] = scene.plan;
  const side = Math.cos(scene.direction) < 0 ? -1 : 1;
  const color = burstCutColor(scene), core = "#fff2d8";
  const motif = scene.look?.[2] || scene.profile?.motif || "star";
  const emblem = scene.look?.[0] || scene.profile?.motif || motif;
  const r = span * strength;
  const to = r * (0.5 + t * 0.82);
  const ink = (symbol, dx, dy, size, angle = 0) =>
    drawCastSymbol(ctx, symbol, x + dx * side, y + dy, Math.max(2, size), color, angle);
  const mark = (dx, dy) => [x + dx * side, y + dy];
  const trace = (ax, ay, bx, by, width, light = color) =>
    line(ctx, light, width, ...mark(ax, ay), ...mark(bx, by));
  const frame = (points, fillColor, lineColor, width) =>
    poly(ctx, fillColor, points.map(([a,b]) => mark(a,b)), lineColor, width);
  ctx.save();
  ctx.globalAlpha *= 0.96 - t * 0.60;
  switch (effect) {
    case "drawCut": {
      const length = r * (1.25 + t * 2.55);
      // Dark reality-cleave rift bordered by blazing element + white-hot core.
      frame([[-length,38],[length,-47],[length*0.64,-6],[-length*0.72,58]], color + "cc", "#150a28", 2.2);
      frame([[-length*0.92,35],[length*0.92,-43],[length*0.52,-18],[-length*0.58,47]], "#0c071c", core, 1.8);
      trace(-length,34,length,-42,3.8,core);
      if (!reducedMotion) {
        for (let i = -2; i <= 2; i++) {
          const sx = i * length * 0.28, sy = -i * 11 + (i % 2 ? -14 : 14);
          ink("lightningCut", sx, sy, 9 + (2 - Math.abs(i)) * 4, side * 0.65);
        }
      }
      ink("lightningCut", to * 0.43, -26, r * 0.48, side * 0.81);
      break;
    }
    case "slashes":
    case "claws": {
      const claws = effect === "claws";
      for (let i = 0; i < count; i++) {
        const q = motionPhase((t - i * 0.065) / 0.36);
        if (!q) continue;
        const d = (i - (count - 1) / 2) * r * (claws ? 0.31 : 0.24);
        const flip = claws || i % 2 === 0 ? 1 : -1;
        frame([[-to * 0.68,d+flip*r*.61],[to*.42,d],[to*1.24,d-flip*r*.50],[to*.62,d+flip*r*.16]],
          i % 2 ? color + "d4" : color + "b0", "#170e26", 1.8);
        trace(-to * 0.62,d+flip*r*.57,to*1.22,d-flip*r*.49,2.2 + 2.4*q,core);
        if (!reducedMotion && q > 0.35) {
          ink(motif, to * 0.78, d - flip * r * 0.28, 7 + q * 6, side * flip * 0.4);
        }
      }
      break;
    }
    case "rift": {
      const teeth = Array.from({length: count + 2}, (_, i) =>
        [-to * 1.15 + i * to * 2.3 / (count + 1), (i % 2 ? 1 : -1) * r * 0.28 + (i % 3 - 1) * 14]);
      frame([...teeth, ...teeth.toReversed().map(([a,b]) => [a,b+14+t*22])], "#090a22", color, 3.2);
      frame(teeth.map(([a,b]) => [a*0.92,b+5+t*6]), null, core, 1.8);
      for (const [i, [a,b]] of teeth.entries()) {
        ink(motif,a,b - r*0.36,8+i*0.9,side*i*0.35);
        if (!reducedMotion && i % 2 === 0) fill(ctx, core, ...mark(a, b + 8), 3, 3);
      }
      break;
    }
    case "arrows":
    case "volley": {
      const spread = effect === "arrows" ? 0.27 : 0.18;
      for (let i = 0; i < count; i++) {
        const q = motionPhase((t - i * (effect === "volley" ? 0.088 : 0.032)) / 0.56);
        if (!q) continue;
        const dx = q * r * 2.55, dy = (i - (count - 1) / 2) * dx * spread;
        trace(dx-r*(0.8+q*0.42),dy*0.64,dx,dy,effect === "arrows" ? 3.2 : 6.4);
        trace(dx-r*.38,dy*.94,dx,dy,2.2,core);
        ink(motif,dx,dy,12 + q * 10,side*Math.PI/2);
        if (q > 0.72) partnerArc(ctx, ...mark(dx, dy), 14 + (q - 0.72) * 32, 0.55, 0, TAU, core, 1.8);
      }
      break;
    }
    case "hail":
    case "rain":
    case "storm": {
      for (let i = 0; i < count; i++) {
        const q = motionPhase((t - i % 3 * 0.11) / 0.64);
        if (!q) continue;
        const a = (i - (count - 1) / 2) * r * (count > 6 ? 0.37 : 0.56);
        const h = -r * (1.6 - q * 2.0) - i % 2 * 19;
        if (effect === "storm") {
          trace(a-r*.18,h-r*1.6,a+r*.14,h-r*.78,4.2,core);
          trace(a+r*.14,h-r*.78,a-r*.08,h-r*.68,6.8);
          trace(a-r*.08,h-r*.68,a,h,4.8,core);
        } else {
          trace(a-r*.15,h-r*.82,a,h,effect === "hail" ? 7.6 : 3.2);
          trace(a-r*.08,h-r*.48,a,h,1.8,core);
        }
        ink(motif,a,h,effect === "hail" ? 18 : 13,side*i*0.18);
        if (q > 0.78) {
          partnerArc(ctx, ...mark(a, h + 4), 12 + (q - 0.78) * 34, 0.44, 0, TAU, core, 1.8);
        }
      }
      break;
    }
    case "fireworks":
    case "bloom": {
      for (let i = 0; i < count; i++) {
        const q = motionPhase((t - i * 0.072) / 0.48);
        if (!q) continue;
        const a = i * 2.39996, dx = Math.cos(a) * to * 0.78, dy = Math.sin(a) * to * 0.68;
        if (effect === "bloom") trace(dx,dy+r*.58,dx,dy,2.4);
        partnerArc(ctx, ...mark(dx, dy), r * q * 0.34, 0.78, 0, TAU, color + "88", 1.8);
        for (let petal = 0; petal < (reducedMotion ? 5 : 8); petal++) {
          const angle = petal * TAU / (reducedMotion ? 5 : 8) + i * 0.4;
          const rayon = r * q * (0.31 + i % 3 * 0.12);
          const endX = dx + Math.cos(angle) * rayon, endY = dy + Math.sin(angle) * rayon;
          if (effect === "fireworks") {
            trace(dx,dy,endX,endY,2.4,petal%2 ? color : core);
            circle(ctx, ...mark(endX, endY), 2.8, core);
          } else ink(motif,endX,endY,9 + q * 5.5,angle);
        }
        ink(emblem,dx,dy,10);
      }
      break;
    }
    case "prism":
    case "lattice": {
      let last;
      for (let i = 0; i < count; i++) {
        const a = i * TAU / count + t * 0.36;
        const dx = effect === "lattice" ? (i % 3 - 1) * to : Math.cos(a) * to;
        const dy = effect === "lattice" ? (Math.floor(i / 3) - 0.6) * to * 0.91 : Math.sin(a) * to * 0.65;
        if (last) {
          trace(last.dx,last.dy,dx,dy,effect === "lattice" ? 4.4 : 2.6);
          trace(last.dx,last.dy,dx,dy,1.2,core);
        }
        trace(0,0,dx,dy,1.8,core);
        ink(motif,dx,dy,r * 0.21 + i % 3 * 6,i * 0.1);
        circle(ctx, ...mark(dx, dy), 4.5, core, color, 1.5);
        last = {dx, dy};
      }
      break;
    }
    case "ward":
    case "seal":
    case "sigil": {
      const corners = effect === "seal" ? 4 : effect === "ward" ? 6 : 8;
      const points = Array.from({length: corners}, (_, i) => {
        const a = i * TAU / corners + (effect === "seal" ? Math.PI / 4 : -Math.PI / 2);
        return [Math.cos(a) * to, Math.sin(a) * to * (effect === "ward" ? 0.97 : 0.59)];
      });
      frame(points, color + "38", color, 5.5 - t * 2);
      frame(points.map(([a,b])=>[a*.82,b*.82]), null, core, 2.0);
      for (const [a,b] of points) {
        ink(motif,a,b,13 + 3.5 * t);
        trace(0, 0, a * 0.82, b * 0.82, 1.1, color + "66");
      }
      ink(emblem,0,0,r*.44);
      break;
    }
    case "wave":
    case "column": {
      for (let i = 0; i < count; i++) {
        const h = r * (0.34 + i * 0.13), front = to * (1.18 - i * 0.14);
        const points = effect === "wave"
          ? [[-to,-h*.22],[-to*.27,-h*.2],[front*.53,-h],[front,-h*.54],[front*.66,-h*.14],[front,h*.26],[front*.38,h*.55],[-to,h*.29]]
          : [[-to,-h*.32],[-to*.38,-h],[front*.76,-h*.57],[front,h*.19],[front*.63,h*.54],[-to*.43,h]];
        frame(points, color + (i % 2 ? "8a" : "58"), i === 0 ? core : color, i === 0 ? 3.4 : 2.2);
        trace(-to * 0.4, -h * 0.12, front * 0.85, -h * 0.25, 2.0, "#eafbff");
        ink(motif,front,-h*.28,r*.21);
      }
      break;
    }
    case "familiar":
    case "dragon":
    case "wings": {
      if (effect === "wings") {
        for (const sign of [-1,1]) {
          // Layered primary + secondary feathered pinions.
          frame([[0,16],[to*0.78,sign*r*.72],[to*1.52,sign*r*1.18],[to*1.12,sign*r*.38],[to*.82,sign*r*.76],[to*.45,sign*r*.21]],
            color + "cc", "#190814", 2.0);
          frame([[to*0.18,10],[to*0.72,sign*r*.46],[to*1.18,sign*r*.78],[to*0.86,sign*r*.24],[to*0.42,sign*r*.16]],
            core + "66", core, 1.4);
        }
        partnerArc(ctx, x, y, to * 0.45, 0.72, 0, TAU, core, 2.2);
      } else if (effect === "dragon") {
        for (let i = 8; i >= 0; i--) {
          const tail = to - i * r * 0.23;
          ink("fireFeathers", tail, Math.sin(i * 0.65 + t * 5) * r * 0.26, r * (0.23 + (8-i)*0.038), side * 0.4);
        }
      } else {
        for (let i = count; i > 0; i--) ink(emblem,to*(0.5-i*0.32),(i%2?1:-1)*r*0.19,r*(0.20+i*0.075));
      }
      ink(emblem,to*0.53,-r*.12,r*(effect === "dragon" ? 0.80 : 0.72),side*0.12);
      break;
    }
    case "cyclone":
    case "moonRing":
    case "wheel": {
      const tilt = effect === "wheel" ? 0.33 : effect === "moonRing" ? 0.69 : 0.49;
      glow(ctx, color + "55", x, y, to * 0.78);
      for (let i = 0; i < Math.min(6,count+1); i++) {
        const radius = to * (0.42 + i * 0.16);
        partnerArc(ctx,x,y+(effect === "cyclone" ? -i*10 : 0),radius,tilt,t*side*3.2+i*.39,
          effect === "moonRing" ? Math.PI*1.64 : Math.PI*1.32,i === 0 ? core : color,6.6-i*.55);
        ink(motif,Math.cos(t*5+i)*radius,Math.sin(t*5+i)*radius*tilt,11+i*1.4);
      }
      ink(emblem,0,0,r*.47);
      break;
    }
    case "pendulum":
    case "lantern":
    case "bubbles":
    case "mask": {
      const tall = effect === "pendulum" ? 1.24 : effect === "bubbles" ? 0.8 : 0.53;
      if (effect === "mask") partnerArc(ctx, x, y - r * 0.35, to * 0.78, 0.62, 0, TAU, core, 2.4);
      for (let i = 0; i < count; i++) {
        const dx = (i - (count - 1) / 2) * r * 0.49 + Math.sin(i+t*2) * r * 0.19;
        const dy = -to * tall + (i % 3) * r * 0.3;
        if (effect === "bubbles") {
          circle(ctx,...mark(dx,dy),15+i%3*7,color+"42",core,2.2);
          circle(ctx,...mark(dx-4,dy-4),3.5,"#ffffffcc");
        } else trace(dx,dy+r*.98,dx,dy,3.0,i % 2 ? color : core);
        ink(emblem,dx,dy,(effect === "mask" ? 0.62 : 0.36)*r,side*(t-.5)*.28);
      }
      break;
    }
    case "crater": {
      partnerArc(ctx,x,y,to*1.12,0.40,0,TAU,color,8.6*(1-t)+1.8);
      partnerArc(ctx,x,y,to*.78,0.40,0,TAU,core,2.8);
      for (let i = 0; i < count+6; i++) {
        const a = i * TAU / (count+6);
        trace(0,0,Math.cos(a)*to*1.08,Math.sin(a)*to*.44,2.8,i % 2 ? color : core);
        ink(motif,Math.cos(a)*to*.86,Math.sin(a)*to*.42-r*.48*(1-t),11+i%3*4);
      }
      break;
    }
    case "stage": {
      for (let i = 0; i < count; i++) {
        const xx = (i - (count - 1) / 2) * to * 0.56;
        frame([[xx-44,to*.44],[xx+38,to*.44],[xx+14,-to*1.08],[xx-10,-to*1.08]],
          color+"44",i%2 ? color : core,1.6);
        ink(emblem,xx,-to*.25+Math.sin(t*5+i)*11,23+i%3*4);
      }
      break;
    }
  }
  ctx.restore();
}
