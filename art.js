"use strict";

const PALETTES = {
  mondstadt: { wall: "#354c43", tile: "#536c4d", tileLight: "#627a56", line: "#91a477", seam: "#304439", bright: "#a7e6ad", dim: "#68865e", fade: "#1b2929", light: "#ffe3a0" },
  liyue: { wall: "#51443c", tile: "#71604c", tileLight: "#857052", line: "#ad8c61", seam: "#3e3733", bright: "#f0ca83", dim: "#94714b", fade: "#251e24", light: "#ffe3a0" },
  inazuma: { wall: "#40344d", tile: "#55435b", tileLight: "#68536a", line: "#9e769d", seam: "#322b42", bright: "#d99be8", dim: "#886990", fade: "#1e1a2a", light: "#ffd7e8" },
  sumeru: { wall: "#384d40", tile: "#506247", tileLight: "#607550", line: "#9ba36a", seam: "#2d4035", bright: "#b3df8c", dim: "#718456", fade: "#182822", light: "#e7d696" },
  fontaine: { wall: "#304954", tile: "#456577", tileLight: "#547d8d", line: "#84b4bd", seam: "#263a4a", bright: "#9fe5ee", dim: "#598c9e", fade: "#152532", light: "#fff0ba" },
  natlan: { wall: "#543a32", tile: "#765044", tileLight: "#8b6046", line: "#c17b50", seam: "#3d2a2a", bright: "#ffb36f", dim: "#ab5c42", fade: "#251a20", light: "#ffe09b" },
  nodkrai: { wall: "#303f50", tile: "#455664", tileLight: "#536878", line: "#8298a7", seam: "#263443", bright: "#a3dfe0", dim: "#5d8999", fade: "#151e30", light: "#e8d9ff" },
  snezhnaya: { wall: "#344452", tile: "#4d6070", tileLight: "#5e7183", line: "#9bb0bd", seam: "#293745", bright: "#c2e4f2", dim: "#6b899e", fade: "#17222f", light: "#fff2d7" },
  hub: { wall: "#4d3638", tile: "#59413c", tileLight: "#6a4d3e", line: "#7d5949", seam: "#39282b", bright: "#a9d8dd", dim: "#679099", fade: "#201a25", light: "#ffd091" }
};

const FORM_SPRITE_SHEET = new Image();
FORM_SPRITE_SHEET.src = "form-sprites.png";
const FORM_VEHICLE_SHEET = new Image();
FORM_VEHICLE_SHEET.src = "form-vehicles.png";
const propAtlas = new Image();
propAtlas.src = "station-props.png";

const regionalSceneImages = new Map();

function regionalSceneImage(layout) {
  const scene = layout?.scene;
  if (!scene) return null;
  let bitmap=regionalSceneImages.get(scene.layout);
  if(bitmap)regionalSceneImages.delete(scene.layout);
  else{
    bitmap=new Image();
    bitmap.decoding="async";
    bitmap.src=encodeURI(scene.image);
  }
  regionalSceneImages.set(scene.layout,bitmap);
  if(regionalSceneImages.size>20)regionalSceneImages.delete(regionalSceneImages.keys().next().value);
  return bitmap;
}

function preloadRegionalScenes(regionId,district=null) {
  const area = AREAS[regionId];
  if(!area)return;
  if(district) {
    for(const room of district.nodes)preloadRoomAssets(room);
  }else regionalSceneImage(LAYOUTS[area.scenes[0].layout]);
}

function preloadRoomAssets(room) {
  regionalSceneImage(LAYOUTS[room.layout]);
  const roster=new Set([...(room.enemies||[]),...(room.waves||[]).flat(),room.leaderId].filter(Boolean));
  for(const id of roster)if(ENEMIES[id]?.mob)monsterImage(ENEMIES[id]);
}

