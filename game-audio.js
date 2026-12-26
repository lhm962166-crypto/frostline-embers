"use strict";

const SOUND_POOLS = {
  swing:["swing1","swing2","swing3"], blade:["blade1","blade2","blade3"],
  air:["air1","air2","air3"], flesh:["hit1","hit2","hit3"],
  metal:["metalHit1","metalHit2"], wood:["woodHit1","woodHit2","woodHit3"],
  stone:["rock1","rock2","rock3"], glass:["glass1","glass2","glass3","glass4"],
  water:["waterHit1","waterHit2","waterHit3"], bubble:["bubble1","bubble2","bubble3"],
  cloth:["cloth1","cloth2"], leaves:["stepLeaf1","stepLeaf2"], metalSmall:["metalSmall1","metalSmall2","metal1","metal2"],
  coins:["coin1","coin2","coin3"], beast:["beast1","beast2","beast3"],
  giant:["giant1","giant2","giant3"], ogre:["ogre1","ogre2"],
  slime:["slime1","slime2","slime3"], shade:["shade1","shade2"],
  woodStep:["stepWood1","stepWood2","stepWood3"], earthStep:["stepGravel","stepMud"],
  stoneStep:["stepStone","stepGravel"], machine:["mail","metal1","metal2"],
  menu:["menu1","menu2","menu3"], click:["switch1","switch2"],
  magic:["magic1","magic2"], bell:["bell1","bell2"]
};

function soundLayer(samples, gain, options={}) {
  return {samples:Array.isArray(samples)?samples:SOUND_POOLS[samples]||[samples],gain,...options};
}

function elementSound(element, intensity=1) {
  const scale=Math.min(1.45,intensity);
  const layer=(sample,gain,options)=>soundLayer(sample,gain*scale,options);
  switch (element) {
    case "fire":
      return [layer("air3",.26,{rate:1.05,low:2800}),layer("fire",.45,{delay:.035,limit:.40,high:160,low:6500}),
        layer("explosion1",.23,{rate:1.18,low:1600,delay:.025})];
    case "water":
      return [layer("water",.40,{rate:1.05}),layer("bubble",.24,{delay:.035,rate:1.13,low:4900})];
    case "ice":
      return [layer("glass",.40,{rate:1.12,high:160,low:6300}),layer("ring",.11,{delay:.025,rate:1.28,limit:.24})];
    case "lightning":
      return [layer("thunder",.39,{rate:1.14,limit:.48,high:105,low:4200}),layer("metalHit2",.24,{rate:1.25,high:350})];
    case "wind":
      return [layer("air",.37,{rate:1.22,limit:.38,high:100,low:5000}),layer("swing",.19,{rate:1.12})];
    case "grass":
      return [layer("leaves",.38,{rate:1.21,high:160}),layer("cloth",.16,{delay:.035,rate:1.14}),layer("woodHit2",.12,{low:1800})];
    case "stone":
      return [layer("stone",.39,{rate:.92,low:4100}),layer("wood",.23,{rate:.83,low:1200})];
    default:
      return [layer("swing",.31,{rate:1.02}),layer("cloth",.12,{rate:.96,low:2200})];
  }
}

function weaponSound(weapon, heavy, element) {
  if (weapon==="catalyst") return elementSound(element,heavy?1.16:.85);
  if (weapon==="bow") return [
    soundLayer("spring",.17,{rate:heavy?.74:1.37,limit:.19,high:230,low:3900}),
    soundLayer("woodHit2",.17,{rate:1.32,limit:.15,high:260}),
    soundLayer("swing",heavy?.33:.23,{delay:.025,rate:heavy?.86:1.20})];
  if (weapon==="polearm") return [
    soundLayer("swing",heavy?.43:.29,{rate:heavy?.86:1.24}),
    soundLayer("blade",.11,{limit:.15,rate:1.18,high:250,low:4900})];
  if (weapon==="greatsword" || heavy) return [
    soundLayer("air3",heavy?.42:.34,{rate:heavy?.70:.92,low:3800}),
    soundLayer("swing",.38,{rate:heavy?.79:.94,delay:.018}),
    soundLayer("blade",.14,{rate:.87,delay:.025,limit:.19,low:3800}),
    soundLayer("cloth",.12,{rate:.83,low:1800})];
  if (weapon==="sword") return [soundLayer("swing",.40,{rate:1.07}),soundLayer("blade",.15,{rate:1.15,limit:.19,low:5600})];
  return [soundLayer("explosion1",.35,{rate:1.35,limit:.22,low:3200}),soundLayer("air3",.21,{rate:1.2,limit:.15})];
}

function materialSound(body) {
  if (["machine","construct","metal"].includes(body)) return "metal";
  if (["slime","plant","float"].includes(body)) return body==="slime"?"water":"wood";
  if (["heavy","stone"].includes(body)) return "stone";
  return "flesh";
}

function creatureSound(body, boss) {
  if (body==="machine" || body==="construct") return "machine";
  if (body==="slime") return "slime";
  if (body==="beast") return boss?"giant":"beast";
  if (body==="heavy" || boss) return "giant";
  if (body==="float") return "shade";
  return "ogre";
}

