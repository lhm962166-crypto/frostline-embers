"use strict";

const ADVENTURE_SAVE_KEYS=["frostline-adventure-v1", "frostline-adventure-backup-v1"];
let adventureSaveStatus="",adventureLastPayload="",adventureSaveAt=0,adventureRandomOwner=null,adventureLastSignature="";

function adventureId() {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
}

function adventureRandomScope(state,callback) {
  if(!state?.adventureId||adventureRandomOwner===state) return callback();
  const previous=Math.random,owner=adventureRandomOwner;
  adventureRandomOwner=state;
  Math.random=()=>{
    state.randomState=(Math.imul(state.randomState,1664525)+1013904223)>>>0;
    return state.randomState/4294967296;
  };
  try{return callback();}finally{Math.random=previous;adventureRandomOwner=owner;}
}

function adventureEncode(value) {
  return JSON.stringify(value,(_key,item)=>item instanceof Set?{$set:[...item]}:item instanceof Map?{$map:[...item]}:
    typeof item==="number"&&!Number.isFinite(item)?{$number:String(item)}:item);
}

function adventureDecode(payload) {
  return JSON.parse(payload,(_key,item)=>{
    if(item&&typeof item==="object") {
      if(Array.isArray(item.$set))return new Set(item.$set);
      if(Array.isArray(item.$map))return new Map(item.$map);
      if(item.$number==="Infinity")return Infinity;
      if(item.$number==="-Infinity")return -Infinity;
      if(item.$number==="NaN")return NaN;
    }
    return item;
  });
}

function adventureChecksum(payload) {
  let hash=2166136261;
  for(let i=0;i<payload.length;i++) hash=Math.imul(hash^payload.charCodeAt(i),16777619);
  return (hash>>>0).toString(16);
}

function adventureParty() {
  return {hero:selectedPortrait[0],weapon:starterWeapon||null,partnerId:selectedPartner?.id||null,
    partnerWeapon:partnerSetup.weapons[selectedPartner?.id]||null,autoSkill:partnerSetup.auto,autoBurst:partnerSetup.autoBurst};
}

function beginAdventureIdentity(state,party=adventureParty()) {
  clearAdventureCheckpoint();
  state.adventureId=adventureId();state.randomState=(Math.random()*4294967296)>>>0;
  state.startParty=party;state.hurtHistory=[];
}

function adventureIsSafe(state) {
  return Boolean(state?.adventureId&&state.room&&state.district&&state.player.hp>0&&
    ["explore","panel","endless-ready"].includes(state.mode)&&!state.passage&&!state.bossScene&&
    !state.room.eventState?.active&&(state.enemies||[]).every(enemy=>enemy.hp<=0));
}

function adventureSnapshot(state) {
  const district={...state.district,nodes:state.district.nodes.map(room=>({...room,
    links:Object.fromEntries(Object.entries(room.links).map(([direction,destination])=>[direction,destination.key]))}))};
  const saved={...state,district,room:state.room.key};
  for(const key of ["layout","terrainState","role","passage","bossScene","bossArenaEffect","pendingCore","burstView","weaponAction","burstIntros"]) delete saved[key];
  for(const key of ["enemies","shots","hazards","deploys","particles","effects","events","damageNumbers"]) saved[key]=[];
  saved.feel={...state.feel,target:null,deferred:{},stop:0,shake:0,shakeStrength:0};
  saved.player={...state.player,vx:0,vy:0,dashLeft:0,armed:false,avatarMotion:null,weaponMotion:null,castPose:null};
  if(saved.player.special) saved.player.special={...saved.player.special,charge:null};
  if(state.partner) saved.partner={...state.partner,entry:state.partner.entry.id,weapon:Object.keys(WEAPONS).find(id=>WEAPONS[id]===state.partner.weapon)||state.startParty.partnerWeapon,
    cast:null,skillMotion:null,burstMotion:null,targetId:null,walking:false};
  return saved;
}

function validAdventureSnapshot(saved) {
  if(!saved||typeof saved.adventureId!=="string"||!Number.isInteger(saved.randomState)||!Array.isArray(saved.route)||
    !saved.route.length||saved.route.some(id=>!AREAS[id])||!Number.isInteger(saved.areaIndex)||!saved.startParty||
    !PORTRAIT_FILES.some(entry=>entry[0]===saved.startParty.hero)||!WEAPONS[saved.player?.primary]||
    !Number.isFinite(saved.player?.hp)||saved.player.hp<=0||!(saved.perks instanceof Set)||
    !(saved.weaponRuntimes instanceof Map)||!saved.growth||!saved.district||!Array.isArray(saved.district.nodes)||
    !["explore","panel","endless-ready"].includes(saved.mode)||saved.district.id!==saved.route[saved.areaIndex]) return false;
  if(saved.partner&&!PARTNERS.has(saved.partner.entry)) return false;
  if(saved.player.core&&!CORES[saved.player.core])return false;
  if([...saved.perks].some(id=>!RUN_PERKS[id]))return false;
  const rooms=new Set(saved.district.nodes.map(node=>node.key));
  return rooms.size===saved.district.nodes.length&&rooms.has(saved.room)&&saved.district.nodes.every(node=>
    LAYOUTS[node.layout]&&node.purchases instanceof Set&&Object.values(node.links||{}).every(key=>rooms.has(key)));
}

