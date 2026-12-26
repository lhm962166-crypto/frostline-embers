"use strict";

const PASSAGE_SURFACES = {
  wood:       {kind: "wood", floor: "#8c6240", light: "#b78b57", dark: "#68452e", seam: "#493428", rim: "#4b382e", trim: "#d0a16a", lamp: "#ffe0a2"},
  earth:      {kind: "earth", floor: "#aa8d58", light: "#c9a86b", dark: "#847145", seam: "#7c7144", rim: "#68784b", trim: "#c2ba82", lamp: "#ffe4ac"},
  cobble:     {kind: "stone", floor: "#a49c85", light: "#c3bba0", dark: "#807866", seam: "#6b6558", rim: "#655e50", trim: "#d4c8a5", lamp: "#fff0b4"},
  marble:     {kind: "stone", floor: "#b1a9a0", light: "#ded3bb", dark: "#8c8b88", seam: "#8b8a8d", rim: "#716b69", trim: "#e4c78b", lamp: "#fff0b2"},
  stone:      {kind: "stone", floor: "#8d8b70", light: "#b5aa87", dark: "#686c59", seam: "#545b4d", rim: "#5e5d4e", trim: "#c2b17d", lamp: "#ffe1a5"},
  ruin:       {kind: "stone", floor: "#797a80", light: "#929595", dark: "#575c66", seam: "#494c57", rim: "#434e56", trim: "#a3adaa", lamp: "#b8dddf"},
  shrine:     {kind: "stone", floor: "#81768f", light: "#a79aa9", dark: "#625a70", seam: "#51475e", rim: "#524356", trim: "#ba6971", lamp: "#ffd6a0"},
  sand:       {kind: "earth", floor: "#c89c60", light: "#ecc78c", dark: "#a47a46", seam: "#b58b55", rim: "#9b7448", trim: "#d4b56f", lamp: "#ffe4ad"},
  sandstone:  {kind: "stone", floor: "#b89760", light: "#d5b67b", dark: "#8e714b", seam: "#8d734d", rim: "#8c704a", trim: "#c4ab72", lamp: "#ffdfa0"},
  waterstone: {kind: "stone", floor: "#6098a4", light: "#82b9bd", dark: "#477784", seam: "#3e6a74", rim: "#376a79", trim: "#b4d5c8", lamp: "#a5edf1"},
  terracotta: {kind: "stone", floor: "#b96e50", light: "#d88f5a", dark: "#94513b", seam: "#743e34", rim: "#834b3b", trim: "#efb56d", lamp: "#ffd29a"},
  obsidian:   {kind: "stone", floor: "#665154", light: "#88716d", dark: "#4b3d48", seam: "#382d3b", rim: "#543c42", trim: "#ce7c4b", lamp: "#ffc37c"},
  moonstone:  {kind: "stone", floor: "#7986a0", light: "#a2adc0", dark: "#54627e", seam: "#46516b", rim: "#48556d", trim: "#a3d6dd", lamp: "#a6e9ff"},
  metal:      {kind: "metal", floor: "#5e626d", light: "#838b92", dark: "#41444d", seam: "#363944", rim: "#373b45", trim: "#b19863", lamp: "#c5dfe7"},
  snow:       {kind: "earth", floor: "#a7bbcb", light: "#cddce5", dark: "#859cb5", seam: "#8da6bd", rim: "#798da4", trim: "#d9edf0", lamp: "#e6f4f5"},
  frost:      {kind: "stone", floor: "#879fb5", light: "#b7d1df", dark: "#6e859d", seam: "#577084", rim: "#55728b", trim: "#c1deec", lamp: "#c9f5ff"},
  crystal:    {kind: "stone", floor: "#707d9b", light: "#9baac7", dark: "#525f81", seam: "#435274", rim: "#445576", trim: "#9ed0f0", lamp: "#b9e8ff"},
};

function passageSurface(room) {
  return PASSAGE_SURFACES[LAYOUTS[room?.layout]?.scene?.passageMaterial] || PASSAGE_SURFACES.stone;
}

