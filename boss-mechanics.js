"use strict";

// Encounter plans for the game's existing pixel-art enemies. Each stage has
// its own repertoire, warning geometry and a counter window.
const WEEKLY_BOSS_PLANS={
  b03:{label:"穿风折翼",thresholds:[.67,.29],moves:[["windDash","windBreath"],["windTurn","windRing","windBreath"],["windTurn","windRing","windDash","windBreath"]],patterns:["lanes","cross","lanes"],counters:["dodge","anchor","dodge"],interval:11.8,weak:2.7,damage:25},
  b09:{label:"霜狼猎场",thresholds:[.65,.26],moves:[["clawCombo","grandRush","iceField"],["frostFall","grandRush","tail"],["grandRush","ringBurst","clawCombo","frostFall"]],patterns:["hunt","ring","hunt"],counters:["dodge","interrupt","dodge"],interval:12.3,weak:2.5,damage:24},
  b02:{label:"星棋阵列",thresholds:[.70,.32],moves:[["grandSlash","swordWave"],["meteor","summon","swordWave"],["laserSweep","grandSlash","meteor","ringBurst"]],patterns:["checker","lanes","checker"],counters:["dodge","anchor","interrupt"],interval:12.6,weak:2.5,damage:25},
  b05:{label:"岩脉震阵",thresholds:[.68,.30],moves:[["quake","tail","grandSlash"],["meteor","dragonBreath","grandRush"],["quake","grandRush","meteor","dragonBreath"]],patterns:["ring","pillars","ring"],counters:["dodge","anchor","interrupt"],interval:13.2,weak:2.8,damage:28},
  b13:{label:"断潮剑阵",thresholds:[.64,.28],moves:[["aimedArrow","quickDraw","swordWave"],["tidalWave","grandRush","grandSlash"],["quickDraw","tidalWave","grandRush","swordWave"]],patterns:["cross","wave","cross"],counters:["dodge","interrupt","dodge"],interval:11.6,weak:2.4,damage:25},
  b06:{label:"雷印斩界",thresholds:[.69,.34],moves:[["quickDraw","grandSlash","swordWave"],["lightningFall","laserSweep","grandSlash"],["orbit","quickDraw","lightningFall","laserSweep"]],patterns:["cross","spokes","cross"],counters:["dodge","anchor","interrupt"],interval:12.1,weak:2.5,damage:27},
  b11:{label:"寒焰交替",thresholds:[.66,.31],moves:[["frostFall","iceField","iceNeedles"],["fireField","fireVolley","hurricane"],["meteor","iceField","fireField","hurricane"]],patterns:["split","safe","split"],counters:["dodge","anchor","dodge"],interval:13.4,weak:2.5,damage:26},
  b10:{label:"机神炮锁",thresholds:[.72,.33],moves:[["rocket","beam","quake"],["laserSweep","lightningFall","barrage"],["meteor","laserSweep","rocket","quake"]],patterns:["beams","checker","beams"],counters:["interrupt","anchor","interrupt"],interval:12.8,weak:2.7,damage:28},
  b01:{label:"翠藤腐域",thresholds:[.63,.25],moves:[["tail","rootField","grandRush"],["rootField","summon","ringBurst"],["orbit","grandRush","tail","rootField"]],patterns:["pillars","safe","hunt"],counters:["interrupt","anchor","dodge"],interval:13.1,weak:2.7,damage:24},
  b07:{label:"裂隙收束",thresholds:[.66,.28],moves:[["voidField","meteor","grandSlash"],["laserSweep","summon","ringBurst"],["voidField","grandSlash","laserSweep","meteor"]],patterns:["safe","spokes","safe"],counters:["dodge","anchor","interrupt"],interval:12.7,weak:2.6,damage:26},
  b08:{label:"深潮回涌",thresholds:[.70,.30],moves:[["tidalWave","hurricane","grandRush"],["voidField","meteor","aerialDive"],["tidalWave","grandRush","hurricane","voidField"]],patterns:["wave","ring","safe"],counters:["dodge","interrupt","anchor"],interval:13.5,weak:2.8,damage:28},
  b14:{label:"赤羽裁击",thresholds:[.65,.27],moves:[["quickDraw","swordWave","grandSlash"],["aerialDive","fireField","grandSlash"],["quickDraw","aerialDive","swordWave","fireField"]],patterns:["fans","hunt","fans"],counters:["dodge","dodge","interrupt"],interval:11.9,weak:2.5,damage:26},
  b04:{label:"源焰燃环",thresholds:[.68,.32],moves:[["dragonBreath","grandRush","fireField"],["meteor","fireField","quake"],["orbit","dragonBreath","meteor","grandRush"]],patterns:["pillars","ring","wave"],counters:["interrupt","anchor","dodge"],interval:12.9,weak:2.7,damage:28},
  b12:{label:"月矩极化",thresholds:[.71,.34],moves:[["voidField","meteor","beam"],["lightningFall","orbit","summon"],["meteor","voidField","orbit","lightningFall"]],patterns:["lanes","spokes","split"],counters:["anchor","interrupt","anchor"],interval:12.4,weak:2.6,damage:26},
  b15:{label:"星轨校准",thresholds:[.73,.36],moves:[["laserSweep","orbit","rocket"],["meteor","voidField","summon"],["orbit","laserSweep","meteor","ringBurst"]],patterns:["spokes","checker","beams"],counters:["interrupt","anchor","dodge"],interval:13.0,weak:2.8,damage:28}
};