function hitSound(event) {
  const l=soundLayer, heavy=event.heavy || event.critical;
  if (event.break) return [
    l(event.material||"glass",.47,{rate:.88,low:4700,limit:.30}),
    l(event.material==="wood"?"wood":"stone",.32,{rate:.83,delay:.025,low:1700,limit:.31}),
    l("metalSmall",.15,{delay:.039,rate:.91,high:500,limit:.17})];
  if (event.guarded) return [
    l(event.material|| (event.ward?"glass":"metal"),.43,{rate:heavy?.88:1.05,limit:.19}),
    l(event.material==="wood"?"woodHit2":"mail",.20,{delay:.02,low:2200,limit:.16})];
  const body=event.material || materialSound(event.body);
  const layers=[l(body,heavy?.53:.37,{rate:heavy?.83:1.05,low:body==="metal"?5600:4200,limit:heavy?.27:.17})];
  switch(event.weapon){
    case "greatsword":layers.push(l(body==="water"?"waterHit2":"rock2",heavy?.28:.15,{rate:.76,delay:.016,low:1400,limit:.24}));break;
    case "sword":layers.push(l("blade",.17,{rate:1.17,limit:.13,high:320,low:6000}));break;
    case "polearm":layers.push(l("blade2",.17,{rate:1.33,limit:.10,high:550,low:5800}));break;
    case "bow":layers.push(l(body==="water"?"bubble2":"woodHit2",.23,{rate:1.28,limit:.13,high:250}));break;
    case "catalyst":break;
    default:if(heavy)layers.push(l("flesh",.22,{rate:.83,delay:.012,low:1250,limit:.21}));
  }
  if(event.element&&event.element!=="physical") {
    // Keep the elemental signature short so it sits behind the material hit.
    layers.push(...elementSound(event.element,heavy?.6:.38).slice(0,2).map(layer=>({...layer,limit:Math.min(layer.limit||.25,.25)})));
  }
  if (event.critical) layers.push(l("metalSmall",.15,{rate:1.21,delay:.025,limit:.14,high:500}));
  if (event.source==="partner") for (const layer of layers) layer.gain*=.75;
  return layers;
}

function castAccent(mark) {
  const l=soundLayer;
  if (["glass","ice","moon"].includes(mark)) return [l("glass1",.16,{rate:1.23,delay:.035})];
  if (["shell","grid","lattice"].includes(mark)) return [l("metalSmall",.19,{rate:1.06,limit:.20,delay:.026})];
  if (["pressure","feather","wind"].includes(mark)) return [l("air3",.17,{rate:1.19,limit:.23})];
  if (["stone","sand","print"].includes(mark)) return [l("stone",.19,{rate:.88,low:2100,delay:.02})];
  if (["foam","drops","wake"].includes(mark)) return [l("bubble",.18,{rate:1.12,delay:.025})];
  if (["seed","petals","bloom"].includes(mark)) return [l("leaves",.16,{rate:1.15,delay:.03})];
  if (["rune","cards","eye","seal"].includes(mark)) return [l("beads",.16,{rate:1.09,limit:.21})];
  if (["thorn","rake","pin"].includes(mark)) return [l("blade",.18,{rate:1.17,limit:.18})];
  if (["embers","blast","fireworks"].includes(mark)) return [l("explosion1",.18,{rate:1.27,low:2300})];
  return [];
}

function burstSound(event) {
  const l=soundLayer, motif=event.motif, element=event.element;
  const texture=elementSound(element,1.25);
  let accents;
  if (["bird","dragon","wings","familiar"].includes(motif)) {
    accents=[l("air1",.45,{rate:.76,limit:.78,low:3600}),l("swing",.32,{delay:.035,rate:.69}),
      l(motif==="dragon"?"beast":"explosion1",.36,{delay:.05,rate:.77,low:1800})];
  } else if (["crater","pendulum","claws"].includes(motif)) {
    accents=[l("rock2",.51,{rate:.68,low:2600}),l("explosion1",.46,{rate:.72,delay:.02,low:1700}),
      l("flesh",.30,{rate:.72,delay:.06,low:850})];
  } else if (["slashes","drawCut","rift"].includes(motif)) {
    accents=[l("blade",.44,{rate:motif==="drawCut"?.86:1.17}),l("swing",.40,{rate:.82,delay:.022}),
      l("metalHit2",.31,{rate:1.0,delay:.085,low:4400})];
  } else if (["arrows","volley","fireworks"].includes(motif)) {
    accents=[l("spring",.23,{rate:1.16,limit:.23}),l("air3",.42,{rate:1.14}),
      l("explosion1",.30,{rate:motif==="fireworks"?1.27:.93,delay:.08,low:2200})];
  } else if (["hail","prism","lattice"].includes(motif)) {
    accents=[l("glass",.39,{rate:.94}),l("ring",.25,{rate:1.02,delay:.065,low:5300}),
      l("glass1",.24,{rate:1.36,delay:.14})];
  } else if (["rain","wave","column","bubbles"].includes(motif)) {
    accents=[l("water",.37,{rate:.84}),l("bubble",.32,{rate:.91,delay:.07}),
      l("air3",.27,{rate:.73,delay:.03,low:2400})];
  } else if (["cyclone","storm"].includes(motif)) {
    accents=[l("air1",.39,{rate:.77,limit:.81}),l("air2",.25,{rate:1.02,delay:.13,low:2800}),
      l("thunder",.29,{rate:.81,limit:1.15,delay:.05,low:1400})];
  } else if (["moonRing","lantern","bloom","seal","stage","ward","mask","sigil"].includes(motif)) {
    accents=[l("bell1",.26,{rate:.83,low:5200}),l("beads",.24,{delay:.07,rate:1.08}),
      l("magic1",.21,{delay:.13,rate:.84,limit:.54})];
  } else {
    accents=[l("explosion1",.40,{rate:.80,low:1700}),l("air3",.31,{rate:.80,delay:.012,low:4000}),
      l("rock2",.19,{rate:.75,delay:.025,low:900})];
  }
  return [...accents,...texture];
}

