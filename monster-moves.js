"use strict";

// Each variant has its own timing, reach, warning geometry and attack effects.
const MOB_MOVE_VARIANTS = {
  doubleClub: ["club", {label:"连续挥棒",windup:.40,recovery:.20,damage:9,follow:["club"]}],
  overhead: ["blade", {label:"蓄力重斩",windup:.93,spread:.63,range:83,damage:21,cue:"cleave"}],
  quickDraw: ["blade", {label:"拔刀二连",windup:.45,range:78,damage:12,recovery:.16,follow:["stab"]}],
  thrustCombo: ["stab", {label:"三段突刺",windup:.42,recovery:.16,damage:9,follow:["stab","stab"]}],
  shieldCharge: ["rush", {label:"持盾冲撞",range:180,windup:.88,speed:345,damage:19,cue:"shield"}],
  roll: ["rush", {label:"翻滚冲击",range:235,windup:.48,speed:470,damage:13,cue:"roll"}],
  pounce: ["jump", {label:"扑咬",range:220,windup:.48,radius:47,speed:530,damage:15,cue:"pounce"}],
  burrow: ["jump", {label:"潜地突袭",range:244,windup:.87,radius:46,speed:400,damage:16,cue:"burrow"}],
  tail: ["blade", {label:"回身扫尾",spread:1.90,range:91,windup:.58,damage:16,cue:"tail"}],
  clawCombo: ["club", {label:"双爪撕扯",range:68,windup:.39,recovery:.18,damage:10,cue:"claw",follow:["blade"]}],
  aerialDive: ["jump", {label:"升空俯冲",range:280,windup:.94,radius:63,damage:19,cue:"dive"}],
  aimedArrow: ["arrow", {label:"蓄力狙击",range:390,windup:1.10,speed:530,damage:19}],
  tripleArrow: ["arrow", {label:"三连矢",windup:.44,recovery:.18,damage:8,follow:["arrow","arrow"]}],
  swordWave: ["burst", {label:"剑气",count:3,spread:.16,range:345,speed:340,cue:"wave",damage:12}],
  fanVolley: ["scatter", {label:"扇形弹幕",count:7,spread:.22,range:350,speed:265,damage:10}],
  bolt: ["arrow", {label:"元素飞弹",range:300,damage:13,speed:290,cue:"magic"}],
  zap: ["beam", {label:"闪电贯穿",windup:.69,width:12,range:330,damage:16,cue:"lightning"}],
  iceNeedles: ["scatter", {label:"冰锥散射",count:5,spread:.22,speed:325,cue:"ice",damage:10}],
  fireVolley: ["burst", {label:"火球连发",count:4,spread:.18,windup:.66,cue:"fire",damage:12}],
  iceField: ["cast", {label:"寒霜领域",shape:"zone",radius:52,zoneTime:2.4,damage:9,cue:"frost"}],
  fireField: ["mortar", {label:"燃烧地面",shape:"zone",radius:58,zoneTime:2.6,damage:10,cue:"fire"}],
  rootField: ["cast", {label:"藤蔓缠绕",shape:"zone",radius:60,zoneTime:2.1,damage:10,cue:"root"}],
  tideField: ["cast", {label:"涌水之域",shape:"zone",radius:64,zoneTime:2.0,damage:9,cue:"water"}],
  voidField: ["mortar", {label:"侵蚀裂隙",shape:"zone",radius:56,zoneTime:2.5,damage:11,cue:"void"}],
  frostFall: ["mortar", {label:"落冰",radius:49,windup:.76,recovery:.24,damage:15,cue:"ice",follow:["cast"]}],
  lightningFall: ["cast", {label:"落雷",radius:54,windup:.70,recovery:.24,damage:17,cue:"lightning",follow:["zap"]}],
  spin: ["pulse", {label:"追身回旋",shape:"spin",range:102,radius:58,windup:.57,activeTime:1.35,speed:85,damage:11,cue:"spin"}],
  barrage: ["burst", {label:"机械连射",count:3,windup:.49,recovery:.18,damage:9,follow:["burst","burst"]}],
  rocket: ["mortar", {label:"导弹轰击",radius:57,range:400,windup:1.05,damage:19}],
  quake: ["stomp", {label:"地裂震荡",range:125,radius:105,windup:1.06,damage:23,cue:"stomp",follow:["rings"]}],
  ringBurst: ["rings", {label:"扩散冲击",count:14,range:350,speed:250,damage:12}],
  laserSweep: ["beam", {label:"多段光束",range:390,width:18,windup:.92,damage:19,recovery:.24,follow:["zap"]}],
  meteor: ["mortar", {label:"坠星",range:420,radius:83,windup:1.23,damage:26,cue:"meteor"}],
  hurricane: ["jump", {label:"风暴掠袭",range:330,radius:76,windup:1.05,damage:22,cue:"dive",follow:["rings"]}],
  tidalWave: ["beam", {label:"潮涌",range:390,width:32,windup:1.06,damage:22,cue:"water"}],
  dragonBreath: ["beam", {label:"龙息",range:385,width:29,windup:1.03,damage:25,cue:"fire"}],
  grandSlash: ["blade", {label:"巨刃横斩",range:143,spread:1.55,windup:1.05,damage:27,cue:"cleave"}],
  grandRush: ["rush", {label:"巨兽冲锋",range:315,speed:420,windup:.95,damage:25}],
  orbit: ["rings", {label:"星环齐射",count:18,range:395,speed:240,damage:13,windup:1.08,cue:"magic"}],
  summon: ["cast", {label:"唤生",shape:"summon",range:320,windup:1.1,recovery:.76,delay:2.8,cue:"root"}]
};
for (const [id,[base,change]] of Object.entries(MOB_MOVE_VARIANTS)) {
  MONSTER_ATTACKS[id] = {...MONSTER_ATTACKS[base], ...change};
}