function fill(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function poly(ctx, color, points, stroke, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.closePath();
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function circle(ctx, x, y, radius, color, stroke = null, width = 1) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function line(ctx, color, width, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

const glowImages=new Map();

function glow(ctx, color, x, y, radius) {
  if(radius<=0)return;
  let bitmap=glowImages.get(color);
  if(bitmap)glowImages.delete(color);
  else {
    bitmap=document.createElement("canvas");
    bitmap.width=bitmap.height=192;
    const paint=bitmap.getContext("2d");
    const light=paint.createRadialGradient(96,96,1,96,96,96);
    light.addColorStop(0,color);
    light.addColorStop(1,"#00000000");
    paint.fillStyle=light;
    paint.fillRect(0,0,192,192);
  }
  glowImages.set(color,bitmap);
  if(glowImages.size>48)glowImages.delete(glowImages.keys().next().value);
  ctx.drawImage(bitmap,x-radius,y-radius,radius*2,radius*2);
}

function cog(ctx, x, y, radius, rotation, color, dark, center) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const points = [];
  for (let tooth = 0; tooth < 12; tooth++) {
    for (let edge = 0; edge < 4; edge++) {
      const r = radius * (edge === 1 || edge === 2 ? 1 : 0.83);
      const angle = (tooth + edge / 4) * TAU / 12;
      points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }
  }
  poly(ctx, color, points, dark, 2);
  circle(ctx, 0, 0, radius * 0.62, dark);
  circle(ctx, 0, 0, radius * 0.41, center);
  circle(ctx, 0, 0, radius * 0.2, dark);
  ctx.restore();
}

function track(ctx, y, palette) {
  fill(ctx, palette.fade, 0, y, FIELD.width, 36);
  for (let x = -2; x < FIELD.width; x += 20) {
    fill(ctx, "#443737", x, y + 2, 10, 32);
    fill(ctx, "#695144", x + 1, y + 2, 8, 2);
    fill(ctx, palette.seam, x, y + 32, 10, 2);
  }
  for (const offset of [8, 24]) {
    fill(ctx, palette.dim, 0, y + offset, FIELD.width, 5);
    fill(ctx, "#c4b7aa71", 0, y + offset, FIELD.width, 2);
    fill(ctx, palette.seam, 0, y + offset + 4, FIELD.width, 2);
  }
}

function defaultProp(ctx, slot, x, y, scale) {
  const w = 23 * scale;
  const h = 25 * scale;
  const blue = slot < 3;
  fill(ctx, "#201824", x - w / 2, y - h, w, h);
  fill(ctx, blue ? "#51738b" : "#895541", x - w / 2 + 3, y - h + 3, w - 6, h - 14);
  fill(ctx, blue ? "#9de9ed" : "#ffd287", x - w * 0.3, y - h + 7, w * 0.6, 7);
  fill(ctx, "#292536", x - w * 0.31, y - 9, w * 0.62, 6);
}

function drawProp(ctx, slot, x, y, scale = 2) {
  const s = scale * 0.88;
  shadow(ctx, x, y - 1, 22 * s, 6 * s);
  if (slot === 0) {
    // High-res Genshin-style gilded wooden treasure chest.
    const w = 38 * s, h = 26 * s;
    const lx = x - w / 2, ty = y - h;
    ctx.save();
    fill(ctx, "#1e1613", lx - 1.5, ty - 1.5, w + 3, h + 3);
    // Chest body & curved lid highlight
    fill(ctx, "#6b4328", lx, ty + h * 0.38, w, h * 0.62);
    fill(ctx, "#8f5c37", lx, ty, w, h * 0.42);
    fill(ctx, "#c28750", lx + 2, ty + 1.5, w - 4, h * 0.16);
    // Horizontal lid seam shadow
    fill(ctx, "#2c1b12", lx, ty + h * 0.38, w, 2.2);
    // Twin vertical iron-bronze straps + corner brass plates
    for (const sx of [lx + w * 0.22, lx + w * 0.72]) {
      fill(ctx, "#3c322b", sx - 2, ty, 5 * s, h);
      fill(ctx, "#c89f54", sx - 1, ty + 1, 3 * s, h - 2);
      fill(ctx, "#ffe7a3", sx - 1, ty + 2, 1.5 * s, h * 0.3);
    }
    for (const [cx, cy] of [[lx, ty], [lx + w - 5 * s, ty], [lx, ty + h - 5 * s], [lx + w - 5 * s, ty + h - 5 * s]]) {
      fill(ctx, "#d4aa5a", cx, cy, 5 * s, 5 * s);
    }
    // Central glowing diamond lock clasp
    const mx = x, my = ty + h * 0.44;
    glow(ctx, "#ffd97d44", mx, my, 12 * s);
    poly(ctx, "#2d2018", [[mx, my - 5 * s], [mx + 5.5 * s, my], [mx, my + 6 * s], [mx - 5.5 * s, my]], "#f2cf7e", 1.2);
    poly(ctx, "#ffe596", [[mx, my - 3 * s], [mx + 3 * s, my], [mx, my + 3.5 * s], [mx - 3 * s, my]], null);
    ctx.restore();
    return;
  }
  if (slot === 1) {
    // High-res carved stone & gold rune altar / shop stand.
    const w = 36 * s, h = 34 * s;
    ctx.save();
    poly(ctx, "#212830", [[x - w * 0.56, y], [x - w * 0.44, y - h * 0.36], [x + w * 0.44, y - h * 0.36], [x + w * 0.56, y]], "#12161c", 1.5);
    poly(ctx, "#4e5c66", [[x - w * 0.48, y - 2], [x - w * 0.38, y - h * 0.36], [x + w * 0.38, y - h * 0.36], [x + w * 0.48, y - 2]], "#253038", 1);
    poly(ctx, "#34414a", [[x - w * 0.34, y - h * 0.34], [x - w * 0.28, y - h * 0.84], [x + w * 0.28, y - h * 0.84], [x + w * 0.34, y - h * 0.34]], "#161d24", 1.5);
    fill(ctx, "#667885", x - w * 0.26, y - h * 0.82, w * 0.26, h * 0.46);
    fill(ctx, "#b89552", x - w * 0.34, y - h * 0.88, w * 0.68, 4.5 * s);
    fill(ctx, "#f0d48c", x - w * 0.32, y - h * 0.88, w * 0.64, 1.8 * s);
    glow(ctx, "#9ee8ff44", x, y - h * 0.58, 12 * s);
    poly(ctx, "#9beeff", [[x, y - h * 0.72], [x + 5 * s, y - h * 0.58], [x, y - h * 0.44], [x - 5 * s, y - h * 0.58]], "#1d3a46", 1.2);
    ctx.restore();
    return;
  }
  const size = 48;
  if (!(propAtlas.complete && propAtlas.naturalWidth === size * 3)) {
    defaultProp(ctx, slot, x, y, scale);
    return;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(propAtlas, slot % 3 * size, Math.floor(slot / 3) * size, size, size,
    Math.round(x - size * scale / 2), Math.round(y - size * scale), size * scale, size * scale);
  ctx.restore();
}

function paintTiles(ctx, p) {
  const tileSize = 36;
  for (let y = FIELD.top; y < FIELD.bottom; y += tileSize) {
    for (let x = FIELD.left; x < FIELD.right; x += tileSize) {
      const seed = (x * 29 + y * 71 + (x * y % 123)) % 101;
      const fx = x + 2;
      const fy = y + 2;
      fill(ctx, seed > 62 ? p.tileLight : p.tile, fx, fy, tileSize - 2, tileSize - 2);
      fill(ctx, "#e6b39718", fx + 2, fy + 1, tileSize - 6, 2);
      fill(ctx, "#20182745", x + 1, y + tileSize - 2, tileSize - 2, 2);
      fill(ctx, "#251f2f55", x + tileSize - 2, y + 6, 2, tileSize - 8);
      fill(ctx, "#29223270", x, y, 4, 4);
      if (seed > 57) {
        fill(ctx, "#f4c9a61b", fx + 7 + seed % 13, fy + 16, 8, 2);
        fill(ctx, "#17141f2b", fx + 16, fy + 18, 6, 2);
      }
      if (seed % 11 === 0) {
        fill(ctx, "#1919234c", fx + 10, fy + 2, 2, 8);
        fill(ctx, "#1919234c", fx + 12, fy + 9, 8, 2);
        fill(ctx, "#1919234c", fx + 18, fy + 9, 2, 5);
      }
    }
  }
}

function paintTerrain(ctx, tile) {
  const {x, y, w, h} = tile;
  if (tile.type === "ice") {
    const rim = [[x + 4, y + 16], [x + 20, y + 16], [x + 20, y + 6], [x + 46, y + 6], [x + 46, y + 2],
      [x + w - 30, y + 2], [x + w - 30, y + 9], [x + w - 10, y + 9], [x + w - 10, y + 17], [x + w, y + 17],
      [x + w - 4, y + h - 14], [x + w - 15, y + h - 14], [x + w - 15, y + h - 4], [x + 20, y + h - 4],
      [x + 20, y + h - 9], [x, y + h - 9]];
    poly(ctx, "#639daf8b", rim, "#8bb9bf94", 2);
    poly(ctx, "#adced752", [[x + 7, y + 24], [x + w * 0.65, y + 8], [x + w - 13, y + 18], [x + 17, y + h * 0.73]]);
    line(ctx, "#cff6f580", 2, x + 17, y + h * 0.62, x + w * 0.72, y + 11);
    line(ctx, "#d5f2ee49", 2, x + 37, y + h - 10, x + w - 11, y + h * 0.37);
    for (let i = 0; i < 5; i++) {
      fill(ctx, "#c3edec9c", x + 9 + i * ((w - 20) / 6), y + h - 13, i % 2 ? 4 : 7, 2);
    }
  } else {
    fill(ctx, "#1e1c29", x, y, w, h);
    fill(ctx, "#99644b", x, y, w, 4);
    fill(ctx, "#675046", x, y + h - 5, w, 4);
    fill(ctx, "#b37854", x + 2, y + h - 6, w - 4, 2);
    for (let n = x + 6; n < x + w - 7; n += 12) {
      fill(ctx, "#47404a", n, y + 7, 8, h - 14);
      fill(ctx, "#62535b", n, y + 7, 2, h - 14);
      fill(ctx, "#8e786c", n + 4, y + 8, 2, 2);
      fill(ctx, "#8e786c", n + 4, y + h - 11, 2, 2);
    }
  }
}

function paintLamp(ctx, p, x, y, cold = false) {
  const color = cold ? p.bright : p.light;
  glow(ctx, color + "62", x, y + 29, 112);
  fill(ctx, "#231c27", x - 11, y - 11, 22, 20);
  fill(ctx, "#714e48", x - 8, y - 8, 16, 14);
  fill(ctx, color, x - 6, y - 5, 12, 8);
  fill(ctx, "#fff2c9", x - 3, y - 5, 7, 5);
  fill(ctx, "#42303b", x - 8, y + 5, 16, 4);
}

function sceneTree(ctx, x, y, radius, leaves, trunk = "#684b39") {
  fill(ctx, "#241e2875", x - radius, y - radius * 0.3, radius * 2, radius * 0.92);
  fill(ctx, trunk, x - 5, y - radius * 0.3, 10, radius * 0.85);
  for (const [dx, dy, size] of [[-0.52,-0.1,0.58],[0.02,-0.47,0.64],[0.5,-0.07,0.55],[-0.22,0.34,0.53],[0.32,0.33,0.46]]) {
    circle(ctx, x + radius * dx, y + radius * dy, radius * size, leaves, "#17232c91", 2);
  }
  circle(ctx, x - radius * 0.23, y - radius * 0.48, radius * 0.12, "#f1e2a7a8");
}

function scenePillar(ctx, x, y, height, color, top = "#d9c392") {
  fill(ctx, "#201b2785", x - 8, y - 5, 25, 8);
  fill(ctx, color, x - 4, y - height, 15, height);
  fill(ctx, top, x - 8, y - height - 4, 23, 6);
  fill(ctx, "#fff0c54d", x - 1, y - height + 3, 3, height - 7);
}

function sceneTorii(ctx, x, y, scale = 1, color = "#b94e62") {
  fill(ctx, "#201825", x - 45 * scale, y + 17 * scale, 90 * scale, 5 * scale);
  fill(ctx, color, x - 35 * scale, y - 19 * scale, 8 * scale, 40 * scale);
  fill(ctx, color, x + 27 * scale, y - 19 * scale, 8 * scale, 40 * scale);
  fill(ctx, "#e27c75", x - 49 * scale, y - 24 * scale, 98 * scale, 7 * scale);
  fill(ctx, "#f0b36f", x - 42 * scale, y - 31 * scale, 84 * scale, 6 * scale);
}

function paintRegionalBackdrop(ctx, area, scene, p) {
  const topY = 82;
  if (area === "mondstadt") {
    poly(ctx, "#728b71", [[18,topY+2],[118,22],[204,topY+2],[296,35],[395,topY+2],[503,27],[605,topY+2],[728,30],[842,topY+2],[942,topY+2]], "#34463b", 2);
    poly(ctx, "#829978", [[18,topY+4],[94,45],[182,topY+4],[277,39],[376,topY+4],[481,47],[590,topY+4],[715,40],[824,topY+4],[942,topY+4]]);
    sceneTree(ctx, 102, 99, 31, "#638a5d");
    sceneTree(ctx, 850, 103, 27, "#6d965e");
    fill(ctx, "#ead59a", 759, 51, 5, 34); circle(ctx, 761, 47, 8, "#d9b67c", "#443d3b", 2);
    for (let i = 0; i < 4; i++) line(ctx, "#dbcb9d", 2, 761, 47, 761 + Math.cos(i * Math.PI / 2) * 23, 47 + Math.sin(i * Math.PI / 2) * 23);
    for (const [x,y,c] of [[174,158,"#f2cb7b"],[801,415,"#c6e7a0"],[107,397,"#f4dfad"]]) {
      fill(ctx, "#315844", x, y, 3, 5); fill(ctx, c, x-2, y-2, 6, 4);
    }
  } else if (area === "liyue") {
    for (const [x,h,w,c] of [[62,58,88,"#756952"],[166,78,112,"#655a4c"],[327,62,103,"#82745a"],[522,83,122,"#62584c"],[744,59,91,"#88755a"],[860,76,112,"#5e544b"]]) {
      poly(ctx,c,[[x,topY],[x+w*.24,topY-h],[x+w*.47,topY-h+12],[x+w*.7,topY-h*.48],[x+w,topY]]);
      line(ctx,"#c8aa71",2,x+w*.27,topY-h+10,x+w*.32,topY-8);
    }
    for (const x of [126, 836]) scenePillar(ctx,x,120,43,"#947857","#d0ad70");
    fill(ctx,"#477f83",FIELD.left,143,856,16); fill(ctx,"#a7d0b9",FIELD.left,143,856,3);
    for (let x=70;x<900;x+=98) { line(ctx,"#cab07a55",2,x,184,x+46,184); }
  } else if (area === "inazuma") {
    sceneTorii(ctx, 482, 72, 1.55);
    sceneTree(ctx, 105, 111, 30, "#a867a3"); sceneTree(ctx, 861, 111, 26, "#8b5e96");
    fill(ctx,"#b7496b",66,113,4,45);fill(ctx,"#e398a9",66,113,4,6);
    for (const [x,y] of [[210,157],[752,400],[142,437],[831,200]]) {
      line(ctx,"#a974d8a3",2,x,y,x+13,y+18);line(ctx,"#d6a9f5",1,x+13,y+18,x+27,y+13);line(ctx,"#8a62c6",2,x+27,y+13,x+39,y+31);
    }
  } else if (area === "sumeru") {
    if (scene.includes("desert") || scene.includes("mine")) {
      poly(ctx,"#a98154",[[18,topY],[118,44],[213,topY],[350,51],[472,topY],[613,38],[741,topY],[844,49],[942,topY]]);
      poly(ctx,"#be9863",[[18,topY],[130,61],[222,topY],[383,65],[504,topY],[655,57],[788,topY],[900,67],[942,topY]]);
      scenePillar(ctx,157,146,48,"#93714c","#d7b275"); scenePillar(ctx,812,151,57,"#85674c","#d8b77f");
      for (let x=270;x<710;x+=96) fill(ctx,"#dfc08468",x,168+(x%3)*11,19,3);
    } else {
      sceneTree(ctx, 103, 123, 42, "#527b4e", "#745240");
      sceneTree(ctx, 859, 132, 38, "#638554", "#684a3d");
      for (const [x,y,c] of [[181,189,"#d28bc6"],[744,407,"#e2a06c"],[130,425,"#b8db79"],[806,182,"#d6bd76"]]) {
        fill(ctx,"#534a41",x,y+4,4,16); circle(ctx,x+2,y,12,c,"#263c34",2);circle(ctx,x-3,y-4,3,"#eff0bf");
      }
      for (const x of [234,697]) { line(ctx,"#856543",4,x,85,x+30,144); line(ctx,"#8bab62",5,x+20,131,x+60,155); }
    }
  } else if (area === "fontaine") {
    fill(ctx,"#8dcad12d",FIELD.left,105,856,56);
    for (const x of [106,282,678,853]) {
      fill(ctx,"#d1ecdc",x-18,35,36,50);fill(ctx,"#304d62",x-12,41,24,37);
      poly(ctx,"#dfcda5",[[x-23,39],[x,20],[x+23,39],[x+18,43],[x,28],[x-18,43]]);
    }
    if (scene.includes("underwater") || scene.includes("whale")) {
      for (const [x,h] of [[151,138],[259,198],[718,162],[827,218]]) {
        fill(ctx,"#79b6c532",x,100,38,h);line(ctx,"#a8eaf0a0",3,x+3,100,x+30,100);line(ctx,"#d6ffff59",2,x+9,105,x+9,100+h-8);
      }
      for (const [x,y,r] of [[218,241,6],[776,330,4],[541,451,5],[347,388,3],[644,178,4]]) circle(ctx,x,y,r,null,"#b4eaf099",2);
    } else {
      for (const x of [208,421,635,790]) { line(ctx,"#d0bd8b",4,x,93,x,129);circle(ctx,x,128,5,"#6bb5cc","#203947",2); }
      fill(ctx,"#335363",FIELD.left,143,856,7);fill(ctx,"#b9e5d8",FIELD.left,143,856,2);
    }
  } else if (area === "natlan") {
    poly(ctx,"#463638",[[18,topY],[86,49],[168,topY],[267,28],[355,topY],[487,43],[574,topY],[696,23],[789,topY],[887,48],[942,topY]]);
    poly(ctx,"#733d31",[[18,topY],[267,28],[355,topY],[487,43],[574,topY],[696,23],[789,topY]]);
    for (const [x,y,w] of [[116,172,126],[701,391,130],[382,435,160],[783,204,95]]) {
      line(ctx,"#ff8a4b",4,x,y,x+w*.26,y+13);line(ctx,"#ffd174",2,x+w*.26,y+13,x+w*.42,y+25);
    }
    for (const x of [85,878]) { poly(ctx,"#39313a",[[x,128],[x+12,98],[x+28,128],[x+17,136]],"#bd6446",2); }
    fill(ctx,"#d98c59",433,125,94,4);fill(ctx,"#f4c47e",458,121,42,4);
  } else if (area === "nodkrai") {
    glow(ctx,"#c5c6ff55",811,48,72);circle(ctx,811,48,24,"#e0dbf2","#8295a5",3);circle(ctx,818,44,19,"#728596");
    poly(ctx,"#495766",[[18,topY],[112,54],[215,topY],[361,63],[466,topY],[614,47],[726,topY],[853,60],[942,topY]]);
    for (const x of [147,814]) { scenePillar(ctx,x,132,46,"#6e7c83","#bcc4bd");line(ctx,"#8edbe1",2,x+6,93,x+6,131); }
    fill(ctx,"#315d70",FIELD.left,145,856,12);fill(ctx,"#b5dfe0",FIELD.left,145,856,2);
    for (const [x,y] of [[248,197],[687,395],[183,421],[828,193]]) { line(ctx,"#abdbea",2,x,y,x+14,y+15);line(ctx,"#7dc9d3",2,x+14,y+15,x+28,y+9); }
  } else if (area === "snezhnaya") {
    if (scene.includes("mine") || scene.includes("crystal")) {
      for(const [x,y,r] of [[168,111,33],[814,123,39],[239,439,28],[748,427,34]]) {
        poly(ctx,"#7194a6",[[x-r,y],[x-r*.28,y-r],[x+10,y-r*.5],[x+r,y],[x+4,y+r*.6],[x-r*.55,y+r*.7]],"#c9eef0",2);
        line(ctx,"#efffff",2,x-r*.2,y-r*.6,x+2,y+r*.4);
      }
    } else if (scene.includes("city")) {
      for (const [x,w,h] of [[84,82,68],[204,94,89],[347,76,61],[540,102,83],[714,86,71],[840,72,96]]) {
        fill(ctx,"#536b7d",x,84-h,w,h); fill(ctx,"#9bb3bd",x+5,84-h+7,w-10,3);
        poly(ctx,"#748b9a",[[x-6,84-h+2],[x+w*.48,84-h-13],[x+w+5,84-h+2]],"#d2e5e7",2);
        for (let wx=x+12;wx<x+w-8;wx+=20) for (let wy=84-h+17;wy<75;wy+=24) {
          fill(ctx,"#f2d99c",wx,wy,7,9); fill(ctx,"#35495a",wx+2,wy+2,3,5);
        }
      }
      for (const x of [99,255,589,872]) { fill(ctx,"#4a6575",x,83,5,32); fill(ctx,"#d2e5e7",x-4,79,13,5); }
      for (const [x,y] of [[142,158],[307,189],[672,166],[813,213]]) fill(ctx,"#eff9f1a6",x,y,4,3);
    } else {
      for (const [x,h] of [[102,66],[246,51],[714,58],[861,73]]) {
        poly(ctx,"#738b9a",[[x-31,84],[x-16,84-h*.68],[x,84-h],[x+17,84-h*.62],[x+33,84]],"#c8e4e7",2);
        fill(ctx,"#e1f4ef",x-2,84-h,5,15);
      }
      for(const x of [164,788]) { fill(ctx,"#557187",x,117,8,51);fill(ctx,"#b8d5dc",x-7,113,22,6); }
      for(const [x,y] of [[230,184],[730,410],[132,415],[844,200]]) fill(ctx,"#eff9f1a6",x,y,4,3);
    }
  }
  if (scene.includes("boss")) {
    circle(ctx,480,295,107,null,p.bright+"58",3);circle(ctx,480,295,84,null,p.line+"6b",2);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;line(ctx,p.bright+"6b",2,480+Math.cos(a)*88,295+Math.sin(a)*88,480+Math.cos(a)*104,295+Math.sin(a)*104);}
  }
}

function paintRoom(ctx, area, layout, scene = "") {
  const p = PALETTES[area] || PALETTES.hub;
  ctx.imageSmoothingEnabled = false;
  const bitmap = regionalSceneImage(layout);
  if (bitmap?.complete && bitmap.naturalWidth > 0) {
    // Trim the thin perimeter left by the original image sheet so adjacent
    // landscapes meet without the dark picture-frame border.
    const inset = 3;
    ctx.drawImage(bitmap, inset, inset, bitmap.naturalWidth - inset * 2,
      bitmap.naturalHeight - inset * 2, 0, 0, FIELD.width, FIELD.height);
    // A very light edge shade keeps characters, effects and doorway markers
    // legible while preserving the artwork's original colors and scenery.
    const edgeShade = ctx.createRadialGradient(480, 290, 230, 480, 290, 620);
    edgeShade.addColorStop(0, "#00000000");
    edgeShade.addColorStop(1, "#100e1d38");
    fill(ctx, edgeShade, 0, 0, FIELD.width, FIELD.height);
    return;
  }
  fill(ctx, p.fade, 0, 0, FIELD.width, FIELD.height);
  fill(ctx, p.wall, 18, 11, 924, 536);
  fill(ctx, p.seam, FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
  ctx.save();
  ctx.beginPath();
  ctx.rect(FIELD.left, FIELD.top, 856, 432);
  ctx.clip();
  paintTiles(ctx, p);
  paintRegionalBackdrop(ctx, area, scene, p);
  for (const tile of layout?.terrain || []) paintTerrain(ctx, tile);
  ctx.restore();
  fill(ctx, "#211b28", FIELD.left, FIELD.top - 7, 856, 8);
  fill(ctx, p.line, FIELD.left, FIELD.top - 8, 856, 2);
  for (const x of [18, 908]) {
    fill(ctx, p.fade, x, 80, 34, 441);
    fill(ctx, p.line, x + 3, 80, 26, 439);
    fill(ctx, p.wall, x + 6, 81, 19, 438);
    for (let y = 100; y < 519; y += 38) {
      fill(ctx, p.fade, x + 6, y, 18, 2);
      fill(ctx, p.seam, x + 26, y + 2, 3, 33);
    }
  }
  fill(ctx, "#161421", FIELD.left, FIELD.bottom, 856, 15);
  fill(ctx, p.line, FIELD.left, FIELD.bottom + 2, 856, 2);
  fill(ctx, p.dim, FIELD.left, FIELD.bottom + 14, 856, 2);
  for (let x = 70; x < 900; x += 36) {
    fill(ctx, p.wall, x, FIELD.bottom + 6, 24, 4);
    fill(ctx, p.seam, x + 5, FIELD.bottom + 7, 14, 3);
  }
  drawGate(ctx, 480, 57, p);
  for (const x of [74, 380, 583, 884]) paintLamp(ctx, p, x, 78, ["fontaine", "nodkrai", "snezhnaya"].includes(area));
  for (const x of [40, 923]) {
    paintLamp(ctx, p, x, 232, ["fontaine", "nodkrai", "snezhnaya"].includes(area));
    paintLamp(ctx, p, x, 421, ["fontaine", "nodkrai", "snezhnaya"].includes(area));
  }
  for (const x of [139, 816]) glow(ctx, p.light + "2d", x, 532, 145);
  for (const rect of layout?.cover || []) if (!rect.boundary) drawCover(ctx, rect, p, area);
  const vignette = ctx.createRadialGradient(480, 290, 200, 480, 290, 622);
  vignette.addColorStop(0, "#00000000");
  vignette.addColorStop(1, "#160d2254");
  fill(ctx, vignette, 0, 0, FIELD.width, FIELD.height);
}

function paintCar(ctx, x, y, p) {
  fill(ctx, "#101723", x + 5, y + 22, 159, 7);
  poly(ctx, p.dim, [[x, y + 7], [x + 10, y], [x + 153, y], [x + 169, y + 9], [x + 165, y + 22], [x + 7, y + 22]], p.seam, 2);
  fill(ctx, p.line, x + 9, y + 4, 144, 6);
  for (let i = 16; i < 146; i += 29) {
    fill(ctx, p.fade, x + i, y + 10, 19, 8);
    fill(ctx, p.bright, x + i, y + 10, 15, 2);
  }
}

function drawGate(ctx, x, y, p) {
  fill(ctx, "#171521", x - 57, y - 32, 114, 63);
  fill(ctx, p.line, x - 56, y - 29, 12, 60);
  fill(ctx, p.line, x + 44, y - 29, 12, 60);
  fill(ctx, p.line, x - 56, y - 36, 112, 10);
  fill(ctx, "#b593735c", x - 56, y - 35, 112, 3);
  fill(ctx, "#171523", x - 42, y - 23, 84, 49);
  fill(ctx, p.wall, x - 36, y - 20, 34, 42);
  fill(ctx, p.wall, x + 2, y - 20, 34, 42);
  for (let row = 0; row < 3; row++) {
    fill(ctx, p.line, x - 34, y - 13 + row * 11, 68, 3);
    fill(ctx, p.fade, x - 35, y - 10 + row * 11, 70, 1);
  }
  glow(ctx, p.dim + "66", x, y + 22, 59);
  fill(ctx, p.bright, x - 11, y + 4, 6, 3);
  fill(ctx, p.bright, x + 6, y + 4, 6, 3);
  fill(ctx, p.bright, x - 10, y - 31, 20, 3);
}

function drawCover(ctx, rect, p, area = "liyue") {
  const {x, y, w, h} = rect;
  fill(ctx, "#160f2175", x + 5, y + 5, w + 3, h + 4);
  if (area === "mondstadt" || area === "sumeru") {
    fill(ctx, "#42372f", x + w * 0.37, y + h * 0.28, w * 0.28, h * 0.67);
    circle(ctx, x + w * 0.48, y + h * 0.36, Math.max(13, w * 0.38), area === "sumeru" ? "#4d7952" : "#628555", "#29382f", 3);
    for (const [dx, dy] of [[.18,.32],[.62,.26],[.72,.45],[.27,.51]]) circle(ctx, x+w*dx,y+h*dy,3,p.bright);
  } else if (area === "liyue") {
    poly(ctx, "#83745d", [[x,y+h*.38],[x+w*.22,y+h*.18],[x+w*.5,y+h*.35],[x+w*.78,y+h*.15],[x+w,y+h*.34],[x+w,y+h],[x,y+h]], "#3b3430", 3);
    line(ctx, "#e4c98a", 3, x + 4, y + h * .63, x + w - 4, y + h * .63);
    fill(ctx, "#b37554", x + w * .25, y + h * .32, w * .5, 5);
  } else if (area === "inazuma") {
    fill(ctx, "#514353", x + 3, y + 4, w - 6, h - 7);
    fill(ctx, "#a9586e", x + w * .18, y + 5, w * .13, h - 10);
    fill(ctx, "#a9586e", x + w * .69, y + 5, w * .13, h - 10);
    fill(ctx, "#d7b478", x + w * .09, y + 5, w * .82, 5);
    for (let i=0;i<4;i++) fill(ctx, p.bright, x + 8 + i * (w-16)/4, y+h*.52, 3, 3);
  } else if (area === "fontaine" || area === "nodkrai") {
    fill(ctx, "#263b49", x + 4, y + 5, w - 8, h - 8);
    fill(ctx, p.dim, x + 8, y + 8, w - 16, 5);
    for (let i=0;i<4;i++) {
      const xx=x+9+i*(w-22)/4;
      fill(ctx, "#b9e9df", xx, y + 15, 4, h - 25);
      circle(ctx, xx+2, y+13, 4, p.bright);
    }
  } else {
    poly(ctx, area === "natlan" ? "#302930" : "#6d8290", [[x,y+h],[x+w*.15,y+h*.37],[x+w*.35,y+h*.63],[x+w*.53,y+h*.13],[x+w*.75,y+h*.54],[x+w*.88,y+h*.29],[x+w,y+h*.6],[x+w,y+h],[x,y+h]], "#28323d", 3);
    if (area === "natlan") { line(ctx,"#ff8c4e",3,x+w*.48,y+h*.4,x+w*.56,y+h*.8);line(ctx,"#ffc46d",2,x+w*.56,y+h*.8,x+w*.68,y+h); }
    else { fill(ctx,"#f1fbf7",x+w*.5-2,y+h*.18,5,13);fill(ctx,"#b4d8e5",x+w*.21,y+h*.52,w*.14,3); }
  }
}

function paintHub(ctx) {
  paintRoom(ctx, "hub", {terrain: [], cover: []});
  ctx.save();
  fill(ctx, "#352633", 208, 127, 544, 327);
  fill(ctx, "#89674b", 211, 130, 538, 320);
  fill(ctx, "#423b3c", 216, 135, 528, 310);
  fill(ctx, "#74624b", 222, 140, 516, 300);
  fill(ctx, "#33474d", 224, 142, 512, 296);
  fill(ctx, "#3b545a", 231, 149, 498, 282);
  for (const [x, y, flip] of [[231, 149, 1], [726, 149, -1], [231, 426, 1], [726, 426, -1]]) {
    fill(ctx, "#a18758", x + (flip === 1 ? 0 : -18), y, 20, 3);
    fill(ctx, "#a18758", x, y - (y < 200 ? 0 : 17), 3, 20);
  }
  glow(ctx, "#61c6da79", 142, 208, 188);
  glow(ctx, "#e88a525f", 815, 212, 193);
  drawProp(ctx, 1, 129, 184, 2.05);
  drawProp(ctx, 2, 83, 241, 1.6);
  drawProp(ctx, 0, 151, 402, 1.95);
  drawProp(ctx, 4, 825, 206, 2.1);
  drawProp(ctx, 3, 806, 405, 2.05);
  drawProp(ctx, 5, 867, 281, 1.55);
  paintLamp(ctx, PALETTES.hub, 107, 304);
  paintLamp(ctx, PALETTES.hub, 856, 330);
  drawPixelActor(ctx, ACTOR_IMAGES.player, 480, 456, 2, false, 0, false);
  drawPixelActor(ctx, ACTOR_IMAGES.repair, 763, 385, 2, false, 0, false);
  ctx.restore();
}

const SCENE_LIGHTS = {"mondstadt-02": [{"x": 378.0, "y": 60.5, "r": 34, "color": "#7effc2"}, {"x": 578.9, "y": 62.2, "r": 34, "color": "#7effc2"}, {"x": 360.1, "y": 486.5, "r": 32, "color": "#7effc2"}], "mondstadt-01": [{"x": 764.2, "y": 393.5, "r": 30, "color": "#ffe08a"}], "mondstadt-04": [{"x": 707.6, "y": 373.8, "r": 30, "color": "#ffd27a"}], "liyue-01": [{"x": 141.1, "y": 80.2, "r": 30, "color": "#ffbe62"}, {"x": 481.5, "y": 281.9, "r": 30, "color": "#ffbe62"}, {"x": 796.9, "y": 410.5, "r": 30, "color": "#ffbe62"}, {"x": 815.0, "y": 78.5, "r": 30, "color": "#ffbe62"}, {"x": 378.3, "y": 47.1, "r": 30, "color": "#ffbe62"}, {"x": 579.8, "y": 46.7, "r": 30, "color": "#ffbe62"}], "liyue-02": [{"x": 276.4, "y": 29.8, "r": 30, "color": "#ffc468"}, {"x": 343.2, "y": 34.3, "r": 30, "color": "#ffc468"}, {"x": 439.9, "y": 13.2, "r": 30, "color": "#ffc468"}, {"x": 651.1, "y": 50.2, "r": 30, "color": "#ffc468"}, {"x": 582.4, "y": 56.7, "r": 30, "color": "#ffc468"}, {"x": 395.5, "y": 57.8, "r": 30, "color": "#ffc468"}], "liyue-05": [{"x": 863.3, "y": 471.2, "r": 30, "color": "#ffb54a"}, {"x": 333.5, "y": 214.5, "r": 30, "color": "#ffb54a"}, {"x": 82.6, "y": 485.6, "r": 30, "color": "#ffb54a"}, {"x": 47.8, "y": 131.0, "r": 30, "color": "#ffb54a"}, {"x": 228.6, "y": 43.8, "r": 30, "color": "#ffb54a"}, {"x": 375.9, "y": 529.8, "r": 30, "color": "#ffb54a"}], "inazuma-01": [{"x": 198.1, "y": 432.8, "r": 30, "color": "#ffcf78"}], "inazuma-05": [{"x": 257.2, "y": 448.4, "r": 30, "color": "#c58eff"}, {"x": 715.3, "y": 452.5, "r": 30, "color": "#c58eff"}, {"x": 717.2, "y": 114.1, "r": 30, "color": "#c58eff"}, {"x": 864.0, "y": 491.8, "r": 30, "color": "#c58eff"}, {"x": 889.0, "y": 226.9, "r": 30, "color": "#c58eff"}], "sumeru-06": [{"x": 330.3, "y": 177.4, "r": 30, "color": "#ffbe58"}, {"x": 214.6, "y": 412.2, "r": 30, "color": "#ffbe58"}, {"x": 745.3, "y": 412.7, "r": 30, "color": "#ffbe58"}, {"x": 214.8, "y": 125.7, "r": 30, "color": "#ffbe58"}, {"x": 745.6, "y": 127.5, "r": 30, "color": "#ffbe58"}], "fontaine-06": [{"x": 367.5, "y": 245.8, "r": 30, "color": "#7ce2ff"}, {"x": 571.7, "y": 96.3, "r": 30, "color": "#7ce2ff"}, {"x": 388.1, "y": 97.1, "r": 30, "color": "#7ce2ff"}, {"x": 207.7, "y": 96.9, "r": 30, "color": "#7ce2ff"}, {"x": 751.7, "y": 96.7, "r": 30, "color": "#7ce2ff"}], "natlan-04": [{"x": 542.3, "y": 276.9, "r": 30, "color": "#ff9e4a"}, {"x": 434.7, "y": 267.1, "r": 30, "color": "#ff9e4a"}, {"x": 606.3, "y": 220.2, "r": 30, "color": "#ff9e4a"}, {"x": 344.9, "y": 349.4, "r": 30, "color": "#ff9e4a"}, {"x": 429.4, "y": 395.7, "r": 30, "color": "#ff9e4a"}, {"x": 658.8, "y": 301.6, "r": 30, "color": "#ff9e4a"}], "natlan-06": [{"x": 317.5, "y": 86.7, "r": 30, "color": "#ff8838"}, {"x": 303.5, "y": 537.0, "r": 30, "color": "#ff8838"}, {"x": 651.7, "y": 535.0, "r": 30, "color": "#ff8838"}, {"x": 126.0, "y": 221.3, "r": 30, "color": "#ff8838"}, {"x": 654.6, "y": 102.3, "r": 30, "color": "#ff8838"}, {"x": 237.1, "y": 522.1, "r": 30, "color": "#ff8838"}], "snezhnaya-03": [{"x": 800.4, "y": 467.0, "r": 30, "color": "#ff9d4a"}, {"x": 157.3, "y": 458.9, "r": 30, "color": "#ff9d4a"}, {"x": 116.5, "y": 110.2, "r": 30, "color": "#ff9d4a"}, {"x": 844.3, "y": 106.1, "r": 30, "color": "#ff9d4a"}, {"x": 328.6, "y": 191.9, "r": 30, "color": "#ff9d4a"}, {"x": 786.5, "y": 552.1, "r": 30, "color": "#ff9d4a"}]};
const FOREGROUND_SCENE_FILES = {
  "mondstadt-02": "蒙德-02-fg.png",
  "mondstadt-03": "蒙德-03-fg.png",
  "liyue-01": "璃月-01-fg.png",
  "liyue-03": "璃月-03-fg.png",
  "inazuma-02": "稻妻-02-fg.png",
  "inazuma-03": "稻妻-03-fg.png",
  "sumeru-01": "须弥-01-fg.png",
  "sumeru-02": "须弥-02-fg.png",
  "natlan-02": "纳塔-02-fg.png",
  "snezhnaya-01": "至冬-01-fg.png"
};
const foregroundSceneCache = new Map();
function foregroundSceneImage(layout) {
  const key = layout?.scene?.layout;
  const fname = key && FOREGROUND_SCENE_FILES[key];
  if (!fname) return null;
  if (!foregroundSceneCache.has(key)) {
    const img = new Image();
    img.src = "八地区像素场景设计/独立场景/" + fname;
    foregroundSceneCache.set(key, img);
  }
  const img = foregroundSceneCache.get(key);
  return img.complete && img.naturalWidth ? img : null;
}

function drawAmbient(ctx, area, layout, time, reducedMotion) {
  if (!reducedMotion) {
    const lights = SCENE_LIGHTS[layout?.scene?.layout];
    if (lights) {
      ctx.save();
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        const pulse = 0.85 + Math.sin(time * 2.7 + i * 1.9) * 0.15;
        const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.r * pulse);
        g.addColorStop(0, l.color + "aa");
        g.addColorStop(0.35, l.color + "44");
        g.addColorStop(1, l.color + "00");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(l.x, l.y, l.r * pulse, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }
  if (layout && !reducedMotion) {
    for (const tile of layout.terrain) {
      if (tile.type !== "belt") continue;
      const end = tile.x + tile.w;
      for (let x = tile.x + (time * 82 * tile.direction % 39 + 39) % 39; x < end - 16; x += 39) {
        const mid = tile.y + tile.h / 2;
        if (x < tile.x + 12) continue;
        line(ctx, "#efad6990", 2, x - tile.direction * 7, mid - 7, x, mid);
        line(ctx, "#efad6990", 2, x, mid, x - tile.direction * 7, mid + 7);
      }
    }
  }
  if (reducedMotion) return;
  const isIndoor = Boolean(layout?.scene?.layout && ["mondstadt-04", "fontaine-02", "fontaine-06", "nodkrai-04"].includes(layout.scene.layout));
  const count = isIndoor ? 12 : 28;
  const pal = PALETTES[area] || PALETTES.hub;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = (i * 97.31) % 1;
    let vx = 14, vy = 16;
    if (area === "natlan") { vx = 10; vy = -26; }
    else if (area === "snezhnaya") { vx = -12; vy = 34; }
    else if (area === "inazuma") { vx = -16; vy = 22; }
    else if (area === "fontaine") { vx = 6; vy = -12; }
    else if (area === "sumeru" || area === "nodkrai") { vx = 8; vy = -6; }
    const sway = Math.sin(time * (1.2 + seed * 1.4) + i * 2.1) * (area === "inazuma" ? 18 : 10);
    const x = (i * 239 + time * vx + sway + FIELD.width * 100) % FIELD.width;
    const y = (i * 163 + time * vy + FIELD.height * 100) % FIELD.height;
    if (area === "inazuma") {
      // Drifting sakura petals
      ctx.globalAlpha = 0.45 + (i % 3) * 0.14;
      ctx.fillStyle = i % 2 ? "#ffd4ea" : "#ffa8d4";
      ctx.fillRect(Math.round(x), Math.round(y), 4, 2);
      ctx.fillRect(Math.round(x + 1), Math.round(y + 1), 3, 2);
    } else if (area === "liyue") {
      // Floating golden ginkgo leaves & lantern embers
      ctx.globalAlpha = i % 4 === 0 ? 0.65 : 0.42;
      ctx.fillStyle = i % 4 === 0 ? "#ffe09a" : "#e6b856";
      ctx.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 4 : 3, 2);
    } else if (area === "mondstadt") {
      // Soft drifting dandelion wisps
      ctx.globalAlpha = 0.35 + (i % 3) * 0.14;
      ctx.fillStyle = i % 3 === 0 ? "#f8fff0" : "#b8efc4";
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
      ctx.fillRect(Math.round(x + 2), Math.round(y - 1), 1, 1);
    } else if (area === "sumeru" || area === "nodkrai") {
      // Glowing floating fireflies / moonlight dust
      const pulse = 0.32 + 0.38 * Math.abs(Math.sin(time * 2.4 + i));
      ctx.globalAlpha = pulse;
      ctx.fillStyle = area === "nodkrai" ? "#cde6ff" : "#c8ff99";
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    } else if (area === "fontaine") {
      // Soft translucent mist droplets / bubbles
      ctx.globalAlpha = 0.32;
      circle(ctx, x, y, i % 3 === 0 ? 2.5 : 1.6, null, "#c8f2ff", 1);
    } else if (area === "natlan") {
      // Rising glowing embers
      ctx.globalAlpha = 0.55 + (i % 3) * 0.15;
      ctx.fillStyle = i % 2 ? "#ffcb70" : "#ff8648";
      ctx.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 3 : 2, 2);
    } else if (area === "snezhnaya") {
      // Crisp diagonal drifting snow
      ctx.globalAlpha = 0.45 + (i % 3) * 0.18;
      ctx.fillStyle = "#f2faff";
      const s = i % 3 === 0 ? 3 : 2;
      ctx.fillRect(Math.round(x), Math.round(y), s, s);
    } else {
      ctx.globalAlpha = i % 5 === 0 ? 0.45 : 0.2;
      fill(ctx, pal.bright, x, y, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
    }
  }
  ctx.restore();
}

function drawHazard(ctx, item, edges=false) {
  const active = item.age >= item.tell;
  const ratio = item.tell>0?Math.min(1,item.age/item.tell):1;
  ctx.save();
  ctx.beginPath();
  ctx.rect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
  ctx.clip();
  const paint = item.color + (active ? "59" : "29");
  const stroke = active?"#ffc084":ratio>.8?"#fff0b4":"#ffb16f";
  if (item.kind === "circle") {
    if(!edges){
      circle(ctx,item.x,item.y,item.radius,paint,null);
      if(!active)circle(ctx,item.x,item.y,Math.max(2,item.radius*ratio),item.color+"30",null);
    }else{
      ctx.beginPath();ctx.arc(item.x,item.y,item.radius,0,TAU);threatStroke(ctx,stroke,active?3:2);
      for(let i=0;i<4;i++){
        const a=i*TAU/4,outer=mobPoint(item,a,item.radius),inner=mobPoint(item,a,item.radius-9);
        threatLine(ctx,stroke,2,inner.x,inner.y,outer.x,outer.y);
      }
      if(!active){ctx.beginPath();ctx.arc(item.x,item.y,item.radius-5,-Math.PI/2,-Math.PI/2+TAU*ratio);ctx.strokeStyle="#fff0b4";ctx.lineWidth=2;ctx.stroke();}
    }
    if (item.mobZone && active && !edges) {
      const progress=(item.age-item.tell)%0.78/0.78;
      circle(ctx,item.x,item.y,Math.max(3,item.radius*progress),null,item.color+"d0",3);
      for(let i=0;i<8;i++){
        const angle=i*TAU/8+item.age*.8;
        const point=mobPoint(item,angle,item.radius*(.58+.16*Math.sin(item.age*8+i)));
        fill(ctx,item.color,point.x-2,point.y-6,4,8);
      }
    }
    if(edges){
      threatLine(ctx,stroke,2,item.x-5,item.y,item.x+5,item.y);
      threatLine(ctx,stroke,2,item.x,item.y-5,item.x,item.y+5);
    }
  } else {
    const half = item.width / 2;
    if(!edges)fill(ctx,paint,FIELD.left,item.y-half,FIELD.right-FIELD.left,item.width);
    else for(const y of [item.y-half,item.y+half])threatLine(ctx,stroke,2,FIELD.left,y,FIELD.right,y);
    if (item.kind === "cross") {
      if(!edges)fill(ctx,paint,item.x-half,FIELD.top,item.width,FIELD.bottom-FIELD.top);
      else for(const x of [item.x-half,item.x+half])threatLine(ctx,stroke,2,x,FIELD.top,x,FIELD.bottom);
    }
    if(!active&&edges)fill(ctx,"#fff0b4",FIELD.left,item.y-1,(FIELD.right-FIELD.left)*ratio,2);
  }
  ctx.restore();
}

function shadow(ctx, x, y, width, height = 6) {
  const w = Math.round(width);
  const h = Math.max(3, Math.round(height));
  const color = "#140f1b96";
  fill(ctx, color, x - w + 4, y - h, 2 * w - 8, 2 * h);
  fill(ctx, color, x - w, y - h + 3, 4, Math.max(2, 2 * h - 6));
  fill(ctx, color, x + w - 4, y - h + 3, 4, Math.max(2, 2 * h - 6));
}

function drawPixelActor(ctx, sprite, x, y, scale, flipped, lift, flash) {
  const w = sprite.width * scale;
  const h = sprite.height * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y - lift));
  if (flipped) ctx.scale(-1, 1);
  if (flash) ctx.filter = "brightness(1.7)";
  ctx.drawImage(sprite, -Math.floor(w / 2), -Math.floor(h * 0.62), w, h);
  ctx.restore();
}