function soundRecipe(event) {
  const l=soundLayer, element=event.element || "";
  switch (event.name) {
    case "attack": return weaponSound(event.weapon,event.heavy,element);
    case "swing": return weaponSound("sword",false);
    case "heavy": return weaponSound("greatsword",true);
    case "fire": return weaponSound(event.weapon||"",false,element);
    case "hit": return hitSound(event);
    case "hitLight": return hitSound(event);
    case "hitHeavy": return hitSound({...event,heavy:true});
    case "hitGuard": return hitSound({...event,guarded:true});
    case "cast-ready":
      return [l("air3",.17,{reverse:true,rate:1.02,limit:.23,low:2600}),
        ...elementSound(element,.30).slice(0,1),...castAccent(event.skillMark).map(layer=>({...layer,gain:layer.gain*.6}))];
    case "cast-release":
      if (event.shape==="cut" || event.shape==="dash") return [
        ...weaponSound(event.weapon,true,element).map(layer=>({...layer,gain:layer.gain*.6})),...elementSound(element,.83),
        ...castAccent(event.skillMark)];
      return [...elementSound(element,event.big?1.16:.88),...castAccent(event.skillMark)];
    case "burst-ready": {
      const duration=Math.max(.3,Math.min(1.1,event.windup||.55));
      return [l("air1",.40,{reverse:true,rate:.76,limit:duration*.76,low:3100}),
        l("thunder",.20,{reverse:true,rate:.83,limit:duration*.80,low:520,offset:.35}),
        ...elementSound(element,.42).slice(0,1),
        l(["draw","unsheathe","sheath","cross"].includes(event.gesture)?"blade":"bell2",.14,{rate:.88,limit:duration*.75})];
    }
    case "burst-release": return burstSound(event);
    case "reaction":
      if (event.reaction==="freeze") return [l("glass1",.37,{rate:.89}),l("air3",.15,{reverse:true,rate:1.35,limit:.18})];
      if (event.reaction==="shatter") return [l("glass",.52,{rate:1.1}),l("stone",.27,{rate:1.05,delay:.025,low:1600})];
      if(["melt","vapor"].includes(event.reaction))return [...elementSound("water",.45),l("fire",.20,{limit:.25,high:380})];
      if(["swirl","iceSwirl"].includes(event.reaction))return elementSound("wind",.52);
      if(["crystal","waterCrystal"].includes(event.reaction))return [l("glass1",.32,{rate:1.2}),l("stone",.16,{limit:.22})];
      if(["bloom","hyperbloom","quicken"].includes(event.reaction))return [...elementSound("grass",.5),l("bell2",.16,{rate:1.25,limit:.3})];
      if(event.reaction==="burn")return elementSound("fire",.45);
      if (event.reaction==="shock") return [l("thunder",.46,{rate:1.2,limit:.65,high:105}),l("metalHit2",.29,{rate:1.36,delay:.016})];
      return [l("explosion1",.59,{rate:.88,low:3800}),l("thunder",.26,{rate:1.20,limit:.73,low:1400}),
        l("fire",.30,{delay:.025,limit:.37,high:150})];
    case "reaction-tick": return [l("metalHit2",.16,{rate:1.4,limit:.12,high:500}),l("thunder",.15,{rate:1.3,limit:.20,high:150})];
    case "enemy-ready":
    case "warn": {
      const body=event.body, shape=event.shape;
      const voice=l(creatureSound(body,event.boss),event.boss?.40:.23,{rate:event.boss?.77:1,limit:.38,low:4600});
      const length=Math.min(.5,Math.max(.18,(event.windup||.5)*.60));
      if(shape==="heal"||shape==="summon")return [l("bell",.23,{rate:1.04,limit:.31}),l("magic",.19,{rate:.89,limit:length})];
      if(event.cue==="arrow")return [l("spring",.33,{rate:.79,limit:length,high:240}),l("woodHit2",.13,{rate:1.18,delay:.05,limit:.11}),voice];
      if(shape==="beam")return [l(body==="machine"?"metal1":"ring",.24,{rate:.8,limit:length,low:4500}),l("air3",.24,{reverse:true,rate:.80,limit:length,low:2800}),voice];
      if(shape==="rush"||shape==="jump")return [voice,l(body==="machine"?"metal":"earthStep",.26,{rate:.78,limit:length,low:2300})];
      if (["zone","target","ring","shots"].includes(shape))
        return [l("air3",.23,{reverse:true,rate:.88,limit:length,low:2800}),...elementSound(element,.36).slice(0,1),voice];
      return [voice,l(event.cue==="shield"?"mail":"cloth2",.23,{rate:.83,limit:length,low:3200})];
    }
    case "enemy-release":
      if (["sector","rush","jump","spin"].includes(event.shape))
        return [l("swing",.40,{rate:event.boss?.67:.96}),l(event.boss?"rock2":materialSound(event.body),.30,{delay:.035,rate:event.boss?.76:.94,low:2600})];
      if (event.shape==="heal") return elementSound("grass",.75);
      return [l("air3",.23,{rate:.9,low:2400}),...elementSound(element,event.boss?1.18:.85)];
    case "enemy-impact":
      return [l("stone",.33,{rate:event.boss?.72:1,low:1900}),
        l("flesh",.20,{rate:.8,delay:.012,low:1300}),...elementSound(element,.55).slice(0,1)];
    case "pop":
    case "enemy-defeat": return [l(creatureSound(event.body,false),.26,{rate:.85,limit:.42,low:4100}),l("cloth2",.19,{rate:.76,delay:.035,low:1700})];
    case "boss":
    case "boss-entry": return [l(creatureSound(event.body,true),.50,{rate:.69,low:3400}),
      l("thunder",.46,{rate:.70,low:660,limit:1.65}),l("metal",.27,{rate:.79,delay:.10,low:2400})];
    case "boss-phase": return [l("air1",.35,{reverse:true,rate:.72,limit:.64}),
      l("thunder",.46,{rate:.83,delay:.12,low:950}),l("rock2",.34,{rate:.71,delay:.15})];
    case "boss-defeat": return [l("explosion1",.54,{rate:.71,low:1700}),l("thunder",.43,{rate:.74,delay:.04,low:850}),
      l("stone",.43,{rate:.71,delay:.18}),l("bell1",.17,{rate:.76,delay:.4,low:4300})];
    case "hurt":
      return event.armorBroken?[l("armor",.42,{rate:.82,limit:.23}),l("glass",.28,{delay:.025,low:4700,limit:.24}),l("flesh",.23,{rate:.87,low:1600,limit:.17})]:
        event.shieldOnly?[l("armor",.37,{rate:.95,limit:.2}),l("wood",.25,{low:950,limit:.17})]:
        [l("flesh",.57,{rate:.78,low:1600}),l("cloth2",.23,{rate:.84,delay:.016}),l("woodHit2",.18,{rate:.76,low:780})];
    case "dodge-success":return [l("air2",.27,{rate:1.25,limit:.18,high:140}),l("bell2",.18,{rate:1.24,delay:.025,limit:.22,low:5700})];
    case "enemy-interrupt":return [l("woodHit2",.30,{rate:.86,limit:.16,low:2200}),l("metalSmall",.23,{rate:1.18,delay:.025,limit:.16})];
    case "dash": return [l("air3",.34,{rate:1.08,low:3500}),l("cloth",.25,{rate:1.17,limit:.26}),l("stepGravel",.11,{rate:1.28,limit:.22,low:2400})];
    case "step": {
      const sample={"wood":"woodStep","water":"water","grass":"leaves","snow":"earthStep","earth":"earthStep","stone":"stoneStep"}[event.surface]||"stoneStep";
      return [l(sample,.22,{rate:event.surface==="snow"?.82:1,limit:.29,low:event.surface==="snow"?3000:5600})];
    }
    case "pickup-coin": return [l("coins",.24,{rate:1.20,limit:.32,high:250})];
    case "pickup-energy": return [l("beads",.21,{rate:1.15,limit:.18}),l("bell2",.12,{rate:1.18,limit:.25})];
    case "pickup-heal":
    case "partner-heal": return [l("bubble2",.22,{rate:1.1}),l("bell1",.20,{rate:1.15,delay:.035,limit:.45})];
    case "partner-shield": return [l("ring",.23,{rate:.91}),l("metal",.22,{rate:1.03,low:3600}),...elementSound(element,.35)];
    case "partner-energy": return [l("beads",.27,{rate:1.0}),l("magic1",.15,{rate:1.2,limit:.45}),...elementSound(element,.28)];
    case "terrain-charge": return [l("metalHit2",.21,{rate:1.35,limit:.32}),l("thunder",.23,{reverse:true,rate:.9,limit:.48})];
    case "terrain-cart": return [l("metal",.32,{rate:.78,limit:.46}),l("wood",.22,{delay:.06,rate:.8})];
    case "terrain-cart-roll": return [l("stoneStep",.31,{rate:.8,limit:.40}),l("metalHit2",.23,{rate:.85,delay:.18}),l("metal",.27,{rate:.75,delay:.35})];
    case "terrain-cart-stop": return [l("metalHit2",.28,{rate:.74}),l("woodHit2",.23,{delay:.03})];
    case "terrain-pulse": return [l("thunder",.39,{rate:1.18,limit:.55}),l("water",.22,{rate:1.16,limit:.35})];
    case "terrain-ice": return [l("glass1",.25,{rate:.94,limit:.38}),l("air3",.19,{rate:1.06,limit:.25})];
    case "door": return [l(["door","door2"],.28,{rate:.90}),l("lock",.18,{delay:.045,limit:.32})];
    case "equip": return [l("blade",.27,{rate:.98,limit:.32}),l("mail",.16,{delay:.03,limit:.28})];
    case "room-clear": return [l("bell2",.22,{rate:.86}),l("lock",.21,{delay:.09,limit:.36})];
    case "arm":
    case "ui-confirm": return [l("click",.22,{rate:.94}),l("bell2",.14,{delay:.035,rate:1.04,limit:.28})];
    case "ui-click": return [l("click",.19,{rate:1.07,limit:.08}),l("menu",.09,{limit:.10,low:3300})];
    case "core": return [l("air3",.31,{rate:.9}),l("magic1",.27,{rate:.85}),...elementSound(element,.85)];
    default: return [];
  }
}

