"use strict";

const COMBAT_TAP_WINDOW = .22;
const COMBAT_DEFERRED_KEYS = ["core","skill","ultimate","interact","swap","partnerSkill","partnerBurst"];

function newCombatFeel() {
  return {
    assist:true, shakeEnabled:true, target:null, stop:0, slowmo:0, slowmoScale:1, shake:0, shakeStrength:0,
    attackTap:null, dashUntil:0, deferred:{}, lesson:null, lastImpactStop:-10
  };
}

function clearCombatInputs(run) {
  if (!run.feel) return;
  run.feel.attackTap=null;
  run.feel.dashUntil=0;
  run.feel.target=null;
  run.feel.deferred={};
}

function combatAim(run,input,fighting) {
  const feel=run.feel,p=run.player;
  const previous=feel.target;
  feel.target=null;
  const manual=input.manualOverride || (input.aim.visible && !input.autoAttack && !input.autoTap);
  if (!fighting || (manual && input.aim.visible)) return input.aim;
  const weapon=WEAPONS[p.weapon];
  const reach=weapon.range ? weapon.range+48 : Math.min(465,(weapon.speed||400)*.90);
  const moving=Math.hypot(input.x,input.y)>.18;
  const heading=moving ? Math.atan2(input.y,input.x) : p.angle;
  const forward={x:p.x+Math.cos(heading)*320,y:p.y+Math.sin(heading)*320,visible:true};
  if (!feel.assist || manual) return forward;
  let best=null,bestScore=Infinity;
  for (const enemy of run.enemies) {
    const gap=distance(p,enemy);
    if (enemy.hp<=0 || gap>reach+enemy.radius || !mobVisible(run,p,enemy)) continue;
    const facing=Math.cos(directionTo(p,enemy)-heading);
    // Prefer the movement direction, while still assisting a stationary player
    // against enemies arriving from behind. A small retained-target preference
    // avoids jumping between two equally close targets.
    const score=gap+(1-facing)*(moving?72:19)-(enemy===previous?18:0);
    if (score<bestScore) {
      best=enemy;
      bestScore=score;
    }
  }
  if (best) {
    feel.target=best;
    return {x:best.x,y:best.y,visible:true};
  }
  return forward;
}

// A short tap that lands during weapon recovery or hit-stop waits for the
// next available attack. Holding the button continues through the normal path.
function captureCombatInputs(run,input) {
  const feel=run.feel;
  if (input.fireTap || input.heavyTap) {
    const manual=input.manualTap || input.manualOverride || (input.aim.visible && !input.autoTap && !input.autoAttack);
    feel.attackTap={heavy:Boolean(input.heavyTap),until:run.time+COMBAT_TAP_WINDOW,
      manual,aim:{...input.aim,visible:true},auto:Boolean(input.autoTap || input.autoAttack)};
  }
  if (input.dash && run.player.dash<=COMBAT_TAP_WINDOW) feel.dashUntil=run.time+COMBAT_TAP_WINDOW;
}

function queuedCombatInput(run,input) {
  const p=run.player,feel=run.feel;
  const next={...input};
  if (feel.attackTap?.until<run.time) feel.attackTap=null;
  const movingCast=Boolean(p.gallery?.travel||p.gallery?.dash||p.gallery?.birdCast||p.special?.dive);
  const canAttack=!movingCast&&p.gallery?.form?.allowAttacks!==false;
  if (feel.attackTap && canAttack && p.attack<=0 && !p.gallery?.charge && p.special?.charge==null) {
    const tap=feel.attackTap;
    feel.attackTap=null;
    next.fireTap=!tap.heavy;
    next.heavyTap=tap.heavy;
    if (!input.firing && !input.heavy) {
      if (tap.manual) {
        next.aim=tap.aim;
        next.manualOverride=true;
      } else next.autoTap=tap.auto;
    }
  }
  if (feel.dashUntil && feel.dashUntil>=run.time && p.dash<=0 && !movingCast) {
    next.dash=true;
    feel.dashUntil=0;
  }
  return next;
}

function beginCombatLesson(run) {
  if(run.feel.lesson||run.areaIndex!==0||run.room.key!=="first"||!tutorialEnabled(run)||(!run.practice&&releasePreferences.battleLearned))return;
  run.feel.lesson={active:true,moved:0,hit:false,dashed:false,skillHint:false,firstHit:null,
    started:run.time,hits:{light:0,heavy:0,guard:0}};
}

