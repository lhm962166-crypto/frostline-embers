"use strict";

// The dragon telegraphs a straight flight path. Its return pass has a new tell
// and target; a real obstacle collision cancels the return and exposes a weak spot.
Object.assign(MONSTER_ATTACKS,{
  windDash:{...MONSTER_ATTACKS.grandRush,label:"风龙掠空",range:455,windup:1.02,recovery:.58,
    delay:.75,damage:22,speed:445,cue:"dive",wallBreak:true},
  windReturn:{...MONSTER_ATTACKS.grandRush,label:"折返突袭",range:425,windup:.66,recovery:.66,
    damage:20,speed:470,cue:"rush",wallBreak:true},
  windTurn:{...MONSTER_ATTACKS.grandRush,label:"双重掠袭",range:455,windup:.92,recovery:.34,
    delay:.8,damage:24,speed:450,cue:"dive",wallBreak:true,follow:["windReturn"]},
  windBreath:{...MONSTER_ATTACKS.beam,label:"风压吐息",range:365,width:28,windup:1.10,
    recovery:.72,damage:21,cue:"wind"},
  windRing:{...MONSTER_ATTACKS.ringBurst,label:"裂风星环",range:360,count:12,windup:.9,
    speed:240,damage:11,cue:"wave"}
});
Object.assign(ENEMIES.b03,{
  attack:"windDash",style:MONSTER_ATTACKS.windDash,
  moves:["windDash","windBreath","windTurn","windRing"],
  stageMoves:[["windDash","windBreath"],["windTurn","windBreath","windRing"],
    ["windTurn","windRing","windDash","windBreath"]],
  hp:900,size:185,radius:35
});

function bossPhaseThresholds(spec) {
  return spec.phaseThresholds||(spec.weekly?[.62,.27]:[.44]);
}

const WEEKLY_BOSS_FORMS = {
  b03: {stages:["高天风龙","裂风双翼","终焉风眼"], form:"phantom", dash:"dive"},
  b09: {stages:["霜林狼王","寒冰奔狼","风雪终狼"], form:"fury", dash:"flank"},
  b02: {stages:["弈局卫士","雷棋阵列","终局王车"], form:"overdrive", dash:"blink"},
  b05: {stages:["磐岩古龙","地脉觉醒","双元素暴走"], form:"armored", dash:"charge"},
  b13: {stages:["水弓游侠","魔王武装·断潮","极恶鲸影"], form:"phantom", dash:"flank"},
  b06: {stages:["雷傀将军","恶曜雷铠","梦想一心·无想"], form:"overcharge", dash:"blink"},
  b11: {stages:["苍白霜女","焚尽之炎魔女","炽灰终幕"], form:"overcharge", dash:"blink"},
  b10: {stages:["七叶寂照秘密主","机神超载","刹那生灭"], form:"overdrive", dash:"hover"},
  b01: {stages:["原初草龙","蔓生腐域","末日绿洲"], form:"armored", dash:"charge"},
  b07: {stages:["虚渊代行者","裂隙展开","终焉坍缩"], form:"overcharge", dash:"blink"},
  b08: {stages:["深海巨鲸","星渊吞噬","归墟潮汐"], form:"fury", dash:"dive"},
  b14: {stages:["孤邸执行官","赤月血翼","厄月裁决"], form:"phantom", dash:"flank"},
  b04: {stages:["古焰龙骸","源火重燃","终炎蚀灭"], form:"fury", dash:"charge"},
  b12: {stages:["月矩观测者","双极反转","月蚀终极阵"], form:"overdrive", dash:"blink"},
  b15: {stages:["星轨核心","轨道校准","极星终结协议"], form:"overdrive", dash:"hover"}
};

function bossPhaseFormInfo(spec, phase) {
  const weekly = WEEKLY_BOSS_FORMS[spec.id];
  if (weekly) {
    const idx = clamp((phase || 1) - 1, 0, weekly.stages.length - 1);
    return {title: weekly.stages[idx], form: idx > 0 ? weekly.form : null, dash: weekly.dash};
  }
  const byBody = {
    beast: {title:"狂猎霸体", form:"fury", dash:"flank"},
    machine: {title:"核心超载", form:"overdrive", dash:"hover"},
    float: {title:"元素暴走", form:"overcharge", dash:"blink"},
    biped: {title:"战意解放", form:"phantom", dash:"flank"},
    heavy: {title:"重甲武装", form:"armored", dash:"charge"},
    plant: {title:"根冠狂绽", form:"overcharge", dash:"none"}
  }[spec.body] || {title:"觉醒形态", form:"fury", dash:"flank"};
  return phase >= 2 ? byBody : {title:"", form:null, dash:byBody.dash};
}

