"use strict";

// Leader forms use the supplied pixel-art atlas. Scene preferences refer to the
// six maps of the corresponding region, with weekly encounters at the exit.
const BOSS_FORMS = {
  mondstadt:[
    ["m0336",1,2,"float","wind","ringBurst hurricane spin","construct"],
    ["m0337",2,5,"float","雷","zap lightningFall orbit","construct"],
    ["m0342",3,1,"float","冰","iceNeedles frostFall iceField","ice"],
    ["m0345",4,1,"plant","冰","iceField tail frostFall quake","cocoon"],
    ["m0349",8,5,"machine","风","laserSweep rocket quake","construct"],
    ["b03",5,6,"float","风","hurricane dragonBreath grandRush orbit","fury"],
    ["b09",6,2,"beast","冰","grandRush clawCombo iceField frostFall ringBurst","fury"],
    ["b02",7,5,"biped","雷","grandSlash swordWave meteor summon","construct"]
  ],
  liyue:[
    ["m0341",1,4,"float","岩","quake meteor ringBurst","rock"],
    ["m0321",2,2,"float","水","tidalWave tideField summon fanVolley","chant"],
    ["m0324",3,4,"plant","火","fireField dragonBreath quake","cocoon"],
    ["m0350",4,5,"beast","岩","grandRush tail dragonBreath quake","rock"],
    ["m0315",5,5,"machine","岩","burrow roll quake rings","construct"],
    ["m0311",6,6,"beast","水","pounce tidalWave hurricane frostFall","fury"],
    ["b13",7,1,"biped","水","quickDraw swordWave aimedArrow tidalWave grandRush","fury"],
    ["b05",8,4,"beast","岩","quake grandSlash dragonBreath meteor grandRush","rock"]
  ],
  inazuma:[
    ["m0307",1,4,"biped","风","grandSlash quickDraw swordWave hurricane","fury"],
    ["m0344",2,5,"machine","岩","rocket laserSweep orbit summon","construct"],
    ["m0310",3,6,"float","雷","lightningFall zap aerialDive orbit","fury"],
    ["m0305",4,6,"float","岩","grandRush dragonBreath spin meteor","rock"],
    ["m0331",5,5,"beast","冰","clawCombo frostFall zap grandRush summon","fury"],
    ["m0332",5,6,"beast","冰","pounce iceNeedles iceField tail","ice"],
    ["m0333",5,5,"beast","雷","grandRush lightningFall zap tail","fury"],
    ["m0340",6,1,"float","水","tidalWave tideField ringBurst heal","construct"],
    ["m0339",7,5,"float","火","roll fireField fireVolley quake","fire"],
    ["b11",8,4,"biped","冰","frostFall iceField fireField hurricane meteor","ice"],
    ["b06",9,4,"biped","雷","quickDraw grandSlash lightningFall laserSweep orbit","fury"]
  ],
  sumeru:[
    ["m0320",1,4,"beast","草","clawCombo aerialDive rootField spin","fury"],
    ["m0355",2,2,"machine","岩","rocket aerialDive barrage laserSweep","construct"],
    ["m0351",3,6,"machine","雷","beam laserSweep orbit summon","construct"],
    ["m0338",4,5,"float","草","rootField ringBurst quake summon","cocoon"],
    ["m0343",5,2,"plant","雷","lightningFall zap quake","cocoon"],
    ["m0308",6,5,"beast","风","burrow hurricane ringBurst","fury"],
    ["m0330",7,6,"float","雷","fireField iceField lightningFall orbit","fire"],
    ["b10",8,6,"machine","雷","laserSweep rocket quake lightningFall meteor","construct"],
    ["b01",9,4,"beast","草","tail rootField grandRush summon orbit","cocoon"],
    ["b07",1,6,"float","雷","voidField meteor laserSweep summon grandSlash","construct","boss-weekly-01"]
  ],
  fontaine:[
    ["m0353",1,2,"machine","冰","quickDraw frostFall spin swordWave","ice"],
    ["m0354",1,2,"machine","风","spin hurricane swordWave ringBurst","construct"],
    ["m0312",2,5,"beast","火","bash fireField quake grandRush","fire"],
    ["m0352",3,5,"float","雷","zap lightningFall aerialDive ringBurst","construct"],
    ["m0348",4,4,"machine","岩","quake rocket meteor laserSweep","construct"],
    ["m0335",5,4,"heavy","水","tidalWave grandSlash tideField summon","fury"],
    ["m0306",6,6,"heavy","岩","grandSlash shieldCharge meteor quake","rock"],
    ["b08",7,5,"float","水","tidalWave grandRush hurricane voidField meteor","fury"],
    ["b14",8,2,"biped","火","quickDraw grandSlash fireField aerialDive swordWave","fury"]
  ],
  natlan:[
    ["m0317",1,1,"beast","草","pounce rootField tail summon","fury"],
    ["m0313",2,2,"float","火","aerialDive fireVolley dragonBreath fireField","fury"],
    ["m0323",3,5,"machine","雷","laserSweep rocket zap quake","construct"],
    ["m0322",4,6,"machine","冰","rocket frostFall laserSweep orbit","construct"],
    ["m0329",5,5,"plant","草","rootField voidField summon ringBurst","cocoon"],
    ["m0325",6,6,"beast","火","dragonBreath roll fireField quake","rock"],
    ["m0326",7,4,"biped","冰","iceField quickDraw frostFall summon","chant"],
    ["b04",8,6,"beast","火","dragonBreath grandRush meteor fireField orbit","fury"]
  ],
  nodkrai:[
    ["m0309",1,1,"float","冰","hurricane iceField frostFall orbit","ice"],
    ["m0314",2,3,"machine","雷","doubleClub shieldCharge barrage quake","construct"],
    ["m0328",3,5,"beast","雷","voidField grandRush clawCombo laserSweep","fury"],
    ["m0318",4,1,"float","草","rootField ringBurst aerialDive heal","chant"],
    ["m0319",5,5,"beast","岩","tail roll zap meteor","rock"],
    ["m0316",6,3,"machine","火","rocket barrage laserSweep quake","construct"],
    ["b12",1,4,"float","雷","voidField meteor orbit lightningFall summon","construct","boss-weekly-01"]
  ],
  snezhnaya:[
    ["m0346",1,1,"beast","冰","aerialDive clawCombo frostFall hurricane","fury"],
    ["m0356",2,3,"heavy","火","dragonBreath fireField quake summon","cocoon"],
    ["m0327",3,2,"biped","冰","quickDraw grandSlash iceNeedles frostFall","ice"],
    ["m0334",4,4,"biped","水","tidalWave thrustCombo rocket tideField","fury"],
    ["m0347",5,5,"beast","冰","spin iceField shieldCharge quake","rock"],
    ["b15",1,2,"machine","雷","orbit laserSweep meteor voidField summon","construct","boss-weekly-02"]
  ]
};

