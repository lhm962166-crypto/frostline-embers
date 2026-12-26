"use strict";

function skillPresentation(plan, look) {
  if (!plan) return null;
  const [cue, path, mark, count, key] = plan;
  return {cue, path, mark, count, motif: key || look?.[0] || "star", accent: key || look?.[2] || "star"};
}

function rosterSkillPresentation(player, variant, look) {
  const id = player.appearance?.slice(0, 2);
  return skillPresentation(FOLLOW_SKILL_DIRECTION[id]?.[variant] || MAIN_SKILL_DIRECTION[id], look);
}

function partnerSkillPresentation(entry) {
  return skillPresentation(PARTNER_SKILL_DIRECTION[entry.id]);
}

function partnerSkillPose(partner, time, reducedMotion) {
  const motion = partner.skillMotion;
  if (!motion || time >= motion.end) return null;
  const {profile, start, impact, angle} = motion;
  const side = Math.cos(angle) < 0 ? -1 : 1;
  const t = clamp((time - start) / (impact - start), 0, 1);
  const recovery = motionPhase((time - impact) / (motion.end - impact));
  const pose = burstActingPose(profile.cue, t, recovery, side, reducedMotion);
  const envelope = motionPhase(t * 3) * (1 - recovery);
  const reach = motionPhase((t - 0.71) / 0.29);
  return {x: pose.x * envelope, lift: Math.max(0, pose.lift * envelope), tilt: pose.tilt * envelope,
    facing: side, gripX: (8 * side + (pose.gripX - 8 * side + reach * 7 * side) * envelope),
    gripY: -24 + (pose.gripY + 24 - reach * 1.5) * envelope, envelope};
}

function partnerSkillHand(partner, pose) {
  return {x: partner.x + (pose?.x || 0) + (pose?.gripX ?? partner.facing * 10),
    y: partner.y + 8 - (pose?.lift || 0) + (pose?.gripY ?? -24)};
}

function drawPartnerSkillArm(ctx, partner, pose, color) {
  if (!pose || pose.envelope < 0.09) return;
  const shoulder = {x: partner.x + pose.x + pose.facing * 6, y: partner.y - pose.lift - 18};
  const hand = partnerSkillHand(partner, pose);
  const angle = Math.atan2(hand.y - shoulder.y, hand.x - shoulder.x);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, pose.envelope * 2);
  // Subtle elemental skill ring under the partner when casting.
  ctx.save();
  ctx.globalAlpha *= 0.45;
  circle(ctx, partner.x + pose.x, partner.y + 6, 19 + pose.envelope * 7, null, color, 2);
  ctx.restore();
  drawWeaponArm(ctx, shoulder, hand, -pose.facing, color + "cc");
  // Render the partner's actual equipped weapon sprite in hand during skills.
  const weapon = partner.weapon || (partner.entry?.weaponId ? WEAPONS[partner.entry.weaponId] : null);
  if (weapon?.kind) {
    ctx.save();
    ctx.translate(Math.round(hand.x), Math.round(hand.y));
    ctx.rotate(angle + (weapon.kind === "bow" ? 0 : Math.PI / 4));
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    drawArsenalSprite(ctx, weapon, -13, -13, 26);
    ctx.restore();
  } else {
    // Elemental casting orb fallback when no weapon sprite is attached.
    circle(ctx, hand.x + pose.facing * 4, hand.y - 2, 4.5 + pose.envelope * 2.5, color, "#fff8e6", 1.2);
  }
  drawArsenalGrip(ctx, hand);
  ctx.restore();
}

const SKILL_TRACKS = {
  cleave: [13, 0, 19], bounce: [0, 27, 8], spiral: [14, 12, 10], stamp: [0, 25, 3],
  nock: [0, 1, 27], flip: [4, 11, 20], pounce: [0, 27, 17], lunge: [2, 3, 25],
  roll: [9, 3, 27], cross: [16, 5, 22], blink: [0, 2, 12], down: [0, 35, 12],
  skim: [11, 2, 23], arc: [5, 27, 16], prism: [13, 9, 20], scan: [4, 0, 32],
  tether: [0, 4, 31], orbit: [17, 12, 15], relay: [5, 3, 24], backstep: [15, 8, 17],
  guard: [12, 6, 12], fan: [21, 8, 20], hover: [9, 19, 16]
};