// World-leader signatures have smaller fields and two phases. The entries
// deliberately vary patterns, counter methods and intervals within each region.
const WORLD_BOSS_ROWS={
  m0336:["风核回旋","spokes","lanes","dodge","anchor",.48,13.0],
  m0337:["雷核交错","cross","beams","interrupt","anchor",.53,13.4],
  m0342:["冰核霜域","ring","pillars","dodge","interrupt",.47,14.0],
  m0345:["霜花根冠","pillars","ring","interrupt","dodge",.43,13.5],
  m0349:["断翼风阵","beams","spokes","interrupt","dodge",.50,14.2],
  m0341:["岩核震环","pillars","checker","anchor","interrupt",.48,14.0],
  m0321:["水灵回潮","wave","safe","dodge","anchor",.49,13.4],
  m0324:["火冠出芽","ring","pillars","interrupt","anchor",.44,13.2],
  m0350:["岩兽震脊","cross","ring","dodge","interrupt",.52,12.8],
  m0315:["潜岩曲迹","hunt","lanes","dodge","interrupt",.47,13.7],
  m0311:["猊兽水痕","wave","fans","anchor","dodge",.45,13.3],
  m0307:["剑偶断流","cross","fans","dodge","interrupt",.51,12.4],
  m0344:["机关协列","checker","beams","interrupt","anchor",.54,13.6],
  m0310:["雷羽定标","hunt","cross","dodge","anchor",.46,12.9],
  m0305:["岩翼巡视","spokes","safe","anchor","dodge",.50,13.7],
  m0331:["双蜥连猎","cross","hunt","dodge","interrupt",.48,13.0],
  m0332:["冰蜥落痕","hunt","ring","dodge","anchor",.44,12.6],
  m0333:["雷蜥冲界","lanes","cross","interrupt","dodge",.47,12.7],
  m0340:["水核凝流","safe","wave","anchor","interrupt",.50,13.5],
  m0339:["火核引爆","pillars","split","interrupt","anchor",.48,13.2],
  m0320:["蕈羽飞旋","fans","pillars","dodge","interrupt",.46,12.9],
  m0355:["龙兽炮击","beams","hunt","interrupt","anchor",.52,13.3],
  m0351:["矩阵校验","checker","cross","anchor","interrupt",.54,13.8],
  m0338:["草核扩生","pillars","safe","anchor","interrupt",.45,13.5],
  m0343:["雷树根场","ring","cross","interrupt","anchor",.46,13.9],
  m0308:["沙虫风迹","lanes","spokes","dodge","anchor",.49,13.1],
  m0330:["三相浸礼","split","safe","anchor","dodge",.50,14.0],
  m0353:["冰舞旋曲","ring","fans","dodge","anchor",.49,12.9],
  m0354:["风舞旋曲","fans","spokes","dodge","interrupt",.50,12.8],
  m0312:["熔火蟹阵","pillars","ring","interrupt","anchor",.46,13.4],
  m0352:["珠光散射","beams","cross","interrupt","dodge",.50,13.2],
  m0348:["重场校准","checker","safe","anchor","interrupt",.52,13.9],
  m0335:["水影回澜","wave","hunt","dodge","anchor",.47,13.3],
  m0306:["石像裂阵","cross","pillars","interrupt","dodge",.51,13.1],
  m0317:["匿叶追猎","hunt","pillars","dodge","anchor",.46,12.7],
  m0313:["金焰羽雨","fans","hunt","dodge","interrupt",.49,13.0],
  m0323:["秘源雷网","beams","checker","interrupt","anchor",.54,13.6],
  m0322:["秘源冰幕","lanes","ring","anchor","interrupt",.53,13.5],
  m0329:["摹结根域","pillars","safe","interrupt","anchor",.45,13.6],
  m0325:["辉龙热脉","ring","wave","dodge","anchor",.50,13.8],
  m0326:["霜隐仪阵","safe","split","anchor","dodge",.47,13.1],
  m0309:["巡天霜翼","spokes","hunt","dodge","anchor",.49,13.4],
  m0314:["重拳压阵","cross","pillars","interrupt","dodge",.46,12.5],
  m0328:["魇语裂隙","safe","beams","anchor","interrupt",.53,13.7],
  m0318:["月蝶散辉","fans","safe","dodge","anchor",.48,13.1],
  m0319:["月守回旋","ring","hunt","dodge","interrupt",.47,12.9],
  m0316:["陆舰火线","lanes","beams","interrupt","anchor",.55,14.2],
  m0346:["冰狮掠痕","hunt","fans","dodge","anchor",.49,13.0],
  m0356:["衍生熔域","pillars","split","interrupt","anchor",.51,13.8],
  m0327:["雪刃交斩","cross","lanes","dodge","interrupt",.46,12.6],
  m0334:["锚浪回击","wave","cross","anchor","dodge",.48,13.2],
  m0347:["冰盘震环","ring","checker","interrupt","anchor",.50,13.4]
};

