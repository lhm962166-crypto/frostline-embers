"use strict";

// Scheme B Full Food System:
// - 456 HD Genshin dishes (from food-data.js)
// - Cloud Courtyard cooking (with Perfect-timing 123 Hero Specialty Dishes & max 3 carry-in pantry dishes)
// - Teyvat Food Codex (X/456 persistent discovery)
// - In-Run Backpack Food Tab + Quick Slots [1][2][3] + Fullness Meter + Auto-Revive + 50-60s Combat Buffs

const FOOD_STORAGE_KEY = "frostline-food-v1";
const FOOD_KIND_LABELS = {
  all: "全部",
  heal: "恢复",
  revive: "复活",
  atk: "攻击",
  def: "防御",
  adv: "冒险",
  potion: "药剂"
};

let backpackFoodFilter = "all";
let foodCodexCategory = "all";

function loadFoodProfile() {
  try {
    const raw = localStorage.getItem(FOOD_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      discovered: Array.isArray(parsed?.discovered) ? parsed.discovered : [],
      pantry: Array.isArray(parsed?.pantry) ? parsed.pantry.slice(0, 3) : []
    };
  } catch {
    return {discovered: [], pantry: []};
  }
}

const foodProfile = loadFoodProfile();

function saveFoodProfile() {
  try {
    localStorage.setItem(FOOD_STORAGE_KEY, JSON.stringify(foodProfile));
    return true;
  } catch {
    return false;
  }
}

function discoverFood(id) {
  if (!id || !FOOD_BY_ID.has(id)) return;
  if (!foodProfile.discovered.includes(id)) {
    foodProfile.discovered.push(id);
    saveFoodProfile();
  }
}

function addPantryFood(foodId) {
  const f = FOOD_BY_ID.get(foodId);
  if (!f) return false;
  discoverFood(foodId);
  if (foodProfile.pantry.length >= 3) foodProfile.pantry.shift();
  foodProfile.pantry.push(foodId);
  saveFoodProfile();
  return true;
}

function pantrySummaryText() {
  if (!foodProfile.pantry.length) return "未携带口粮（可在小满处烹饪最多 3 份）";
  return foodProfile.pantry.map(id => FOOD_BY_ID.get(id)?.name || "料理").join(" · ");
}

// Initialize in-run food bag on adventure start (carries up to 3 pantry dishes, or starter rations)
function initRunFoodBag(run) {
  if (!run.bag) return;
  run.bag.foods = [];
  run.bag.quickFoods = [null, null, null];
  run.bag.fullness = 0;
  run.bag.foodBuffs = {};
  if (foodProfile.pantry.length) {
    for (const fid of foodProfile.pantry) addRunFood(run, fid, 1, true);
    foodProfile.pantry = [];
    saveFoodProfile();
  } else {
    // Give 2 classic starter rations so every adventure has immediate food playability
    addRunFood(run, "001", 1, true); // 野菇鸡肉串 (heal)
    addRunFood(run, "002", 1, true); // 提瓦特煎蛋 (auto-revive!)
  }
}

function rollRunFoodId(run, kindPref = "") {
  if (typeof FOOD_DATA === "undefined" || !FOOD_DATA.length) return null;
  let pool = FOOD_DATA;
  if (kindPref) {
    const filtered = FOOD_DATA.filter(f => f.kind === kindPref);
    if (filtered.length) pool = filtered;
  } else {
    // 10% chance to drop active hero's own specialty dish as a fun bonus!
    const heroName = run?.role?.name;
    if (heroName && FOOD_BY_HERO.has(heroName) && Math.random() < 0.12) {
      return FOOD_BY_HERO.get(heroName).id;
    }
  }
  return pool[Math.floor(Math.random() * pool.length)].id;
}

function addRunFood(run, foodId, count = 1, silent = false) {
  if (!run?.bag || !FOOD_BY_ID.has(foodId)) return false;
  discoverFood(foodId);
  const spec = FOOD_BY_ID.get(foodId);
  const existing = run.bag.foods.find(item => item.id === foodId);
  if (existing) existing.count += count;
  else run.bag.foods.push({id: foodId, count});
  // Auto-assign to first empty quick slot if not already slotted
  if (!run.bag.quickFoods.includes(foodId)) {
    const emptyIdx = run.bag.quickFoods.indexOf(null);
    if (emptyIdx >= 0) run.bag.quickFoods[emptyIdx] = foodId;
  }
  if (!silent) {
    run.events.push({type: "message", text: `获得料理：${spec.name} ×${count}（按 1/2/3 或 B 键食用）`});
  }
  return true;
}