function skillPathPoint(path, from, to, t, lane = 0, reducedMotion = false, liftScale = 1) {
  const [bend, height] = SKILL_TRACKS[path];
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const arch = Math.sin(t * Math.PI);
  const u = path === "blink" ? motionPhase(t) : path === "down" || path === "stamp" ? 1 - (1 - t) ** 2 : t;
  const shift = lane * bend * arch;
  const wave = ["spiral","orbit","skim","roll"].includes(path) ? Math.sin(t*TAU + lane) * bend * arch : 0;
  const lift = path === "bounce" ? Math.abs(Math.sin(t * TAU)) * height : height * arch;
  const rise = reducedMotion ? lift * 0.45 : lift;
  return {
    x: from.x + (to.x - from.x) * u - Math.sin(angle) * (shift + wave),
    y: from.y + (to.y - from.y) * u + Math.cos(angle) * (shift + wave) - rise * liftScale
  };
}

function drawSkillTrail(ctx, profile, from, to, progress, color, reducedMotion) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const lanes = ["fan","cross","prism"].includes(profile.path) ? [-1,0,1] : [0];
  const samples = reducedMotion ? 2 : 5;
  ctx.save();
  for (const lane of lanes) {
    for (let i = samples - 1; i >= 0; i--) {
      const q = clamp(progress - i * 0.066, 0, 1);
      if (i > 0 && q === 0) continue;
      const p = skillPathPoint(profile.path, from, to, q, lane, reducedMotion);
      const last = skillPathPoint(profile.path, from, to, Math.max(0, q - 0.079), lane, reducedMotion);
      ctx.globalAlpha = Math.max(0.16, (1 - i * 0.17) * (lane === 0 ? 0.96 : 0.60));
      if (profile.path === "tether") line(ctx, color, 1.25, from.x, from.y, p.x, p.y);
      else if (profile.path !== "blink" || i % 2 === 0) {
        line(ctx, i === 0 ? "#fff1d4" : color, i === 0 ? 2.5 : 1.2, last.x,last.y,p.x,p.y);
      }
      if (i === 0 || (i % 2 === 0 && profile.path !== "tether")) {
        const roll = ["roll","flip","bounce"].includes(profile.path) && !reducedMotion ? q*TAU : 0;
        drawCastSymbol(ctx, i === 0 ? profile.motif : profile.accent, p.x, p.y, i === 0 ? 7.7 : 3.8,
          color, angle + roll);
      }
    }
  }
  ctx.restore();
}

function drawSkillPrepare(ctx, profile, center, color, angle, t, radius = 22, reducedMotion = false) {
  const {cue, path, motif, count} = profile;
  const progress = motionPhase(t);
  const [bend, height, reach] = SKILL_TRACKS[path];
  const spread = radius * (1.15 - progress * 0.68);
  const light = "#fff3d8";
  ctx.save();
  ctx.globalAlpha *= 0.55 + 0.37 * progress;
  if (["draw","thrust","step","sheath","unsheathe","brace"].includes(cue)) {
    const rear = weaponPoint(center, angle, -reach * (0.58 + progress * 0.3));
    const edge = weaponPoint(center, angle, progress * (reach * 0.57 + 4));
    line(ctx, color + "b4", 4.3, rear.x,rear.y,edge.x,edge.y);
    line(ctx, light, 1.3, center.x,center.y,edge.x,edge.y);
    drawCastSymbol(ctx,motif,edge.x,edge.y,4.2+progress*4.1,color,angle);
  } else if (["press","unfold","mark","cross"].includes(cue)) {
    for (let i = 0; i < Math.min(5,count); i++) {
      const p = weaponPoint(center,angle, progress * 7 - i % 2 * 6,(i-(count-1)/2)*spread*0.65);
      drawCastSymbol(ctx,motif,p.x,p.y-(i%2)*5,4.2+progress*3,color);
    }
  } else {
    drawCastSymbol(ctx,motif,center.x,center.y-progress*height*0.24,4.5+progress*6.6,color,
      reducedMotion ? 0 : t * 0.5);
    for (let i = 0; i < Math.min(reducedMotion ? 3 : 6,count+1); i++) {
      const a = angle + i * 2.39996 + (!reducedMotion ? t * 1.7 : 0);
      const p = weaponPoint(center,a,spread + bend * 0.32);
      line(ctx,i%2 ? color : light,1.4,p.x,p.y,p.x+(center.x-p.x)*0.33,p.y+(center.y-p.y)*0.33);
    }
  }
  ctx.restore();
}