function initializeBoss(run,enemy) {
  const spec = ENEMIES[enemy.kind];
  enemy.bossPhase=1;
  enemy.mobAttackIndex=0;
  enemy.bossDashCd=2.6;
  enemy.bossFormTitle=bossPhaseFormInfo(spec, 1).title;
  enemy.mechanicReady=run.time+2.4;enemy.bossMechanic=null;enemy.phaseMechanicResolved=false;
  run.bossReport={kind:enemy.kind,firstHit:null,lastHit:null,breaks:0,counters:0,mechanics:0,mechanicHits:0,phase:1};
  if (typeof initWeeklyBossSignature === "function") initWeeklyBossSignature(run, enemy);
  if (typeof initWorldBossSignature === "function") initWorldBossSignature(run, enemy);
  beginBossScene(run,enemy,"entry");
}

function clearBossHazards(run) {
  for (const shot of run.shots) if (shot.enemy) shot.life=0;
  run.shots=run.shots.filter(shot=>!shot.enemy);
  run.hazards.length=0;
  for (const actor of run.enemies) {
    actor.mobAttack=null;
    actor.move=null;
    actor.mobRoute=null;
    actor.wait=Math.max(actor.wait,.72);
  }
}

function beginBossScene(run,enemy,type) {
  clearBossHazards(run);
  cancelTerrainDanger(run);
  enemy.reactionShock=null;enemy.reactionBurn=null;enemy.reactionBloom=null;enemy.reactionQuickenUntil=0;enemy.rosterFrozenUntil=0;
  enemy.bossMechanic=null;run.bossArenaEffect=null;
  if(type!=="entry")for(const actor of run.enemies)if(actor.summonedBy===enemy.id)actor.hp=0;
  if(type==="phase")enemy.mechanicReady=run.time+2.0;
  const duration=type==="entry"?1.05:type==="defeat"?.90:.78;
  enemy.bossSceneType=type;
  enemy.bossSceneProgress=0;
  run.bossScene={type,enemy,phase:enemy.bossPhase || 1,duration,left:duration};
  run.feel.target=null;
  run.feel.stop=0;
  if (type==="entry" || type==="phase") {
    run.feel.shake=Math.max(run.feel.shake||0,type==="entry"?0.28:0.20);
    run.feel.shakeStrength=Math.max(run.feel.shakeStrength||0,type==="entry"?4.5:3.2);
  }
  clearCombatInputs(run);
  sound(run,"boss-"+type,{point:enemy,actor:enemy.id,body:ENEMIES[enemy.kind].body,boss:true});
  if (type==="phase") {
    const formInfo = bossPhaseFormInfo(ENEMIES[enemy.kind], enemy.bossPhase);
    const suffix = formInfo.title ? `【${formInfo.title}】` : "";
    run.events.push({type:"message",text:ENEMIES[enemy.kind].name+" · 第 "+enemy.bossPhase+" 阶段"+suffix});
  }
}

function stepBossScene(run,dt) {
  const scene=run.bossScene;
  if (!scene) return false;
  scene.left=Math.max(0,scene.left-dt);
  scene.enemy.bossSceneProgress=1-scene.left/scene.duration;
  run.elapsed+=dt;
  if (scene.left===0) {
    scene.enemy.bossSceneType=null;
    scene.enemy.bossSceneProgress=1;
    scene.enemy.wait=Math.max(scene.enemy.wait,.48);
    if(scene.type==="phase"&&scene.enemy.nextPhaseWeak>0){
      scene.enemy.mobWeakUntil=run.time+scene.enemy.nextPhaseWeak;
      scene.enemy.mobStagger=scene.enemy.nextPhaseWeak;scene.enemy.wait=scene.enemy.nextPhaseWeak+.3;
      scene.enemy.nextPhaseWeak=0;
    }
    run.player.invulnerable=Math.max(run.player.invulnerable,.55);
    run.bossScene=null;
    if (run.pendingCore) {
      const pending=run.pendingCore;
      run.pendingCore=null;
      castBossCore(run,pending.id,pending.point,pending.angle,pending.initial,pending.action);
    }
  }
  return true;
}