function readAdventureSlot(key) {
  try {
    const raw=localStorage.getItem(key);if(!raw)return null;
    const record=JSON.parse(raw);
    if(record.version!==1||typeof record.payload!=="string"||record.checksum!==adventureChecksum(record.payload))return null;
    const saved=adventureDecode(record.payload);
    return validAdventureSnapshot(saved)?{...record,saved,raw}:null;
  }catch{return null;}
}

function getAdventureCheckpoint() {
  const primary=readAdventureSlot(ADVENTURE_SAVE_KEYS[0]);
  if(primary)return {...primary,backup:false};
  const backup=readAdventureSlot(ADVENTURE_SAVE_KEYS[1]);
  return backup?{...backup,backup:true}:null;
}

function checkpointAdventure(state,force=false) {
  if(!adventureIsSafe(state)) return false;
  const now=Date.now();
  if(!force&&now-adventureSaveAt<1300)return false;
  const signature=[state.adventureId,state.areaIndex,state.room.key,state.mode,state.panel,state.room.claimed,state.room.cleared,state.room.purchases.size,
    state.coins,Math.floor(state.player.hp),Math.floor(state.player.energy),state.player.primary,state.player.core,state.perks.size,state.relicLoot?.length,state.growth.choices,state.endless?.completed].join("/");
  if(!force&&signature===adventureLastSignature)return true;
  adventureSaveAt=now;
  try {
    const payload=adventureEncode(adventureSnapshot(state));
    if(payload===adventureLastPayload)return true;
    const record=JSON.stringify({version:1,savedAt:now,checksum:adventureChecksum(payload),payload});
    const previous=readAdventureSlot(ADVENTURE_SAVE_KEYS[0]);
    // Validate the previous generation before replacing the fallback.
    if(previous?.saved.adventureId===state.adventureId) localStorage.setItem(ADVENTURE_SAVE_KEYS[1],previous.raw);
    else if(!readAdventureSlot(ADVENTURE_SAVE_KEYS[1])) localStorage.setItem(ADVENTURE_SAVE_KEYS[1],record);
    localStorage.setItem(ADVENTURE_SAVE_KEYS[0],record);adventureLastPayload=payload;adventureLastSignature=signature;
    adventureSaveStatus="已保存 · "+state.room.name;return true;
  }catch{adventureSaveStatus="存档写入失败 · 请勿关闭当前页面";return false;}
}

function clearAdventureCheckpoint() {
  for(const key of ADVENTURE_SAVE_KEYS)try{localStorage.removeItem(key);}catch{}
  adventureLastPayload="";adventureLastSignature="";adventureSaveAt=0;adventureSaveStatus="";
}

function restoreAdventure(record) {
  if(!validAdventureSnapshot(record?.saved))return null;
  // The serialized graph uses room keys. Rebuilding links must not mutate
  // the validated input, which may also be used by the resume dialog.
  const saved=adventureDecode(adventureEncode(record.saved));
  const portrait=PORTRAIT_FILES.find(entry=>entry[0]===saved.startParty.hero);
  const state=newRun(saved.starter,portrait),role=state.role,talents=state.player.talents;
  Object.assign(state,saved,{role,difficulty:Object.hasOwn(ADVENTURE_DIFFICULTIES,saved.difficulty)?saved.difficulty:"standard"});
  state.weaponRefinements=saved.weaponRefinements||{};
  if(talents&&saved.player.talents)state.player.talents={...saved.player.talents,rules:talents.rules,byEvent:talents.byEvent};
  if(saved.partner) {
    const entry=PARTNERS.get(saved.partner.entry),partner=makePartner(entry,state.time,saved.partner.weapon,saved.partner.autoSkill,saved.partner.autoBurst);
    state.partner={...partner,...saved.partner,entry,weapon:partner.weapon};
  }
  if(state.relicActive)for(const loadout of Object.values(state.relicActive))if(loadout){
    loadout.rules=(loadout.rules||[]).map(rule=>RELIC_BY_ID.get(rule.id)).filter(Boolean);
    if(!(loadout.ready instanceof Map)) loadout.ready=new Map();
    if(!(loadout.buffs instanceof Map)) loadout.buffs=new Map();
    loadout.activations||={};
  }
  if(!state.bag&&typeof initRunBackpack==="function"){
    const curW=state.player?.primary;
    initRunBackpack(state);
    if(curW&&curW!==state.player.primary&&typeof addRunWeapon==="function") addRunWeapon(state,curW,true);
  }
  const rooms=new Map(state.district.nodes.map(node=>[node.key,node]));
  for(const room of rooms.values())room.links=Object.fromEntries(Object.entries(room.links).map(([direction,key])=>[direction,rooms.get(key)]));
  state.room=rooms.get(saved.room);state.layout=roomLayout(state.room);
  initializeRoomTerrain(state,state.room);state.passage=null;state.bossScene=null;state.bossArenaEffect=null;state.pendingCore=null;state.burstView=null;state.burstIntros={};
  Object.assign(state.player,findOpenPoint(state,state.player.x,state.player.y,state.player.radius));
  Object.assign(state.feel,combatPreferences);preloadRegionalScenes(state.district.id);
  adventureSaveStatus=record.backup?"已恢复上一份有效存档":"已恢复安全房存档";
  adventureLastPayload=record.payload;
  if(record.backup)try{localStorage.setItem(ADVENTURE_SAVE_KEYS[0],record.raw);}catch{}
  return state;
}