const BOSS_REGION_ARENAS={
  mondstadt:{name:"风压导流器",effect:"闪避就绪 · 风场提速",color:"#a1e7c9",aid:"dash"},
  liyue:{name:"岩柱稳固机关",effect:"回复生命 · 岩阵减伤",color:"#ecc27b",aid:"shield"},
  inazuma:{name:"雷域导流机关",effect:"大招充能 · 导电伤敌",color:"#d0b0ff",aid:"energy"},
  sumeru:{name:"净化地脉装置",effect:"恢复6点生命 · 藤蔓牵制",color:"#b9e980",aid:"heal"},
  fontaine:{name:"水流调节阀",effect:"回复生命 · 水流偏转",color:"#9ddfea",aid:"shield"},
  natlan:{name:"燃素泄压阀",effect:"大招充能 · 燃素喷发",color:"#ffb17a",aid:"energy"},
  nodkrai:{name:"月矩磁极开关",effect:"闪避就绪 · 磁场牵引",color:"#b6c9fa",aid:"polarity"},
  snezhnaya:{name:"供暖装置",effect:"热源解除冰滑",color:"#badff6",aid:"armor"}
};

const BOSS_PATTERN_TIPS={
  lanes:"移入蓝绿色安全通行带",cross:"避开交叉直线，斜向移动",ring:"观察内外圈，进入未标记区域",
  hunt:"落点锁定后持续横向移动",checker:"进入未标红的棋格",pillars:"避开逐个标记的落点",
  wave:"穿过潮线预留的缺口",spokes:"站在相邻射线之间",beams:"离开贯穿预警带",
  split:"及时移动至亮色安全侧",safe:"进入蓝绿色安全圈",fans:"从射线之间穿过"
};
const BOSS_MECHANIC_PLAN={};
for(const [id,plan] of Object.entries(WEEKLY_BOSS_PLANS)){
  BOSS_MECHANIC_PLAN[id]=plan;
  ENEMIES[id].stageMoves=plan.moves;ENEMIES[id].phaseThresholds=plan.thresholds;
}
for(const [id,[label,first,second,counterA,counterB,threshold,interval]] of Object.entries(WORLD_BOSS_ROWS)){
  const spec=ENEMIES[id],moves=spec.moves;
  const plan={label,thresholds:[threshold],moves:[moves.slice(0,Math.max(2,moves.length-1)),[moves.at(-1),...moves.slice(0,-1)]],
    patterns:[first,second],counters:[counterA,counterB],interval,weak:2.0,damage:18};
  BOSS_MECHANIC_PLAN[id]=plan;
  spec.stageMoves=plan.moves;spec.phaseThresholds=plan.thresholds;
}