// In atlas order: main move, alternate moves, habitat scene indices, defensive state.
const MOB_MOVE_ROSTER = {
  mondstadt:[
    ["club doubleClub pounce",[1,2,3,5],"fury"],
    ["arrow aimedArrow tripleArrow",[1,3,5],"nimble"],
    ["bash shieldCharge overhead",[2,3,5],"wood"],
    ["iceField frostFall iceNeedles",[1,2,5],"chant"],
    ["fireVolley fireField rings",[4,5,6],"fire"],
    ["jump iceNeedles iceField",[1,2,5],"ice"],
    ["pulse fireVolley jump",[2,3,5],"volatile"],
    ["burrow fireVolley fireField",[1,2,5],"cocoon"]
  ],
  liyue:[
    ["roll pounce tail",[2,3,5,6],"nimble"],
    ["rush tail quake",[4,5,6],"fury"],
    ["blade overhead doubleClub",[1,3,5],"nimble"],
    ["mortar fireField fireVolley",[1,3,5],"nimble"],
    ["thrustCombo quickDraw swordWave",[1,4,5],"fury"],
    ["stomp rocket spin barrage",[4,5],"construct"],
    ["beam rocket aerialDive laserSweep",[4,5],"construct"],
    ["bash quake shieldCharge overhead",[4,5,6],"rock"]
  ],
  inazuma:[
    ["quickDraw blade thrustCombo",[1,2,3,6],"nimble"],
    ["overhead rush swordWave quickDraw",[2,5,6],"fury"],
    ["stab thrustCombo tripleArrow",[1,2,4],"nimble"],
    ["rings lightningFall zap",[3,5,6],"volatile"],
    ["heal tideField bolt",[1,3,6],"volatile"],
    ["pounce clawCombo rush",[3,5,6],"fury"],
    ["clawCombo grandRush voidField",[3,5,6],"fury"],
    ["cast tideField fanVolley",[1,2,4,6],"chant"]
  ],
  sumeru:[
    ["heal bolt rootField",[1,2,4],"chant"],
    ["spin burst pounce",[1,2,4],"nimble"],
    ["blade tideField swordWave",[3,5,6],"fury"],
    ["arrow tripleArrow aimedArrow",[3,5,6],"nimble"],
    ["thrustCombo pounce rootField",[2,3,5],"fury"],
    ["stomp tail quake",[5,6],"rock"],
    ["aerialDive zap spin",[2,5,6],"fury"],
    ["beam rings laserSweep",[5,6],"construct"]
  ],
  fontaine:[
    ["rush swordWave aerialDive",[4,5,6],"nimble"],
    ["bash spin tideField",[3,4,5],"rock"],
    ["cast fanVolley tideField",[4,5],"chant"],
    ["burst barrage roll",[1,2,3],"construct"],
    ["stomp laserSweep rocket",[1,2,4,6],"construct"],
    ["stab quickDraw aimedArrow",[1,2,3],"fury"],
    ["mortar voidField ringBurst",[3,4,6],"rock"],
    ["scatter tidalWave tideField",[3,4,5],"nimble"]
  ],
  natlan:[
    ["bash burrow quake",[1,2,5],"rock"],
    ["roll tail tideField",[1,3,4],"nimble"],
    ["pounce rootField clawCombo",[1,2,3],"nimble"],
    ["fireVolley aerialDive fireField",[2,4,6],"fury"],
    ["cast iceNeedles rings",[1,2,5],"chant"],
    ["grandRush overhead stomp",[1,4,5],"rock"],
    ["quickDraw swordWave thrustCombo",[2,3,4],"fury"],
    ["rings zap voidField",[4,5,6],"chant"]
  ],
  nodkrai:[
    ["voidField bolt rings",[1,5,6],"chant"],
    ["grandSlash shieldCharge voidField",[4,5,6],"rock"],
    ["clawCombo rush voidField",[1,5,6],"fury"],
    ["beam ringBurst pounce",[1,5,6],"construct"],
    ["pounce roll tail",[1,5],"nimble"],
    ["bash quake spin",[1,5,6],"rock"],
    ["stab aimedArrow thrustCombo",[2,3,4],"nimble"],
    ["rocket barrage laserSweep",[2,3,4],"construct"],
    ["burst beam ringBurst",[2,3,4,6],"construct"]
  ],
  snezhnaya:[
    ["bash shieldCharge iceField",[1,2,4],"ice"],
    ["iceField frostFall iceNeedles",[2,4,5],"chant"],
    ["thrustCombo quickDraw swordWave",[1,2,4],"fury"],
    ["arrow aerialDive tripleArrow",[1,4,6],"nimble"],
    ["aimedArrow tripleArrow roll",[1,5,6],"nimble"],
    ["quake overhead grandRush",[2,3,4],"rock"],
    ["doubleClub overhead shieldCharge",[1,2,4],"fury"],
    ["quickDraw pounce thrustCombo",[1,4,6],"nimble"],
    ["barrage aimedArrow scatter",[1,3,4],"nimble"],
    ["pounce swordWave roll",[1,5,6],"nimble"],
    ["heal rootField ringBurst",[5,6],"cocoon"],
    ["grandRush clawCombo frostFall",[1,2,5],"fury"]
  ]
};
for (const [region,entries] of Object.entries(MOB_MOVE_ROSTER)) {
  entries.forEach(([moves,habitats,state],index) => {
    const spec = REGIONAL_MOBS.specs[REGIONAL_MOBS.pools[region][index]];
    spec.moves = moves.split(" ");
    spec.habitats = habitats;
    spec.state = state;
    spec.style = spec.attack === spec.moves[0] ? spec.style : MONSTER_ATTACKS[spec.moves[0]];
    spec.attack = spec.moves[0];
  });
}
