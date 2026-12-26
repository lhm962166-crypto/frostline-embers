"use strict";

// Each route has an entry perk, a follow-up and a finisher. Existing dodge and
// reaction perks remain valid in old saves and count toward those routes.
const COMBAT_BUILDS = {
  dodge:{name:"闪避反击",color:"#91dcfa",perks:["counterstep","counterwave","counterblade"]},
  fire:{name:"烈火爆发",color:"#ffad79",perks:["ember-heat","ember-mirror","ember-inferno"]},
  element:{name:"元素连锁",color:"#d7b6ff",perks:["spill","cascade","reaction-storm"]},
  ice:{name:"冰晶碎裂",color:"#a8eaff",perks:["frost-mark","frost-shards","frost-storm"]},
  stone:{name:"岩势破阵",color:"#e9bf75",perks:["ward-impact","ward-bastion","ward-quake"]},
  wind:{name:"风眼聚怪",color:"#a3efd4",perks:["wind-eye","wind-gather","wind-tempest"]},
  partner:{name:"伙伴追击",color:"#a3e3ad",perks:["ally-mark","ally-link","ally-finisher"]},
  core:{name:"首领核心",color:"#e7a8c9",perks:["core-resonance","core-channel","core-aftershock"]}
};

Object.assign(GROWTH_GROUPS,{
  fire:{name:"烈火爆发",color:"#ffad79",icon:"火"},
  ice:{name:"冰晶碎裂",color:"#a8eaff",icon:"冰"},
  stone:{name:"岩势破阵",color:"#e9bf75",icon:"岩"},
  wind:{name:"风眼聚怪",color:"#a3efd4",icon:"风"},
  core:{name:"首领核心",color:"#e7a8c9",icon:"核"}
});
const BUILD_PERK_ROWS=[
  ["counterblade","残影剑气","dodge","counterwave","反击命中后释放沿攻击方向的剑气，对正前方最多2个敌人追加18点伤害。"],
  ["ember-heat","聚火","fire",null,"火元素命中积攒热度（0.5秒间隔，最多4层）。4层后主角重击或大招引爆热度，在目标附近释放火焰冲击。"],
  ["ember-mirror","炎影分身","fire","ember-heat","聚火引爆的范围扩至155，最多攻击3个敌人，每个受到额外18点伤害。"],
  ["ember-inferno","烈焰回旋","fire","ember-mirror","引爆后释放第二道火焰回旋，附近最多3个敌人受到额外12点伤害，并回复4点大招充能。"],
  ["reaction-storm","元素风暴","element","cascade","元素反应后每5秒引发一次扩散风暴，最多3个目标各受到14点追击伤害。"],
  ["frost-mark","寒晶蓄积","ice",null,"冰元素命中积攒寒晶，最多3层。重击命中冻结敌人或拥有3层时引爆。首领也可通过寒晶触发。"],
  ["frost-shards","冰晶飞溅","ice","frost-mark","碎冰命中后向周围飞溅，对最多3个敌人各造成14点伤害，并减速普通敌人1.2秒。"],
  ["frost-storm","寒霜爆裂","ice","frost-shards","引爆额外释放冰霜环，最多4个敌人各受到12点伤害，主角战技冷却减少0.8秒。"],
  ["ward-impact","岩势蓄积","stone",null,"主角命中时每6秒积攒1层岩势（拥有技能护盾时更快）。重击消耗2层释放岩震。"],
  ["ward-bastion","坚岩守势","stone","ward-impact","岩震范围扩大至135，最多攻击3个敌人。"],
  ["ward-quake","崩岩重震","stone","ward-bastion","岩震额外造成一次14点范围伤害。"],
  ["wind-eye","聚风之眼","wind",null,"风元素战技或重击命中时形成1.3秒风眼，将周围普通敌人吸向中心（6秒冷却）。"],
  ["wind-gather","环风牵引","wind","wind-eye","风眼半径扩大至175，牵引速度提高，聚拢结束时最多3个敌人受到10点伤害。"],
  ["wind-tempest","风暴收束","wind","wind-gather","风眼持续至1.8秒，结束冲击提高到16点且作用于最多4个敌人。"],
  ["ally-mark","主角印记","partner",null,"主角攻击留下4秒协攻标记，伙伴命中消耗标记，对该目标追加12点伤害（同一目标4秒间隔）。"],
  ["ally-link","协同追击","partner","ally-mark","伙伴引爆标记时，附近额外1个敌人受到12点追击伤害。"],
  ["ally-finisher","双星合击","partner","ally-link","引爆标记额外回复伙伴5点大招充能，每4秒至多触发一次。"],
  ["core-resonance","首领共振","core",null,"首领招式实际触发时，引发半径115的共振，最多2个敌人各受到16点伤害。"],
  ["core-channel","核心回路","core","core-resonance","共振触发后，继承招式剩余冷却减少0.8秒。"],
  ["core-aftershock","遗招震荡","core","core-channel","核心共振再产生一道冲击，半径160内最多3个敌人各受到14点伤害。"]
];
const BUILD_PERKS=Object.fromEntries(BUILD_PERK_ROWS.map(([id,name,group,requires,detail])=>[id,{name,group,requires,detail}]));
Object.assign(GROWTH_PERKS,BUILD_PERKS);
Object.assign(RUN_PERKS,BUILD_PERKS);
const BUILD_BY_PERK=new Map(Object.entries(COMBAT_BUILDS).flatMap(([id,build])=>build.perks.map((perk,index)=>[perk,{id,build,index}])));