function drawEnemy(ctx, enemy, time, reducedMotion) {
  const spec = ENEMIES[enemy.kind];
  if (spec.mob) {
    drawRegionalMob(ctx,enemy,time,reducedMotion);
    return;
  }
  const color = spec.color;
  const behavior = spec.behavior || enemy.kind;
  const sprite = ACTOR_IMAGES[spec.sprite] || ACTOR_IMAGES[behavior] || ACTOR_IMAGES.crawler;
  const r = spec.radius;
  const scale = spec.boss ? 4 : 2;
  const bob = reducedMotion ? 0 : Math.round((Math.sin(time * (spec.boss ? 4 : 9) + enemy.id) + 1) * 1.7);
  shadow(ctx, enemy.x, enemy.y + r * 0.69, r * (spec.boss ? 1.21 : 1.12), r * 0.27);
  if (enemy.elite) circle(ctx, enemy.x, enemy.y + 4, r + 6, "#df946132", "#ffbd76a3", 2);
  if (behavior === "skater" && enemy.wait > 0 && enemy.wait < 0.42) {
    line(ctx, "#ffc18ebd", 3, enemy.x, enemy.y, enemy.x + Math.cos(enemy.angle) * 102, enemy.y + Math.sin(enemy.angle) * 102);
  }
  if (spec.boss && enemy.move?.delay > 0) {
    glow(ctx, color + "68", enemy.x, enemy.y, r + 23);
  }
  if (!spec.boss) circle(ctx, enemy.x, enemy.y + 3, r + 2, null, color + "70", enemy.elite ? 2 : 1);
  drawPixelActor(ctx, sprite, enemy.x, enemy.y, scale, Math.cos(enemy.angle) < -0.06, bob, enemy.flash > 0);
  if (behavior === "shield") {
    ctx.save();
    ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
    ctx.rotate(enemy.angle);
    poly(ctx, "#9c613f", [[12, -15], [19, -12], [22, -6], [22, 6], [19, 12], [12, 15]], "#211a27", 2);
    line(ctx, "#ffe4a1", 3, 18, -9, 19, 8);
    ctx.restore();
  }
  if (enemy.slow > 0) circle(ctx, enemy.x, enemy.y, r + 7, null, "#9cefffaa", 2);
  if (enemy.galleryBurn) {
    const x = enemy.x + r * 0.65;
    const y = enemy.y - r * 0.4;
    poly(ctx, "#fc7c45", [[x,y-13],[x+5,y-5],[x+3,y+1],[x-4,y+1],[x-5,y-5]]);
    fill(ctx, "#ffe2a8", x - 1, y - 5, 2, 4);
  }
  if (!spec.boss) {
    const y = enemy.y - sprite.height * scale * 0.62 - 8 - bob;
    const label = spec.name.length > 9 ? spec.name.slice(0, 8) + "…" : spec.name;
    ctx.font = enemy.elite ? "bold 10px Microsoft YaHei, sans-serif" : "9px Microsoft YaHei, sans-serif";
    const labelWidth = Math.max(30, Math.ceil(ctx.measureText(label).width) + 9);
    fill(ctx, "#171622d9", enemy.x - labelWidth / 2, y - 13, labelWidth, 12);
    fill(ctx, enemy.elite ? "#ffbd76" : color, enemy.x - labelWidth / 2, y - 13, 2, 12);
    ctx.fillStyle = "#fff1d9";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    enemy._nameplateTop = y - 14;
    ctx.fillText(label, Math.round(enemy.x), Math.round(y - 7));
  }
  if (!spec.boss && enemy.hp < enemy.maxHp) {
    const y = enemy.y - sprite.height * scale * 0.62 - 8 - bob;
    fill(ctx, "#221826", enemy.x - r, y, r * 2, 5);
    fill(ctx, color, enemy.x - r + 1, y + 1, (r * 2 - 2) * enemy.hp / enemy.maxHp, 3);
  }
}

const arsenalSheets = new Map();

function arsenalSheet(weapon) {
  if (!arsenalSheets.has(weapon.sheet)) {
    const image = new Image();
    image.src = weapon.sheet;
    arsenalSheets.set(weapon.sheet, image);
  }
  return arsenalSheets.get(weapon.sheet);
}

function drawArsenalSprite(ctx, weapon, x, y, size) {
  const sheet = arsenalSheet(weapon);
  if (!sheet.naturalWidth) return false;
  const cell = Math.round(sheet.naturalWidth / 8) || 64;
  const col = weapon.slot % 8;
  const row = Math.floor(weapon.slot / 8);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sheet, col * cell, row * cell, cell, cell, x, y, size, size);
  return true;
}

function arsenalBladeAngle(pose, flipped, weapon, meleeMotion) {
  const facing = flipped ? -1 : 1;
  return pose.aim + facing * (meleeMotion ? pose.angle : weapon.kind === "polearm" ? -0.61 : 0.56);
}

function drawArsenalInHand(ctx, player, weapon, time, reducedMotion, pose, hand, flipped) {
  const angle = pose.aim, face = flipped ? -1 : 1;
  if (hand) ctx.translate(Math.round(hand.x), Math.round(hand.y));
  else {
    const point = arsenalPoint(player, weapon);
    ctx.translate(Math.round(point.x + pose.x + Math.cos(player.angle) * pose.reach),
      Math.round(point.y - pose.lift + pose.y + Math.sin(player.angle) * pose.reach));
  }
  if (weapon.kind === "catalyst") {
    const hover = weapon.held || reducedMotion ? 0 : Math.round(Math.sin(time * 5) * 3);
    if (hand && !weapon.held) ctx.translate(Math.cos(angle) * 12, Math.sin(angle) * 12 - 6);
    if (flipped) ctx.scale(-1, 1);
    ctx.rotate(pose.angle * 0.38);
    return drawArsenalSprite(ctx, weapon, -17, -19 + hover, 34);
  }
  if (weapon.kind === "bow") {
    ctx.rotate(angle + pose.angle * face + Math.PI * 0.75);
    return drawArsenalSprite(ctx, weapon, -21, -21, 42);
  }
  const spear = weapon.kind === "polearm";
  const size = spear ? 62 : weapon.kind === "sword" ? 45 : 56;
  const gx = spear ? 0.42 : 0.24, gy = 1 - gx;
  if (!hand) {
    const snap = Math.round(angle / (Math.PI / 8)) * Math.PI / 8;
    ctx.rotate(snap + pose.angle * face + Math.PI / 4);
    return drawArsenalSprite(ctx, weapon, -size * gx, -size * gy, size);
  }
  const blade = arsenalBladeAngle(pose, flipped, weapon, !reducedMotion && !!player.avatarMotion);
  ctx.rotate(blade + Math.PI / 4);
  return drawArsenalSprite(ctx, weapon, -size * gx, -size * gy, size);
}