const REGION_AMBIENCE = {
  hub:[["ambientWater1",.15],["ambient1",.09]],
  mondstadt:[["ambient1",.17],["ambientWater1",.10]],
  liyue:[["ambient2",.10],["ambientWater2",.14]],
  inazuma:[["ambient3",.10],["ambientWater3",.12]],
  sumeru:[["ambient1",.12],["ambientWater3",.12]],
  fontaine:[["ambientWater2",.18],["ambientMachine1",.035]],
  natlan:[["ambientFire",.15],["ambient2",.085]],
  nodkrai:[["ambient4",.15],["ambientMachine1",.075]],
  snezhnaya:[["ambient4",.12],["ambientMachine2",.075]]
};

function audioSurface(run) {
  if (run.passage) {
    const theme=passageTheme(run.passage);
    if (theme==="bridge") return "wood";
    if (theme==="ice") return "snow";
    if (theme==="mine") return "stone";
  }
  if (onIce(run,run.player)) return "snow";
  if (terrainContains(terrainTile(run,"conductive"),run.player)) return "water";
  const name=run.room?.name||"";
  if (/木桥|码头|港|船|栈道|客栈/.test(name)) return "wood";
  if (/温泉|海底|水泽|溪流|水岸|海滩/.test(name)) return "water";
  if (/雪|冰|冻土/.test(name)) return "snow";
  if (/森|林|原野|湖畔|草|花园|绿洲/.test(name)) return "grass";
  if (/荒漠|沙|火山|谷|矿/.test(name)) return "earth";
  return ({mondstadt:"grass",liyue:"stone",inazuma:"grass",sumeru:"grass",
    fontaine:"stone",natlan:"earth",nodkrai:"stone",snezhnaya:"snow"})[run.district?.id]||"stone";
}

