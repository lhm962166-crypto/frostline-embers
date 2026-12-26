"use strict";

const avatarCache = new Map();

function avatarNeighbors(i, width, size, visit) {
  if (i % width > 0) visit(i - 1);
  if (i % width < width - 1) visit(i + 1);
  if (i >= width) visit(i - width);
  if (i < size - width) visit(i + width);
}

// 5-tier Genshin body-type height ratios (shortFemale, mediumFemale, mediumMale, tallFemale, tallMale).
const AVATAR_BODY_TIERS = {
  shortFemale: 0.73,
  mediumFemale: 0.87,
  mediumMale: 0.90,
  tallFemale: 1.00,
  tallMale: 1.04
};

const AVATAR_BODY_BY_ID = {
  "01": "tallMale", "02": "shortFemale", "03": "mediumFemale", "04": "mediumFemale", "05": "mediumFemale",
  "06": "mediumMale", "07": "mediumMale", "08": "tallFemale", "09": "tallFemale", "10": "tallMale",
  "11": "tallMale", "12": "tallMale", "13": "mediumFemale", "14": "mediumMale", "15": "tallMale",
  "16": "tallMale", "17": "mediumMale", "18": "tallFemale", "19": "mediumMale", "20": "mediumFemale",
  "21": "mediumMale", "22": "tallFemale", "23": "tallFemale", "24": "mediumMale", "25": "mediumFemale",
  "26": "tallMale", "27": "tallFemale", "28": "mediumFemale", "29": "tallFemale", "30": "tallMale",
  "31": "tallFemale", "32": "tallFemale", "33": "mediumFemale", "34": "mediumFemale", "35": "tallFemale",
  "36": "mediumMale", "37": "tallMale", "38": "mediumFemale", "39": "tallMale", "40": "mediumFemale",
  "41": "mediumMale", "42": "mediumMale", "43": "tallFemale", "44": "mediumMale", "45": "tallMale",
  "46": "mediumFemale"
};

function avatarBodyScale(file) {
  if (!file) return 1;
  const tier = AVATAR_BODY_BY_ID[file.slice(0, 2)];
  return AVATAR_BODY_TIERS[tier] || 1;
}

function hasTransparentBackground(pixels, width, height) {
  const corners = [0, width - 1, (height - 1) * width, height * width - 1];
  let transparentCorners = 0;
  for (const idx of corners) {
    if (pixels[idx * 4 + 3] < 32) transparentCorners++;
  }
  return transparentCorners >= 2;
}

function isGoldBgPixel(pixels, i) {
  const p = i * 4;
  if (pixels[p + 3] < 24) return true;
  const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
  return r >= 175 && g >= 100 && r - b >= 60 && g - b >= 32 && r - g <= 125;
}

function hasGoldSunburstCard(pixels, width, height) {
  const marginX = Math.max(4, Math.floor(width * 0.08));
  const marginY = Math.max(4, Math.floor(height * 0.08));
  let hits = 0, samples = 0;
  for (let x = marginX; x < width - marginX; x += Math.max(1, Math.floor(width / 24))) {
    for (const y of [marginY, height - 1 - marginY]) {
      const i = y * width + x, p = i * 4;
      if (pixels[p + 3] >= 24) {
        samples++;
        if (isGoldBgPixel(pixels, i)) hits++;
      }
    }
  }
  return samples >= 8 && hits / samples >= 0.55;
}

// Preserve native transparent PNGs; for legacy gold-background PNGs (including rounded sunburst cards), key out connected gold.
function maskAvatarPixels(pixels, width, height) {
  const size = width * height;
  const mask = new Uint8Array(size);
  const queue = new Int32Array(size);
  const rawTransparent = hasTransparentBackground(pixels, width, height);
  const goldCard = rawTransparent && hasGoldSunburstCard(pixels, width, height);
  const transparent = rawTransparent && !goldCard;
  let tail = 0;

  if (transparent) {
    for (let i = 0; i < size; i++) {
      if (pixels[i * 4 + 3] < 24) {
        mask[i] = 1;
        pixels[i * 4 + 3] = 0;
      }
    }
  } else {
    function visitGold(i) {
      if (mask[i]) return;
      if (!isGoldBgPixel(pixels, i)) return;
      mask[i] = 1;
      queue[tail++] = i;
    }
    if (goldCard) {
      // Seed inside the thin rounded card border so the sunburst behind the character is keyed out.
      const padX = Math.max(3, Math.floor(width * 0.04));
      const padY = Math.max(3, Math.floor(height * 0.04));
      for (let x = padX; x < width - padX; x++) {
        visitGold(padY * width + x);
        visitGold((height - 1 - padY) * width + x);
      }
      for (let y = padY; y < height - padY; y++) {
        visitGold(y * width + padX);
        visitGold(y * width + width - 1 - padX);
      }
      // Also clear the outer thin card border itself.
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (x < padX || x >= width - padX || y < padY || y >= height - padY) {
            const idx = y * width + x;
            mask[idx] = 1;
            pixels[idx * 4 + 3] = 0;
          }
        }
      }
    } else {
      for (let x = 0; x < width; x++) {
        visitGold(x);
        visitGold(size - width + x);
      }
      for (let y = 0; y < height; y++) {
        visitGold(y * width);
        visitGold(y * width + width - 1);
      }
    }
    for (let i = 0; i < tail; i++) avatarNeighbors(queue[i], width, size, visitGold);
  }

  // Ignore detached flecks and shadows when aligning the player to the floor.
  const components = new Int32Array(size);
  const componentSizes = [0];
  let largest = 0, largestSize = 0, id = 0;
  for (let i = 0; i < size; i++) {
    if (mask[i] || components[i]) continue;
    id++;
    tail = 0;
    function collect(j) {
      if (mask[j] || components[j]) return;
      components[j] = id;
      queue[tail++] = j;
    }
    collect(i);
    for (let j = 0; j < tail; j++) avatarNeighbors(queue[j], width, size, collect);
    componentSizes.push(tail);
    if (tail > largestSize) [largest, largestSize] = [id, tail];
  }
  const minRatio = transparent ? 0.03 : 0.08;
  const maxRatio = transparent ? 0.95 : 0.83;
  if (largestSize < size * minRatio || largestSize > size * maxRatio) return null;

  const keep = new Set([largest]);
  if (transparent) {
    const minAccessory = Math.max(24, Math.round(largestSize * 0.03));
    for (let c = 1; c < componentSizes.length; c++) {
      if (componentSizes[c] >= minAccessory) keep.add(c);
    }
  }

  let left = width, top = height, right = -1, bottom = -1;
  for (let i = 0; i < size; i++) {
    if (!keep.has(components[i])) {
      pixels[i * 4 + 3] = 0;
      continue;
    }
    // Defringe legacy gold-background boundary pixels so outlines stay crisp without yellow halos.
    if (!transparent) {
      let touchesBg = false;
      avatarNeighbors(i, width, size, n => { if (!keep.has(components[n])) touchesBg = true; });
      if (touchesBg) {
        const p = i * 4;
        const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
        if (r > b + 36 && g > b + 20) {
          pixels[p] = Math.round(r * 0.35 + 24 * 0.65);
          pixels[p + 1] = Math.round(g * 0.35 + 18 * 0.65);
          pixels[p + 2] = Math.round(b * 0.45 + 32 * 0.55);
        }
      }
    }
    const x = i % width, y = Math.floor(i / width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return {left, top, width: right - left + 1, height: bottom - top + 1, transparent};
}

function loadAvatar(file) {
  if (file) loadAvatarTexture(file, AVATAR_TEXTURES[file], AVATAR_RIGS[file.slice(0, 2)]);
}

function loadAvatarTexture(file, texture, rig = null) {
  if (!texture || avatarCache.has(file)) return;
  const entry = {sprite: null};
  avatarCache.set(file, entry);
  const image = new Image();
  image.onload = () => {
    const buffer = document.createElement("canvas");
    buffer.width = image.naturalWidth;
    buffer.height = image.naturalHeight;
    const ctx = buffer.getContext("2d", {willReadFrequently: true});
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, buffer.width, buffer.height);
    const box = maskAvatarPixels(pixels.data, buffer.width, buffer.height);
    if (!box) return;
    ctx.putImageData(pixels, 0, 0);
    // Skip legacy 3:2 weapon-erase polygons on transparent-background portraits and use a proportional hand anchor.
    const useLegacyRig = rig && !box.transparent;
    const effectiveRig = useLegacyRig ? rig : {
      hand: [Math.round(box.left + box.width * 0.68), Math.round(box.top + box.height * 0.52)]
    };
    const bounds = useLegacyRig ? cutAvatarEquipment(ctx, box, rig) : box;
    entry.sprite = {buffer, rig: effectiveRig, ...bounds};
  };
  // Embedded textures keep the temporary Canvas readable when playing from a local file.
  image.src = "data:image/png;base64," + texture;
}

