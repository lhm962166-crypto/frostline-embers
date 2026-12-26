"use strict";

// Set names identify the collection. All benefits below are designed for Frostline's
// real-time encounters, limited health bars, companions and dodge-based combat.
const RELIC_SLOTS = ["flower","feather","hourglass","cup","crown"];
const RELIC_SLOT_LABEL = {flower:"花",feather:"羽",hourglass:"沙",cup:"杯",crown:"冠"};
const RELIC_STAT_LABEL = {
  hp:"生命上限",armor:"护甲上限",power:"伤害",normal:"普攻伤害",charged:"重击伤害",
  skill:"战技伤害",burst:"大招伤害",plunge:"下落攻击",physical:"物理伤害",
  crit:"暴击率",critDamage:"暴击伤害",recharge:"充能效率",mastery:"反应伤害",
  defense:"减伤",heal:"治疗效果",shield:"护盾强度",move:"移速",dash:"闪避恢复",
  haste:"战技恢复",fire:"火伤害",water:"水伤害",ice:"冰伤害",
  lightning:"雷伤害",wind:"风伤害",stone:"岩伤害",grass:"草伤害"
};
const RELIC_REGION_NAMES = {mondstadt:"蒙德",liyue:"璃月",inazuma:"稻妻",sumeru:"须弥",
  fontaine:"枫丹",natlan:"纳塔",nodkrai:"挪德卡莱",snezhnaya:"至冬"};
const RELIC_EVENT_LABEL = {
  hit:"命中敌人",reaction:"触发元素反应",kill:"击败敌人",hurt:"受到攻击",dodge:"成功闪避攻击",
  dash:"闪避动作",heal:"实际治疗",partnerCast:"伙伴施法",clear:"清理房间",pickup:"拾取战利品",
  cast:"释放技能",shield:"获得伙伴护盾"
};
const RELIC_CONDITION_LABEL = {
  always:"",normal:"普攻",charged:"重击",skill:"战技",burst:"大招",plunge:"下落攻击",
  physical:"物理攻击",fire:"火元素",water:"水元素",ice:"冰元素",lightning:"雷元素",
  wind:"风元素",stone:"岩元素",grass:"草元素",critical:"暴击",exposed:"敌人露出破绽",
  lowHp:"生命低于45%",highHp:"生命高于75%",highEnemy:"敌人生命高于60%",
  shielded:"自身有护甲或护盾",frozen:"敌人冻结",far:"远程命中",near:"近身命中",
  freeze:"冻结",shock:"感电",overload:"超载",shatter:"碎冰",melt:"融化",burn:"燃烧",
  swirl:"扩散",quicken:"激化",partner:"与伙伴同行",lowEnergy:"武器能量低于35%",
  different:"主角与伙伴元素不同",form:"角色处于强化形态",fullCharge:"大招充能达到80%",
  many:"场中至少3名敌人",boss:"命中首领"
};

