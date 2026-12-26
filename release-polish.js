"use strict";

const ADVENTURE_DIFFICULTIES = {
  relaxed:{name:"轻松",health:.72,incoming:.67,reward:1,description:"敌人生命较低，受到的伤害减少，适合初次历练。"},
  standard:{name:"标准",health:1,incoming:1,reward:1,description:"完整战斗机制与标准资源奖励。"},
  challenge:{name:"挑战",health:1.30,incoming:1.25,reward:1.15,description:"敌人更耐打、攻击更强，结算洞天宝钱增加15%。"}
};
const RELEASE_PREFERENCE_KEY="frostline-release-settings-v1";

function readReleasePreferences() {
  const initial={difficulty:"standard",guide:true,departed:false,battleLearned:false,weaponLearned:false,reactionLearned:false};
  try {
    const data=JSON.parse(localStorage.getItem(RELEASE_PREFERENCE_KEY));
    if(!data)return initial;
    return {...initial,...data,difficulty:Object.hasOwn(ADVENTURE_DIFFICULTIES,data.difficulty)?data.difficulty:"standard",
      guide:data.guide!==false};
  }catch{return initial;}
}

const releasePreferences=readReleasePreferences();

function saveReleasePreferences() {
  try{localStorage.setItem(RELEASE_PREFERENCE_KEY,JSON.stringify(releasePreferences));}catch{}
}

function difficultyFor(state) {
  return Object.hasOwn(ADVENTURE_DIFFICULTIES,state.difficulty)?ADVENTURE_DIFFICULTIES[state.difficulty]:ADVENTURE_DIFFICULTIES.standard;
}

function selectDifficulty(id) {
  if(!Object.hasOwn(ADVENTURE_DIFFICULTIES,id))return;
  releasePreferences.difficulty=id;
  saveReleasePreferences();
  syncReleaseSettings();
}

function difficultyCards() {
  return '<div class="difficulty-options" role="group" aria-label="历练难度">'+
    Object.entries(ADVENTURE_DIFFICULTIES).map(([id,option])=>
      '<button type="button" class="action difficulty-choice'+(releasePreferences.difficulty===id?" active":"")+'" data-difficulty="'+id+'" aria-pressed="'+(releasePreferences.difficulty===id)+'"><strong>'+option.name+'</strong><small>'+option.description+'</small></button>'
    ).join("")+'</div>';
}

function prepareFirstLoadout() {
  if(hubProfile.hero!==null)return;
  if(!starterWeapon){
    const suitable=ATLAS_WEAPONS.find(weapon=>weapon.kind===run.weaponKind&&weapon.rarity===3);
    if(suitable)starterWeapon=suitable.id;
  }
  let savedPartner=false;
  try{savedPartner=Boolean(localStorage.getItem(partnerKey));}catch{}
  if(!selectedPartner&&!savedPartner){
    selectedPartner=[...PARTNERS.values()].find(entry=>entry.name==="芭芭拉")||null;
    partnerSetup.auto=true;
    partnerSetup.autoBurst=true;
    savePartnerSetup();
  }
}

function markGuideProgress(key) {
  if((key!=="departed"&&!releasePreferences.guide)||releasePreferences[key])return;
  releasePreferences[key]=true;
  saveReleasePreferences();
}

function tutorialEnabled(state) {
  return state.practice||releasePreferences.guide;
}

function tutorialHint(state) {
  if(!tutorialEnabled(state))return "";
  if(state.mode==="explore"&&state.room?.type==="entry"&&state.areaIndex===0&&!releasePreferences.battleLearned)
    return state.room.claimed?"沿北侧道路按住 W / 上方向键前往第一场战斗。":"移动到起始补给旁，按 E 领取金币和能量。";
  if(state.mode==="explore"&&state.room?.key==="first"&&state.areaIndex===0&&state.room.cleared&&!releasePreferences.weaponLearned&&state.room.drops.some(drop=>drop.kind==="weapon"))
    return "靠近地上的武器按 E 拾取，R 切换主武器与训练武器。";
  if(state.mode==="battle"){
    if(!state.guideReactionUntil&&state.lastReaction&&!releasePreferences.reactionLearned){
      state.guideReactionUntil=state.time+6;
      markGuideProgress("reactionLearned");
    }
    if(state.guideReactionUntil>state.time&&state.lastReaction){
      const info=REACTION_INFO[state.lastReaction.reaction];
      return "元素反应 · "+(info?.name||"反应")+" · "+(state.lastReaction.damage>0?"产生额外伤害":"产生控制或增益效果")+"，搭配不同元素的伙伴可再次触发。";
    }
  }
  return combatLessonText(state);
}

function syncReleaseSettings() {
  const selection=byId("adventure-difficulty");
  if(selection)selection.value=releasePreferences.difficulty;
  const toggle=byId("tutorial-toggle");
  if(toggle){
    toggle.setAttribute("aria-pressed",String(releasePreferences.guide));
    toggle.querySelector("span").textContent=releasePreferences.guide?"开":"关";
  }
  const note=byId("difficulty-status");
  if(note)note.textContent=run.adventureId?"本局难度："+difficultyFor(run).name+" · 下次出发应用新设置":"难度设置于下一次出发时生效。";
}

function toggleTutorial() {
  releasePreferences.guide=!releasePreferences.guide;
  if(releasePreferences.guide){
    releasePreferences.departed=false;
    releasePreferences.battleLearned=false;
    releasePreferences.weaponLearned=false;
    releasePreferences.reactionLearned=false;
  }
  saveReleasePreferences();
  syncReleaseSettings();
  updateTutorialUI();
}

function updateTutorialUI() {
  const banner=byId("welcome-guide");
  if(!banner)return;
  banner.hidden=run.mode!=="hub"||!releasePreferences.guide||releasePreferences.departed;
  const instructions=formatControlHints(tutorialHint(run));
  setText("combat-lesson",instructions);
  byId("combat-lesson").hidden=!instructions;
}

function initializeReleaseUI() {
  byId("adventure-difficulty").addEventListener("change",event=>selectDifficulty(event.target.value));
  byId("tutorial-toggle").addEventListener("click",toggleTutorial);
  byId("welcome-guide").addEventListener("click",event=>{
    const choice=event.target.closest("button");
    if(!choice)return;
    if(choice.dataset.guide==="skip"){toggleTutorial();return;}
    const npc=HUB_NPC_BY_ID.get(choice.dataset.guide);
    if(npc&&run.mode==="hub")walkToHubNpc(npc);
  });
  syncReleaseSettings();
}

// Use one fixed physics step across displays, retaining fractional elapsed
// time and limiting recovery after a stalled frame or an inactive tab.
const SIMULATION_STEP=1/120;
const MAX_FRAME_RECOVERY=.12;

function stepFrameClock(clock,elapsed,active,simulate) {
  if(!active){clock.accumulated=0;return 0;}
  clock.accumulated+=Math.min(MAX_FRAME_RECOVERY,Math.max(0,elapsed));
  let steps=0;
  while(clock.accumulated+1e-9>=SIMULATION_STEP){
    clock.accumulated-=SIMULATION_STEP;
    simulate(SIMULATION_STEP);
    steps++;
  }
  return steps;
}
