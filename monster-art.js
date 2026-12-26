"use strict";

const monsterImages = new Map();
const monsterRenderImages = new Map();
const monsterLabelWidths = new Map();

function monsterImage(spec) {
  let image=monsterImages.get(spec.sprite);
  if(image)monsterImages.delete(spec.sprite);
  else{
    image=new Image();
    image.decoding="async";
    image.src = "monster-sprites/" + spec.sprite + ".png";
  }
  monsterImages.set(spec.sprite,image);
  if(monsterImages.size>96)monsterImages.delete(monsterImages.keys().next().value);
  return image;
}

function monsterRenderImage(spec,image,width,height,flash,reducedMotion,formFilter="") {
  const brightness=flash?(reducedMotion?1.16:1.45):1;
  const filter = (brightness !== 1 ? `brightness(${brightness}) ` : "") + (formFilter || "");
  if (!filter.trim()) return image;
  const fw = image.naturalWidth || width;
  const fh = image.naturalHeight || height;
  const key=spec.sprite+"/"+fw+"/"+fh+"/"+filter;
  let frame=monsterRenderImages.get(key);
  if(frame)monsterRenderImages.delete(key);
  else {
    // Keep full native sprite resolution (150px-240px) so HiDPI screens never double-blur monsters.
    frame=document.createElement("canvas");
    frame.width=fw;
    frame.height=fh;
    const context=frame.getContext("2d");
    context.imageSmoothingEnabled=true;
    context.imageSmoothingQuality="high";
    context.filter=filter.trim();
    context.drawImage(image,0,0,fw,fh);
  }
  monsterRenderImages.set(key,frame);
  if(monsterRenderImages.size>192)monsterRenderImages.delete(monsterRenderImages.keys().next().value);
  return frame;
}

function mobFormSpriteFilter(spec, enemy) {
  const phase = enemy.bossPhase || 1;
  if (spec.id === "b11" && phase >= 2) return "hue-rotate(155deg) saturate(1.9) brightness(1.12)";
  if (spec.boss && phase >= 3) return "saturate(1.55) contrast(1.16) brightness(1.10)";
  if (spec.boss && phase === 2) return "saturate(1.35) contrast(1.10) brightness(1.05)";
  if (enemy.mobForm === "fury") return "saturate(1.55) contrast(1.12) brightness(1.06)";
  if (enemy.mobForm === "overcharge") return "saturate(1.48) contrast(1.10)";
  if (enemy.mobForm === "overdrive") return "contrast(1.18) brightness(1.10)";
  return "";
}

function mobSectorPath(ctx,move,radius) {
  ctx.beginPath();
  ctx.moveTo(move.origin.x,move.origin.y);
  ctx.arc(move.origin.x,move.origin.y,radius,move.angle-move.style.spread,move.angle+move.style.spread);
  ctx.closePath();
}

function threatStroke(ctx,color,width=2) {
  ctx.strokeStyle="#241d2cce";ctx.lineWidth=width+3;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}

function threatLine(ctx,color,width,x1,y1,x2,y2) {
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);threatStroke(ctx,color,width);
}

function mobWarningCircle(ctx,point,radius,ratio,color,edges,active=false) {
  if (!edges) {
    const support=color==="#a6f0ab";
    circle(ctx,point.x,point.y,radius,support?"#70e3a126":active?"#c45a4947":"#ca654327",null);
    if(!active)circle(ctx,point.x,point.y,Math.max(2,radius*ratio),support?"#aaf4b52a":"#ffbd692a",null);
    return;
  }
  ctx.beginPath();ctx.arc(point.x,point.y,radius,0,TAU);threatStroke(ctx,color,ratio>.82||active?3:2);
  for(let i=0;i<4;i++) {
    const angle=i*TAU/4;
    const outer=mobPoint(point,angle,radius),inner=mobPoint(point,angle,radius-10);
    threatLine(ctx,color,2,inner.x,inner.y,outer.x,outer.y);
  }
  threatLine(ctx,color,2,point.x-6,point.y,point.x+6,point.y);
  threatLine(ctx,color,2,point.x,point.y-6,point.x,point.y+6);
  if(!active&&ratio>0) {
    ctx.beginPath();ctx.arc(point.x,point.y,radius-5,-Math.PI/2,-Math.PI/2+TAU*ratio);
    ctx.strokeStyle="#fff2b6";ctx.lineWidth=3;ctx.stroke();
  }
}

function drawThreatTag(ctx,run,enemy,move,color,ratio) {
  const style=move.style;
  if (distance(enemy,run.player)>style.range+85&&!ENEMIES[enemy.kind].boss)return;
  const active=move.phase==="active";
  const label=move.label||style.label||bossAttackLabel(style);
  const width=Math.max(63,Math.min(150,ctx.measureText(label).width+31));
  const x=clamp(enemy.x,FIELD.left+width/2+3,FIELD.right-width/2-3);
  const y=clamp(enemy.y+enemy.radius+13,FIELD.top+20,FIELD.bottom-11);
  fill(ctx,"#17232aed",x-width/2,y-8,width,16);
  fill(ctx,color,x-width/2,y-8,3,16);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff3d6";
  ctx.fillText(label,x-5,y);
  ctx.textAlign="right";ctx.font="9px Microsoft YaHei,sans-serif";
  ctx.fillStyle=color;ctx.fillText(active?"!":Math.max(0,move.left).toFixed(1),x+width/2-3,y);
  fill(ctx,"#283741",x-width/2,y+8,width,2);
  fill(ctx,color,x-width/2,y+8,width*(active?1:ratio),2);
}

function drawRegionalMobWarning(ctx,run,enemy,edges=false) {
  const move=enemy.mobAttack;
  if(!move||enemy.hp<=0||!["windup","active"].includes(move.phase))return;
  const style=move.style,active=move.phase==="active";
  if(active&&!["rush","jump","spin"].includes(style.shape))return;
  const ratio=clamp(1-move.left/Math.max(.001,move.duration),0,1);
  const support=["heal","summon"].includes(style.shape);
  const color=support?"#a6f0ab":active?"#ff8062":ratio>.8?"#ffe3a2":"#ff875f";
  const origin=active&&style.shape==="rush"?{x:enemy.x,y:enemy.y}:move.origin;
  ctx.save();ctx.beginPath();ctx.rect(FIELD.left,FIELD.top,FIELD.right-FIELD.left,FIELD.bottom-FIELD.top);ctx.clip();
  if(style.shape==="sector"){
    mobSectorPath(ctx,move,style.range);
    if(!edges){
      ctx.fillStyle="#d8504638";ctx.fill();
      mobSectorPath(ctx,move,Math.max(2,style.range*ratio));ctx.fillStyle="#ffcb7b33";ctx.fill();
    } else {
      threatStroke(ctx,color,ratio>.8?3:2);
      for(const sign of [-1,1]){
        const a=move.angle+sign*style.spread,inner=mobPoint(origin,a,style.range*.78),outer=mobPoint(origin,a,style.range);
        threatLine(ctx,color,2,inner.x,inner.y,outer.x,outer.y);
      }
    }
  }else if(["target","circle","jump","zone","spin","summon"].includes(style.shape)){
    const point=active&&style.shape==="spin"?enemy:move.point;
    mobWarningCircle(ctx,point,style.shape==="summon"?30:style.radius||42,ratio,color,edges,active);
    if(edges&&style.shape==="jump"){
      ctx.setLineDash([5,7]);threatLine(ctx,color,1,active?enemy.x:origin.x,active?enemy.y:origin.y,move.point.x,move.point.y);ctx.setLineDash([]);
    }
  }else if(style.shape==="beam"||style.shape==="rush"){
    const width=style.shape==="rush"?enemy.radius+2:style.width;
    const length=active?Math.max(0,move.length-(move.traveled||0)):move.length;
    if(length>0){
      ctx.save();ctx.translate(origin.x,origin.y);ctx.rotate(move.angle);
      if(!edges){
        fill(ctx,active?"#d95c493e":"#ce594a33",0,-width,length,width*2);
        fill(ctx,"#ffd27b42",0,-2,length*(active?1:ratio),4);
      }else{
        threatLine(ctx,color,2,0,-width,length,-width);threatLine(ctx,color,2,0,width,length,width);
        threatLine(ctx,color,2,length,-width,length,width);
        for(let x=25;x<length;x+=30){
          threatLine(ctx,color,2,x-7,-5,x,0);threatLine(ctx,color,2,x,0,x-7,5);
        }
      }
      ctx.restore();
    }
    if(edges&&move.crashPoint){
      ctx.beginPath();ctx.arc(move.crashPoint.x,move.crashPoint.y,width+8,0,TAU);threatStroke(ctx,"#ffe6a1",3);
      threatLine(ctx,"#ffe6a1",2,move.crashPoint.x-7,move.crashPoint.y-7,move.crashPoint.x+7,move.crashPoint.y+7);
      threatLine(ctx,"#ffe6a1",2,move.crashPoint.x-7,move.crashPoint.y+7,move.crashPoint.x+7,move.crashPoint.y-7);
    }
  }else if(style.shape==="heal"){
    const ally=run.enemies.find(other=>other.id===move.targetId&&other.hp>0);
    if(edges&&ally){
      ctx.setLineDash([4,6]);threatLine(ctx,color,2,origin.x,origin.y,ally.x,ally.y);ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(ally.x,ally.y,ally.radius+7,0,TAU);threatStroke(ctx,color,2);
      threatLine(ctx,color,3,ally.x-5,ally.y-8,ally.x+5,ally.y-8);
      threatLine(ctx,color,3,ally.x,ally.y-13,ally.x,ally.y-3);
    }
  }else if(edges){
    ctx.setLineDash([6,8]);
    for(const end of move.rays||[]){
      const dir=directionTo(origin,end),start=mobPoint(origin,dir,Math.min(enemy.radius+6,distance(origin,end)));
      threatLine(ctx,color,ratio>.8?2:1,start.x,start.y,end.x,end.y);
    }
    ctx.setLineDash([]);
    if(style.shape==="ring"){ctx.beginPath();ctx.arc(origin.x,origin.y,enemy.radius+10,0,TAU);threatStroke(ctx,color,2);}
  }
  if(edges){
    ctx.font="bold 10px Microsoft YaHei,sans-serif";
    drawThreatTag(ctx,run,enemy,move,color,ratio);
  }
  ctx.restore();
}