function bossPlan(enemy){return BOSS_MECHANIC_PLAN[enemy.kind]}
function bossStageIndex(enemy){return Math.min((enemy.bossPhase||1)-1,bossPlan(enemy).patterns.length-1)}

function arenaBounds(){
  return {left:FIELD.left+12,right:FIELD.right-12,top:FIELD.top+12,bottom:FIELD.bottom-12};
}
function arenaPoint(run,x,y,radius=14){
  return findOpenPoint(run,x,y,radius);
}
function arenaRect(x,y,w,h){return {kind:"rect",x,y,w,h}}
function arenaCircle(point,radius){return {kind:"circle",x:point.x,y:point.y,radius}}
function arenaLine(point,angle,length,width){return {kind:"line",origin:{x:point.x,y:point.y},angle,length,width}}

function bossSafePoint(run,enemy,wave){
  // Search in the player's accessible component, keeping the marked refuge
  // away from the boss and from painted collision footprints.
  const p=run.player,b=arenaBounds(),candidates=[];
  for(const dx of [-130,0,130])for(const dy of [-90,0,90]){
    const point=arenaPoint(run,clamp(p.x+dx,b.left+62,b.right-62),clamp(p.y+dy,b.top+62,b.bottom-62),p.radius+3);
    if(openAt(run,point.x,point.y,p.radius)&&mobRoute(run,p,point).length)candidates.push(point);
  }
  candidates.sort((a,b)=>Math.abs(distance(p,a)-110)-Math.abs(distance(p,b)-110)||distance(b,enemy)-distance(a,enemy));
  return candidates[wave%candidates.length]||arenaPoint(run,p.x,p.y);
}