function drawPlayer(ctx, player, time, reducedMotion) {
  const {x, y} = player;
  const formSprite = player.gallery?.form?.sprite;
  const stance = stanceSpriteForPlayer(player);
  const stanceMount = stance && ["sling", "deck", "board"].includes(stance.flight);
  shadow(ctx, x, y + 12, formSprite === "motorcycle" ? 37 : formSprite === "flyingGun" || stanceMount ? 27 : 16);
  if (player.armed && player.core) {
    circle(ctx, x, y, 24, CORES[player.core].color + "20", CORES[player.core].color, 2);
  } else if (player.skillBoost > 0 || player.special?.overdrive > 0) {
    const active = CREW[player.actor].colors[2];
    circle(ctx, x, y, 22, active + "25", active, 2);
  }
  ctx.save();
  const hit=player.hitPose;
  if(hit&&hit.until>time){
    const decay=clamp((hit.until-time)/(hit.until-hit.start),0,1);
    const kick=hit.amount*decay*(reducedMotion?.3:1);
    ctx.translate(Math.cos(hit.angle)*kick,Math.sin(hit.angle)*kick*.55);
    if(hit.kind==="hurt")ctx.filter="brightness("+(1+decay*.22)+")";
  }
  if (!reducedMotion && player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.78;
  if (!drawFormTransition(ctx, player, time, reducedMotion)) drawPlayerBody(ctx, player, time, reducedMotion);
  ctx.restore();
}

function drawPlayerBody(ctx, player, time, reducedMotion, offsets = null) {
  const {x, y, weapon} = player;
  const color = WEAPONS[weapon].color;
  const stance = stanceSpriteForPlayer(player);
  const stanceMount = stance && ["sling", "deck", "board"].includes(stance.flight);
  const pose = avatarPose(player, reducedMotion, time);
  if (offsets) {
    pose.x += offsets.x || 0;
    pose.y += offsets.y || 0;
    pose.lift += offsets.lift || 0;
    pose.tilt += offsets.tilt || 0;
    pose.height *= offsets.height || 1;
    if (offsets.aim != null) pose.aim = offsets.aim;
  }
  ctx.save();
  if (formPresentation(player.gallery?.form)?.[1] === "cat") {
    if (!stance || !drawStanceAvatar(ctx, player, pose, stance, time, reducedMotion)) {
      drawCastCat(ctx, player, pose, time, reducedMotion);
    }
    ctx.restore();
    return;
  }
  const angle = pose.aim;
  if (drawFormVehicle(ctx, player, time, reducedMotion)) {
    ctx.restore();
    return;
  }
  drawFormWolf(ctx, player, pose, time, reducedMotion);
  const flipped = Math.cos(angle) < -0.06;
  const aimUp = Math.sin(angle) < -0.38;
  const frontEquipment = player.appearance && ["bow", "greatsword", "polearm", "catalyst"].includes(WEAPONS[weapon].kind);
  const hand = avatarHand(player, pose, flipped);
  const weaponTilt = pose.angle * (flipped ? -1 : 1);
  const sprite = ACTOR_IMAGES[player.actor] || ACTOR_IMAGES.player;
  const actorScale = CREW[player.actor] ? 2.35 : 2.55;
  function drawActor() {
    // Keep the player's real faithful portrait during transformed stances instead of swapping to the simplified polygon doll,
    // and layer a crisp elemental stance aura + ground ring using the stance's signature trim colors.
    if (stance && !reducedMotion) {
      const auraColor = stance.trim || color;
      const pulse = Math.sin(time * 7) * 2;
      ctx.save();
      ctx.globalAlpha = 0.42;
      circle(ctx, x + pose.x, y + 11 + pose.y, 26 + pulse * 0.5, null, auraColor, 2.5);
      ctx.globalAlpha = 0.18;
      circle(ctx, x + pose.x, y + 11 + pose.y, 22, auraColor, null, 0);
      ctx.restore();
    }
    if (!drawPlayerAvatar(ctx, player, flipped, pose)) {
      if (stance && drawStanceAvatar(ctx, player, pose, stance, time, reducedMotion)) return;
      drawPixelActor(ctx, sprite, x + pose.x, y + pose.y, actorScale, flipped, pose.lift, false);
    }
  }
  if (offsets?.sheathe) {
    drawActor();
    ctx.restore();
    return;
  }
  if (typeof hasHeroSpriteSheet === "function" && hasHeroSpriteSheet(player)) {
    const sheetStyle = player.gallery?.form?.weaponStyle || player.gallery?.style;
    const sheetMountUnder = ["board", "flightdeck"].includes(sheetStyle);
    if (sheetMountUnder) {
      drawRosterWeapon(ctx, player, pose, sheetStyle);
    }
    if (typeof hasUnarmedHeroSpriteSheet === "function" && hasUnarmedHeroSpriteSheet(player)) {
      // Unarmed 4x3 hero sheet: render the REAL equipped Roguelike weapon (all 254 HD weapons) directly in hand!
      const eqSpec = WEAPONS[weapon];
      const sheetHand = typeof heroUnarmedHandAnchor === "function"
        ? heroUnarmedHandAnchor(player, pose, flipped, time) : null;
      const drawSheetInHand = () => {
        if (sheetMountUnder) return true;
        if (sheetStyle && sheetStyle !== "hands") {
          drawRosterWeapon(ctx, player, pose, sheetStyle);
          return true;
        }
        if (eqSpec?.kind) {
          ctx.save();
          const ok = drawArsenalInHand(ctx, player, eqSpec, time, reducedMotion, pose, sheetHand, flipped);
          ctx.restore();
          if (sheetHand && ok && eqSpec.kind !== "catalyst" && typeof drawArsenalGrip === "function") {
            drawArsenalGrip(ctx, sheetHand);
          }
          return ok;
        }
        return false;
      };
      if (aimUp && !frontEquipment) {
        drawSheetInHand();
        drawActor();
      } else {
        drawActor();
        drawSheetInHand();
      }
      ctx.restore();
      return;
    }
    drawActor();
    const eqSpec = WEAPONS[weapon];
    if (typeof drawHoveringEquippedWeapon === "function" && eqSpec?.kind) {
      drawHoveringEquippedWeapon(ctx, player, eqSpec, flipped, time, reducedMotion);
    }
    ctx.restore();
    return;
  }
  const galleryStyle = player.gallery?.form?.weaponStyle || player.gallery?.style;
  const mountUnderActor = ["board", "wheel", "airgun", "flightdeck"].includes(galleryStyle);
  if (mountUnderActor) {
    drawRosterWeapon(ctx, player, pose, galleryStyle);
  }
  if (!aimUp || frontEquipment) drawActor();

  const spec = WEAPONS[weapon];
  let drawn = mountUnderActor;
  const animatedEquipment = mountUnderActor
    || (stanceMount && avatarFrame(player, pose))
    || drawCombatEquipment(ctx, player, spec, pose, flipped, reducedMotion, galleryStyle, time);
  if (animatedEquipment) drawn = true;
  else if (galleryStyle) {
    if (galleryStyle !== "hands" || !avatarFrame(player, pose)) drawRosterWeapon(ctx, player, pose, galleryStyle);
    drawn = true;
  } else if (spec.kind) {
    ctx.save();
    drawn = drawArsenalInHand(ctx, player, spec, time, reducedMotion, pose, hand, flipped);
    ctx.restore();
  } else if (spec.native) {
    const role = CREW[spec.native];
    ctx.save();
    ctx.translate(Math.round(x + pose.x + Math.cos(angle) * (17 + pose.reach)),
      Math.round(y + pose.y + Math.sin(angle) * (14 + pose.reach) + 3 - pose.lift));
    ctx.rotate(Math.round(angle / (Math.PI / 8)) * Math.PI / 8 + weaponTilt);
    const motion = player.avatarMotion?.key;
    const railBlade = role.special === "switchrail" && (motion === "railSlash" || motion === "railThrust"
      || motion === "railClose" || (motion !== "railShot" && motion !== "railOpen" && player.special.form === "close"));
    if (role.group === "edge" || role.group === "spear" || railBlade) {
      const reach = role.group === "spear" ? 26 : 17;
      line(ctx, "#171322", 6, -6, 0, reach, 0);
      line(ctx, role.colors[1], 3, -5, 0, reach - 4, 0);
      poly(ctx, role.colors[2], [[reach-7,-4],[reach,0],[reach-7,4]]);
      fill(ctx, role.colors[2], 1, -5, 3, 10);
    } else if (role.group === "marks") {
      line(ctx, "#171322", 5, -6, 0, 15, 0);
      line(ctx, role.colors[1], 2, -6, 0, 15, 0);
      fill(ctx, role.colors[2], 5, -3, 7, 2);
    } else {
      poly(ctx, role.colors[1], [[0,-7],[8,0],[0,7],[-6,0]], "#171322", 2);
      fill(ctx, role.colors[2], -1, -2, 4, 4);
    }
    drawn = true;
    ctx.restore();
  }
  if (!drawn) {
    ctx.save();
    ctx.translate(Math.round(x + pose.x + (aimUp ? flipped ? -9 : 9 : 0) + Math.cos(angle) * pose.reach),
      Math.round(y + pose.y + Math.sin(angle) * pose.reach + 5 - pose.lift));
    ctx.rotate(Math.round(angle / (Math.PI / 8)) * Math.PI / 8 + weaponTilt);
    fill(ctx, "#1a1624", 7, -6, weapon === "rail" ? 30 : 25, 12);
    fill(ctx, "#483244", 10, -3, 13, 10);
    fill(ctx, color, 10, -4, weapon === "rail" ? 24 : 19, 7);
    fill(ctx, "#efe8d3", 13, -3, 11, 2);
    fill(ctx, "#454052", weapon === "rail" ? 31 : 26, -4, 5, 8);
    if (weapon === "wrench" || weapon === "drone") fill(ctx, color, 24, -9, 6, 18);
    ctx.restore();
  }
  if (aimUp && !frontEquipment) drawActor();
  if (hand && drawn && !animatedEquipment && !galleryStyle && spec.kind !== "catalyst") drawArsenalGrip(ctx, hand);
  const charge = player.special?.charge;
  if (charge != null) {
    const ratio = charge / FULL_CHARGE;
    const hx = x + pose.x + Math.cos(angle) * (26 + pose.reach);
    const hy = y + pose.y + Math.sin(angle) * (26 + pose.reach) - pose.lift + 3;
    circle(ctx, hx, hy, 5 + ratio * 8, "#82dbf055", "#c9ffff", 2);
    if (!reducedMotion) {
      for (let i = 0; i < 4; i++) {
        const phase = time * 7 + i * TAU / 4;
        const orbit = 18 + ratio * 5 - ((time * 16 + i * 5) % 12);
        fill(ctx, i % 2 ? "#82dbf0" : "#e5ffff", Math.round(hx + Math.cos(phase) * orbit),
          Math.round(hy + Math.sin(phase) * orbit), 2, 2);
      }
    }
    fill(ctx, "#191622", Math.round(x - 16), Math.round(y - 43 - pose.lift), 32, 5);
    fill(ctx, ratio >= 1 ? "#f3ffef" : "#82dbf0", Math.round(x - 15), Math.round(y - 42 - pose.lift), Math.round(ratio * 30), 3);
  }
  ctx.restore();
  drawCastFormFront(ctx, player, pose, time, reducedMotion);
  const gathering = player.gallery?.birdCast;
  if (gathering) drawEmberGather(ctx, player, pose, gathering, reducedMotion, flipped);
  const chargeState = player.gallery?.charge;
  if (chargeState) {
    const ratio = Math.min(1, chargeState.elapsed / chargeState.need);
    const handX = x + Math.cos(angle) * 22, handY = y + Math.sin(angle) * 22 - pose.lift;
    const tint = ROSTER_COLORS[player.gallery.element];
    if (!animatedEquipment) circle(ctx, handX, handY, 7 + ratio * 10, tint + "30", tint, 2);
    fill(ctx, "#181d2a", Math.round(x - 19), Math.round(y - pose.lift - 53), 38, 5);
    fill(ctx, tint, Math.round(x - 18), Math.round(y - pose.lift - 52), Math.round(36 * ratio), 3);
  }
}

function drawArsenalGrip(ctx, hand) {
  const x = Math.round(hand.x), y = Math.round(hand.y);
  fill(ctx, "#201b26", x - 3, y - 2, 6, 5);
  fill(ctx, "#68534d", x - 2, y - 1, 4, 2);
}

function drawRosterWeapon(ctx, player, pose, style) {
  const angle = player.angle;
  const color = ROSTER_COLORS[player.gallery.element];
  ctx.save();
  ctx.translate(Math.round(player.x + pose.x), Math.round(player.y + pose.y - pose.lift));
  ctx.rotate(angle);
  if (style === "hands") {
    const isIce = player.gallery.element === "ice";
    for (const side of [-1, 1]) {
      const gx = 12 + pose.reach, gy = side * 10;
      poly(ctx, "#1b1828", [[gx-3,gy-6],[gx+10,gy-6],[gx+14,gy],[gx+10,gy+6],[gx-3,gy+6]], "#0e0c18", 1.8);
      poly(ctx, isIce ? "#3b5678" : color, [[gx-1,gy-4],[gx+9,gy-4],[gx+12,gy],[gx+9,gy+4],[gx-1,gy+4]], isIce ? "#9ef2ff" : "#d8fff4", 1.2);
      if (isIce) fill(ctx, "#d8fbff", gx + 6, gy - 2, 4, 4);
      else line(ctx, "#e8fff8", 1.6, gx + 2, gy, gx + 12, gy);
    }
  } else if (style === "claws") {
    // 赛诺专属：双侧阿努比斯紫金巨型雷爪
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(10 + pose.reach * 0.8, side * 11);
      ctx.rotate(side * 0.22 + pose.angle * 0.5);
      for (let c = -1; c <= 1; c++) {
        const cy = c * 4.5;
        poly(ctx, "#1c0e33", [[0,cy-2],[18,cy-3],[28,cy],[18,cy+3],[0,cy+2]], "#0d0618", 1.4);
        poly(ctx, c === 0 ? "#ffe08a" : "#c78cff", [[2,cy-1.2],[17,cy-1.8],[26,cy],[17,cy+1.8],[2,cy+1.2]], null);
      }
      ctx.restore();
    }
  } else if (style === "pistol") {
    // 克洛琳德专属：枫丹鎏金刺剑 + 副手雷光燧发铳双持
    ctx.save();
    ctx.translate(10 + pose.reach * 0.7, -9);
    ctx.rotate(-0.18 + pose.angle * 0.55);
    line(ctx, "#181226", 6, -2, 0, 34, 0);
    line(ctx, "#e2ecff", 2.6, 2, 0, 33, 0);
    circle(ctx, 2, 0, 4.5, "#d8b468", "#181226", 1.3);
    ctx.restore();
    ctx.save();
    ctx.translate(12 + pose.reach * 0.5, 10);
    ctx.rotate(0.12 + pose.angle * 0.35);
    poly(ctx, "#231e36", [[-4,-4],[18,-3],[21,0],[18,3],[-4,4]], "#d8b468", 1.4);
    fill(ctx, "#d29eff", 12, -1.5, 7, 3);
    ctx.restore();
  } else if (style === "club") {
    // 荒泷一斗专属：带金环与尖刺的岩元素「鬼王金碎棒」
    ctx.save();
    ctx.translate(8 + pose.reach * 0.6, 6);
    ctx.rotate(0.24 + pose.angle * 0.65);
    poly(ctx, "#24161a", [[-4,-4],[8,-5],[36,-9],[44,0],[36,9],[8,5],[-4,4]], "#120a0d", 2);
    poly(ctx, "#7a3b2a", [[0,-3],[9,-4],[34,-7],[41,0],[34,7],[9,4],[0,3]], "#ffd278", 1.3);
    for (const sx of [16, 26, 35]) {
      poly(ctx, "#ffe494", [[sx,-7],[sx+2,-12],[sx+4,-7]], "#24161a", 1);
      poly(ctx, "#ffe494", [[sx,7],[sx+2,12],[sx+4,7]], "#24161a", 1);
    }
    line(ctx, "#fff2c6", 2, 10, 0, 36, 0);
    ctx.restore();
  } else if (style === "flightdeck") {
    // 桑多涅（木偶）实机还原：「茶会用战术突击悬浮机关」+ 两侧「棱晶谐振炮」+ 伴随机关「法洁欧」核心
    const t = performance.now() * 0.001;
    const hover = Math.sin(t * 6) * 2.2;
    const facing = Math.cos(pose.aim) < -0.06 ? -1 : 1;
    ctx.save();
    ctx.rotate(-pose.aim);
    ctx.scale(facing, 1);
    ctx.translate(0, 10 + hover);
    // 1. 底部冰蓝反重力推进光流与尾焰
    glow(ctx, "#8ef2ff66", -12, 10, 18);
    glow(ctx, "#8ef2ff66", 14, 10, 18);
    for (const tx of [-18, 12]) {
      poly(ctx, "#7ae8ff99", [[tx-5,6],[tx+5,6],[tx+2,15+Math.sin(t*16+tx)*2],[tx-2,15+Math.sin(t*16+tx)*2]], "#e8ffff", 1);
    }
    // 2. 茶会用战术突击悬浮机关主体（深紫丝绒+象牙白瓷+鎏金雕花茶会底座）
    poly(ctx, "#1b1629", [[-30,-2],[-22,-10],[20,-10],[32,-2],[26,7],[-24,7]], "#0d0a16", 2.2);
    poly(ctx, "#4b3b66", [[-27,-2],[-20,-8],[19,-8],[29,-2],[23,4],[-21,4]], "#e6c478", 1.5);
    // 象牙白蕾丝金边裙甲与扶手雕花
    poly(ctx, "#f5efe6", [[-22,-4],[21,-4],[25,0],[19,2],[-18,2]], "#c8a35c", 1.1);
    for (let i = -14; i <= 14; i += 7) {
      fill(ctx, "#ffe69e", i, 3, 3, 2);
    }
    // 背后精巧的维多利亚鎏金靠背与旋转小发条
    poly(ctx, "#2b213d", [[-24,-8],[-26,-26],[-16,-32],[-8,-24],[-12,-8]], "#e6c478", 1.6);
    ctx.save();
    ctx.translate(-22, -22);
    ctx.rotate(t * 2.2);
    circle(ctx, 0, 0, 7, "#241d34", "#f6dda8", 1.5);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      line(ctx, "#f6dda8", 1.4, Math.cos(a) * 5, Math.sin(a) * 5, Math.cos(a) * 9, Math.sin(a) * 9);
    }
    ctx.restore();
    // 3. 两侧浮游「棱晶谐振炮」+ 前方伴随「法洁欧」解算晶核
    for (const [px, py] of [[18, -24], [24, -6]]) {
      poly(ctx, "#231d36", [[px-7,py-5],[px+9,py-4],[px+15,py],[px+9,py+4],[px-7,py+5]], "#d8b46a", 1.5);
      poly(ctx, "#a8f4ff", [[px+1,py-2.5],[px+11,py-2],[px+14,py],[px+11,py+2],[px+1,py+2.5]], null);
      glow(ctx, "#9ef6ff88", px + 13, py, 9);
    }
    // 法洁欧浮游解算菱晶（伴随悬浮于桑多涅右前方）
    const fy = -34 + Math.cos(t * 5) * 2.5;
    glow(ctx, "#9eeeff77", 24, fy, 11);
    poly(ctx, "#52688c", [[24,fy-8],[30,fy],[24,fy+8],[18,fy]], "#f6dda8", 1.5);
    poly(ctx, "#d8fbff", [[24,fy-4],[27,fy],[24,fy+4],[21,fy]], null);
    ctx.restore();
  } else if (style === "board") {
    // 玛拉妮专属：鲨鲨冲浪板 + 水花浪尾
    const t = performance.now() * 0.001;
    const bob = Math.sin(t * 7) * 1.8;
    const facing = Math.cos(pose.aim) < -0.06 ? -1 : 1;
    ctx.save();
    ctx.rotate(-pose.aim);
    ctx.scale(facing, 1);
    ctx.translate(0, 12 + bob);
    // 水花尾迹
    for (let i = 0; i < 3; i++) {
      circle(ctx, -26 - i * 7, 3 + Math.sin(t * 10 + i) * 3, 5 - i, "#a8f4ff88", "#e8ffff", 1);
    }
    // 鲨鱼冲浪板主体
    poly(ctx, "#162a42", [[-26,0],[-18,-9],[10,-9],[28,-1],[24,7],[-16,8]], "#0b1524", 2);
    poly(ctx, "#3582c4", [[-23,0],[-16,-7],[10,-7],[25,-1],[20,4],[-14,5]], null);
    poly(ctx, "#e6fcff", [[-12,2],[12,2],[23,1],[20,6],[-12,6]], null);
    // 背鳍与笑脸鲨鱼眼牙
    poly(ctx, "#3582c4", [[-8,-7],[-2,-16],[4,-7]], "#162a42", 1.6);
    circle(ctx, 16, -3, 2.5, "#111a26", "#ffffff", 1);
    poly(ctx, "#ffffff", [[15,2],[17,5],[19,2],[21,5],[23,2]], null);
    ctx.restore();
  } else if (style === "wheel") {
    // 玛薇卡专属：纳塔烈焰驰轮摩托
    const t = performance.now() * 0.001;
    const facing = Math.cos(pose.aim) < -0.06 ? -1 : 1;
    ctx.save();
    ctx.rotate(-pose.aim);
    ctx.scale(facing, 1);
    ctx.translate(0, 10);
    // 排气烈焰尾喷
    poly(ctx, "#ff7828bb", [[-24,0],[-38,-5 + Math.sin(t*18)*2],[-44,2],[-36,6]], "#ffe28a", 1.2);
    // 前后烈焰轮胎
    for (const wx of [-17, 19]) {
      circle(ctx, wx, 6, 9, "#1c131d", "#ff6828", 2.8);
      circle(ctx, wx, 6, 4.5, "#3a2528", "#ffd466", 1.5);
    }
    // 赤金龙首车身
    poly(ctx, "#7a1d1f", [[-22,2],[-12,-8],[12,-10],[27,-3],[21,4],[-18,5]], "#1a0c10", 2);
    poly(ctx, "#d93b2b", [[-18,1],[-10,-6],[11,-8],[24,-2],[16,2],[-14,3]], "#ffd466", 1.3);
    line(ctx, "#ffe68a", 2.2, -8, -4, 18, -5);
    ctx.restore();
  } else if (style === "airgun") {
    // 恰斯卡专属：巨型风元素左轮枪炮
    const t = performance.now() * 0.001;
    const facing = Math.cos(pose.aim) < -0.06 ? -1 : 1;
    ctx.save();
    ctx.rotate(-pose.aim);
    ctx.scale(facing, 1);
    ctx.translate(0, 8 + Math.sin(t * 6) * 2);
    // 枪身与枪管
    poly(ctx, "#3d2228", [[-28,-3],[-16,-9],[28,-8],[32,-2],[28,4],[-18,6],[-26,3]], "#160d14", 2);
    poly(ctx, "#8c4a3e", [[-22,-2],[-12,-7],[26,-6],[29,-2],[25,2],[-14,3]], "#e8be6b", 1.3);
    // 旋转元素弹巢
    circle(ctx, -2, -1, 7.5, "#243b42", "#7ff5d8", 2);
    circle(ctx, -2, -1, 3, "#d8fff6", null);
    // 风羽推进光尾
    poly(ctx, "#72f0d488", [[-26,-2],[-40,-7],[-35,0],[-40,7],[-26,3]], "#d8fff6", 1.2);
    ctx.restore();
  } else {
    const double = style === "twin" || style === "iceEdge";
    const length = style === "longblade" ? 44 : style === "sword" ? 38 : 34;
    const bladeFill = style === "iceEdge" ? "#26336e" : style === "longblade" ? "#ffd26e" : color;
    const edgeFill = style === "iceEdge" ? "#c2e8ff" : style === "sword" ? "#f4d8ff" : "#fff7de";
    for (const side of double ? [-1, 1] : [1]) {
      ctx.save();
      ctx.translate(10 + pose.reach * 0.7, side * 9);
      ctx.rotate(side * 0.24 + pose.angle * 0.6);
      line(ctx, "#1b1428", style === "longblade" ? 13 : 9, -3, 0, length - 2, 0);
      poly(ctx, bladeFill, [[0,-3.5],[length-8,-4.5],[length+2,0],[length-8,4.5],[0,3.5]], "#1b1428", 1.3);
      line(ctx, edgeFill, 2.2, 5, -0.8, length - 5, -0.8);
      if (style === "sword") circle(ctx, 1, 0, 4.5, "#ffd478", "#241438", 1.4);
      else fill(ctx, "#d8b468", -1, -5.5, 3.5, 11);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawEmberGather(ctx, player, pose, cast, reducedMotion, flipped) {
  const progress = clamp(1 - cast.left / EMBER_BIRD_WINDUP, 0, 1);
  const phase = weaponMotionFrame(player.weaponMotion);
  if (reducedMotion) {
    phase.prep *= 0.44;
    phase.strike *= 0.62;
  }
  const sword = twoHandedPose(WEAPONS[player.weapon], pose, weaponArms(player, pose, flipped), player.weaponMotion, phase);
  const steel = weaponPoint(sword.grip, sword.angle, 7);
  const focus = weaponPoint(sword.grip, sword.angle, 35);
  const x = Math.round(focus.x), y = Math.round(focus.y);
  const heat = motionPhase((progress - 0.10) / 0.69);
  if (heat <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= heat;
  glow(ctx, "#ff8a4e52", x, y + 6, 34 + heat * 24);
  line(ctx, "#c53d34b0", 6 + heat * 7, steel.x, steel.y, focus.x, focus.y);
  line(ctx, "#ff994d", 3 + heat * 4, steel.x, steel.y, focus.x, focus.y);
  line(ctx, "#fff1b5", 1.6 + heat, steel.x, steel.y, focus.x, focus.y);
  for (let i = 0; i < (reducedMotion ? 5 : 11); i++) {
    const angle = i * TAU / 9 + (reducedMotion ? 0 : progress * (2.7 + i % 2));
    const orbit = 49 - heat * 33 + i % 3 * 6;
    const px = Math.round(x + Math.cos(angle) * orbit);
    const py = Math.round(y + Math.sin(angle) * orbit * 0.8);
    line(ctx, i % 3 ? "#f57740" : "#ffeab1", i % 3 ? 2.8 : 1.5, px, py,
      px + (x - px) * 0.21, py + (y - py) * 0.21);
  }
  for (let i = 0; i < 4; i++) {
    const point = weaponPoint(sword.grip, sword.angle, 13 + i * 7);
    const flame = 4 + i % 3 * 2 + heat * 2;
    poly(ctx, i % 2 ? "#ffd079" : "#ff8e49", [[point.x-flame,point.y+1],[point.x-2,point.y-flame*1.5],
      [point.x+2,point.y-flame*0.5],[point.x+flame,point.y-flame],[point.x+flame*0.7,point.y+4]]);
  }
  ctx.restore();
}

function drawSpecialistGround(ctx, run, input, reducedMotion) {
  const state = run.player.special;
  if (!state) return;
  if (state.lens) {
    const {x, y} = state.lens;
    const opening = reducedMotion ? 1 : Math.min(1, (6 - state.lens.life) * 3.5);
    const hover = reducedMotion ? 0 : Math.round(Math.sin(run.time * 6) * 3);
    circle(ctx, x, y, 148, "#82dbf00d", "#82dbf06a", 1);
    ctx.save();
    ctx.translate(x, y - opening * 8 + hover);
    ctx.scale(0.3 + opening * 0.7, 0.3 + opening * 0.7);
    ctx.rotate(reducedMotion ? 0 : (1 - opening) * 1.4);
    poly(ctx, "#82dbf0", [[0,-13],[9,0],[0,12],[-9,0]], "#1d2d45", 2);
    line(ctx, "#f3ffef", 2, 0, -10, -4, 2);
    ctx.restore();
  }
  if (state.lift > 0 || state.dive) {
    const spot = state.dive?.point || plungePoint(run, input.aim);
    const maxRadius = state.heavyDive || state.dive?.heavy ? 138 : 98;
    circle(ctx, spot.x, spot.y, maxRadius, "#eea16012", "#eea160a0", 2);
    circle(ctx, spot.x, spot.y, 9, null, "#ffdaa2", 2);
    if (state.dive && !reducedMotion) {
      const from = run.player;
      const high = specialistLift(from) + 14;
      line(ctx, "#ffc58279", 7, from.x, from.y - high, from.x, from.y - high - 22);
      line(ctx, "#ffdfaad2", 2, from.x + 7, from.y - high - 1, from.x + 7, from.y - high - 16);
    }
  }
}

function drawEmberBird(ctx, shot, reducedMotion) {
  const opening = Math.min(1, shot.age / 0.15);
  const spread = 0.30 + opening * (0.70 + (reducedMotion ? 0 : Math.sin(shot.age * 25) * 0.20));
  ctx.save();
  ctx.translate(Math.round(shot.x), Math.round(shot.y));
  ctx.rotate(shot.angle);
  ctx.globalAlpha *= Math.min(1, 0.62 + opening * 0.38, shot.life * 10);
  ctx.scale(0.66 + opening * 0.34, 1);
  for (let i = 0; i < 7; i++) {
    const offset = (i * 13 + (reducedMotion ? 0 : shot.age * 165)) % 76;
    const height = (i % 2 ? 1 : -1) * (5 + (i * 5) % 23) * opening;
    fill(ctx, i % 3 ? "#e65c3f" : "#ffdb8d", -26 - Math.round(offset), Math.round(height), 8 - i % 3 * 2, 3);
  }
  poly(ctx, "#862d319c", [[15,0],[-18,-10],[-46,-19],[-32,-5],[-67,0],[-32,5],[-46,19],[-18,10]]);
  poly(ctx, "#e76540", [[10,0],[-12,-7],[-44,-13],[-21,0],[-44,13],[-12,7]]);
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(1, spread * sign);
    poly(ctx, "#c84234", [[19,0],[7,11],[-1,27],[-23,37],[-18,26],[-32,30],[-16,17],[-29,18],[-12,6],[-17,2]]);
    poly(ctx, "#ff9247", [[13,1],[4,12],[-6,23],[-21,31],[-13,20],[-23,21],[-10,12],[-12,4]]);
    poly(ctx, "#ffcb70", [[8,1],[2,9],[-12,18],[-7,11],[-14,12],[-6,4]]);
    ctx.restore();
  }
  poly(ctx, "#ff9e52", [[29,0],[19,-6],[10,-5],[0,-8],[-15,0],[0,8],[12,5],[19,6]]);
  poly(ctx, "#fff2bc", [[26,0],[17,-4],[5,0],[17,4]]);
  fill(ctx, "#7e2731", 18, -2, 3, 2);
  ctx.restore();
}

function drawShot(ctx, shot, time, reducedMotion) {
  if (shot.coreFx) {
    drawBossCoreShot(ctx,shot);
    return;
  }
  if (shot.mobShot) {
    drawRegionalMobShot(ctx,shot,time,reducedMotion);
    return;
  }
  if (shot.spriteLaunch) {
    const {dx, dy} = shot.spriteLaunch;
    const blend = 1 - motionPhase(distance(shot, shot.spriteLaunch) / 102);
    if (blend > 0) shot = {...shot, x: shot.x + dx * blend, y: shot.y + dy * blend};
  }
  if (shot.skillStyle) {
    const trail = SKILL_TRACKS[shot.skillStyle.path][2];
    const from = weaponPoint(shot,shot.angle,-trail);
    drawSkillTrail(ctx,shot.skillStyle,from,shot,0.92,shot.color,reducedMotion);
  } else if (shot.castLook && shot.projectile !== "ember-bird") {
    const back = weaponPoint(shot, shot.angle, -Math.max(12, shot.radius * 1.63));
    line(ctx, shot.color + "75", 3, back.x, back.y, shot.x, shot.y);
    if (["chase", "wheel", "vortex"].includes(shot.castLook[1])) {
      const symbol = shot.castLook[0];
      drawCastSymbol(ctx, symbol, shot.x, shot.y, Math.max(6, shot.radius * 0.95), shot.color,
        symbol === "shark" ? shot.angle : (reducedMotion ? 0 : time * 7.2));
      return;
    }
    drawCastSymbol(ctx, shot.castLook[2], back.x, back.y, Math.max(3.5, shot.radius * 0.36), shot.color, shot.angle);
  }
  if (shot.projectile === "ember-bird") {
    drawEmberBird(ctx, shot, reducedMotion);
    return;
  }
  if (shot.returning) {
    cog(ctx, shot.x, shot.y, 11, time * 16, shot.color, "#1d3341", "#d0f8da");
    return;
  }
  if (shot.projectile === "bow") {
    const lead = shot.launch ? Math.max(0, shot.launch.offset - distance(shot, shot.launch) * 0.55) : 0;
    ctx.save();
    ctx.translate(Math.round(shot.x + Math.cos(shot.angle) * lead), Math.round(shot.y + Math.sin(shot.angle) * lead));
    ctx.rotate(shot.angle);
    fill(ctx, shot.color, -13, -1, 16, 2);
    poly(ctx, "#fff1cd", [[0,-3], [5,0], [0,3]]);
    fill(ctx, shot.color, -13, -3, 4, 6);
    ctx.restore();
    return;
  }
  if (shot.roster) {
    drawRosterShot(ctx, shot, time, reducedMotion);
    return;
  }
  const trail = shot.pierce ? 20 : shot.enemy ? 10 : 12;
  line(ctx, shot.color + (shot.enemy ? "90" : "58"), shot.radius * 1.55, shot.x - Math.cos(shot.angle) * trail, shot.y - Math.sin(shot.angle) * trail, shot.x, shot.y);
  if (shot.enemy) {
    // High-contrast dark rim + bright white core so enemy projectiles stay readable over bright terrain.
    circle(ctx, shot.x, shot.y, shot.radius + 1.8, "#18111f");
    circle(ctx, shot.x, shot.y, shot.radius, shot.color);
    circle(ctx, shot.x, shot.y, Math.max(1.5, shot.radius * 0.46), "#ffffff");
  } else {
    ctx.save();
    ctx.globalAlpha *= 0.86;
    circle(ctx, shot.x, shot.y, shot.radius, shot.color);
    circle(ctx, shot.x, shot.y, Math.max(1, shot.radius / 2), "#fff4e9");
    ctx.restore();
  }
}

function drawRosterShot(ctx, shot, time, reducedMotion) {
  const r = shot.radius;
  const visual = shot.projectile;
  ctx.save();
  ctx.translate(Math.round(shot.x), Math.round(shot.y));
  ctx.rotate(shot.angle);
  const tail = visual === "roster-orb" ? r : r * 2.4;
  line(ctx, shot.color + "75", Math.max(3, r * 0.68), -tail, 0, 0, 0);
  if (visual === "roster-wheel") {
    ctx.rotate(reducedMotion ? 0 : time * 12);
    circle(ctx, 0, 0, r, shot.color + "3f", shot.color, 3);
    for (let i = 0; i < 4; i++) {
      poly(ctx, "#eaffff", [[0,-r],[r*0.35,-r*0.43],[-r*0.23,-r*0.56]]);
      ctx.rotate(Math.PI / 2);
    }
  } else if (visual === "roster-bomb") {
    drawCastingFocus(ctx, {x: 0, y: 0}, 0, "bomb", shot.color, Math.min(1, r / 10));
  } else if (visual === "roster-spear") {
    line(ctx, "#261e32", 5, -30, 0, 5, 0);
    line(ctx, shot.color, 2, -29, 0, 5, 0);
    poly(ctx, "#eaf5ff", [[r * 1.6,0],[0,-5],[-6,0],[0,5]], shot.color, 2);
  } else if (visual === "roster-wave") {
    poly(ctx, shot.color, [[r,0],[-r*0.32,-r],[-r*1.5,-r*0.63],[-r*0.68,0],[-r*1.5,r*0.63],[-r*0.32,r]]);
    line(ctx, "#f4ffff", 2, -r * 0.45, 0, r * 0.74, 0);
  } else if (visual === "roster-shard" || visual === "roster-spark" || visual === "roster-petals") {
    poly(ctx, shot.color, [[r*1.5,0],[-r*0.33,-r],[-r*1.2,0],[-r*0.33,r]]);
    poly(ctx, "#f8ffff", [[r*0.91,0],[-r*0.30,-r*0.39],[-r*0.70,0],[-r*0.30,r*0.39]]);
  } else {
    circle(ctx, 0, 0, r, shot.color, "#323349", 2);
    fill(ctx, "#f7ffff", -r * 0.36, -r * 0.50, Math.max(2, r / 2), Math.max(2, r / 2));
  }
  ctx.restore();
}

function drawEmberCut(ctx, item, ratio) {
  const strike = Math.min(1, 0.30 + ratio * 3.40);
  const radius = item.radius * (0.78 + strike * 0.22);
  ctx.translate(Math.round(item.x + Math.cos(item.angle) * item.travel * ratio),
    Math.round(item.y + Math.sin(item.angle) * item.travel * ratio));
  ctx.rotate(item.angle);
  const rim = [], inner = [], gleam = [];
  for (let i = 0; i <= 10; i++) {
    const span = i / 10;
    const angle = item.turn * item.sweep * (2 * span * strike - 1);
    const thickness = Math.sin(span * Math.PI) * (item.heavy ? 19 : 13) + 2;
    rim.push([Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)]);
    inner.unshift([Math.round(Math.cos(angle) * (radius - thickness)), Math.round(Math.sin(angle) * (radius - thickness))]);
    gleam.unshift([Math.round(Math.cos(angle) * (radius - thickness * 0.34)), Math.round(Math.sin(angle) * (radius - thickness * 0.34))]);
  }
  const ember = item.name === "ember-cut";
  poly(ctx, ember ? "#ff8247" : item.color, [...rim, ...inner], ember ? "#963d34" : "#283144", 4);
  poly(ctx, ember ? "#fff0bb" : "#fafff0", [...rim, ...gleam]);
}

function drawPartnerStrike(ctx, item, ratio) {
  const {x, y, toX, toY, color, visual} = item;
  const angle = Math.atan2(toY - y, toX - x);
  if (visual === "cut" || visual === "cleave") {
    const wide = visual === "cleave";
    const sweep = (wide ? 1.12 : 0.72) + ratio * 0.38;
    ctx.beginPath();
    ctx.arc(x, y, (wide ? 29 : 22) + ratio * 15, angle - sweep, angle + sweep);
    ctx.strokeStyle = color;
    ctx.lineWidth = (wide ? 7 : 4) * (1 - ratio) + 1;
    ctx.stroke();
  } else if (visual === "thrust") {
    const reach = 22 + ratio * 34;
    line(ctx, color, 3, x + Math.cos(angle) * (reach - 20), y + Math.sin(angle) * (reach - 20),
      x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  } else {
    const travel = Math.min(1, ratio * 1.5);
    const headX = x + (toX - x) * travel, headY = y + (toY - y) * travel;
    if (visual === "arrow") {
      line(ctx, color, 2, headX - Math.cos(angle) * 16, headY - Math.sin(angle) * 16, headX, headY);
      fill(ctx, "#fff4ce", headX - 1, headY - 1, 3, 3);
    } else {
      circle(ctx, headX, headY, 5, color);
      circle(ctx, headX, headY, 8 + ratio * 4, null, color, 1.5);
    }
  }
}

function drawEffect(ctx, item, reducedMotion = false) {
  if(item.name==="boss-pattern-flash")return;
  if (["element-reaction","element-chain"].includes(item.name)) {drawElementEffect(ctx,item);return;}
  if (["boss-core-pulse","boss-core-beam","boss-crash"].includes(item.name)) {
    drawBossCoreEffect(ctx,item);
    return;
  }
  if (item.name==="combat-impact") {
    drawCombatImpact(ctx,item,reducedMotion);
    return;
  }
  if(item.name==="dodge-confirmed"){drawConfirmedDodge(ctx,item);return;}
  if(item.name==="dash-trail"){
    const t=clamp(item.age/item.life,0,1),a=item.angle;
    const n={x:-Math.sin(a),y:Math.cos(a)};
    ctx.save();ctx.globalAlpha*=.66*(1-t);
    for(const side of [-1,1]){
      const off=item.radius*.42*side;
      line(ctx,item.color,2,item.x+n.x*off,item.y+n.y*off,item.toX+n.x*off,item.toY+n.y*off);
      if(!reducedMotion)line(ctx,"#e1fff1",1,item.x+n.x*off,item.y+n.y*off,item.toX+n.x*off,item.toY+n.y*off);
    }
    ctx.restore();return;
  }
  if (item.name === "mob-impact") {
    drawMobImpact(ctx,item);
    return;
  }
  if (item.name === "mob-defeat") {
    drawMobDefeat(ctx,item,reducedMotion);
    return;
  }
  if (item.name === "partner-skill-fx") {
    drawPartnerSkillFx(ctx, item, reducedMotion);
    return;
  }
  if (item.name === "partner-fx") {
    drawPartnerEffect(ctx, item, reducedMotion);
    return;
  }
  if (item.name === "cast-visual") {
    drawCastVisual(ctx, item, reducedMotion);
    return;
  }
  const ratio = item.age / item.life;
  ctx.save();
  ctx.globalAlpha = (1 - ratio) * (item.castUnderlay ? 0.40 : 1);
  if (item.name.startsWith("form-") && drawFormSpriteEffect(ctx, item, ratio)) {
    ctx.restore();
    return;
  }
  if (item.name === "stance-hit") {
    drawStanceHit(ctx, item, ratio);
  } else if (item.name === "partner-strike") {
    drawPartnerStrike(ctx, item, ratio);
  } else if (item.name === "slash") {
    const extent = item.extent ?? 1.36;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius * (0.65 + ratio * 0.35), item.angle - extent, item.angle + extent);
    ctx.lineWidth = 10 * (1 - ratio) + 2;
    ctx.strokeStyle = item.color;
    ctx.stroke();
  } else if (item.name === "ember-cut") {
    drawEmberCut(ctx, item, ratio);
  } else if (item.name === "roster-cut") {
    drawEmberCut(ctx, {...item, travel: 0}, ratio);
  } else if (item.name.startsWith("roster-")) {
    drawRosterEffect(ctx, item, ratio);
  } else if (item.name === "ember-flare") {
    ctx.translate(item.x, item.y);
    ctx.rotate(item.angle);
    ctx.scale(0.8 + ratio * 0.35, 0.56 + ratio * 0.44);
    const reach = item.radius * (0.25 + ratio * 0.75);
    circle(ctx, 0, 0, reach, "#f37d4222", "#ec7844", 5 * (1 - ratio) + 1);
    circle(ctx, 0, 0, reach * 0.72, null, "#ffe0a2", 2);
    for (let i = 0; i < 6; i++) {
      const angle = i * TAU / 6;
      fill(ctx, "#ffc072", Math.round(Math.cos(angle) * reach * 1.24),
        Math.round(Math.sin(angle) * reach * 1.24), 4, 3);
    }
  } else if (item.name === "ember-trail") {
    if (item.skillStyle) drawSkillMark(ctx,item.skillStyle,item.x,item.y,Math.min(19,item.radius),
      ratio,item.color,item.angle,reducedMotion);
    line(ctx, "#a637375c", item.radius, item.x, item.y, item.toX, item.toY);
    line(ctx, "#ff794e", item.radius * 0.38, item.x, item.y, item.toX, item.toY);
    fill(ctx, "#ffdb89", Math.round(item.toX), Math.round(item.toY - 4), 4, 4);
  } else if (item.name === "scan-beam") {
    line(ctx, item.color + "81", 38, item.x, item.y, item.toX, item.toY);
    line(ctx, item.color, 17, item.x, item.y, item.toX, item.toY);
    line(ctx, "#edffff", 4, item.x, item.y, item.toX, item.toY);
  } else if (item.name === "link") {
    line(ctx, item.color, 3, item.x, item.y, item.toX, item.toY);
  } else if (item.name === "afterimage" || item.name === "muzzle") {
    circle(ctx, item.x, item.y, item.radius || 10, item.color + "60");
  } else {
    circle(ctx, item.x, item.y, Math.max(2, item.radius * ratio), item.color + "34", item.color, item.name === "frost" ? 7 : 3);
    if (item.name === "frost") {
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        const radius = item.radius * ratio;
        line(ctx, item.color, 3, item.x + Math.cos(a) * radius * 0.7, item.y + Math.sin(a) * radius * 0.7,
          item.x + Math.cos(a) * radius, item.y + Math.sin(a) * radius);
      }
    }
  }
  ctx.restore();
}

