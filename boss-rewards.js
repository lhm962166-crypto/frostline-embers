"use strict";

const BOSS_REWARD_CORES = {};
const CORE_ELEMENT = {"火":"fire","水":"water","冰":"ice","雷":"lightning","风":"wind","草":"grass","岩":"stone"};
const WEEKLY_CORE_DESIGNS = {
  b03:["windScar","风痕斩","wave","首个武器命中处释放穿透风刃，沿攻击方向切过后排。",{power:52,range:370,radius:17,speed:735,cooldown:5.5}],
  b09:["wolfFrost","霜狼环袭","ring","霜环向四周散开，命中的敌人减速。",{power:32,count:9,range:255,radius:8,speed:430,slow:2.2,cooldown:6}],
  b02:["chessCross","星棋交锋","cross","命中点沿四个方向射出星棋棱光。",{power:41,range:245,width:15,cooldown:6.5}],
  b05:["earthGuard","岩脊震裂","pulse","震荡命中点周围敌人。",{power:65,radius:94,cooldown:7}],
  b13:["tideBlades","断潮三刃","fan","三道潮刃向攻击方向展开，穿透沿途敌人。",{power:44,range:300,count:3,spread:.34,radius:10,speed:660,cooldown:5.8}],
  b06:["thunderLine","雷鸣一闪","line","沿命中方向迸发贯穿雷光，石柱可阻挡。",{power:82,range:340,width:13,cooldown:6.2}],
  b11:["dualFlame","寒焰轮舞","field","交替释放寒霜与烈焰，周期伤害并减速。",{power:21,radius:82,duration:3.0,interval:.55,slow:.85,alternate:"#ff8d69",cooldown:7}],
  b01:["greenPact","翠藤回生","field","在命中处生长藤蔓，减缓敌人并恢复少量生命。",{power:19,radius:96,duration:3,interval:.60,slow:1.3,heal:6,cooldown:7.2}],
  b10:["machineArc","机神炮阵","fan","以较宽角度发射五枚贯穿光弹。",{power:35,count:5,spread:.25,range:285,radius:8,speed:720,cooldown:6.4}],
  b07:["fracture","虚界裂缝","field","命中点产生裂缝，持续牵引附近的普通敌人。",{power:23,radius:89,duration:2.8,interval:.56,pull:19,cooldown:7}],
  b08:["abyssTide","吞潮漩渊","field","展开大范围潮涌漩涡，牵引并减速敌群。",{power:16,radius:117,duration:3.2,interval:.64,pull:24,slow:.9,cooldown:7.4}],
  b14:["crimsonWing","赤月断翼","wave","释放宽幅赤色月刃，贯穿前方敌阵。",{power:66,range:280,radius:23,speed:560,cooldown:6.7}],
  b04:["originFlame","源焰陨击","pulse","命中处爆发火焰并留下短暂燃烧区域。",{power:52,radius:88,afterField:true,cooldown:7}],
  b12:["moonPrism","月蚀棱镜","chain","棱镜在可见敌人之间传递，最多连锁四个目标。",{power:48,count:4,range:140,cooldown:6.2}],
  b15:["starMatrix","星轨矩阵","ring","释放十二枚向外扩散的星轨弹。",{power:39,count:12,range:320,radius:7,speed:540,cooldown:7}]
};
const LEADER_CORE_STYLES = {
  rush:["wave","冲击刃",{power:41,range:275,radius:14,speed:625}],
  jump:["pulse","跃震",{power:43,radius:79}],
  sector:["fan","裂刃",{power:35,range:230,count:3,spread:.28,radius:9,speed:600}],
  beam:["line","贯光",{power:53,range:280,width:12}],
  circle:["pulse","震波",{power:47,radius:89}],
  target:["pulse","落印",{power:52,radius:71}],
  zone:["field","领域",{power:14,radius:72,duration:2.6,interval:.52}],
  ring:["ring","星环",{power:27,count:8,range:240,radius:7,speed:475}],
  shots:["fan","散射",{power:31,count:4,spread:.22,range:250,radius:7,speed:620}],
  spin:["field","回旋",{power:15,radius:73,duration:2.5,interval:.50,pull:8}],
  summon:["field","灵印",{power:15,radius:80,duration:3,interval:.6}],
  heal:["pulse","复苏",{power:40,radius:70,heal:7}]
};

function coreDescription(pattern) {
  return {
    wave:"命中处向攻击方向发射贯穿刃。",fan:"命中处向前方散射穿透弹。",
    line:"沿攻击方向释放贯穿光束。",pulse:"命中处释放范围震荡。",
    ring:"命中处向四周释放环形弹幕。",field:"命中处留下持续伤害区域。",cross:"从命中点向四个方向释放贯穿光束。",chain:"命中处连锁附近可见敌人。"
  }[pattern];
}

