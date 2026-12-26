"use strict";

// Attacks are described in world units and seconds. The warning and the
// damage resolution consume the same attack geometry in monster-combat.js.
const MONSTER_ATTACKS = {
  club:    {role:"front", shape:"sector", range:52, spread:1.05, windup:.62, recovery:.43, delay:.75, damage:12, cue:"swing"},
  stab:    {role:"front", shape:"sector", range:77, spread:.42, windup:.60, recovery:.42, delay:.78, damage:13, cue:"thrust"},
  blade:   {role:"front", shape:"sector", range:66, spread:1.30, windup:.71, recovery:.54, delay:.76, damage:15, cue:"swing"},
  bash:    {role:"guard", shape:"sector", range:64, spread:.80, windup:.81, recovery:.85, delay:.65, damage:16, cue:"shield"},
  stomp:   {role:"guard", shape:"circle", range:84, radius:72, windup:.94, recovery:.78, delay:.87, damage:19, cue:"stomp"},
  rush:    {role:"flank", shape:"rush", range:210, width:20, windup:.68, recovery:.62, delay:.84, damage:15, speed:400, cue:"rush"},
  jump:    {role:"flank", shape:"jump", range:160, radius:43, windup:.65, recovery:.6, delay:.83, damage:13, speed:390, cue:"jump"},
  arrow:   {role:"ranged", shape:"shots", range:320, count:1, spread:0, windup:.62, recovery:.34, delay:1.0, damage:11, speed:335, cue:"arrow"},
  burst:   {role:"ranged", shape:"shots", range:290, count:3, spread:.23, windup:.77, recovery:.56, delay:1.0, damage:10, speed:270, cue:"shot"},
  scatter: {role:"ranged", shape:"shots", range:260, count:5, spread:.32, windup:.83, recovery:.54, delay:.92, damage:9, speed:225, cue:"magic"},
  cast:    {role:"control", shape:"target", range:276, radius:42, windup:.91, recovery:.52, delay:1.15, damage:15, cue:"spell"},
  mortar:  {role:"control", shape:"target", range:320, radius:52, windup:1.02, recovery:.68, delay:1.19, damage:17, cue:"bomb"},
  beam:    {role:"control", shape:"beam", range:300, width:14, windup:.99, recovery:.74, delay:.96, damage:16, cue:"beam"},
  pulse:   {role:"flank", shape:"circle", range:103, radius:91, windup:.87, recovery:.6, delay:.98, damage:14, cue:"pulse"},
  rings:   {role:"control", shape:"ring", range:235, count:8, windup:.90, recovery:.58, delay:1.10, damage:9, speed:215, cue:"magic"},
  heal:    {role:"support", shape:"heal", range:175, windup:.80, recovery:.48, delay:1.45, amount:13, cue:"heal"}
};