function bossPhaseFloor(enemy) {
  const next=bossPhaseThresholds(ENEMIES[enemy.kind])[enemy.bossPhase-1];
  if(next!==undefined)return Math.ceil(enemy.maxHp*next);
  return bossPlan(enemy)&&!enemy.phaseMechanicResolved?1:0;
}

function advanceBossPhase(run,enemy) {
  const floor=bossPhaseFloor(enemy);
  if(!floor||enemy.hp>floor)return;
  const spec=ENEMIES[enemy.kind],thresholds=bossPhaseThresholds(spec);
  // A phase cannot be skipped by a single burst. Reaching its threshold
  // immediately calls the signature instead of waiting out another timer.
  if(bossPlan(enemy)&&!enemy.phaseMechanicResolved){
    if(!enemy.bossMechanic){
      clearBossHazards(run);enemy.mobCocoonTime=0;enemy.mobStagger=0;
      startBossMechanic(run,enemy);
      run.events.push({type:"message",text:"阶段护势 · 完成当前招式机制可继续战斗"});
    }
    return;
  }
  if(enemy.bossPhase>thresholds.length)return;
  clearBossHazards(run);
  run.shots = run.shots.filter(s => !s.enemy);
  enemy.nextPhaseWeak=Math.max(0,(enemy.mobWeakUntil||0)-run.time);
  enemy.bossPhase++;
  enemy.phaseMechanicResolved=false;
  enemy.mobAttackIndex=0;
  enemy.mobFury=true;
  const formInfo = bossPhaseFormInfo(spec, enemy.bossPhase);
  enemy.mobForm = formInfo.form || "fury";
  enemy.bossFormTitle = formInfo.title || "";
  enemy.mobFormFlash = .85;
  enemy.bossDashCd = Math.min(enemy.bossDashCd || 1.2, 1.0);
  enemy.mobStagger=0;
  enemy.mobWeakUntil=0;
  effect(run,"burst",enemy.x,enemy.y,spec.color,{radius:enemy.radius+58,life:.65});
  sparks(run,enemy.x,enemy.y,"#ffe2a6",26);
  if(run.bossReport)run.bossReport.phase=enemy.bossPhase;
  if (typeof onWeeklyBossPhase === "function") onWeeklyBossPhase(run, enemy);
  beginBossScene(run,enemy,"phase");
}

function tryBossTacticalDash(run, enemy, target, spec, speed, sees) {
  if (!spec.boss || !sees || (enemy.bossDashCd || 0) > 0) return false;
  const info = bossPhaseFormInfo(spec, enemy.bossPhase || 1);
  if (info.dash === "none") return false;
  const gap = distance(enemy, target);
  const toPlayer = directionTo(enemy, target);
  const phase = enemy.bossPhase || 1;
  let dashAngle = null, dashSpeed = speed * 2.8, dur = .24;
  if (info.dash === "blink" && (gap < 88 || gap > 235)) {
    dashAngle = gap < 88 ? directionTo(target, enemy) + (enemy.mobStrafeSign || 1) * .55 : toPlayer + (enemy.mobStrafeSign || 1) * .68;
    dashSpeed = speed * (phase >= 3 ? 3.5 : 3.1);
    dur = .20;
  } else if ((info.dash === "flank" || info.dash === "dive") && gap > 75 && gap < 270) {
    dashAngle = toPlayer + (enemy.mobStrafeSign || 1) * .72;
    dashSpeed = speed * (phase >= 3 ? 3.3 : 2.9);
    dur = .23;
  } else if ((info.dash === "charge" || info.dash === "hover") && gap > 130 && gap < 290) {
    dashAngle = toPlayer + (enemy.mobStrafeSign || 1) * .35;
    dashSpeed = speed * (phase >= 3 ? 3.0 : 2.6);
    dur = .25;
  }
  if (dashAngle === null) return false;
  if (startMobDash(run, enemy, dashAngle, dashSpeed, dur)) {
    enemy.bossDashCd = Math.max(1.8, (spec.weekly ? 3.2 : 3.8) - (phase - 1) * .65);
    sparks(run, enemy.x, enemy.y, spec.color, 8);
    return true;
  }
  return false;
}

