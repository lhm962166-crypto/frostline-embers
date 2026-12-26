"use strict";

// Collision rectangles use percentage coordinates in each square scene illustration.
// They describe the footprints of the obstacles already painted into the artwork.
const REGION_SCENES = {
  mondstadt: {name: "蒙德", bossScene: 6, shopScene: 3, subtitle: "星落湖 · 清泉镇 · 千风神殿", scenes: [
    ["星落湖·湖畔石台", [[21,35,15,9],[66,64,14,10]]],
    ["风起地·古树原野", [[22,29,14,10],[62,62,11,11]]],
    ["清泉镇·风车村落", [[29,63,9,10],[63,31,6,9]]],
    ["蒙德城·礼拜堂", [[25,30,6,9],[71,62,6,8]]],
    ["千风神殿·石柱遗迹", [[31,34,11,7],[67,60,6,9]]],
    ["风龙废墟·古塔断桥", [[27,31,9,9],[60,60,9,10]]],
  ]},
  liyue: {name: "璃月", bossScene: 4, shopScene: 1, subtitle: "璃月港 · 轻策庄 · 层岩巨渊", scenes: [
    ["璃月港·灯火街巷", [[28,31,5,8],[61,62,14,10]]],
    ["望舒客栈·水泽石台", [[29,31,6,10],[65,57,10,11]]],
    ["轻策庄·梯田山间", [[28,31,10,11],[64,61,7,10]]],
    ["绝云间·云雾山台", [[29,36,9,13],[65,59,9,13]]],
    ["层岩巨渊·矿道平台", [[33,35,7,11],[61,59,10,13]]],
    ["沉玉谷·茶田水岸", [[28,39,10,12],[60,56,11,14]]],
  ]},
  inazuma: {name: "稻妻", bossScene: 4, shopScene: 2, subtitle: "离岛 · 鸣神大社 · 无想刃狭间", scenes: [
    ["离岛·月色码头", [[32,32,10,13],[61,56,9,12]]],
    ["稻妻城·樱花城郊", [[29,32,9,13],[62,54,9,14]]],
    ["镇守之森·月光神林", [[30,34,9,12],[63,56,8,12]]],
    ["鸣神大社·参道庭院", [[32,32,8,12],[63,58,10,11]]],
    ["无想刃狭间·雷电裂谷", [[30,32,7,11],[63,57,7,10]]],
    ["清籁岛·沉船滩涂", [[29,26,12,16],[62,55,9,11]]],
  ]},
  sumeru: {name: "须弥", bossScene: 6, shopScene: 3, subtitle: "道成林 · 阿陀河谷 · 赤王陵", scenes: [
    ["道成林·树上学城", [[33,27,7,14],[66,57,7,11]]],
    ["化城郭·巡林空地", [[30,35,9,10],[60,52,8,12]]],
    ["阿陀河谷·港湾市集", [[31,32,7,12],[63,55,9,11]]],
    ["桓那兰那·梦境花园", [[28,32,8,12],[62,57,9,11]]],
    ["阿如村·沙谷聚落", [[32,31,7,11],[61,56,10,12]]],
    ["赤王陵·砂岩古迹", [[33,29,5,13],[63,57,8,11]]],
  ]},
  fontaine: {name: "枫丹", bossScene: 6, shopScene: 1, subtitle: "枫丹廷 · 歌剧院 · 海底古堡", scenes: [
    ["枫丹廷·白石水庭", [[28,25,8,13],[63,59,10,10]]],
    ["欧庇克莱歌剧院·剧场", [[29,27,8,15],[63,60,10,10]]],
    ["白淞镇·洞内聚落", [[34,34,8,12],[61,53,8,14]]],
    ["自然哲学学院·水下遗址", [[32,32,7,12],[60,53,7,12]]],
    ["塞洛海原·珊瑚海蚀穴", [[31,30,8,13],[58,57,10,12]]],
    ["褪色古堡·蓝光厅堂", [[29,36,9,11],[65,53,6,14]]],
  ]},
  natlan: {name: "纳塔", bossScene: 6, shopScene: 3, subtitle: "坚岩隘谷 · 万火之瓯 · 熔流洞窟", scenes: [
    ["坚岩隘谷·峡谷栈道", [[34,30,5,14],[61,55,8,13]]],
    ["踞石山·崖壁聚落", [[29,28,8,15],[61,56,8,12]]],
    ["涌流地·温泉之乡", [[33,30,7,12],[61,55,8,12]]],
    ["万火之瓯·圣火竞技场", [[35,25,6,14],[61,51,6,14]]],
    ["硫晶支脉·晶岩峡谷", [[31,29,7,13],[62,56,8,12]]],
    ["分流识海·熔流洞窟", [[30,29,5,14],[62,56,7,12]]],
  ]},
  nodkrai: {name: "挪德卡莱", bossScene: 4, shopScene: 2, subtitle: "月下庭院 · 那夏镇 · 月矩力实验室", scenes: [
    ["月下庭院·荧光静林", [[31,30,7,16],[61,53,8,11]]],
    ["那夏镇·机械边地街市", [[32,31,8,12],[63,55,8,13]]],
    ["叮铃哐啷蛋卷工坊·工作区", [[25,31,8,17],[65,59,9,10]]],
    ["月矩力试验设计局·反应室", [[28,28,6,16],[66,59,8,12]]],
    ["望崖营壁·落月峡谷", [[34,30,8,12],[61,55,8,12]]],
    ["伊比尼伯龙之眼·观星遗迹", [[32,26,8,13],[62,56,9,13]]],
  ]},
  snezhnaya: {name: "至冬", bossScene: 2, shopScene: 1, subtitle: "古兽冰原 · 新基捷城 · 晶树溶洞", scenes: [
    ["古兽冰原·雪中边镇", [[32,34,7,10],[60,52,7,11]]],
    ["白桦雪葬地·冰封古城", [[28,27,6,15],[63,55,7,14]]],
    ["永凝冻土·燃烧炉心", [[30,32,6,12],[61,55,8,12]]],
    ["新基捷城市区·晶矿街区", [[31,31,7,13],[62,52,8,16]]],
    ["晶树溶洞·晶光净土", [[32,29,7,13],[62,55,7,12]]],
    ["特普洛绿洲·金色原野", [[32,34,8,11],[60,58,9,11]]],
  ]},
};