// One row per cutout of the supplied regional sprite sheets.
// name, attack, HP, movement speed, collision radius, sprite size, color,
// body type, original facing. Optional overrides give individual attack timings.
const MONSTER_ROSTER = {
  mondstadt: [
    ["丘丘人","club",46,104,15,65,"#d5b07c","biped",1],
    ["丘丘射手","arrow",48,78,14,65,"#e7c391","biped",1],
    ["木盾丘丘暴徒","bash",113,68,23,92,"#c49360","heavy",1],
    ["冰丘丘萨满","heal",59,75,16,73,"#a9eaff","float",1],
    ["深渊法师","cast",79,68,17,75,"#ff885e","float",1],
    ["冰史莱姆","jump",38,74,14,47,"#96e6ff","slime",1,{radius:36,damage:10}],
    ["火史莱姆","pulse",44,79,15,50,"#ff9856","slime",1,{radius:62,range:76,damage:12}],
    ["骗骗花","scatter",67,85,16,70,"#ff9b78","plant",1,{count:3}]
  ],
  liyue: [
    ["岩龙蜥幼体","jump",51,104,15,66,"#e7b568","beast",1],
    ["岩龙蜥","rush",97,92,21,89,"#edb55b","beast",1,{range:245}],
    ["盗宝团掘墓者","blade",59,94,15,68,"#bc9b76","biped",1,{damage:12}],
    ["盗宝团火之药剂师","mortar",48,79,14,66,"#ff9a58","biped",1],
    ["债务处理人","stab",75,110,15,73,"#f17b68","biped",1,{range:87,windup:.53}],
    ["遗迹守卫","stomp",123,59,23,92,"#edb660","heavy",1],
    ["遗迹猎者","beam",75,67,17,81,"#eec075","float",1],
    ["丘丘岩盔王","bash",126,64,23,92,"#e4b765","heavy",1,{range:76,damage:18}]
  ],
  inazuma: [
    ["野伏众","blade",56,94,15,70,"#c9abe8","biped",-1],
    ["海乱鬼","rush",110,84,21,91,"#de89ed","heavy",-1,{damage:19,windup:.83}],
    ["幕府足轻","stab",54,99,15,70,"#cbaaf2","biped",1],
    ["雷飘浮灵","rings",61,71,15,56,"#d2a0ff","float",1],
    ["水飘浮灵","heal",53,75,15,56,"#81d9ff","float",1],
    ["兽境幼兽","jump",48,107,14,60,"#cf8df4","beast",-1,{radius:36}],
    ["兽境猎犬","rush",88,105,20,85,"#c47ff6","beast",-1,{range:240}],
    ["藏镜仕女","cast",82,70,17,83,"#b5c6ff","biped",1,{radius:50,windup:1.0}]
  ],
  sumeru: [
    ["浮游蕈兽","heal",44,78,13,51,"#b3e783","float",1],
    ["旋转蕈兽","pulse",53,84,15,57,"#b6e780","float",1,{range:84,radius:69}],
    ["镀金旅团·沙中净水","blade",70,96,16,73,"#f5cf74","biped",1],
    ["镀金旅团·弩手","arrow",52,81,14,67,"#eed29b","biped",1,{speed:390}],
    ["镀金旅团·清心","stab",65,93,15,72,"#8ce1b1","biped",1],
    ["圣骸蝎","stomp",114,68,22,85,"#bfe674","beast",1,{radius:81}],
    ["圣骸飞蛇","rush",82,108,17,83,"#a1df87","float",1],
    ["元能构装体","beam",72,66,16,73,"#75f0e2","float",1,{width:12,range:340}]
  ],
  fontaine: [
    ["猎刀鳐","rush",55,97,15,69,"#84e3ff","float",1,{range:224}],
    ["重甲蟹","bash",103,71,21,76,"#a0d2f2","beast",1],
    ["泡泡海马","cast",53,75,15,65,"#80ddff","float",1,{radius:39,damage:13}],
    ["发条机关·侦察型","burst",61,85,15,68,"#94cfff","machine",1,{count:2}],
    ["发条机关·攻坚特化型","stomp",122,61,23,91,"#ffe09b","machine",1],
    ["愚人众特辖队","stab",79,89,17,79,"#a2d9ff","biped",-1,{range:84}],
    ["隙境原体","mortar",87,65,18,79,"#8fd6ff","heavy",1],
    ["水拟态生物","scatter",65,77,15,65,"#80e6ff","float",1]
  ],
  natlan: [
    ["嵴锋龙","bash",84,82,19,77,"#e3ad6c","beast",1],
    ["鳍游龙","rush",62,114,16,75,"#6ee2ed","beast",-1],
    ["匿叶龙","jump",56,94,15,64,"#c0ea75","beast",-1],
    ["绒翼龙","scatter",71,90,16,80,"#ff9467","float",1,{count:3,speed:290}],
    ["暝视龙","cast",69,83,16,73,"#99dbf4","float",1],
    ["突角龙","rush",112,77,22,90,"#ffc06a","beast",-1,{range:246,damage:18}],
    ["部族龙形武士","blade",89,92,18,84,"#ffbf70","biped",-1,{range:73}],
    ["大灵显化身","rings",83,71,17,79,"#83deed","float",1,{count:10}]
  ],
  nodkrai: [
    ["紫焰幽魂","cast",60,81,14,72,"#ef89d8","float",1],
    ["重甲幽魂","blade",117,70,21,90,"#e380db","heavy",-1,{range:78}],
    ["深渊异兽","rush",85,102,18,83,"#db7bdd","beast",-1],
    ["结晶灵兽","beam",77,79,17,82,"#c1a0ff","beast",-1],
    ["角羊异兽","jump",67,95,17,77,"#c9b7f4","beast",-1],
    ["甲壳异兽","bash",107,68,21,82,"#a4d4d8","beast",-1],
    ["冬装士兵","stab",66,90,15,72,"#f5a67a","biped",1],
    ["履带巡逻机","mortar",126,51,24,89,"#e8b783","machine",-1],
    ["悬浮巡逻机","burst",61,82,15,72,"#dd9cf8","float",1]
  ],
  snezhnaya: [
    ["冰精卫兵","bash",106,76,21,86,"#a5e4ff","heavy",1],
    ["冰精法师","cast",71,72,16,78,"#a8e2ff","biped",1],
    ["羽翼卫兵","stab",75,94,17,76,"#d5e9bd","biped",1],
    ["羽翼斥候","arrow",49,112,14,67,"#d5eca2","float",-1],
    ["狼族猎手","arrow",63,87,16,76,"#a8d4ee","biped",1,{windup:.55}],
    ["象族壮汉","stomp",133,55,24,99,"#ddc5a2","heavy",1],
    ["狮獒护卫","club",92,77,20,88,"#e8c896","heavy",1,{range:68,damage:16}],
    ["长耳战士","blade",56,108,14,65,"#ffaeab","biped",1],
    ["猫族射手","burst",51,91,14,66,"#b5cbee","biped",1,{count:2,speed:330}],
    ["狐族游侠","jump",66,112,15,71,"#f2b584","biped",1,{range:175}],
    ["树妖","heal",86,64,19,86,"#dfbd83","plant",1,{amount:17}],
    ["角熊","rush",126,73,23,96,"#addef2","beast",1,{range:204,damage:19}]
  ]
};

function makeMonsterSpecs() {
  const specs = {};
  const pools = {};
  for (const [region, entries] of Object.entries(MONSTER_ROSTER)) {
    pools[region] = entries.map((entry, index) => {
      const [name, attack, hp, speed, radius, size, color, body, facing, overrides] = entry;
      const id = "mob-" + region + "-" + String(index + 1).padStart(2, "0");
      const style = {...MONSTER_ATTACKS[attack], ...overrides};
      const auraElement = /冰精|冰史|冰丘/.test(name) ? "冰" :
        /火史|火之药剂/.test(name) ? "火" : /雷飘/.test(name) ? "雷" : /水飘|水拟态/.test(name) ? "水" : "";
      specs[id] = {name, hp, speed, radius, size, color, body, facing, attack, style, auraElement,
        mob: true, boss: false, regionIds:[region], category: hp >= 100 ? "精英敌人" : "普通敌人",
        behavior: attack === "bash" ? "shield" : style.role === "support" ? "repair" : "mob",
        sprite: id.slice(4)};
      return id;
    });
  }
  return {specs, pools};
}

const REGIONAL_MOBS = makeMonsterSpecs();