function audioFootstep(run, travel) {
  if (travel<.1 || run.player.dashLeft>0 || run.player.gallery?.travel || run.player.gallery?.dash) return;
  run.audioStride=(run.audioStride||0)+travel;
  if (run.audioStride<48) return;
  run.audioStride%=48;
  sound(run,"step",{point:run.player,surface:audioSurface(run),source:"player"});
}

function audioBus(event) {
  if (event.name==="step") return "movement";
  if(event.name==="enemy-ready"||event.name==="warn")return "warning";
  if(event.name==="hurt"||event.name==="dodge-success"||event.name==="hit"&&event.break)return "feedback";
  if (event.name.startsWith("ui-") || event.name.startsWith("pickup-") || ["arm","equip","door","room-clear"].includes(event.name)) return "ui";
  if (event.name.startsWith("enemy-") || event.name==="warn" || event.name.startsWith("boss")) return "enemy";
  return "combat";
}

class GameAudio {
  constructor() {
    this.enabled=true;
    this.volume=.8;
    this.buffers=new Map();
    this.loading=new Map();
    this.reversed=new Map();
    this.voices=new Set();
    this.lastCue=new Map();
    this.lastSample=new Map();
    this.sceneTracks=[];
    this.sceneKey="";
    this.sceneRequest=0;
    this.decodedCount=0;
    this.playedCount=0;
    this.pickupStreak=0;
    this.lastPickupAt=-10;
    this.hitComboStreak=0;
    this.lastHitAt=-10;
  }

  unlock() {
    if (!this.enabled) return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if (!Context) return;
    if (!this.context) {
      this.context=new Context({latencyHint:"interactive"});
      const ctx=this.context;
      this.master=ctx.createGain();
      this.master.gain.value=this.volume;
      this.compressor=ctx.createDynamicsCompressor();
      this.compressor.threshold.value=-15;
      this.compressor.knee.value=18;this.compressor.ratio.value=3.8;
      this.compressor.attack.value=.004;this.compressor.release.value=.16;
      this.limiter=ctx.createDynamicsCompressor();
      this.limiter.threshold.value=-2;this.limiter.knee.value=0;
      this.limiter.ratio.value=18;this.limiter.attack.value=.001;this.limiter.release.value=.09;
      this.safety=ctx.createWaveShaper();
      const curve=new Float32Array(2049);
      for (let i=0;i<curve.length;i++) {
        const sample=(i/(curve.length-1))*2-1,absolute=Math.abs(sample);
        curve[i]=absolute<=.86?sample:Math.sign(sample)*(.86+.12*Math.tanh((absolute-.86)/.12));
      }
      this.safety.curve=curve;this.safety.oversample="2x";
      this.master.connect(this.compressor).connect(this.limiter).connect(this.safety).connect(ctx.destination);
      this.buses={};
      for (const [name,volume] of Object.entries({combat:.84,enemy:.78,warning:.93,feedback:.94,ui:.64,movement:.60,ambient:.66})) {
        const bus=ctx.createGain();bus.gain.value=volume;bus.connect(this.master);this.buses[name]=bus;
      }
      this.preload();
    }
    const retryResume=navigator.userActivation?.isActive&&performance.now()-(this.lastResumeRequest??-Infinity)>250;
    if(this.context.state==="suspended"&&(!this.resumePending||retryResume)){
      // A resume requested before the first user gesture may stay pending.
      // A subsequent trusted input can unlock the same AudioContext.
      const request=this.context.resume().catch(()=>{});
      this.lastResumeRequest=performance.now();
      this.resumePending=request;
      request.finally(()=>{if(this.resumePending===request)this.resumePending=null;});
    }
  }

  setEnabled(enabled) {
    this.enabled=Boolean(enabled);
    this.setVolume(this.volume);
    if (!this.enabled) this.stopAmbience();
    else {this.sceneKey="";this.unlock();}
  }

  setVolume(volume) {
    this.volume=Math.min(1,Math.max(0,Number(volume)||0));
    if (this.master) this.master.gain.setTargetAtTime(this.enabled?this.volume:0,this.context.currentTime,.025);
    if (this.customBgmAudio) this.customBgmAudio.volume = Math.min(1, this.volume * 0.48);
  }

