"use strict";

// ===== Phase 2 (96 -> 100): Daily Challenge Factors + One-Click Run Summary Poster PNG =====

const DAILY_FACTOR_POOL = {
  positive: [
    {id: "haste", name: "极速律动", badge: "⚡", detail: "主角战技与闪避冷却缩短 30%。"},
    {id: "crit_frenzy", name: "暴击狂潮", badge: "✦", detail: "主角暴击率 +20%，暴击伤害 +35%。"},
    {id: "feast", name: "饕餮盛宴", badge: "🍖", detail: "出发时额外获赠 2 份随机高星料理入包。"},
    {id: "gold_rush", name: "金光满袋", badge: "🪙", detail: "开局携带 +25 金币，通关洞天宝钱额外 +25。"},
    {id: "surge", name: "元素奔涌", badge: "◈", detail: "开局大招充能 60%，大招积攒速度提升 35%。"},
    {id: "glass_cannon", name: "破釜沉舟", badge: "🔥", detail: "主角全伤害提高 25%，开局额外 +1 天赋启迪点。"}
  ],
  challenge: [
    {id: "fierce_mobs", name: "强敌狂怒", badge: "☠", detail: "敌人攻击伤害提高 18%，但清房奖励更丰厚。"},
    {id: "brittle_hull", name: "薄刃试炼", badge: "❄", detail: "主角生命上限降低 15%，考验极限闪避走位。"},
    {id: "elite_tide", name: "险境重重", badge: "⚔", detail: "敌人生命提高 15%，通关额外奖励通用宝钱。"}
  ]
};

let dailyChallengeEnabled = false;

