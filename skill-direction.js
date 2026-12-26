"use strict";

// Windup posture, direction of travel, impact pattern, number of accents.
const MAIN_SKILL_DIRECTION = {
  "01": ["step","cleave","embers",3],       // 迪卢克
  "02": ["toss","bounce","blast",5],       // 可莉
  "03": ["press","spiral","petals",4],      // 胡桃
  "04": ["unfold","stamp","rune",4],       // 烟绯
  "05": ["draw","nock","fireworks",4],     // 宵宫
  "06": ["flourish","flip","cards",3],     // 林尼
  "07": ["vault","pounce","print",2],      // 嘉明
  "08": ["step","lunge","thorn",4],        // 阿蕾奇诺
  "09": ["vault","roll","embers",5],       // 玛薇卡
  "10": ["cross","cross","wake",4],        // 达达利亚
  "11": ["sheath","blink","wake",3],       // 神里绫人
  "12": ["pour","down","drops",3],         // 那维莱特
  "13": ["vault","skim","foam",4],         // 玛拉妮
  "14": ["toss","arc","seed",5],           // 提纳里
  "15": ["step","prism","glass",3],        // 艾尔海森
  "16": ["mark","scan","grid",3],          // 卡维
  "17": ["point","tether","grid",4],       // 基尼奇
  "18": ["turn","spiral","sand",5],        // 奈芙尔
  "19": ["step","cleave","rake",3],        // 雷泽
  "20": ["flourish","blink","pin",3],      // 刻晴
  "21": ["thrust","lunge","volt",3],       // 赛诺
  "22": ["mark","orbit","eye",3],          // 雷电将军
  "23": ["brace","relay","shell",4],       // 克洛琳德
  "24": ["draw","backstep","sand",3],      // 赛索斯
  "25": ["vault","lunge","print",4],       // 瓦雷莎
  "26": ["raise","arc","volt",4],          // 菲林斯
  "27": ["press","scan","grid",5],         // 米提亚
  "28": ["brace","guard","stone",4],       // 诺艾尔
  "29": ["press","stamp","glass",4],       // 凝光
  "30": ["toss","arc","print",3],          // 荒泷一斗
  "31": ["brace","fan","shell",5],         // 娜维娅
  "32": ["turn","pounce","moon",4],        // 兹白
  "33": ["draw","backstep","ice",5],       // 甘雨
  "34": ["press","guard","ice",4],         // 神里绫华
  "35": ["turn","cleave","ice",3],         // 优菈
  "36": ["vault","down","foam",3],         // 菲米尼
  "37": ["fist","lunge","ice",3],          // 莱欧斯利
  "38": ["sheath","prism","ice",6],        // 丝柯克
  "39": ["thrust","lunge","pin",3],        // 洛恩
  "40": ["raise","hover","grid",3],        // 桑多涅
  "41": ["thrust","lunge","feather",3],    // 魈
  "42": ["fist","relay","pressure",4],     // 鹿野院平藏
  "43": ["vault","hover","feather",4],     // 恰斯卡
  "44": ["raise","hover","pressure",3],    // 流浪者
  "45": ["vault","pounce","wake",4],       // 法尔伽
  "46": ["open","orbit","feather",4]       // 薇斯纳
};

const FOLLOW_SKILL_DIRECTION = {
  "01": {follow: ["turn","cross","embers",4], finisher: ["press","down","blast",6]},
  "17": {follow: ["brace","relay","grid",5]},
  "20": {follow: ["step","prism","volt",4]},
  "21": {follow: ["press","guard","rake",4]},
  "23": {follow: ["thrust","lunge","shell",3]},
  "26": {follow: ["thrust","fan","volt",5]},
  "27": {follow: ["cross","cross","grid",4]},
  "32": {follow: ["turn","orbit","moon",5]},
  "36": {follow: ["press","down","ice",5]},
  "39": {follow: ["step","relay","ice",4]},
  "41": {follow: ["step","cross","feather",4]},
  "46": {follow: ["thrust","fan","feather",5]}
};

