"use strict";

function bossSceneCamera(run,view,reducedMotion,cutAlpha) {
  const scene=run.bossScene;
  if (!scene || reducedMotion || cutAlpha>0) return view;
  const enemy=scene.enemy;
  const progress=1-scene.left/scene.duration;
  const zoom=1+Math.sin(Math.PI*progress)*(scene.type==="entry"?.15:.10);
  const x=clamp(FIELD.width*.5-enemy.x*zoom,FIELD.width*(1-zoom),0);
  const y=clamp(FIELD.height*.5-(enemy.y-24)*zoom,FIELD.height*(1-zoom),0);
  return {scale:zoom,x,y,focusX:enemy.x*zoom+x,focusY:(enemy.y-24)*zoom+y};
}

function drawBossSceneGround(ctx,run,reducedMotion) {
  const scene=run.bossScene;
  if (!scene) return;
  const actor=scene.enemy,spec=ENEMIES[actor.kind];
  const t=clamp(1-scene.left/scene.duration,0,1);
  const size=actor.radius+20+Math.sin(t*Math.PI)*38;
  ctx.save();
  ctx.globalAlpha=Math.max(.12,Math.sin(Math.PI*t));
  circle(ctx,actor.x,actor.y,size,spec.color+"20",spec.color,3);
  for (let i=0;i<10;i++) {
    const a=i*TAU/10+(reducedMotion?0:t*1.3);
    const from=mobPoint(actor,a,size*.7),to=mobPoint(actor,a,size+8);
    line(ctx,spec.color,2,from.x,from.y,to.x,to.y);
  }
  if (scene.type==="entry") {
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      const p=mobPoint(actor,a,size*(.7+.3*t));
      fill(ctx,"#fff3cb",p.x-2,p.y-2,4,4);
    }
  }
  ctx.restore();
}

function drawBossSceneEnd(ctx,run,reducedMotion) {
  const scene=run.bossScene;
  if (!scene || scene.type!=="defeat") return;
  const enemy=scene.enemy,t=clamp(1-scene.left/scene.duration,0,1),spec=ENEMIES[enemy.kind];
  regionalMobSprite(ctx,spec,enemy,reducedMotion,Math.max(.01,t));
  ctx.save();
  ctx.globalAlpha=1-t;
  for(let i=0;i<16;i++){
    const angle=i*TAU/16;
    const point=mobPoint(enemy,angle,enemy.radius*(.5+t*2.3));
    fill(ctx,i%3?"#fff1c5":spec.color,point.x-3,point.y-8,5,5);
  }
  ctx.restore();
}

function drawBossCoreEffect(ctx,item) {
  const t=clamp(item.age/item.life,0,1),color=item.color;
  ctx.save();
  ctx.globalAlpha=1-t;
  if (item.name==="boss-core-beam") {
    line(ctx,color+"76",item.width*2.3,item.x,item.y,item.toX,item.toY);
    line(ctx,color,item.width,item.x,item.y,item.toX,item.toY);
    line(ctx,"#fff4db",3,item.x,item.y,item.toX,item.toY);
    const angle=directionTo(item,{x:item.toX,y:item.toY});
    for(let i=1;i<7;i++){
      const p=mobPoint(item,angle,distance(item,{x:item.toX,y:item.toY})*i/7);
      circle(ctx,p.x,p.y,3+3*(1-t),"#fff0d5",color,2);
    }
  } else {
    const crash=item.name==="boss-crash";
    const r=item.radius*(.42+.58*t);
    circle(ctx,item.x,item.y,r,color+"30",color,crash?4:3);
    if (crash) {
      circle(ctx,item.x,item.y,r*(.62+.26*t),null,"#fff6d4cc",2.4);
      if (t<0.35) {
        const flash=1-t/0.35;
        glow(ctx,"#fff5ccaa",item.x,item.y,r*0.58*flash);
        poly(ctx,"#fffdf2",[
          [item.x,item.y-r*0.42*flash],[item.x+r*0.14*flash,item.y-r*0.14*flash],
          [item.x+r*0.42*flash,item.y],[item.x+r*0.14*flash,item.y+r*0.14*flash],
          [item.x,item.y+r*0.42*flash],[item.x-r*0.14*flash,item.y+r*0.14*flash],
          [item.x-r*0.42*flash,item.y],[item.x-r*0.14*flash,item.y-r*0.14*flash]
        ],color,1.2);
      }
    }
    const count=crash?12:8;
    for(let i=0;i<count;i++){
      const a=i*TAU/count+(item.angle||0)+t*.35;
      const p=mobPoint(item,a,r*(crash?.52:.60)),q=mobPoint(item,a,r*(crash?1.18:1.08));
      line(ctx,i%2?"#fff6d2":color,crash?2.6:2,p.x,p.y,q.x,q.y);
    }
  }
  ctx.restore();
}