function dailySeedNumber(dayStr) {
  let h = 2166136261;
  for (let i = 0; i < dayStr.length; i++) {
    h ^= dayStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function todayDailyFactors() {
  const day = typeof localHubDay === "function" ? localHubDay() : new Date().toISOString().slice(0, 10);
  const seed = dailySeedNumber(day);
  const pos = DAILY_FACTOR_POOL.positive;
  const chg = DAILY_FACTOR_POOL.challenge;
  const p1 = pos[seed % pos.length];
  let idx2 = ((seed >>> 4) + 1) % pos.length;
  if (idx2 === seed % pos.length) idx2 = (idx2 + 1) % pos.length;
  const p2 = pos[idx2];
  const c1 = chg[(seed >>> 8) % chg.length];
  return {day, list: [p1, p2, c1], ids: new Set([p1.id, p2.id, c1.id])};
}

function dailyFactorBannerHtml() {
  const today = todayDailyFactors();
  const chips = today.list.map((f, i) =>
    `<span class="daily-chip ${i === 2 ? "challenge" : "positive"}" title="${f.detail}">${f.badge} ${f.name}</span>`
  ).join("");
  return `<div class="daily-factor-bar${dailyChallengeEnabled ? " active" : ""}">
    <div class="daily-factor-info">
      <strong>✦ 今日秘境因子（${today.day}）</strong>
      <div class="daily-chip-row">${chips}</div>
      <small>${today.list.map(f => `${f.name}：${f.detail}`).join(" ｜ ")}</small>
    </div>
    <button type="button" class="action${dailyChallengeEnabled ? " primary" : ""}" data-action="toggle-daily-factor">
      ${dailyChallengeEnabled ? "已启用 · 额外+25宝钱" : "启用今日因子"}
    </button>
  </div>`;
}

function applyDailyFactorsToRun(state) {
  if (!state || !dailyChallengeEnabled) {
    if (state) state.dailyFactors = null;
    return;
  }
  const today = todayDailyFactors();
  state.dailyFactors = {day: today.day, ids: [...today.ids], names: today.list.map(f => f.name)};
  if (today.ids.has("gold_rush")) state.coins = (state.coins || 0) + 25;
  if (today.ids.has("glass_cannon") && state.bag) state.bag.talentPoints = (state.bag.talentPoints || 0) + 1;
  if (today.ids.has("brittle_hull")) {
    state.player.maxHp = Math.max(40, Math.round(state.player.maxHp * 0.85));
    state.player.hp = Math.min(state.player.hp, state.player.maxHp);
  }
  if (today.ids.has("surge") && state.player.gallery) {
    state.player.gallery.power = Math.min(ULTIMATE_MAX, (state.player.gallery.power || 0) + Math.round(ULTIMATE_MAX * 0.6));
  }
  if (today.ids.has("feast") && typeof addRunFood === "function" && typeof rollRunFoodId === "function") {
    for (let i = 0; i < 2; i++) {
      const fid = rollRunFoodId(state);
      if (fid) addRunFood(state, fid, 1, true);
    }
  }
  state.events.push({type: "message", text: `今日秘境因子生效：${today.list.map(f => f.name).join(" · ")}`});
}

function hasDailyFactor(state, id) {
  return Boolean(state?.dailyFactors?.ids?.includes(id));
}

// ===== One-Click Run Summary Build Poster (960x540 PNG Download) =====
function downloadRunPoster(state) {
  if (!state) return;
  const W = 960, H = 540;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Deep dark-emerald & warm-gold ceremonial backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#101c22");
  bg.addColorStop(0.55, "#172a28");
  bg.addColorStop(1, "#0d161b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle diagonal gold sheen
  const rg = ctx.createRadialGradient(210, 180, 10, 210, 180, 320);
  rg.addColorStop(0, "rgba(242,208,128,0.18)");
  rg.addColorStop(1, "rgba(242,208,128,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  // Double gold border frame
  ctx.strokeStyle = "rgba(232,198,130,0.72)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = "rgba(232,198,130,0.26)";
  ctx.lineWidth = 1;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  // Header
  const win = state.mode === "won";
  const heroName = state.role?.name || selectedPortrait?.[0] || "旅行者";
  const cLv = typeof heroConstellationLevel === "function" ? heroConstellationLevel(heroName) : 0;
  const dayStr = typeof localHubDay === "function" ? localHubDay() : new Date().toISOString().slice(0, 10);

  ctx.fillStyle = "#f4d796";
  ctx.font = "bold 26px Microsoft YaHei UI, Microsoft YaHei, sans-serif";
  ctx.fillText("✦ 霜轨余烬  FROSTLINE · 历练战绩海报", 46, 68);
  ctx.fillStyle = win ? "#9df0be" : "#ffb0b8";
  ctx.font = "bold 18px Microsoft YaHei UI, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(win ? "★ 历练凯旋 · 通关认证" : (state.endless ? `无尽深渊 · ${state.endless.completed || 0} 波` : "历练战报"), W - 46, 66);
  ctx.textAlign = "left";

  ctx.strokeStyle = "rgba(232,198,130,0.35)";
  ctx.beginPath(); ctx.moveTo(46, 86); ctx.lineTo(W - 46, 86); ctx.stroke();

  // Left card: Hero & Weapon & Partner
  ctx.fillStyle = "rgba(20,34,34,0.85)";
  ctx.strokeStyle = "rgba(232,198,130,0.45)";
  ctx.lineWidth = 1.4;
  ctx.fillRect(46, 108, 300, 354);
  ctx.strokeRect(46, 108, 300, 354);

  // Draw hero portrait if cached in avatarCache
  const cachedSprite = typeof avatarCache !== "undefined" ? avatarCache.get(state.player?.appearance)?.sprite : null;
  if (cachedSprite?.buffer) {
    const {buffer, left, top, width: sw, height: sh} = cachedSprite;
    const targetH = 164;
    const targetW = Math.min(200, Math.round(targetH * sw / Math.max(1, sh)));
    ctx.drawImage(buffer, left, top, sw, sh, 196 - Math.round(targetW / 2), 126, targetW, targetH);
  }
  ctx.fillStyle = "#fff4d2";
  ctx.font = "bold 24px Microsoft YaHei UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${heroName} · C${cLv}命`, 196, 326);

  const curW = WEAPONS[state.player?.primary] || {name: "基础武器", rarity: 1};
  const ref = typeof runWeaponRefineLevel === "function" ? runWeaponRefineLevel(state, state.player?.primary) : 1;
  ctx.fillStyle = "#d9e8dc";
  ctx.font = "15px Microsoft YaHei UI, sans-serif";
  ctx.fillText(`兵刃：${curW.name} (${curW.rarity || 1}★ 精${ref}/5)`, 196, 358);
  ctx.fillText(`旅伴：${state.partner?.entry?.name || selectedPartner?.name || "独自出征"}`, 196, 386);
  ctx.fillStyle = "#a9cfc0";
  ctx.font = "13px Microsoft YaHei UI, sans-serif";
  const sets = (state.relicActive?.player?.sets || []).map(s => `${s.set.name}(${s.count}件)`).join(" · ") || "自由散件搭配";
  ctx.fillText(`圣遗物：${sets.slice(0, 22)}`, 196, 416);
  if (state.dailyFactors?.names?.length) {
    ctx.fillStyle = "#ffe296";
    ctx.fillText(`每日因子：${state.dailyFactors.names.join(" · ")}`, 196, 444);
  }
  ctx.textAlign = "left";

  // Right side: 4 Stat Tiles
  const totalDmg = Math.round(Object.values(state.damageTotals || {}).reduce((a, b) => a + (Number(b) || 0), 0));
  const elapsed = typeof formatTime === "function" ? formatTime(state.playedSeconds || state.elapsed || 0) : `${Math.round(state.elapsed || 0)}s`;
  const stats = [
    {label: "本局总伤害", val: totalDmg.toLocaleString()},
    {label: "击败敌人 / 首领", val: `${state.kills || 0} / ${(state.bosses || 0) + (state.leaders || 0)}`},
    {label: "本局历练耗时", val: elapsed},
    {label: "难度 / 剩余金币", val: `${typeof difficultyFor === "function" ? difficultyFor(state).name : "标准"} · ${state.coins || 0}`}
  ];
  stats.forEach((s, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const sx = 372 + col * 276, sy = 108 + row * 104;
    ctx.fillStyle = "rgba(22,38,36,0.88)";
    ctx.strokeStyle = "rgba(180,210,188,0.34)";
    ctx.fillRect(sx, sy, 262, 88);
    ctx.strokeRect(sx, sy, 262, 88);
    ctx.fillStyle = "#a8c6b8";
    ctx.font = "13px Microsoft YaHei UI, sans-serif";
    ctx.fillText(s.label, sx + 16, sy + 28);
    ctx.fillStyle = "#ffe7a8";
    ctx.font = "bold 26px Consolas, Microsoft YaHei UI, sans-serif";
    ctx.fillText(s.val, sx + 16, sy + 66);
  });

  // Right-bottom: Unlocked Vision Blessings & Damage Breakdown
  ctx.fillStyle = "rgba(20,34,34,0.85)";
  ctx.strokeStyle = "rgba(232,198,130,0.34)";
  ctx.fillRect(372, 322, 538, 140);
  ctx.strokeRect(372, 322, 538, 140);
  ctx.fillStyle = "#f2d694";
  ctx.font = "bold 15px Microsoft YaHei UI, sans-serif";
  ctx.fillText("本局构筑祝福与伤害分布", 390, 350);

  const perkNames = [...(state.perks || [])].map(id => (typeof RUN_PERKS !== "undefined" && RUN_PERKS[id]?.name) || id);
  ctx.fillStyle = "#d9ebe0";
  ctx.font = "13px Microsoft YaHei UI, sans-serif";
  ctx.fillText(`神之眼祝福 (${perkNames.length})：${perkNames.length ? perkNames.slice(0, 7).join(" · ") : "纯手法速通"}`, 390, 382);

  const dt = state.damageTotals || {};
  ctx.fillStyle = "#b7d5c6";
  ctx.fillText(`主角 ${Math.round(dt.player || 0)}  |  伙伴 ${Math.round(dt.partner || 0)}  |  元素反应 ${Math.round(dt.reaction || 0)}  |  圣遗物 ${Math.round(dt.relic || 0)}  |  祝福 ${Math.round(dt.growth || 0)}`, 390, 414);

  const bestDps = typeof hubProfile !== "undefined" ? (hubProfile.bestDummyDps || 0) : 0;
  ctx.fillStyle = "#95b8ab";
  ctx.font = "12px Microsoft YaHei UI, sans-serif";
  ctx.fillText(`云庭演武木桩最高纪录：DPS ${bestDps}   ·   记录日期：${dayStr}`, 390, 444);

  // Footer watermark
  ctx.fillStyle = "rgba(218,228,220,0.58)";
  ctx.font = "12px Microsoft YaHei UI, sans-serif";
  ctx.fillText("《霜轨余烬》FROSTLINE · 尘歌壶肉鸽动作冒险", 46, H - 36);
  ctx.textAlign = "right";
  ctx.fillText(`导出时间 ${new Date().toLocaleString("zh-CN")}`, W - 46, H - 36);

  try {
    const link = document.createElement("a");
    link.download = `霜轨余烬_战绩海报_${heroName}_${dayStr}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    if (typeof say === "function") say("战绩构筑海报 PNG 已生成并开始下载！");
  } catch {
    if (typeof say === "function") say("海报生成失败，请检查浏览器下载权限。");
  }
}
