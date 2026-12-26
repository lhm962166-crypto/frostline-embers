"use strict";

function stanceSprite(colors, outfit, detail, attack, head, options = {}) {
  const [shadow, fabric, trim, light] = colors.split(" ").map(color => "#" + color);
  return {shadow, fabric, trim, light, outfit, detail, attack, head, ...options};
}

const STANCE_SPRITES = {
  "引蝶火枪": stanceSprite("392129 823338 f17662 ffe1a3", "coat", "butterfly", "thrust", 0.43),
  "燃芯连射": stanceSprite("652c37 c8493c ff934c fff2bc", "light", "fuse", "archer", 0.44),
  "幻帽巡场": stanceSprite("2b1f39 792d49 e76378 ffe3a9", "light", "cat", "contact", 0.45),
  "空中 · 左键砸落": stanceSprite("4e2624 b44636 eeae4d fff0ab", "light", "lion", "drop", 0.45, {flight: "tuck"}),
  "赤翼收割": stanceSprite("311c2c 753342 d73856 fff0e3", "coat", "wing", "reap", 0.41),
  "双水刃": stanceSprite("2a4059 5b8397 69ddfb def9ff", "light", "rainScarf", "dual", 0.42),
  "连续水刃": stanceSprite("394478 788cce a5ecff f3f6ff", "robe", "waveSleeves", "quick", 0.42),
  "鲨板冲浪": stanceSprite("263d69 397cbe 76e9ed fff1b3", "light", "shark", "bite", 0.45, {flight: "board"}),
  "短蓄花箭": stanceSprite("273748 42684f 7fca69 f6f1a0", "scout", "quiver", "archer", 0.46),
  "镜光协击": stanceSprite("1f414b 386d63 73d99e d9ffe1", "coat", "mirrors", "quick", 0.43),
  "测绘空间": stanceSprite("563d45 a36949 dfcd65 f5ffbf", "robe", "case", "heavy", 0.46),
  "钩索环射": stanceSprite("23374b 376d57 83ce49 efff9a", "scout", "grapple", "fire", 0.42, {flight: "sling"}),
  "影舞": stanceSprite("2c294b 4d496e 63be8f e9edaf", "coat", "veil", "kick", 0.49),
  "誓使雷爪": stanceSprite("332a56 604c95 c491ff ffe9a7", "light", "jackal", "claw", 0.48),
  "雷刀": stanceSprite("3d285f 693a93 d585fa f6d8ff", "robe", "backplate", "quick", 0.46),
  "剑枪夜巡": stanceSprite("232740 41577f 92b4f9 ffe0a6", "coat", "holster", "fire", 0.47),
  "穿影连射": stanceSprite("392d44 725139 e4af64 f6e1ff", "scout", "armwrap", "archer", 0.45),
  "追击 · 左键头槌": stanceSprite("61324f a94e75 f995ad ffe1a4", "light", "hornPads", "rush", 0.43),
  "空中 · 左键飞踢": stanceSprite("503054 964379 f27fc0 fff1b4", "light", "kiteBoots", "kick", 0.43, {flight: "tuck"}),
  "提灯枪式": stanceSprite("292c48 4e5377 b3a4df efffce", "coat", "lantern", "thrust", 0.44),
  "过载炉联动": stanceSprite("33315a 685ba2 c9a2ff e3fff2", "scout", "reactor", "cast", 0.45),
  "护卫岩铠": stanceSprite("514557 89858c d8b274 fff1da", "plate", "guard", "heavy", 0.47),
  "加长岩刃": stanceSprite("52404b a08b84 f0c26e fff6c9", "plate", "roseSteel", "heavy", 0.47),
  "鬼王岩棒": stanceSprite("4c2938 8b4644 e77845 ffe691", "plate", "rope", "heavy", 0.42),
  "碎晶斩": stanceSprite("46303a b07340 e4ba52 fff3bf", "dress", "crystal", "reap", 0.47),
  "月步浮光": stanceSprite("28434d 527e80 edc479 fffbd2", "robe", "moon", "quick", 0.46),
  "光刃计时": stanceSprite("293755 567bac 9de0ee e7ffff", "coat", "swordFins", "heavy", 0.42),
  "佩伊压力计": stanceSprite("37353f 575d68 79b7d2 fff1bf", "scout", "gauge", "heavy", 0.43),
  "深潜压力计": stanceSprite("26414e 4d7384 81d7e4 f5d191", "plate", "diver", "heavy", 0.43),
  "寒拳加速": stanceSprite("352938 704553 8fcde8 e3faff", "coat", "boxer", "claw", 0.42),
  "冰刃连斩": stanceSprite("312c59 594c9b a297ec dffaff", "coat", "iceTail", "dual", 0.45),
  "奇谋追刺": stanceSprite("334161 596fa1 93c3ed f3ebc5", "scout", "lanceVest", "thrust", 0.45),
  "悬浮炮台": stanceSprite("383047 6b607b b1a3c7 f6dda8", "dress", "deck", "command", 0.45, {flight: "deck"}),
  "风面 · 左键跃击": stanceSprite("1e3746 386e68 65eab7 fce9cb", "light", "yaksha", "drop", 0.43, {flight: "plunge"}),
  "悬风空行": stanceSprite("2e355f 555caa 72dfed e7ffe7", "robe", "jetCoat", "cast", 0.43, {flight: "float"}),
  "大剑突进": stanceSprite("3a3449 6b617e 93dcdf f6dd9c", "plate", "mantle", "heavy", 0.43),
  "风翎列装": stanceSprite("333968 676ab1 9bddec f3f0ff", "plate", "feathers", "quick", 0.44)
};

function stanceSpriteForPlayer(player) {
  const state = player.gallery;
  const form = state?.form || state?.formLanding?.form;
  return STANCE_SPRITES[form?.sprite] || null;
}