function adventureCheckpointText(record) {
  if(!record)return "";
  const state=record.saved,room=state.district.nodes.find(node=>node.key===state.room);
  return `${state.startParty.hero} · ${AREAS[state.district.id].name} · ${room.name} · ${state.endless?"无尽第 "+state.endless.wave+" 波":(state.areaIndex+1)+" / "+state.route.length+" 区"}`;
}

function resumeSavedAdventure() {
  const record=getAdventureCheckpoint(),state=restoreAdventure(record);
  if(!state){say("未找到可恢复的历练存档");return false;}
  run=state;selectedPortrait=PORTRAIT_FILES.find(entry=>entry[0]===state.startParty.hero);
  selectedPartner=state.partner?.entry||null;starterWeapon=state.startParty.weapon;travelMode=state.adventureMode==="quick"?"quick":"full";
  practiceSelection=null;syncPlayerAvatar();clearInput();lastView=null;updateView();updateHUD();
  say(adventureSaveStatus);return true;
}

function adventureRewardKey(state,room) {
  return state.adventureId?state.adventureId+"/"+(state.endless?"wave-"+state.endless.wave:state.areaIndex)+"/"+room.key:null;
}

function rememberAdventureHit(state,hitInfo,damage) {
  if(!(damage>0)||!state.adventureId)return;
  const spec=hitInfo?.kind&&ENEMIES[hitInfo.kind];
  let label=hitInfo?.label||hitInfo?.name|| (hitInfo?.element? (ELEMENT_INFO[normalizeElement(hitInfo.element)]?.name||"元素")+"伤害":"敌人攻击");
  if(spec)label=spec.name+" · "+label;
  state.hurtHistory||=[];
  state.hurtHistory.push({label,damage:Math.round(damage),room:state.room?.name||"",tip:hitInfo?.tip||"留意预警范围，及时闪避或绕至掩体后。"});
  if(state.hurtHistory.length>6)state.hurtHistory.shift();
}

function adventureReview(state) {
  const last=state.hurtHistory?.at(-1),party=state.startParty;
  if(!party)return "";
  const perks=[...state.perks].map(id=>RUN_PERKS[id]?.name).filter(Boolean);
  const ranked=Object.entries(state.damageTotals).filter(([,value])=>value>0).sort((a,b)=>b[1]-a[1]);
  const labels={player:"主角",partner:"伙伴",reaction:"反应",terrain:"地形",relic:"圣遗物",growth:"强化"};
  const sources=ranked.slice(0,3).map(([id,value])=>labels[id]+" "+Math.round(value)).join(" · "); const bossHistory=state.bossHistory||[]; const bossReview=bossHistory.length?`<p>首领战 ${bossHistory.length} 场 · 成功反制 ${bossHistory.reduce((total,report)=>total+(report.counters||0),0)} 次 · 大型招式命中 ${bossHistory.reduce((total,report)=>total+(report.mechanicHits||0),0)} 次</p>`:"";
  return `<div class="adventure-review"><p><strong>本局搭配</strong> ${party.hero} · ${WEAPONS[state.player.primary]?.name||"武器"} · ${state.partner?.entry.name||"独自出发"}</p>
    <p>继承招式 ${CORES[state.player.core]?.name||"未装备"} · ${sources||"暂无战斗伤害"}</p>
    ${bossReview}<p>强化 ${perks.join("、")||"尚未获得"}</p><div class="build-current">${combatBuildCards(state)}</div>${state.mode==="lost"||state.mode==="endless-end"?`<p class="adventure-loss"><strong>最后一次受伤</strong> ${last?last.label+" · "+last.damage+" 点生命 · "+last.room+"。 "+last.tip:"尚无可记录的生命伤害。"}</p>`:""}</div>`;
}