  load(key) {
    if (this.buffers.has(key)) return Promise.resolve(this.buffers.get(key));
    if (this.loading.has(key)) return this.loading.get(key);
    const encoded=AUDIO_SAMPLE_DATA[key];
    if (!encoded || !this.context) return Promise.resolve(null);
    const binary=atob(encoded);
    const bytes=Uint8Array.from(binary,char=>char.charCodeAt(0));
    const pending=this.context.decodeAudioData(bytes.buffer).then(buffer=>{
      this.buffers.set(key,buffer);this.decodedCount++;return buffer;
    }).catch(()=>null).finally(()=>this.loading.delete(key));
    this.loading.set(key,pending);
    return pending;
  }

  async preload() {
    // Decode frequent controls and weapon cues first. Regional ambience is
    // requested by setScene, so visiting the hub does not decode all regions.
    const ambient=new Set(Object.values(REGION_AMBIENCE).flatMap(tracks=>tracks.map(([sample])=>sample)));
    const priority=new Set([
      ...SOUND_POOLS.click,...SOUND_POOLS.menu,...SOUND_POOLS.swing,...SOUND_POOLS.blade,
      ...SOUND_POOLS.air,...SOUND_POOLS.flesh,...SOUND_POOLS.metal,...SOUND_POOLS.magic,
      ...SOUND_POOLS.bell,...SOUND_POOLS.coins,...SOUND_POOLS.stoneStep
    ]);
    for(const key of priority)if(!ambient.has(key))await this.load(key);
    const remaining=Object.keys(AUDIO_SAMPLE_DATA).filter(key=>!ambient.has(key)&&!priority.has(key));
    for(let index=0;index<remaining.length;index+=5){
      if(!this.enabled)return;
      await new Promise(resolve=>setTimeout(resolve,30));
      await Promise.all(remaining.slice(index,index+5).map(key=>this.load(key)));
    }
  }

  pick(samples) {
    const key=samples.join("/");
    const last=this.lastSample.get(key);
    const choices=samples.filter(sample=>sample!==last && AUDIO_SAMPLE_DATA[sample]);
    const pool=choices.length?choices:samples.filter(sample=>AUDIO_SAMPLE_DATA[sample]);
    const next=pool[Math.floor(Math.random()*pool.length)];
    this.lastSample.set(key,next);
    return next;
  }

  reverseBuffer(key,buffer) {
    if (this.reversed.has(key)) return this.reversed.get(key);
    const reversed=this.context.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
    for(let index=0;index<buffer.numberOfChannels;index++) {
      reversed.copyToChannel(Float32Array.from(buffer.getChannelData(index)).reverse(),index);
    }
    this.reversed.set(key,reversed);
    return reversed;
  }

  priority(event) {
    if (["hurt","dodge-success","enemy-ready","warn","boss-entry","boss-phase","boss-defeat"].includes(event.name)||event.break) return 6;
    if (["burst-release","reaction","enemy-release","enemy-impact","burst-ready","terrain-charge","terrain-cart","enemy-interrupt"].includes(event.name)) return 4;
    if (event.name==="hit") return 3;
    return event.name==="step"?0:2;
  }

  shouldPlay(event) {
    const now=this.context.currentTime;
    if(this.lastCue.size>300)for(const [key,time] of this.lastCue)if(now-time>8)this.lastCue.delete(key);
    const actor=event.actor??event.source??"";
    const interval=event.name==="step"?.11:event.name==="hit"?(event.break?.10:.052):event.name.startsWith("pickup")?.065:
      event.name==="reaction-tick"?.11:event.name==="enemy-ready"?.15:event.name==="cast-release"?.08:.035;
    const key=[event.name,actor,event.reaction||"",event.break?"break":event.guarded?"guard":event.critical?"crit":""].join("/");
    if (now-(this.lastCue.get(key)??-10)<interval) return false;
    const globalKey=event.name+"/all";
    if(event.name==="hit"&&!event.boss&&!event.break){
      if(now-(this.lastCue.get(globalKey)??-10)<.028)return false;
      this.lastCue.set(globalKey,now);
    }
    if (["enemy-ready","enemy-release","enemy-impact"].includes(event.name) && !event.boss) {
      if (now-(this.lastCue.get(globalKey)??-10)<.055) return false;
      this.lastCue.set(globalKey,now);
    }
    this.lastCue.set(key,now);
    return true;
  }

