"use strict";

// Each entry pairs a windup, a release shape, an impact motif and a body action.
// Styles are separate from the move data used for damage, range and cooldowns.
const CAST_PRESENTATIONS = {
  "01": {
    skill: ["coals", "edge", "emberCross", "sweep"],
    follow: ["splitFire", "cross", "fireCuts", "pivot"],
    finisher: ["raisedEmber", "split", "cinderCrack", "drop"],
    burst: ["featherFire", "wings", "fireFeathers", "draw"]
  },
  "02": {skill: ["bomb", "bounce", "burstStar", "lob"], burst: ["star", "orbit", "confetti", "lift"]},
  "03": {skill: ["butterfly", "spiral", "butterfly", "pivot"], burst: ["ghost", "fan", "warmSoul", "sweep"]},
  "04": {skill: ["seal", "stamp", "seal", "press"], burst: ["scroll", "pages", "burningScript", "open"]},
  "05": {skill: ["fuse", "nock", "sparkler", "draw"], burst: ["star", "firework", "firework", "hop"]},
  "06": {skill: ["cards", "flip", "cards", "flick"], burst: ["topHat", "smoke", "confetti", "hop"]},
  "07": {skill: ["lion", "pounce", "paw", "hop"], burst: ["lion", "landing", "lion", "drop"]},
  "08": {skill: ["redSigil", "rush", "redSigil", "lunge"], burst: ["wing", "wings", "bloodThorn", "open"]},
  "09": {skill: ["wheel", "rollout", "tire", "hop"], burst: ["sun", "landing", "sunCrater", "drop"]},
  "10": {skill: ["tideKnives", "cross", "waterCuts", "open"], burst: ["waterArrow", "wake", "riptide", "draw"],
    alternate: ["riptide", "whorl", "tideKnives", "pivot"]},
  "11": {skill: ["mirrorWater", "step", "waterCuts", "pivot"], burst: ["raindrop", "rain", "rainBlade", "open"]},
  "12": {skill: ["drops", "waterfall", "drops", "lift"], burst: ["crest", "flood", "crest", "press"]},
  "13": {skill: ["fin", "surf", "waterRing", "hop"], burst: ["shark", "chase", "foamTeeth", "lob"]},
  "14": {skill: ["seed", "lob", "petals", "lob"], burst: ["branch", "fork", "seedBurst", "draw"]},
  "15": {skill: ["mirror", "refraction", "mirror", "lunge"], burst: ["prism", "lattice", "prism", "open"]},
  "16": {skill: ["ruler", "scan", "square", "sweep"], burst: ["cube", "grid", "cube", "lift"]},
  "17": {skill: ["hook", "tether", "pixelBit", "lunge"], follow: ["cannon", "rail", "pixelBit", "brace"],
    burst: ["dragon", "breath", "dragon", "open"]},
  "18": {skill: ["veil", "step", "sandMoon", "pivot"], burst: ["eye", "curtains", "eye", "press"]},
  "19": {skill: ["claws", "rake", "claws", "lunge"], burst: ["wolf", "howl", "wolf", "lift"]},
  "20": {skill: ["stiletto", "pin", "stiletto", "flick"], follow: ["stiletto", "blink", "lightningCut", "lunge"],
    burst: ["crossSwords", "cross", "lightningCut", "pivot"]},
  "21": {skill: ["sandBolt", "rush", "sandBolt", "lunge"], follow: ["judgement", "pulse", "claws", "press"],
    burst: ["jackal", "mask", "judgement", "lift"]},
  "22": {skill: ["eye", "watch", "eye", "flick"], burst: ["swordSeal", "drawCut", "lightningCut", "draw"]},
  "23": {skill: ["cartridge", "load", "shell", "brace"], follow: ["rapier", "rush", "shell", "lunge"],
    burst: ["crosshair", "volley", "electricTrace", "pivot"]},
  "24": {skill: ["backflash", "backstep", "sandBolt", "recoil"], burst: ["shadowArrow", "thread", "electricTrace", "draw"]},
  "25": {skill: ["arena", "rush", "sparkBoot", "lunge"], burst: ["boot", "landing", "arena", "drop"]},
  "26": {skill: ["lamp", "kindle", "lamp", "lift"], follow: ["trident", "fork", "electricTrace", "lunge"],
    burst: ["stormLamp", "rhythm", "rainSpark", "press"], primed: ["trident", "flood", "rainSpark", "brace"]},
  "27": {skill: ["reactor", "deploy", "coil", "press"], follow: ["coil", "overload", "coil", "press"],
    burst: ["beacons", "grid", "beacons", "open"]},
  "28": {skill: ["shield", "shell", "rockFlake", "brace"], burst: ["wideBlade", "fan", "goldArc", "sweep"]},
  "29": {skill: ["jade", "screen", "jade", "press"], burst: ["gemCluster", "fan", "jadeShards", "open"]},
  "30": {skill: ["bull", "lob", "hoof", "lob"], burst: ["club", "mask", "rockFlake", "lift"]},
  "31": {skill: ["umbrella", "scatter", "crystalShot", "recoil"], burst: ["cannon", "salute", "goldPetal", "brace"]},
  "32": {skill: ["moon", "crescent", "moon", "pivot"], follow: ["horse", "pounce", "hoof", "hop"],
    burst: ["canopy", "doubleRing", "moonCrystal", "open"]},
  "33": {skill: ["lotus", "backstep", "lotus", "recoil"], burst: ["icePearl", "hail", "icicles", "lift"]},
  "34": {skill: ["snowBloom", "blossom", "snowBloom", "press"], burst: ["snowWheel", "wheel", "iceCuts", "sweep"]},
  "35": {skill: ["frostGuard", "crescent", "iceCuts", "pivot"], burst: ["lightSword", "hourglass", "lightSword", "lift"]},
  "36": {skill: ["dial", "upper", "frostFlakes", "lift"], follow: ["iceBlock", "split", "iceBlock", "drop"],
    burst: ["divingHelm", "flood", "airBubbles", "brace"]},
  "37": {skill: ["fist", "step", "fist", "lunge"], burst: ["knuckles", "hammer", "iceWedge", "brace"]},
  "38": {skill: ["fissure", "refraction", "starIce", "lunge"], burst: ["shatteredSky", "rift", "fissure", "pivot"]},
  "39": {skill: ["lanceSeal", "kindle", "iceWedge", "brace"], follow: ["iceLance", "rush", "iceWedge", "lunge"],
    burst: ["threeLances", "volley", "threeLances", "pivot"]},
  "40": {skill: ["automaton", "hover", "icicles", "lift"], burst: ["cannonArray", "lattice", "coldLens", "brace"]},
  "41": {skill: ["windLance", "rush", "windCuts", "lunge"], follow: ["windLance", "cross", "windCuts", "lunge"],
    burst: ["yaksha", "mask", "jadeSpikes", "hop"], plunge: ["yaksha", "landing", "jadeSpikes", "drop"]},
  "42": {skill: ["windFist", "hammer", "pressure", "brace"], burst: ["whorl", "vortex", "windCuts", "kick"]},
  "43": {skill: ["feather", "hover", "feather", "hop"], burst: ["cartridge", "chase", "airFeathers", "brace"]},
  "44": {skill: ["halo", "rise", "windCuts", "lift"], burst: ["void", "collapse", "pressure", "drop"]},
  "45": {skill: ["northCrest", "pounce", "windCuts", "hop"], burst: ["crossSwords", "cross", "northCrest", "sweep"]},
  "46": {skill: ["threeFeathers", "rise", "feather", "lift"], follow: ["featherSword", "rail", "airFeathers", "lunge"],
    burst: ["featherSword", "rain", "airFeathers", "open"]}
};

