"use strict";

// Signature combat feel & visual trail styles for all 35 sword, greatsword, polearm, and bow protagonists.
// Together with CATALYST_GESTURES (11 catalysts), all 46 playable characters have distinct attack profiles.
const CHARACTER_COMBAT_STYLES = {
  // Swords (8)
  "11": {name: "shunsuiken", trail: "crescent", arcScale: 1.28, lunge: 4, windupScale: 0.88, echoRing: false}, // 神里绫人
  "15": {name: "mirrorEdge", trail: "twin",     arcScale: 1.05, lunge: 5, windupScale: 0.90, echoRing: true},  // 艾尔海森
  "20": {name: "stiletto",   trail: "iaijutsu", arcScale: 1.15, lunge: 8, windupScale: 0.82, echoRing: true},  // 刻晴
  "23": {name: "duelist",    trail: "pierce",   arcScale: 0.92, lunge: 7, windupScale: 0.84, echoRing: false}, // 克洛琳德
  "32": {name: "starEdge",   trail: "starlight",arcScale: 1.18, lunge: 4, windupScale: 0.92, echoRing: true},  // 兹白
  "34": {name: "kamisato",   trail: "frost",    arcScale: 1.12, lunge: 6, windupScale: 0.85, echoRing: true},  // 神里绫华
  "38": {name: "voidCut",    trail: "crescent", arcScale: 1.22, lunge: 6, windupScale: 0.86, echoRing: true},  // 丝柯克
  "46": {name: "galeBlade",  trail: "gale",     arcScale: 1.14, lunge: 6, windupScale: 0.87, echoRing: false}, // 薇斯纳
  // Greatswords (13)
  "01": {name: "phoenix",    trail: "flame",    arcScale: 1.26, lunge: 5, windupScale: 1.10, echoRing: true},  // 迪卢克
  "07": {name: "wushou",     trail: "volcanic", arcScale: 1.15, lunge: 7, windupScale: 1.02, echoRing: true},  // 嘉明
  "09": {name: "sunburst",   trail: "flame",    arcScale: 1.32, lunge: 6, windupScale: 1.08, echoRing: true},  // 玛薇卡
  "16": {name: "mehrak",     trail: "starlight",arcScale: 1.20, lunge: 3, windupScale: 1.00, echoRing: true},  // 卡维
  "17": {name: "hookSwing",  trail: "gale",     arcScale: 1.16, lunge: 6, windupScale: 0.94, echoRing: false}, // 基尼奇
  "19": {name: "lupical",    trail: "spark",    arcScale: 1.24, lunge: 6, windupScale: 1.08, echoRing: true},  // 雷泽
  "28": {name: "sweeping",   trail: "heavy",    arcScale: 1.36, lunge: 3, windupScale: 1.12, echoRing: true},  // 诺艾尔
  "30": {name: "arataki",    trail: "heavy",    arcScale: 1.30, lunge: 5, windupScale: 1.12, echoRing: true},  // 荒泷一斗
  "31": {name: "roseCannon", trail: "heavy",    arcScale: 1.22, lunge: 4, windupScale: 1.06, echoRing: true},  // 娜维娅
  "35": {name: "glacial",    trail: "frost",    arcScale: 1.25, lunge: 5, windupScale: 1.00, echoRing: true},  // 优菈
  "36": {name: "persPressure",trail: "frost",   arcScale: 1.10, lunge: 5, windupScale: 0.96, echoRing: true},  // 菲米尼
  "40": {name: "clockwork",  trail: "heavy",    arcScale: 1.28, lunge: 4, windupScale: 1.08, echoRing: true},  // 桑多涅
  "45": {name: "boreas",     trail: "gale",     arcScale: 1.34, lunge: 6, windupScale: 1.10, echoRing: true},  // 法尔伽
  // Polearms (7)
  "03": {name: "bloodBloom", trail: "flame",    arcScale: 1.10, lunge: 9, windupScale: 0.86, echoRing: true},  // 胡桃
  "08": {name: "cinderScythe",trail: "flame",   arcScale: 1.30, lunge: 7, windupScale: 0.92, echoRing: true},  // 阿蕾奇诺
  "21": {name: "jackal",     trail: "spark",    arcScale: 1.18, lunge: 8, windupScale: 0.88, echoRing: true},  // 赛诺
  "22": {name: "musou",      trail: "iaijutsu", arcScale: 1.34, lunge: 7, windupScale: 0.90, echoRing: true},  // 雷电将军
  "26": {name: "lampLance",  trail: "spark",    arcScale: 1.15, lunge: 7, windupScale: 0.90, echoRing: false}, // 菲林斯
  "39": {name: "frostSpear", trail: "frost",    arcScale: 1.14, lunge: 8, windupScale: 0.88, echoRing: true},  // 洛恩
  "41": {name: "yaksha",     trail: "gale",     arcScale: 1.26, lunge: 9, windupScale: 0.84, echoRing: true},  // 魈
  // Bows (7)
  "05": {name: "firework",   trail: "flame",    arcScale: 1.00, lunge: 2, windupScale: 0.82, echoRing: false}, // 宵宫
  "06": {name: "grinn",      trail: "flame",    arcScale: 1.05, lunge: 2, windupScale: 0.92, echoRing: true},  // 林尼
  "10": {name: "riptide",    trail: "crescent", arcScale: 1.10, lunge: 4, windupScale: 0.86, echoRing: false}, // 达达利亚
  "14": {name: "wreath",     trail: "gale",     arcScale: 1.00, lunge: 2, windupScale: 0.88, echoRing: true},  // 提纳里
  "24": {name: "shadowShot", trail: "spark",    arcScale: 1.05, lunge: 3, windupScale: 0.84, echoRing: true},  // 赛索斯
  "33": {name: "frostbloom", trail: "frost",    arcScale: 1.08, lunge: 2, windupScale: 0.95, echoRing: true},  // 甘雨
  "43": {name: "skyRound",   trail: "gale",     arcScale: 1.12, lunge: 4, windupScale: 0.86, echoRing: true}   // 恰斯卡
};