function drawRosterEffect(ctx, item, ratio) {
  const origin = item.follow || item;
  const spread = item.name === "roster-gather" ? 1 - ratio * 0.64 : 0.37 + ratio * 0.63;
  const radius = Math.max(2, item.radius * spread);
  ctx.translate(Math.round(origin.x), Math.round(origin.y));
  ctx.rotate(item.angle || 0);
  if (item.name === "roster-jab" && item.sweep !== undefined) {
    poly(ctx, item.color, [[12,-6],[radius*0.65,-9],[radius,0],[radius*0.65,9],[12,6]]);
    line(ctx, "#fff7e4", 2.5, 13, 0, radius * 0.91, 0);
    return;
  }
  if (item.name === "roster-grid") {
    const edge = radius * 0.79;
    for (let i = 0; i < 3; i++) {
      const place = (i - 1) * edge * 0.61;
      line(ctx, item.color + "aa", 2, -edge, place, edge, place);
      line(ctx, item.color + "aa", 2, place, -edge, place, edge);
    }
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(-edge, -edge, edge * 2, edge * 2);
    return;
  }
  circle(ctx, 0, 0, radius, item.color + "21", item.color, item.name === "roster-impact" ? 5 : 3);
  if (item.name === "roster-ring") return;
  circle(ctx, 0, 0, radius * 0.65, null, item.color + "9c", 2);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + ratio;
    const x = Math.round(Math.cos(a) * radius * 0.93), y = Math.round(Math.sin(a) * radius * 0.93);
    if (item.name === "roster-petals") {
      poly(ctx, item.color, [[x,y-7],[x+6,y],[x,y+5],[x-6,y]]);
    } else if (item.name === "roster-splash") {
      line(ctx, item.color, 4, x * 0.77, y * 0.77 - 6, x, y);
    } else {
      fill(ctx, i % 2 ? "#f3ffff" : item.color, x - 2, y - 3, 4, 6);
    }
  }
}

