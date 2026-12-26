"use strict";

// Acting cue, camera, release effect, count, and scale. Values are for the cinematic only.
const MAIN_BURST_DIRECTION = {
  "01": ["raise", "rise", "bird", 1, 1.14],           // 迪卢克
  "02": ["toss", "bounce", "fireworks", 5, 0.79],     // 可莉
  "03": ["beckon", "slide", "familiar", 1, 1.03],     // 胡桃
  "04": ["unfold", "press", "seal", 3, 0.94],        // 烟绯
  "05": ["draw", "chase", "fireworks", 7, 0.96],     // 宵宫
  "06": ["flourish", "orbit", "stage", 4, 1.08],      // 林尼
  "07": ["vault", "drop", "familiar", 2, 1.18],       // 嘉明
  "08": ["cross", "reveal", "wings", 5, 1.16],        // 阿蕾奇诺
  "09": ["vault", "chase", "crater", 1, 1.23],        // 玛薇卡
  "10": ["draw", "side", "arrows", 1, 1.28],          // 达达利亚
  "11": ["sheath", "pullback", "rain", 9, 0.90],      // 神里绫人
  "12": ["gather", "press", "column", 3, 1.26],       // 那维莱特
  "13": ["toss", "chase", "familiar", 1, 1.31],       // 玛拉妮
  "14": ["draw", "split", "arrows", 6, 0.92],          // 提纳里
  "15": ["cross", "orbit", "prism", 5, 1.06],          // 艾尔海森
  "16": ["mark", "overhead", "lattice", 4, 1.19],     // 卡维
  "17": ["point", "chase", "dragon", 1, 1.21],        // 基尼奇
  "18": ["beckon", "reveal", "sigil", 4, 1.07],       // 奈芙尔
  "19": ["raise", "rise", "familiar", 3, 1.33],       // 雷泽
  "20": ["step", "split", "slashes", 6, 0.94],        // 刻晴
  "21": ["mask", "reveal", "claws", 3, 1.11],        // 赛诺
  "22": ["unsheathe", "press", "drawCut", 1, 1.14],   // 雷电将军
  "23": ["brace", "side", "volley", 5, 1.05],         // 克洛琳德
  "24": ["draw", "still", "arrows", 3, 1.02],         // 赛索斯
  "25": ["vault", "drop", "crater", 2, 0.98],         // 瓦雷莎
  "26": ["raise", "still", "storm", 5, 0.91],         // 菲林斯
  "27": ["mark", "split", "lattice", 6, 1.04],        // 米提亚
  "28": ["brace", "pullback", "slashes", 2, 1.27],    // 诺艾尔
  "29": ["open", "rise", "prism", 7, 0.84],           // 凝光
  "30": ["raise", "drop", "crater", 3, 1.10],         // 荒泷一斗
  "31": ["brace", "pullback", "volley", 3, 1.24],     // 娜维娅
  "32": ["turn", "orbit", "moonRing", 3, 1.09],       // 兹白
  "33": ["gather", "rise", "hail", 8, 1.04],          // 甘雨
  "34": ["sheath", "side", "cyclone", 6, 1.13],       // 神里绫华
  "35": ["raise", "pullback", "pendulum", 2, 1.20],   // 优菈
  "36": ["mask", "overhead", "bubbles", 8, 0.88],     // 菲米尼
  "37": ["fist", "press", "claws", 6, 1.02],          // 莱欧斯利
  "38": ["unsheathe", "split", "rift", 5, 1.15],      // 丝柯克
  "39": ["step", "rise", "arrows", 3, 1.15],          // 洛恩
  "40": ["point", "overhead", "volley", 6, 1.16],      // 桑多涅
  "41": ["mask", "rise", "mask", 3, 1.18],            // 魈
  "42": ["fist", "slide", "cyclone", 2, 1.06],         // 鹿野院平藏
  "43": ["brace", "chase", "volley", 4, 1.11],         // 恰斯卡
  "44": ["press", "drop", "rift", 4, 1.24],            // 流浪者
  "45": ["cross", "split", "slashes", 2, 1.32],        // 法尔伽
  "46": ["open", "overhead", "rain", 7, 1.10]          // 薇斯纳
};