const REGION_WORLD_BOSSES = {};
const REGION_WEEKLY_BOSSES = {};
for (const [region,forms] of Object.entries(BOSS_FORMS)) {
  REGION_WORLD_BOSSES[region] = [];
  REGION_WEEKLY_BOSSES[region] = [];
  forms.forEach(([id,number,scene,body,element,moves,state,alternate],index) => {
    const weekly = id.startsWith("b");
    const spec = ENEMIES[id];
    if (!spec) throw new Error("Unknown leader " + id);
    const attacks = moves.split(" ");
    Object.assign(spec, {
      mob:true, boss:true, weekly, worldBoss:!weekly, regionIds:[region],
      sprite:alternate || "boss-" + region + "-" + String(number).padStart(2,"0"),
      habitat:scene, body,
      facing:["m0350","b09","b03","m0305","m0308","m0313","m0325","m0319","m0346","m0356","b04","b08","m0352"].includes(id)?-1:1,
      state, moves:attacks, attack:attacks[0],
      style:MONSTER_ATTACKS[attacks[0]], auraElement:element === "wind" ? "风" : element,
      color:ELEMENT_TINTS[element] || REGION_COLORS[region], behavior:"boss",
      size:weekly ? 155 : 126, radius:weekly ? 34 : 29,
      hp:weekly ? 835+(index%4)*75 : 355+(index%4)*55,
      speed:body==="beast"?94:body==="float"?76:body==="plant"?46:65,
      category:weekly?"周本首领":"地区首领"
    });
    (weekly ? REGION_WEEKLY_BOSSES : REGION_WORLD_BOSSES)[region].push(id);
  });
}