function completeBoss(run,enemy) {
  // Reinforcements belong to their summoner, so an already defeated boss cannot
  // continue to hold the room hostage through a remaining summoned creature.
  for (const other of run.enemies) if (other.summonedBy===enemy.id) other.hp=0;
  if(run.bossReport?.kind===enemy.kind){run.bossHistory ||= [];run.bossHistory.push({...run.bossReport,defeated:true});}
  beginBossScene(run,enemy,"defeat");
}

function bossRepertoire(spec,enemy) {
  if (!spec.boss) return spec.moves || [spec.attack];
  if (spec.stageMoves) return spec.stageMoves[Math.min(enemy.bossPhase-1,spec.stageMoves.length-1)];
  const moves=spec.moves || [spec.attack];
  if (enemy.bossPhase===1 && moves.length>2) return moves.slice(0,-1);
  if (enemy.bossPhase===2 && spec.weekly && moves.length>3) return [moves.at(-1),...moves.slice(1,-1)];
  return moves;
}

function bossAttackLabel(style) {
  return style.label || ({sector:"横扫",rush:"冲锋",jump:"跃击",beam:"贯穿光束",circle:"震荡",
    target:"定点轰击",zone:"持续领域",shots:"连射",ring:"环形弹幕",spin:"回旋",heal:"回复",summon:"召唤"}[style.shape] || "蓄力");
}

function bossHitInfo(enemy,style) {
  const tips={rush:"沿预警路径的侧面闪避，利用石柱阻挡",beam:"离开直线预警范围",
    sector:"退到扇形外侧",target:"离开圆形落点",zone:"远离持续伤害区域",
    circle:"拉开与攻击者的距离",jump:"避开落地标记",ring:"穿过相邻弹幕之间的空隙",
    shots:"横向移动避开弹道",spin:"保持距离"};
  return {kind:enemy.kind,element:mobAudioDetails(enemy,style).element,label:bossAttackLabel(style),tip:tips[style.shape]||"观察预警再闪避"};
}

function bossCanAim(run,enemy,target,style) {
  if (mobVisible(run,enemy,target)) return true;
  if (!ENEMIES[enemy.kind].boss || style.shape!=="rush") return false;
  const ray=mobRayDistance(run,enemy,directionTo(enemy,target),style.range,enemy.radius+1);
  return ray>=30;
}

function bossCrashPoint(run,enemy,move) {
  if (!ENEMIES[enemy.kind].boss || move.style.shape!=="rush") return null;
  if (move.length>=move.plannedLength-.5) return null;
  const endpoint=move.point;
  return run.layout.cover.some(rect=>!rect.boundary && overlaps(rect,endpoint.x,endpoint.y,enemy.radius+5))
    ? {...endpoint} : null;
}

function bossWallBreak(run,enemy,move) {
  if (!move.crashPoint || distance(enemy,move.crashPoint)>18) return false;
  const duration=enemy.kind==="b03"?2.65:1.85;
  enemy.mobAttack=null;
  enemy.mobStagger=duration;
  enemy.mobWeakUntil=run.time+duration;
  enemy.wait=duration+.48;
  enemy.mobRoute=null;
  if (run.bossReport) run.bossReport.breaks++;
  run.feel.stop=Math.max(run.feel.stop||0,0.11);
  run.feel.shake=Math.max(run.feel.shake||0,0.28);
  run.feel.shakeStrength=Math.max(run.feel.shakeStrength||0,5.5);
  effect(run,"boss-crash",enemy.x,enemy.y,ENEMIES[enemy.kind].color,{radius:enemy.radius+37,angle:move.angle,life:.62});
  sparks(run,enemy.x,enemy.y,"#ffe2af",32);
  sound(run,"hit",{point:enemy,actor:enemy.id,source:"player",body:ENEMIES[enemy.kind].body,heavy:true,break:true});
  run.events.push({type:"message",text:"撞柱破绽 · "+duration.toFixed(1)+" 秒内伤害提高 50%"});
  return true;
}