const SIGNATURE_CORE_DESIGNS={
  lanes:["line",{power:49,range:300,width:12}],
  cross:["cross",{power:35,range:220,width:12}],
  ring:["ring",{power:27,count:9,range:250,radius:7,speed:470}],
  hunt:["wave",{power:46,range:285,radius:15,speed:625}],
  checker:["cross",{power:34,range:205,width:16}],
  pillars:["pulse",{power:44,radius:90}],
  wave:["fan",{power:32,count:4,spread:.25,range:285,radius:8,speed:620}],
  spokes:["ring",{power:25,count:11,range:260,radius:7,speed:460}],
  beams:["line",{power:54,range:305,width:13}],
  split:["fan",{power:34,count:3,spread:.35,range:275,radius:10,speed:590}],
  safe:["field",{power:16,radius:85,duration:2.5,interval:.5}],
  fans:["fan",{power:31,count:5,spread:.22,range:265,radius:7,speed:620}]
};

function coreTacticalText(id){
  const spec=CORES[id];
  if(!spec)return "";
  const tactics={wave:"直线追击",fan:"扇面清敌",line:"远距贯穿",cross:"四向压制",pulse:"近身爆发",ring:"解围",field:"持续控场",chain:"连锁追击"};
  return (tactics[spec.pattern]||"范围补伤")+" · "+coreCooldown(id)+"秒冷却 · Q蓄势，下一次普攻或重击命中触发";
}

function worldSignatureCore(id,spec){
  const plan=BOSS_MECHANIC_PLAN[id];
  const [pattern,terms]=SIGNATURE_CORE_DESIGNS[plan.patterns[0]];
  const region=spec.regionIds[0],bonus={};
  if(region==="mondstadt")bonus.dash=.25;
  if(region==="liyue")bonus.armor=5;
  if(region==="inazuma")bonus.energy=3;
  if(region==="sumeru")bonus.heal=4;
  if(region==="fontaine")bonus.slow=.7;
  if(region==="natlan")bonus.energy=5;
  if(region==="nodkrai"&&pattern==="field")bonus.pull=12;
  if(region==="snezhnaya")bonus.slow=1.2;
  const additional=bonus.heal?" · 恢复4点生命":
    bonus.dash?" · 闪避冷却减少0.25秒":bonus.slow?" · 命中减速":bonus.pull?" · 牵引敌群":"";
  return {name:spec.name+"·"+plan.label,pattern,description:coreDescription(pattern)+additional,
    color:spec.color,element:CORE_ELEMENT[spec.auraElement],cooldown:Math.round((5.8+(plan.interval-12)*.4)*10)/10,...terms,...bonus,boss:id};
}

for (const [id,spec] of Object.entries(ENEMIES)) {
  if (!spec.boss || !spec.mob) continue;
  const weekly=WEEKLY_CORE_DESIGNS[id];
  if (weekly) {
    const [key,name,pattern,description,terms]=weekly;
    CORES[key]={name,pattern,description,color:spec.color,element:CORE_ELEMENT[spec.auraElement],...terms,boss:id};
    BOSS_REWARD_CORES[id]=key;
  } else {
    const key="leader-"+id;
    CORES[key]=BOSS_MECHANIC_PLAN[id]?worldSignatureCore(id,spec):{...LEADER_CORE_STYLES.circle[2],name:spec.name+"·震波",pattern:"pulse",
      description:coreDescription("pulse"),color:spec.color,element:CORE_ELEMENT[spec.auraElement],cooldown:6,boss:id};
    BOSS_REWARD_CORES[id]=key;
  }
}

function coreCooldown(id) {
  return CORES[id]?.cooldown || CORE_TIME;
}

function coreActionFields(run,kind) {
  return {angle:run.player.angle,
    coreToken:run.player.armed && (kind==="normal" || kind==="charged") ? run.player.coreToken : null};
}

function armBossCore(run) {
  const p=run.player;
  if (!p.core || p.armed || p.coreWait>0) return false;
  p.armed=true;
  p.coreToken=(p.coreToken||0)+1;
  sound(run,"arm");
  effect(run,"burst",p.x,p.y,CORES[p.core].color,{radius:31,life:.23});
  run.events.push({type:"message",text:CORES[p.core].name+" · 等待武器命中"});
  return true;
}

function equipBossCore(run,id) {
  const p=run.player;
  p.core=id;
  p.armed=false;
  p.coreToken=(p.coreToken||0)+1;
  p.coreWait=0;
}

function triggerCoreOnHit(run,enemy,origin,action,dealt) {
  if (!origin || dealt<=0 || !action || action.source==="core" || action.coreToken==null
      || !["normal","charged"].includes(action.kind)) return false;
  const angle=action.coreAngle ?? action.angle ?? directionTo(origin,enemy);
  return activateCore(run,enemy.x,enemy.y,angle,action.coreToken,enemy);
}

function coreDamage(run,enemy,power,source,action,slow=0) {
  if (enemy.hp<=0) return;
  damageEnemy(run,enemy,power,true,source,true,action);
  if (slow) enemy.slow=Math.max(enemy.slow,slow);
}