// [event, conditions, effect, amount, duration, cooldown, optional stat].
// Each set has a distinct combat event/condition/reward combination.
const RELIC_SET_ROWS = [
  ["adventurer","冒险家",3,"mondstadt","hp",5,["clear",["always"],"heal",4,0,0]],
  ["lucky","幸运儿",3,"liyue","armor",6,["pickup",["always"],"heal",2,0,5]],
  ["medic","游医",3,"mondstadt","heal",6,["hit",["burst"],"heal",5,0,12]],
  ["sojourner","行者之心",4,"mondstadt","charged",6,["hit",["charged","far"],"buff",10,4,7,"crit"]],
  ["brave","勇士之心",4,"mondstadt","power",5,["hit",["highEnemy"],"buff",10,4,8,"normal"]],
  ["guardian","守护之心",4,"liyue","defense",5,["hurt",["partner"],"shield",6,5,12]],
  ["miracle","奇迹",4,"mondstadt","defense",4,["hurt",["lowHp"],"buff",12,5,14,"defense"]],
  ["berserker","战狂",4,"mondstadt","crit",5,["hit",["lowHp"],"buff",11,4,8,"critDamage"]],
  ["martial","武人",4,"liyue","normal",6,["hit",["skill"],"buff",10,5,8,"charged"]],
  ["instructor","教官",4,"mondstadt","mastery",7,["reaction",["always"],"teamBuff",10,6,9,"mastery"]],
  ["gambler","赌徒",4,"liyue","skill",6,["kill",["always"],"cooldown",1.8,0,15]],
  ["exile","流放者",4,"mondstadt","recharge",6,["hit",["burst"],"teamCharge",7,0,12]],
  ["scholar","学士",4,"sumeru","recharge",7,["pickup",["lowEnergy"],"energy",5,0,7]],
  ["ward-fire","祭火之人",4,"liyue","defense",2,["hurt",["fire"],"shield",7,4,14]],
  ["ward-water","祭水之人",4,"fontaine","defense",2,["hurt",["water"],"energy",8,0,14]],
  ["ward-lightning","祭雷之人",4,"inazuma","defense",2,["hurt",["lightning"],"charge",7,0,14]],
  ["ward-ice","祭冰之人",4,"snezhnaya","defense",2,["hurt",["ice"],"buff",12,5,14,"move"]],
  ["gladiator","角斗士的终幕礼",5,"mondstadt","normal",8,["hit",["normal","near"],"buff",12,4,7,"physical"]],
  ["wanderer","流浪大地的乐团",5,"mondstadt","mastery",8,["hit",["charged","far"],"pulse",11,0,8]],
  ["blizzard","冰风迷途的勇士",5,"snezhnaya","ice",8,["hit",["frozen"],"buff",12,4,6,"crit"]],
  ["thundersoother","平息鸣雷的尊者",5,"mondstadt","lightning",7,["hurt",["lightning"],"buff",14,6,10,"lightning"]],
  ["lavawalker","渡过烈火的贤人",5,"liyue","fire",7,["hurt",["fire"],"buff",14,6,10,"fire"]],
  ["maiden","被怜爱的少女",5,"mondstadt","heal",9,["heal",["lowHp"],"shield",8,5,12]],
  ["viridescent","翠绿之影",5,"mondstadt","wind",8,["reaction",["swirl"],"pulse",13,0,7]],
  ["thundering","如雷的盛怒",5,"mondstadt","lightning",8,["reaction",["shock"],"cooldown",1.2,0,6]],
  ["flame","炽烈的炎之魔女",5,"liyue","fire",8,["reaction",["overload"],"pulse",15,0,7]],
  ["noblesse","昔日宗室之仪",5,"liyue","burst",8,["hit",["burst"],"teamBuff",12,6,12,"power"]],
  ["bloodstained","染血的骑士道",5,"liyue","physical",8,["kill",["charged"],"energy",9,0,7]],
  ["petra","悠古的磐岩",5,"liyue","stone",8,["hit",["stone","shielded"],"teamBuff",10,5,9,"defense"]],
  ["bolide","逆飞的流星",5,"liyue","shield",9,["hit",["shielded","charged"],"buff",14,4,7,"charged"]],
  ["depth","沉沦之心",5,"fontaine","water",8,["hit",["skill"],"buff",11,6,8,"normal"]],
  ["tenacity","千岩牢固",5,"liyue","hp",8,["partnerCast",["partner"],"shield",8,5,12]],
  ["pale","苍白之火",5,"liyue","physical",9,["hit",["physical","exposed"],"pulse",12,0,6]],
  ["shimenawa","追忆之注连",5,"inazuma","charged",8,["cast",["skill"],"sacrifice",16,5,12,"normal"]],
  ["emblem","绝缘之旗印",5,"inazuma","recharge",9,["hit",["burst","boss"],"charge",8,0,12]],
  ["husk","华馆梦醒形骸记",5,"inazuma","armor",8,["hit",["stone","near"],"buff",12,5,7,"defense"]],
  ["clam","海染砗磲",5,"inazuma","heal",8,["heal",["partner"],"pulse",12,0,10]],
  ["vermillion","辰砂往生录",5,"liyue","power",7,["hurt",["lowHp"],"buff",14,6,10,"burst"]],
  ["echoes","来歆余响",5,"liyue","normal",8,["hit",["normal","critical"],"pulse",10,0,6]],
  ["deepwood","深林的记忆",5,"sumeru","grass",8,["hit",["grass","skill"],"teamBuff",11,5,8,"mastery"]],
  ["gilded","饰金之梦",5,"sumeru","mastery",9,["reaction",["different"],"teamBuff",12,6,10,"power"]],
  ["desert","沙上楼阁史话",5,"sumeru","wind",8,["hit",["charged"],"buff",14,5,8,"move"]],
  ["paradise","乐园遗落之花",5,"sumeru","mastery",8,["reaction",["many"],"pulse",15,0,8]],
  ["nymph","水仙之梦",5,"fontaine","water",8,["hit",["water","critical"],"buff",12,5,8,"skill"]],
  ["vourukasha","花海甘露之光",5,"sumeru","hp",9,["hurt",["always"],"buff",13,5,9,"skill"]],
  ["hunter","逐影猎人",5,"fontaine","crit",7,["heal",["always"],"buff",11,5,8,"normal"]],
  ["troupe","黄金剧团",5,"fontaine","skill",8,["partnerCast",["partner"],"buff",14,5,8,"skill"]],
  ["song","昔时之歌",5,"fontaine","heal",9,["heal",["highHp"],"teamCharge",7,0,11]],
  ["whisper","回声之林夜话",5,"fontaine","stone",8,["shield",["partner"],"buff",14,6,9,"stone"]],
  ["harmonic","谐律异想断章",5,"fontaine","power",7,["hit",["lowHp","skill"],"heal",5,0,10]],
  ["reverie","未竟的遐思",5,"sumeru","fire",8,["reaction",["burn"],"buff",15,6,8,"power"]],
  ["scroll","烬城勇者绘卷",5,"natlan","recharge",8,["reaction",["partner"],"teamCharge",7,0,9]],
  ["obsidian","黑曜秘典",5,"natlan","crit",7,["hit",["form"],"buff",14,5,7,"critDamage"]],
  ["oath","长夜之誓",5,"natlan","plunge",9,["hit",["plunge"],"pulse",16,0,8]],
  ["gallery","深廊终曲",5,"snezhnaya","ice",8,["hit",["burst","lowEnergy"],"energy",10,0,11]],
  ["sky","穹境示现之夜",5,"nodkrai","mastery",9,["reaction",["fullCharge"],"buff",14,4,8,"crit"]],
  ["moonweaver","纺月的夜歌",5,"nodkrai","recharge",9,["partnerCast",["different"],"teamBuff",12,6,10,"mastery"]],
  ["dawn","晨星与月的晓歌",5,"nodkrai","mastery",8,["reaction",["partner"],"pulse",12,0,8]],
  ["windday","风起之日",5,"mondstadt","move",5,["dodge",["always"],"buff",16,4,8,"power"]],
  ["heavens","天之美赐",5,"nodkrai","recharge",8,["partnerCast",["skill"],"teamBuff",13,5,10,"skill"]],
  ["shadow","影中沉凝的幻灭",5,"snezhnaya","ice",8,["reaction",["shatter"],"pulse",16,0,7]],
  ["scarlet","血红之证",5,"snezhnaya","wind",8,["reaction",["swirl"],"buff",14,5,8,"critDamage"]],
  ["forgeheart","炉火融炼之心",5,"snezhnaya","fire",8,["reaction",["melt"],"teamBuff",14,5,10,"fire"]],
  ["legacy","肇史之遗",5,"snezhnaya","ice",8,["hit",["ice","exposed"],"charge",7,0,8]],
  ["skyward","遥天奉翠华引",5,"liyue","burst",8,["cast",["burst"],"buff",12,6,12,"skill"]]
];

