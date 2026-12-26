"use strict";

function endlessUnlocked(){return (career.fullWins||0)>0;}

function startEndlessAdventure() {
  if(!endlessUnlocked()) {say("完成一次八区完整冒险后解锁无尽挑战");return;}
  if(run.adventureId) settleHubAdventure(run);
  const party=adventureParty();
  run=newRun("scout",selectedPortrait);Object.assign(run.feel,combatPreferences);
  beginAdventureIdentity(run,party);
  run.adventureMode="endless";run.difficulty=releasePreferences.difficulty;run.route=[...REGION_ORDER];run.endless={wave:0,completed:0};run.growth.enabled=true;
  run.partner=makePartner(selectedPartner,run.time,party.partnerWeapon,party.autoSkill,party.autoBurst);
  if(starterWeapon)equipWeapon(run,starterWeapon);
  prepareRelicLoadout(run,party.hero,selectedPartner);applyHubMeal(run);syncWeaponLimits(run);
  run.player.hp=run.player.maxHp;run.player.armor=run.player.maxArmor;run.player.energy=run.player.maxEnergy;
  syncPlayerAvatar();clearInput();advanceEndlessWave(run);
  lastView=null;updateView();updateHUD();
}

function endlessWaveDefinition(state,wave) {
  const index=Math.floor((wave-1)/3)%REGION_ORDER.length,region=REGION_ORDER[index],area=AREAS[region];
  const weekly=wave%10===0,leader=wave%5===0&&!weekly;
  const pool=weekly?REGION_WEEKLY_BOSSES[region]:REGION_WORLD_BOSSES[region];
  const boss=weekly||leader?shuffled(pool)[0]:null;
  const feature=area.scenes.find(scene=>terrainForScene(scene.layout).length);
  const scene=boss?area.scenes[ENEMIES[boss].habitat-1]:wave%3===2&&feature?feature:shuffled(area.scenes.filter(scene=>scene!==feature))[0];
  const count=Math.min(8,3+Math.floor((wave-1)/4));
  const roster=boss?[boss]:regionEncounter(region,count,null,scene.layout);
  return {index,region,scene,roster,boss,weekly};
}

function advanceEndlessWave(state) {
  if(!state.endless||!['route','endless-ready'].includes(state.mode))return false;
  if(state.endless.wave>0)checkpointAdventure(state,true);
  adventureRandomScope(state,()=>{
    const wave=++state.endless.wave,definition=endlessWaveDefinition(state,wave);
    state.areaIndex=definition.index;
    const room={key:"endless-"+wave,type:definition.boss?"boss":"battle",col:0,row:0,name:definition.scene.name+" · 第 "+wave+" 波",
      layout:definition.scene.layout,links:{},seen:false,cleared:false,claimed:false,purchases:new Set(),drops:[],enemies:definition.roster,
      leaderId:definition.boss&&!definition.weekly?definition.boss:null};
    state.district={id:definition.region,nodes:[room],weekly:definition.weekly?definition.boss:null,leader:room.leaderId};
    preloadRegionalScenes(definition.region);visitRoom(state,room,null,{x:480,y:430});
    state.events.push({type:"message",text:"无尽挑战 · 第 "+wave+" 波"});
  });
  return true;
}

function recordEndlessWave(state) {
  career.endlessRecord=Math.max(career.endlessRecord||0,state.endless.completed);
  saveCareer();
}

function finishEndlessWave(state) {
  if(state.endless.completed>=state.endless.wave)return;
  state.endless.completed=state.endless.wave;
  state.room.cleared=true;state.room.claimed=true;state.mode="explore";
  state.player.armed=false;
  characterEvent(state,"clear",{room:state.room});relicEvent(state,"clear","team",{room:state.room});
  growthAdventureEvent(state,"clear",{room:state.room,point:state.player});
  giveSupplies(state,{coins:5+Math.floor(state.endless.wave/5),energy:26,hp:state.endless.wave%5===0?25:9});
  if(state.room.type==="boss") {
    const id=state.room.enemies[0],core=BOSS_REWARD_CORES[id];
    if(core)state.endless.coreOffer=core;
    relicRewardRoom(state,state.room); // one durable reward each boss wave
  }
  recordEndlessWave(state);sound(state,"room-clear");
  if(state.endless.wave%3===0&&openGrowthReward(state,"无尽挑战 · 第 "+state.endless.wave+" 波奖励")) {
    checkpointAdventure(state,true);return;
  }
  state.mode="endless-ready";checkpointAdventure(state,true);
}

function showEndlessReady() {
  const state=run,record=career.endlessRecord||0,core=state.endless.coreOffer;
  const details=`<p>已完成 ${state.endless.completed} 波 · 最高纪录 ${record} 波</p><p>生命 ${Math.ceil(state.player.hp)}/${state.player.maxHp} · 金币 ${state.coins} · 强化 ${state.perks.size} 项</p>
    <p>下一波敌群会逐渐增加；每五波遭遇地区首领或周本首领。</p>`;
  setText("stage-title",AREAS[state.district.id].name+" / 无尽挑战");setText("stage-detail","第 "+state.endless.wave+" 波完成");setText("objective","选择继续挑战或结算离开。");
  setView(dialog("无尽挑战 · 休整",details+(core?`<p>击败首领获得招式 · ${CORES[core].name}</p>`:""),
    action("挑战下一波","endless-next")+(core?action("装配 "+CORES[core].name,"endless-core",false):"")+action("结算返回尘歌壶","endless-exit",false),{accent:"#a7e0d4"}));
}

function handleEndlessAction(id) {
  if(id==="endless-start") {startEndlessAdventure();return true;}
  if(id==="endless-next"&&run.mode==="endless-ready") {delete run.endless.coreOffer;advanceEndlessWave(run);return true;}
  if(id==="endless-core"&&run.mode==="endless-ready"&&run.endless.coreOffer) {
    equipBossCore(run,run.endless.coreOffer);delete run.endless.coreOffer;checkpointAdventure(run,true);showEndlessReady();return true;
  }
  if(id==="endless-exit"&&run.mode==="endless-ready") {run.mode="endless-end";lastView=null;updateView();return true;}
  return false;
}