function corePulse(run,point,spec,action) {
  effect(run,"boss-core-pulse",point.x,point.y,spec.color,{radius:spec.radius,life:.46});
  for (const enemy of run.enemies) if (enemy.hp>0 && distance(point,enemy)<=spec.radius+enemy.radius && mobVisible(run,point,enemy)) {
    coreDamage(run,enemy,spec.power,point,action,spec.slow);
  }
}

function coreField(run,point,spec,action) {
  run.deploys.push({kind:"boss-core-field",x:point.x,y:point.y,angle:0,life:spec.duration,
    maxLife:spec.duration,wait:0,pulse:0,radius:spec.radius,color:spec.color,spec,weaponAction:action});
  effect(run,"boss-core-pulse",point.x,point.y,spec.color,{radius:spec.radius,life:.35});
}

function stepBossCoreField(run,item) {
  const spec=item.spec;
  const color=spec.alternate && item.pulse%2 ? spec.alternate : spec.color;
  for (const enemy of run.enemies) {
    if (enemy.hp<=0 || distance(item,enemy)>item.radius+enemy.radius || !mobVisible(run,item,enemy)) continue;
    if (spec.pull && !ENEMIES[enemy.kind].boss) {
      const angle=directionTo(enemy,item),amount=Math.min(spec.pull,distance(enemy,item));
      slide(run,enemy,Math.cos(angle)*amount,Math.sin(angle)*amount);
    }
    coreDamage(run,enemy,spec.power,item,item.weaponAction,spec.slow);
  }
  item.pulse++;
  item.wait=spec.interval;
  effect(run,"boss-core-pulse",item.x,item.y,color,{radius:item.radius,life:.23});
}

function coreBeam(run,point,angle,spec,action,seen) {
  const length=mobRayDistance(run,point,angle,spec.range);
  const end=mobPoint(point,angle,length);
  effect(run,"boss-core-beam",point.x,point.y,spec.color,{toX:end.x,toY:end.y,width:spec.width,life:.30});
  for (const enemy of run.enemies) {
    if (enemy.hp<=0 || seen.has(enemy.id) || !mobVisible(run,point,enemy)) continue;
    if (!mobLineHit({origin:point,angle,length},enemy,spec.width)) continue;
    seen.add(enemy.id);
    coreDamage(run,enemy,spec.power,point,action,spec.slow);
  }
}

function castBossCore(run,id,point,angle,initial,action) {
  const spec=CORES[id],pattern=spec.pattern;
  if (!pattern) {
    if (id==="frost") corePulse(run,point,{...spec,radius:135,power:49,slow:3},action);
    else if (id==="saw") coreField(run,point,{...spec,radius:78,power:15,duration:3.1,interval:.22},action);
    return;
  }
  if (pattern==="pulse") {
    corePulse(run,point,spec,action);
    if (spec.afterField) coreField(run,point,{...spec,power:13,duration:1.8,interval:.45,radius:65},action);
  } else if (pattern==="field") coreField(run,point,spec,action);
  else if (pattern==="line" || pattern==="cross") {
    const seen=new Set();
    const count=pattern==="cross"?4:1;
    for (let i=0;i<count;i++) coreBeam(run,point,angle+i*TAU/count,spec,action,seen);
  } else if (pattern==="chain") {
    const seen=new Set();
    let from=point;
    for (let i=0;i<spec.count;i++) {
      const nearest=run.enemies.filter(e=>e.hp>0&&!seen.has(e.id)&&distance(from,e)<=spec.range&&mobVisible(run,from,e))
        .sort((a,b)=>distance(from,a)-distance(from,b))[0];
      if (!nearest) break;
      seen.add(nearest.id);
      effect(run,"link",from.x,from.y,spec.color,{toX:nearest.x,toY:nearest.y,life:.36});
      coreDamage(run,nearest,spec.power,from,action);
      from=nearest;
    }
  } else {
    const count=spec.count || 1;
    const seen=new Map();
    if (initial?.hp>0) {
      seen.set(initial.id,0);
      coreDamage(run,initial,spec.power,point,action,spec.slow);
    }
    for (let i=0;i<count;i++) {
      const heading=pattern==="ring"?angle+i*TAU/count:angle+(i-(count-1)/2)*(spec.spread||0);
      bullet(run,point,heading,spec.speed,spec.power,{
        offset:0,color:spec.color,radius:spec.radius,life:spec.range/spec.speed,
        pierce:true,hit:seen,weaponAction:action,coreFx:pattern,coreSlow:spec.slow
      });
    }
  }
  if (spec.armor) run.player.armor=Math.min(run.player.maxArmor,run.player.armor+spec.armor);
  if (spec.heal) healCharacter(run,spec.heal,"core");
  if(spec.energy)run.player.energy=Math.min(run.player.maxEnergy,run.player.energy+spec.energy);
  if(spec.dash)run.player.dash=Math.max(0,run.player.dash-spec.dash);
}
