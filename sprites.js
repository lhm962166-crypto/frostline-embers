"use strict";

const PIXEL_PALETTE = {
  k: "#171322", d: "#302b40", s: "#4b4a68", t: "#686e90", m: "#8c9eb9",
  W: "#fff0d4", w: "#c8d6d8", o: "#a44737", r: "#da6744", R: "#ff9261",
  y: "#d98b42", Y: "#ffd589", h: "#7f4a3e", a: "#6f3c53", A: "#ad6671",
  b: "#304666", B: "#4b7195", c: "#62a9c5", C: "#9ee9e8", i: "#d2ffff",
  g: "#415c55", G: "#6a9d78", l: "#9ad797", L: "#cbf4b4",
  p: "#685489", P: "#a688c8", v: "#e4afdc"
};

// Each character represents one logical pixel. Dots are transparent.
const PIXEL_ACTORS = {
  player: [
    ".......kkk.........",
    ".....kkyyykk.......",
    "....kyYYYYyyk......",
    "...kyYWWYYYYyk.....",
    "...kyYYYYYyyykk....",
    "..kyyyyhyyyyyyyk...",
    "..kYYykddddkyYYk...",
    "..kkykdCCCCdkykk...",
    "...kkdCWiCCdk......",
    "...kdCCCCCCdk......",
    "...kkddddddkk......",
    "....khWYYhkk.......",
    "...kCccBccCk.......",
    "..kccBCcBcccck.....",
    "..kcbYYyYyBcck.....",
    "..kbyYYYYybBkk.....",
    "...kyYYhyYk........",
    "...kyyWYYyk........",
    "...kkhyhhkk........",
    "....kddkdk.........",
    "....kk.kdk.........",
    ".......kkk........."
  ],
  crawler: [
    "...................",
    "......kkkkkk.......",
    "....kkcCCCCCkk.....",
    "...kcCCiCwBCCBk....",
    "...kCiCCCBcCCBk....",
    ".kkbccCBcCCCBbkk...",
    "kBkkCCcccCBbkkBkk..",
    "kbkbddbbbdkbkbBBk..",
    "kbbkCkdbkCkk.bbBk..",
    ".kkkdkkkdkk...kkk..",
    "....kkkdk..........",
    "...kkB..kBkk.......",
    "...kk....kkk......."
  ],
  turret: [
    "........k.........",
    ".......kvk........",
    ".......ksk........",
    "....kkkskskkk.....",
    "...kPwwPPPppsk....",
    "..kPwwPPPPPpssk...",
    "..kPvvPPPPpsssk...",
    "..kPvkddddkpssk...",
    "..kPkdviPPdkpsk...",
    "..kPkdvPvPdkpsk...",
    "..kPPkddddkpssk...",
    "...kPppssssssk....",
    "....kksddkkk......",
    "...kPBdddBBPk.....",
    "...kssBddBssk.....",
    "..kkddkkkddkkk....",
    "..kkkk...kkkkk...."
  ],
  skater: [
    "....kk....kk.......",
    "...kCBk..kCBk......",
    "...kCiBkkCiBk......",
    "....kCCCCCBBk......",
    "...kcCiiCCCBBkk....",
    "..kcCdCkCBcBcbkk...",
    "..kcCkkicCcBBccBk..",
    "..kccCwccCBbccBBk..",
    "...kbCwCccBcBBcbk..",
    "....kkcccCCcBwbbkk.",
    "...kBkkbbbbbBbbkBk.",
    "..kCk..kbkkkkbkkCk.",
    "..kk...kk....kkkk.."
  ],
  shield: [
    "......kkkkkk.......",
    ".....kyYYYhYk......",
    "....kyWYYYYyhk.....",
    "....kYYYhYYyhk.....",
    "...krykyykkohk.....",
    "...krkWWWddkhk.....",
    "....kkWYddkkk......",
    "...kdykddkk........",
    "..kdYYryyoykkk.....",
    "..kdyrhhrykhYykk...",
    "..kdYyrhrykyYYhYk..",
    "...kyyrrykYhYYyhkk.",
    "...kyhyyykYyYhyhkk.",
    "....khdddkYyiyyhkk.",
    "....kddkkkYyYkkhk..",
    "...kdddkkkYyyhhk...",
    "...kkkk..kYYhhk....",
    "..........kkkk....."
  ],
  repair: [
    ".......kk..........",
    "......klLk.........",
    ".....kkGk..........",
    "...k..kGk...kk.....",
    "..kWwkkGk.kkWwk....",
    ".kiWCklLGkWCwkk....",
    ".kiWWklLLkkWWk.....",
    "..kWkkLGLGkWk......",
    "...kkgkLLGkk.......",
    "....kgLkLgk........",
    "....kLGkGLk........",
    ".....kgLgk.........",
    "......kkk..........",
    ".......g..........."
  ],
  lobber: [
    "........kkk........",
    ".......krYkk.......",
    ".......kyhkk.......",
    ".....kkkyrkkk......",
    "....khRrYYoorhk....",
    "...khRRrYYrrrhhk...",
    "..khRoRRrYrrrohhk..",
    "..khRrdkkkkroohhk..",
    "..khRkWWYYrkohhhk..",
    "..khRkYYRrokohhhk..",
    "..khRkoYrorkohhhk..",
    "...khhkkkkkhhhhk...",
    "...khhoyyyohhhdk...",
    "....khdhdhdhddk....",
    "...kddk...kdddk....",
    "...kkkk...kkkkk...."
  ],
  weeklyGuardian: [
    "..........kkkkkkk..........",
    ".........kCCCCCBkk.........",
    "......kkkCWiCCcBCBkk.......",
    ".....kBCCiCCCCCcCCCBk......",
    "....kBCCwCBBBBBccCCCBk.....",
    "...kBCCCBkdddddkBCCCBk.....",
    "...kBCCBkdiiCCidkBCCBkk....",
    "..kBCCBkdCCiiCCidkBCCBkk...",
    "..kBCCBkdCiCCCiidkBCCBkk...",
    "..kBccBkdiiCCCiidkBccBkk...",
    "..kBccBkdddddddddkBccBkk...",
    "..kBBccBBcCCCccBBBccBBkk...",
    ".kkBBcCCCcCCCcCCCCccBBkk...",
    "kCBkBBBBBBBBBBBBBBBBkBCkk..",
    "kCCBkkBBBCCCCCBBBkkBCCCkk..",
    "kCCBkdkkBCCCCCBkkdkBCCBkk..",
    "kCBkdddkkBccCBkkdddkkBBkk..",
    ".kkkdBBkddkkkddkBBdkkkkk...",
    "....kBBkdBBBBBdkBBkk.......",
    "....kBBkkBBBBBkkBBkk.......",
    "....kkkkkkkkkkkkkkkk.......",
    "...kdtdkdtdkdtdkdtdk.......",
    "...kkkkkkkkkkkkkkkkk......."
  ],
  weeklySentinel: [
    "...........kkk.............",
    ".......kkkkyykkkkk.........",
    "......kYYyYYYYyYyhkk.......",
    ".....kYYWYYYYYYYYyhk.......",
    "....kYYWYYyyYyyyyyhk.......",
    "...kyYYYYikkkkkkYyykk......",
    "...kyYYkkdrrrrdkkyyhkk.....",
    "..hkyYkdRYYWWRrdkyyhkk.....",
    "..hkyYkdYYWWYRrdkyyhkk.....",
    "...kyYkdRYRYRrrdkyyhkk.....",
    "...kyYYkkkrrrrkkkyyhhk.....",
    "...kyYYYYhkkkkYYyyhhkk.....",
    "..khyYyyYYyyyyyyhhddkk.....",
    ".khkkrrYYrrYYrryykkhhkk....",
    "khYYkkrrkkrrkkrrkkhYYhkk...",
    "khYWWkkkddddddkkkhWWYhkk...",
    "khyYYkddhddddhdkkhYYyhkk...",
    "khhyykdhkhhkhhdkkhyyhhkk...",
    ".khhhkkhkdhkdhkkkhhhhkk....",
    "..kkkhkhkdhdhkkkhhkkkk.....",
    ".....kdkkkkkkkddkk.........",
    "....kddhhkkhhdddkk.........",
    "....kkkkkk.kkkkkkk........."
  ]
};