function setQuickFoodSlot(run, slotIdx, foodId) {
  if (!run?.bag || slotIdx < 0 || slotIdx > 2) return;
  // Remove foodId from any other slot first
  for (let i = 0; i < 3; i++) {
    if (run.bag.quickFoods[i] === foodId) run.bag.quickFoods[i] = null;
  }
  run.bag.quickFoods[slotIdx] = foodId;
}

function removeOneFood(run, foodId) {
  const idx = run.bag.foods.findIndex(item => item.id === foodId);
  if (idx < 0) return false;
  run.bag.foods[idx].count -= 1;
  if (run.bag.foods[idx].count <= 0) {
    run.bag.foods.splice(idx, 1);
    for (let i = 0; i < 3; i++) {
      if (run.bag.quickFoods[i] === foodId) run.bag.quickFoods[i] = null;
    }
  }
  return true;
}

function consumeRunFood(run, foodId) {
  if (!run?.bag || !foodId) return false;
  const spec = FOOD_BY_ID.get(foodId);
  const entry = run.bag.foods.find(item => item.id === foodId);
  if (!spec || !entry || entry.count <= 0) return false;
  const p = run.player;
  const st = spec.stats || {};

  if (spec.kind === "heal" || spec.kind === "revive") {
    const fullCost = st.fullness || 22;
    if ((run.bag.fullness || 0) >= 95) {
      run.events.push({type: "message", text: "已经吃撑了（饱腹度已满），请稍候消化后再食用恢复料理！"});
      return false;
    }
    const healAmt = Math.max(12, Math.round(p.maxHp * ((st.healPct || 24) / 100)));
    if (typeof healCharacter === "function") healCharacter(run, healAmt, "food");
    else p.hp = Math.min(p.maxHp, p.hp + healAmt);
    run.bag.fullness = Math.min(100, (run.bag.fullness || 0) + fullCost);
    effect(run, "roster-ring", p.x, p.y, "#9bf0a8", {radius: 34, life: 0.34});
    run.events.push({type: "message", text: `食用【${spec.name}】：生命 +${healAmt}（饱腹度 ${Math.round(run.bag.fullness)}%）`});
  } else {
    const dur = st.duration || 55;
    run.bag.foodBuffs[spec.kind] = {id: spec.id, name: spec.name, img: spec.img, until: run.time + dur, stats: st};
    if (st.shieldPct) {
      const sh = Math.round(p.maxHp * (st.shieldPct / 100));
      p.weaponShield = Math.max(p.weaponShield || 0, sh);
      p.weaponShieldUntil = Math.max(p.weaponShieldUntil || 0, run.time + 15);
    }
    if (st.healPct) {
      const healAmt = Math.round(p.maxHp * (st.healPct / 100));
      if (typeof healCharacter === "function") healCharacter(run, healAmt, "food");
    }
    const colorMap = {atk: "#ff9b57", def: "#ffd97a", adv: "#8cf4d5", potion: "#c89bff"};
    effect(run, "roster-ring", p.x, p.y, colorMap[spec.kind] || "#ffe58a", {radius: 38, life: 0.36});
    run.events.push({type: "message", text: `食用【${spec.name}】：获得 ${dur} 秒强力料理增益！`});
  }
  removeOneFood(run, foodId);
  sound(run, "pickup-heal");
  return true;
}

function useQuickFoodSlot(run, slotIdx) {
  if (!run?.bag || !["battle", "explore"].includes(run.mode)) return false;
  const fid = run.bag.quickFoods?.[slotIdx];
  if (!fid) return false;
  return consumeRunFood(run, fid);
}

