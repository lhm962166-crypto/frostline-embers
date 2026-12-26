"use strict";

const PARTNER_FX_PALETTES = {
  火: ["#ffaa58", "#fff0a8", "#e84d32"], 水: ["#55c9ff", "#d6f9ff", "#2d91df"],
  草: ["#9ce665", "#f0ffb8", "#58ad55"], 雷: ["#c28fff", "#f9dcff", "#8457df"],
  岩: ["#ffc66f", "#fff2c5", "#dc903e"], 冰: ["#93e7ff", "#f2ffff", "#65aef0"],
  风: ["#6de6c6", "#d8fff0", "#45ab9d"]
};

function emitPartnerFx(run, phase, x, y, options = {}) {
  const {entry} = run.partner;
  const seed = Number(entry.id.slice(1)) * 0.47;
  effect(run, "partner-fx", x, y, partnerColor(entry), {phase, partnerId: entry.id, element: entry.element, role: entry.role,
    motif: PARTNER_BURST_MOTIFS[entry.id], seed, burst: false, radius: 30, pulse: 0, ...options});
}

function partnerArc(ctx, x, y, radius, tilt, start, sweep, color, width) {
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * tilt, 0, start, start + sweep);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawPartnerGlyph(ctx, element, x, y, size, angle, palette) {
  const [color, light, shade] = palette;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  switch (element) {
    case "火":
      poly(ctx, color, [[0,-1.2],[.28,-.37],[.75,-.64],[.63,.52],[0,.91],[-.65,.55],[-.69,.08],[-.28,.28]]);
      poly(ctx, light, [[0,-.23],[.39,.36],[.18,.64],[-.26,.59],[-.32,.31]]);
      break;
    case "水":
      poly(ctx, shade, [[0,-1.04],[.64,-.12],[.71,.39],[.35,.82],[-.32,.85],[-.7,.42],[-.58,-.17]]);
      partnerArc(ctx, 0, .25, .58, .7, .06, 2.82, color, .18);
      poly(ctx, light, [[-.24,-.44],[-.01,-.53],[-.1,-.11],[-.39,.12]]);
      break;
    case "草":
      poly(ctx, color, [[.71,-.88],[.54,.05],[.11,.61],[-.6,.71],[-.62,.11],[-.3,-.42]]);
      line(ctx, light, .14, -.72, .85, .42, -.54);
      break;
    case "雷":
      poly(ctx, color, [[.04,-1.02],[.75,-1.02],[.28,-.23],[.71,-.23],[-.36,1.04],[-.09,.17],[-.65,.17]]);
      poly(ctx, light, [[.18,-.79],[.38,-.79],[-.14,-.01],[-.32,-.01]]);
      break;
    case "岩":
      poly(ctx, shade, [[0,-1],[.82,-.44],[.82,.41],[0,.96],[-.82,.41],[-.82,-.44]]);
      poly(ctx, color, [[0,-1],[.82,-.44],[0,.08],[-.82,-.44]]);
      line(ctx, light, .14, -.63, -.4, 0, -.78);
      break;
    case "冰":
      for (let arm = 0; arm < 6; arm++) {
        ctx.rotate(Math.PI / 3);
        line(ctx, color, .13, 0, 0, 0, -.96);
        line(ctx, light, .13, 0, -.55, -.25, -.74);
        line(ctx, light, .13, 0, -.55, .25, -.74);
      }
      break;
    case "风":
      partnerArc(ctx, 0, -.07, .92, .55, -.92, 4.4, color, .2);
      partnerArc(ctx, .17, .07, .55, .54, -.86, 3.65, light, .15);
      break;
  }
  ctx.restore();
}

function drawPartnerRoleMark(ctx, role, x, y, size, color) {
  if (role === "治疗") {
    fill(ctx, color, x - size * .13, y - size * .47, size * .26, size * .94);
    fill(ctx, color, x - size * .47, y - size * .13, size * .94, size * .26);
  } else if (role === "护盾") {
    poly(ctx, null, [[x,y-size*.52],[x+size*.52,y-size*.28],[x+size*.37,y+size*.3],
      [x,y+size*.63],[x-size*.37,y+size*.3],[x-size*.52,y-size*.28]], color, 1.8);
  } else if (role === "辅助") {
    poly(ctx, null, [[x,y-size*.55],[x+size*.47,y],[x,y+size*.55],[x-size*.47,y]], color, 1.7);
  } else {
    line(ctx, color, 2, x - size*.55, y + size*.47, x + size*.54, y - size*.46);
    line(ctx, color, 1.3, x - size*.53, y - size*.19, x + size*.37, y + size*.21);
  }
}