// The physical approaches follow the material already visible in each image.
const REGION_PASSAGE_MATERIALS = {
  mondstadt: ["wood", "earth", "cobble", "marble", "ruin", "ruin"],
  liyue: ["wood", "stone", "earth", "stone", "wood", "wood"],
  inazuma: ["wood", "earth", "shrine", "shrine", "ruin", "wood"],
  sumeru: ["sandstone", "earth", "wood", "earth", "sand", "sandstone"],
  fontaine: ["marble", "marble", "wood", "waterstone", "sand", "waterstone"],
  natlan: ["wood", "terracotta", "wood", "terracotta", "terracotta", "obsidian"],
  nodkrai: ["moonstone", "metal", "metal", "metal", "ruin", "moonstone"],
  snezhnaya: ["snow", "frost", "metal", "crystal", "crystal", "earth"],
};

function sceneLayoutKey(regionId, number) {
  return `${regionId}-${String(number).padStart(2, "0")}`;
}

function regionScenes(regionId) {
  const region = REGION_SCENES[regionId];
  return region.scenes.map(([name, obstacles], index) => {
    const number = index + 1;
    const filename = `${region.name}-${String(number).padStart(2, "0")}.png`;
    return {name, number, layout: sceneLayoutKey(regionId, number), obstacles,
      passageMaterial: REGION_PASSAGE_MATERIALS[regionId][index],
      image: `八地区像素场景设计/独立场景/${filename}?v=hd48`};
  });
}

function makeSceneLayout(scene, field) {
  const cover = scene.obstacles.map(([x, y, w, h]) => ({
    x: x * field.width / 100, y: y * field.height / 100,
    w: w * field.width / 100, h: h * field.height / 100,
    painted: true,
  }));
  // The decorative edges are outside the fighting area. Openings at the
  // middle of each edge align with the room's existing door system.
  const boundary = [
    {x: 52, y: 86, w: 322, h: 30}, {x: 586, y: 86, w: 322, h: 30},
    {x: 52, y: 116, w: 35, h: 123}, {x: 873, y: 116, w: 35, h: 123},
    {x: 52, y: 365, w: 35, h: 116}, {x: 873, y: 365, w: 35, h: 116},
    {x: 52, y: 481, w: 322, h: 37}, {x: 586, y: 481, w: 322, h: 37},
  ].map(rect => ({...rect, painted: true, boundary: true}));
  return {scene, cover: [...cover, ...boundary], terrain: terrainForScene(scene.layout)};
}