function drawSkillMark(ctx, profile, x, y, radius, t, color, angle, reducedMotion) {
  const {mark, accent, count} = profile;
  const reach = radius * (0.45 + 0.48 * (reducedMotion ? 1 : motionPhase(t * 1.7)));
  const light = "#fff2d5";
  const at = (a, b) => {
    const p = weaponPoint({x,y},angle,a,b);
    return [p.x,p.y];
  };
  const silk = (a,b,c,d,w=1.4,tint=color) => line(ctx,tint,w,...at(a,b),...at(c,d));
  const icon = (a,b,size,rotation=angle) => drawCastSymbol(ctx,accent,...at(a,b),size,color,rotation);
  const edge = (points,tint,outline,weight) => poly(ctx,tint,points.map(([a,b])=>at(a,b)),outline,weight);
  ctx.save();
  ctx.globalAlpha *= 1 - t * 0.9;
  if (t < 0.32) {
    ctx.save();
    ctx.globalAlpha *= (1 - t / 0.32) * 0.70;
    glow(ctx,color+"65",x,y,Math.max(6,reach*1.3));
    ctx.restore();
  }
  if (["embers","rake","thorn","pin","shell","feather","volt"].includes(mark)) {
    for (let i = 0; i < count; i++) {
      const dy = (i - (count - 1) / 2) * reach * 0.46;
      const end = reach * (1.21 - i % 2 * 0.26);
      if (mark === "volt") {
        silk(-reach,dy+9,0,dy-6,2.9);
        silk(0,dy-6,reach*.21,dy+2,1.8,light);
        silk(reach*.21,dy+2,end,dy-9,2.5);
      } else {
        const slant = mark === "rake" ? -reach * 0.43 : mark === "pin" ? 0 : -reach * 0.19;
        edge([[-reach*.68,dy+6],[end,dy+slant],[end*.51,dy+slant+8]],color+"a3",null);
        if (mark !== "shell") silk(-reach*.27,dy+3,end,dy+slant,1.5,light);
      }
      if (i % 2 === 0 || mark === "shell") icon(end*.71,dy-3,4.1+i%3*0.8);
    }
    if (mark === "embers") glow(ctx,color+"47",x,y,reach*.88);
  } else if (["grid","rune","ward","eye","cards","glass","moon"].includes(mark)) {
    const points = mark === "rune" || mark === "cards" || mark === "grid" ? 4 : mark === "glass" ? 3 : 6;
    const corners = Array.from({length: points},(_,i)=>{
      const a = i*TAU/points+Math.PI*.25;
      return [Math.cos(a)*reach, Math.sin(a)*reach*(mark === "ward" ? 0.92 : 0.64)];
    });
    edge(corners,color+"28",color,mark === "ward" ? 2.6 : 1.7);
    edge(corners.map(([a,b])=>[a*.76,b*.76]),null,light,1.1);
    for (const [a,b] of corners.slice(0,count)) icon(a,b,4.5);
    icon(0,0,mark === "eye" || mark === "moon" ? 11.5 : 7.3,0);
  } else if (["wake","foam","drops","pressure","sand"].includes(mark)) {
    for (let i = 0; i < count; i++) {
      const r = reach * (0.47 + 0.16 * i);
      partnerArc(ctx,x+Math.cos(angle)*i*2,y+Math.sin(angle)*i*2,r,mark === "drops" ? 0.85 : 0.54,
        angle-1.6+i*.15,mark === "pressure" ? Math.PI*1.42 : Math.PI*1.15,color,2.4-i*0.19);
      if (mark === "foam" || mark === "drops") circle(ctx,...at(Math.sin(i*2)*r*.7,-i*3),3+i%3,color+"57",light,1);
      else icon(r*.56,i%2 ? -r*.46 : r*.46,4.8);
    }
  } else {
    // Scattered ice, rock chips, petals, seed pods and explosive petals each use their own silhouette.
    for (let i = 0; i < count; i++) {
      const step = i * TAU / count + (reducedMotion ? 0 : t * 0.62);
      const s = reach * (0.65 + i % 3 * 0.18);
      const a = Math.cos(step) * s, b = Math.sin(step) * s * 0.76;
      if (mark === "ice") edge([[a-4,b+4],[a+1,b-9],[a+5,b+4]],color+"c8",light,0.8);
      else if (mark === "stone" || mark === "print") edge([[a-5,b+3],[a-3,b-4],[a+4,b-3],[a+6,b+1]],color+"c2",color,1.2);
      else {
        if (mark === "blast" || mark === "fireworks") silk(a*.37,b*.37,a,b,1.9,light);
        if (mark === "seed") silk(a*.29,b*.29,a,b,1.5);
        icon(a,b,5.6+i%3*1.2,step);
      }
    }
    icon(0,0,mark === "blast" ? 10.5 : 7.6,0);
  }
  ctx.restore();
}