const FORM_PRESENTATIONS = {
  "引蝶火枪": ["butterfly", "weapon"],
  "燃芯连射": ["fuse", "weapon"],
  "幻帽巡场": ["topHat", "cat"],
  "空中 · 左键砸落": ["lion", "aerial"],
  "赤翼收割": ["wing", "wings"],
  "火轮骑行": ["wheel", "mount"],
  "双水刃": ["tideKnives", "weapon"],
  "连续水刃": ["mirrorWater", "blade"],
  "鲨板冲浪": ["fin", "mount"],
  "短蓄花箭": ["branch", "weapon"],
  "镜光协击": ["mirror", "orbit"],
  "测绘空间": ["cube", "orbit"],
  "钩索环射": ["hook", "tether"],
  "影舞": ["veil", "orbit"],
  "雷狼跟击": ["wolf", "companion"],
  "誓使雷爪": ["jackal", "mask"],
  "雷刀": ["eye", "halo"],
  "剑枪夜巡": ["cartridge", "weapon"],
  "穿影连射": ["shadowArrow", "weapon"],
  "追击 · 左键头槌": ["arena", "weapon"],
  "空中 · 左键飞踢": ["boot", "aerial"],
  "提灯枪式": ["lamp", "companion"],
  "过载炉联动": ["reactor", "orbit"],
  "护卫岩铠": ["shield", "guard"],
  "加长岩刃": ["wideBlade", "blade"],
  "鬼王岩棒": ["club", "weapon"],
  "碎晶斩": ["jade", "weapon"],
  "月步浮光": ["moon", "halo"],
  "光刃计时": ["lightSword", "companion"],
  "佩伊压力计": ["dial", "companion"],
  "深潜压力计": ["divingHelm", "mask"],
  "寒拳加速": ["fist", "weapon"],
  "冰刃连斩": ["fissure", "blade"],
  "奇谋追刺": ["lanceSeal", "weapon"],
  "悬浮炮台": ["automaton", "mount"],
  "风面 · 左键跃击": ["yaksha", "mask"],
  "飞枪锁定": ["feather", "mount"],
  "悬风空行": ["halo", "halo"],
  "大剑突进": ["northCrest", "blade"],
  "风翎列装": ["threeFeathers", "orbit"]
};