function characterCombatStyle(player) {
  return CHARACTER_COMBAT_STYLES[player?.appearance?.slice(0, 2)] || null;
}

const CATALYST_GESTURES = {
  "02": {normal: ["bombToss", "bombToss", "bombLob"], charged: "bombLob", skill: "bombLob", burst: "fireworks"},
  "04": {normal: ["fireSeal", "fireSeal", "sealStamp"], charged: "sealStamp", skill: "sealStamp", burst: "fireworks"},
  "12": {normal: ["waterPush", "waterPush", "waterColumn"], charged: "waterBeam", skill: "waterColumn", burst: "waterColumn"},
  "13": {normal: ["waterToss", "waterToss", "waterLob"], charged: "waterLob", skill: "waterToss", burst: "waterLob"},
  "18": {normal: ["kick", "kick", "roundKick"], charged: "roundKick", skill: "kick", burst: "sandSweep"},
  "25": {normal: ["punch", "headbutt", "roundKick"], charged: "headbutt", skill: "headbutt", burst: "stomp"},
  "27": {normal: ["experiment", "experiment", "experimentPulse"], charged: "experimentPulse",
    skill: "experiment", burst: "experimentPulse"},
  "29": {normal: ["gemPair", "gemPair"], charged: "gemThrow", skill: "gemWall", burst: "gemPair"},
  "37": {normal: ["punch", "punch", "frostFist"], charged: "uppercut", skill: "punch", burst: "frostFist"},
  "42": {normal: ["punch", "roundKick", "windPalm"], charged: "roundKick", skill: "punch", burst: "roundKick"},
  "44": {normal: ["windBlade", "windBlade", "windCross"], charged: "windPalm", skill: "windCross", burst: "stomp"}
};

function weaponMotionName(player, weapon, action, kind, beat = 0) {
  const form = player.gallery?.form?.weaponStyle;
  const strike = action.moves.find(move => ["bolt", "cut", "dash", "area", "beam", "field"].includes(move.kind));
  if (form === "airgun") return "airgun";
  if (form === "board" || form === "wheel") return form;
  if (form === "claws" || form === "pistol") return form;
  if (form === "twin") return "twin";
  if (form === "club" || form === "longblade") return "greatsword";
  if (form === "sword" || form === "waterEdge" || form === "iceEdge") return "sword";
  if (weapon.kind === "catalyst") {
    const profile = CATALYST_GESTURES[player.appearance?.slice(0, 2)];
    if (action.motion === "rosterDrop") return "stomp";
    if (action.motion === "rosterLeap" && profile?.skill === "headbutt" && kind === "normal") return "headbutt";
    if (kind === "normal" && profile) return profile.normal[beat % profile.normal.length];
    return profile?.[kind] || "windPalm";
  }
  if (weapon.kind === "bow") return action.moves.some(move => move.kind === "bolt") ? "bow" : "bowReady";
  if (weapon.kind === "polearm") {
    if (action.motion === "rosterDrop") return "spearDrop";
    if (action.motion === "rosterThrow" && strike?.kind === "bolt") return "spearThrow";
    if (action.motion === "rosterThrust" || strike?.kind === "beam"
      || (strike?.kind === "cut" && strike.sweep <= 0.67)) return "spearThrust";
    return "spearSweep";
  }
  if (weapon.kind === "greatsword") return action.motion === "rosterDrop" ? "greatswordDrop" : "greatsword";
  return "sword";
}