// Auto-Revive when player takes lethal damage if carrying a Revive dish (e.g. 提瓦特煎蛋)
function tryFoodAutoRevive(run) {
  if (!run?.bag?.foods?.length) return false;
  // Prefer revive dish in quick slots first, else any revive dish in bag
  let reviveId = run.bag.quickFoods.find(id => id && FOOD_BY_ID.get(id)?.kind === "revive");
  if (!reviveId) {
    const found = run.bag.foods.find(item => FOOD_BY_ID.get(item.id)?.kind === "revive");
    reviveId = found?.id;
  }
  if (!reviveId) return false;
  const spec = FOOD_BY_ID.get(reviveId);
  removeOneFood(run, reviveId);
  const p = run.player;
  const hpRatio = spec.stats?.reviveHp || 0.38;
  p.hp = Math.max(15, Math.round(p.maxHp * hpRatio));
  p.invulnerable = Math.max(p.invulnerable || 0, 1.8);
  effect(run, "ring", p.x, p.y, "#ffe58a", {radius: 72, life: 0.5});
  if (typeof triggerHitFeedback === "function") triggerHitFeedback(run, {shake: 6, stop: 0.06});
  run.events.push({type: "message", text: `★ 料理复苏！【${spec.name}】触发濒死复活，恢复 ${Math.round(hpRatio * 100)}% 生命！`});
  sound(run, "pickup-heal");
  return true;
}

function foodStatBonus(run, stat, element = "") {
  const buffs = run?.bag?.foodBuffs;
  if (!buffs) return 0;
  let total = 0;
  for (const buff of Object.values(buffs)) {
    if (!buff || buff.until <= run.time) continue;
    const st = buff.stats || {};
    if (stat === "elDmg") {
      if (st.elDmg && (!st.el || !element || st.el === element)) total += st.elDmg;
    } else if (st[stat]) {
      total += st[stat];
    }
  }
  return total;
}

function stepFoodSystem(run, dt) {
  if (!run?.bag) return;
  if (run.bag.fullness > 0) {
    run.bag.fullness = Math.max(0, run.bag.fullness - 3.2 * dt);
  }
  const buffs = run.bag.foodBuffs;
  if (buffs) {
    for (const [k, b] of Object.entries(buffs)) {
      if (b && b.until <= run.time) delete buffs[k];
    }
  }
}

// ===== Backpack Food Tab Renderer =====
function renderBackpackFoodTab(run) {
  const full = Math.round(run.bag.fullness || 0);
  const buffs = Object.values(run.bag.foodBuffs || {}).filter(b => b && b.until > run.time);
  const buffHtml = buffs.length
    ? buffs.map(b => `<span class="bag-set-pill"><img src="${b.img}" style="width:16px;height:16px;vertical-align:middle;margin-right:4px">${b.name} (${Math.ceil(b.until - run.time)}s)</span>`).join("")
    : '<span class="bag-muted">当前无生效料理增益</span>';

  const quickHtml = `<div class="bag-quick-foods">${[0, 1, 2].map(i => {
    const fid = run.bag.quickFoods[i];
    const spec = fid ? FOOD_BY_ID.get(fid) : null;
    const entry = fid ? run.bag.foods.find(f => f.id === fid) : null;
    return `<div class="bag-slot${spec ? " filled" : ""}">
      <small>快捷键 [${i + 1}]</small>
      ${spec && entry ? `<img class="food-icon" src="${spec.img}" alt="${spec.name}"><strong>${spec.name}</strong><small>×${entry.count}</small>
        <button type="button" class="bag-mini-btn primary" data-food-action="eat" data-id="${fid}">食用</button>`
      : '<span class="bag-muted">未装配</span>'}
    </div>`;
  }).join("")}</div>`;

  const filterBar = `<div class="bag-food-filters">${Object.entries(FOOD_KIND_LABELS).map(([k, lbl]) =>
    `<button type="button" class="bag-mini-btn${backpackFoodFilter === k ? " primary" : ""}" data-food-filter="${k}">${lbl}</button>`
  ).join("")}<span class="bag-muted" style="margin-left:auto">饱腹度：${full}% / 100%</span></div>`;

  const items = run.bag.foods.filter(it => {
    const spec = FOOD_BY_ID.get(it.id);
    return spec && (backpackFoodFilter === "all" || spec.kind === backpackFoodFilter);
  });

  const gridHtml = items.length ? `<div class="bag-grid">${items.map(it => {
    const spec = FOOD_BY_ID.get(it.id);
    return `<div class="bag-card">
      <div class="bag-card-head">
        <img class="food-icon" src="${spec.img}" alt="${spec.name}">
        <div><strong>${spec.name} ×${it.count}</strong><small>${spec.rarity}★ · ${FOOD_KIND_LABELS[spec.kind] || spec.category}${spec.hero ? " · " + spec.hero + "特色" : ""}</small></div>
      </div>
      <small class="bag-desc">${spec.effect}</small>
      <div class="bag-card-actions">
        <button type="button" class="action primary" data-food-action="eat" data-id="${spec.id}">食用</button>
        <button type="button" class="bag-mini-btn" data-food-action="slot-0" data-id="${spec.id}">装[1]</button>
        <button type="button" class="bag-mini-btn" data-food-action="slot-1" data-id="${spec.id}">装[2]</button>
        <button type="button" class="bag-mini-btn" data-food-action="slot-2" data-id="${spec.id}">装[3]</button>
      </div>
    </div>`;
  }).join("")}</div>` : '<p class="bag-empty">暂无该分类料理。可在云庭小满处烹饪携带，或在局内清房/补给摊/【野外炊火】奇遇拾取！</p>';

  return `<div class="bag-relic-top"><div class="bag-set-bar">${buffHtml}</div></div>${quickHtml}${filterBar}${gridHtml}`;
}