const CAST_RELEASE_KINDS = new Set(["area", "beam", "bolt", "cut", "dash", "field", "stance", "anchor", "blink", "guard"]);

function castLook(player, variant) {
  const looks = CAST_PRESENTATIONS[player.appearance?.slice(0, 2)];
  return looks?.[variant] || (variant === "follow" ? looks?.skill
    : ["alternate", "primed"].includes(variant) ? looks?.burst : null);
}

function castTarget(run, move, context) {
  if (move.target && context.look && !context.targets.has(move.target)) {
    context.targets.set(move.target, rosterPoint(run, context.aim, move.target));
  }
  return move.target && context.look ? context.targets.get(move.target) : null;
}

function castVisual(run, context, phase, source, options = {}) {
  if (!context.look) return;
  effect(run, "cast-visual", source.x, source.y, context.color, {
    phase, look: context.look, angle: context.angle, burst: context.kind === "burst", skillStyle: context.skillStyle,
    radius: 30, life: 0.29, ...options
  });
}

function buildCastTell(run, context, move, wait, playerTell) {
  if (wait <= 0) return;
  const target = move && (castTarget(run, move, context) || (move.origin ? context.origin : null));
  const p = run.player;
  const firstThrow = playerTell && target && context.skillStyle
    && (context.look[1] === "bounce" || context.look[1] === "lob");
  if (playerTell) {
    const impact = firstThrow ? wait * 0.46 : wait;
    p.castPose = {look: context.look, skillStyle: context.skillStyle, elapsed: 0, impact, duration: impact + 0.22};
    context.pose = p.castPose;
    castVisual(run, context, "prepare", p, {follow: p, radius: context.kind === "burst" ? 41 : 28, life: wait});
  }
  if (move?.kind === "beam" || move?.kind === "dash") {
    const range = move.range || move.distance;
    const angle = context.angle + (move.angle || 0);
    const end = rosterPoint(run, {x: p.x + Math.cos(angle) * range, y: p.y + Math.sin(angle) * range}, range);
    castVisual(run, context, "tell", p, {toX: end.x, toY: end.y, width: move.width || move.radius,
      life: wait, angle});
  } else if (move?.kind === "cut") {
    castVisual(run, context, "tell", p, {angle: context.angle + (move.angle || 0),
      radius: move.range, sweep: move.sweep, life: wait});
  } else if (target) {
    castVisual(run, context, "tell", target, {radius: move.seek || move.radius || 32, life: wait});
    if (context.look[1] === "bounce" || context.look[1] === "lob") {
      const from = move.at > 0 && context.lastBounce ? context.lastBounce : p;
      castVisual(run, context, "flight", from, {toX: target.x, toY: target.y, radius: 13, life: wait,
        hold: firstThrow ? 0.46 : 0});
      context.lastBounce = target;
    }
  }
}