function bossPatternGeometry(run,enemy,kind,wave,phase){
  const p=run.player,b=arenaBounds(),center={x:(b.left+b.right)/2,y:(b.top+b.bottom)/2};
  const angle=directionTo(enemy,p),large=ENEMIES[enemy.kind].weekly;
  const danger=[],safe=[];
  const width=b.right-b.left,height=b.bottom-b.top;
  // Geometry is locked at warning start. Every strike has a fresh warning.
  switch(kind){
    case "lanes":{
      const horizontal=(wave+phase)%2===0;
      const count=horizontal?4:5,span=(horizontal?height:width)/count;
      const gap=clamp((horizontal?p.y-b.top:p.x-b.left)/span|0,0,count-1);
      const openLane=wave%2?gap===count-1?gap-1:gap+1:gap;
      for(let i=0;i<count;i++){
        const rect=horizontal?arenaRect(b.left,b.top+i*span,width,span):arenaRect(b.left+i*span,b.top,span,height);
        (i===openLane?safe:danger).push(rect);
      }
      break;
    }
    case "split":{
      const vertical=(phase+wave)%2===0;
      const first=(wave+phase)%3!==0;
      const split=vertical?clamp(p.x+(first?90:-90),b.left+70,b.right-70):clamp(p.y+(first?85:-85),b.top+60,b.bottom-60);
      const a=vertical?arenaRect(b.left,b.top,split-b.left,height):arenaRect(b.left,b.top,width,split-b.top);
      const c=vertical?arenaRect(split,b.top,b.right-split,height):arenaRect(b.left,split,width,b.bottom-split);
      danger.push(first?a:c);safe.push(first?c:a);break;
    }
    case "checker":{
      const cols=5,rows=3,w=width/cols,h=height/rows;
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const rect=arenaRect(b.left+x*w,b.top+y*h,w,h);
        ((x+y+phase+wave)%2?danger:safe).push(rect);
      }
      break;
    }
    case "cross":{
      const tilt=angle+(wave?Math.PI/4:0),size=large?25:18;
      for(let i=0;i<2;i++){
        const a=tilt+i*Math.PI/2,from=mobPoint(p,a+Math.PI,620);
        danger.push(arenaLine(from,a,1240,size));
      }
      break;
    }
    case "beams":{
      const theta=angle+(wave%2?.18:-.18);
      for(let i=-1;i<=1;i++){
        const a=theta+i*.45;
        danger.push(arenaLine(enemy,a,Math.min(850,mobRayDistance(run,enemy,a,850)),large?21:16));
      }
      break;
    }
    case "spokes":{
      for(let i=0;i<(large?6:4);i++){
        const a=angle+i*TAU/(large?6:4)+wave*.28;
        danger.push(arenaLine(center,a,720,large?18:14));
      }
      break;
    }
    case "fans":{
      for(let i=-2;i<=2;i++){
        const a=angle+i*.34+wave*.12;
        danger.push(arenaLine(enemy,a,Math.min(690,mobRayDistance(run,enemy,a,690)),large?14:11));
      }
      break;
    }
    case "ring":{
      const point=wave%2?center:{x:enemy.x,y:enemy.y};
      const inner=large?72:58,outer=large?200:155;
      danger.push({kind:"ring",x:point.x,y:point.y,inner,outer});
      safe.push(arenaCircle(point,inner));
      break;
    }
    case "hunt":{
      danger.push(arenaCircle(p,large?68:55));
      const heading=angle+Math.PI/2+(wave%2?Math.PI:0);
      for(const n of [-1,1]){
        const point=mobPoint(p,heading+n*.5,large?110:90);
        danger.push(arenaCircle(point,large?47:36));
      }
      break;
    }
    case "pillars":{
      for(let i=0;i<(large?5:3);i++){
        const a=angle+i*TAU/(large?5:3)+wave*.6;
        const point=i===0?p:mobPoint(center,a,105+phase*22);
        danger.push(arenaCircle(point,large?52:42));
      }
      break;
    }
    case "wave":{
      const vertical=(phase+wave)%2===0;
      const span=vertical?width:height,strip=large?48:38;
      const gap=clamp((vertical?p.x-b.left:p.y-b.top)-55,0,span-110);
      for(let offset=45;offset<(vertical?height:width);offset+=large?110:130){
        if(vertical){danger.push(arenaRect(b.left,b.top+offset,gap,strip),arenaRect(b.left+gap+110,b.top+offset,width-gap-110,strip));}
        else{danger.push(arenaRect(b.left+offset,b.top,strip,gap),arenaRect(b.left+offset,b.top+gap+110,strip,height-gap-110));}
      }
      break;
    }
    case "safe":{
      const point=bossSafePoint(run,enemy,wave);
      safe.push(arenaCircle(point,large?76:82));
      if(large&&phase===3){const extra=arenaPoint(run,center.x,center.y);if(distance(extra,point)>150)safe.push(arenaCircle(extra,65));}
      danger.push({kind:"outside",areas:safe});
      break;
    }
  }
  return {danger,safe};
}