function buildElements(run) {
  return [run.role.galleryKit?.element||run.role.element,run.partner&&PARTNER_ELEMENTS[run.partner.entry.element]]
    .map(normalizeElement).filter(Boolean);
}

function combatBuildEligible(run,id) {
  const route=BUILD_BY_PERK.get(id);
  if(!route) return true;
  const owned=route.build.perks.some(perk=>run.perks.has(perk));
  if(owned) return true;
  if(["fire","ice","wind"].includes(route.id)) return buildElements(run).includes(route.id);
  if(route.id==="partner") return Boolean(run.partner);
  if(route.id==="core") return Boolean(run.player.core);
  if(route.id==="element") return growthElementAvailable(run);
  return true;
}

function buildProgress(run,id) {
  return COMBAT_BUILDS[id].perks.filter(perk=>run.perks.has(perk)).length;
}

function buildState(run) {
  return run.growth.builds ||= {heat:0,cold:0,ward:0,wind:null};
}

function resetBuildRoom(run) {
  if(!run.growth) return;
  Object.assign(buildState(run),{heat:0,cold:0,ward:0,wind:null});
}

function buildHit(run,enemy,action,bonus) {
  if(!growthEnabled(run)||run.mode!=="battle"||run.bossScene||!action||
    ["growth","relic","reaction","terrain","core"].includes(action.source)) return;
  const state=buildState(run),kind=relicActionKind(action),element=normalizeElement(action.element);
  const ally=action.kind==="partner",heavy=!ally&&["charged","plunge","burst"].includes(kind);
  const owns=id=>run.perks.has(id);
  if(owns("counterblade")&&bonus?.counter) {
    const theta=directionTo(run.player,enemy);
    const targets=run.enemies.filter(e=>e.hp>0&&distance(run.player,e)<180+e.radius&&
      Math.cos(directionTo(run.player,e)-theta)>.78&&crewClearPath(run,run.player,e)).slice(0,2);
    for(const target of targets) {
      effect(run,"element-chain",run.player.x,run.player.y,"#91dcfa",{toX:target.x,toY:target.y,life:.32});
      damageEnemy(run,target,18,true,run.player,false,{kind:"growth",source:"growth",noTalent:true,noRelic:true,element:"physical"});
      if(run.bossScene) break;
    }
    growthNotify(run,"counterblade",enemy,"残影剑气");
  }
  if(owns("ember-heat")) {
    if(element==="fire"&&growthReady(run,"heat-stack",.5)) state.heat=Math.min(4,state.heat+1);
    if(state.heat>=4&&heavy) {
      state.heat=0;
      effect(run,"burst",enemy.x,enemy.y,"#ff9d5b",{radius:owns("ember-mirror")?155:100,life:.55});
      growthPulse(run,enemy,owns("ember-mirror")?3:2,owns("ember-mirror")?18:14,owns("ember-mirror")?155:100,null,"#ffad79");
      growthNotify(run,"ember-heat",enemy,"热度引爆");
      if(owns("ember-mirror"))growthNotify(run,"ember-mirror",enemy,"炎影分身");
      if(owns("ember-inferno")&&!run.bossScene) {
        growthPulse(run,enemy,3,12,150,null,"#ffc180");relicCharge(run,"player",4);
        growthNotify(run,"ember-inferno",enemy,"烈焰回旋");
      }
    }
  }
  if(owns("frost-mark")) {
    if(element==="ice"&&growthReady(run,"cold-stack",.5)) state.cold=Math.min(3,state.cold+1);
    if(heavy&&(state.cold>=3||enemy.rosterFrozenUntil>run.time)&&growthReady(run,"frost-mark",3)) {
      state.cold=0;
      growthPulse(run,enemy,owns("frost-shards")?3:2,14,120,null,"#a8eaff");
      if(owns("frost-shards")) for(const target of run.enemies) {
        if(target.hp>0&&!ENEMIES[target.kind]?.boss&&distance(target,enemy)<125)target.slow=Math.max(target.slow,1.2);
      }
      growthNotify(run,"frost-mark",enemy,"寒晶碎裂");
      if(owns("frost-shards"))growthNotify(run,"frost-shards",enemy,"冰晶飞溅");
      if(owns("frost-storm")&&!run.bossScene) {
        growthPulse(run,enemy,4,12,165,null,"#e0f9ff");run.player.skillWait=Math.max(0,run.player.skillWait-.8);
        growthNotify(run,"frost-storm",enemy,"寒霜爆裂");
      }
    }
  }
  if(owns("ward-impact")&&!ally) {
    const p=run.player;
    if(growthReady(run,"ward-grant",6)) {
      state.ward=Math.min(2,state.ward+1);
      growthNotify(run,"ward-impact",p,"岩势凝聚");
    }
    if((p.weaponShield>0||run.partner?.shield>0)&&growthReady(run,"ward-stack",.55))state.ward=Math.min(2,state.ward+1);
    if(heavy&&state.ward>=2) {
      state.ward=0;
      effect(run,"burst",p.x,p.y,"#e9bf75",{radius:135,life:.48});
      growthPulse(run,p,owns("ward-bastion")?3:2,16,owns("ward-bastion")?135:95,null,"#e9bf75");
      growthNotify(run,"ward-impact",p,"蓄势岩震");
      if(owns("ward-bastion"))growthNotify(run,"ward-bastion",p,"坚岩扩震");
      if(owns("ward-quake")&&!run.bossScene) {
        growthPulse(run,p,3,14,145,null,"#f0ce90");p.armor=Math.min(p.maxArmor,p.armor+4);
        growthNotify(run,"ward-quake",p,"崩岩重震");
      }
    }
  }
  if(owns("wind-eye")&&element==="wind"&&["charged","skill","burst"].includes(kind)&&growthReady(run,"wind-eye",6)) {
    state.wind={x:enemy.x,y:enemy.y,until:run.time+(owns("wind-tempest")?1.8:1.3),
      radius:owns("wind-gather")?175:125,speed:owns("wind-gather")?94:65};
    effect(run,"burst",enemy.x,enemy.y,"#a3efd4",{radius:state.wind.radius,life:.6});
    growthNotify(run,"wind-eye",enemy,"风眼形成");
  }
  if(owns("ally-mark")&&run.partner) {
    if(!ally&&enemy.hp>0&&!(enemy.buildAllyReady>run.time)) {
      enemy.buildAllyMark=run.time+4;enemy.buildAllyReady=run.time+4;
      growthNotify(run,"ally-mark",enemy,"协攻印记");
    } else if(ally&&enemy.buildAllyMark>run.time) {
      enemy.buildAllyMark=0;
      if(enemy.hp>0)damageEnemy(run,enemy,12,true,run.partner,false,{kind:"growth",source:"growth",noTalent:true,noRelic:true,element:"physical"});
      if(owns("ally-link")&&!run.bossScene){growthPulse(run,enemy,1,12,130,enemy,"#a3e3ad");growthNotify(run,"ally-link",enemy,"协同追击");}
      if(owns("ally-finisher")&&growthReady(run,"ally-finisher",4)) {
        gainPartnerCharge(run.partner,5);run.player.energy=Math.min(run.player.maxEnergy,run.player.energy+3);
        growthNotify(run,"ally-finisher",enemy,"双星合击");
      } else growthNotify(run,"ally-mark",enemy,"伙伴引爆印记");
    }
  }
}