  play(event, listener=null) {
    if (typeof event==="string") event={name:event};
    if (!this.enabled || !this.context) return;
    if (this.context.state!=="running") {
      const requested=performance.now();
      this.resumePending?.then(()=>{
        if (performance.now()-requested<350 && this.context.state==="running") this.play(event,listener);
      });
      return;
    }
    if (!this.shouldPlay(event)) return;
    const priority=this.priority(event), bus=audioBus(event);
    const fromPlayer=event.source==="player" && event.name!=="hit";
    const localized=listener&&Number.isFinite(event.x)&&!fromPlayer&&bus!=="ui";
    const distance=localized?Math.hypot(event.x-listener.x,event.y-listener.y):0;
    const pan=localized?Math.max(-.82,Math.min(.82,(event.x-listener.x)/360)):0;
    const attenuation=localized?Math.max(event.source==="player"?.62:priority>=4?.49:.24,1/(1+distance/285)):1;
    if (["burst-release","boss-entry","boss-phase","boss-defeat"].includes(event.name)) this.duckAmbience();
    if(bus==="warning"&&(distance<380||event.boss))this.duckCombatForThreat();
    const requestTime=this.context.currentTime;
    let pitchMul=1;
    if (event.name==="pickup-coin" || event.name==="pickup-energy") {
      if (requestTime-this.lastPickupAt<0.9) this.pickupStreak=Math.min(9,this.pickupStreak+1);
      else this.pickupStreak=0;
      this.lastPickupAt=requestTime;
      pitchMul=Math.min(1.48,1+this.pickupStreak*0.055);
    } else if (event.name==="hit" && event.source==="player" && !event.break) {
      if (requestTime-this.lastHitAt<0.65) this.hitComboStreak=Math.min(9,this.hitComboStreak+1);
      else this.hitComboStreak=0;
      this.lastHitAt=requestTime;
      pitchMul=Math.min(1.16,1+this.hitComboStreak*0.018);
    }
    for (const layer of soundRecipe(event)) {
      const key=this.pick(layer.samples);
      if (!key) continue;
      const tuned=pitchMul===1?layer:{...layer,rate:Math.min(1.8,(layer.rate||1)*pitchMul)};
      if (this.buffers.has(key)) this.startVoice(key,this.buffers.get(key),tuned,bus,priority,pan,attenuation);
      else this.load(key).then(buffer=>{
        if (buffer && this.enabled && this.context.state==="running" &&
            this.context.currentTime-requestTime<(priority>=4?.45:.25))
          this.startVoice(key,buffer,tuned,bus,priority,pan,attenuation);
      });
    }
  }

  startVoice(key,buffer,layer,bus,priority,pan,attenuation) {
    const ctx=this.context;
    const caps={combat:14,enemy:9,warning:8,feedback:8,ui:6,movement:3};
    const same=[...this.voices].filter(voice=>voice.bus===bus);
    const limit=caps[bus]||8;
    if (same.length>=limit || this.voices.size>=36) {
      const candidates=same.length>=limit?same:[...this.voices];
      const weakest=candidates.sort((a,b)=>a.priority-b.priority||a.started-b.started)[0];
      if (weakest.priority>priority) return;
      try {weakest.source.stop();} catch {}
      this.voices.delete(weakest);
    }
    if (layer.reverse) buffer=this.reverseBuffer(key,buffer);
    const source=ctx.createBufferSource();source.buffer=buffer;
    const rate=(layer.rate||1)*(layer.reverse?1:.95+Math.random()*.10);
    source.playbackRate.value=rate;
    const gain=ctx.createGain();
    const now=ctx.currentTime+(layer.delay||0);
    const volume=layer.gain*attenuation*(.93+Math.random()*.11);
    const offset=Math.min(layer.offset||0,Math.max(0,buffer.duration-.05));
    const duration=Math.min(layer.limit||buffer.duration,buffer.duration-offset);
    const end=now+duration/rate;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(volume,now+.002);
    gain.gain.setValueAtTime(volume,Math.max(now+.003,end-.028));
    gain.gain.linearRampToValueAtTime(0,end);
    let tail=source;
    const nodes=[source,gain];
    for (const [type,frequency] of [["highpass",layer.high],["lowpass",layer.low]]) {
      if (!frequency) continue;
      const filter=ctx.createBiquadFilter();filter.type=type;filter.frequency.value=frequency;filter.Q.value=.5;
      tail.connect(filter);tail=filter;
      nodes.push(filter);
    }
    tail.connect(gain);tail=gain;
    if (ctx.createStereoPanner) {
      const panner=ctx.createStereoPanner();panner.pan.value=pan;tail.connect(panner);tail=panner;
      nodes.push(panner);
    }
    tail.connect(this.buses[bus]);
    const voice={source,priority,started:now,bus};this.voices.add(voice);this.playedCount++;
    source.onended=()=>{this.voices.delete(voice);for(const node of nodes)node.disconnect();};
    source.start(now,offset,duration);
  }

  duckAmbience() {
    const gain=this.buses.ambient.gain,now=this.context.currentTime;
    gain.cancelScheduledValues(now);gain.setTargetAtTime(.28,now,.06);
    gain.setTargetAtTime(.66,now+.9,.40);
  }

  duckCombatForThreat() {
    const now=this.context.currentTime,gain=this.buses.combat.gain;
    gain.cancelScheduledValues(now);gain.setTargetAtTime(.57,now,.025);
    gain.setTargetAtTime(.84,now+.22,.18);
  }

  stopAmbience() {
    this.sceneRequest++;
    this.sceneKey="";
    this.stopBgm();
    if (!this.context) return;
    const now=this.context.currentTime;
    for (const track of this.sceneTracks) {
      track.gain.gain.cancelScheduledValues(now);track.gain.gain.setTargetAtTime(0,now,.18);
      try {track.source.stop(now+.85);} catch {}
    }
    this.sceneTracks=[];
  }

  stopBgm() {
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
    this.stopCustomBgm();
    this.bgmMood = "";
  }

  stopCustomBgm() {
    if (this.customBgmAudio) {
      try { this.customBgmAudio.pause(); } catch {}
      this.customBgmAudio = null;
    }
  }

  registerCustomTrack(mood, url) {
    this.customTracks = this.customTracks || {};
    this.customTracks[mood] = url;
    if (this.bgmMood === mood || (mood === "boss" && this.bgmMood === "boss2")) {
      const target = this.bgmMood;
      this.bgmMood = "";
      this.startBgm(target);
    }
  }