function bossPatternContains(shape,point){
  const r=point.radius||0;
  if(shape.kind==="circle")return distance(shape,point)<shape.radius+r;
  if(shape.kind==="ring"){const gap=distance(shape,point);return gap+r>shape.inner&&gap-r<shape.outer}
  if(shape.kind==="rect")return point.x>shape.x-r&&point.x<shape.x+shape.w+r&&point.y>shape.y-r&&point.y<shape.y+shape.h+r;
  if(shape.kind==="line")return mobLineHit(shape,point,shape.width);
  if(shape.kind==="outside")return !shape.areas.some(area=>distance(area,point)+r<area.radius);
  return false;
}

function bossMechanicAnchor(run,enemy){
  const p=run.player,b=arenaBounds();
  const points=[[-80,45],[80,45],[-65,-65],[65,-65]].map(([dx,dy])=>
    arenaPoint(run,clamp(p.x+dx,b.left+25,b.right-25),clamp(p.y+dy,b.top+25,b.bottom-25),17));
  return points.find(point=>distance(point,p)>35&&distance(point,enemy)>enemy.radius+22&&mobRoute(run,p,point).length)||arenaPoint(run,p.x,p.y,17);
}

function startBossMechanic(run,enemy){
  const plan=bossPlan(enemy),index=bossStageIndex(enemy),weekly=ENEMIES[enemy.kind].weekly;
  const arena=BOSS_REGION_ARENAS[ENEMIES[enemy.kind].regionIds[0]];
  const kind=plan.patterns[index],counter=plan.counters[index],phase=enemy.bossPhase;
  const waves=weekly?(phase===1?1:phase===2?2:3):(phase===1?1:2);
  const duration=kind==="safe"||counter==="anchor"?1.65:1.28;
  const threshold=Math.round(Math.min(weekly?75:42,enemy.maxHp*(weekly?.065:.10)));
  enemy.bossMechanic={kind,counter,label:plan.label,phase,wave:0,waves,until:run.time+duration,duration,
    ...bossPatternGeometry(run,enemy,kind,0,phase),anchor:bossMechanicAnchor(run,enemy),
    used:false,avoided:true,damage:0,threshold,arena};
  enemy.mobAttack=null;enemy.mobWalking=false;enemy.mobIntent="mechanic";
  if(run.bossReport)run.bossReport.mechanics=(run.bossReport.mechanics||0)+1;
  sound(run,"enemy-ready",{point:enemy,boss:true,actor:enemy.id,element:enemyAura(enemy),windup:duration,cue:"magic"});
  run.events.push({type:"message",text:plan.label+" · "+(counter==="anchor"?"靠近机关按 E 中断":counter==="interrupt"?"蓄力时攻击首领以中断":BOSS_PATTERN_TIPS[kind])});
}

function finishBossMechanic(run,enemy,success,reason){
  const mechanic=enemy.bossMechanic,plan=bossPlan(enemy);
  if(!mechanic)return;
  enemy.bossMechanic=null;enemy.phaseMechanicResolved=true;
  enemy.mechanicReady=run.time+plan.interval*(enemy.bossPhase>=3?.72:.80);
  enemy.mobAttack=null;enemy.mobIntent="recover";
  const duration=success?plan.weak:1.05;
  // Even a failed signature ends in a brief recovery. A successful counter
  // exposes a longer, explicitly visible weak point.
  enemy.wait=Math.max(enemy.wait,duration+.3);enemy.mobStagger=duration;
  if(success){
    enemy.mobWard=0;enemy.mobCocoonTime=0;
    enemy.mobWeakUntil=run.time+duration;
    if(run.bossReport){run.bossReport.breaks++;run.bossReport.counters=(run.bossReport.counters||0)+1;}
    run.feel.stop=Math.max(run.feel.stop||0,0.105);
    run.feel.shake=Math.max(run.feel.shake||0,0.26);
    run.feel.shakeStrength=Math.max(run.feel.shakeStrength||0,5.0);
    sparks(run,enemy.x,enemy.y,"#ffe8b8",26);
    effect(run,"boss-crash",enemy.x,enemy.y,ENEMIES[enemy.kind].color,{radius:enemy.radius+34,angle:enemy.angle,life:.6});
    sound(run,"hit",{point:enemy,boss:true,break:true,source:"player",actor:enemy.id});
    run.events.push({type:"message",text:reason+" · 破绽 "+duration.toFixed(1)+" 秒"});
  }else run.events.push({type:"message",text:"招式结束 · 抓住短暂收招时机"});
}