function combatLessonText(run) {
  const lesson=run.feel.lesson;
  if(!lesson?.active||run.mode!=="battle"||!tutorialEnabled(run))return "";
  if (lesson.moved<20) return "移动 · WASD / 左侧摇杆";
  if (!lesson.hit) return "攻击 · 左键手瞄，Z / 普攻键辅助";
  if (!lesson.dashed) return "闪避 · Space / 闪避键";
  if(run.player.skillWait>0)lesson.skillUsed=true;if(!lesson.skillUsed)return "战技 · F / 战技键；注意敌人预警";if(run.partner&&!lesson.partnerHint&&run.time-lesson.started<22){lesson.partnerHint=true;lesson.partnerHintUntil=run.time+5;}if(lesson.partnerHintUntil>run.time)return "伙伴战技 H · 大招 J，充满能量后释放";if(!lesson.skillHint)return "观察预警，边打边闪避";
  return "";
}

const IMPACT_WEAPONS = {sword:"slash",greatsword:"cleave",polearm:"pierce",bow:"arrow",catalyst:"arcane"};
const IMPACT_BODY_WEIGHT = {biped:1,beast:.82,slime:1.16,float:1.10,plant:.68,heavy:.48,machine:.38};

function combatImpact(run,enemy,origin,action,blocked,killed,details={}) {
  const spec=ENEMIES[enemy.kind],feel=run.feel;
  const source=details.source||"player";
  const physicalAttack=["normal","charged"].includes(action?.kind);
  const playerWeapon=source==="player" && physicalAttack;
  const heavy=["player","partner"].includes(source)&&["charged","plunge","burst"].includes(action?.kind);
  const weapon=source==="partner"?run.partner?.weapon?.kind:WEAPONS[action?.id||run.player.weapon]?.kind;
  const flavor=source==="reaction"?"reaction":source==="terrain"?"impact":
    source==="relic"||source==="growth"?"arcane":IMPACT_WEAPONS[weapon]||"impact";
  const elemental=ROSTER_COLORS[normalizeElement(action?.element)];
  const kind=details.break?"break":blocked?"guard":heavy?"heavy":details.critical?"critical":"light";
  const angle=origin?.life!==undefined&&Number.isFinite(origin.angle)?origin.angle:origin?directionTo(origin,enemy):directionTo(run.player,enemy);
  const color=details.break?"#ffe6ad":blocked?"#afe5ff":elemental|| (heavy?"#ffc879":"#f9ead1");
  const radius=enemy.radius+(heavy?20:details.break?24:details.critical?14:kind==="guard"?10:6);
  const weight=IMPACT_BODY_WEIGHT[spec.body]||1;
  const amount=details.break?10.5:heavy?9:details.critical?6.8:blocked?3.2:4.6;
  const originPoint={x:enemy.x-Math.cos(angle)*enemy.radius*.32,y:enemy.y-Math.sin(angle)*enemy.radius*.32};
  // Repeated damage ticks still count as damage. Coalesce the smallest visual
  // contacts so a rapid field or multiple followers do not cover the target.
  const since=run.time-(enemy.lastImpactAt??-10);
  const major=details.break||heavy||details.critical||blocked;
  if (major||since>.055||killed) {
    effect(run,"combat-impact",originPoint.x,originPoint.y,color,{
      impactKind:kind,flavor,angle,radius,life:details.break?.42:heavy?.34:details.critical?.27:blocked?.24:.21,
      material:spec.body,critical:details.critical
    });
    if (details.critical || details.break) {
      effect(run,"ring",originPoint.x,originPoint.y,details.break?"#ffe69c":"#fff4d2",{radius:radius+18,life:.22});
    }
    // Directional fragments are strongest at the actual contact point.
    const count=details.break?18:heavy?13:details.critical?10:blocked?5:6;
    for(let i=0;i<count;i++){
      const offset=(i/(Math.max(1,count-1))-.5)*(blocked?2.1:1.6);
      const direction=angle+offset, speed=68+Math.random()*(heavy||details.break?195:135);
      run.particles.push({x:originPoint.x,y:originPoint.y,vx:Math.cos(direction)*speed,
        vy:Math.sin(direction)*speed-18,color:i%2===0?"#fff6d4":color,
        life:.18+Math.random()*.19,size:details.break||heavy?3.4:details.critical?2.8:2.3});
    }
    enemy.lastImpactAt=run.time;
    if (!killed) {
      const previous=enemy.hitPose;
      if (!previous||previous.until<=run.time||previous.amount<=amount) {
        enemy.hitPose={angle,amount:amount*(spec.boss?.36:weight),start:run.time,
          until:run.time+(details.break?.28:heavy?.20:.14),kind};
      }
    }
  }
  const lesson=feel.lesson;
  if (playerWeapon && lesson?.active) {
    lesson.hit=true;
    lesson.firstHit??=run.time-lesson.started;
    lesson.hits[blocked?"guard":heavy?"heavy":"light"]++;
  }
  const playerContact=source==="player"&&origin&&action&&!["reaction","terrain","relic","growth"].includes(action.source);
  const melee=["slash","cleave","pierce"].includes(flavor);
  const actionToken=Number.isFinite(action?.start)?action.kind+"/"+action.start:null;
  const canStop=playerContact&&(major||playerWeapon&&melee)&&
    (actionToken===null||feel.stopAction!==actionToken)&&run.time-(feel.lastImpactStop??-10)>.09;
  if (canStop && !run.bossScene) {
    feel.stopAction=actionToken;
    feel.lastImpactStop=run.time;
    const stop=details.break?.095:heavy?(blocked?.045:.072):details.critical?.038:melee?.022:0;
    feel.stop=Math.max(feel.stop,stop);
    const strength=details.break?5.8:heavy?4.6:details.critical?2.8:melee?1.5:0;
    if(strength>0){feel.shake=Math.max(feel.shake,heavy?.16:details.critical?.11:.085);feel.shakeStrength=Math.max(feel.shakeStrength,strength);}
  }
  // A committed strike keeps its announced hit geometry except for a legal
  // interruption. Light attacks do not repeatedly stun a heavy or a leader.
  if (playerWeapon && origin && !killed && !spec.boss && (enemy.recoilUntil||0)<=run.time) {
    const body=spec.body;
    const committed=["windup","active","link"].includes(enemy.mobAttack?.phase);
    const interruptible=heavy && enemy.mobAttack?.phase==="windup" && !blocked && !enemy.elite
      && spec.category!=="精英敌人" && !["heavy","machine"].includes(body) && (enemy.heavyInterruptAt||0)<=run.time;
    if (committed && !interruptible) return true;
    if (interruptible) {
      mobRecovery(enemy,enemy.mobAttack,true);
      enemy.heavyInterruptAt=run.time+3.5;
      sound(run,"enemy-interrupt",{point:enemy,actor:enemy.id,body});
    }
    const push=(blocked?(heavy?4:1):heavy?20:4)*weight;
    slide(run,enemy,Math.cos(angle)*push,Math.sin(angle)*push);
    enemy.recoilUntil=run.time+.10;
    if(!blocked&&!enemy.elite&&!["heavy","machine"].includes(body)&&!enemy.mobAttack&&
      (enemy.nextFlinchAt||0)<=run.time) {
      enemy.mobFlinchUntil=run.time+(heavy?.14:.055);
      enemy.nextFlinchAt=run.time+.28;
    }
  }
  return true;
}