function regionalMobSprite(ctx,spec,enemy,reducedMotion=false,defeat=0,time=0) {
  const sprite=monsterImage(spec);
  if (!sprite.complete || !sprite.naturalWidth) return null;
  const radius=enemy.radius;
  const stride=enemy.mobStride||0, walking=enemy.mobWalking;
  const facing=Math.abs(Math.cos(enemy.angle))>.08 ? (Math.cos(enemy.angle)>0?1:-1) : (enemy.mobFacing||1);
  const flip=facing*spec.facing;
  const body=spec.body, move=enemy.mobAttack;
  const phase=move?.phase, pose=move?clamp(1-move.left/move.duration,0,1):0;
  const intensity=reducedMotion?.45:1;
  const form = enemy.mobForm;
  const bossPhaseScale = spec.boss ? ((enemy.bossPhase || 1) >= 3 ? 1.11 : (enemy.bossPhase || 1) === 2 ? 1.05 : 1) : 1;
  const formScale = (form ? 1.06 : 1) * bossPhaseScale
    + (enemy.mobFormFlash > 0 ? Math.sin(enemy.mobFormFlash * Math.PI * 3) * .09 : 0);
  const size=spec.size*(enemy.elite?1.12:1)*formScale;
  const scale=size/Math.max(sprite.naturalWidth,sprite.naturalHeight);
  const w=Math.round(sprite.naturalWidth*scale),h=Math.round(sprite.naturalHeight*scale);
  const float=body==="float", slime=body==="slime";
  let lift=(float?8:0)+(form==="overcharge"?6:0), tilt=0, stretch=1, spread=1, lean=0, hitX=0,hitY=0;
  if (!reducedMotion && !defeat) {
    const beat=Math.sin(stride);
    if (enemy.mobDash) {
      lean = facing * 8;
      tilt = facing * .22;
      stretch = .86;
      spread = 1.16;
      lift += 5;
    } else if (walking) {
      lift+=body==="machine"?Math.abs(beat)*1.8:Math.abs(beat)*(body==="heavy"?3.2:slime?9.5:body==="beast"?6.8:4.8);
      tilt=beat*(body==="biped"?.095:body==="beast"?.135:body==="heavy"?.048:.04);
      if (slime) {stretch=1+beat*.13;spread=1-beat*.12;}
      if (body==="beast" || enemy.mobIntent==="flank") lean=facing*(enemy.mobIntent==="retreat"?-3:4);
      if (enemy.mobIntent==="retreat") tilt-=facing*.08;
    } else {
      const rate = form ? 6.2 : 3.6;
      const breath=Math.sin((enemy.mobTime||0)*rate+enemy.id);
      lift+=float?breath*5.5:slime?Math.max(0,breath)*4.2:body==="beast"?Math.max(0,breath)*2.4:Math.max(0,breath)*1.1;
      stretch+=breath*(slime?.10:body==="machine"?.02:.048);
      spread-=breath*(slime?.085:.032);
      tilt=body==="plant"?breath*.06:float?breath*.075:body==="beast"?breath*.045:breath*.022;
    }
  }
  if(!phase&&!defeat&&!enemy.mobDash&&enemy.mobIntent==="guard"){lean=-facing*2.5;lift-=1.5;stretch*=.94;spread*=1.04;}
  if(!phase&&!defeat&&!enemy.mobDash&&enemy.mobIntent==="support"){lift+=3;tilt*=.6;}
  if (phase==="windup" && !defeat) {
    const cue=move.style.cue;
    const shudder = (!reducedMotion && pose > .62) ? Math.sin(time * 58 + enemy.id) * 2.1 * (pose - .62) * 2.6 : 0;
    lean += shudder;
    if (cue==="swing" || cue==="thrust" || cue==="shield" || cue==="cleave" || cue==="claw" || cue==="tail") {
      tilt=-facing*.25*pose*intensity;lean+=-facing*6.5*pose;
      if (cue==="tail") tilt=-facing*.42*pose*intensity;
      if (cue==="cleave") {stretch=1+.18*pose;lean+=-facing*10*pose;lift+=4*pose;}
    } else if (cue==="rush" || cue==="jump" || cue==="stomp" || cue==="pounce" || cue==="roll" || cue==="burrow" || cue==="dive") {
      stretch=1-.24*pose*intensity;spread=1+.18*pose;lean+=-facing*6*pose;
      if (cue==="dive") {lift+=38*pose*intensity;stretch=1+.12*pose;}
      if (cue==="burrow") {stretch=1-.52*pose;lift=-6*pose;}
    } else if (cue==="arrow" || cue==="shot" || cue==="beam") {
      tilt=-facing*.13*pose;lean+=-facing*5*pose;stretch=1-.06*pose;spread=1+.06*pose;
    } else {
      lift+=9*pose*intensity;tilt=Math.sin(pose*Math.PI)*.10*facing;stretch=1+.08*pose;
    }
  } else if (phase==="active") {
    if (move.style.cue==="burrow") {stretch=.42+Math.abs(Math.cos(pose*Math.PI))*.46;lift=-5;}
    else if (move.style.cue==="roll") {tilt=facing*pose*TAU*1.5;stretch=.79;spread=.85;lift=9;}
    else if (move.style.shape==="spin") {tilt=Math.sin(pose*TAU*4)*.34;spread=.68+.34*Math.abs(Math.cos(pose*TAU*4));}
    else if (move.style.shape==="jump") lift+=Math.sin(pose*Math.PI)*(move.style.cue==="dive"?42:28)*intensity;
    else {lean=facing*9;tilt=facing*.20;stretch=.84;spread=1.15;}
  } else if ((phase==="recover" || phase==="link") && !defeat) {
    const follow=(1-pose)*intensity;
    const cue=move.style.cue,shape=move.style.shape;
    if(move.interrupted){tilt=-facing*.24*follow;lean=-facing*6*follow;}
    else if(["arrow","shot","beam","lightning"].includes(cue)&&["beam","shots"].includes(shape)){
      tilt=-facing*.15*follow;lean=-facing*5.5*follow;
    }else if(cue==="thrust"||cue==="shield"){
      lean=facing*9.5*follow;tilt=facing*.13*follow;stretch=1-.06*follow;
    }else if(cue==="tail"||cue==="claw"||cue==="cleave"){
      tilt=facing*.27*follow;lean=facing*6*follow;
    }else if(["cast","magic","spell","root","heal","meteor"].includes(cue)){
      lift+=7*follow;tilt=-facing*.07*follow;
    }else{
      tilt=facing*.17*follow;lean=facing*6*follow;
    }
    if (cue==="stomp" || shape==="jump" || slime) stretch=1-.15*follow;
  }
  if(enemy.bossMechanic&&!defeat){
    const cast=enemy.bossMechanic,t=clamp(1-(cast.until-time)/cast.duration,0,1);
    if(["hunt","ring","pillars"].includes(cast.kind)){stretch*=1-.12*t;spread*=1+.10*t;tilt=-facing*.10*t;}
    else if(["cross","fans","beams"].includes(cast.kind)){lean=-facing*7*t;tilt=-facing*.16*t;}
    else {lift+=8*Math.sin(t*Math.PI)*intensity;spread*=1+.08*t;}
  }
  if (enemy.mobCocoonTime>0 && enemy.mobWard) {stretch=.69;spread=1.13;lift=0;}
  if (enemy.mobStagger>0) {tilt=-facing*.26;stretch=.83;lean=-facing*5;}
  const scene=enemy.bossSceneType,sceneT=enemy.bossSceneProgress||0;
  if (scene==="entry" && !defeat) {
    lift+=(1-sceneT)*(body==="float"?65:25)*intensity;
    spread*=.83+.17*sceneT;
    stretch*=.86+.14*sceneT;
  } else if (scene==="phase" && !defeat) {
    stretch*=1+Math.sin(Math.PI*sceneT)*.13*intensity;
    lift+=Math.sin(Math.PI*sceneT)*16*intensity;
  }
  if (enemy.hitPose && !defeat && enemy.hitPose.until>time) {
    const hit=enemy.hitPose,decay=clamp((hit.until-time)/Math.max(.01,hit.until-hit.start),0,1);
    const kick=hit.amount*decay*decay*intensity;
    hitX=Math.cos(hit.angle)*kick;hitY=Math.sin(hit.angle)*kick*.55;
    tilt+=Math.cos(hit.angle)*kick*.013;
  } else if(enemy.flash>0&&!defeat) {
    lean-=facing*.8;
  }
  const foot=enemy.y+radius*.66;
  if (defeat) {
    if(float){lift+=defeat*19;tilt=facing*.08*defeat;spread=1-defeat*.2;}
    else if(slime){stretch=1-defeat*.58;spread=1+defeat*.27;lift=0;}
    else if(body==="plant"){tilt=facing*.30*defeat;stretch=1-defeat*.22;lift=0;}
    else if(["heavy","machine"].includes(body)){tilt=facing*.23*defeat;stretch=1-defeat*.12;lean=facing*6*defeat;lift=0;}
    else{tilt=facing*.49*defeat;stretch=1-defeat*.23;lean=facing*10*defeat;lift=0;}
  }
  const formFilter = !defeat ? mobFormSpriteFilter(spec, enemy) : "";
  const frame=monsterRenderImage(spec,sprite,w,h,(enemy.flash>0||enemy.mobFormFlash>.28)&&!defeat,reducedMotion,formFilter);
  if (!defeat && !reducedMotion && enemy.mobTrail?.length) {
    for (const ghost of enemy.mobTrail) {
      const a = clamp(ghost.life / ghost.max, 0, 1) * .36;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.globalAlpha *= a;
      ctx.translate(Math.round(ghost.x), Math.round(ghost.y + radius * .66 - lift));
      ctx.rotate(tilt * .6);
      ctx.scale(flip * spread, stretch);
      ctx.drawImage(frame, -Math.round(w / 2), -h);
      ctx.restore();
    }
  }
function mobAttackMotionProfile(move, phase, pose, time, body) {
  const cue = move.style.cue || "";
  const shape = move.style.shape || "";
  const key = shape === "spin" ? "spin"
    : (shape === "heal" || shape === "summon") ? "heal"
    : (cue || shape);
  // Returns full 6-part articulation: legs, torso, head, left/right arms & weapon reach, squash/stretch
  const out = {legLRot: 0, legRRot: 0, legLDy: 0, legRDy: 0, torsoRot: 0, torsoY: 0, headRot: 0, headY: 0,
    armLRot: 0, armRRot: 0, armLReach: 0, armRReach: 0, sx: 1, sy: 1};
  const isWind = phase === "windup", isAct = phase === "active", isRec = phase === "recover" || phase === "link";
  const f = isRec ? (1 - pose) : 1;

  if (key === "cleave") {
    // 蓄力重斩 / 巨刃横斩：高举持剑臂后仰蓄势 → 猛烈挥臂下劈震地
    if (isWind) {
      out.torsoRot = -.30 * pose; out.headRot = -.16 * pose; out.torsoY = -5 * pose;
      out.legLRot = -.38 * pose; out.legRRot = .36 * pose; out.legRDy = -4 * pose;
      out.armRRot = -1.18 * pose; out.armLRot = .48 * pose; out.armRReach = -5 * pose; out.sy = 1 + .09 * pose;
    } else {
      out.torsoRot = .34 * f; out.headRot = .20 * f; out.torsoY = 5 * f;
      out.legLRot = -.42 * f; out.legRRot = .46 * f;
      out.armRRot = 1.08 * f; out.armLRot = -.58 * f; out.armRReach = 10 * f; out.sy = 1 - .09 * f; out.sx = 1 + .09 * f;
    }
  } else if (key === "thrust") {
    // 突刺 / 三段突刺：拉臂蓄力低伏 → 直线送臂穿刺
    if (isWind) {
      out.torsoRot = -.16 * pose; out.torsoY = 4 * pose; out.legLRot = -.44 * pose; out.legRRot = .28 * pose;
      out.armRRot = -.42 * pose; out.armLRot = .36 * pose; out.armRReach = -8 * pose; out.sx = 1 - .07 * pose;
    } else {
      out.torsoRot = .26 * f; out.headRot = -.12 * f; out.legLRot = -.52 * f; out.legRRot = .48 * f;
      out.armRRot = .28 * f; out.armLRot = -.48 * f; out.armRReach = 14 * f; out.sx = 1 + .13 * f; out.sy = 1 - .07 * f;
    }
  } else if (key === "claw") {
    // 双爪撕扯：左右交替大幅挥臂挠扑
    const alt = Math.sin(time * 24);
    if (isWind) {
      out.torsoRot = -.22 * pose; out.headRot = .12 * pose; out.legLRot = -.32 * pose; out.legRRot = .36 * pose;
      out.armLRot = -.95 * pose; out.armRRot = -.95 * pose;
    } else {
      out.torsoRot = (.24 + alt * .18) * f; out.headRot = (.10 - alt * .12) * f;
      out.legLRot = -.38 * f; out.legRRot = .44 * f; out.legRDy = -5 * f;
      out.armLRot = (.15 + alt * .95) * f; out.armRRot = (.15 - alt * .95) * f;
      out.armLReach = (4 + alt * 5) * f; out.armRReach = (4 - alt * 5) * f;
    }
  } else if (key === "tail") {
    // 回身扫尾：大幅拧腰蓄力 → 甩臂回旋抽击
    if (isWind) {
      out.torsoRot = -.38 * pose; out.headRot = .24 * pose; out.legLRot = -.28 * pose; out.legRRot = .32 * pose;
      out.armLRot = -.75 * pose; out.armRRot = .65 * pose;
    } else {
      out.torsoRot = .42 * f; out.headRot = -.22 * f; out.legLRot = .34 * f; out.legRRot = -.38 * f;
      out.armLRot = .85 * f; out.armRRot = -.75 * f;
    }
  } else if (key === "shield") {
    // 持盾冲撞 / 盾击：双臂顶盾前压冲锋
    if (isWind) {
      out.torsoRot = -.12 * pose; out.headRot = .20 * pose; out.torsoY = 5 * pose;
      out.legLRot = -.38 * pose; out.legRRot = .36 * pose; out.armLRot = -.42 * pose; out.armRRot = .36 * pose; out.armRReach = -4 * pose;
    } else {
      out.torsoRot = .22 * f; out.headRot = .18 * f; out.torsoY = 3 * f;
      out.legLRot = -.48 * f; out.legRRot = .46 * f; out.armLRot = -.32 * f; out.armRRot = .55 * f; out.armRReach = 11 * f;
    }
  } else if (key === "stomp") {
    // 践踏 / 地裂震荡：双臂高举、前腿高抬蓄力 → 猛砸震地
    if (isWind) {
      out.torsoRot = -.20 * pose; out.torsoY = -7 * pose; out.legRRot = .68 * pose; out.legRDy = -11 * pose;
      out.armLRot = -.95 * pose; out.armRRot = -.95 * pose; out.sy = 1 + .08 * pose;
    } else {
      out.torsoRot = .22 * f; out.torsoY = 6 * f; out.legLRot = -.34 * f; out.legRRot = .34 * f;
      out.armLRot = .82 * f; out.armRRot = .82 * f; out.sy = 1 - .16 * f; out.sx = 1 + .16 * f;
    }
  } else if (key === "rush") {
    // 冲锋 / 巨兽冲锋：低头压身狂奔，四肢高速摆动
    if (isWind) {
      out.torsoRot = .16 * pose; out.headRot = .26 * pose; out.torsoY = 5 * pose;
      out.legLRot = -.44 * pose; out.legRRot = .42 * pose; out.armLRot = .55 * pose; out.armRRot = -.65 * pose;
    } else if (isAct) {
      const g = Math.sin(time * 28);
      out.torsoRot = .32; out.headRot = .20;
      out.legLRot = g * .62; out.legRRot = -g * .62; out.legLDy = Math.max(0, g) * -7; out.legRDy = Math.max(0, -g) * -7;
      out.armLRot = -g * .72; out.armRRot = g * .72; out.armRReach = 8;
    } else {
      out.torsoRot = .18 * f; out.legLRot = -.26 * f; out.legRRot = .28 * f; out.armRRot = .45 * f;
    }
  } else if (key === "roll") {
    // 翻滚冲击：缩团成球高速翻滚
    if (isWind) { out.torsoY = 6 * pose; out.sy = 1 - .22 * pose; out.sx = 1 + .16 * pose; out.headRot = .30 * pose; out.armLRot = .6 * pose; out.armRRot = -.6 * pose; }
    else if (isAct) { out.sy = .82; out.sx = .86; out.legLRot = -.52; out.legRRot = .52; out.armLRot = .85; out.armRRot = -.85; }
    else { out.sy = 1 - .10 * f; out.sx = 1 + .10 * f; }
  } else if (key === "jump" || key === "pounce") {
    // 跳跃 / 扑咬：深蹲蓄力 → 腾空张臂伸爪扑跃 → 落地压缩
    if (isWind) {
      out.torsoY = 7 * pose; out.sy = 1 - .18 * pose; out.sx = 1 + .14 * pose;
      out.legLRot = -.45 * pose; out.legRRot = .45 * pose; out.armLRot = .65 * pose; out.armRRot = .65 * pose;
    } else if (isAct) {
      out.torsoRot = .24; out.legLRot = -.56; out.legRRot = .56; out.legLDy = -7; out.legRDy = -7;
      out.armLRot = -1.05; out.armRRot = -1.05; out.armRReach = 8; out.sy = 1.10; out.sx = .92;
    } else {
      out.torsoY = 5 * f; out.sy = 1 - .15 * f; out.sx = 1 + .13 * f; out.armLRot = .65 * f; out.armRRot = .65 * f;
    }
  } else if (key === "dive") {
    // 升空俯冲 / 风暴掠袭：展臂腾空 → 俯冲下劈
    if (isWind) {
      out.torsoY = -12 * pose; out.torsoRot = -.16 * pose; out.legLRot = -.38 * pose; out.legRRot = -.26 * pose;
      out.armLRot = -1.10 * pose; out.armRRot = -1.10 * pose;
    } else if (isAct) {
      out.torsoRot = .40; out.headRot = .18; out.legLRot = -.56; out.legRRot = -.42;
      out.armLRot = .85; out.armRRot = .85; out.armRReach = 10; out.sy = 1.12;
    } else {
      out.torsoY = 6 * f; out.sy = 1 - .16 * f; out.sx = 1 + .16 * f; out.armLRot = .55 * f; out.armRRot = .55 * f;
    }
  } else if (key === "burrow") {
    // 潜地突袭：钻入土中压缩下沉 → 破土冲天而出
    if (isWind) { out.torsoY = 12 * pose; out.sy = 1 - .45 * pose; out.sx = 1 + .20 * pose; out.armLRot = .6 * pose; out.armRRot = .6 * pose; }
    else if (isAct) { out.torsoY = 8; out.sy = .55; out.sx = 1.15; }
    else { out.torsoY = -8 * f; out.sy = 1 + .16 * f; out.sx = 1 - .08 * f; out.armLRot = -.95 * f; out.armRRot = -.95 * f; }
  } else if (key === "spin") {
    // 追身回旋 / 大风车：双臂平展持刃高速回旋
    if (isWind) {
      out.torsoRot = -.28 * pose; out.legLRot = -.32 * pose; out.legRRot = .32 * pose;
      out.armLRot = -.85 * pose; out.armRRot = -.85 * pose;
    } else if (isAct) {
      const sp = Math.sin(time * 22);
      out.sx = .68 + .32 * Math.abs(Math.cos(time * 22)); out.torsoRot = sp * .28;
      out.legLRot = -sp * .45; out.legRRot = sp * .45;
      out.armLRot = -.75 + sp * .55; out.armRRot = .75 + sp * .55; out.armRReach = 8;
    } else { out.torsoRot = .14 * f; }
  } else if (key === "arrow" || key === "shot" || key === "fire" || key === "ice" || key === "wave") {
    // 狙击 / 三连矢 / 剑气 / 火球：架臂拉弓/举刃挥出 → 后坐力回弹
    if (isWind) {
      out.torsoRot = -.16 * pose; out.headRot = .08 * pose; out.legLRot = -.30 * pose; out.legRRot = .30 * pose;
      out.armRRot = -.52 * pose; out.armRReach = 7 * pose; out.armLRot = .48 * pose; out.armLReach = -5 * pose;
    } else {
      out.torsoRot = -.18 * f; out.headRot = -.10 * f; out.armRRot = .65 * f; out.armLRot = -.38 * f; out.armRReach = 8 * f;
    }
  } else if (key === "beam" || key === "lightning" || key === "water" || key === "wind") {
    // 光束 / 龙息 / 潮涌 / 闪电：双臂张开聚能 → 前推震颤释放
    if (isWind) {
      out.torsoRot = -.24 * pose; out.headRot = -.22 * pose; out.torsoY = -4 * pose;
      out.legLRot = -.32 * pose; out.legRRot = .32 * pose; out.armLRot = -.98 * pose; out.armRRot = -.98 * pose;
    } else {
      out.torsoRot = -.12 * f; out.headRot = .12 * f + Math.sin(time * 45) * .05 * f;
      out.armLRot = .62 * f; out.armRRot = .62 * f; out.armLReach = 7 * f; out.armRReach = 7 * f; out.sx = 1 + .07 * f;
    }
  } else if (key === "bomb" || key === "meteor") {
    // 抛投 / 导弹 / 坠星：后拉蓄力 → 高举猛抛
    if (isWind) { out.torsoY = 5 * pose; out.torsoRot = .14 * pose; out.headRot = -.22 * pose; out.armRRot = -1.08 * pose; out.armLRot = .42 * pose; }
    else { out.torsoY = -6 * f; out.torsoRot = -.20 * f; out.headRot = -.24 * f; out.armRRot = .92 * f; out.armLRot = -.48 * f; out.armRReach = 9 * f; out.sy = 1 + .09 * f; }
  } else if (key === "pulse") {
    // 脉动爆破：双臂收拢充气 → 剧烈张开爆破
    if (isWind) { const p = .16 * pose + Math.sin(time * 26) * .04; out.sx = 1 + p; out.sy = 1 + p; out.torsoY = -3 * pose; out.armLRot = .55 * pose; out.armRRot = .55 * pose; }
    else { out.sx = 1 - .12 * f; out.sy = 1 - .12 * f; out.armLRot = -1.05 * f; out.armRRot = -1.05 * f; }
  } else if (key === "heal" || key === "spell" || key === "magic" || key === "frost" || key === "root" || key === "void") {
    // 咏唱施法 / 领域 / 治疗 / 唤生：高举双臂浮空吟唱 → 张臂释放
    if (isWind) {
      out.torsoY = -9 * pose; out.headRot = -.16 * pose; out.torsoRot = Math.sin(time * 8) * .08;
      out.legLRot = -.22 * pose; out.legRRot = .22 * pose;
      out.armLRot = (-1.02 + Math.sin(time * 12) * .12) * pose; out.armRRot = (-1.02 - Math.sin(time * 12) * .12) * pose;
    } else {
      out.torsoY = -5 * f; out.sx = 1 + .09 * f; out.headRot = .08 * f;
      out.armLRot = .65 * f; out.armRRot = .65 * f; out.armLReach = 7 * f; out.armRReach = 7 * f;
    }
  } else {
    // 默认武器挥砍 (swing)：高抬持武臂 → 顺势猛砍
    if (isWind) {
      out.torsoRot = -.24 * pose; out.headRot = .10 * pose; out.legLRot = -.32 * pose; out.legRRot = .32 * pose;
      out.armRRot = -1.05 * pose; out.armLRot = .42 * pose; out.armRReach = -4 * pose;
    } else {
      out.torsoRot = .26 * f; out.headRot = -.08 * f; out.legLRot = -.38 * f; out.legRRot = .42 * f;
      out.armRRot = .98 * f; out.armLRot = -.52 * f; out.armRReach = 9 * f;
    }
  }
  return out;
}

function drawSegmentedMobFrame(ctx, frame, w, h, spec, enemy, time, reducedMotion, defeat) {
  if (!defeat && typeof drawMobSpriteSheet === "function" && drawMobSpriteSheet(ctx, w, h, spec, enemy, time, reducedMotion)) {
    return;
  }
  const x = -Math.round(w / 2);
  const fw = frame.naturalWidth || frame.width || w;
  const fh = frame.naturalHeight || frame.height || h;
  if (reducedMotion || defeat || w < 18 || h < 18) {
    ctx.drawImage(frame, 0, 0, fw, fh, x, -h, w, h);
    return;
  }
  const rx = fw / w, ry = fh / h;
  const blit = (sx, sy, sw, sh, dx, dy, dw, dh) =>
    ctx.drawImage(frame, sx * rx, sy * ry, sw * rx, sh * ry, dx, dy, dw, dh);
  const body = spec.body;
  const move = enemy.mobAttack;
  const phase = move?.phase;
  const pose = move ? clamp(1 - move.left / Math.max(.001, move.duration), 0, 1) : 0;
  const stride = enemy.mobStride || 0;
  const walking = Boolean(enemy.mobWalking);
  const dashing = Boolean(enemy.mobDash);
  const staggered = (enemy.mobStagger || 0) > 0 || (enemy.mobWeakUntil || 0) > time;
  const hurt = Boolean(enemy.hitPose && enemy.hitPose.until > time);

  // Action 1..5 + Per-Attack-Form 6-part joint parameters (legs, torso, head, left/right arms & held weapons)
  let legLRot = 0, legRRot = 0, legLDy = 0, legRDy = 0;
  let torsoRot = 0, torsoY = 0, headRot = 0, headY = 0, sx = 1, sy = 1;
  let armLRot = 0, armRRot = 0, armLReach = 0, armRReach = 0;
  if (staggered) {
    torsoY = Math.round(h * .08);
    torsoRot = .22;
    headRot = .32;
    legLRot = -.36;
    legRRot = .36;
    armLRot = .48;
    armRRot = -.42;
  } else if (hurt) {
    torsoRot = -.18;
    headRot = -.24;
    legLRot = -.22;
    legRRot = .24;
    armLRot = -.52;
    armRRot = -.48;
  } else if (dashing) {
    torsoRot = .24;
    headRot = -.12;
    legLRot = -.54;
    legRRot = .38;
    legLDy = -5;
    legRDy = -3;
    armLRot = .62;
    armRRot = -.68;
    armRReach = 6;
  } else if (move && (phase === "windup" || phase === "active" || phase === "recover" || phase === "link")) {
    const atk = mobAttackMotionProfile(move, phase, pose, time, body);
    ({legLRot, legRRot, legLDy, legRDy, torsoRot, torsoY, headRot, headY, armLRot, armRRot, armLReach, armRReach, sx, sy} = atk);
  } else if (walking) {
    const s = Math.sin(stride * 1.45);
    const b = Math.abs(Math.cos(stride * 1.45));
    legLRot = s * (body === "beast" ? .58 : body === "machine" ? .36 : .52);
    legRRot = -legLRot;
    legLDy = Math.max(0, s) * -6;
    legRDy = Math.max(0, -s) * -6;
    armLRot = -s * (body === "machine" ? .34 : .52);
    armRRot = s * (body === "machine" ? .34 : .52);
    torsoRot = .08 + s * .05;
    torsoY = -b * (body === "machine" ? 2.2 : 3.8);
    headRot = -s * .06;
    headY = -b * 1.8;
  } else {
    const b1 = Math.sin((enemy.mobTime || time) * 3.2 + enemy.id);
    const b2 = Math.sin((enemy.mobTime || time) * 2.1 + enemy.id - .6);
    torsoY = b1 * 2.0;
    torsoRot = b1 * .04;
    headRot = b2 * (body === "machine" ? .12 : .085);
    headY = b2 * 1.5;
    armLRot = b1 * .16;
    armRRot = -b1 * .18;
    legLRot = b2 * .09;
    legRRot = -b2 * .09;
  }

  ctx.save();
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

  if (body === "plant" || body === "slime") {
    // 2-Band Strictly Disjoint Upper/Lower (zero double-draw)
    const splitY = Math.round(h * .52);
    const lowerH = h - splitY;
    ctx.save();
    ctx.translate(0, -lowerH + Math.round(torsoY * .5));
    ctx.rotate(body === "slime" ? -torsoRot * .4 : -torsoRot * .75 - (walking ? .16 : 0));
    blit(0, splitY, w, lowerH, x, 0, w, lowerH);
    ctx.restore();

    ctx.save();
    ctx.translate(0, -lowerH + Math.round(torsoY + headY));
    ctx.rotate(torsoRot + headRot);
    blit(0, 0, w, splitY, x, -splitY, w, splitY);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (body === "float") {
    // 4-Part Strictly Disjoint Floaters & Weekly Bosses (zero pixel overlap!)
    const splitY = Math.round(h * .56);
    const lowerH = h - splitY;
    const armL = Math.round(w * .26);
    const armR = Math.round(w * .74);
    const centerW = armR - armL;
    const shY = Math.round(-h * .62 + torsoY);

    // Lower robe / floating tail: [armL..armR] x [splitY..h]
    ctx.save();
    ctx.translate(0, -lowerH + Math.round(torsoY * .5));
    ctx.rotate(-torsoRot * .55 - (walking ? .12 : 0) + legLRot * .22);
    blit(armL, splitY, centerW, lowerH, x + armL, 0, centerW, lowerH);
    ctx.restore();

    // Left arm / wing strip: [0..armL] x [0..h]
    ctx.save();
    ctx.translate(Math.round(x + armL + armLReach * .55), shY);
    ctx.rotate(torsoRot * .45 + armLRot * .75);
    blit(0, 0, armL, h, -armL, -Math.round(h * .38), armL, h);
    ctx.restore();

    // Upper center body & head: [armL..armR] x [0..splitY]
    ctx.save();
    ctx.translate(0, -lowerH + Math.round(torsoY + headY));
    ctx.rotate(torsoRot + headRot * .55);
    blit(armL, 0, centerW, splitY, x + armL, -splitY, centerW, splitY);
    ctx.restore();

    // Right arm / weapon / wing strip: [armR..w] x [0..h]
    ctx.save();
    ctx.translate(Math.round(x + armR + armRReach * .75), shY);
    ctx.rotate(torsoRot * .45 + armRRot * .75);
    blit(armR, 0, w - armR, h, 0, -Math.round(h * .38), w - armR, h);
    ctx.restore();

    ctx.restore();
    return;
  }

  if (body === "beast") {
    // Beast 4-Part Strictly Disjoint Articulation (zero double-draw)
    const hipY = Math.round(h * .66);
    const legH = h - hipY;
    const midX = Math.round(w * .5);
    for (const [sxLeg, swLeg, rot, dy, px] of [
      [0, midX, legLRot, legLDy, -w * .24],
      [midX, w - midX, legRRot + armRRot * .38, legRDy - Math.max(0, -armRRot) * 5, w * .24]
    ]) {
      ctx.save();
      ctx.translate(Math.round(px), Math.round(-legH + torsoY * .4 + dy));
      ctx.rotate(rot);
      blit(sxLeg, hipY, swLeg, legH, Math.round(x + sxLeg - px), 0, swLeg, legH);
      ctx.restore();
    }
    const headSplitX = Math.round(w * .46);
    ctx.save();
    ctx.translate(0, Math.round(-legH + torsoY));
    ctx.rotate(-torsoRot * .5);
    blit(0, 0, headSplitX, hipY, x, -hipY, headSplitX, hipY);
    ctx.restore();
    ctx.save();
    ctx.translate(0, Math.round(-legH + torsoY + headY));
    ctx.rotate(torsoRot + headRot);
    blit(headSplitX, 0, w - headSplitX, hipY, x + headSplitX, -hipY, w - headSplitX, hipY);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Biped / Heavy / Machine 6-Part Strictly Disjoint Articulation:
  // Every pixel (sx, sy) in [0..w] x [0..h] belongs to EXACTLY ONE part -> 0% ghosting / 0% double hands!
  const headCut = Math.round(h * .34);
  const hipCut = Math.round(h * .70);
  const bodyH = hipCut - headCut;
  const legH = h - hipCut;
  const midX = Math.round(w * .50);
  const armL = Math.round(w * .27);
  const armR = Math.round(w * .73);
  const torsoW = armR - armL;
  const armH = h - headCut;

  // 1. Legs: strictly [armL..midX] and [midX..armR] below hipCut (never touches outer arms!)
  const legs = [
    {sx: armL, sw: midX - armL, rot: legLRot, dy: legLDy, px: -w * .12},
    {sx: midX, sw: armR - midX, rot: legRRot, dy: legRDy, px: w * .12}
  ];
  legs.sort((a, b) => a.dy - b.dy);
  for (const leg of legs) {
    ctx.save();
    ctx.translate(Math.round(leg.px), Math.round(-legH + torsoY * .45 + leg.dy));
    ctx.rotate(leg.rot);
    blit(leg.sx, hipCut, leg.sw, legH, Math.round(x + leg.sx - leg.px), 0, leg.sw, legH);
    ctx.restore();
  }

  // 2. Upper body hierarchy (Left Arm -> Center Torso -> Head -> Right Arm)
  ctx.save();
  ctx.translate(0, Math.round(-legH + torsoY));
  ctx.rotate(torsoRot);
  const shY = Math.round(-bodyH * .82);

  // Left arm & left-side weapon strip: strictly [0..armL] x [headCut..h]
  ctx.save();
  ctx.translate(Math.round(x + armL + armLReach * .55), shY);
  ctx.rotate(armLRot * .82);
  blit(0, headCut, armL, armH, -armL, Math.round(-bodyH - shY), armL, armH);
  ctx.restore();

  // Center torso: strictly [armL..armR] x [headCut..hipCut]
  blit(armL, headCut, torsoW, bodyH, x + armL, -bodyH, torsoW, bodyH);

  // Head: strictly [0..w] x [0..headCut]
  ctx.save();
  ctx.translate(0, Math.round(-bodyH + headY));
  ctx.rotate(headRot);
  blit(0, 0, w, headCut, x, -headCut, w, headCut);
  ctx.restore();

  // Right arm & primary weapon strip: strictly [armR..w] x [headCut..h]
  ctx.save();
  ctx.translate(Math.round(x + armR + armRReach * .80), shY);
  ctx.rotate(armRRot * .82);
  blit(armR, headCut, w - armR, armH, 0, Math.round(-bodyH - shY), w - armR, armH);
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality="high";
  ctx.globalAlpha*=1-defeat*.91;
  if (scene==="entry") ctx.globalAlpha*=.25+.75*sceneT;
  ctx.translate(Math.round(enemy.x+lean+hitX),Math.round(foot-lift+hitY));
  ctx.rotate(tilt * .45);
  ctx.scale(flip*spread,stretch);
  drawSegmentedMobFrame(ctx, frame, w, h, spec, enemy, time, reducedMotion, defeat);
  ctx.restore();
  return {top:foot-lift-h*stretch,w,h};
}

function drawMobLocomotion(ctx,enemy,spec,time,reducedMotion) {
  if(!enemy.mobWalking||reducedMotion)return;
  const a=enemy.mobMoveAngle??enemy.angle,phase=(enemy.mobStride||0)%TAU;
  const back=mobPoint(enemy,a+Math.PI,enemy.radius*.9+5);
  if(spec.body==="float"){
    for(let i=0;i<3;i++){
      const p=mobPoint(back,a+Math.PI,6+i*6);
      fill(ctx,spec.color+"6b",p.x-1,p.y-2-i,2,3);
    }
  }else if(spec.body==="machine"){
    threatLine(ctx,"#b3cfcc74",1,back.x-4,back.y+3,back.x+4,back.y+3);
  }else{
    const side=phase<Math.PI?1:-1,foot=mobPoint(back,a+side*Math.PI/2,enemy.radius*.44);
    for(let i=0;i<3;i++)fill(ctx,"#dbba876c",foot.x-Math.cos(a)*i*4,foot.y-Math.sin(a)*i*4,2+i%2,2);
  }
}

function drawBossTrueForm(ctx, enemy, spec, time, reducedMotion) {
  const phase = enemy.bossPhase || 1;
  if (!spec.boss || phase < 2) return;
  const r = enemy.radius;
  const p3 = phase >= 3;
  const flap = reducedMotion ? 0 : Math.sin(time * (p3 ? 7.5 : 5.2)) * (p3 ? 11 : 7);
  const cy = enemy.y - r * 0.55;
  ctx.save();
  if (spec.id === "b14") {
    // Arlecchino: flapping crimson-black blood-wings + glowing X-eye halo.
    const span = r * (p3 ? 2.55 : 2.05);
    for (const s of [-1, 1]) {
      poly(ctx, "#23070ecc", [
        [enemy.x + s * 8, cy], [enemy.x + s * span * .65, cy - 28 + flap],
        [enemy.x + s * span, cy - 10 + flap * 1.4], [enemy.x + s * span * .82, cy + 16 + flap * .6],
        [enemy.x + s * span * .45, cy + 20]
      ], "#ff334d", 2.2);
      line(ctx, "#ff6b7d", 1.8, enemy.x + s * 10, cy, enemy.x + s * span * .92, cy - 8 + flap * 1.3);
    }
    if (p3) {
      circle(ctx, enemy.x, cy - 18, 16, "#2c060f88", "#ff3b52", 2);
      line(ctx, "#ff4a62", 2.4, enemy.x - 10, cy - 28, enemy.x + 10, cy - 8);
      line(ctx, "#ff4a62", 2.4, enemy.x + 10, cy - 28, enemy.x - 10, cy - 8);
    }
  } else if (spec.id === "b06") {
    // Raiden Shogun: giant violet Chakra Ring (诸愿百眼之轮) with 6 glowing tomoe.
    const ringR = r * (p3 ? 1.85 : 1.5);
    const ry = cy - 12;
    circle(ctx, enemy.x, ry, ringR, "#3d126e22", "#d49eff", p3 ? 3.5 : 2.6);
    circle(ctx, enemy.x, ry, ringR * .84, null, "#f6e5ffaa", 1.4);
    for (let i = 0; i < 6; i++) {
      const a = time * (p3 ? 1.5 : .8) + i * TAU / 6;
      circle(ctx, enemy.x + Math.cos(a) * ringR, ry + Math.sin(a) * ringR, p3 ? 6.5 : 5, "#250b42", "#f0d4ff", 2);
    }
  } else if (spec.id === "b11") {
    // Signora: fiery Crimson Witch of Embers phoenix moth-wings.
    const span = r * (p3 ? 2.45 : 1.95);
    for (const s of [-1, 1]) {
      poly(ctx, "#ff4e1c77", [
        [enemy.x + s * 6, cy + 4], [enemy.x + s * span * .75, cy - 34 + flap],
        [enemy.x + s * span, cy - 4 + flap * 1.3], [enemy.x + s * span * .72, cy + 28 + flap * .5],
        [enemy.x + s * 10, cy + 16]
      ], "#ffe084", 2);
    }
  } else if (spec.id === "b13") {
    // Childe: Abyssal Foul Legacy electro-hydro cloak arcs.
    for (let i = 0; i < (p3 ? 6 : 4); i++) {
      const a = time * 3.8 + i * TAU / (p3 ? 6 : 4);
      const p1 = mobPoint({x: enemy.x, y: cy}, a, r * .8);
      const p2 = mobPoint({x: enemy.x, y: cy}, a + .4, r * (p3 ? 1.7 : 1.35));
      line(ctx, i % 2 ? "#c58cff" : "#5ceeff", 2.4, p1.x, p1.y, p2.x, p2.y);
    }
  } else if (["b10", "b15", "b02", "b12"].includes(spec.id) || spec.body === "machine") {
    // Mechanical Bosses: floating 4-turret energy halo array.
    const count = p3 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const a = time * (p3 ? 1.8 : 1.1) + i * TAU / count;
      const tx = enemy.x + Math.cos(a) * (r + 22), ty = cy + Math.sin(a) * (r * .72);
      line(ctx, spec.color + "66", 1.5, enemy.x, cy, tx, ty);
      poly(ctx, "#222938", [[tx, ty - 8], [tx + 8, ty], [tx, ty + 8], [tx - 8, ty]], "#ffe28a", 1.8);
      fill(ctx, spec.color, Math.round(tx) - 2, Math.round(ty) - 2, 4, 4);
    }
  } else {
    // Dragons, Wolves, Whales & World Leaders: elemental wings / dorsal spikes / crown halo.
    const span = r * (p3 ? 2.2 : 1.65);
    for (const s of [-1, 1]) {
      poly(ctx, spec.color + (p3 ? "66" : "44"), [
        [enemy.x + s * 8, cy + 4], [enemy.x + s * span * .72, cy - 22 + flap],
        [enemy.x + s * span, cy - 4 + flap * 1.2], [enemy.x + s * span * .55, cy + 16]
      ], p3 ? "#ffe89e" : spec.color, p3 ? 2 : 1.4);
    }
  }
  ctx.restore();
}

function mobWeaponCategory(spec) {
  // All monster sprites already carry their authentic pixel-art weapons; never overlay procedural cartoon gear.
  return null;
}

function drawMobHeldGear(ctx, enemy, spec, time, reducedMotion) {
  const kind = mobWeaponCategory(spec);
  if (!kind) return;
  const move = enemy.mobAttack;
  const phase = move?.phase;
  const pose = move ? clamp(1 - move.left / Math.max(.001, move.duration), 0, 1) : 0;
  // Pure elemental entities (Hypostases, Specters, Dragons, etc.) only manifest floating energy orbs when casting!
  if (kind === "orb" && phase !== "windup" && phase !== "active") return;
  if (kind === "cannon" && phase !== "windup" && phase !== "active") return;
  const a = enemy.angle || 0;
  const r = enemy.radius;
  const side = Math.cos(a) < 0 ? -1 : 1;
  const color = (spec.id === "b11" && (enemy.bossPhase || 1) >= 2) ? "#ff683b" : spec.color;
  const len = Math.max(18, Math.min(48, r * (spec.weekly ? 1.35 : spec.boss ? 1.15 : 1.05)));
  let swing = Math.sin(time * 3.5 + enemy.id) * .08;
  let reach = r * .72;
  let glowHot = false;
  if (phase === "windup") {
    swing = -side * (0.85 + pose * 0.65);
    reach = r * (.62 - pose * .15);
    glowHot = pose > .45;
  } else if (phase === "active") {
    swing = side * (1.25 - pose * .3);
    reach = r * 1.08;
    glowHot = true;
  } else if (phase === "recover" || phase === "link") {
    swing = side * (1.15 * (1 - pose));
    reach = r * (.95 - pose * .2);
  }
  const hx = enemy.x + Math.cos(a) * reach;
  const hy = enemy.y - r * .18 + Math.sin(a) * reach * .72;
  ctx.save();
  ctx.translate(Math.round(hx), Math.round(hy));
  ctx.rotate(a + swing);
  if (kind === "orb") {
    ctx.rotate(-swing);
    const sz = 5 + pose * 4;
    glow(ctx, color + "77", 0, 0, sz * 2.6);
    poly(ctx, color, [[0, -sz], [sz, 0], [0, sz], [-sz, 0]], "#fff6db", 1.5);
  } else if (kind === "scythe") {
    line(ctx, "#16070d", 5.5, -len * .45, 0, len * .85, 0);
    line(ctx, "#8c1a2e", 2.5, -len * .42, 0, len * .82, 0);
    poly(ctx, glowHot ? "#ff3852" : "#d9213c", [
      [len * .62, -2], [len * 1.12, -len * .52], [len * .76, -len * .22], [len * .42, 3]
    ], "#16070d", 2);
    line(ctx, "#ffd6dc", 1.8, len * .66, -3, len * 1.08, -len * .48);
  } else if (kind === "katana" || kind === "dualBlade") {
    const drawBlade = (oy) => {
      line(ctx, "#161122", 6, -4, oy, len, oy);
      poly(ctx, glowHot ? color : "#dce6f2", [
        [0, oy - 2.4], [len * .88, oy - 2.2], [len + 5, oy], [len * .88, oy + 2.2], [0, oy + 2.4]
      ], "#161122", 1.4);
      line(ctx, "#ffffff", 1.3, 2, oy - .8, len * .92, oy - .8);
      fill(ctx, "#ffd478", -3, oy - 4, 4, 8);
    };
    drawBlade(0);
    if (kind === "dualBlade") {
      ctx.rotate(-.45 * side);
      drawBlade(side * 9);
    }
  } else if (kind === "club") {
    line(ctx, "#1a1314", 6, -4, 0, len * .72, 0);
    line(ctx, "#8c5c38", 3, -3, 0, len * .68, 0);
    poly(ctx, glowHot ? color : "#7d5133", [
      [len * .46, -6], [len * .95, -8], [len, 0], [len * .95, 8], [len * .46, 6]
    ], "#1a1314", 2);
    if (glowHot) line(ctx, "#fff2c6", 2, len * .55, -5, len * .95, -5);
  } else if (kind === "bow") {
    ctx.rotate(-swing * .7);
    ctx.beginPath();
    ctx.arc(-4, 0, len * .56, -1.15, 1.15);
    ctx.strokeStyle = "#191321"; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = "#c99257"; ctx.lineWidth = 2.4; ctx.stroke();
    const pull = phase === "windup" ? pose * 9 : 0;
    line(ctx, "#e6eef5", 1.2, -4 + Math.cos(1.15) * len * .56, -Math.sin(1.15) * len * .56, -4 - pull, 0);
    line(ctx, "#e6eef5", 1.2, -4 + Math.cos(1.15) * len * .56, Math.sin(1.15) * len * .56, -4 - pull, 0);
    if (phase === "windup" || glowHot) {
      line(ctx, color, 3, -4 - pull, 0, len * .68, 0);
      line(ctx, "#fff6d6", 1.4, -2 - pull, 0, len * .65, 0);
    }
  } else if (kind === "cannon") {
    ctx.rotate(-swing * .8);
    poly(ctx, "#323c4e", [[-4, -6], [len * .76, -5], [len * .76, 5], [-4, 6]], "#141923", 2);
    fill(ctx, glowHot ? "#fff2c4" : color, Math.round(len * .55), -3, Math.round(len * .22), 6);
    if (phase === "windup" && !reducedMotion) {
      line(ctx, "#ff4d5eaa", 1.5 + pose * 1.5, len * .78, 0, len * .78 + 110 * pose, 0);
    }
  } else if (kind === "claws") {
    if (glowHot || phase === "windup" || phase === "active" || enemy.mobForm) {
      for (const oy of [-6, 0, 6]) {
        poly(ctx, glowHot ? "#fff4d4" : color, [
          [0, oy - 1.5], [len * .72, oy - .8], [len * .95, oy], [len * .72, oy + 1.5], [0, oy + 1.5]
        ], "#16101e", 1.2);
      }
    }
  }
  ctx.restore();
}

function drawMobPreparation(ctx,enemy,spec,reducedMotion) {
  const move=enemy.mobAttack;
  if(!move||move.phase!=="windup")return;
  const progress=clamp(1-move.left/Math.max(.001,move.duration),0,1);
  const style=move.style,a=move.angle,r=enemy.radius;
  const element=normalizeElement(mobAudioDetails(enemy,style).element);
  const color=element&&element!=="physical"?ROSTER_COLORS[element]||spec.color:spec.color;
  const hand=mobPoint(enemy,a,r*.72);
  ctx.save();ctx.globalAlpha*=.50+progress*.5;
  if(["sector","rush"].includes(style.shape)&&style.cue!=="roll"){
    const tip=mobPoint(hand,a,r*.6+4);
    if(style.cue==="shield"){
      ctx.beginPath();ctx.arc(enemy.x,enemy.y,r+7,a-.72,a+.72);
      ctx.strokeStyle="#e8bd84";ctx.lineWidth=3;ctx.stroke();
    }else{
      const side=mobPoint(tip,a+Math.PI/2,6+progress*4),other=mobPoint(tip,a-Math.PI/2,6+progress*4);
      line(ctx,color,2,side.x,side.y,other.x,other.y);
      poly(ctx,"#fff2c4",[[tip.x,tip.y-3],[tip.x+3,tip.y],[tip.x,tip.y+3],[tip.x-3,tip.y]]);
    }
  }else if(style.shape==="shots"&&style.cue==="arrow"){
    line(ctx,"#fff2d3",2,hand.x,hand.y,hand.x+Math.cos(a)*(8+progress*9),hand.y+Math.sin(a)*(8+progress*9));
    line(ctx,color,1,hand.x-4,hand.y-5,hand.x+4,hand.y+5);
  }else if(["jump","spin","circle"].includes(style.shape)){
    for(let i=0;i<3;i++){
      const point=mobPoint(enemy,a+Math.PI+(i-1)*.64,r+6+progress*5);
      fill(ctx,color,point.x-2,point.y-1,4,3);
    }
  }else{
    const orb=mobPoint(enemy,a,r*.82+3),size=3+progress*5;
    poly(ctx,color,[[orb.x,orb.y-size],[orb.x+size,orb.y],[orb.x,orb.y+size],[orb.x-size,orb.y]],"#fff1cc",1);
    if(!reducedMotion){
      for(let i=0;i<3;i++){
        const p=mobPoint(orb,i*TAU/3+progress*2,size+4);
        fill(ctx,color,p.x-1,p.y-1,3,3);
      }
    }
  }
  ctx.restore();
}

function drawMobFormAura(ctx,enemy,spec,time,reducedMotion) {
  const form = enemy.mobForm;
  const r = enemy.radius;
  if (enemy.mobFormFlash > 0) {
    const t = clamp(enemy.mobFormFlash / .58, 0, 1);
    const meta = (typeof MOB_FORM_META !== "undefined" && MOB_FORM_META[form]) || {color:"#ff6542"};
    circle(ctx, enemy.x, enemy.y, r + 14 + (1 - t) * 28, meta.color + "30", meta.color, 3 * t + 1);
  }
  if (spec.boss && (enemy.bossPhase || 1) >= 2) {
    const p3 = (enemy.bossPhase || 1) >= 3;
    const outerR = r + (p3 ? 25 : 18);
    circle(ctx, enemy.x, enemy.y + 4, outerR, spec.color + (p3 ? "28" : "1a"), p3 ? "#ffe184dd" : spec.color + "cc", p3 ? 2.8 : 2.2);
    for (let i = 0; i < (p3 ? 8 : 6); i++) {
      const a = time * (p3 ? 1.8 : 1.1) + i * TAU / (p3 ? 8 : 6);
      const p1 = mobPoint(enemy, a, outerR - 4), p2 = mobPoint(enemy, a, outerR + (p3 ? 8 : 5));
      line(ctx, i % 2 ? "#fff2c6" : spec.color, p3 ? 2.4 : 1.8, p1.x, p1.y, p2.x, p2.y);
    }
    if (p3 && !reducedMotion) {
      // Weekly Boss Phase-3 Apex Wing/Halo Crown behind the boss.
      const hy = enemy.y - r * 0.72;
      for (const s of [-1, 1]) {
        poly(ctx, spec.color + "66", [
          [enemy.x + s * 10, hy], [enemy.x + s * (r + 18), hy - 22],
          [enemy.x + s * (r + 28), hy - 6], [enemy.x + s * (r + 12), hy + 10]
        ], "#ffe89e", 1.5);
      }
      for (let i = 0; i < 5; i++) {
        const rx = enemy.x + Math.cos(time * 2.2 + i * 1.3) * (r + 14);
        const ry = enemy.y - ((time * 34 + i * 14) % 44);
        fill(ctx, i % 2 ? "#ffe89e" : spec.color, Math.round(rx) - 2, Math.round(ry) - 2, 3, 4);
      }
    }
  }
  if (!form) return;
  const pulse = 1 + Math.sin(time * 7 + enemy.id) * .10;
  if (form === "fury") {
    circle(ctx, enemy.x, enemy.y + 2, r * pulse + 9, "#ff4b2b22", "#ff7744bb", 2.4);
    if (!reducedMotion) {
      for (let i = 0; i < 4; i++) {
        const a = time * 2.8 + i * TAU / 4;
        const px = enemy.x + Math.cos(a) * (r + 8);
        const py = enemy.y - 4 - ((time * 26 + i * 9) % 22);
        fill(ctx, i % 2 ? "#ff683b" : "#ffd278", Math.round(px) - 2, Math.round(py) - 2, 3, 4);
      }
    }
  } else if (form === "phantom") {
    for (let i = 0; i < 2; i++) {
      const a = time * 4.2 + i * Math.PI;
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, r + 9, a, a + 1.35);
      ctx.strokeStyle = i ? "#ffffffcc" : "#5ceeffcc";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  } else if (form === "overcharge") {
    circle(ctx, enemy.x, enemy.y + 4, r + 12, "#a35cff1c", "#d39bffcc", 2);
    for (let i = 0; i < 3; i++) {
      const a = time * 2.4 + i * TAU / 3;
      const px = enemy.x + Math.cos(a) * (r + 14), py = enemy.y - 6 + Math.sin(a) * (r * .58);
      poly(ctx, spec.color, [[px,py-5],[px+4,py],[px,py+5],[px-4,py]], "#fff3d6", 1.2);
    }
  } else if (form === "overdrive") {
    for (let i = 0; i < 4; i++) {
      const a = time * 2.6 + i * TAU / 4;
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, r + 11, a, a + .85);
      ctx.strokeStyle = i % 2 ? "#ffd466dd" : "#7ad8ffdd";
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  } else if (form === "armored") {
    for (let i = 0; i < 4; i++) {
      const a = time * 1.4 + i * TAU / 4;
      const px = enemy.x + Math.cos(a) * (r + 11), py = enemy.y + Math.sin(a) * (r * .65);
      poly(ctx, "#ffd57a88", [[px,py-5],[px+5,py],[px,py+5],[px-5,py]], "#2a1d14", 1.2);
    }
  }
}

function drawRegionalMob(ctx,enemy,time,reducedMotion) {
  const spec=ENEMIES[enemy.kind],r=enemy.radius;
  if (enemy.hp<=0) return;
  shadow(ctx,enemy.x,enemy.y+r*.66,Math.max(r+3,spec.size*.23),r*.26);
  drawMobLocomotion(ctx,enemy,spec,time,reducedMotion);
  if (spec.boss && enemy.mobAttack?.phase==="active" && enemy.mobAttack.style.shape==="rush") {
    const a=enemy.mobAttack.angle;
    for(let i=0;i<4;i++){
      const start=mobPoint(enemy,a, -r-i*13),end=mobPoint(enemy,a,-r-38-i*14);
      line(ctx,spec.color+"83",3-i*.45,start.x+Math.sin(a)*i*6,start.y-Math.cos(a)*i*6,end.x,end.y);
    }
  }
  if (enemy.mobWeakUntil>time) {
    circle(ctx,enemy.x,enemy.y,r+17,"#fcd98a25","#ffdc89",3);
    for(let i=0;i<4;i++){
      const point=mobPoint(enemy,i*TAU/4+time*1.4,r+18);
      poly(ctx,"#ffebaa",[[point.x,point.y-5],[point.x+5,point.y],[point.x,point.y+5],[point.x-5,point.y]]);
    }
  }
  if (enemy.elite) {
    circle(ctx,enemy.x,enemy.y+4,r+8,"#d899472b","#ffce84",2.2);
  }
  if (enemy.slow>0) circle(ctx,enemy.x,enemy.y,r+7,null,"#b1ebffaa",2);
  drawMobFormAura(ctx,enemy,spec,time,reducedMotion);
  drawBossTrueForm(ctx,enemy,spec,time,reducedMotion);
  if (enemy.mobWard>0) {
    const ward=MOB_WARDS[spec.state];
    circle(ctx,enemy.x,enemy.y-r*.18,r+12,ward.color+"25",ward.color+"ae",2);
    for (let i=0;i<5;i++) {
      const a=time*.45+i*TAU/5;
      const p=mobPoint(enemy,a,r+12);
      fill(ctx,ward.color,p.x-2,p.y-2,4,4);
    }
  }
  if (spec.state==="chant" && enemy.mobAttack?.phase==="windup") {
    const move=enemy.mobAttack;
    const phase=clamp(1-move.left/move.duration,0,1);
    circle(ctx,enemy.x,enemy.y+4,r+14+phase*9,null,spec.color+"b8",2);
    for(let i=0;i<4;i++){
      const a=time*1.9+i*TAU/4;
      const point=mobPoint(enemy,a,r+16);
      poly(ctx,spec.color,[[point.x,point.y-4],[point.x+4,point.y],[point.x,point.y+4],[point.x-4,point.y]]);
    }
  }
  if (spec.behavior==="shield" && !["recover","active"].includes(enemy.mobAttack?.phase)) {
    ctx.beginPath();
    ctx.arc(enemy.x,enemy.y,r+5,enemy.angle-1.14,enemy.angle+1.14);
    ctx.strokeStyle="#f4d49ad0";ctx.lineWidth=3;ctx.stroke();
  }
  const bounds=regionalMobSprite(ctx,spec,enemy,reducedMotion,0,time);
  if (!bounds) {
    const fallback=ACTOR_IMAGES[spec.behavior]||ACTOR_IMAGES.crawler;
    drawPixelActor(ctx,fallback,enemy.x,enemy.y,2,false,0,enemy.flash>0);
  }
  drawMobHeldGear(ctx,enemy,spec,time,reducedMotion);
  drawMobPreparation(ctx,enemy,spec,reducedMotion);
  // Active melee weapon-swing arc so armed mobs & bosses visibly slash through the air with their swinging arms.
  if (!reducedMotion && enemy.mobAttack?.phase === "active") {
    const mv = enemy.mobAttack;
    const shape = mv.style?.shape || "", cue = mv.style?.cue || "";
    if (["sector", "spin"].includes(shape) || ["cleave", "swing", "thrust", "claw", "tail"].includes(cue)) {
      const p = clamp(1 - mv.left / Math.max(.001, mv.duration), 0, 1);
      const a = mv.angle ?? enemy.angle;
      const arcR = Math.max(r + 16, Math.min((mv.style?.range || r + 28) * 0.78, r + (spec.boss ? 56 : 36)));
      ctx.save();
      ctx.globalAlpha = Math.max(0.18, 1 - p * 0.75);
      if (cue === "thrust") {
        const tipX = enemy.x + Math.cos(a) * (arcR + 12 * (1 - p));
        const tipY = enemy.y - r * 0.15 + Math.sin(a) * (arcR + 12 * (1 - p));
        line(ctx, spec.color, spec.boss ? 9 : 6, enemy.x + Math.cos(a) * r * 0.4, enemy.y - r * 0.15 + Math.sin(a) * r * 0.4, tipX, tipY);
        line(ctx, "#fffdf0", spec.boss ? 3.5 : 2.4, enemy.x + Math.cos(a) * r * 0.5, enemy.y - r * 0.15 + Math.sin(a) * r * 0.5, tipX, tipY);
      } else {
        const sweep = (mv.style?.spread || 0.95) * (shape === "spin" ? 1.6 : 1.05);
        const startA = a - sweep + p * sweep * 0.55;
        const endA = a + sweep * (0.35 + p * 0.65);
        ctx.strokeStyle = spec.color;
        ctx.lineWidth = (spec.boss ? 10 : 6.5) * (1 - p * 0.45);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y - r * 0.12, arcR, startA, endA);
        ctx.stroke();
        ctx.strokeStyle = "#fffbe8";
        ctx.lineWidth = (spec.boss ? 4 : 2.5) * (1 - p * 0.45);
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y - r * 0.12, arcR - 2, startA + 0.12, endA);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // Imminent strike predator glint (< 0.36s before attack releases) so lethal attacks feel sharp and readable.
  if (enemy.mobAttack?.phase === "windup" && enemy.mobAttack.left > 0 && enemy.mobAttack.left <= 0.36) {
    const flashRatio = 1 - enemy.mobAttack.left / 0.36;
    const isHeavy = spec.boss || enemy.elite || ["cleave","stomp","rush","dive","beam","meteor"].includes(enemy.mobAttack.style.cue);
    ctx.save();
    ctx.globalAlpha = 0.60 + flashRatio * 0.40;
    circle(ctx, enemy.x, enemy.y - r * 0.35, r + 8 + (1 - flashRatio) * 18, null, isHeavy ? "#ff2e4c" : "#ff5a6b", isHeavy ? 3.2 : 2.4);
    if (!reducedMotion && flashRatio > 0.35) {
      const sy = enemy.y - r - 14;
      const arm = isHeavy ? 14 : 10;
      glow(ctx, "#ff3b5288", enemy.x, sy, arm * 1.4);
      line(ctx, "#ff3b52", 4.5, enemy.x - arm, sy, enemy.x + arm, sy);
      line(ctx, "#ff3b52", 4.5, enemy.x, sy - arm, enemy.x, sy + arm);
      line(ctx, "#fffbe0", 2.2, enemy.x - arm * .85, sy, enemy.x + arm * .85, sy);
      line(ctx, "#fffbe0", 2.2, enemy.x, sy - arm * .85, enemy.x, sy + arm * .85);
    }
    ctx.restore();
  }
  if (enemy.galleryBurn) {
    poly(ctx,"#ff8049",[[enemy.x+r,enemy.y-15],[enemy.x+r+5,enemy.y-7],
      [enemy.x+r+2,enemy.y+1],[enemy.x+r-5,enemy.y+1]]);
  }
  const y=Math.max(FIELD.top+30,(bounds?.top??enemy.y-r*2)-9);
  if (enemy.elite) {
    const cy = y - 18;
    poly(ctx, "#ffd66b", [[enemy.x, cy - 5], [enemy.x + 5, cy], [enemy.x, cy + 4], [enemy.x - 5, cy]], "#2a1a10", 1.2);
  }
  const bossStageTag = spec.boss && (enemy.bossPhase || 1) >= 2
    ? ` · ${(enemy.bossPhase >= 3 ? "三阶" : "二阶")}${enemy.bossFormTitle ? `[${enemy.bossFormTitle}]` : ""}`
    : "";
  const formTag = bossStageTag || (enemy.mobForm && typeof MOB_FORM_META !== "undefined" && MOB_FORM_META[enemy.mobForm]
    ? " · " + MOB_FORM_META[enemy.mobForm].label
    : (enemy.mobFury ? " · 狂暴" : ""));
  const label=spec.name+(enemy.mobWeakUntil>time?" · 破绽":enemy.mobStagger>0?" · 破防":enemy.mobCocoonTime>0?" · 蓄能":
    enemy.mobAttack?.phase==="recover"&&enemy.mobAttack.interrupted?" · 打断":enemyExposure(enemy,time)>1?" · 收招破绽":formTag);
  ctx.font=enemy.elite?"bold 11px Microsoft YaHei,sans-serif":"10px Microsoft YaHei,sans-serif";
  const labelKey=ctx.font+"/"+label;
  let width=monsterLabelWidths.get(labelKey);
  if(width===undefined){
    width=Math.max(34,Math.ceil(ctx.measureText(label).width)+10);
    monsterLabelWidths.set(labelKey,width);
    if(monsterLabelWidths.size>512)monsterLabelWidths.delete(monsterLabelWidths.keys().next().value);
  }
  enemy._nameplateTop = y - 12;
  fill(ctx,"#17212bdc",enemy.x-width/2,y-12,width,13);
  fill(ctx,enemy.elite?"#ffcf89":spec.color,enemy.x-width/2,y-12,2,13);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#f9f1da";
  ctx.fillText(label,Math.round(enemy.x),Math.round(y-5));
  if (enemy.hp<enemy.maxHp || enemy.elite || spec.boss) {
    fill(ctx,"#221c2b",enemy.x-r,y+3,r*2,5);
    fill(ctx,spec.color,enemy.x-r+1,y+4,(r*2-2)*enemy.hp/enemy.maxHp,3);
  }
  if (enemy.mobWard>0) {
    fill(ctx,"#182b35",enemy.x-r,y+9,r*2,4);
    fill(ctx,MOB_WARDS[spec.state].color,enemy.x-r+1,y+10,(r*2-2)*enemy.mobWard/enemy.mobWardMax,2);
  }
}

function drawMobImpact(ctx,item) {
  const move=item.move,style=move.style,ratio=clamp(item.age/item.life,0,1);
  const color=item.color;
  ctx.save();ctx.globalAlpha=1-ratio*.92;
  if (style.shape==="sector") {
    if (style.cue==="thrust" || style.cue==="shield") {
      const end=mobPoint(move.origin,move.angle,style.range);
      line(ctx,"#160e20",style.cue==="shield"?24:15,move.origin.x,move.origin.y,end.x,end.y);
      line(ctx,color,style.cue==="shield"?19:11,move.origin.x,move.origin.y,end.x,end.y);
      line(ctx,"#fffdf0",3.5,move.origin.x,move.origin.y,end.x,end.y);
    } else if (style.cue==="claw") {
      // Three parallel raking beast claw arcs with dark rim + bright core.
      for (let c = -1; c <= 1; c++) {
        const rad = style.range * (.66 + c * .14 + .18 * ratio);
        ctx.beginPath();
        ctx.arc(move.origin.x, move.origin.y, rad, move.angle - style.spread * .95, move.angle + style.spread * .95);
        ctx.strokeStyle = "#160e20"; ctx.lineWidth = 10 * (1 - ratio) + 3; ctx.stroke();
        ctx.strokeStyle = color; ctx.lineWidth = 6 * (1 - ratio) + 2; ctx.stroke();
        ctx.strokeStyle = "#fff8dc"; ctx.lineWidth = 2; ctx.stroke();
      }
    } else {
      const rad = style.range * (.78 + .22 * ratio);
      ctx.beginPath();ctx.arc(move.origin.x,move.origin.y,rad,move.angle-style.spread,move.angle+style.spread);
      ctx.strokeStyle="#160e20";ctx.lineWidth=16*(1-ratio)+4;ctx.stroke();
      ctx.strokeStyle=color;ctx.lineWidth=12*(1-ratio)+2.5;ctx.stroke();
      ctx.strokeStyle="#fffdf0";ctx.lineWidth=3*(1-ratio)+1.2;ctx.stroke();
      if (["cleave","tail"].includes(style.cue)) {
        ctx.beginPath();
        ctx.arc(move.origin.x,move.origin.y,style.range*(.52+.18*ratio),
          move.angle-style.spread*.82,move.angle+style.spread*.82);
        ctx.strokeStyle=color+"bb";ctx.lineWidth=6*(1-ratio)+1.5;ctx.stroke();
      }
    }
  } else if (["circle","target","jump","zone","spin"].includes(style.shape)) {
    const p=move.point,r=style.radius;
    circle(ctx,p.x,p.y,r*(.45+.58*ratio),color+"36",color,3.5);
    circle(ctx,p.x,p.y,r*(.30+.48*ratio),null,"#fff6d6",2);
    // Sky-to-ground lightning pillar!
    if (style.cue==="lightning") {
      const topY = p.y - 240;
      let lx = p.x + (ratio < .5 ? -10 : 10), ly = topY;
      for (let s = 1; s <= 6; s++) {
        const nx = s === 6 ? p.x : p.x + (s % 2 ? 16 : -16) * (1 - ratio * .4);
        const ny = topY + (p.y - topY) * s / 6;
        line(ctx, "#1b0b33", 13 * (1 - ratio) + 3, lx, ly, nx, ny);
        line(ctx, color, 8 * (1 - ratio) + 2, lx, ly, nx, ny);
        line(ctx, "#ffffff", 3.5 * (1 - ratio) + 1, lx, ly, nx, ny);
        lx = nx; ly = ny;
      }
    } else if (style.cue==="meteor" || style.cue==="stomp" || style.cue==="dive") {
      // Descending meteor rock + jagged earth fissures!
      if (style.cue==="meteor" && ratio < .65 && typeof drawStoneMeteor === "function") {
        const fall = Math.min(1, ratio / .42);
        drawStoneMeteor(ctx, p.x + (1 - fall) * 55, p.y - (1 - fall) * 180, Math.max(14, r * .44), color);
      }
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + .2;
        const mid = mobPoint(p, a + .12, r * (.42 + .22 * ratio));
        const out = mobPoint(p, a, r * (.85 + .22 * ratio));
        line(ctx, "#1d1218", 4, p.x, p.y, mid.x, mid.y);
        line(ctx, "#ffe0a1", 2.2, p.x, p.y, mid.x, mid.y);
        line(ctx, color, 2.4, mid.x, mid.y, out.x, out.y);
      }
    } else if (style.cue==="ice" || style.cue==="frost") {
      // Erupting 3D-shaded pixel ice spires!
      for (let i = 0; i < 5; i++) {
        const ox = (i - 2) * r * .34, oy = (i % 2 ? 6 : -4);
        const sh = (24 + (i % 3) * 12) * Math.sin(Math.min(1, ratio * 1.4) * Math.PI * .7);
        poly(ctx, "#8ee4ff", [[p.x+ox-8,p.y+oy],[p.x+ox,p.y+oy-sh],[p.x+ox+8,p.y+oy]], "#14273b", 1.8);
        poly(ctx, "#e8fbff", [[p.x+ox-4,p.y+oy],[p.x+ox,p.y+oy-sh+2],[p.x+ox+1,p.y+oy]]);
      }
    }
    if (style.cue==="bomb") circle(ctx,p.x,p.y,Math.max(3,r*.63*(1-ratio)),color+"68","#fff0ba",3);
    drawMobElementImpact(ctx,style.cue,p,r,color,ratio);
    if(style.shape==="spin"){
      for(let i=0;i<2;i++){
        ctx.beginPath();ctx.arc(p.x,p.y,r*.75+i*5,ratio*TAU+i*Math.PI,ratio*TAU+i*Math.PI+1.7);
        ctx.strokeStyle=i?"#fff1d0":color;ctx.lineWidth=i?2:5;ctx.stroke();
      }
    }
  } else if (style.shape==="beam") {
    line(ctx,"#160f22",style.width*2.3,move.origin.x,move.origin.y,move.point.x,move.point.y);
    line(ctx,color+"99",style.width*1.9,move.origin.x,move.origin.y,move.point.x,move.point.y);
    line(ctx,color,style.width,move.origin.x,move.origin.y,move.point.x,move.point.y);
    line(ctx,"#fffef2",Math.max(3,style.width*.28),move.origin.x,move.origin.y,move.point.x,move.point.y);
    circle(ctx, move.point.x, move.point.y, style.width * (1.2 + ratio * .7), color + "55", "#fff4d2", 2.5);
    if (["fire","water","lightning"].includes(style.cue)) {
      for(let i=0;i<7;i++){
        const length=move.length*(i+1)/8;
        const point=mobPoint(move.origin,move.angle,length);
        const side=mobPoint(point,move.angle+Math.PI/2,Math.sin(i*2+ratio*TAU)*style.width*.8);
        if(style.cue==="lightning"){
          const next=mobPoint(side,move.angle,move.length/9);
          line(ctx,"#f4dbff",2,point.x,point.y,side.x,side.y);line(ctx,color,3,side.x,side.y,next.x,next.y);
        }else if(style.cue==="water"){
          ctx.beginPath();ctx.arc(side.x,side.y,6+ratio*6,0,TAU);ctx.strokeStyle="#ccf7ff";ctx.lineWidth=1.8;ctx.stroke();
        }else{
          poly(ctx,"#ffe4a4",[[point.x-3,point.y],[side.x,side.y-5],[side.x+5,side.y+4],[point.x,point.y+3]]);
        }
      }
    }
  } else if (style.shape==="shots" || style.shape==="ring") {
    for(const angle of move.angles) {
      const a=mobPoint(move.origin,angle,12),b=mobPoint(move.origin,angle,25+ratio*14);
      line(ctx,color,3,a.x,a.y,b.x,b.y);
    }
  }else if(style.shape==="rush"){
    const point=move.point;
    const reach=(style.width||20)*(0.7+ratio*.6);
    for(const sign of [-1,1]){
      const a=move.angle+sign*.53,edge=mobPoint(point,a,reach),back=mobPoint(point,a+Math.PI,reach*.66);
      poly(ctx,color+"a6",[[back.x,back.y],[point.x,point.y-6],[edge.x,edge.y],[point.x,point.y+6]]);
    }
    circle(ctx,point.x,point.y,reach*.7,null,"#fff1b8",2);
  }
  ctx.restore();
}

function drawMobElementImpact(ctx,cue,point,r,color,t) {
  if(!["ice","frost","lightning","root","meteor","fire","void","water"].includes(cue))return;
  const stick=1-t;
  for(let i=0;i<6;i++){
    const a=i*TAU/6+t*.25,p=mobPoint(point,a,r*(.38+.21*t));
    if(cue==="ice"||cue==="frost"){
      const h=18+14*stick;
      poly(ctx,"#b9ebff",[[p.x-5,p.y],[p.x+2,p.y-h],[p.x+7,p.y-5],[p.x+3,p.y+3]],"#effbff",1.2);
      line(ctx,"#7ac8eb",1,p.x+2,p.y-h+6,p.x,p.y);
    }else if(cue==="lightning"){
      const top={x:p.x+7,y:p.y-35*stick-9},bend={x:p.x-6,y:p.y-13*stick-4};
      line(ctx,color,5,top.x,top.y,bend.x,bend.y);line(ctx,color,3,bend.x,bend.y,p.x,p.y);
      line(ctx,"#fcf5ff",1.5,top.x,top.y,bend.x,bend.y);line(ctx,"#fcf5ff",1.5,bend.x,bend.y,p.x,p.y);
    }else if(cue==="fire"){
      const h=13+25*stick;
      poly(ctx,"#e86c44",[[p.x-7,p.y],[p.x-5,p.y-h*.5],[p.x-1,p.y-h],[p.x+5,p.y-h*.48],[p.x+6,p.y]]);
      poly(ctx,"#ffda8a",[[p.x-3,p.y],[p.x,p.y-h*.55],[p.x+3,p.y]]);
    }else if(cue==="root"){
      const end=mobPoint(p,a+.3,r*.30*stick+3);
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x-8,p.y-19*stick,end.x,end.y-12);
      ctx.strokeStyle="#72b95f";ctx.lineWidth=3;ctx.stroke();
      poly(ctx,"#dbec9b",[[end.x,end.y-12],[end.x+5,end.y-17],[end.x+7,end.y-10],[end.x+1,end.y-8]]);
    }else if(cue==="water"){
      ctx.beginPath();ctx.arc(p.x,p.y,8+12*t,a-.8,a+.8);
      ctx.strokeStyle="#bbf3ff";ctx.lineWidth=3;ctx.stroke();
      circle(ctx,p.x-3,p.y-9*stick,3,"#8adcf1","#e5faff",1);
    }else if(cue==="meteor"){
      const top={x:p.x+8*stick,y:p.y-45*stick};
      line(ctx,"#f5bc79",4,p.x,p.y,top.x,top.y);
      poly(ctx,"#b58b69",[[top.x-5,top.y],[top.x,top.y-6],[top.x+6,top.y-1],[top.x+2,top.y+6]],"#ffcf97",1);
    }else{
      ctx.beginPath();ctx.arc(p.x,p.y,7+10*t,a-.8,a+.8);ctx.strokeStyle="#c3a3ec";ctx.lineWidth=2.4;ctx.stroke();
      poly(ctx,"#372c59",[[p.x,p.y-7],[p.x+5,p.y],[p.x,p.y+6],[p.x-5,p.y]],color,1);
    }
  }
}
function drawMobDefeat(ctx,item,reducedMotion) {
  const ratio=clamp(item.age/item.life,0,1);
  const spec=ENEMIES[item.kind];
  const color=spec.color;
  ctx.save();ctx.globalAlpha*=1-ratio;
  if(["heavy","machine"].includes(spec.body)){
    for(let i=0;i<5;i++){
      const a=item.angle+(i-2)*.44;
      const p=mobPoint(item,a,item.radius*(.6+ratio*.9));
      fill(ctx,i%2?color:"#a6a7a0",p.x-2,p.y-2,4,4);
    }
  }else if(spec.body==="slime"){
    for(let i=0;i<5;i++){
      const p=mobPoint(item,i*TAU/5,item.radius*(.4+ratio*.9));
      circle(ctx,p.x,p.y,Math.max(1,4-ratio*3),color);
    }
  }else if(spec.body==="float"){
    for(let i=0;i<4;i++){
      fill(ctx,color,item.x+(i-1.5)*7,item.y-8-ratio*18-i*3,3,3);
    }
  }
  ctx.restore();
  regionalMobSprite(ctx,spec,item.actor,reducedMotion,ratio);
}

function drawRegionalMobShot(ctx,shot,time,reducedMotion) {
  ctx.save();
  ctx.translate(Math.round(shot.x),Math.round(shot.y));
  ctx.rotate(shot.angle);
  const r=shot.radius,c=shot.color;
  // Enemy projectiles retain a warm outline even on a same-colour elemental field.
  ctx.beginPath();ctx.arc(0,0,r+2,0,TAU);
  ctx.strokeStyle="#292331";ctx.lineWidth=3;ctx.stroke();
  ctx.strokeStyle="#ffbd87";ctx.lineWidth=1.2;ctx.stroke();
  if (shot.mobShot==="arrow") {
    line(ctx,"#18111f",6,-19,0,3,0);
    line(ctx,"#614738",4,-18,0,2,0);
    line(ctx,c,2,-17,0,2,0);
    poly(ctx,"#f9e8c8",[[6,0],[-2,-3.5],[-2,3.5]],"#18111f",1.2);
    poly(ctx,c,[[-18,0],[-21,-4],[-13,-2],[-13,2],[-21,4]],"#18111f",1);
  } else if (shot.mobShot==="shot") {
    line(ctx,c+"88",5,-15,0,0,0);
    fill(ctx,"#18111f",-r-1.5,-r/2-1.5,r*2.2+3,r+3);
    fill(ctx,c,-r,-r/2,r*2.2,r);
    fill(ctx,"#fff7e4",1,-2,5,4);
  } else if (shot.mobShot==="ice") {
    line(ctx,"#18111f88",5,-16,0,-2,0);
    line(ctx,"#82d8ff",3,-16,0,-3,0);
    poly(ctx,"#b9f0ff",[[r*2,0],[-r,-r],[-r*.3,0],[-r,r]],"#182030",1.8);
    poly(ctx,"#f2fdff",[[r*1.3,0],[-r*.3,-r*.4],[-r*.1,0],[-r*.3,r*.4]],null);
  } else if (shot.mobShot==="fire") {
    poly(ctx,c,[[r*1.4,0],[0,-r],[-r*2,-r*.4],[-r*.9,0],[-r*2,r*.5],[0,r]],"#1c1118",2);
    poly(ctx,c,[[r*1.3,0],[0,-r*.85],[-r*1.8,-r*.35],[-r*.8,0],[-r*1.8,r*.4],[0,r*.85]],"#ffd29c",0.9);
    circle(ctx,1,0,r*.52,"#fff7cf");
  } else if (shot.mobShot==="wave") {
    ctx.beginPath();ctx.arc(-r*1.2,0,r*1.8,-1.35,1.35);
    ctx.strokeStyle="#18111f";ctx.lineWidth=7.5;ctx.stroke();
    ctx.strokeStyle=c;ctx.lineWidth=4.2;ctx.stroke();
    ctx.strokeStyle="#fff7e2";ctx.lineWidth=1.6;ctx.stroke();
  } else {
    line(ctx,c+"76",r,-12,0,0,0);
    ctx.rotate(reducedMotion?0:time*5);
    poly(ctx,c,[[0,-r*1.4],[r,0],[0,r*1.4],[-r,0]],"#18111f",2.6);
    poly(ctx,c,[[0,-r*1.3],[r*.92,0],[0,r*1.3],[-r*.92,0]],"#fff4d6",1.1);
    fill(ctx,"#fffdf5",-2,-2,4,4);
  }
  ctx.restore();
}