const PARTNER_BURST_DIRECTION = {
  A001: ["draw","rise","hail",5,0.86],        // 安娜丝塔夏
  A002: ["raise","drop","pendulum",1,0.95],   // 达妮卡
  A003: ["cross","still","storm",3,0.96],     // 瓦列里
  A004: ["pour","slide","wave",3,0.91],       // 沃雅妮莎
  A005: ["turn","orbit","cyclone",5,0.88],    // 奥黛塔
  A006: ["point","side","hail",4,0.96],       // 旅行者（冰）
  A007: ["press","drop","storm",4,1.05],      // 阿罗夏
  A008: ["unfold","reveal","seal",2,1.00],   // 尼可
  A009: ["mark","split","prism",3,1.06],      // 布伦妮
  A010: ["draw","side","prism",4,0.89],       // 莉奈娅
  A011: ["gather","overhead","moonRing",2,1.16], // 哥伦比娅
  A012: ["raise","still","lantern",3,0.96],   // 叶洛亚
  A013: ["cross","reveal","dragon",2,1.07],   // 杜林
  A014: ["step","chase","arrows",4,0.77],     // 雅珂达
  A015: ["open","pullback","bloom",6,1.14],   // 菈乌玛
  A016: ["brace","overhead","bubbles",5,1.03],// 爱诺
  A017: ["point","chase","volley",3,0.98],    // 伊涅芙
  A018: ["cross","side","ward",4,0.78],       // 塔利雅
  A019: ["toss","bounce","hail",3,0.73],      // 爱可菲
  A020: ["point","slide","wings",3,0.96],     // 伊法
  A021: ["fist","drop","storm",3,0.83],       // 伊安珊
  A022: ["flourish","orbit","bloom",5,1.03],  // 梦见月瑞希
  A023: ["raise","rise","hail",6,1.17],       // 茜特菈莉
  A024: ["turn","side","ward",6,0.96],        // 蓝砚
  A025: ["draw","reveal","arrows",3,0.87],    // 欧洛伦
  A026: ["turn","bounce","lattice",4,0.96],   // 希诺宁
  A027: ["step","chase","wings",4,0.88],      // 旅行者（火）
  A028: ["press","overhead","crater",2,0.88], // 卡齐娜
  A029: ["present","still","bloom",7,0.93],  // 艾梅莉埃
  A030: ["draw","side","bubbles",7,1.10],     // 希格雯
  A031: ["cross","overhead","slashes",2,0.88],// 千织
  A032: ["open","rise","wings",6,1.22],       // 闲云
  A033: ["brace","press","volley",3,1.10],    // 夏沃蕾
  A034: ["flourish","pullback","stage",5,1.20],// 芙宁娜
  A035: ["mark","still","lattice",2,0.82],    // 夏洛蒂
  A036: ["pour","press","wave",2,0.75],       // 旅行者（水）
  A037: ["flourish","slide","familiar",1,0.90],// 琳妮特
  A038: ["press","bounce","ward",3,0.84],     // 绮良良
  A039: ["unfold","orbit","bloom",3,0.89],    // 白术
  A040: ["fist","chase","claws",5,1.11],      // 迪希雅
  A041: ["unfold","still","wings",2,0.80],    // 米卡
  A042: ["toss","bounce","familiar",4,0.74],  // 瑶瑶
  A043: ["mark","overhead","prism",5,1.12],   // 珐露珊
  A044: ["gather","overhead","bloom",8,1.22], // 纳西妲
  A045: ["gather","still","moonRing",3,0.88], // 莱依拉
  A046: ["turn","orbit","wave",4,1.22],       // 妮露
  A047: ["brace","rise","ward",5,1.12],       // 坎蒂丝
  A048: ["press","overhead","bloom",5,0.82],  // 旅行者（草）
  A049: ["beckon","bounce","lantern",2,0.88], // 多莉
  A050: ["toss","side","bloom",4,0.76],       // 柯莱
  A051: ["draw","split","prism",3,0.96],      // 夜兰
  A052: ["flourish","orbit","storm",4,0.87],  // 久岐忍
  A053: ["unfold","drop","storm",3,1.24],     // 八重神子
  A054: ["point","rise","familiar",2,1.10],   // 申鹤
  A055: ["turn","pullback","stage",4,0.94],   // 云堇
  A056: ["draw","overhead","ward",3,0.89],    // 五郎
  A057: ["raise","side","ward",4,1.08],       // 托马
  A058: ["draw","bounce","hail",5,0.76],      // 埃洛伊
  A059: ["pour","orbit","wave",5,1.07],       // 珊瑚宫心海
  A060: ["open","reveal","storm",5,1.15],     // 九条裟罗
  A061: ["unsheathe","side","storm",4,0.89],  // 旅行者（雷）
  A062: ["vault","bounce","familiar",2,0.79], // 早柚
  A063: ["sheath","pullback","slashes",2,1.18],// 枫原万叶
  A064: ["raise","drop","hail",3,1.23],       // 罗莎莉亚
  A065: ["present","overhead","prism",7,1.13],// 阿贝多
  A066: ["raise","rise","meteor",1,1.16],     // 钟离
  A067: ["toss","bounce","ward",4,0.76],      // 迪奥娜
  A068: ["flourish","split","stage",6,1.17],  // 辛焱
  A069: ["thrust","chase","cyclone",3,1.05],  // 旅行者（风）
  A070: ["press","drop","crater",4,1.15],     // 旅行者（岩）
  A071: ["unfold","orbit","moonRing",5,1.11], // 莫娜
  A072: ["unfold","still","seal",3,0.75],     // 七七
  A073: ["raise","pullback","cyclone",4,1.09],// 琴
  A074: ["draw","orbit","cyclone",7,1.24],    // 温迪
  A075: ["draw","rise","fireworks",7,0.89],   // 安柏
  A076: ["open","bounce","bubbles",5,0.95],   // 芭芭拉
  A077: ["vault","drop","seal",1,1.16],       // 班尼特
  A078: ["brace","side","storm",5,1.17],      // 北斗
  A079: ["cross","chase","familiar",3,1.11], // 菲谢尔
  A080: ["turn","orbit","hail",4,0.85],       // 凯亚
  A081: ["raise","rise","lantern",4,1.13],    // 丽莎
  A082: ["toss","overhead","cyclone",5,1.02], // 砂糖
  A083: ["turn","side","wheel",4,1.12],       // 香菱
  A084: ["thrust","rise","rain",6,1.01],      // 行秋
  A085: ["raise","drop","rain",4,1.22]       // 重云
};

const SPECIAL_BURST_DIRECTION = {
  switchrail: ["cross","split","volley",6,0.93],
  lens: ["mark","overhead","prism",4,0.96],
  dropforge: ["vault","drop","crater",3,0.99]
};

const ALTERNATE_BURST_DIRECTION = {
  "10": {alternate: ["cross","orbit","wave",2,1.24]},
  "26": {primed: ["thrust","chase","column",5,0.88]}
};