function buildReaction(run,enemy) {
  if(growthEnabled(run)&&run.perks.has("reaction-storm")&&growthReady(run,"reaction-storm",5)) {
    growthPulse(run,enemy,3,14,165,null,"#d7b6ff");
    growthNotify(run,"reaction-storm",enemy,"元素风暴");
  }
}

function buildCore(run,data) {
  if(!run.perks.has("core-resonance")||!growthReady(run,"core-resonance",3))return;
  const point=data.point||run.player;
  growthPulse(run,point,2,16,115,null,"#e7a8c9");
  growthNotify(run,"core-resonance",point,"首领共振");
  if(run.perks.has("core-channel")){
    run.player.coreWait=Math.max(0,run.player.coreWait-.8);
    run.player.energy=Math.min(run.player.maxEnergy,run.player.energy+4);
    growthNotify(run,"core-channel",point,"核心回路");
  }
  if(run.perks.has("core-aftershock")&&!run.bossScene){
    growthPulse(run,point,3,14,160,null,"#e7a8c9");
    growthNotify(run,"core-aftershock",point,"遗招震荡");
  }
}

function stepBuildFields(run,dt) {
  const field=run.growth?.builds?.wind;
  if(!field||run.mode!=="battle"||run.bossScene)return;
  if(run.time>=field.until){
    run.growth.builds.wind=null;
    if(run.perks.has("wind-gather")){
      growthPulse(run,field,run.perks.has("wind-tempest")?4:3,run.perks.has("wind-tempest")?16:10,field.radius,null,"#a3efd4");
      growthNotify(run,"wind-gather",field,"风眼收束");
      if(run.perks.has("wind-tempest"))growthNotify(run,"wind-tempest",field,"风暴收束");
    }
    return;
  }
  for(const enemy of run.enemies){
    const gap=distance(enemy,field);
    if(enemy.hp<=0||gap<15||gap>field.radius+enemy.radius||!crewClearPath(run,field,enemy))continue;
    const speed=ENEMIES[enemy.kind]?.boss?field.speed*.15:field.speed;
    const step=Math.min(gap-15,speed*dt);
    slide(run,enemy,(field.x-enemy.x)*step/gap,(field.y-enemy.y)*step/gap);
  }
}