function drawPartnerSignatureSummon(ctx, id, x, y, radius, time, color, light, reducedMotion) {
  if (!id) return;
  const bob = reducedMotion ? 0 : Math.sin(time * 4.5) * 3;
  ctx.save();
  if (id === "A034") {
    // 芙宁娜：沙龙三小只（乌瑟勋爵海马 + 海薇玛夫人章鱼 + 谢贝蕾妲小姐螃蟹）
    for (let i = 0; i < 3; i++) {
      const a = time * 1.4 + i * TAU / 3;
      const sx = x + Math.cos(a) * Math.min(44, radius * .62), sy = y + Math.sin(a) * Math.min(28, radius * .42) + bob;
      glow(ctx, "#58d4ff66", sx, sy, 14);
      circle(ctx, sx, sy, 7.5, i === 0 ? "#4ab8ff" : i === 1 ? "#7ce4ff" : "#559eff", "#182848", 1.6);
      fill(ctx, "#ffe28a", Math.round(sx - 3), Math.round(sy - 9), 6, 3);
      fill(ctx, "#ffffff", Math.round(sx - 2), Math.round(sy - 2), 2, 2);
      fill(ctx, "#ffffff", Math.round(sx + 1), Math.round(sy - 2), 2, 2);
    }
  } else if (id === "A066") {
    // 钟离：共鸣岩脊石柱
    poly(ctx, "#3b2c20", [[x-11,y+8],[x-8,y-34],[x+8,y-34],[x+11,y+8]], "#17110d", 2);
    poly(ctx, "#d8a852", [[x-7,y+4],[x-5,y-30],[x+5,y-30],[x+7,y+4]], "#6b4720", 1.2);
    line(ctx, "#fff2bd", 2, x, y - 28, x, y + 2);
    circle(ctx, x, y + 4, 18 + (reducedMotion ? 0 : (time * 28) % 24), null, "#ffd478aa", 1.8);
  } else if (id === "A079") {
    // 菲谢尔：振翅奥兹雷鸦
    const oy = y - 22 + bob;
    const flap = reducedMotion ? 0 : Math.sin(time * 12) * 5;
    glow(ctx, "#b878ff77", x, oy, 18);
    poly(ctx, "#2c1b4a", [[x-18,oy-4+flap],[x-6,oy-8],[x+6,oy-8],[x+18,oy-4+flap],[x+10,oy+5],[x-10,oy+5]], "#d8a8ff", 1.6);
    circle(ctx, x, oy - 3, 5, "#42276e", "#f4d8ff", 1.2);
    fill(ctx, "#ffe082", Math.round(x - 1), Math.round(oy - 2), 3, 2);
  } else if (id === "A077") {
    // 香菱：喷火锅巴
    const gy = y - 6 + bob * .4;
    circle(ctx, x, gy, 9.5, "#d88a48", "#2b1710", 1.8);
    circle(ctx, x - 6, gy - 8, 3.5, "#8c4a24", "#2b1710", 1.2);
    circle(ctx, x + 6, gy - 8, 3.5, "#8c4a24", "#2b1710", 1.2);
    fill(ctx, "#fff2d0", Math.round(x - 5), Math.round(gy - 2), 10, 6);
    poly(ctx, "#ff6830cc", [[x+8,gy],[x+22,gy-6],[x+26,gy],[x+22,gy+6]], "#ffe28a", 1.2);
  } else if (id === "A053") {
    // 八重神子：3株落雷杀生樱
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 - Math.PI / 2;
      const sx = x + Math.cos(a) * Math.min(38, radius * .55), sy = y + Math.sin(a) * Math.min(24, radius * .38);
      poly(ctx, "#f4a4d4", [[sx,sy-16],[sx+7,sy-4],[sx+4,sy+6],[sx-4,sy+6],[sx-7,sy-4]], "#4a1b3d", 1.5);
      fill(ctx, "#fff2fa", Math.round(sx - 2), Math.round(sy - 10), 4, 4);
    }
  } else if (id === "A059") {
    // 珊瑚宫心海：漂浮化海月水母
    const jy = y - 16 + bob;
    glow(ctx, "#66dcff77", x, jy, 20);
    ctx.beginPath(); ctx.arc(x, jy, 11, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = "#8ceeffcc"; ctx.fill(); ctx.strokeStyle = "#225882"; ctx.lineWidth = 1.6; ctx.stroke();
    for (let i = -1; i <= 1; i++) line(ctx, "#d8fbff", 1.6, x + i * 5, jy, x + i * 6 + Math.sin(time * 6 + i) * 2, jy + 11);
  } else if (id === "A017") {
    // 伊涅芙：悬浮机械人偶「薇尔琪塔」
    const vy = y - 18 + bob;
    poly(ctx, "#e8edf5", [[x-8,vy-8],[x+8,vy-8],[x+10,vy+8],[x-10,vy+8]], "#2c2242", 1.8);
    fill(ctx, "#c28fff", Math.round(x - 6), Math.round(vy - 4), 12, 4);
    glow(ctx, "#c28fff77", x, vy, 14);
  } else if (id === "A016") {
    // 爱诺：喷水「鸭鸭」机关
    const dy = y - 8 + bob * .6;
    circle(ctx, x, dy, 9, "#ffe066", "#2b2218", 1.6);
    fill(ctx, "#ff8b3d", Math.round(x + 7), Math.round(dy - 2), 6, 4);
    circle(ctx, x + 2, dy - 3, 1.8, "#1b1622");
    glow(ctx, "#6be2ff77", x + 15, dy, 9);
  } else if (id === "A023") {
    // 茜特菈莉：浮空黑曜石灵偶「伊兹帕帕」
    const iy = y - 22 + bob;
    poly(ctx, "#46356b", [[x-12,iy-7],[x+12,iy-7],[x+10,iy+7],[x-10,iy+7]], "#9ef2ff", 1.8);
    fill(ctx, "#ffe082", Math.round(x - 5), Math.round(iy - 2), 3, 3);
    fill(ctx, "#ffe082", Math.round(x + 2), Math.round(iy - 2), 3, 3);
  } else if (id === "A031") {
    // 千织：双刀「袖」人偶
    const ty = y - 10 + bob * .5;
    poly(ctx, "#e6a84c", [[x-8,ty-10],[x+8,ty-10],[x+10,ty+8],[x-10,ty+8]], "#2b1c12", 1.6);
    line(ctx, "#fff4d0", 2, x - 14, ty - 2, x + 14, ty - 6);
  } else if (id === "A029") {
    // 艾梅莉埃：「柔灯之匣」翡翠香水灯盏
    const ly = y - 14 + bob * .6;
    poly(ctx, "#7cf28a", [[x,ly-13],[x+9,ly],[x,ly+11],[x-9,ly]], "#1f3d26", 1.8);
    fill(ctx, "#ffe28a", Math.round(x - 4), Math.round(ly - 15), 8, 4);
  } else if (id === "A028") {
    // 卡齐娜：「冲天转转」旋转岩钻陀螺
    const spin = reducedMotion ? 0 : time * 10;
    ctx.save(); ctx.translate(x, y - 6 + bob * .5); ctx.rotate(spin);
    poly(ctx, "#f0b84c", [[0,-12],[11,0],[0,12],[-11,0]], "#2c1e12", 1.8);
    circle(ctx, 0, 0, 4, "#fff2c6", "#5c3b14", 1.2);
    ctx.restore();
  } else if (id === "A026") {
    // 希诺宁：黄金采样音浪环
    for (let i = 0; i < 6; i++) {
      const bx = x - 18 + i * 7;
      const bh = 6 + Math.abs(Math.sin(time * 9 + i)) * 12;
      fill(ctx, i % 2 ? "#ffe078" : "#ff9b42", bx, y - bh, 4, bh);
    }
  } else if (id === "A070") {
    // 阿贝多：阳华岩花台
    circle(ctx, x, y, 18, "#ffd47033", "#ffe494", 2);
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + time * .8;
      poly(ctx, "#ffe494", [[x+Math.cos(a)*16,y+Math.sin(a)*16],[x+Math.cos(a+.3)*8,y+Math.sin(a+.3)*8],[x+Math.cos(a-.3)*8,y+Math.sin(a-.3)*8]], "#4a3214", 1);
    }
  } else if (id === "A038") {
    // 绮良良：急件猫箱
    const ky = y - 10 + bob * .4;
    fill(ctx, "#58a862", Math.round(x - 10), Math.round(ky - 8), 20, 16);
    poly(ctx, "#58a862", [[x-10,ky-8],[x-6,ky-14],[x-2,ky-8]], "#1c3820", 1.2);
    poly(ctx, "#58a862", [[x+2,ky-8],[x+6,ky-14],[x+10,ky-8]], "#1c3820", 1.2);
    fill(ctx, "#fff6d8", Math.round(x - 5), Math.round(ky - 3), 10, 6);
  } else if (id === "A011") {
    // 哥伦比娅：月光六翼水环
    for (const s of [-1, 1]) {
      poly(ctx, "#a8dcff77", [[x+s*5,y-14],[x+s*22,y-24+bob],[x+s*18,y-8+bob],[x+s*6,y-6]], "#e8f6ff", 1.4);
    }
    circle(ctx, x, y - 12 + bob, 8, "#d8f0ff44", "#ffffff", 1.5);
  } else if (id === "A013") {
    // 杜林：炽焰古龙双翼与龙火珠
    for (const s of [-1, 1]) {
      poly(ctx, "#ff5c3888", [[x+s*6,y-12],[x+s*24,y-26+bob],[x+s*20,y-6],[x+s*8,y-4]], "#ffe082", 1.5);
    }
    glow(ctx, "#ff783888", x, y - 14 + bob, 14);
    circle(ctx, x, y - 14 + bob, 6, "#ffe494", "#ff4a28", 1.6);
  } else if (id === "A037") {
    // 琳妮特：惊奇猫猫盒
    const ly = y - 10 + bob * .5;
    fill(ctx, "#3d2e5c", Math.round(x - 10), Math.round(ly - 8), 20, 16);
    poly(ctx, "#7be8d0", [[x-8,ly-8],[x-5,ly-15],[x-1,ly-8]], "#1a1428", 1.2);
    poly(ctx, "#7be8d0", [[x+1,ly-8],[x+5,ly-15],[x+8,ly-8]], "#1a1428", 1.2);
    fill(ctx, "#ffe28a", Math.round(x - 4), Math.round(ly - 2), 8, 4);
  } else if (id === "A039") {
    // 白术：环绕治愈白蛇「长生」
    for (let i = 0; i < 5; i++) {
      const a = time * 2.8 + i * .5;
      circle(ctx, x + Math.cos(a) * 18, y - 12 + Math.sin(a) * 9, 3.5 - i * .3, "#f8fff8", "#489958", 1.1);
    }
  } else if (id === "A042") {
    // 瑶瑶：投掷白玉萝卜的「月桂」兔
    const yy = y - 8 + Math.abs(bob);
    circle(ctx, x, yy, 8, "#fff2d8", "#6e4c2e", 1.5);
    fill(ctx, "#fff2d8", Math.round(x - 5), Math.round(yy - 14), 3, 7);
    fill(ctx, "#fff2d8", Math.round(x + 2), Math.round(yy - 14), 3, 7);
    fill(ctx, "#8ef06c", Math.round(x + 6), Math.round(yy - 3), 5, 4);
  } else if (id === "A044") {
    // 纳西妲：摩耶之殿翠绿穹顶纹路
    circle(ctx, x, y, Math.min(48, radius * .72), "#68e86c1c", "#a8ff9e", 2);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + time * .4;
      line(ctx, "#c8ffb8aa", 1.4, x, y, x + Math.cos(a) * Math.min(46, radius * .68), y + Math.sin(a) * Math.min(46, radius * .68));
    }
  } else if (id === "A051") {
    // 夜兰：悬浮「玄掷玲珑骰」
    const dy = y - 22 + bob;
    glow(ctx, "#46c8ff88", x, dy, 15);
    poly(ctx, "#2e88e8", [[x,dy-10],[x+10,dy],[x,dy+10],[x-10,dy]], "#d8fbff", 1.8);
    fill(ctx, "#ffffff", Math.round(x - 2), Math.round(dy - 2), 4, 4);
  } else if (id === "A054") {
    // 申鹤：冰晶「箓灵」虚影
    const sy = y - 16 + bob;
    poly(ctx, "#a8eeff77", [[x,sy-16],[x+10,sy],[x+6,sy+14],[x-6,sy+14],[x-10,sy]], "#e8fbff", 1.6);
  } else if (id === "A063") {
    // 枫原万叶：漫天红枫飘旋领域
    for (let i = 0; i < 6; i++) {
      const a = time * 1.6 + i * TAU / 6;
      const mx = x + Math.cos(a) * Math.min(42, radius * .64), my = y + Math.sin(a) * Math.min(28, radius * .44);
      poly(ctx, i % 2 ? "#ff683b" : "#ffaa52", [[mx,my-4],[mx+4,my],[mx,my+4],[mx-4,my]], null);
    }
  } else if (id === "A064") {
    // 罗莎莉亚：插地脉冲冰枪
    line(ctx, "#1b2842", 6, x, y + 6, x, y - 34);
    line(ctx, "#9eeeff", 3, x, y + 4, x, y - 32);
    poly(ctx, "#e8fbff", [[x,y-38],[x+5,y-28],[x-5,y-28]], "#1b2842", 1.2);
  } else if (id === "A067") {
    // 迪奥娜：猫爪冻冻冰晶
    const dy = y - 14 + bob;
    circle(ctx, x, dy, 8, "#9eeeff66", "#e8fbff", 1.6);
    for (const [ox, oy] of [[-7,-6],[0,-9],[7,-6]]) circle(ctx, x + ox, dy + oy, 3, "#d8fbff", "#3b88b8", 1);
  } else if (id === "A071") {
    // 莫娜：水中幻愿星象水偶
    const my = y - 14 + bob;
    glow(ctx, "#4cc4ff77", x, my, 18);
    circle(ctx, x, my, 10, "#2c4c9e88", "#9eeeff", 1.8);
    poly(ctx, "#ffe896", [[x,my-7],[x+2,my-2],[x+7,my],[x+2,my+2],[x,my+7],[x-2,my+2],[x-7,my],[x-2,my-2]], null);
  } else if (id === "A074") {
    // 温迪：暴风之眼旋转风洞
    for (let i = 0; i < 3; i++) {
      const a = time * 4.5 + i * TAU / 3;
      partnerArc(ctx, x, y - 10, 12 + i * 8, .72, a, Math.PI * 1.2, i === 0 ? "#e8fff8" : "#6ee8c8", 2.2);
    }
  } else if (id === "A075") {
    // 安柏：蹦跳兔兔伯爵
    const ay = y - 8 + Math.abs(bob) * 1.4;
    circle(ctx, x, ay, 8.5, "#e84a3c", "#2e1214", 1.6);
    fill(ctx, "#e84a3c", Math.round(x - 5), Math.round(ay - 15), 3, 8);
    fill(ctx, "#e84a3c", Math.round(x + 2), Math.round(ay - 15), 3, 8);
    fill(ctx, "#ffe28a", Math.round(x - 4), Math.round(ay - 2), 8, 4);
  } else if (id === "A078") {
    // 北斗：雷兽之盾紫电双龙
    for (let i = 0; i < 2; i++) {
      const a = time * 3.2 + i * Math.PI;
      partnerArc(ctx, x, y - 8, 22, .68, a, Math.PI * .95, i ? "#f6d8ff" : "#b878ff", 2.8);
    }
  } else if (id === "A080") {
    // 班尼特：美妙旅程火焰点赞圈
    circle(ctx, x, y, Math.min(44, radius * .68), "#ff6b3828", "#ff9e4a", 2.4);
    fill(ctx, "#ffe694", Math.round(x - 4), Math.round(y - 3), 8, 7);
    fill(ctx, "#ffe694", Math.round(x - 2), Math.round(y - 10), 4, 7);
  } else if (id === "A084") {
    // 行秋：3把环绕悬浮「雨帘剑」
    for (let i = 0; i < 3; i++) {
      const a = time * 2.6 + i * TAU / 3;
      const sx = x + Math.cos(a) * 20, sy = y - 12 + Math.sin(a) * 10;
      line(ctx, "#183052", 4.5, sx, sy - 9, sx, sy + 7);
      line(ctx, "#7ee8ff", 2.2, sx, sy - 8, sx, sy + 6);
    }
  }
  ctx.restore();
}