// Partner combat mechanics remain tied to their current role. These are separate visual cues.
const PARTNER_SKILL_DIRECTION = {
  A001: ["draw","nock","ice",4,"snowBloom"],
  A002: ["raise","cleave","volt",3,"lightSword"],
  A003: ["cross","guard","volt",4,"coil"],
  A004: ["pour","skim","drops",4,"waterRing"],
  A005: ["turn","cleave","glass",4,"snowWheel"],
  A006: ["thrust","relay","ice",3,"iceLance"],
  A007: ["press","down","volt",5,"electricTrace"],
  A008: ["unfold","arc","embers",3,"scroll"],
  A009: ["mark","prism","rune",4,"mirror"],
  A010: ["draw","fan","stone",3,"jadeShards"],
  A011: ["beckon","down","moon",3,"moon"],
  A012: ["present","hover","stone",4,"lamp"],
  A013: ["cross","cleave","thorn",4,"wing"],
  A014: ["draw","blink","feather",3,"feather"],
  A015: ["open","spiral","seed",5,"branch"],
  A016: ["toss","bounce","foam",4,"automaton"],
  A017: ["point","relay","shell",3,"reactor"],
  A018: ["cross","skim","wake",3,"mirrorWater"],
  A019: ["toss","arc","ice",3,"lotus"],
  A020: ["point","fan","feather",4,"airFeathers"],
  A021: ["fist","lunge","volt",4,"sparkBoot"],
  A022: ["flourish","hover","petals",5,"butterfly"],
  A023: ["gather","guard","moon",3,"moonCrystal"],
  A024: ["turn","orbit","ward",4,"whorl"],
  A025: ["draw","cross","volt",3,"shadowArrow"],
  A026: ["turn","roll","stone",4,"goldPetal"],
  A027: ["step","lunge","embers",3,"raisedEmber"],
  A028: ["press","roll","print",4,"wheel"],
  A029: ["present","hover","seed",4,"lotus"],
  A030: ["draw","bounce","foam",5,"airBubbles"],
  A031: ["cross","cross","stone",3,"crossSwords"],
  A032: ["open","pounce","feather",4,"wing"],
  A033: ["brace","scan","shell",4,"cannon"],
  A034: ["flourish","flip","drops",5,"canopy"],
  A035: ["mark","scan","ice",3,"crosshair"],
  A036: ["pour","relay","drops",3,"drops"],
  A037: ["flourish","blink","cards",3,"topHat"],
  A038: ["gather","guard","seed",4,"petals"],
  A039: ["unfold","skim","seed",3,"seed"],
  A040: ["fist","cleave","embers",4,"lion"],
  A041: ["unfold","fan","ice",3,"feather"],
  A042: ["toss","bounce","seed",5,"seed"],
  A043: ["mark","hover","grid",3,"cube"],
  A044: ["mark","scan","seed",5,"branch"],
  A045: ["gather","guard","ice",4,"star"],
  A046: ["turn","skim","wake",4,"waterCuts"],
  A047: ["brace","guard","wake",3,"waterRing"],
  A048: ["thrust","fan","seed",4,"branch"],
  A049: ["toss","bounce","volt",4,"lamp"],
  A050: ["toss","orbit","seed",4,"seedBurst"],
  A051: ["step","tether","drops",4,"tideKnives"],
  A052: ["flourish","orbit","volt",4,"lightningCut"],
  A053: ["unfold","stamp","volt",3,"judgement"],
  A054: ["thrust","lunge","ice",5,"threeLances"],
  A055: ["turn","guard","stone",3,"goldArc"],
  A056: ["draw","stamp","stone",5,"hoof"],
  A057: ["thrust","guard","embers",5,"raisedEmber"],
  A058: ["draw","bounce","ice",5,"iceBlock"],
  A059: ["pour","hover","foam",4,"fin"],
  A060: ["draw","down","volt",4,"wing"],
  A061: ["unsheathe","fan","volt",3,"electricTrace"],
  A062: ["vault","roll","feather",3,"whorl"],
  A063: ["sheath","pounce","feather",4,"featherSword"],
  A064: ["step","blink","ice",3,"iceLance"],
  A065: ["present","stamp","stone",4,"goldPetal"],
  A066: ["press","guard","stone",5,"jade"],
  A067: ["draw","fan","ice",5,"frostGuard"],
  A068: ["turn","cleave","embers",4,"sunCrater"],
  A069: ["gather","spiral","pressure",4,"whorl"],
  A070: ["press","arc","stone",3,"rockFlake"],
  A071: ["beckon","hover","moon",4,"mirror"],
  A072: ["unfold","orbit","ice",3,"seal"],
  A073: ["raise","fan","feather",3,"halo"],
  A074: ["draw","hover","pressure",4,"void"],
  A075: ["toss","bounce","fireworks",4,"bomb"],
  A076: ["open","orbit","drops",4,"raindrop"],
  A077: ["raise","cleave","embers",5,"raisedEmber"],
  A078: ["cross","guard","rake",4,"crossSwords"],
  A079: ["beckon","arc","volt",3,"wing"],
  A080: ["sheath","fan","ice",4,"icicles"],
  A081: ["gather","scan","volt",4,"stormLamp"],
  A082: ["toss","arc","pressure",4,"whorl"],
  A083: ["toss","down","embers",4,"fireFeathers"],
  A084: ["thrust","cross","drops",4,"rainBlade"],
  A085: ["raise","down","ice",4,"threeLances"]
};