function drawCombatImpact(ctx,item,reducedMotion=false) {
  const t=clamp(item.age/item.life,0,1),r=item.radius,c=item.color;
  ctx.save();
  ctx.translate(item.x,item.y);
  ctx.rotate(item.angle);
  ctx.globalAlpha*=1-t;
  const reach=r*(.56+t*.65);
  const heavy=item.impactKind==="heavy"||item.impactKind==="critical";
  if (item.impactKind==="guard") {
    ctx.beginPath();
    ctx.arc(0,0,r*.73,Math.PI-.88,Math.PI+.88);
    ctx.strokeStyle="#13273a";ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke();
    poly(ctx,"#fff8df",[[-reach,0],[-reach*.48,-4],[-reach*.55,0],[-reach*.48,4]]);
    for(const sign of [-1,1])line(ctx,c,2,-r*.55,sign*5,-r*(.88+t*.3),sign*14);
  } else if(item.impactKind==="break"){
    for(let i=0;i<7;i++){
      const a=i*TAU/7+.17, gap=reach*(.66+t*.75);
      const x=Math.cos(a)*gap,y=Math.sin(a)*gap;
      poly(ctx,c,[[x+Math.cos(a)*5,y+Math.sin(a)*5],[x-Math.sin(a)*5,y+Math.cos(a)*5],
        [x-Math.cos(a)*3,y-Math.sin(a)*3],[x+Math.sin(a)*4,y-Math.cos(a)*4]],"#31414a",1);
    }
    circle(ctx,0,0,reach*1.1,null,"#fff0b8",2);
  } else if(item.flavor==="pierce"||item.flavor==="arrow"){
    const long=reach*(item.flavor==="pierce"?1.25:.9);
    poly(ctx,c,[[-long*.7,0],[long*.46,-(heavy?5:3)],[long,0],[long*.46,heavy?5:3]]);
    line(ctx,"#fff5d1",2,-long*.6,0,long*.7,0);
    for(const sign of [-1,1])line(ctx,c,2,reach*.12,sign*3,reach*.64,sign*(8+t*6));
  } else if(item.flavor==="slash"||item.flavor==="cleave"){
    const wide=item.flavor==="cleave";
    const arc=wide?1.17:.82;
    ctx.beginPath();ctx.arc(-reach*.27,0,reach,-arc,arc);
    ctx.strokeStyle=c;ctx.lineWidth=wide?6:3;ctx.stroke();
    ctx.strokeStyle="#fff0cc";ctx.lineWidth=1.6;ctx.stroke();
    const pieces=wide?4:2;
    for(let i=0;i<pieces;i++){
      const a=(i-(pieces-1)/2)*.5;
      line(ctx,c,2,Math.cos(a)*reach*.34,Math.sin(a)*reach*.34,Math.cos(a)*reach*1.18,Math.sin(a)*reach*1.18);
    }
    if(heavy&&!reducedMotion&&t<.45){
      const sp=reach*(.52-t*.4);
      line(ctx,"#fffdf2",2.5,-sp,0,sp,0);
      line(ctx,"#fffdf2",2.5,0,-sp*.7,0,sp*.7);
    }
  } else {
    const points=item.flavor==="reaction"?6:heavy?5:4;
    if(heavy||item.flavor==="reaction")circle(ctx,0,0,reach*.8,null,c,2);
    for(let i=0;i<points;i++){
      const a=i*TAU/points;
      const x=Math.cos(a)*reach,y=Math.sin(a)*reach;
      poly(ctx,c,[[x,y],[x*.5-Math.sin(a)*3,y*.5+Math.cos(a)*3],[x*.3,y*.3],
        [x*.5+Math.sin(a)*3,y*.5-Math.cos(a)*3]]);
    }
  }
  if(!reducedMotion&&t<.45)poly(ctx,"#fff6dc",[[reach*.27,0],[0,-reach*.11],[-reach*.27,0],[0,reach*.11]]);
  ctx.restore();
}