function bossMechanicHit(run,enemy,dealt,shieldDamage,broken){
  const state=enemy.bossMechanic;
  if(!state||state.counter!=="interrupt"||enemy.hp<=0)return;
  state.damage+=dealt+Math.min(shieldDamage,dealt);
  if(broken||state.damage>=state.threshold)finishBossMechanic(run,enemy,true,"蓄力打断");
}

function stepBossMechanic(run,enemy){
  const plan=bossPlan(enemy);
  if(!plan||run.bossScene||enemy.hp<=0)return false;
  const state=enemy.bossMechanic;
  if(!state){
    if(run.time<(enemy.mechanicReady||0)||enemy.mobAttack||enemy.mobStagger>0||enemy.mobCocoonTime>0)return false;
    startBossMechanic(run,enemy);return true;
  }
  enemy.mobWalking=false;enemy.mobIntent="mechanic";
  if(run.time<state.until)return true;
  if(state.danger.some(shape=>bossPatternContains(shape,run.player))){
    const insideDome = typeof weeklyBossInsideDome === "function" && weeklyBossInsideDome(run, run.player);
    const protectedByDash=insideDome||(run.player.invulnerable>0&&run.player.dashLeft>0);
    if(!protectedByDash)state.avoided=false;
    if(run.bossReport&&!protectedByDash)run.bossReport.mechanicHits=(run.bossReport.mechanicHits||0)+1;
    if(!insideDome) hurtPlayer(run,plan.damage+(state.phase-1)*2,{kind:enemy.kind,element:enemyAura(enemy),
      label:state.label,tip:BOSS_PATTERN_TIPS[state.kind],sourceX:enemy.x,sourceY:enemy.y});
  }
  effect(run,"boss-pattern-flash",enemy.x,enemy.y,ENEMIES[enemy.kind].color,
    {shapes:state.danger,kind:state.kind,element:enemyAura(enemy),life:.50});
  run.feel.shake=Math.max(run.feel.shake||0,.22);
  run.feel.shakeStrength=Math.max(run.feel.shakeStrength||0,4.2);
  sound(run,"enemy-impact",{point:enemy,boss:true,actor:enemy.id,element:enemyAura(enemy),cue:"magic"});
  if(++state.wave>=state.waves){
    finishBossMechanic(run,enemy,state.avoided,state.avoided?"成功规避连段":"");return true;
  }
  Object.assign(state,bossPatternGeometry(run,enemy,state.kind,state.wave,state.phase));
  state.until=run.time+state.duration;
  return true;
}