function mixRoadSurface(first, second, amount) {
  const material = {kind: first.kind};
  for (const key of ["floor", "light", "dark", "seam", "rim", "trim", "lamp"]) {
    const a = parseInt(first[key].slice(1), 16), b = parseInt(second[key].slice(1), 16);
    const channel = shift => Math.round(((a >> shift) & 255) * (1 - amount) + ((b >> shift) & 255) * amount);
    material[key] = `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
  }
  return material;
}

function roadSeed(x, y, salt = 0) {
  return Math.abs((x * 39 + y * 73 + salt * 13) % 101);
}

function drawRoadSection(ctx, start, end, material, rail = true) {
  const half = PASSAGE_HALF_WIDTH;
  const length = end - start;
  if (length <= 0) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(start, -half - 12, length, (half + 12) * 2); ctx.clip();
  fill(ctx, "#191a245e", start, -half - 9, length, half * 2 + 18);
  fill(ctx, material.rim, start, -half - 3, length, half * 2 + 6);
  fill(ctx, material.floor, start, -half + 5, length, half * 2 - 10);
  if (material.kind === "wood") {
    for (let u = Math.floor(start / 19) * 19; u < end; u += 19) {
      const color = roadSeed(u, 11) > 54 ? material.light : material.floor;
      fill(ctx, color, u + 1, -half + 5, 17, half * 2 - 10);
      fill(ctx, material.seam, u, -half + 5, 2, half * 2 - 10);
      fill(ctx, material.dark, u + 7, -half + 15, 2, 16 + roadSeed(u, 7) % 24);
      fill(ctx, material.light, u + 12, 1 + roadSeed(u, 19) % 24, 1, 14);
      for (const v of [-half + 12, half - 14]) {
        fill(ctx, material.seam, u + 4, v, 3, 3);
        fill(ctx, material.trim, u + 4, v, 1, 1);
      }
    }
  } else if (material.kind === "earth") {
    for (let u = Math.floor(start / 12) * 12; u < end; u += 12) {
      for (let v = -half + 9; v < half - 5; v += 13) {
        const seed = roadSeed(u, v);
        if (seed > 30) fill(ctx, seed > 65 ? material.light : material.dark, u + seed % 7, v + seed % 5, 3 + seed % 6, 2 + seed % 3);
      }
      if (roadSeed(u, 14) > 70) {
        fill(ctx, material.rim, u, -half + 5, 11, 6);
        fill(ctx, material.trim, u + 2, -half + 5, 7, 3);
        fill(ctx, material.rim, u + 4, half - 9, 9, 5);
      }
    }
  } else {
    const tile = material.kind === "metal" ? 36 : 30;
    const rows = 4;
    const height = (half * 2 - 10) / rows;
    for (let row = 0; row < rows; row++) {
      const v = -half + 5 + row * height;
      const stagger = row % 2 ? tile / 2 : 0;
      for (let u = Math.floor((start - stagger) / tile) * tile + stagger; u < end; u += tile) {
        const seed = roadSeed(u, v);
        fill(ctx, seed > 69 ? material.light : material.floor, u + 1, v + 1, tile - 2, height - 2);
        fill(ctx, material.seam, u, v, 1, height);
        fill(ctx, material.seam, u, v, tile, 1);
        fill(ctx, material.light, u + 2, v + 2, tile - 4, 1);
        if (material.kind === "metal") {
          fill(ctx, material.dark, u + 4, v + 4, 3, 3);
          fill(ctx, material.dark, u + tile - 7, v + height - 7, 3, 3);
        } else if (seed % 7 === 0) {
          line(ctx, material.dark, 1, u + tile * .6, v + 9, u + tile * .4, v + height - 3);
        }
      }
    }
  }
  for (const v of [-half, half - 4]) {
    fill(ctx, material.dark, start, v, length, 6);
    fill(ctx, material.trim, start, v, length, 2);
  }
  if (rail) for (let u = Math.ceil(start / 46) * 46; u < end; u += 46) {
    for (const v of [-half - 2, half - 2]) {
      fill(ctx, "#1c1c2580", u + 2, v + 2, 10, 10);
      fill(ctx, material.rim, u, v - 3, 9, 10);
      fill(ctx, material.light, u + 1, v - 3, 7, 3);
      if (material.kind === "wood" || material.kind === "metal") fill(ctx, material.dark, u + 5, v + 1, 3, 5);
    }
  }
  ctx.restore();
}

// Built-up scenes use a recessed doorway with masonry around the lane;
// open landscapes retain the wood, earth and snow approaches.
function gateArchitecture(room) {
  const name=LAYOUTS[room?.layout]?.scene?.passageMaterial;
  const styles={cobble:"masonry",marble:"masonry",stone:"masonry",ruin:"ruin",shrine:"shrine",
    sandstone:"ruin",waterstone:"masonry",terracotta:"ruin",obsidian:"ruin",moonstone:"ruin",
    metal:"metal",frost:"masonry",crystal:"ruin"};
  return styles[name]||"open";
}

function drawGateRecess(ctx,room,direction,material) {
  const style=gateArchitecture(room);
  if(style==="open") return;
  const half=PASSAGE_HALF_WIDTH,end=roomExitDistance(direction)+1;
  // Recess the outward road below the surrounding wall, keeping the floor visible.
  const shade=ctx.createLinearGradient(0,0,end,0);
  shade.addColorStop(0,"#17212b08");shade.addColorStop(.65,"#17212b66");shade.addColorStop(1,"#17212b99");
  fill(ctx,shade,2,-half+5,end-2,half*2-10);
  for(const side of [-1,1]) {
    const v=side*half;
    poly(ctx,material.dark,[[-12,v-9],[end,v-13],[end,v+13],[-12,v+9]]);
    for(let u=-8;u<end;u+=18) {
      fill(ctx,material.rim,u,v-7,16,14);
      fill(ctx,material.light,u,v-7,14,3);
      fill(ctx,material.dark,u+13,v-3,3,9);
    }
    fill(ctx,material.rim,-15,v-11,21,22);
    fill(ctx,material.light,-15,v-11,18,4);
    fill(ctx,material.trim,-11,v-6,8,4);
  }
  // A lintel reads as a doorway in the overhead perspective and conceals
  // the edge of the underlying structure without obstructing the lane.
  const lintel=style==="shrine"?"#783f4e":material.rim;
  const trim=style==="shrine"?"#cc8c66":material.light;
  poly(ctx,lintel,[[-6,-half-15],[7,-half-15],[13,-half-7],[13,half+7],[7,half+15],[-6,half+15]]);
  fill(ctx,trim,-6,-half-15,4,half*2+30);
  fill(ctx,material.dark,9,-half-7,4,half*2+14);
  if(style==="metal") for(let v=-half;v<half;v+=18) fill(ctx,material.trim,2,v,4,4);
  else for(let v=-half+8;v<half;v+=18) fill(ctx,material.seam,0,v,9,2);
}

function drawRoadAtGate(ctx, room, direction) {
  const gate = ROOM_DIRECTIONS[direction];
  const material = passageSurface(room);
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.rotate(Math.atan2(gate.dy, gate.dx));
  // Subtle translucent threshold blending instead of an opaque gray slab covering the room art.
  const reach = roomExitDistance(direction) + 1;
  const half = PASSAGE_HALF_WIDTH - 4;
  const grad = ctx.createLinearGradient(-44, 0, reach, 0);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.55, material.floor + "44");
  grad.addColorStop(1, material.floor + "aa");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-44, -half, reach + 44, half * 2, 12);
  ctx.fill();
  ctx.restore();
}

function drawRoadGate(ctx, room, exit, locked, label = true) {
  const gate = ROOM_DIRECTIONS[exit.direction];
  const material = passageSurface(room);
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.rotate(Math.atan2(gate.dy, gate.dx));
  for (const v of [-PASSAGE_HALF_WIDTH, PASSAGE_HALF_WIDTH - 7]) {
    fill(ctx, "#17202991", -8, v + 3, 20, 13);
    fill(ctx, material.rim, -9, v, 18, 12);
    fill(ctx, material.light, -9, v, 18, 4);
    fill(ctx, material.lamp, -4, v + 4, 8, 5);
  }
  const theme=passageTheme({sourceRoom:room,targetRoom:exit.destination});
  if (theme) for(const side of [-1,1]) {
    const v=side*(PASSAGE_HALF_WIDTH+9);
    if (theme==="bridge"||theme==="mine"||theme==="forest") {
      fill(ctx,"#352c29",-29,v-8,19,18);
      fill(ctx,"#806047",-27,v-7,15,15);
      fill(ctx,"#bf9365",-27,v-7,15,4);
      fill(ctx,"#4c3b32",-18,v-6,3,12);
      if(theme==="mine") {
        fill(ctx,"#3e3635",-9,v-9,16,19);
        fill(ctx,"#b28c63",-7,v-7,12,14);
        fill(ctx,"#ffd1a0",-3,v-4,5,7);
      }
    } else if(theme==="canal") {
      fill(ctx,"#62828c",-28,v-8,25,17);fill(ctx,"#d2e5df",-30,v-9,27,5);fill(ctx,"#e7efde",-27,v-3,7,6);
    } else if(theme==="lava") {
      poly(ctx,"#784838",[[-30,v-9],[-13,v-17],[0,v-5],[-12,v+12],[-28,v+8]],"#48313a",2);
      line(ctx,"#e49158",2,-21,v-10,-13,v+3);
    } else {
      const ice=theme==="ice";
      poly(ctx,ice?"#7da5bd":"#554567",[[-28,v-10],[-19,v-19],[-6,v-15],[0,v-1],[-7,v+13],[-24,v+8]],
        ice?"#526e8b":"#312d49",2);
      poly(ctx,ice?"#e0f2f4":"#b78dec",[[-19,v-17],[-13,v-19],[-6,v-14],[-13,v-3],[-18,v+2]],null);
    }
  }
  if (locked) {
    const span = PASSAGE_HALF_WIDTH - 8;
    // Translucent dark-crimson seal veil so the painted doorway stays visible behind it.
    glow(ctx, "#e8786832", -2, 0, PASSAGE_HALF_WIDTH * 1.1);
    const veil = ctx.createLinearGradient(-10, 0, 8, 0);
    veil.addColorStop(0, "rgba(22, 14, 24, 0.0)");
    veil.addColorStop(0.5, "rgba(182, 86, 78, 0.44)");
    veil.addColorStop(1, "rgba(32, 18, 28, 0.62)");
    ctx.fillStyle = veil;
    ctx.fillRect(-10, -span, 18, span * 2);
    // Top & bottom sculpted stone bollards with bronze caps.
    for (const s of [-1, 1]) {
      const py = s * (PASSAGE_HALF_WIDTH - 5);
      fill(ctx, "#1b1620cc", -9, py - 6, 18, 12);
      fill(ctx, material.dark, -7, py - 5, 14, 10);
      fill(ctx, material.light, -6, py - 4, 10, 3);
      fill(ctx, "#e0b46a", -3, py - 2, 6, 4);
    }
    // Twin taut rune energy strands + diagonal lock lattice.
    line(ctx, "#f08f78cc", 2.5, -2, -span, -2, span);
    line(ctx, "#ffd9b8cc", 1, -2, -span + 4, -2, span - 4);
    line(ctx, "#c85b52aa", 1.8, 3, -span, 3, span);
    for (let v = -span + 10; v < span - 8; v += 14) {
      line(ctx, "#ffcf9c88", 1.1, -6, v - 4, 4, v + 4);
      line(ctx, "#ffcf9c88", 1.1, 4, v - 4, -6, v + 4);
    }
    // Central glowing diamond seal emblem.
    glow(ctx, "#ff997855", -1, 0, 18);
    poly(ctx, "#2b1b22", [[-1, -10], [8, 0], [-1, 10], [-10, 0]], "#f3b08e", 1.5);
    poly(ctx, "#ff967c", [[-1, -5.5], [4.5, 0], [-1, 5.5], [-6.5, 0]], "#ffe8d0", 1);
    fill(ctx, "#fff7ee", -2, -1, 2, 2);
  } else {
    const destColor = exit.destination ? ROOM_TYPES[exit.destination.type].color : material.lamp;
    glow(ctx, destColor + "40", -8, 0, 38);
    poly(ctx, destColor + "cc", [[-22, -10], [-10, 0], [-22, 10], [-17, 0]], "#1c2029", 1.5);
    fill(ctx, destColor + "bb", -2, -PASSAGE_HALF_WIDTH + 10, 3, PASSAGE_HALF_WIDTH * 2 - 20);
  }
  ctx.restore();
  if (label) {
    const x = gate.x - gate.dx * 66;
    const y = gate.dy < 0 ? gate.y + 14 : (gate.y - gate.dy * 28 + (gate.dx ? 54 : 0));
    sceneLabel(ctx, locked ? (exit.blocked?"先完成本房间":"封锁") : exit.label, x, y, locked ? "#eeb1a0" : exit.destination?ROOM_TYPES[exit.destination.type].color:material.lamp, 11);
  }
}

function drawSceneExits(ctx, run, room = run.room, areaIndex = run.areaIndex, travellingDirection = null, locked = false) {
  const exits = exitDescriptors(run, room, areaIndex);
  for (const exit of exits) {
    drawRoadAtGate(ctx, room, exit.direction);
    drawRoadGate(ctx, room, exit, locked||exit.blocked, exit.direction !== travellingDirection);
  }
  // A district's entry room ordinarily has no south neighbor. The incoming
  // inter-region road must still join the scene during the crossing.
  if (room.incomingRegion && travellingDirection !== "south" && !exits.some(exit => exit.direction === "south")) {
    drawRoadAtGate(ctx, room, "south");
    drawRoadGate(ctx, room, {direction: "south", label: "已通过"}, true, true);
  }
  if (travellingDirection && !exits.some(exit => exit.direction === travellingDirection)) {
    drawRoadAtGate(ctx, room, travellingDirection);
    drawRoadGate(ctx, room, {direction: travellingDirection, label: "来路"}, false, false);
  }
}

function passageTheme(passage) {
  const layouts=[passage.sourceRoom?.layout,passage.targetRoom?.layout];
  if (layouts.includes("liyue-05")) return "mine";
  if (layouts.includes("inazuma-05")) return "rift";
  if (layouts.includes("snezhnaya-02")) return "ice";
  if (layouts.includes("mondstadt-01")) return "bridge";
  if(layouts.some(layout=>layout?.startsWith("sumeru-"))) return "forest";
  if(layouts.some(layout=>layout?.startsWith("fontaine-"))) return "canal";
  if(layouts.includes("natlan-06")) return "lava";
  if(layouts.some(layout=>layout?.startsWith("nodkrai-"))) return "moon";
  return "";
}

function drawThemedConnection(ctx,passage,start,source,target,time) {
  const theme=passageTheme(passage);
  if (!theme) return false;
  const end=start+PASSAGE_LENGTH, left=start+24, right=end-24, half=PASSAGE_HALF_WIDTH;
  const surfaces={bridge:PASSAGE_SURFACES.wood,mine:PASSAGE_SURFACES.wood,
    rift:PASSAGE_SURFACES.shrine,ice:PASSAGE_SURFACES.frost,forest:PASSAGE_SURFACES.wood,
    canal:PASSAGE_SURFACES.marble,lava:PASSAGE_SURFACES.obsidian,moon:PASSAGE_SURFACES.moonstone};
  ctx.save();
  ctx.beginPath();ctx.rect(start,-half-14,PASSAGE_LENGTH,half*2+28);ctx.clip();
  drawRoadSection(ctx,start,left,source);
  drawRoadSection(ctx,left,right,surfaces[theme]);
  drawRoadSection(ctx,right,end,target);
  if (theme==="mine") {
    for (const v of [-27,27]) {
      fill(ctx,"#382d31",left,v-3,right-left,7);fill(ctx,"#d0b89a",left,v-2,right-left,3);
    }
    for(let u=left+8;u<right;u+=48) {
      for(const v of [-half-8,half+1]) fill(ctx,"#ffcc81",u,v,6,8);
    }
  } else if (theme==="rift") {
    for(let u=left+10;u<right;u+=42) {
      const sign=roadSeed(u,4)%2?1:-1;
      line(ctx,"#b38ee5",2,u,sign*47,u+8,sign*32);
      line(ctx,"#dfbbff",1,u+8,sign*32,u+17,sign*39);
    }
  } else if (theme==="ice") {
    for(let u=left+8;u<right;u+=36) {
      const v=roadSeed(u,4)%62-31;
      line(ctx,"#d5f6ff",1,u,v,u+15,v-8);
      line(ctx,"#4d7798",1,u+15,v-8,u+19,v+2);
    }
  } else if(theme==="forest"||theme==="canal"||theme==="lava"||theme==="moon") {
    for(let u=left+10;u<right;u+=36) for(const sign of [-1,1]) {
      const v=sign*(half+1);
      if(theme==="forest") {fill(ctx,"#335a3e",u,v-5,11,12);fill(ctx,"#99bb62",u+1,v-5,7,5);}
      else if(theme==="canal") {fill(ctx,"#668a96",u,v-6,10,13);fill(ctx,"#d5dcca",u-2,v-6,14,4);}
      else if(theme==="lava") {line(ctx,"#f5aa64",2,u,v,u+13,v+sign*7);line(ctx,"#7c4439",2,u+13,v+sign*7,u+20,v);}
      else {poly(ctx,"#95bbed",[[u,v-8],[u+5,v],[u,v+8],[u-5,v]],"#445477",1);}
    }
  }
  for(const sign of [-1,1]) {
    if(theme==="bridge"||theme==="mine") {
      for(let u=left+8;u<right;u+=52) {
        fill(ctx,"#4a342f",u-3,sign*half-3,10,11);
        fill(ctx,"#c6a16c",u-2,sign*half-3,8,3);
      }
    }
  }
  ctx.restore();
  return true;
}

function terrainPreview(room,layout) {
  const tile=layout.terrain.find(t=>t.type==="cart");
  return {layout,terrainState:room.terrainState||{cart:tile?{x:tile.from,phase:"ready"}:null,water:{phase:"ready"}}};
}

const CONNECTION_PALETTES={
  mondstadt:["#4b713f","#64874c","#8ca15a","#adc87d","#657b58","#c2bb91"],
  liyue:["#777963","#96906a","#b0a26c","#cfc087","#695846","#a98c63"],
  inazuma:["#43495d","#5b627d","#777d9a","#9d98b0","#493c52","#a38aba"],
  sumeru:["#456b49","#698b53","#92a05c","#b6bd79","#3f5b45","#baad68"],
  fontaine:["#557c82","#7fa1a1","#a5b8ae","#c1d5c8","#52656b","#a8d9d6"],
  natlan:["#854e40","#a96846","#c98c53","#dca477","#754441","#e2b064"],
  nodkrai:["#47566e","#61728a","#8293a9","#a9bfce","#38455d","#b5c8d4"],
  snezhnaya:["#718da9","#91adbf","#b6ced6","#dbe9e9","#526f8f","#dbf6ff"]
};

function passageNoise(u,v,salt=0) {
  const n=Math.imul(u+1729,374761393)+Math.imul(v+313,668265263)+Math.imul(salt+17,1597334677);
  return ((Math.imul(n^(n>>>13),1274126177)^(n>>>16))>>>0)/4294967296;
}

function pixelRock(ctx,u,v,size,palette,seed) {
  const w=size,h=size*.58;
  poly(ctx,palette[4],[[u-w*.63,v-h*.13],[u-w*.37,v-h*.72],[u+w*.26,v-h*.8],
    [u+w*.60,v-h*.30],[u+w*.62,v+h*.42],[u-w*.40,v+h*.53]]);
  poly(ctx,palette[1],[[u-w*.52,v-h*.17],[u-w*.30,v-h*.61],[u+w*.22,v-h*.68],[u+w*.48,v-h*.25],
    [u+w*.18,v+h*.02],[u-w*.31,v+h*.15]]);
  fill(ctx,palette[2],u-w*.25,v-h*.55,w*.37,Math.max(2,h*.12));
  fill(ctx,palette[3],u-w*.12,v-h*.57,w*.17,Math.max(1,h*.09));
  if(seed>.52) fill(ctx,palette[5],u+w*.15,v+h*.12,w*.18,3);
}

function terrainNoise(u,v,size,salt) {
  const x=u/size,y=v/size,ix=Math.floor(x),iy=Math.floor(y);
  const smooth=n=>n*n*(3-2*n);
  const tx=smooth(x-ix),ty=smooth(y-iy);
  const a=passageNoise(ix,iy,salt)*(1-tx)+passageNoise(ix+1,iy,salt)*tx;
  const b=passageNoise(ix,iy+1,salt)*(1-tx)+passageNoise(ix+1,iy+1,salt)*tx;
  return a*(1-ty)+b*ty;
}

function drawConnectionGround(ctx,passage) {
  const theme=passageTheme(passage),start=roomExitDistance(passage.direction),end=start+PASSAGE_LENGTH;
  const palette=CONNECTION_PALETTES[passage.sourceRegion]||CONNECTION_PALETTES.mondstadt;
  const target=CONNECTION_PALETTES[passage.targetRegion]||palette;
  const sideMin=-FIELD.width,sideMax=FIELD.width;
  const water=theme==="bridge"||theme==="canal";
  const bands=water?["#204f64","#2d687d","#397e90","#599ca7"]:
    theme==="mine"?["#3d3336","#514248","#6b5150","#9a6d55"]:
    theme==="rift"?["#2b2c48","#45405e","#645176","#816598"]:
    theme==="ice"?["#7396b2","#91b5cd","#b0cddd","#d7e8eb"]:
    theme==="lava"?["#572c39","#8e413b","#d36641","#efad60"]:
    theme==="forest"?["#304d41","#496d4b","#739251","#a0b66a"]:
    theme==="moon"?["#3a4667","#54658b","#778dae","#b5c7eb"]:null;
  const edgeAt=v=>32+Math.round(Math.sin(v/70)*10+Math.sin(v/27)*5);
  const tile=4;
  fill(ctx,palette[0],start,sideMin,PASSAGE_LENGTH,sideMax-sideMin);
  for(let u=start;u<end;u+=tile) for(let v=sideMin;v<sideMax;v+=tile) {
    const position=u-start,edge=edgeAt(v),middle=position>edge&&position<PASSAGE_LENGTH-edge;
    const regionPalette=position<PASSAGE_LENGTH/2?palette:target;
    const colors=bands&&middle?bands:regionPalette;
    const large=terrainNoise(u,v,58,3),detail=terrainNoise(u,v,17,6);
    const value=large*.78+detail*.22;
    const shade=Math.min(3,Math.floor(value*4));
    fill(ctx,colors[shade],u,v,tile,tile);
  }
  // Irregular banks hold reeds and stone. The water has long ripple clusters
  // instead of evenly spaced rocks across the entire channel.
  if(bands) for(let v=sideMin;v<sideMax;v+=4) {
    const edge=edgeAt(v);
    for(const base of [start+edge,end-edge]) {
      const shore=water?"#557f7f":theme==="ice"?"#d0e0e7":theme==="rift"?"#8870a4":palette[2];
      fill(ctx,shore,base-3,v,6,4);
    }
  }
  for(let u=start+36;u<end-30;u+=27) for(let v=sideMin+15;v<sideMax;v+=47) {
    if(Math.abs(v)<PASSAGE_HALF_WIDTH+22) continue;
    const seed=passageNoise(u,v,19);
    const pu=u+Math.floor(seed*15),pv=v+Math.floor(passageNoise(u,v,20)*27);
    if(water) {
      if(seed>.4) {
        const length=13+Math.round(seed*28);
        line(ctx,"#64a0ac",1,pu,pv,pu,pv+length);
        if(seed>.71) line(ctx,"#95ccca",1,pu+3,pv+8,pu+3,pv+length-6);
      }
    } else if(theme==="ice") {
      if(seed>.72) {
        line(ctx,"#e9fbff",1,pu,pv,pu+9,pv+12);
        line(ctx,"#628ba9",1,pu+9,pv+12,pu+12,pv+23);
      }
    } else if(theme==="forest") {
      if(seed>.68) {
        const width=12+seed*14;
        shadow(ctx,pu,pv+9,width,6);
        poly(ctx,"#284d3c",[[pu-width,pv],[pu-width*.5,pv-13],[pu+width*.45,pv-15],[pu+width,pv],[pu+width*.5,pv+9],[pu-width*.6,pv+8]]);
        poly(ctx,"#659450",[[pu-width*.75,pv-2],[pu-width*.3,pv-12],[pu+width*.4,pv-13],[pu+width*.73,pv-3],[pu+3,pv+3]]);
        fill(ctx,"#b0ce77",pu-6,pv-11,8,3);
      }
    } else if(theme==="lava") {
      if(seed>.72) {
        line(ctx,"#632f35",5,pu,pv,pu+13,pv+16);
        line(ctx,"#f2a15b",2,pu,pv,pu+13,pv+16);
      }
    } else if(seed>.9) pixelRock(ctx,pu,pv,15+seed*23,palette,seed);
    else if(seed>.67) fill(ctx,palette[3],pu,pv,3,5);
  }
  for(let v=sideMin+30;v<sideMax-30;v+=61) {
    if(Math.abs(v)<PASSAGE_HALF_WIDTH+32) continue;
    const seed=passageNoise(v,30,5);
    for(const [u,colors] of [[start+19,palette],[end-19,target]]) {
      if(seed>.73) pixelRock(ctx,u,v+seed*12,13+seed*18,colors,seed);
      if(water&&seed>.45) for(let n=0;n<3;n++) {
        const offset=(n-1)*5;
        line(ctx,"#466344",2,u+offset,v,u+offset-5,v-11-n%2*4);
        fill(ctx,"#b5c97f",u+offset-5,v-11-n%2*4,3,3);
      }
    }
  }
  if(theme==="rift"||theme==="mine") for(const sign of [-1,1]) {
    const glow=theme==="rift"?"#bd90e9":"#dfa66a",dark=theme==="rift"?"#332743":"#49312c";
    let previous={x:start+37,y:sign*103};
    for(let u=start+55;u<end-22;u+=19) {
      const next={x:u,y:sign*(100+Math.floor(passageNoise(u,sign,18)*36))};
      line(ctx,dark,8,previous.x,previous.y,next.x,next.y);
      line(ctx,glow,2,previous.x,previous.y,next.x,next.y);
      previous=next;
    }
  }
}

// Blend the painted edges into the generated landscape using the adjacent
// scene's own pixels. The traversable bridge is drawn on top of these banks.
function blendConnectionEdges(ctx,source,target,gate) {
  const width=FIELD.width,height=FIELD.height,depth=30;
  const sx=source.width/width,sy=source.height/height;
  const tx=target.width/width,ty=target.height/height;
  ctx.save();
  for(let i=0;i<depth;i++) {
    ctx.globalAlpha=(1-i/depth)**2;
    if(gate.dx>0) {
      ctx.drawImage(source,(width-1-i)*sx,0,sx,height*sy,i,0,1,height);
      ctx.drawImage(target,i*tx,0,tx,height*ty,PASSAGE_LENGTH-1-i,0,1,height);
    } else if(gate.dx<0) {
      ctx.drawImage(source,i*sx,0,sx,height*sy,PASSAGE_LENGTH-1-i,0,1,height);
      ctx.drawImage(target,(width-1-i)*tx,0,tx,height*ty,i,0,1,height);
    } else if(gate.dy>0) {
      ctx.drawImage(source,0,(height-1-i)*sy,width*sx,sy,0,i,width,1);
      ctx.drawImage(target,0,i*ty,width*tx,ty,0,PASSAGE_LENGTH-1-i,width,1);
    } else {
      ctx.drawImage(source,0,i*sy,width*sx,sy,0,PASSAGE_LENGTH-1-i,width,1);
      ctx.drawImage(target,0,(height-1-i)*ty,width*tx,ty,0,i,width,1);
    }
  }
  ctx.restore();
}

const passageFrames = new WeakMap();

function preparePassageFrames(passage, sourceFrame) {
  const targetLayout = passage.targetLayout;
  const targetImage = regionalSceneImage(targetLayout);
  const sourceImage = regionalSceneImage(LAYOUTS[passage.sourceRoom.layout]);
  const signature = `${sourceImage?.naturalWidth || 0}:${targetImage?.naturalWidth || 0}`;
  const existing = passageFrames.get(passage);
  if (existing?.signature === signature) return existing;
  const target = document.createElement("canvas");
  const targetScale = 2;
  target.width = FIELD.width * targetScale; target.height = FIELD.height * targetScale;
  const targetCtx = target.getContext("2d");
  targetCtx.setTransform(targetScale, 0, 0, targetScale, 0, 0);
  targetCtx.imageSmoothingEnabled = true;
  targetCtx.imageSmoothingQuality = "high";
  paintRoom(targetCtx, passage.targetRegion, targetLayout, passage.targetRoom.layout);
  drawCampDecoration(targetCtx,targetLayout,passage.targetRegion);
  const gap = document.createElement("canvas");
  gap.width = passage.gate.dx ? PASSAGE_LENGTH : FIELD.width;
  gap.height = passage.gate.dy ? PASSAGE_LENGTH : FIELD.height;
  const g = gap.getContext("2d");
  g.imageSmoothingEnabled = false;
  const {gate}=passage;
  const gapX=gate.dx>0?FIELD.width:gate.dx<0?-PASSAGE_LENGTH:0;
  const gapY=gate.dy>0?FIELD.height:gate.dy<0?-PASSAGE_LENGTH:0;
  g.save();
  g.translate(gate.x-gapX,gate.y-gapY);
  g.rotate(Math.atan2(gate.dy,gate.dx));
  drawConnectionGround(g,passage);
  g.restore();
  blendConnectionEdges(g,sourceFrame,target,gate);
  const result = {target, gap, signature};
  passageFrames.set(passage, result);
  return result;
}

function drawPassageFrame(ctx, run, sourceFrame, reducedMotion, input) {
  const passage = run.passage;
  const {gate, offset, direction} = passage;
  const frames = preparePassageFrames(passage, sourceFrame);
  const progress = passageProgress(passage);
  const cameraX = Math.round(offset.x * progress), cameraY = Math.round(offset.y * progress);
  run.burstView = {x: -cameraX, y: -cameraY, scale: 1};
  run.burstCutVisible = false;
  ctx.save();
  ctx.translate(-cameraX, -cameraY);
  ctx.drawImage(sourceFrame, 0, 0, FIELD.width, FIELD.height);
  const gapX = gate.dx > 0 ? FIELD.width : gate.dx < 0 ? -PASSAGE_LENGTH : 0;
  const gapY = gate.dy > 0 ? FIELD.height : gate.dy < 0 ? -PASSAGE_LENGTH : 0;
  ctx.drawImage(frames.gap, gapX, gapY);
  ctx.drawImage(frames.target, offset.x, offset.y, FIELD.width, FIELD.height);
  drawSceneExits(ctx, run, passage.sourceRoom, passage.sourceIndex, direction, false);
  drawRegionalTerrain(ctx,run,run.time,reducedMotion);
  for (const fixture of roomFixtures(run)) drawFixture(ctx, fixture, run.time, reducedMotion);
  drawLoot(ctx, passage.sourceRoom.drops, run.time, reducedMotion);
  ctx.save();
  ctx.translate(offset.x, offset.y);
  drawSceneExits(ctx, run, passage.targetRoom, passage.targetIndex, gate.opposite, false);
  drawRegionalTerrain(ctx,terrainPreview(passage.targetRoom,passage.targetLayout),run.time,reducedMotion);
  ctx.restore();
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.rotate(Math.atan2(gate.dy, gate.dx));
  const start = roomExitDistance(direction);
  const middle = start + PASSAGE_LENGTH / 2;
  const sourceSurface = passageSurface(passage.sourceRoom), targetSurface = passageSurface(passage.targetRoom);
  if (drawThemedConnection(ctx,passage,start,sourceSurface,targetSurface,reducedMotion?0:run.time)) {
    // The themed span already includes both material thresholds.
  } else if (sourceSurface !== targetSurface && sourceSurface.kind === targetSurface.kind) {
    const blendStart = middle - 64;
    drawRoadSection(ctx, start, blendStart, sourceSurface);
    for (let segment = 0; segment < 8; segment++) {
      const section = mixRoadSurface(sourceSurface, targetSurface, (segment + .5) / 8);
      drawRoadSection(ctx, blendStart + 16 * segment, blendStart + 16 * (segment + 1), section);
    }
    drawRoadSection(ctx, middle + 64, start + PASSAGE_LENGTH, targetSurface);
  } else {
    drawRoadSection(ctx, start, middle, sourceSurface);
    drawRoadSection(ctx, middle, start + PASSAGE_LENGTH, targetSurface);
    if (sourceSurface.kind !== targetSurface.kind) {
      // A narrow threshold secures the join between different kinds of paving.
      fill(ctx, sourceSurface.dark, middle - 5, -PASSAGE_HALF_WIDTH, 10, PASSAGE_HALF_WIDTH * 2);
      fill(ctx, targetSurface.light, middle - 2, -PASSAGE_HALF_WIDTH, 4, PASSAGE_HALF_WIDTH * 2);
    }
  }
  ctx.restore();
  if (run.partner && run.partner.y <= run.player.y) drawPartner(ctx, run, reducedMotion);
  drawPlayer(ctx, run.player, run.time, reducedMotion);
  if (run.partner && run.partner.y > run.player.y) drawPartner(ctx, run, reducedMotion);
  ctx.restore();
  if (input.joystick) {
    const {x, y, tipX, tipY} = input.joystick;
    circle(ctx, x, y, 48, "#0d192ba0", "#91d5ed99", 2);
    circle(ctx, tipX, tipY, 17, "#91d5ed80");
  }
}