function handleBackpackFoodAction(button) {
  if (button.dataset.foodFilter) {
    backpackFoodFilter = button.dataset.foodFilter;
    renderBackpackView();
    return true;
  }
  const act = button.dataset.foodAction;
  const id = button.dataset.id;
  if (!act) return false;
  if (act === "eat") {
    consumeRunFood(run, id);
    renderBackpackView();
    return true;
  }
  if (act.startsWith("slot-")) {
    setQuickFoodSlot(run, Number(act.slice(5)), id);
    renderBackpackView();
    return true;
  }
  return false;
}

// ===== In-Battle Compact Quick Food HUD Bar ([1] [2] [3]) =====
function updateHudQuickFoods(run) {
  const bar = byId("hud-quick-foods");
  if (!bar) return;
  const show = Boolean(run?.bag && ["battle", "explore"].includes(run.mode));
  bar.hidden = !show;
  if (!show) return;
  const sig = run.bag.quickFoods.map(id => {
    const c = id ? (run.bag.foods.find(f => f.id === id)?.count || 0) : 0;
    return (id || "_") + ":" + c;
  }).join("|") + "|" + Math.round((run.bag.fullness || 0) / 5);
  if (bar.dataset.sig === sig) return;
  bar.dataset.sig = sig;
  bar.innerHTML = [0, 1, 2].map(i => {
    const fid = run.bag.quickFoods[i];
    const spec = fid ? FOOD_BY_ID.get(fid) : null;
    const count = fid ? (run.bag.foods.find(f => f.id === fid)?.count || 0) : 0;
    return `<button type="button" class="quick-food-btn${spec ? "" : " empty"}" data-quick-food="${i}" title="${spec ? spec.name + "：" + spec.effect : "空料理槽（按 B 装配）"}">
      <kbd>${i + 1}</kbd>${spec ? `<img src="${spec.img}" alt="${spec.name}"><b>${count}</b>` : "<i>—</i>"}
    </button>`;
  }).join("");
}

// ===== Cloud Courtyard Teyvat Food Codex (X/456) =====
function showFoodCodex(cat = foodCodexCategory) {
  foodCodexCategory = cat || "all";
  const discSet = new Set(foodProfile.discovered || []);
  const cats = ["all", "恢复类料理", "攻击类料理", "防御类料理", "冒险类料理", "角色特殊料理", "专属饮品与炼金药剂", "活动限定料理"];
  const list = FOOD_DATA.filter(f => foodCodexCategory === "all" || f.category === foodCodexCategory);
  const tabs = `<div class="bag-food-filters">${cats.map(c =>
    `<button type="button" class="bag-mini-btn${foodCodexCategory === c ? " primary" : ""}" data-codex-cat="${c}">${c === "all" ? "全部 (456)" : c}</button>`
  ).join("")}</div>`;
  const grid = `<div class="bag-grid" style="max-height:52vh">${list.map(f => {
    const known = discSet.has(f.id);
    return `<div class="bag-card${known ? " equipped" : ""}" style="${known ? "" : "opacity:0.62"}">
      <div class="bag-card-head">
        <img class="food-icon" src="${f.img}" alt="${f.name}" loading="lazy">
        <div><strong>${f.name}</strong><small>${f.rarity}★ · ${f.hero ? f.hero + "特色" : f.category}</small></div>
      </div>
      <small class="bag-desc">${f.effect}</small>
    </div>`;
  }).join("")}</div>`;
  setView(dialog(`提瓦特美食图鉴 · 已收录 ${discSet.size} / ${FOOD_DATA.length}`,
    tabs + grid, action("返回烹饪台", "hub-home", true)), "backpack-overlay");
}