function rosterWeaponWindup(action, kind, gesture, alreadyDrawn) {
  const current = action.windup || 0;
  if (gesture === "bow") return alreadyDrawn ? Math.min(0.035, current) : Math.max(current, 0.116);
  if (kind !== "normal") return current;
  const minimum={sword:.070,greatsword:.122,spearThrust:.086,spearSweep:.095,
    bombToss:.093,bombLob:.11,gemThrow:.095,waterPush:.085,punch:.06,kick:.068}[gesture]||0;
  const cadenceLimit=Number.isFinite(action.delay)?Math.max(current,action.delay*.58):Infinity;
  return Math.min(cadenceLimit,Math.max(current,minimum));
}

function beginWeaponMotion(player, gesture, aim, impact, duration, options = {}) {
  player.weaponMotion = {gesture, aim, impact, duration: Math.max(impact + 0.09, duration),
    elapsed: 0, reverse: options.turn < 0, beat: options.beat || 0, sequence: options.sequence,
    heavy: Boolean(options.heavy), fromDraw: options.fromDraw || 0, arrows: options.arrows || 1,
    sustain: options.sustain || 0, followups: options.followups || [],
    style: options.style || characterCombatStyle(player)};
}

function startRosterWeaponMotion(run, action, kind, gesture, windup, terms) {
  const style = characterCombatStyle(run.player);
  const scaledWindup = (style && kind === "normal") ? windup * style.windupScale : windup;
  const attacks = action.moves.filter(move => gesture === "bow" ? move.kind === "bolt" : move.power > 0);
  const first = attacks[0];
  const impact = scaledWindup + (first?.at || 0);
  const recovery = kind === "normal" ? Math.min(0.19, action.delay * 0.58) : 0.19;
  const sustain = gesture === "waterBeam" ? Math.max(0, ...action.moves.filter(move => move.kind === "beam").map(move => move.at || 0)) : 0;
  const followups = [];
  if (["greatsword", "sword", "spearSweep", "spearThrust", "bow"].includes(gesture)) {
    let previous = impact;
    for (const attack of attacks.slice(1)) {
      const at = scaledWindup + (attack.at || 0);
      if (at - previous < 0.095 || at > impact + 0.74) continue;
      followups.push({start: Math.max(previous + 0.043, at - 0.105), impact: at,
        reverse: attack.turn != null ? attack.turn < 0 : followups.length % 2 === 0,
        arrows: attack.spread?.length || 1});
      previous = at;
    }
  }
  const last = followups.at(-1)?.impact || impact;
  beginWeaponMotion(run.player, gesture, run.player.angle, impact, last + sustain + recovery,
    {turn: first?.turn || (action.motion === "rosterReverse" ? -1 : 1),
      beat: terms.beat, heavy: kind === "charged" || action.motion === "rosterHeavy",
      fromDraw: terms.drawLevel, arrows: first?.spread?.length, sustain, followups, style});
}

function advanceWeaponMotion(player, dt) {
  const motion = player.weaponMotion;
  if (!motion) return;
  motion.elapsed += dt;
  if (motion.elapsed >= motion.duration) player.weaponMotion = null;
}

function motionPhase(progress) {
  const v = clamp(progress, 0, 1);
  return v * v * (3 - 2 * v);
}

function weaponMotionFrame(motion) {
  if (!motion) return {prep: 0, strike: 0, recoil: 0, draw: 0, nocked: false};
  let current = {start: 0, impact: motion.impact, reverse: motion.reverse, arrows: motion.arrows};
  let end = motion.duration;
  for (const followup of motion.followups || []) {
    if (motion.elapsed < followup.start) {
      end = followup.start;
      break;
    }
    current = followup;
  }
  const sustain = motion.sustain || 0;
  const progress = (motion.elapsed - current.start) / Math.max(0.016, current.impact - current.start);
  const after = motion.elapsed - current.impact;
  const recovery = motionPhase((after - sustain) / Math.max(0.016, end - current.impact - sustain));
  const strike = after < 0 ? motionPhase((progress - 0.66) / 0.34) : 1 - recovery;
  const prep = after < 0 ? motionPhase(progress / 0.63) * (1 - strike) : 0;
  const recoil = after >= 0 ? (1 - recovery) * Math.min(1, after / 0.04) : 0;
  const nocked = after < 0;
  const initialDraw = current.start ? 0 : motion.fromDraw || 0;
  const draw = nocked ? initialDraw + (1 - initialDraw) * motionPhase(progress) : (1 - recovery) * 0.09;
  return {prep, strike, recoil, draw, nocked, reverse: current.reverse, arrows: current.arrows};
}