function drawRosterFields(ctx, run, reducedMotion) {
  const state = run.role.galleryKit?.normals && run.player.gallery;
  if (!state) return;
  const color = ROSTER_COLORS[state.element];
  if (state.anchor?.until > run.time) {
    const {x, y, look} = state.anchor;
    if (look) drawCastSymbol(ctx, look[0], x, y, 14, color);
    else poly(ctx, color + "bb", [[x,y-14],[x+10,y],[x,y+14],[x-10,y]], "#36304c", 2);
  }
  for (const item of state.fields) {
    const {move} = item, center = move.follow ? run.player : item;
    const pulse = reducedMotion ? 0 : Math.round(Math.sin(run.time * 6) * 2);
    if (move.wall) {
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(item.context.angle);
      poly(ctx, "#bda55e44", [[-7,-45],[6,-45],[8,45],[-6,45]], color, 3);
      line(ctx, "#fff0bd", 2, 0, -42, 0, 42);
      ctx.restore();
    } else {
      const reach = move.seek || move.radius;
      circle(ctx, center.x, center.y, reach, color + "0f", color + "6c", 1.5);
      if (item.context.kind === "burst" && item.context.look) {
        ctx.save();
        ctx.globalAlpha = 0.42 * clamp((item.until - run.time) * 3, 0, 1);
        drawBurstPattern(ctx, "field", center.x, center.y, reach, 1, color, item.context.look[2],
          true, item.context.angle + (reducedMotion ? 0 : run.time * 0.38));
        ctx.restore();
      }
      if (item.context.skillStyle) {
        ctx.save();
        ctx.globalAlpha *= 0.42 * clamp((item.until - run.time) * 3, 0, 1);
        const style = item.context.skillStyle, angle = item.context.angle;
        for (let i = 0; i < Math.min(5,style.count); i++) {
          const a = angle + i * TAU / Math.min(5,style.count);
          const mark = weaponPoint(center,a,Math.min(reach,92) * 0.88);
          drawCastSymbol(ctx,style.accent,mark.x,mark.y,4.7,color,a);
        }
        ctx.restore();
      }
      if (!move.follow || move.unique) {
        const y = center.y - (move.follow ? 28 : 0) + pulse;
        if (item.context.look) {
          drawCastSymbol(ctx, item.context.look[0], center.x, y - 8, Math.min(23, 10 + reach * 0.055), color);
        } else {
          poly(ctx, color, [[center.x,y-9],[center.x+9,y],[center.x,y+9],[center.x-9,y]], "#34354d", 2);
          fill(ctx, "#f1fff5", center.x - 2, y - 4, 4, 3);
        }
      } else if (item.context.look) {
        const tick = reducedMotion ? 0 : run.time * 2.5;
        for (let i = 0; i < 3; i++) {
          const p = weaponPoint(center, tick + i * TAU / 3, 29);
          drawCastSymbol(ctx, item.context.look[0], p.x, p.y - 13, 8, color);
        }
      }
    }
  }
}
function drawDeploy(ctx, item) {
  if (item.kind==="boss-core-field") {
    drawBossCoreField(ctx,item);
    return;
  }
  if (item.kind === "crew-shockwave") return;
  if (item.kind === "weapon-vortex") {
    circle(ctx, item.x, item.y, 92, "#8eedd51e", "#9df2deb0", 2);
    for (let i = 0; i < 3; i++) {
      const angle = item.life * 5 + i * TAU / 3;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 57 + i * 7, angle, angle + 1.55);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#b6ffee";
      ctx.stroke();
    }
    return;
  }
  if (item.kind === "crew-field") {
    circle(ctx, item.x, item.y, item.range, item.color + "20", item.color + "a0", 2);
    for (let i = 0; i < 6; i++) {
      const angle = i * TAU / 6;
      fill(ctx, item.color, item.x + Math.cos(angle) * item.range * 0.56 - 2,
        item.y + Math.sin(angle) * item.range * 0.56 - 2, 4, 4);
    }
  } else if (item.kind === "saw") {
    circle(ctx, item.x, item.y, 76, "#ffa4591c", "#ffb972a5", 2);
    line(ctx, "#ffa45a95", 3, item.x, item.y, item.x + Math.cos(item.angle) * 47, item.y + Math.sin(item.angle) * 47);
    cog(ctx, item.x + Math.cos(item.angle) * 47, item.y + Math.sin(item.angle) * 47, 21, item.angle * 1.8, "#ffc274", "#492e36", "#e48d54");
  } else {
    // 桑多涅重击「法洁欧」解算机关炮台 / 精密元素自动机关（替代旧版紫色方块）
    const t = performance.now() * 0.001;
    const c = item.color || "#8ee4ff";
    shadow(ctx, item.x, item.y + 10, 16);
    ctx.save();
    ctx.translate(item.x, item.y + Math.sin(t * 5) * 2);
    circle(ctx, 0, 0, 15, "#1f1a33cc", "#e6c478", 2);
    poly(ctx, "#3d3359", [[0,-13],[12,-6],[12,6],[0,13],[-12,6],[-12,-6]], "#151124", 1.6);
    ctx.rotate(item.angle);
    poly(ctx, "#241e38", [[2,-5],[18,-4],[22,0],[18,4],[2,5]], "#e6c478", 1.4);
    fill(ctx, c, 7, -2, 12, 4);
    glow(ctx, c + "88", 19, 0, 10);
    circle(ctx, 0, 0, 5, c, "#fff6db", 1.5);
    ctx.restore();
  }
}

function drawCursor(ctx, aim, armed) {
  const {x, y} = aim;
  const color = armed ? "#ffcc8a" : "#d3f5ffd5";
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2;
    line(ctx, "#122233", 4, x + Math.cos(angle) * 6, y + Math.sin(angle) * 6, x + Math.cos(angle) * 12, y + Math.sin(angle) * 12);
    line(ctx, color, 2, x + Math.cos(angle) * 6, y + Math.sin(angle) * 6, x + Math.cos(angle) * 12, y + Math.sin(angle) * 12);
  }
  fill(ctx, color, x - 1, y - 1, 2, 2);
}

function sceneLabel(ctx, text, x, y, color, size = 12) {
  ctx.font = "700 " + size + "px Microsoft YaHei UI, sans-serif";
  const width = Math.ceil(ctx.measureText(text).width) + 14;
  fill(ctx, "#241c29e3", x - width / 2, y - 13, width, 20);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y - 3);
}

function drawRoomDoors(ctx, run) {
  const locked = run.mode === "battle" || run.mode === "lost";
  if (run.layout?.scene) {
    drawSceneExits(ctx, run, run.room, run.areaIndex, null, locked);
    return;
  }
  for (const [direction, room] of Object.entries(run.room.links)) {
    const gate = ROOM_DIRECTIONS[direction];
    const color = locked ? "#c98b85" : ROOM_TYPES[room.type].color;
    ctx.save();
    ctx.translate(gate.x, gate.y);
    if (gate.dx) ctx.rotate(gate.dx * Math.PI / 2);
    else if (gate.dy > 0) ctx.rotate(Math.PI);
    fill(ctx, "#1c1724", -53, -21, 106, 31);
    fill(ctx, "#7b604e", -53, -21, 9, 29);
    fill(ctx, "#7b604e", 44, -21, 9, 29);
    fill(ctx, "#554152", -44, -21, 88, 6);
    if (locked) {
      fill(ctx, "#583d47", -44, -13, 88, 20);
      for (let x = -38; x < 40; x += 11) fill(ctx, "#312837", x, -13, 4, 20);
      fill(ctx, color, -5, -3, 10, 7);
      fill(ctx, color, -3, -8, 6, 6);
      fill(ctx, "#583d47", -1, -6, 2, 3);
    } else {
      fill(ctx, "#291e2b", -44, -14, 88, 24);
      glow(ctx, color + "54", 0, 3, 64);
      fill(ctx, color, -38, 5, 76, 4);
      poly(ctx, color, [[-9, 0], [0, -9], [9, 0], [5, 0], [0, -5], [-5, 0]]);
    }
    ctx.restore();
    const x = gate.x - gate.dx * 46;
    const y = gate.y - gate.dy * 26 + (gate.dx ? 44 : 0);
    sceneLabel(ctx, locked ? "封锁" : ROOM_TYPES[room.type].name, x, y, color);
  }
}

function drawLoot(ctx, drops, time, reducedMotion) {
  for (const item of drops) {
    if (item.kind === "weapon") {
      const weapon = WEAPONS[item.weapon];
      const dropAge = item.bornAt != null ? Math.max(0, time - item.bornAt) : 1;
      const bounce = reducedMotion || dropAge > 0.55 ? 0 : Math.abs(Math.sin(dropAge * 11)) * Math.max(0, 1 - dropAge / 0.55) * 26;
      const bob = reducedMotion ? 0 : Math.round(Math.sin(time * 5) * 3);
      shadow(ctx, item.x, item.y + 8, Math.max(8, 19 - bounce * 0.35), 5);
      if (!reducedMotion && dropAge < 0.65) {
        const beamH = 44 + (1 - dropAge / 0.65) * 36;
        ctx.save();
        ctx.globalAlpha = (1 - dropAge / 0.65) * 0.55;
        fill(ctx, weapon.color, item.x - 4, item.y - beamH, 8, beamH);
        fill(ctx, "#ffffff", item.x - 1, item.y - beamH, 2, beamH);
        ctx.restore();
      }
      glow(ctx, weapon.color + "3d", item.x, item.y - bounce, 42);
      circle(ctx, item.x, item.y + 6, 22, null, weapon.color + "9b", 2);
      if (!weapon.kind || !drawArsenalSprite(ctx, weapon, item.x - 24, item.y - 30 + bob - bounce, 48)) {
        fill(ctx, "#1d1825", item.x - 17, item.y - 10 + bob, 34, 14);
        fill(ctx, weapon.color, item.x - 15, item.y - 8 + bob, 30, 7);
        fill(ctx, weapon.color, item.x - 8, item.y - 1 + bob, 8, 9);
      }
      const lootP = typeof run !== "undefined" ? run?.player : null;
      const distP = lootP ? Math.hypot(lootP.x - item.x, lootP.y - item.y) : 0;
      if (!lootP || distP < 118) {
        const overlappingHero = lootP && Math.abs(lootP.x - item.x) < 42 && lootP.y < item.y + 16 && lootP.y > item.y - 68;
        const labelY = overlappingHero ? item.y + 28 : item.y - 36 + bob - bounce;
        sceneLabel(ctx, weapon.name, item.x, labelY, weapon.color, 11);
      }
      continue;
    }
    const isCoin = item.kind === "coin";
    const color = isCoin ? "#ffcf66" : "#8ceef4";
    const dropAge = item.bornAt != null ? Math.max(0, time - item.bornAt) : 1;
    const bounce = reducedMotion || dropAge > 0.45 ? 0 : Math.abs(Math.sin(dropAge * 13)) * Math.max(0, 1 - dropAge / 0.45) * 18;
    const bob = (reducedMotion ? 0 : Math.sin(time * 6.5 + item.x) * 2) + bounce;
    const cx = Math.round(item.x), cy = Math.round(item.y - bob);
    shadow(ctx, item.x, item.y + 5, Math.max(3, 6 - bounce * 0.14), 3);
    if (item.talentFound) {
      circle(ctx, item.x, item.y + 2, 13, color + "26", color + "bc", 1.5);
      fill(ctx, "#fff3c5", item.x - 1.5, item.y - 18, 3, 5);
    }
    if (isCoin) {
      glow(ctx, "#ffc95c44", cx, cy, 11);
      circle(ctx, cx, cy, 5.8, "#d49328", "#2d1f16", 1.3);
      circle(ctx, cx, cy, 4.1, "#ffe082", "#9e6816", 0.9);
      poly(ctx, "#fff6cc", [[cx, cy - 2.6], [cx + 2.6, cy], [cx, cy + 2.6], [cx - 2.6, cy]], "#a8721b", 0.6);
      fill(ctx, "#ffffff", cx - 2, cy - 3, 1.8, 1.8);
    } else {
      poly(ctx, color, [[cx, cy - 5], [cx + 4, cy], [cx, cy + 4], [cx - 4, cy]], "#241a27", 1);
      fill(ctx, "#fff2cd", cx, cy - 3, 1, 2);
    }
  }
}