function drawBossCoreShot(ctx,shot) {
  const r=shot.radius,color=shot.color;
  ctx.save();
  ctx.translate(Math.round(shot.x),Math.round(shot.y));
  ctx.rotate(shot.angle);
  if (shot.coreFx==="wave") {
    poly(ctx,color+"45",[[r*.6,-r*1.45],[r*1.1,0],[r*.6,r*1.45],[-r*.9,r*.78],[-r*.35,0],[-r*.9,-r*.78]]);
    ctx.beginPath();
    ctx.arc(-r*.8,0,r*1.55,-1.25,1.25);
    ctx.strokeStyle="#16101e";ctx.lineWidth=9.5;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle="#fffdf2";ctx.lineWidth=2.1;ctx.stroke();
    line(ctx,color+"80",4,-r*2,0,-r*.3,0);
  } else {
    line(ctx,"#16101e88",8,-19,0,3,0);
    line(ctx,color+"9a",5.5,-19,0,3,0);
    poly(ctx,color,[[r*1.15,0],[0,-r*1.05],[-r*1.35,0],[0,r*1.05]],"#16101e",3.2);
    poly(ctx,color,[[r*1.05,0],[0,-r*.92],[-r*1.2,0],[0,r*.92]],"#fff1ce",1.4);
    fill(ctx,"#fffdf5",-2,-2,4,4);
  }
  ctx.restore();
}

function drawBossCoreField(ctx,item) {
  const ratio=item.life/item.maxLife,r=item.radius,color=item.spec.alternate && item.pulse%2?item.spec.alternate:item.color;
  circle(ctx,item.x,item.y,r,color+"24",color,2);
  circle(ctx,item.x,item.y,r*(.72+ratio*.15),null,color+"8f",1);
  for(let i=0;i<8;i++){
    const a=i*TAU/8+(1-ratio)*TAU;
    const p=mobPoint(item,a,r*.78),q=mobPoint(item,a,r*.58);
    line(ctx,color,3,p.x,p.y,q.x,q.y);
    fill(ctx,"#ffefd0",p.x-2,p.y-2,4,4);
  }
}

function drawBossCoreIcon(ctx,spec) {
  const color=spec.color;
  poly(ctx,"#162835",[[16,2],[29,9],[29,23],[16,30],[3,23],[3,9]],color,2);
  if (["wave","fan","line","cross"].includes(spec.pattern)) {
    ctx.save();ctx.translate(16,16);ctx.rotate(-.7);
    ctx.beginPath();ctx.arc(-4,0,10,-1.1,1.1);ctx.strokeStyle=color;ctx.lineWidth=5;ctx.stroke();
    line(ctx,"#fff4cf",2,-5,-5,7,1);ctx.restore();
  } else {
    circle(ctx,16,16,8,null,color,3);
    poly(ctx,"#fff1cf",[[16,10],[22,16],[16,22],[10,16]],color,1);
  }
}