function bossArenaControl(run){
  if(run.mode!=="battle"||run.bossScene)return null;
  const enemy=run.enemies.find(e=>e.hp>0&&e.bossMechanic&&!e.bossMechanic.used&&distance(e.bossMechanic.anchor,run.player)<65);
  if(!enemy)return null;
  return {kind:"terrain",feature:"boss-arena",enemy,label:enemy.bossMechanic.arena.name+" · "+(enemy.bossMechanic.counter==="anchor"?"中断招式":enemy.bossMechanic.arena.effect)};
}
function activateBossArena(run,enemy){
  const state=enemy.bossMechanic,p=run.player;
  if(!state||state.used||run.bossScene||distance(state.anchor,p)>=65)return false;
  state.used=true;
  const region=ENEMIES[enemy.kind].regionIds[0];
  run.bossArenaEffect={...state.anchor,region,color:state.arena.color,radius:100,until:run.time+3.5,nextPulse:run.time,source:enemy.id};
  switch(state.arena.aid){
    case "dash":p.dash=0;break;
    case "shield":healCharacter(run,6,"boss-arena");break;
    case "energy":relicCharge(run,"player",10);break;
    case "heal":healCharacter(run,6,"boss-arena");break;
    case "polarity":p.dash=0;relicCharge(run,"player",6);break;
    case "armor":break;
  }
  run.terrainCounts.bossArena=(run.terrainCounts.bossArena||0)+1;
  growthAdventureEvent(run,"terrain-activate",{point:state.anchor,feature:"boss-arena"});
  effect(run,"burst",state.anchor.x,state.anchor.y,state.arena.color,{radius:42,life:.45});
  sound(run,"terrain-pulse",{point:state.anchor,element:enemyAura(enemy),source:"terrain"});
  if(region==="inazuma"&&terrainTile(run,"conductive"))activateTerrainWater(run);
  if(region==="fontaine"&&run.terrainState?.regional?.type==="current")activateRegionalFeature(run);
  if(region==="natlan"&&run.terrainState?.regional?.type==="lava")activateRegionalFeature(run);
  if(region==="nodkrai"&&run.terrainState?.regional?.type==="magnet")activateRegionalFeature(run);
  if(state.counter==="anchor")finishBossMechanic(run,enemy,true,state.arena.name+"反制");
  else run.events.push({type:"message",text:state.arena.effect+" · 继续观察预警"});
  return true;
}

function bossMechanicStatus(enemy,time){
  const state=enemy?.bossMechanic;
  if(!state)return "";
  const goal=state.counter==="anchor"&&!state.used?"靠近机关 E":state.counter==="interrupt"?
    "打断 "+Math.floor(state.damage)+"/"+state.threshold:BOSS_PATTERN_TIPS[state.kind];
  return state.label+" "+(state.wave+1)+"/"+state.waves+" · "+goal+" · "+Math.max(0,state.until-time).toFixed(1)+"秒";
}

function bossArenaInside(run,point,region){
  const field=run.bossArenaEffect;
  return Boolean(field&&field.region===region&&field.until>run.time&&distance(field,point)<=field.radius);
}

function stepBossArenaEffect(run,dt){
  const field=run.bossArenaEffect;
  if(!field)return;
  if(run.mode!=="battle"||run.bossScene||field.until<=run.time){run.bossArenaEffect=null;return;}
  const targets=run.enemies.filter(enemy=>enemy.hp>0&&distance(field,enemy)<=field.radius+enemy.radius&&mobVisible(run,field,enemy));
  if(field.region==="inazuma"||field.region==="natlan"){
    if(run.time>=field.nextPulse){
      field.nextPulse=run.time+.9;
      const element=field.region==="inazuma"?"lightning":"fire";
      for(const enemy of targets){
        terrainHit(run,enemy,field.region==="inazuma"?9:12,field,element);
        if(run.bossScene)return;
      }
      effect(run,"burst",field.x,field.y,field.color,{radius:field.radius,life:.25});
    }
  }else if(field.region==="sumeru"){
    for(const enemy of targets)enemy.slow=Math.max(enemy.slow,.5);
  }else if(field.region==="fontaine"||field.region==="nodkrai"){
    for(const enemy of targets){
      if(ENEMIES[enemy.kind].boss)continue;
      if(field.region==="fontaine")slide(run,enemy,75*dt,0);
      else{
        const gap=Math.max(14,distance(enemy,field));
        slide(run,enemy,(field.x-enemy.x)*90*dt/gap,(field.y-enemy.y)*90*dt/gap);
      }
    }
  }
}