function beginCastPresentation(run, action, context, windup) {
  for (const move of action.moves) castTarget(run, move, context);
  const first = action.moves.find(move => CAST_RELEASE_KINDS.has(move.kind));
  buildCastTell(run, context, first, windup, true);
  for (const move of action.moves) {
    if (move === first || move.kind !== "area" || !(move.target || move.origin) || (move.at || 0) < 0.21) continue;
    const time = run.time + windup + move.at;
    run.player.gallery.pending.push({time: time - 0.16, tell: true, move, context});
  }
}

function releaseCastPresentation(run, move, context, source, angle) {
  if (context.intro && CAST_RELEASE_KINDS.has(move.kind)
    && (!context.intro.cueMove || move === context.intro.cueMove)) context.intro.releasedAt ??= run.time;
  if (!context.look || !CAST_RELEASE_KINDS.has(move.kind)) return;
  if (context.pose && !context.released) {
    context.pose.elapsed = Math.max(context.pose.elapsed, context.pose.impact);
    context.released = true;
  }
  if (move.kind === "beam" || move.kind === "area" || move.kind === "cut") return;
  if (context.releaseAt === run.time && move.kind !== "stance") return;
  context.releaseAt = run.time;
  const radius = move.kind === "field" ? Math.min(58, move.radius) : move.kind === "stance" ? 38 : 28;
  castVisual(run, context, "release", source, {radius, angle, operation: move.kind});
}

function castImpact(run, context, enemy, move, source = null) {
  if (!context.look) return;
  context.hitFlash ||= new Map();
  if ((context.hitFlash.get(enemy.id) ?? -Infinity) > run.time) return;
  context.hitFlash.set(enemy.id, run.time + (context.skillStyle ? 0.022 : 0.10));
  castVisual(run, context, "hit", enemy, {radius: Math.max(13, Math.min(31, enemy.radius + 4)),
    life: context.skillStyle ? 0.31 : 0.26, operation: move.kind, targetId: enemy.id,
    angle: move.kind === "bolt" && source?.angle != null ? source.angle : context.angle + (move.angle || 0)});
}

function formPresentation(form) {
  return FORM_PRESENTATIONS[form?.label] || null;
}

function castBodyMotion(player) {
  const cast = player.castPose;
  if (!cast) return null;
  const {look, elapsed, impact, duration} = cast;
  const progress = clamp(elapsed / impact, 0, 1);
  const load = elapsed < impact ? Math.sin(progress * Math.PI * 0.5) : 0;
  const release = elapsed >= impact ? 1 - motionPhase((elapsed - impact) / (duration - impact)) : 0;
  const recovery = elapsed < impact ? 0 : 1 - release;
  const skillPose = cast.skillStyle ? burstActingPose(cast.skillStyle.cue, progress, recovery, 1, false) : null;
  return {gesture: look[3], load, release, skillPose};
}