function drawPartnerEffect(ctx, item, reducedMotion) {
  if (item.phase === "omen" || item.phase === "burst-travel") {
    drawPartnerBurstTravel(ctx, item, reducedMotion);
    return;
  }
  if (item.burst && (item.phase === "impact" || item.phase === "spark")) {
    drawPartnerBurstImpact(ctx, item, reducedMotion);
    return;
  }
  if (item.phase !== "zone") return;
  const t = clamp(item.age / item.life, 0, 1);
  const [color, light] = PARTNER_FX_PALETTES[item.element];
  const {x, y, radius} = item;
  ctx.save();
  ctx.globalAlpha *= 0.56 * (1 - t * 0.55);
  circle(ctx, x, y, radius, color + "18", null, 0);
  partnerArc(ctx, x, y, radius, 1, 0, TAU, color, 2.4);
  partnerArc(ctx, x, y, radius - 8, 1, item.seed + (reducedMotion ? 0 : t * 1.4), Math.PI * 1.25, light, 1.5);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + item.seed;
    drawCastSymbol(ctx, item.motif, x + Math.cos(a) * radius, y + Math.sin(a) * radius, 6.5, color, a);
  }
  ctx.restore();
  drawPartnerSignatureSummon(ctx, item.partnerId, x, y, radius, performance.now() * 0.001, color, light, reducedMotion);
}