function drawFixture(ctx, fixture, time, reducedMotion) {
  const {kind, x, y, color, label} = fixture;
  const pulse = reducedMotion ? 0 : Math.round(Math.sin(time * 4) * 3);
  shadow(ctx, x, y + 11, 25, 7);
  glow(ctx, color + "36", x, y - 3, 44 + pulse);
  if (kind === "portal") {
    // Stepped octagonal rune gate vortex.
    ctx.save();
    ctx.translate(x, y);
    poly(ctx, "#1e2736", [[-24, 10], [-16, 17], [16, 17], [24, 10], [20, 2], [-20, 2]], "#111722", 1.8);
    poly(ctx, "#4a5a73", [[-19, 9], [-12, 14], [12, 14], [19, 9], [16, 4], [-16, 4]], "#233044", 1);
    ctx.save();
    ctx.scale(0.84, 1);
    const spin = reducedMotion ? 0 : time * 2.2;
    circle(ctx, 0, -6, 26, "#102840dd", "#2a4a68", 4.5);
    circle(ctx, 0, -6, 23 + pulse * 0.25, "#113654", color, 2.2);
    ctx.save();
    ctx.translate(0, -6);
    ctx.rotate(spin);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      poly(ctx, "#a8f4ff88", [[Math.cos(a) * 18, Math.sin(a) * 18], [Math.cos(a + 0.35) * 9, Math.sin(a + 0.35) * 9], [Math.cos(a - 0.1) * 12, Math.sin(a - 0.1) * 12]], null);
    }
    ctx.restore();
    circle(ctx, 0, -6, 12, "#d8faff88", "#ffffffcc", 1.5);
    circle(ctx, 0, -6, 5, "#ffffff", null, 0);
    ctx.restore();
    fill(ctx, "#e8fcff", -1.5, -24 + pulse * 0.5, 3, 12);
    ctx.restore();
  } else if (kind === "extract") {
    // Beveled jade-gold extraction monolith with rising beacon light.
    ctx.save();
    ctx.globalAlpha = 0.28;
    const beam = ctx.createLinearGradient(x, y - 58, x, y);
    beam.addColorStop(0, color + "00");
    beam.addColorStop(1, color);
    ctx.fillStyle = beam;
    ctx.fillRect(x - 10, y - 58, 20, 58);
    ctx.restore();
    poly(ctx, "#263438", [[x - 24, y + 8], [x - 16, y - 6], [x + 16, y - 6], [x + 24, y + 8], [x + 18, y + 16], [x - 18, y + 16]], "#131b1f", 1.8);
    poly(ctx, "#526a6d", [[x - 19, y + 6], [x - 12, y - 7], [x + 12, y - 7], [x + 19, y + 6]], "#24353a", 1.2);
    fill(ctx, "#d9bc7a", x - 12, y - 7, 24, 3);
    const cy = y - 22 + pulse * 0.8;
    glow(ctx, color + "66", x, cy, 22);
    poly(ctx, color, [[x, cy - 13], [x + 9, cy], [x, cy + 12], [x - 9, cy]], "#15363c", 1.8);
    poly(ctx, "#ffffffaa", [[x, cy - 12], [x - 7, cy - 1], [x - 1, cy]], null);
    fill(ctx, "#f7ffea", x - 1.5, cy - 6, 3, 4);
  } else if (kind.startsWith("secret-")) {
    const gate=ROOM_DIRECTIONS[kind.slice(7)];
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(gate.dy,gate.dx));
    glow(ctx,"#7de8be44",0,0,46+pulse);
    // Outer weathered stone slab with moss edges.
    poly(ctx,"#273236",[[-24,-24],[-8,-33],[16,-24],[26,-7],[17,13],[-2,29],[-23,20]],"#13191d",2);
    poly(ctx,"#4b5d5e",[[-19,-20],[-6,-28],[12,-20],[19,-6],[12,10],[-2,22],[-17,14]],"#263336",1);
    // Moss accents clinging to the cracked rock rim.
    poly(ctx,"#5a7d4c",[[-20,-18],[-12,-26],[-4,-22],[-10,-12]],null);
    poly(ctx,"#79a160",[[10,-20],[18,-13],[13,-6],[6,-12]],null);
    // Deep glowing jade rift fissure with bright core seam.
    poly(ctx,"#14292b",[[-3,-27],[2,-26],[-3,-10],[12,-3],[1,11],[6,22],[-1,23],[-6,11],[5,-3],[-10,-11]],null);
    line(ctx,"#6ee0b8",3.5,-1,-24,-6,-10);line(ctx,"#6ee0b8",3.5,-6,-10,8,-2);line(ctx,"#6ee0b8",3.5,8,-2,-2,11);line(ctx,"#6ee0b8",3, -2,11,2,20);
    line(ctx,"#e8fff6",1.4,-1,-23,-6,-10);line(ctx,"#e8fff6",1.4,-6,-10,8,-2);line(ctx,"#e8fff6",1.4,8,-2,-2,11);
    fill(ctx,"#f2fff9",-8+pulse*0.4,-22,3,3);fill(ctx,"#a8f7dc",12,4-pulse*0.4,2,2);
    ctx.restore();
  } else if (kind === "event") {
    // Stepped ancient rune pedestal with floating faceted crystal.
    poly(ctx,"#2b2738",[[x-28,y+12],[x-21,y-4],[x+21,y-4],[x+28,y+12]],"#171420",2);
    poly(ctx,"#5c5270",[[x-22,y+7],[x-17,y-6],[x+17,y-6],[x+22,y+7]],"#2c2538",1.5);
    fill(ctx,"#8d7da8",x-18,y+7,36,4);
    fill(ctx,"#d9c5f2",x-10,y+1,20,2);
    circle(ctx,x,y-10,16,null,color+"77",1.5);
    poly(ctx,color,[[x,y-31+pulse],[x+12,y-12+pulse],[x,y+5+pulse],[x-12,y-12+pulse]],"#221a2d",2);
    poly(ctx,"#ffffff88",[[x,y-30+pulse],[x-10,y-12+pulse],[x-1,y-11+pulse]],null);
    poly(ctx,"#18122666",[[x,y-11+pulse],[x+10,y-12+pulse],[x,y+4+pulse]],null);
    fill(ctx,"#fffbe6",x-3,y-22+pulse,3,4);
  } else if (kind === "perk") {
    drawProp(ctx, 1, x, y + 11, 1.25);
    poly(ctx, color, [[x,y-22+pulse],[x+8,y-12+pulse],[x,y-2+pulse],[x-8,y-12+pulse]], "#23232e", 2);
  } else if (kind === "shop") {
    // 温暖原神风「行旅补给木摊」（红白条纹帆布棚 + 橡木货台 + 暖光吊灯 + 药水瓶与补给木箱）
    shadow(ctx, x, y + 14, 30, 8);
    // 木桩支架
    fill(ctx, "#3b2416", x - 24, y - 24, 5, 36);
    fill(ctx, "#3b2416", x + 19, y - 24, 5, 36);
    fill(ctx, "#6b4428", x - 23, y - 23, 3, 34);
    fill(ctx, "#6b4428", x + 20, y - 23, 3, 34);
    // 橡木柜台与横板
    poly(ctx, "#4a2e1a", [[x-26,y+12],[x-26,y-5],[x+26,y-5],[x+26,y+12]], "#22130b", 1.8);
    fill(ctx, "#8c5b36", x - 24, y - 4, 48, 5);
    fill(ctx, "#6e4426", x - 24, y + 2, 48, 8);
    // 柜台上的红蓝药水瓶与小木箱
    fill(ctx, "#a87042", x - 19, y - 12, 11, 8);
    line(ctx, "#4a2e1a", 1.2, x - 19, y - 8, x - 8, y - 8);
    circle(ctx, x + 2, y - 8, 4, "#ff6854", "#2b1614", 1.2);
    circle(ctx, x + 11, y - 8, 4, "#5ce4ff", "#142636", 1.2);
    fill(ctx, "#fff6d8", x + 1, y - 13, 2, 2);
    fill(ctx, "#fff6d8", x + 10, y - 13, 2, 2);
    // 红白条纹帆布遮阳棚
    poly(ctx, "#2a1614", [[x-31,y-18],[x-26,y-33],[x+26,y-33],[x+31,y-18]], "#1c0e0c", 1.8);
    for (let i = 0; i < 6; i++) {
      const sx = x - 28 + i * 9.3;
      poly(ctx, i % 2 ? "#f4e6cc" : "#b84438", [[sx,y-19],[sx+2,y-31],[sx+11,y-31],[sx+9.5,y-19]], null);
    }
    // 暖黄灯笼挂饰
    glow(ctx, "#ffca6688", x + 22, y - 13, 14);
    circle(ctx, x + 22, y - 13, 4.5, "#ffe48a", "#5c3416", 1.3);
  } else if (kind === "elite") {
    // 温暖古石「战意挑战石碑」（替代旧版灰色终端机）
    poly(ctx, "#3d332c", [[x-22,y+12],[x-16,y-4],[x+16,y-4],[x+22,y+12]], "#1d1612", 1.8);
    poly(ctx, "#78685a", [[x-14,y+6],[x-10,y-26],[x,y-34],[x+10,y-26],[x+14,y+6]], "#2b221c", 1.8);
    poly(ctx, "#b89f82", [[x-8,y+2],[x-6,y-22],[x,y-28],[x+6,y-22],[x+8,y+2]], null);
    glow(ctx, color + "77", x, y - 16 + pulse * .4, 16);
    poly(ctx, color, [[x,y-23+pulse*.4],[x+6,y-15+pulse*.4],[x,y-7+pulse*.4],[x-6,y-15+pulse*.4]], "#2a1414", 1.4);
  } else {
    drawProp(ctx, 0, x, y + 11, 1.32);
    if (kind === "core") fill(ctx, color, x - 4, y - 18 + pulse, 8, 8);
  }
  sceneLabel(ctx, label, x, y + 30, color);
}

function drawRescueTraveler(ctx,run) {
  const state=run.room?.eventState;
  if(!state?.active) return;
  const event=GROWTH_EVENTS[run.room.eventType];
  if(event?.kind!=="defense") return;
  const {x,y}=state.point;
  const color=state.failed?"#a8a6a4":"#8fe3b9";
  circle(ctx,x,y,90,"#85dcb317",state.failed?"#8b827955":"#8ee8b566",2);
  shadow(ctx,x,y+5,18,5);
  if(run.room.eventType!=="rescue") {
    const cart=run.room.eventType==="cartguard";
    const hearth=run.room.eventType==="hearth";
    if(!cart) {
      fill(ctx,"#253038",x-21,y-12,42,24);
      poly(ctx,hearth?"#bd8161":"#6cae83",[[x-20,y-16],[x+20,y-16],[x+13,y+7],[x-13,y+7]],"#29312f",2);
      glow(ctx,event.color+"50",x,y-19,35);
      poly(ctx,event.color,[[x,y-39],[x+10,y-22],[x,y-9],[x-10,y-22]],"#314043",2);
      fill(ctx,"#f7f3ce",x-2,y-28,4,10);
    }
    fill(ctx,"#34252b",x-25,y-49,50,7);
    fill(ctx,color,x-23,y-47,46*state.integrity/(state.maxIntegrity||event.integrity),3);
    sceneLabel(ctx,state.failed?"守护失败":event.target,x,y+28,color,11);
    return;
  }
  // A hooded traveler with a field satchel, layered fabric and visible boots.
  poly(ctx,"#664b3b",[[x-20,y-25],[x-9,y-28],[x-7,y-6],[x-20,y-5]],"#252534",2);
  fill(ctx,"#a37b50",x-18,y-22,8,10);fill(ctx,"#c3a06a",x-19,y-15,6,3);
  poly(ctx,"#354b52",[[x-10,y-13],[x+10,y-13],[x+12,y+1],[x+4,y+4],[x,y-4],[x-4,y+4],[x-13,y+2]],"#252534",2);
  fill(ctx,"#bd9869",x-13,y,10,5);fill(ctx,"#bd9869",x+2,y,10,5);
  poly(ctx,"#4f7770",[[x-11,y-27],[x+11,y-27],[x+16,y-8],[x+8,y-1],[x+1,y-10],[x-15,y-3]],"#29323b",2);
  poly(ctx,"#82ad8b",[[x-8,y-24],[x+3,y-24],[x+9,y-14],[x+4,y-5],[x-11,y-6]],"#486b62",1);
  fill(ctx,"#c1a06a",x-11,y-12,22,4);fill(ctx,"#f0d395",x-2,y-13,5,5);
  poly(ctx,"#465f59",[[x-17,y-30],[x-15,y-41],[x-7,y-48],[x+7,y-48],[x+15,y-41],[x+18,y-29],[x+6,y-25],[x-12,y-25]],"#282c36",2);
  poly(ctx,"#9cb18a",[[x-14,y-37],[x-9,y-44],[x+3,y-45],[x+11,y-38],[x+9,y-33],[x-12,y-33]],"#587866",1);
  poly(ctx,"#f2d5ad",[[x-11,y-33],[x-7,y-41],[x+7,y-41],[x+11,y-33],[x+6,y-26],[x-6,y-26]],"#483c39",1);
  fill(ctx,"#55474a",x-11,y-41,22,5);fill(ctx,"#826449",x-7,y-39,4,5);
  fill(ctx,"#233642",x-7,y-33,4,5);fill(ctx,"#233642",x+3,y-33,4,5);
  fill(ctx,"#f8ebbc",x-6,y-33,1,2);fill(ctx,"#f8ebbc",x+4,y-33,1,2);
  fill(ctx,"#ca8e7a",x-9,y-28,3,2);fill(ctx,"#ca8e7a",x+6,y-28,3,2);
  fill(ctx,"#8d6542",x+16,y-35,4,38);fill(ctx,"#dfc584",x+17,y-34,2,15);
  fill(ctx,"#34252b",x-25,y-57,50,7);
  fill(ctx,color,x-23,y-55,46*state.integrity/60,3);
  sceneLabel(ctx,state.failed?"救援失败":"受困旅人",x,y+28,color,11);
}

function makeRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const backdrop = document.createElement("canvas");
  const BACKDROP_SCALE = 2;
  backdrop.width = FIELD.width * BACKDROP_SCALE;
  backdrop.height = FIELD.height * BACKDROP_SCALE;
  const background = backdrop.getContext("2d");
  const cinematic = document.createElement("canvas");
  cinematic.width = FIELD.width * BACKDROP_SCALE;
  cinematic.height = FIELD.height * BACKDROP_SCALE;
  const cutCanvas = cinematic.getContext("2d");
  cutCanvas.setTransform(BACKDROP_SCALE, 0, 0, BACKDROP_SCALE, 0, 0);
  cutCanvas.imageSmoothingEnabled = true;
  cutCanvas.imageSmoothingQuality = "high";
  let lastRoom;
  let lastMode;
  let roomBannerUntil = 0;
  let roomBannerText = "";
  let unlockPulseStart = -10;
  let lastAtlasWidth;
  let lastSceneWidth;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let lastCanvasW = 0, lastCanvasH = 0;
  function syncCanvasResolution() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || FIELD.width;
    const targetW = Math.min(2560, Math.max(FIELD.width, Math.round(cssW * dpr)));
    const targetH = Math.round(targetW * FIELD.height / FIELD.width);
    if (lastCanvasW !== targetW || lastCanvasH !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      lastCanvasW = targetW;
      lastCanvasH = targetH;
    }
    ctx.setTransform(targetW / FIELD.width, 0, 0, targetH / FIELD.height, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  }
  return (run, idleTime, input) => {
    syncCanvasResolution();
    const reducedMotion = motion.matches || interfacePreferences.reducedEffects;
    if (run.hub&&!run.room) {drawHousingHub(ctx,run,idleTime,input,reducedMotion);lastRoom=null;return;}
    const area = run.route[run.areaIndex] || "hub";
    const sceneBitmap = regionalSceneImage(run.layout);
    const sceneWidth = sceneBitmap?.complete ? sceneBitmap.naturalWidth : 0;
    if (lastRoom !== run.room || lastAtlasWidth !== propAtlas.naturalWidth || lastSceneWidth !== sceneWidth) {
      background.setTransform(BACKDROP_SCALE, 0, 0, BACKDROP_SCALE, 0, 0);
      background.imageSmoothingEnabled = true;
      background.imageSmoothingQuality = "high";
      if (run.room) {
        paintRoom(background, area, run.layout, run.room.layout);
        drawCampDecoration(background,run.layout,area);
      }
      else paintHub(background);
      if (run.room && lastRoom !== run.room) {
        const rName = (typeof REGION_SCENES !== "undefined" && REGION_SCENES[area]?.name) || "";
        const sName = run.layout?.scene?.name || "";
        if (rName || sName) {
          roomBannerText = sName || rName;
          roomBannerUntil = idleTime + 1.65;
        }
      }
      lastRoom = run.room;
      lastAtlasWidth = propAtlas.naturalWidth;
      lastSceneWidth = sceneWidth;
    }
    if (run.passage) {
      run.burstCutVisible=false;run.burstWarningVisible=false;
      drawPassageFrame(ctx, run, backdrop, reducedMotion, input);
      return;
    }
    const playerView = burstCamera(run, reducedMotion);
    const cuts = activeBurstCuts(run);
    const rawAlpha = Math.max(0, ...cuts.map(cut => cut.alpha));
    const danger=rawAlpha>0 && hasHostileDanger(run);
    const cutAlpha=Math.min(rawAlpha,danger ? .42 : cuts.length>1 ? .62 : 1);
    const baseView=danger ? {scale:1,x:0,y:0} : bossSceneCamera(run,playerView,reducedMotion,cutAlpha);
    const shake=run.feel.shakeEnabled && !reducedMotion && cutAlpha===0 && baseView.scale<1.05
      ? run.feel.shakeStrength*clamp(run.feel.shake/.16,0,1) : 0;
    const view={...baseView,x:baseView.x+Math.sin(idleTime*95)*shake,
      y:baseView.y+Math.cos(idleTime*117)*shake*.6};
    run.burstView = view;
    run.burstCutVisible = cutAlpha > 0.16;
    run.burstWarningVisible=danger;
    if (shake) ctx.drawImage(backdrop,0,0,FIELD.width,FIELD.height);
    ctx.save();
    ctx.translate(view.x, view.y);
    ctx.scale(view.scale, view.scale);
    ctx.drawImage(backdrop, 0, 0, FIELD.width, FIELD.height);
    drawAmbient(ctx, area, run.layout, area === "hub" ? idleTime : run.time, reducedMotion);
    if (!run.room) {
      ctx.restore();
      return;
    }
    if (lastMode === "battle" && run.mode === "explore") unlockPulseStart = idleTime;
    lastMode = run.mode;
    drawRoomDoors(ctx, run);
    if (!reducedMotion && idleTime - unlockPulseStart >= 0 && idleTime - unlockPulseStart < 0.85 && run.room?.links) {
      const pt = (idleTime - unlockPulseStart) / 0.85;
      ctx.save();
      ctx.globalAlpha = (1 - pt) * 0.85;
      for (const [dir, dest] of Object.entries(run.room.links)) {
        const gate = ROOM_DIRECTIONS[dir];
        const gcol = (typeof ROOM_TYPES !== "undefined" && ROOM_TYPES[dest.type]?.color) || "#aef7d4";
        circle(ctx, gate.x - gate.dx * 18, gate.y - gate.dy * 18, 16 + pt * 46, null, gcol, 3.5 - pt * 2);
      }
      ctx.restore();
    }
    drawRegionalTerrain(ctx,run,run.time,reducedMotion);
    drawBossMechanicGround(ctx,run,reducedMotion);
    if (typeof drawWeeklyBossSignatureGround === "function") drawWeeklyBossSignatureGround(ctx, run, reducedMotion);
    if (typeof drawWorldBossSignatureGround === "function") drawWorldBossSignatureGround(ctx, run, reducedMotion);
    for (const item of run.hazards) drawHazard(ctx, item);
    for (const enemy of run.enemies) if (ENEMIES[enemy.kind].mob) drawRegionalMobWarning(ctx,run,enemy);
    drawLoot(ctx, run.room.drops, run.time, reducedMotion);
    drawSpecialistGround(ctx, run, input, reducedMotion);
    drawRosterFields(ctx, run, reducedMotion);
    if (run.sourceDroplets?.length) {
      for (let i = 0; i < run.sourceDroplets.length; i++) {
        const d = run.sourceDroplets[i];
        const rem = d.until - run.time;
        if (rem <= 0) continue;
        const fade = rem < 2.4 ? (0.45 + 0.45 * Math.sin(run.time * 14 + i)) : 1;
        const bob = reducedMotion ? 0 : Math.sin(run.time * 4.4 + i * 1.3) * 3.2;
        const dy = d.y - 10 + bob;
        ctx.save();
        ctx.globalAlpha = fade;
        // Ground water ripple ring
        ctx.strokeStyle = "rgba(124,238,255,0.52)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 2, 13 + (reducedMotion ? 0 : Math.sin(run.time * 3.5 + i) * 2), 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Outer luminous cyan halo
        const halo = ctx.createRadialGradient(d.x, dy, 2, d.x, dy, 17);
        halo.addColorStop(0, "rgba(180,248,255,0.68)");
        halo.addColorStop(0.55, "rgba(72,196,255,0.32)");
        halo.addColorStop(1, "rgba(32,120,224,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(d.x, dy, 17, 0, Math.PI * 2);
        ctx.fill();
        // Translucent Sourcewater Droplet sphere
        const orb = ctx.createRadialGradient(d.x - 3, dy - 3, 1.5, d.x, dy, 10.5);
        orb.addColorStop(0, "#f2ffff");
        orb.addColorStop(0.35, "#7ee8ff");
        orb.addColorStop(0.82, "#2486e5");
        orb.addColorStop(1, "#124c9e");
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(d.x, dy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#d9fbff";
        ctx.lineWidth = 1.3;
        ctx.stroke();
        // Crisp specular highlight
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(d.x - 3.2, dy - 3.4, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    drawBuildField(ctx,run,reducedMotion);
    if (typeof drawBattleDecals === "function") drawBattleDecals(ctx, run);
    drawCastFormGround(ctx, run.player, run.time, reducedMotion);
    for (const item of run.effects) if (effectOnGround(item)) drawEffect(ctx, item, reducedMotion);
    drawBossSceneGround(ctx,run,reducedMotion);
    // Unified Y-depth sorting so player, partner, enemies, fixtures, props, and deploys properly occlude one another.
    const drawQueue = [];
    for (const prop of (run.room?.props || [])) {
      if (prop.hp > 0 && typeof drawRoomProp === "function") {
        drawQueue.push({y: prop.y + 8, draw: () => drawRoomProp(ctx, prop, run.time, reducedMotion)});
      }
    }
    for (const fixture of roomFixtures(run)) {
      drawQueue.push({y: fixture.y + 8, draw: () => drawFixture(ctx, fixture, run.time, reducedMotion)});
    }
    drawQueue.push({y: (run.room?.eventState?.point?.y ?? -9999) + 6, draw: () => drawRescueTraveler(ctx, run)});
    for (const item of run.deploys) {
      drawQueue.push({y: item.y, draw: () => drawDeploy(ctx, item)});
    }
    for (const enemy of run.enemies) {
      drawQueue.push({y: enemy.y + (enemy.radius || 0) * 0.35, draw: () => drawEnemy(ctx, enemy, run.time, reducedMotion)});
    }
    if (run.player.hp > 0) {
      drawQueue.push({y: run.player.y + 10, draw: () => drawPlayer(ctx, run.player, run.time, reducedMotion)});
      if (run.partner) {
        drawQueue.push({y: run.partner.y + 8, draw: () => drawPartner(ctx, run, reducedMotion)});
      }
    }
    drawQueue.sort((a, b) => a.y - b.y);
    for (const entry of drawQueue) entry.draw();
    if (typeof drawWeeklyBossSignatureOverlay === "function") drawWeeklyBossSignatureOverlay(ctx, run, reducedMotion);
    if (typeof drawWorldBossSignatureOverlay === "function") drawWorldBossSignatureOverlay(ctx, run, reducedMotion);
    drawBossSceneEnd(ctx,run,reducedMotion);
    const fgImg = foregroundSceneImage(run.layout);
    if (fgImg) {
      const px = run.player.x / FIELD.width, py = run.player.y / FIELD.height;
      const underCorner = (px < 0.24 || px > 0.76) && (py < 0.26 || py > 0.68);
      ctx.save();
      ctx.globalAlpha = underCorner ? 0.46 : 0.88;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(fgImg, 0, 0, FIELD.width, FIELD.height);
      ctx.restore();
    }
    const target=run.feel.target;
    if (run.mode==="battle" && target?.hp>0 && mobVisible(run,run.player,target)) {
      const r=target.radius+9;
      for (const sx of [-1,1]) {
        const x=target.x+sx*r;
        line(ctx,"#c9ffdb",2,x,target.y-6,x,target.y+6);
        line(ctx,"#c9ffdb",2,x,target.y-6,x-sx*5,target.y-6);
        line(ctx,"#c9ffdb",2,x,target.y+6,x-sx*5,target.y+6);
      }
    }
    for (const shot of run.shots) if(!shot.enemy)drawShot(ctx,shot,run.time,reducedMotion);
    // Continuous 60fps high-pressure Hydro Cannon for Neuvillette's Charged Attack (衡平推裁).
    if (run.player?.gallery?.hydroBeam) {
      const hb = run.player.gallery.hydroBeam;
      const p = run.player;
      const rem = hb.until - run.time;
      const elapsed = run.time - hb.born;
      if (rem > 0 && hb.end) {
        const rampIn = clamp(elapsed / 0.10, 0, 1);
        const rampOut = clamp(rem / 0.16, 0, 1);
        const scaleW = Math.min(rampIn, rampOut);
        const a = hb.angle ?? p.angle;
        const ox = p.x + Math.cos(a) * 18, oy = p.y - 4 + Math.sin(a) * 18;
        const ex = hb.end.x, ey = hb.end.y;
        const len = Math.hypot(ex - ox, ey - oy);
        const pulse = reducedMotion ? 1 : (1 + Math.sin(run.time * 28) * 0.08);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(a);
        ctx.lineCap = "round";
        // Outer hydro mist aura
        ctx.strokeStyle = "rgba(38,150,248,0.36)";
        ctx.lineWidth = (hb.width * 1.48) * scaleW * pulse;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
        // Main pressurized cerulean torrent
        ctx.strokeStyle = "rgba(82,210,255,0.88)";
        ctx.lineWidth = (hb.width * 0.92) * scaleW * pulse;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
        // Rapidly scrolling white water-foam ribbons along the stream
        if (!reducedMotion) {
          ctx.strokeStyle = "rgba(225,252,255,0.68)";
          ctx.lineWidth = 3.2 * scaleW;
          const scroll = (run.time * 540) % 44;
          for (const oyLine of [-hb.width * 0.28, hb.width * 0.28]) {
            ctx.beginPath();
            for (let sx = -44 + scroll; sx < len; sx += 44) {
              const x0 = Math.max(0, sx), x1 = Math.min(len, sx + 22);
              if (x1 > x0) {
                const wave = Math.sin(run.time * 18 + sx * 0.06) * 2.5;
                ctx.moveTo(x0, oyLine * scaleW + wave);
                ctx.lineTo(x1, oyLine * scaleW - wave);
              }
            }
            ctx.stroke();
          }
        }
        // Bright pressurized white-cyan core
        ctx.strokeStyle = "#f0ffff";
        ctx.lineWidth = (hb.width * 0.34) * scaleW;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
        // Fontainian emitter seal ring at Neuvillette's hands
        ctx.strokeStyle = "#baf4ff";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(2, 0, 6 * scaleW, (hb.width * 0.65) * scaleW, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(4, 0, 7 * scaleW, 0, Math.PI * 2);
        ctx.fill();
        // Impact splash burst at beam endpoint
        const spR = (18 + (reducedMotion ? 0 : Math.sin(run.time * 32) * 4)) * scaleW;
        const spGrad = ctx.createRadialGradient(len, 0, 2, len, 0, spR * 1.5);
        spGrad.addColorStop(0, "rgba(240,255,255,0.92)");
        spGrad.addColorStop(0.5, "rgba(92,220,255,0.58)");
        spGrad.addColorStop(1, "rgba(32,130,235,0)");
        ctx.fillStyle = spGrad;
        ctx.beginPath();
        ctx.arc(len, 0, spR * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const item of run.effects) if (!effectOnGround(item)) drawEffect(ctx, item, reducedMotion);
    for (const part of interfacePreferences.reducedEffects ? run.particles.slice(-70) : run.particles) {
      fill(ctx, part.color, part.x, part.y, part.size, part.size);
    }
    for (const enemy of run.enemies) {
      drawElementBadge(ctx,enemy,run.time);
      if(enemy.hp>0&&enemy.growthMarkUntil>run.time) {
        const x=enemy.x,y=enemy.y-enemy.radius-14;
        poly(ctx,"#92ecc3",[[x,y-6],[x+6,y],[x,y+6],[x-6,y]],"#203d39",2);
      }
    }
    // Highlight last 1-2 surviving enemies so players can finish rooms cleanly without hunting corners.
    if (run.mode === "battle") {
      const alive = run.enemies.filter(e => e.hp > 0);
      if (alive.length > 0 && alive.length <= 2) {
        const bob = reducedMotion ? 0 : Math.sin(run.time * 7) * 3;
        for (const e of alive) {
          const ex = Math.round(e.x), ey = Math.round(e.y - e.radius - 20 + bob);
          poly(ctx, "#ffd97a", [[ex, ey + 7], [ex - 6, ey - 2], [ex + 6, ey - 2]], "#2a1b12", 1.5);
          fill(ctx, "#fffdf0", ex - 1, ey, 2, 2);
        }
      }
    }
    ctx.restore();
    if (view.scale > 1.05) {
      const tint = ctx.createRadialGradient(view.focusX, view.focusY, 95, view.focusX, view.focusY, 590);
      tint.addColorStop(0, "#120e2000");
      tint.addColorStop(0.51, "#120e2010");
      tint.addColorStop(1, "#090f23a0");
      ctx.save();
      ctx.globalAlpha = Math.min(0.58, (view.scale - 1) * 1.1);
      fill(ctx, tint, 0, 0, FIELD.width, FIELD.height);
      ctx.restore();
    }
    if (cutAlpha > 0) {
      cutCanvas.setTransform(BACKDROP_SCALE, 0, 0, BACKDROP_SCALE, 0, 0);
      cutCanvas.imageSmoothingEnabled = true;
      cutCanvas.imageSmoothingQuality = "high";
      drawBurstCutFrame(cutCanvas, run, cuts, reducedMotion);
      ctx.save();
      ctx.globalAlpha = cutAlpha;
      ctx.drawImage(cinematic, 0, 0, FIELD.width, FIELD.height);
      ctx.restore();
    }
    if (hasHostileDanger(run)) {
      ctx.save();ctx.translate(view.x,view.y);ctx.scale(view.scale,view.scale);
      // Danger edges and projectiles remain visible over player/partner effects.
      for (const item of run.hazards) drawHazard(ctx,item,true);
      for (const enemy of run.enemies) if (ENEMIES[enemy.kind].mob) drawRegionalMobWarning(ctx,run,enemy,true);
      for (const shot of run.shots) if (shot.enemy) drawShot(ctx,shot,run.time,reducedMotion);
      ctx.restore();
    }else{
      ctx.save();ctx.translate(view.x,view.y);ctx.scale(view.scale,view.scale);
      for(const shot of run.shots)if(shot.enemy)drawShot(ctx,shot,run.time,reducedMotion);
      ctx.restore();
    }
    drawPlayerHitEdge(ctx,run.player,run.time,reducedMotion);
    // Low-HP (< 30%) heartbeat vignette so players sense danger without staring at the corner HP bar.
    if (run.mode === "battle" && run.player.hp > 0 && run.player.hp / Math.max(1, run.player.maxHp) < 0.30) {
      const ratio = 1 - (run.player.hp / (run.player.maxHp * 0.30));
      const pulse = reducedMotion ? 0.55 : (0.45 + 0.45 * Math.pow(Math.abs(Math.sin(run.time * 3.8)), 2));
      const alpha = (0.14 + ratio * 0.18) * pulse;
      const vig = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 210, FIELD.width / 2, FIELD.height / 2, 560);
      vig.addColorStop(0, "rgba(180,24,42,0)");
      vig.addColorStop(1, `rgba(180,24,42,${alpha.toFixed(3)})`);
      ctx.save();
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.restore();
    }
    if (interfacePreferences.damageNumbers) drawDamageNumbers(ctx,run,view,reducedMotion);
    // Draw lightweight floating partner support toasts (heal/energy/shield/element tags).
    if (run.partnerToasts?.length) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 12px Microsoft YaHei,sans-serif";
      for (let i = run.partnerToasts.length - 1; i >= 0; i--) {
        const toast = run.partnerToasts[i];
        const age = run.time - (toast.bornAt ?? run.time);
        if (age < 0 || age >= toast.life) { run.partnerToasts.splice(i, 1); continue; }
        const pt = age / toast.life;
        const tx = toast.x * view.scale + view.x;
        const ty = toast.y * view.scale + view.y - (reducedMotion ? 8 : pt * 26);
        ctx.globalAlpha = pt < 0.65 ? 1 : (1 - pt) / 0.35;
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#111622";
        ctx.strokeText(toast.text, tx, ty);
        ctx.fillStyle = toast.color;
        ctx.fillText(toast.text, tx, ty);
      }
      ctx.restore();
    }
    if (run.bossScene && (run.bossScene.type === "entry" || run.bossScene.type === "phase")) {
      const sc = run.bossScene;
      const bSpec = ENEMIES[sc.enemy.kind];
      const prog = clamp(1 - sc.left / sc.duration, 0, 1);
      const bAlpha = Math.min(1, prog / 0.22, (1 - prog) / 0.28);
      if (bSpec && bAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = bAlpha;
        const barH = 44, barY = 74;
        const strip = ctx.createLinearGradient(0, barY, FIELD.width, barY);
        strip.addColorStop(0, "rgba(18,12,24,0)");
        strip.addColorStop(0.22, "rgba(24,14,26,0.86)");
        strip.addColorStop(0.78, "rgba(24,14,26,0.86)");
        strip.addColorStop(1, "rgba(18,12,24,0)");
        ctx.fillStyle = strip;
        ctx.fillRect(0, barY, FIELD.width, barH);
        ctx.fillStyle = bSpec.color;
        ctx.fillRect(FIELD.width * 0.24, barY, FIELD.width * 0.52, 2);
        ctx.fillRect(FIELD.width * 0.24, barY + barH - 2, FIELD.width * 0.52, 2);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const rTitle = (typeof AREAS !== "undefined" && AREAS[run.route[run.areaIndex]]?.name) || "";
        ctx.font = "bold 11px Microsoft YaHei UI,sans-serif";
        ctx.fillStyle = bSpec.color;
        ctx.fillText(sc.type === "entry" ? (rTitle ? rTitle + " · 强敌现身" : "强敌现身") : ("第 " + sc.phase + " 阶段 · 狂化"), FIELD.width / 2, barY + 13);
        ctx.font = "bold 18px Microsoft YaHei UI,sans-serif";
        ctx.fillStyle = "#fff4d9";
        ctx.fillText(bSpec.name, FIELD.width / 2, barY + 30);
        ctx.restore();
      }
    }
    if (roomBannerText && idleTime < roomBannerUntil && run.room && !run.bossScene) {
      const rem = roomBannerUntil - idleTime;
      const fadeIn = Math.min(1, (1.65 - rem) / 0.28);
      const fadeOut = Math.min(1, rem / 0.45);
      const bAlpha = Math.min(fadeIn, fadeOut);
      const slide = reducedMotion ? 0 : (1 - fadeIn) * -10;
      ctx.save();
      ctx.globalAlpha = bAlpha;
      ctx.font = "bold 15px Microsoft YaHei,sans-serif";
      const tw = ctx.measureText(roomBannerText).width;
      const bw = Math.max(168, tw + 44), bh = 30;
      const bx = (FIELD.width - bw) / 2, by = 52 + slide;
      const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
      bg.addColorStop(0, "rgba(19,32,30,0.88)");
      bg.addColorStop(1, "rgba(13,20,26,0.92)");
      ctx.fillStyle = bg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "#d6b877";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      fill(ctx, "#f4dc9e", bx - 2, by + bh / 2 - 2, 4, 4);
      fill(ctx, "#f4dc9e", bx + bw - 2, by + bh / 2 - 2, 4, 4);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fbf0d4";
      ctx.fillText(roomBannerText, FIELD.width / 2, by + bh / 2);
      ctx.restore();
    }
    if ((!run.burstCutVisible || danger) && run.mode === "battle" && input.aim.visible && !run.feel.target) {
      const aim = input.aimScreen || {x: input.aim.x * view.scale + view.x, y: input.aim.y * view.scale + view.y};
      drawCursor(ctx, aim, run.player.armed);
    }
    if ((!run.burstCutVisible || danger) && input.joystick && (run.mode === "battle" || run.mode === "explore")) {
      const {x, y, tipX, tipY} = input.joystick;
      circle(ctx, x, y, 48, "#0d192ba0", "#91d5ed99", 2);
      circle(ctx, tipX, tipY, 17, "#91d5ed80");
    }
  };
}

function equipmentArt(holder, weapon, core) {
  let canvas = holder.firstElementChild;
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    holder.append(canvas);
  }
  const ctx = canvas.getContext("2d");
  ctx.resetTransform();
  ctx.clearRect(0, 0, 32, 32);
  holder.dataset.art = weapon || core || "";
  const spec = WEAPONS[weapon];
  if (spec?.native) {
    const sprite = ACTOR_IMAGES[spec.native];
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, Math.round((32 - sprite.width) / 2), Math.round((32 - sprite.height) / 2));
    return;
  }
  if (spec?.kind) {
    if (!drawArsenalSprite(ctx, spec, 0, 0, 32)) {
      const sheet = arsenalSheet(spec);
      sheet.addEventListener("load", () => {
        if (holder.dataset.art === weapon) equipmentArt(holder, weapon, null);
      }, {once: true});
    }
    return;
  }
  if (core && CORES[core]?.boss) {
    drawBossCoreIcon(ctx,CORES[core]);
  } else if (weapon === "blade" || core === "saw") {
    cog(ctx, 16, 16, 12, 0.25, core ? CORES.saw.color : WEAPONS[weapon].color, "#344355", "#f1ead9");
  } else if (core === "frost") {
    for (let i = 0; i < 6; i++) {
      const angle = i * TAU / 6;
      line(ctx, CORES.frost.color, 3, 16, 16, 16 + Math.cos(angle) * 11, 16 + Math.sin(angle) * 11);
    }
    circle(ctx, 16, 16, 4, "#dcfaff");
  } else if (!weapon) {
    poly(ctx, null, [[16, 6], [25, 11], [25, 21], [16, 26], [7, 21], [7, 11]], "#607589", 2);
    fill(ctx, "#607589", 13, 15, 6, 2);
  } else {
    const color = WEAPONS[weapon].color;
    ctx.translate(16, 16);
    ctx.rotate(-0.5);
    fill(ctx, "#0d1725", -12, -5, 26, 11);
    fill(ctx, color, -11, -4, 22, 8);
    fill(ctx, "#dceaf2", -6, -4, weapon === "scatter" ? 8 : 15, 2);
    fill(ctx, "#7191a8", -7, 4, 6, 6);
    if (weapon === "wrench" || weapon === "drone") fill(ctx, color, 5, -9, 8, 18);
    ctx.resetTransform();
  }
}