  playBgmNote(freq, duration, gainVal, type = "triangle", cutoff = 1800) {
    if (!this.enabled || !this.context || this.context.state !== "running" || !this.buses?.ambient) return;
    const ctx = this.context, now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(filter).connect(gain).connect(this.buses.ambient);
    osc.onended = () => { osc.disconnect(); filter.disconnect(); gain.disconnect(); };
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  startBgm(mood) {
    if (this.bgmMood === mood && (this.bgmTimer || this.customBgmAudio)) return;
    this.stopBgm();
    if (!mood || mood === "menu" || !this.enabled || !this.context) return;
    this.bgmMood = mood;
    const customUrl = this.customTracks?.[mood] || (mood === "boss2" ? this.customTracks?.boss : null);
    if (customUrl) {
      try {
        const el = new Audio(customUrl);
        el.loop = true;
        el.volume = Math.min(1, (this.volume || 0.8) * 0.48);
        el.play().catch(() => {});
        this.customBgmAudio = el;
        return;
      } catch {}
    }
    this.bgmStep = 0;
    const themes = {
      hub: {
        stepMs: 360,
        lead: [587.33, 0, 659.25, 440.00, 493.88, 0, 587.33, 369.99, 440.00, 0, 587.33, 659.25, 739.99, 0, 659.25, 440.00],
        bass: [146.83, 0, 0, 0, 110.00, 0, 0, 0, 123.47, 0, 0, 0, 110.00, 0, 0, 0],
        leadGain: 0.068, bassGain: 0.055, leadType: "triangle", cutoff: 1750
      },
      battle: {
        stepMs: 245,
        lead: [440.00, 0, 523.25, 440.00, 587.33, 0, 659.25, 523.25, 587.33, 0, 523.25, 440.00, 392.00, 440.00, 523.25, 0],
        bass: [110.00, 0, 110.00, 0, 146.83, 0, 146.83, 0, 130.81, 0, 130.81, 0, 98.00, 0, 110.00, 0],
        leadGain: 0.062, bassGain: 0.068, leadType: "triangle", cutoff: 1900
      },
      boss: {
        stepMs: 215,
        lead: [293.66, 349.23, 392.00, 440.00, 466.16, 440.00, 349.23, 329.63, 293.66, 440.00, 466.16, 523.25, 587.33, 466.16, 440.00, 349.23],
        bass: [73.42, 73.42, 0, 73.42, 87.31, 87.31, 0, 82.41, 73.42, 73.42, 0, 98.00, 110.00, 0, 87.31, 82.41],
        leadGain: 0.072, bassGain: 0.085, leadType: "sawtooth", cutoff: 1350
      },
      boss2: {
        stepMs: 185,
        lead: [329.63, 392.00, 440.00, 493.88, 523.25, 493.88, 392.00, 369.99, 329.63, 493.88, 523.25, 587.33, 659.25, 523.25, 493.88, 392.00],
        bass: [82.41, 82.41, 0, 82.41, 98.00, 98.00, 0, 92.50, 82.41, 82.41, 0, 110.00, 123.47, 0, 98.00, 92.50],
        leadGain: 0.078, bassGain: 0.092, leadType: "sawtooth", cutoff: 1650
      }
    };
    const theme = themes[mood] || themes.hub;
    const tick = () => {
      if (!this.enabled || !this.context || this.context.state !== "running" || document.hidden) return;
      const idx = this.bgmStep++ % theme.lead.length;
      const l = theme.lead[idx], b = theme.bass[idx];
      if (l > 0) this.playBgmNote(l, (theme.stepMs / 1000) * 1.45, theme.leadGain, theme.leadType, theme.cutoff);
      if (b > 0) this.playBgmNote(b, (theme.stepMs / 1000) * 1.85, theme.bassGain, "sine", 420);
    };
    tick();
    this.bgmTimer = setInterval(tick, theme.stepMs);
  }

  setScene(run) {
    if (!this.enabled || !this.context || this.context.state!=="running") return;
    const housing=Boolean(run.hub&&!run.room);
    const region=housing?"hub":run.district?.id;
    const playing=housing||["battle","explore","passage"].includes(run.mode);
    const bossEnemy = run.mode === "battle" && (run.enemies || []).find(e => e.hp > 0 && (ENEMIES[e.kind]?.boss || ENEMIES[e.kind]?.worldBoss));
    const bgmMood = !playing ? "menu" : housing ? "hub" : bossEnemy ? ((bossEnemy.bossPhase || 1) >= 2 ? "boss2" : "boss") : "battle";
    this.startBgm(bgmMood);
    const key=playing&&region?region:"menu";
    if (key===this.sceneKey) return;
    this.stopAmbience();this.sceneKey=key;
    this.startBgm(bgmMood);
    const profiles=REGION_AMBIENCE[region]||[];
    if (!playing) return;
    const request=this.sceneRequest;
    for (const [sample,volume] of profiles) {
      this.load(sample).then(buffer=>{
        if (!buffer || !this.enabled || this.sceneRequest!==request) return;
        const ctx=this.context,source=ctx.createBufferSource(),gain=ctx.createGain(),low=ctx.createBiquadFilter();
        source.buffer=buffer;source.loop=true;low.type="lowpass";low.frequency.value=4800;
        gain.gain.value=0;source.connect(low).connect(gain).connect(this.buses.ambient);
        gain.gain.setTargetAtTime(volume,ctx.currentTime,.24);
        source.start(0,Math.random()*Math.max(0,buffer.duration-.2));
        source.onended=()=>{source.disconnect();low.disconnect();gain.disconnect();};
        this.sceneTracks.push({source,gain});
      });
    }
  }
}