function combatBuildSummary(run) {
  const list=Object.entries(COMBAT_BUILDS).map(([id,build])=>({id,build,level:buildProgress(run,id)})).filter(item=>item.level);
  return list.map(({id,build,level})=>build.name+" "+level+"/3").join(" · ");
}

function combatBuildCards(run) {
  return Object.entries(COMBAT_BUILDS).map(([id,build])=>{
    const level=buildProgress(run,id);
    if(!level)return "";
    const count=build.perks.reduce((sum,perk)=>sum+(run.growth.counts[perk]||0),0);
    return '<span class="build-pill" style="--build-color:'+build.color+'">'+build.name+' '+level+'/3 · '+count+'次</span>';
  }).join("");
}

function combatBuildTracker(run) {
  if(!growthEnabled(run)||run.mode!=="battle")return "";
  const state=buildState(run),labels=[];
  if(run.perks.has("counterstep")&&run.growth.counterUntil>run.time)labels.push("反击就绪");
  if(run.perks.has("ember-heat"))labels.push("热度 "+state.heat+"/4");
  if(run.perks.has("frost-mark"))labels.push("寒晶 "+state.cold+"/3");
  if(run.perks.has("ward-impact"))labels.push("岩震 "+state.ward+"/2");
  if(run.perks.has("wind-eye"))labels.push(state.wind?"风眼牵引":"风眼 "+Math.max(0,Math.ceil((run.growth.ready["wind-eye"]||0)-run.time))+"秒");
  return labels.join(" · ");
}

function drawBuildField(ctx,run,reducedMotion) {
  const field=run.growth?.builds?.wind;
  if(!field||run.mode!=="battle")return;
  const t=reducedMotion?0:run.time;
  ctx.save();
  circle(ctx,field.x,field.y,field.radius,"#89e6c514","#8ee8cf88",1.5);
  ctx.strokeStyle="#b8ffdfac";ctx.lineWidth=2;
  for(let ring=0;ring<3;ring++){
    const radius=field.radius*(.35+ring*.25),phase=t*2+ring*1.1;
    for(let arm=0;arm<3;arm++){
      ctx.beginPath();ctx.arc(field.x,field.y,radius,phase+arm*TAU/3,phase+arm*TAU/3+.78);ctx.stroke();
    }
  }
  for(let i=0;i<8;i++){
    const a=t*3+i*TAU/8,r=field.radius*(.45+.12*Math.sin(t*4+i));
    fill(ctx,"#d0f8de",field.x+Math.cos(a)*r,field.y+Math.sin(a)*r,3,3);
  }
  ctx.restore();
}