function cutAvatarEquipment(ctx, box, rig) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const points of rig.erase) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  for (const {color, points} of rig.patch || []) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  const pixels = ctx.getImageData(box.left, box.top, box.width, box.height);
  const {data} = pixels;
  const size = box.width * box.height;
  const regions = new Uint16Array(size);
  const queue = new Int32Array(size);
  let largest = 0, largestSize = 0, region = 0;
  for (let i = 0; i < size; i++) {
    if (regions[i] || data[i * 4 + 3] < 96) continue;
    region++;
    let end = 1;
    regions[i] = region;
    queue[0] = i;
    for (let j = 0; j < end; j++) {
      avatarNeighbors(queue[j], box.width, size, neighbor => {
        if (regions[neighbor] || data[neighbor * 4 + 3] < 96) return;
        regions[neighbor] = region;
        queue[end++] = neighbor;
      });
    }
    if (end > largestSize) [largest, largestSize] = [region, end];
  }
  const keep = new Set([largest]);
  for (const [x, y] of rig.keep || []) {
    const component = regions[(y - box.top) * box.width + x - box.left];
    if (component) keep.add(component);
  }
  let left = box.width, top = box.height, right = -1, bottom = -1;
  for (let y = 0; y < box.height; y++) {
    for (let x = 0; x < box.width; x++) {
      const index = y * box.width + x;
      if (!keep.has(regions[index])) {
        data[index * 4 + 3] = 0;
        continue;
      }
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  ctx.putImageData(pixels, box.left, box.top);
  return {left: box.left + left, top: box.top + top, width: right - left + 1, height: bottom - top + 1};
}

const AVATAR_MOTIONS = {
  // Time, body lean, forward shift, lift, width, height, weapon angle, weapon reach.
  shot: {time: 0.19, frames: [[0,-0.11,-5,0,1.05,0.96,-0.17,-7],[0.43,-0.04,-2,1,1,1,0.04,-3]]},
  swing: {time: 0.29, frames: [[0,-0.16,-3,0,0.96,1.02,-0.83,-5],[0.28,0.21,8,1,1.03,1,0.44,8],[0.56,0.10,4,0,1,1,0.82,4]]},
  cast: {time: 0.34, priority: 1, frames: [[0,-0.16,-3,2,0.97,1.05,-0.74,1],[0.36,0.11,4,4,1.04,0.97,-0.18,8],[0.73,0,1,1,1,1,0,3]]},
  railShot: {time: 0.23, frames: [[0,-0.19,-8,1,1.05,0.96,-0.20,-10],[0.32,-0.08,-4,2,1,1,-0.07,-5],[0.67,0.04,0,0,1,1,0.05,0]]},
  railSlash: {time: 0.33, frames: [[0,-0.20,-3,0,0.96,1.03,-0.95,-4],[0.28,0.28,10,2,1.07,0.96,0.40,13],[0.56,0.14,6,0,1.02,1,0.81,6]]},
  railThrust: {time: 0.28, frames: [[0,-0.10,-2,1,0.93,1.03,-0.29,-7],[0.27,0.24,10,0,1.08,0.95,0,16],[0.61,0.10,5,0,1,1,0,6]]},
  railClose: {time: 0.44, priority: 1, frames: [[0,-0.25,-5,0,0.92,1.07,-1.13,-5],[0.34,0.26,10,4,1.06,0.94,0.39,14],[0.68,0.13,4,0,1,1,0.85,5]]},
  railOpen: {time: 0.40, priority: 1, frames: [[0,0.17,3,0,0.96,1.05,-0.90,1],[0.28,-0.24,-9,2,1.08,0.91,-0.18,-10],[0.68,-0.07,-3,0,1,1,0.06,-2]]},
  railCross: {time: 0.54, priority: 2, frames: [[0,-0.27,-8,1,1.10,0.91,-0.25,-12],[0.30,0.16,8,4,0.97,1.06,0.65,10],[0.60,-0.12,-3,1,1.02,0.98,-0.39,-4]]},
  lensSnap: {time: 0.23, frames: [[0,-0.12,-4,2,0.95,1.06,-0.33,-3],[0.38,0.08,4,3,1.03,0.98,0.03,6]]},
  lensRelease: {time: 0.37, frames: [[0,-0.22,-9,1,1.06,0.91,-0.13,-7],[0.37,0.13,4,5,0.95,1.07,0.11,11],[0.68,-0.04,-1,2,1,1,-0.04,3]]},
  lensPlant: {time: 0.47, priority: 1, frames: [[0,-0.19,-4,2,0.96,1.07,-0.94,2],[0.34,0.21,7,5,1.02,0.96,-0.04,14],[0.65,0.11,4,3,1,1,0.22,8]]},
  lensScan: {time: 0.25, priority: 2, frames: [[0,-0.16,-5,4,0.96,1.06,-0.09,10],[0.32,-0.06,-2,5,1.02,1.02,0.04,11],[0.72,-0.04,-2,3,1,1,0.02,7]]},
  anchorSwing: {time: 0.35, frames: [[0,-0.22,-3,0,1.04,0.96,-1.02,-7],[0.36,0.32,8,0,1.10,0.90,0.68,10],[0.65,0.19,4,0,1.06,0.94,0.89,5]]},
  anchorSmash: {time: 0.44, frames: [[0,-0.26,-4,4,0.96,1.08,-1.31,-7],[0.31,0.30,8,-3,1.14,0.85,1.33,12],[0.63,0.15,3,-1,1.06,0.94,0.65,4]]},
  anchorLaunch: {time: 0.28, priority: 1, frames: [[0,0.17,-1,-4,1.16,0.83,0.81,-4],[0.44,-0.11,2,3,0.83,1.16,-1.02,2],[0.74,0.06,1,2,0.96,1.06,-0.51,2]]},
  anchorDive: {time: 0.24, priority: 2, frames: [[0,0.24,4,1,0.90,1.12,0.92,8],[0.72,0.36,7,0,0.82,1.18,1.41,10],[1,0.20,3,0,0.98,1.02,1.07,5]]},
  anchorLand: {time: 0.34, priority: 2, frames: [[0,0.22,4,-5,1.24,0.76,1.46,10],[0.35,0.12,2,-2,1.12,0.87,1.01,7],[0.72,-0.05,0,1,0.96,1.04,0.32,2]]},
  anchorQuake: {time: 0.49, priority: 2, frames: [[0,0.28,6,-6,1.29,0.71,1.53,13],[0.36,0.13,3,-2,1.15,0.86,1.05,8],[0.68,-0.06,0,2,0.95,1.07,0.31,2]]},
  emberSwing: {time: 0.34, frames: [
    [0,0,0,0,1,1,0.56,0], [0.14,-0.14,-3,1,0.97,1.03,-1.12,-2],
    [0.25,-0.03,3,1,1,1,-0.12,4], [0.42,0.14,6,0,1.04,0.97,1.22,6],
    [0.67,0.06,2,0,1,1,0.93,2], [1,0,0,0,1,1,0.56,0]
  ]},
  emberReturnSwing: {time: 0.35, frames: [
    [0,0,0,0,1,1,0.56,0], [0.14,0.11,-2,0,0.97,1.03,1.65,-2],
    [0.27,0.01,3,2,1,1,0.14,4], [0.43,-0.15,7,3,1.04,0.97,-1.05,6],
    [0.68,-0.05,3,1,1,1,-0.66,2], [1,0,0,0,1,1,0.56,0]
  ]},
  emberHeavySwing: {time: 0.48, frames: [
    [0,0,0,0,1,1,0.56,0], [0.20,-0.18,-5,2,0.95,1.06,-1.60,-3],
    [0.30,-0.08,-2,4,0.96,1.04,-1.00,0], [0.43,0.20,8,-2,1.08,0.90,0.55,8],
    [0.65,0.10,4,-1,1.03,0.97,1.20,4], [1,0,0,0,1,1,0.56,0]
  ]},
  emberStep: {time: 0.27, frames: [
    [0,0,0,0,1,1,0.56,0], [0.18,-0.13,-3,0,0.98,1.03,-1.28,-3],
    [0.26,0.02,3,2,1,1,-0.42,4], [0.42,0.16,6,2,1.04,0.97,1.18,7],
    [0.72,0.06,2,0,1,1,0.92,2], [1,0,0,0,1,1,0.56,0]
  ]},
  emberHook: {time: 0.33, frames: [
    [0,0,0,0,1,1,0.56,0], [0.24,0.13,-3,3,0.97,1.04,1.62,-3],
    [0.33,-0.02,4,3,1,1,0.48,5], [0.49,-0.17,7,5,1.04,0.96,-1.06,7],
    [0.74,-0.05,2,1,1,1,-0.70,2], [1,0,0,0,1,1,0.56,0]
  ]},
  emberBreak: {time: 0.42, frames: [
    [0,0,0,0,1,1,0.56,0], [0.30,-0.18,-5,5,0.95,1.05,-1.62,-4],
    [0.42,0.14,6,0,1.06,0.94,-0.16,7], [0.53,0.21,8,-3,1.09,0.91,0.82,8],
    [0.76,0.09,3,-1,1.03,0.97,0.98,3], [1,0,0,0,1,1,0.56,0]
  ]},
  emberGather: {time: 0.56, frames: [
    [0,0,0,0,1,1,0.56,0], [0.29,-0.14,-5,-2,1.03,0.94,-0.83,-2],
    [0.51,-0.16,-4,5,0.94,1.08,-1.28,-4], [0.78,-0.16,-4,5,0.94,1.08,-1.28,-4],
    [1,0.19,6,2,1.07,0.93,0.65,7]
  ]},
  emberBird: {time: 0.31, frames: [
    [0,0.12,6,2,1.04,0.97,-0.12,6], [0.25,0.17,7,2,1.06,0.95,1.07,7],
    [0.63,0.05,2,0,1,1,0.85,2], [1,0,0,0,1,1,0.56,0]
  ]},
  rosterReverse: {time: 0.39, frames: [
    [0,0.09,-4,2,1,1,1.16,-3], [0.28,-0.22,6,2,1.04,0.94,-0.85,10], [0.64,-0.08,3,0,1,1,-0.70,2]
  ]},
  rosterThrust: {time: 0.27, frames: [
    [0,-0.13,-5,0,0.97,1.05,-0.25,-6], [0.32,0.19,10,-2,1.08,0.90,0.07,17], [0.57,0.10,5,0,1,1,0.09,8]
  ]},
  rosterThrow: {time: 0.34, frames: [
    [0,-0.14,-4,2,0.96,1.04,-1.14,-6], [0.46,0.18,6,3,1.02,0.96,-0.18,16]
  ]},
  rosterRaise: {time: 0.49, frames: [
    [0,-0.10,-3,3,0.96,1.07,-0.61,-3], [0.42,-0.17,-4,6,0.92,1.12,-1.55,-4],
    [0.68,0.07,1,8,1.03,1.05,-0.65,9]
  ]},
  rosterHeavy: {time: 0.49, frames: [
    [0,-0.14,-4,3,0.96,1.03,-1.06,-5], [0.40,-0.21,-5,7,0.91,1.13,-1.53,-7],
    [0.63,0.28,10,-4,1.17,0.83,0.90,13], [0.82,0.13,4,-2,1.07,0.96,0.60,5]
  ]},
  rosterLeap: {time: 0.50, frames: [
    [0,-0.07,-2,-2,1.12,0.88,-0.37,-4], [0.29,0.08,5,21,0.91,1.11,-0.92,2],
    [0.61,0.12,7,16,0.95,1.06,-0.21,7], [0.81,0.05,4,5,1.03,0.98,0.27,4]
  ]},
  rosterDrop: {time: 0.37, frames: [
    [0,0.14,3,18,0.91,1.12,-0.48,2], [0.32,0.26,6,-3,1.14,0.83,1.17,13],
    [0.57,0.10,2,-2,1.07,0.93,0.70,4]
  ]},
  rosterJab: {time: 0.23, frames: [
    [0,-0.1,-4,0,0.95,1.06,-0.27,-7], [0.32,0.19,9,1,1.11,0.91,0.05,14],
    [0.56,0.08,3,0,1.03,0.96,0.16,6]
  ]},
  rosterBeam: {time: 0.67, frames: [
    [0,-0.18,-4,2,0.96,1.08,-0.61,-5], [0.25,0.15,5,4,1.04,0.97,-0.05,13],
    [0.82,0.07,2,3,1.01,1,-0.05,8]
  ]}
};

const REST_POSE = [1, 0, 0, 0, 1, 1, 0, 0];
const AVATAR_GAITS = {
  default: {length: 48, step: 1, bounce: 3, lean: 0.045},
  switchrail: {length: 39, step: 1.20, bounce: 3, lean: 0.060},
  lens: {length: 55, step: 0.67, bounce: 2, lean: 0.026},
  dropforge: {length: 61, step: 1.25, bounce: 4, lean: 0.080}
};

function avatarGait(player) {
  return AVATAR_GAITS[player.actor] || AVATAR_GAITS.default;
}

function playAvatarMotion(player, key, aim) {
  const next = AVATAR_MOTIONS[key];
  const current = player.avatarMotion;
  if (current && (AVATAR_MOTIONS[current.key].priority || 0) > (next.priority || 0)) return;
  player.avatarMotion = {key, elapsed: 0, aim};
}

function advanceAvatarMotion(player, dt, oldX, oldY) {
  advanceWeaponMotion(player, dt);
  const formMotion = player.gallery?.formMotion;
  if (formMotion) {
    const dx = player.x - oldX, dy = player.y - oldY;
    formMotion.distance = (formMotion.distance + Math.hypot(dx, dy)) % 72;
    formMotion.vx = dx / dt;
    formMotion.vy = dy / dt;
  }
  if (player.castPose) {
    player.castPose.elapsed += dt;
    if (player.castPose.elapsed >= player.castPose.duration) player.castPose = null;
  }
  if (player.avatarMotion) {
    player.avatarMotion.elapsed += dt;
    const motion = player.avatarMotion;
    if (motion.elapsed >= (motion.timing?.end ?? AVATAR_MOTIONS[motion.key].time)) player.avatarMotion = null;
  }
  if (!player.dashLeft && !player.special?.lift && !player.special?.dive && !player.gallery?.dash) {
    player.avatarStride = (player.avatarStride + Math.hypot(player.x - oldX, player.y - oldY)) % avatarGait(player).length;
  }
}

function sampleAvatarMotion(motion) {
  if (!motion) return REST_POSE;
  const {time, frames} = AVATAR_MOTIONS[motion.key];
  const timing = motion.timing;
  let progress = Math.min(1, motion.elapsed / time);
  if (timing) {
    progress = motion.elapsed <= timing.impact
      ? timing.frame * motion.elapsed / timing.impact
      : timing.frame + (1 - timing.frame) * (motion.elapsed - timing.impact) / (timing.end - timing.impact);
  }
  if (progress >= 1) return REST_POSE;
  let before = frames[0], after = REST_POSE;
  for (let i = 1; i < frames.length; i++) {
    if (frames[i][0] > progress) {
      after = frames[i];
      break;
    }
    before = frames[i];
  }
  const step = Math.max(0, (progress - before[0]) / (after[0] - before[0]));
  return before.map((v, i) => v + (after[i] - v) * step);
}

const CAST_AVATAR_BEATS = {
  rosterThrust: 0.32, rosterThrow: 0.46, rosterRaise: 0.68, rosterHeavy: 0.63,
  rosterLeap: 0.61, rosterDrop: 0.32, rosterJab: 0.32, rosterBeam: 0.25
};

function syncCastAvatarMotion(player, action, impact) {
  const motion = player.avatarMotion;
  if (!motion || motion.key !== action.motion) return;
  const frame = CAST_AVATAR_BEATS[motion.key] ?? 0.5;
  const recovery = Math.max(0.13, AVATAR_MOTIONS[motion.key].time * (1 - frame));
  motion.timing = {impact, frame, end: impact + recovery};
}

function avatarPose(player, reducedMotion, time = 0) {
  const flight = specialistLift(player) + (player.gallery?.lift || 0);
  const pace = Math.min(1, Math.hypot(player.vx, player.vy) / 230);
  const walk = avatarGait(player);
  const gait = reducedMotion || pace < 0.16 || flight || player.dashLeft ? 0 : Math.sin(player.avatarStride / walk.length * TAU) * pace;
  const wolfRun = player.gallery?.form?.sprite === "wolf" && !reducedMotion && pace >= 0.16 ? pace : 0;
  let [, tilt, forward, lift, width, height, angle, reach] = reducedMotion ? REST_POSE : sampleAvatarMotion(player.avatarMotion);
  const cast = reducedMotion ? null : castBodyMotion(player);
  if (cast) {
    const load = cast.load, release = cast.release;
    if (cast.gesture === "hop" || cast.gesture === "drop" || cast.gesture === "kick") {
      lift += Math.round(load * 4 + release * (cast.gesture === "drop" ? -3 : 4));
      height += load * 0.065 - release * 0.048;
    } else if (cast.gesture === "press" || cast.gesture === "brace" || cast.gesture === "recoil") {
      forward += release * (cast.gesture === "recoil" ? -5 : 3) - load * 2;
      width += load * 0.045;
      height -= load * 0.045;
    } else if (cast.gesture === "pivot" || cast.gesture === "sweep") {
      tilt += (cast.gesture === "pivot" ? -1 : 1) * (load * 0.075 - release * 0.11);
    } else if (cast.gesture === "open" || cast.gesture === "lift") {
      lift += load * 2 + release * 3;
      width += release * 0.06;
    } else if (cast.gesture === "draw" || cast.gesture === "lob" || cast.gesture === "lunge") {
      forward += release * 4 - load * 4;
      tilt += release * 0.07 - load * 0.05;
    } else angle += load * -0.21 + release * 0.18;
    if (cast.skillPose) {
      forward += cast.skillPose.x * 0.55;
      lift += cast.skillPose.lift * 0.49;
      tilt += cast.skillPose.tilt * 0.47;
    }
  }
  const charge = player.special?.charge;
  if (charge != null && !reducedMotion) {
    const ratio = charge / FULL_CHARGE;
    tilt -= 0.10 + ratio * 0.11;
    forward -= Math.round(ratio * 5);
    lift -= Math.round(ratio * 3);
    width += ratio * 0.10;
    height -= ratio * 0.09;
    angle -= 0.30 + ratio * 0.13;
    reach -= ratio * 5;
  }
  if (flight && player.special?.lift && !reducedMotion) {
    tilt -= 0.08;
    angle -= 0.38;
    height += 0.04;
  }
  const stance = stancePose(player, time, reducedMotion);
  if (stance) {
    forward += stance.forward;
    tilt += stance.lean;
    lift += stance.lift;
  }
  const aim = player.gallery?.charge ? player.angle : player.weaponMotion?.aim ?? player.avatarMotion?.aim ?? player.angle;
  const idleBreath = (!reducedMotion && pace < 0.16 && !player.avatarMotion && !cast && !flight)
    ? Math.sin(time * 2.9) * 0.018 : 0;
  const strikeLunge = (!reducedMotion && player.weaponMotion?.style?.lunge && player.weaponMotion.elapsed < player.weaponMotion.impact + 0.08)
    ? player.weaponMotion.style.lunge * Math.sin(Math.min(1, player.weaponMotion.elapsed / Math.max(0.06, player.weaponMotion.impact)) * Math.PI)
    : 0;
  const totalForward = forward + strikeLunge;
  return {
    x: Math.cos(aim) * totalForward, y: Math.sin(aim) * totalForward * 0.55, aim,
    lift: flight + lift + Math.round(Math.abs(gait) * walk.bounce), tilt: tilt + gait * walk.lean + wolfRun * 0.12,
    width: width - idleBreath * 0.6, height: height + idleBreath - wolfRun * 0.04,
    gait: gait * (walk.step + wolfRun * 0.24), angle, reach
  };
}

// Round 4 Pilot: 6-frame quantized articulated motion + trailing cloak/ribbon physics
// for 3 flagship heroes (01 Diluc, 10 Childe, 38 Skirk). Other heroes keep drawAvatarStride
// for direct side-by-side comparison in the live game.
const AVATAR_MULTIFRAME_PILOT = {
  "01": { name: "迪卢克", cloak: "#8c1e24", trim: "#ff8c42", accent: "#ffe8a0", dualRibbon: false, aura: "ember" },
  "03": { name: "胡桃", cloak: "#4a1b24", trim: "#ff6b4a", accent: "#ffd29e", dualRibbon: true, aura: "ember" },
  "08": { name: "阿蕾奇诺", cloak: "#26141e", trim: "#ff3b5c", accent: "#ffd0dc", dualRibbon: true, aura: "ember" },
  "10": { name: "达达利亚", cloak: "#1e6fa8", trim: "#6ce6ff", accent: "#e8fbff", dualRibbon: true, aura: "hydro" },
  "22": { name: "雷电将军", cloak: "#3f246b", trim: "#c688ff", accent: "#f2e0ff", dualRibbon: true, aura: "electro" },
  "38": { name: "丝柯克", cloak: "#2f2768", trim: "#88d4ff", accent: "#f0f6ff", dualRibbon: true, aura: "abyss" },
  "41": { name: "魈", cloak: "#1d4f48", trim: "#66f2c8", accent: "#d8fff2", dualRibbon: true, aura: "anemo" },
  "44": { name: "流浪者", cloak: "#21426b", trim: "#6ee8d8", accent: "#dcfff8", dualRibbon: true, aura: "anemo" }
};

const AVATAR_ELEMENT_RIBBONS = {
  fire:      { cloak: "#7a2424", trim: "#ff8d52", accent: "#ffe2a6", dualRibbon: false },
  water:     { cloak: "#1f5e8f", trim: "#68d8ff", accent: "#def7ff", dualRibbon: true },
  grass:     { cloak: "#2a6338", trim: "#90e87a", accent: "#e6ffd4", dualRibbon: true },
  lightning: { cloak: "#442870", trim: "#c48aff", accent: "#f0e0ff", dualRibbon: true },
  stone:     { cloak: "#6e5226", trim: "#f2c66d", accent: "#fff1c2", dualRibbon: false },
  ice:       { cloak: "#295a7a", trim: "#9ee8ff", accent: "#eefbff", dualRibbon: true },
  wind:      { cloak: "#226158", trim: "#78f0d0", accent: "#e0fff6", dualRibbon: true },
  physical:  { cloak: "#3d4658", trim: "#c2d4e8", accent: "#f0f6ff", dualRibbon: false }
};

function heroMotionProfile(player) {
  const cid = player.appearance?.slice(0, 2);
  if (cid && AVATAR_MULTIFRAME_PILOT[cid]) return AVATAR_MULTIFRAME_PILOT[cid];
  const el = player.gallery?.element || "physical";
  return AVATAR_ELEMENT_RIBBONS[el] || AVATAR_ELEMENT_RIBBONS.physical;
}

// 6-step run cycle: [leftDx, leftDy, rightDx, rightDy, torsoY, headX, headY, leanTwist]
const PILOT_RUN_FRAMES = [
  [ 2.6,  0.0, -2.4,  0.0,  1.0, -0.6,  0.4,  0.04],
  [ 0.2,  0.0, -1.0, -2.6,  0.0,  0.0, -0.3,  0.01],
  [-2.0, -0.8,  2.6, -2.1, -1.6,  0.5, -1.0, -0.04],
  [-2.4,  0.0,  2.6,  0.0,  1.0, -0.6,  0.4, -0.04],
  [-1.0, -2.6,  0.2,  0.0,  0.0,  0.0, -0.3, -0.01],
  [ 2.6, -2.1, -2.0, -0.8, -1.6,  0.5, -1.0,  0.04]
];

function drawPilotBackRibbon(ctx, player, pilot, x, y, width, height, flipped, pace, time) {
  const dir = flipped ? 1 : -1;
  const speed = Math.min(1.6, Math.max(0.25, pace));
  const sway = Math.sin(time * (4.5 + speed * 5.2)) * (2.5 + speed * 3.8);
  const attachY = y - Math.round(height * 0.62);
  const ribbons = pilot.dualRibbon ? [-1, 1] : [0];
  ctx.save();
  for (const offset of ribbons) {
    const baseX = x + dir * Math.round(width * 0.14) + offset * 4;
    const baseY = attachY + Math.abs(offset) * 2;
    const len = 21 + speed * 18;
    const midX = baseX + dir * (len * 0.52);
    const midY = baseY + 4 + sway * 0.65 + offset * 3;
    const tipX = baseX + dir * len;
    const tipY = baseY + 10 + sway * 1.15 + offset * 5;
    // Outer dark ink silhouette + vibrant cloak body + glowing elemental edge.
    ctx.beginPath();
    ctx.moveTo(baseX, baseY - 4.5);
    ctx.quadraticCurveTo(midX, midY - 6, tipX, tipY);
    ctx.quadraticCurveTo(midX, midY + 5.5, baseX, baseY + 5.5);
    ctx.closePath();
    ctx.fillStyle = pilot.cloak;
    ctx.globalAlpha = 0.94;
    ctx.fill();
    ctx.strokeStyle = pilot.trim;
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.92;
    ctx.stroke();
    // Luminous accent streak along lower tail.
    ctx.beginPath();
    ctx.moveTo(baseX + dir * 2, baseY + 1);
    ctx.quadraticCurveTo(midX, midY + 1.5, tipX - dir * 1, tipY);
    ctx.strokeStyle = pilot.accent;
    ctx.lineWidth = 0.9;
    ctx.globalAlpha = 0.62;
    ctx.stroke();
  }
  ctx.restore();
}

// True 5-action articulated skeletal renderer (head + torso + independently rotating left/right legs)
// covering Idle, Articulated Run/Dash, Multi-Hit Attack Combo, Skill/Form Stance, and Hurt Recoil.
function drawPilotAvatarStride(ctx, sprite, width, height, player, time, pace) {
  const {buffer, left, top, width: sw, height: sh} = sprite;
  const x = -Math.round(width / 2);
  const cid = player.appearance?.slice(0, 2) || "";
  // Slice strictly below skirt/coat hem (79%) so hair, hats, faces, and outfits stay 100% intact and unbroken,
  // while boots/legs still articulate cleanly for run, dash, hover, lunge, and kick!
  const hipCut = Math.round(sh * 0.79);
  const legH = Math.max(4, Math.round(height * (sh - hipCut) / sh));
  const upperH = height - legH;
  const split = Math.round(sw / 2);

  const dashing = (player.dashLeft || 0) > 0;
  const attacking = (player.attack || 0) > 0 || (player.swing || 0) > 0;
  const formActive = Boolean(player.gallery?.form);
  const airborneHover = (cid === "44" && formActive) || (cid === "12" && player.gallery?.charge);
  const hurtActive = Boolean(player.hitPose && player.hitPose.until > time);
  const moving = pace > 0.14;

  let legLRot = 0, legRRot = 0, legLDy = 0, legRDy = 0;
  let upperRot = 0, upperY = 0, upperScaleX = 1, upperScaleY = 1;

  if (hurtActive) {
    upperRot = -0.14;
    legLRot = -0.16;
    legRRot = 0.20;
    upperY = 1.5;
  } else if (dashing || airborneHover) {
    const bob = Math.sin(time * 7.5) * 2.2;
    upperRot = dashing ? 0.18 : 0.08;
    legLRot = dashing ? -0.32 : -0.18 + Math.sin(time * 5) * 0.06;
    legRRot = dashing ? -0.20 : 0.14 - Math.sin(time * 5) * 0.06;
    legLDy = dashing ? -2.5 : -3.5 + bob * 0.4;
    legRDy = dashing ? -1.5 : -2.5 + bob * 0.4;
    upperY = (airborneHover ? -7 : -2) + bob * 0.5;
  } else if (attacking) {
    const swingVal = clamp((player.swing || player.attack || 0) * 3.5, 0, 1);
    const snap = Math.sin(swingVal * Math.PI);
    const step = (player.swingStep || 0) % 3;
    const kickFinish = step === 2 && (cid === "06" || cid === "03" || cid === "41" || cid === "44");
    upperRot = (step === 1 ? -0.10 : 0.14) * snap;
    upperScaleX = 1 + 0.04 * snap;
    upperScaleY = 1 - 0.03 * snap;
    legLRot = -0.24 * snap;
    legRRot = (kickFinish ? 0.46 : 0.24) * snap;
    legRDy = kickFinish ? -4 * snap : -1.5 * snap;
    upperY = 1.2 * snap;
  } else if (moving) {
    const freq = 10.5 + Math.min(4.5, pace * 3.5);
    const phase = time * freq;
    const s = Math.sin(phase);
    const bounce = Math.abs(Math.cos(phase));
    legLRot = s * 0.26;
    legRRot = -s * 0.26;
    legLDy = Math.max(0, s) * -3.0;
    legRDy = Math.max(0, -s) * -3.0;
    upperRot = 0.07 + s * 0.025;
    upperY = -bounce * 2.4;
  } else {
    const b1 = Math.sin(time * 2.8);
    upperY = b1 * 1.1 + (formActive ? 1.5 : 0);
    upperRot = formActive ? 0.06 + b1 * 0.015 : b1 * 0.018;
    upperScaleY = 1 + b1 * 0.014;
    if (formActive) {
      legLRot = -0.16;
      legRRot = 0.16;
    } else if (cid === "44") {
      upperY -= 2.2;
      legLRot = -0.08 + b1 * 0.04;
      legRRot = 0.08 - b1 * 0.04;
    }
  }

  // 1. Independently articulated Left & Right Legs (with smooth 3px overlap, zero seam gaps)
  const legDefs = [
    {start: 0, size: split + 2, rot: legLRot, dy: legLDy, pivotX: -width * 0.15},
    {start: Math.max(0, split - 2), size: sw - Math.max(0, split - 2), rot: legRRot, dy: legRDy, pivotX: width * 0.15}
  ];
  legDefs.sort((a, b) => a.dy - b.dy);
  for (const leg of legDefs) {
    const baseTx = width * leg.start / sw;
    const tw = width * leg.size / sw;
    const hipY = -legH + upperY * 0.45;
    ctx.save();
    ctx.translate(leg.pivotX, hipY + leg.dy);
    ctx.rotate(leg.rot);
    ctx.drawImage(buffer, left + leg.start, top + hipCut - 3, leg.size, sh - hipCut + 3,
      x + baseTx - leg.pivotX, -3, tw, legH + 3);
    ctx.restore();
  }

  // 2. Crisp unbroken Upper Body (head + hat + hair + torso + sleeves stay 100% razor-sharp)
  ctx.save();
  ctx.translate(0, -legH + upperY);
  ctx.rotate(upperRot);
  ctx.scale(upperScaleX, upperScaleY);
  ctx.drawImage(buffer, left, top, sw, hipCut + 3, x, -upperH, width, upperH + 3);
  ctx.restore();
}

function drawPilotStanceAura(ctx, pilot, x, y, time, activeForm) {
  if (!activeForm) return;
  ctx.save();
  if (pilot.aura === "ember") {
    // 迪卢克：炽焰浴火凤羽肩印
    ctx.globalAlpha = 0.72;
    glow(ctx, "#ff682844", x, y - 26, 30);
    for (const side of [-1, 1]) {
      const flap = Math.sin(time * 9) * 3;
      poly(ctx, "#ff7832", [[x + side * 12, y - 28], [x + side * 26, y - 38 + flap], [x + side * 21, y - 22 + flap * 0.5]], "#ffe296", 1);
    }
  } else if (pilot.aura === "hydro") {
    // 达达利亚：魔王武装/断流水雷双刃环绕光纹
    ctx.globalAlpha = 0.72;
    circle(ctx, x, y - 20, 27, null, "#58dcffaa", 1.8);
    for (let i = 0; i < 2; i++) {
      const a = time * 4.2 + i * Math.PI;
      const sx = x + Math.cos(a) * 26, sy = y - 20 + Math.sin(a) * 11;
      fill(ctx, i ? "#c58eff" : "#9af4ff", sx - 2.5, sy - 2.5, 5, 5);
    }
  } else if (pilot.aura === "abyss") {
    // 丝柯克：七相一闪深渊碎星裂隙环
    ctx.globalAlpha = 0.76;
    ctx.save();
    ctx.translate(x, y - 24);
    ctx.rotate(time * 1.4);
    circle(ctx, 0, 0, 28, null, "#7fd4ffbb", 1.8);
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      poly(ctx, "#e8f6ff", [[Math.cos(a) * 30, Math.sin(a) * 30], [Math.cos(a + 0.16) * 22, Math.sin(a + 0.16) * 22], [Math.cos(a - 0.16) * 22, Math.sin(a - 0.16) * 22]], null);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawAvatarStride(ctx, sprite, width, height, stride) {
  const {buffer, left, top, width: sw, height: sh} = sprite;
  const x = -Math.round(width / 2);
  if (Math.abs(stride) < 0.15) {
    ctx.drawImage(buffer, left, top, sw, sh, x, -height, width, height);
    return;
  }
  const bod = Math.round(sh * 0.72);
  const bodyHeight = Math.round(height * bod / sh);
  ctx.drawImage(buffer, left, top, sw, bod, x, -height, width, bodyHeight);
  const split = Math.round(sw / 2);
  for (const [start, size, sign] of [[0, split, 1], [split, sw - split, -1]]) {
    const tx = x + Math.round(width * start / sw);
    const tw = Math.round(width * (start + size) / sw) - (tx - x);
    const kick = stride * sign;
    const legs = height - bodyHeight;
    // Keeping the upper edge pinned lets the two lower slices alternate without a gap at the hip.
    ctx.drawImage(buffer, left + start, top + bod, size, sh - bod, tx,
      -legs, tw, legs + Math.round(kick * 3));
  }
}

function avatarFrame(player, pose) {
  const sprite = avatarCache.get(player.appearance)?.sprite;
  if (!sprite) return null;
  const bodyScale = avatarBodyScale(player.appearance);
  const scale = Math.min((64 * bodyScale) / sprite.height, (74 * Math.max(0.85, bodyScale)) / sprite.width);
  const width = Math.round(sprite.width * scale);
  const height = Math.round(sprite.height * scale);
  return {sprite, width, height, x: Math.round(player.x + pose.x), y: Math.round(player.y + 13 - pose.lift + pose.y)};
}

function avatarHand(player, pose, flipped) {
  const frame = avatarFrame(player, pose);
  const grip = frame?.sprite.rig?.hand;
  if (!grip) return null;
  const {sprite, width, height} = frame;
  const [gripX, gripY] = grip;
  const x = (-Math.round(width / 2) + width * (gripX - sprite.left) / sprite.width) * pose.width;
  const y = (-height + height * (gripY - sprite.top) / sprite.height) * pose.height;
  const cos = Math.cos(pose.tilt), sin = Math.sin(pose.tilt);
  return {x: frame.x + (x * cos - y * sin) * (flipped ? -1 : 1), y: frame.y + x * sin + y * cos};
}

function drawPlayerAvatar(ctx, player, flipped, pose) {
  const frame = avatarFrame(player, pose);
  if (!frame) return false;
  const {sprite, width, height, x, y} = frame;
  // Soft grounding contact shadow beneath the character's feet.
  ctx.save();
  ctx.fillStyle = "rgba(14, 11, 24, 0.34)";
  ctx.beginPath();
  ctx.ellipse(Math.round(player.x + pose.x), Math.round(player.y + 13), Math.max(10, Math.round(width * 0.34)), 4.5, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  const pilot = heroMotionProfile(player);
  const pilotTime = performance.now() * 0.001;
  const pilotPace = Math.min(1, Math.hypot(player.vx || 0, player.vy || 0) / 230);
  if (pilot) {
    drawPilotBackRibbon(ctx, player, pilot, x, y, width, height, flipped, pilotPace, pilotTime);
    // Subtle pixel dust puff on foot-plant frames when running.
    if (pilotPace > 0.35 && Math.floor((pilotTime * 9.5) % 3) === 0) {
      ctx.save();
      ctx.fillStyle = "rgba(235, 226, 204, 0.36)";
      ctx.beginPath();
      ctx.ellipse(Math.round(player.x - (flipped ? -8 : 8)), Math.round(player.y + 12), 4.5, 2.2, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  // Element-tinted dash afterimages when dodging.
  if (player.dashLeft > 0) {
    const glow = (typeof ROSTER_COLORS !== "undefined" && ROSTER_COLORS[player.gallery?.element]) || "#9ee8ff";
    const speed = Math.hypot(player.vx || 0, player.vy || 0) || 1;
    const dx = -(player.vx || 0) / speed, dy = -(player.vy || 0) / speed;
    for (const [step, alpha] of [[18, 0.22], [9, 0.36]]) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.translate(Math.round(x + dx * step), Math.round(y + dy * step * 0.7));
      if (flipped) ctx.scale(-1, 1);
      ctx.rotate(pose.tilt);
      ctx.scale(pose.width, pose.height);
      ctx.shadowColor = glow;
      ctx.shadowBlur = 6;
      drawAvatarStride(ctx, sprite, width, height, 0);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const usedSheet = typeof drawHeroSpriteSheet === "function"
    && drawHeroSpriteSheet(ctx, player, flipped, x, y, width, height, pilotTime, pilotPace);
  if (!usedSheet) {
    ctx.translate(x, y);
    if (flipped) ctx.scale(-1, 1);
    ctx.rotate(pose.tilt);
    ctx.scale(pose.width, pose.height);
    if (player.special?.charge > 0 || player.gallery?.charge) {
      const glow = (typeof ROSTER_COLORS !== "undefined" && ROSTER_COLORS[player.gallery?.element]) || "#ffd98a";
      ctx.shadowColor = glow;
      ctx.shadowBlur = 7;
    }
    if (pilot) drawPilotAvatarStride(ctx, sprite, width, height, player, pilotTime, pilotPace);
    else drawAvatarStride(ctx, sprite, width, height, pose.gait);
  }
  ctx.restore();
  if (pilot) drawPilotStanceAura(ctx, pilot, x, y, pilotTime, Boolean(player.gallery?.form));
  // Lore-faithful stance & character visual signatures (rendered over/around the real portrait).
  const cid = player.appearance?.slice(0, 2);
  const activeForm = player.gallery?.form;
  if (activeForm && cid) {
    const t = performance.now() * 0.001;
    ctx.save();
    if (cid === "08") {
      // 阿蕾奇诺：赤月光环（Crimson Moon）浮现于身后
      ctx.globalAlpha = 0.68;
      circle(ctx, x, y - 34, 22, "#4a081444", "#ff3b5c", 2.5);
      circle(ctx, x + 5, y - 36, 17, "#1a040888", null, 0);
    } else if (cid === "03") {
      // 胡桃：彼岸蝶舞（翻飞的赤红/幽蓝蝶影）
      for (let i = 0; i < 3; i++) {
        const a = t * 3.1 + i * TAU / 3;
        const bx = x + Math.cos(a) * 26, by = y - 22 + Math.sin(a * 1.4) * 14;
        const wing = 4.5 + Math.sin(t * 14 + i) * 1.5;
        poly(ctx, i % 2 ? "#7be0ff" : "#ff6b4a", [[bx, by], [bx - wing, by - 4], [bx - wing + 1, by + 3]], null);
        poly(ctx, i % 2 ? "#7be0ff" : "#ff6b4a", [[bx, by], [bx + wing, by - 4], [bx + wing - 1, by + 3]], null);
      }
    } else if (cid === "44") {
      // 流浪者：悬风空行脚下青绿风系几何法阵
      ctx.globalAlpha = 0.72;
      circle(ctx, x, y + 4, 24, "#4be3c422", "#7fffe5", 2);
      for (let i = 0; i < 4; i++) {
        const a = t * 2.2 + i * Math.PI / 2;
        poly(ctx, "#d8fff6", [[x + Math.cos(a) * 24, y + 4 + Math.sin(a) * 12], [x + Math.cos(a + 0.14) * 18, y + 4 + Math.sin(a + 0.14) * 9], [x + Math.cos(a - 0.14) * 18, y + 4 + Math.sin(a - 0.14) * 9]], null);
      }
    } else if (cid === "41") {
      // 魈：靖妖傩舞夜叉业障青烟 + 面具光印
      ctx.globalAlpha = 0.65;
      circle(ctx, x, y - 4, 26, "#1f6e5c26", "#5df5c8", 2);
      poly(ctx, "#5df5c8", [[x, y - 56], [x + 8, y - 48], [x, y - 42], [x - 8, y - 48]], "#123830", 1.5);
    } else if (cid === "21") {
      // 赛诺：启途誓使紫金沙漠符文环
      ctx.globalAlpha = 0.68;
      circle(ctx, x, y - 22, 29, null, "#c985ffaa", 2);
      for (let i = 0; i < 4; i++) {
        const a = -t * 1.8 + i * Math.PI / 2;
        fill(ctx, "#ffe08a", Math.round(x + Math.cos(a) * 29 - 2), Math.round(y - 22 + Math.sin(a) * 29 - 2), 4, 4);
      }
    } else if (cid === "35") {
      // 优菈：光降之剑蓄能虚影悬浮头顶
      const bob = Math.sin(t * 4) * 2.5;
      ctx.shadowColor = "#9ee6ff";
      ctx.shadowBlur = 8;
      poly(ctx, "#d8f5ff", [[x, y - 78 + bob], [x + 5, y - 62 + bob], [x, y - 46 + bob], [x - 5, y - 62 + bob]], "#29587a", 1.2);
    } else if (cid === "13") {
      // 玛拉妮：鲨板冲浪水花环绕
      ctx.globalAlpha = 0.72;
      circle(ctx, x, y + 6, 25, "#42c8ff28", "#aef2ff", 2.2);
    } else if (cid === "31") {
      // 娜维娅：金玫瑰碎晶浮现
      for (let i = 0; i < 4; i++) {
        const a = t * 2 + i * Math.PI / 2;
        poly(ctx, "#ffe082", [[x + Math.cos(a) * 24, y - 16 + Math.sin(a) * 18 - 3], [x + Math.cos(a) * 24 + 3, y - 16 + Math.sin(a) * 18], [x + Math.cos(a) * 24, y - 16 + Math.sin(a) * 18 + 3], [x + Math.cos(a) * 24 - 3, y - 16 + Math.sin(a) * 18]], null);
      }
    }
    ctx.restore();
  } else if (cid === "34" && player.dashLeft > 0) {
    // 神里绫华：霰步白鹭冰华绽放
    ctx.save();
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      poly(ctx, "#ccf4ff", [[x, y + 6], [x + Math.cos(a) * 18, y + 6 + Math.sin(a) * 10], [x + Math.cos(a + 0.35) * 10, y + 6 + Math.sin(a + 0.35) * 6]], null);
    }
    ctx.restore();
  }
  // Signature always-on companion props & dash/attack flair for the top 5 flagship heroes.
  if (cid === "03") {
    // 胡桃：身侧漂浮的微笑像素小幽灵
    const t = performance.now() * 0.001;
    const gx = x + (flipped ? 20 : -20) + Math.sin(t * 2.4) * 3;
    const gy = y - 34 + Math.cos(t * 3.1) * 3.5;
    ctx.save();
    glow(ctx, "#ff8b5444", gx, gy, 13);
    circle(ctx, gx, gy, 5.5, "#fff8f0", "#291820", 1.3);
    fill(ctx, "#291820", Math.round(gx - 2.5), Math.round(gy - 1.5), 1.5, 1.5);
    fill(ctx, "#291820", Math.round(gx + 1), Math.round(gy - 1.5), 1.5, 1.5);
    ctx.restore();
  } else if (cid === "38") {
    // 丝柯克：3枚环绕深渊碎星晶核
    const t = performance.now() * 0.001;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = t * 2.1 + i * TAU / 3;
      const sx = x + Math.cos(a) * 20, sy = y - 24 + Math.sin(a) * 8;
      poly(ctx, i % 2 ? "#b8dcff" : "#78a6ff", [[sx, sy - 3.5], [sx + 2.5, sy], [sx, sy + 3.5], [sx - 2.5, sy]], "#161a36", 1);
    }
    ctx.restore();
  } else if (cid === "44" && !activeForm) {
    // 流浪者：常态浮空微风光尘
    const t = performance.now() * 0.001;
    ctx.save();
    ctx.globalAlpha = 0.55;
    circle(ctx, x, y + 3, 14 + Math.sin(t * 3) * 2, null, "#7fffe588", 1.4);
    ctx.restore();
  } else if (cid === "22" && !activeForm) {
    // 雷电将军：腰间微弱紫电火花
    const t = performance.now() * 0.001;
    const sx = x + (flipped ? 11 : -11), sy = y - 20 + Math.sin(t * 6) * 2;
    fill(ctx, "#e3b8ff", Math.round(sx), Math.round(sy), 2.5, 2.5);
  } else if (cid === "17") {
    // 基尼奇：身侧悬浮像素圣龙阿乔 (Ajaw)
    const t = performance.now() * 0.001;
    const ax = x + (flipped ? 24 : -24) + Math.sin(t * 3.2) * 3;
    const ay = y - 38 + Math.cos(t * 4.1) * 3;
    ctx.save();
    glow(ctx, "#7cf56455", ax, ay, 14);
    fill(ctx, "#162e18", Math.round(ax - 7), Math.round(ay - 6), 14, 11);
    fill(ctx, "#66e852", Math.round(ax - 6), Math.round(ay - 5), 12, 9);
    fill(ctx, "#ffea78", Math.round(ax - 4), Math.round(ay - 3), 3, 3);
    fill(ctx, "#ffea78", Math.round(ax + 1), Math.round(ay - 3), 3, 3);
    fill(ctx, "#162e18", Math.round(ax - 3), Math.round(ay - 2), 1.5, 1.5);
    fill(ctx, "#162e18", Math.round(ax + 2), Math.round(ay - 2), 1.5, 1.5);
    ctx.restore();
  } else if (cid === "08" && player.dashLeft > 0) {
    // 阿蕾奇诺：冲刺赤羽单翼展开
    ctx.save();
    poly(ctx, "#ff3b52aa", [[x, y - 24], [x + (flipped ? 24 : -24), y - 34], [x + (flipped ? 18 : -18), y - 14]], "#23070e", 1.4);
    ctx.restore();
  }
  return true;
}