function bossShapePath(ctx,shape) {
  ctx.beginPath();
  if(shape.kind==="circle")ctx.arc(shape.x,shape.y,shape.radius,0,TAU);
  else if(shape.kind==="ring"){
    ctx.arc(shape.x,shape.y,shape.outer,0,TAU);
    ctx.moveTo(shape.x+shape.inner,shape.y);ctx.arc(shape.x,shape.y,shape.inner,0,TAU,true);
  }else if(shape.kind==="rect")ctx.rect(shape.x,shape.y,shape.w,shape.h);
  else if(shape.kind==="line"){
    const ox=-Math.sin(shape.angle)*shape.width,oy=Math.cos(shape.angle)*shape.width;
    const end=mobPoint(shape.origin,shape.angle,shape.length);
    ctx.moveTo(shape.origin.x+ox,shape.origin.y+oy);ctx.lineTo(end.x+ox,end.y+oy);
    ctx.lineTo(end.x-ox,end.y-oy);ctx.lineTo(shape.origin.x-ox,shape.origin.y-oy);ctx.closePath();
  }else if(shape.kind==="outside"){
    const b=arenaBounds();ctx.rect(b.left,b.top,b.right-b.left,b.bottom-b.top);
    for(const area of shape.areas){ctx.moveTo(area.x+area.radius,area.y);ctx.arc(area.x,area.y,area.radius,0,TAU,true);}
  }
}

function paintBossShape(ctx,shape,color,alpha,outline){
  if(shape.kind==="rect"&&(shape.w<=0||shape.h<=0))return;
  bossShapePath(ctx,shape);
  ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=color;ctx.fill("evenodd");ctx.restore();
  if(outline){ctx.strokeStyle="#202833bf";ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle=outline;ctx.lineWidth=2;ctx.stroke();}
}

function drawBossArenaAnchor(ctx,anchor,arena,active,time,reduced){
  const x=anchor.x,y=anchor.y,phase=reduced?0:time*2.2;
  const bob=reduced?0:Math.sin(time*3.2)*2.4;
  shadow(ctx,x,y+12,24,7);
  circle(ctx,x,y,38,arena.color+(active?"24":"12"),arena.color+(active?"cc":"66"),active?2:1.2);
  poly(ctx,"#222832",[[x-18,y+13],[x-14,y+2],[x+14,y+2],[x+18,y+13]],"#12161e",1.6);
  poly(ctx,"#54606d",[[x-14,y+9],[x-10,y-4],[x+10,y-4],[x+14,y+9]],"#262e38",1.2);
  fill(ctx,"#b69254",x-11,y-6,22,3.5);
  fill(ctx,"#f0d492",x-10,y-6,20,1.4);
  const gy=y-19+bob;
  glow(ctx,arena.color+(active?"77":"26"),x,gy,active?24:14);
  poly(ctx,active?arena.color:"#6c7977",[[x,gy-12],[x+9,gy],[x,gy+11],[x-9,gy]],"#18222a",1.8);
  poly(ctx,"#ffffff99",[[x,gy-11],[x-7,gy-1],[x-1,gy+1]],null);
  if(active){
    for(let i=0;i<6;i++){
      const p=mobPoint(anchor,i*TAU/6+phase,29);
      fill(ctx,i%2?"#fff6d2":arena.color,p.x-1.5,p.y-1.5,3,3);
    }
    sceneLabel(ctx,"E · "+arena.name,x,y+29,arena.color,10);
  }
}