function drawConfirmedDodge(ctx,item) {
  const t=clamp(item.age/item.life,0,1),r=item.radius*(.65+t*.75);
  ctx.save();ctx.globalAlpha*=1-t;
  for(let i=0;i<4;i++){
    const a=item.angle+i*TAU/4;
    ctx.beginPath();ctx.arc(item.x,item.y,r,a-.29,a+.29);
    ctx.strokeStyle="#142b35";ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle="#abffe3";ctx.lineWidth=2;ctx.stroke();
  }
  ctx.font="bold 13px Microsoft YaHei,sans-serif";ctx.textAlign="center";
  ctx.strokeStyle="#0f222a";ctx.lineWidth=3.5;
  ctx.strokeText("极限闪避！",item.x,item.y-29-t*14);
  ctx.fillStyle="#c4ffea";ctx.fillText("极限闪避！",item.x,item.y-29-t*14);
  ctx.restore();
}

function drawPlayerHitEdge(ctx,player,time,reducedMotion) {
  const hit=player.hitPose;
  if(!hit||hit.until<=time||hit.kind!=="hurt")return;
  const ratio=clamp((hit.until-time)/(hit.until-hit.start),0,1);
  const width=FIELD.width,height=FIELD.height,extent=reducedMotion?26:49;
  ctx.save();ctx.globalAlpha=.34*ratio;
  for(const [x1,y1,x2,y2,x,y,w,h] of [
    [0,0,extent,0,0,0,extent,height],[width,0,width-extent,0,width-extent,0,extent,height],
    [0,0,0,extent,0,0,width,extent],[0,height,0,height-extent,0,height-extent,width,extent]
  ]){
    const tint=ctx.createLinearGradient(x1,y1,x2,y2);
    tint.addColorStop(0,"#ce4856");tint.addColorStop(1,"#ce485600");
    ctx.fillStyle=tint;ctx.fillRect(x,y,w,h);
  }
  ctx.restore();
}