function drawPartnerWard(ctx, run, reducedMotion) {
  const {entry, shieldUntil, shieldBurst} = run.partner;
  const {x, y} = run.player;
  const palette = PARTNER_FX_PALETTES[entry.element];
  const phase = reducedMotion ? 0 : run.time * .72;
  const radius = shieldBurst ? 39 : 32;
  const fade = Math.min(1, (shieldUntil - run.time) * 3);
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha = .56 * fade;
  partnerArc(ctx, x, y - 11, radius, .91, phase, Math.PI * 1.7, palette[0], shieldBurst ? 3 : 2);
  if (shieldBurst) partnerArc(ctx, x, y - 11, radius - 6, .91, -phase, Math.PI * 1.31, palette[1], 1.3);
  if (shieldBurst) drawCastSymbol(ctx, PARTNER_BURST_MOTIFS[entry.id], x, y - radius - 14, 8, palette[0]);
  const style = run.partner.skillWard;
  if (!shieldBurst && style) {
    const count = Math.min(5,style.count);
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count + phase * (style.path === "guard" ? 0.23 : 1);
      drawCastSymbol(ctx,style.accent,x+Math.cos(a)*radius,y-11+Math.sin(a)*radius*.91,5.6,palette[0],a);
    }
  } else {
    for (let i = 0; i < (shieldBurst ? 5 : 3); i++) {
      const a = i * (shieldBurst ? TAU / 5 : TAU / 3) + phase;
      drawPartnerGlyph(ctx, entry.element, x + Math.cos(a) * radius, y - 11 + Math.sin(a) * radius * .91,
        shieldBurst ? 5.5 : 4.5, a, palette);
    }
  }
  ctx.restore();
  if (["A066", "A023", "A038", "A067", "A078", "A084"].includes(entry.id)) {
    drawPartnerSignatureSummon(ctx, entry.id, x + 24, y - 6, radius, run.time, palette[0], palette[1], reducedMotion);
  }
}

function effectOnGround(item) {
  return (item.name === "partner-fx" && item.phase === "zone") || castVisualOnGround(item);
}