function drawRosterSkillLayer(ctx, item, ratio, reducedMotion) {
  const profile = item.skillStyle;
  const radius = item.radius, angle = item.angle;
  const impact = item.phase === "hit";
  if (impact || item.phase === "shape") {
    drawSkillMark(ctx,profile,item.x,item.y-(impact ? 7 : 0),impact ? Math.min(28,radius+3) : 24,
      ratio,item.color,angle,reducedMotion);
    return;
  }
  if (item.phase !== "release") return;
  if (item.toX != null && item.width) {
    const range = Math.hypot(item.toX-item.x,item.toY-item.y);
    for (let i=1;i<=3;i++) {
      const p = weaponPoint(item,angle,range*i/4);
      drawSkillMark(ctx,profile,p.x,p.y,Math.min(15,item.width),ratio,item.color,angle,reducedMotion);
    }
  } else if (item.operation === "cut") {
    const n = Math.min(profile.count,4);
    const amount = motionPhase(ratio * 2.7);
    for (let i=0;i<n;i++) {
      const a = angle + ((i/(n-1))*2-1)*item.sweep*amount;
      const p = weaponPoint(item,a,radius*(0.82+i%2*0.18));
      drawCastSymbol(ctx,profile.accent,p.x,p.y,5+i%3,item.color,a);
    }
  } else {
    drawSkillMark(ctx,profile,item.x,item.y,Math.min(radius,42),ratio,item.color,angle,reducedMotion);
  }
}

function emitPartnerSkillFx(run, phase, point, cast, extra = {}) {
  const actor = run.partner;
  effect(run,"partner-skill-fx",point.x,point.y,partnerColor(actor.entry),{
    phase, profile: cast.skillStyle, actor, angle: cast.direction, role: actor.entry.role,
    radius: 29, life: 0.33, ...extra
  });
}

function drawPartnerSkillFx(ctx, item, reducedMotion) {
  const t = clamp(item.age / item.life,0,1);
  const source = item.actor;
  if (item.phase === "prepare") {
    const pose = partnerSkillPose(source,item.started+item.age,reducedMotion);
    if (pose) drawSkillPrepare(ctx,item.profile,partnerSkillHand(source,pose),item.color,item.angle,t,19,reducedMotion);
  } else if (item.phase === "travel") {
    const target = item.to || {x:item.toX,y:item.toY};
    const end = {x:target.x,y:target.y - 6};
    drawSkillTrail(ctx,item.profile,item,end,t,item.color,reducedMotion);
  } else if (item.phase === "miss") {
    ctx.save();
    ctx.globalAlpha *= (1 - t) * 0.40;
    const end = weaponPoint(item,item.angle,5+t*9);
    line(ctx,item.color,1.3,item.x,item.y-5,end.x,end.y-6);
    ctx.restore();
  } else {
    const {x,y}=item.follow || item;
    drawSkillMark(ctx,item.profile,x,y-6,item.radius,t,item.color,item.angle,reducedMotion);
    if (item.role !== "副C") {
      ctx.save();
      ctx.globalAlpha *= 1 - t;
      drawPartnerRoleMark(ctx,item.role,x,y-22-9*t,10+5*t,"#fff2dc");
      ctx.restore();
    }
  }
}