function createPixelActor(rows) {
  const sprite = document.createElement("canvas");
  sprite.width = Math.max(...rows.map(row => row.length));
  sprite.height = rows.length;
  const ctx = sprite.getContext("2d");
  rows.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      const color = PIXEL_PALETTE[symbol];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    });
  });
  return sprite;
}

const ACTOR_IMAGES = Object.fromEntries(Object.entries(PIXEL_ACTORS).map(([id, rows]) => [id, createPixelActor(rows)]));

function makeCrewActor(role) {
  const canvas = document.createElement("canvas");
  canvas.width = 22;
  canvas.height = 24;
  const ctx = canvas.getContext("2d");
  const [shade, color, light] = role.colors;
  const ink = "#191522";
  const visor = ["#bdedec", "#efcb9f", "#b6cedc", "#daa8ad"][role.portrait % 4];
  const rect = (x, y, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  };

  // Feet, coat and distinct silhouettes at the shoulders.
  rect(6, 20, 5, 4, ink);
  rect(12, 20, 5, 4, ink);
  rect(7, 20, 3, 3, "#484154");
  rect(13, 20, 3, 3, "#484154");
  rect(5, 13, 13, 9, ink);
  rect(4, 15, 15, 5, ink);
  rect(6, 14, 11, 7, shade);
  rect(5, 16, 3, 3, color);
  rect(16, 16, 2, 3, light);
  rect(8, 15, 7, 2, color);
  rect(8, 18, 7, 2, "#382d3d");
  rect(11, 18, 2, 2, light);
  if (role.group === "forge") {
    rect(3, 13, 5, 4, ink);
    rect(4, 13, 3, 3, "#a09692");
  } else if (role.group === "grove" || role.group === "frost") {
    rect(4, 17, 3, 5, ink);
    rect(5, 17, 2, 4, color);
  }

  // Face stays readable when the sprite is drawn at combat size.
  rect(7, 3, 9, 12, ink);
  rect(5, 5, 13, 8, ink);
  rect(6, 6, 11, 6, color);
  rect(8, 4, 7, 3, color);
  rect(8, 4, 4, 1, light);
  rect(8, 8, 8, 5, "#362d42");
  rect(10, 8, 5, 4, visor);
  rect(13, 9, 1, 2, ink);
  rect(10, 9, 1, 1, light);
  switch (role.outfit) {
    case "visor":
      rect(6, 7, 12, 2, ink);
      rect(9, 7, 8, 1, light);
      break;
    case "hood":
      rect(5, 5, 3, 11, shade);
      rect(6, 5, 2, 7, color);
      rect(7, 3, 8, 2, light);
      break;
    case "horns":
      for (const x of [5, 16]) {
        rect(x, 2, 3, 5, ink);
        rect(x + 1, 1, 1, 5, light);
      }
      break;
    case "mask":
      rect(8, 10, 9, 4, ink);
      rect(10, 11, 6, 2, shade);
      rect(13, 11, 1, 2, light);
      break;
    case "scarf":
      rect(7, 12, 10, 3, color);
      rect(4, 13, 5, 2, light);
      rect(4, 15, 2, 4, color);
      break;
    case "crest":
      rect(9, 1, 5, 4, ink);
      rect(10, 0, 3, 4, color);
      rect(11, 0, 2, 2, light);
      break;
    case "helm":
      rect(4, 6, 4, 6, ink);
      rect(15, 5, 4, 6, ink);
      rect(5, 7, 2, 4, light);
      rect(17, 6, 1, 4, color);
      break;
    case "cap":
      rect(6, 3, 10, 4, shade);
      rect(5, 6, 14, 2, ink);
      rect(7, 4, 7, 1, light);
      break;
  }
  return canvas;
}

for (const role of Object.values(CREW)) ACTOR_IMAGES[role.id] = makeCrewActor(role);