const RELIC_SETS = RELIC_SET_ROWS.map(([id,name,rarity,region,stat,value,rule],index)=>({
  id,name,rarity,region,stat,value,rule,
  slots:id.startsWith("ward-")?["crown"]:RELIC_SLOTS,
  hue:(index*47+13)%360,index
}));
const RELIC_BY_ID = new Map(RELIC_SETS.map(set=>[set.id,set]));
const RELIC_PIECE_TYPES = RELIC_SETS.flatMap(set=>set.slots.map(slot=>({set:set.id,slot,key:set.id+"/"+slot})));
const RELIC_MAIN_STATS = {
  flower:["hp"],feather:["power"],hourglass:["recharge","haste","dash","power","armor"],
  cup:["fire","water","ice","lightning","wind","stone","grass","physical","mastery","defense"],
  crown:["crit","critDamage","heal","shield","skill","burst"]
};
const RELIC_SUB_STATS = ["hp","armor","power","crit","critDamage","recharge","mastery","defense","move","heal","shield","haste"];
const RELIC_RARITY_COLORS = {3:"#8dbdff",4:"#d09bff",5:"#ffc96f"};

function relicRuleText(set) {
  const [event,conditions,type,amount,duration,cooldown,stat]=set.rule;
  const condition=conditions.map(key=>RELIC_CONDITION_LABEL[key]).filter(Boolean).join("、");
  const actions={buff:`${RELIC_STAT_LABEL[stat]} +${amount}% 持续 ${duration} 秒`,
    teamBuff:`全队${RELIC_STAT_LABEL[stat]} +${amount}% 持续 ${duration} 秒`,
    shield:`获得 ${amount} 点临时护盾（${duration} 秒）`,heal:`恢复 ${amount} 点生命`,
    energy:`回复 ${amount} 点武器能量`,charge:`回复 ${amount} 点大招充能`,
    teamCharge:`主角和伙伴各回复 ${amount} 点大招充能`,pulse:`附近最多2个敌人受到 ${amount} 点追加伤害`,
    cooldown:`战技剩余冷却减少 ${amount} 秒`,
    sacrifice:`消耗6点武器能量，${RELIC_STAT_LABEL[stat]} +${amount}% 持续 ${duration} 秒`};
  return RELIC_EVENT_LABEL[event]+(condition?"（"+condition+"）":"")+"时，"+actions[type]+
    (cooldown?"。每 "+cooldown+" 秒至多一次。":"。");
}