function drawBossMechanicGround(ctx,run,reducedMotion){
  if(run.bossScene)return;
  ctx.save();ctx.beginPath();ctx.rect(FIELD.left,FIELD.top,FIELD.right-FIELD.left,FIELD.bottom-FIELD.top);ctx.clip();
  // Dramatic detonation VFX occupying the previously warned Boss mechanism shapes.
  for(const item of run.effects)if(item.name==="boss-pattern-flash"){
    const progress=clamp(item.age/item.life,0,1);
    const fade = 1 - progress;
    for(const shape of item.shapes){
      paintBossShape(ctx,shape,item.color,.44*fade,"#fff2c6");
      ctx.save();
      ctx.globalAlpha *= fade;
      if (shape.kind==="circle") {
        // Sky-crashing elemental pillar + shockwave ring!
        const w = Math.max(12, shape.radius * .52 * fade);
        fill(ctx, item.color + "88", shape.x - w, FIELD.top, w * 2, shape.y - FIELD.top);
        fill(ctx, "#fffef0cc", shape.x - w * .38, FIELD.top, w * .76, shape.y - FIELD.top);
        circle(ctx, shape.x, shape.y, shape.radius * (.4 + .65 * progress), null, "#fff6d4", 3);
      } else if (shape.kind==="line") {
        const end = mobPoint(shape.origin, shape.angle, shape.length);
        line(ctx, "#160f22", shape.width * 2.2, shape.origin.x, shape.origin.y, end.x, end.y);
        line(ctx, item.color, shape.width * 1.45, shape.origin.x, shape.origin.y, end.x, end.y);
        line(ctx, "#fffef2", Math.max(3, shape.width * .45), shape.origin.x, shape.origin.y, end.x, end.y);
      } else if (shape.kind==="ring") {
        const mid = (shape.inner + shape.outer) * .5;
        circle(ctx, shape.x, shape.y, mid, null, "#fff6d4", (shape.outer - shape.inner) * .35 * fade);
      } else if (shape.kind==="rect" && shape.w > 0 && shape.h > 0) {
        const steps = Math.max(2, Math.min(6, Math.floor((shape.w + shape.h) / 140)));
        for (let s = 0; s < steps; s++) {
          const sx = shape.x + shape.w * (s + .5) / steps;
          line(ctx, "#fff6d4bb", 3, sx - 14, shape.y, sx + 14, shape.y + shape.h);
        }
      }
      ctx.restore();
    }
  }
  const field=run.bossArenaEffect;
  if(field&&field.until>run.time){
    circle(ctx,field.x,field.y,field.radius,field.color+"1e",field.color,2);
    for(let i=0;i<8;i++){const a=i*TAU/8+(reducedMotion?0:run.time),p=mobPoint(field,a,field.radius-8);fill(ctx,field.color,p.x-2,p.y-2,4,4);}
    sceneLabel(ctx,BOSS_REGION_ARENAS[field.region].name,field.x,field.y+36,field.color,10);
  }
  for(const enemy of run.enemies){
    const state=enemy.bossMechanic;
    if(enemy.hp<=0||!state)continue;
    const progress=clamp(1-(state.until-run.time)/state.duration,0,1);
    for(const shape of state.danger)paintBossShape(ctx,shape,"#d95b44",.13+progress*.16,"#ff9f78");
    for(const shape of state.safe)paintBossShape(ctx,shape,"#79d6c0",.10,"#abf3df");
    if(!state.used)drawBossArenaAnchor(ctx,state.anchor,state.arena,true,run.time,reducedMotion);
    const r=enemy.radius+20+18*progress;
    circle(ctx,enemy.x,enemy.y,r,null,ENEMIES[enemy.kind].color,2);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+(reducedMotion?0:progress*1.2);
      const p=mobPoint(enemy,a,r);
      poly(ctx,"#ffe4a6",[[p.x,p.y-5],[p.x+4,p.y],[p.x,p.y+5],[p.x-4,p.y]],ENEMIES[enemy.kind].color,1);
    }
    if(state.counter==="interrupt"){
      const w=72,x=enemy.x-w/2,y=enemy.y+enemy.radius+18;
      fill(ctx,"#192529",x,y,w,6);fill(ctx,"#f4cd87",x+1,y+1,(w-2)*Math.min(1,state.damage/state.threshold),4);
      sceneLabel(ctx,"打断蓄势 "+Math.floor(state.damage)+"/"+state.threshold,enemy.x,y+17,"#ffe3ad",10);
    }
  }
  ctx.restore();
}
