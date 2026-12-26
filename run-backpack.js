"use strict";

// In-Run Roguelike Backpack System (武器随机拾取与精五 · 圣遗物自由搭配 · 天赋加点洗点 · 六命座星图 · 食物预留)

let backpackOpen = false;
let backpackTab = "weapons"; // "weapons" | "relics" | "talents" | "food"

function initRunBackpack(run) {
  const basicId = (typeof BASIC_WEAPONS !== "undefined" && BASIC_WEAPONS[run.weaponKind]) || run.role?.weapon;
  run.weaponRefinements = {};
  if (basicId) run.weaponRefinements[basicId] = 1;
  run.bag = {
    weapons: basicId ? [{id: basicId, refine: 1}] : [],
    relics: [],
    equippedRelics: {flower: null, feather: null, hourglass: null, cup: null, crown: null},
    talents: {normal: 1, skill: 1, burst: 1},
    talentPoints: 2, // Start with 2 points so players can customize their build immediately!
    foods: []        // Reserved for upcoming Food System
  };
  if (basicId && typeof equipWeapon === "function") {
    equipWeapon(run, basicId);
  }
  if (typeof initRunFoodBag === "function") initRunFoodBag(run);
  rebuildRunRelicLoadout(run);
}

function runWeaponRefineLevel(run, id) {
  const entry = run?.bag?.weapons?.find(w => w.id === id);
  return entry ? Math.max(1, Math.min(5, entry.refine || 1)) : 1;
}

// Roll a random weapon matching the active hero's weaponKind, weighted by adventure progress & tier
function rollRunWeaponId(run, tier = "normal") {
  const pool = Object.values(WEAPONS).filter(w => w.number && w.kind === run.weaponKind && w.rarity >= 3);
  if (!pool.length) return run.player.primary;
  const depth = run.areaIndex || 0;
  let r5Chance = tier === "boss" ? 0.42 : tier === "elite" ? 0.25 : tier === "forge" ? 0.35 : Math.min(0.22, 0.05 + depth * 0.05);
  let r4Chance = tier === "boss" ? 0.50 : tier === "elite" ? 0.55 : 0.48;
  const roll = Math.random();
  let targetRarity = roll < r5Chance ? 5 : roll < r5Chance + r4Chance ? 4 : 3;
  let candidates = pool.filter(w => w.rarity === targetRarity);
  if (!candidates.length) candidates = pool;
  return candidates[Math.floor(Math.random() * candidates.length)].id;
}

// Add a weapon picked up during the run; duplicates auto-refine (R1..R5), R5 duplicates grant coins
function addRunWeapon(run, weaponId, autoEquip = false) {
  if (!run.bag) initRunBackpack(run);
  const spec = WEAPONS[weaponId];
  if (!spec || !canEquipWeapon(run, weaponId)) return {status: "invalid"};
  const existing = run.bag.weapons.find(w => w.id === weaponId);
  if (existing) {
    if (existing.refine < 5) {
      existing.refine += 1;
      run.weaponRefinements[weaponId] = existing.refine;
      run.events.push({type: "message", text: `同名融合！${spec.name} 精炼提升至 精${existing.refine}`});
      if (autoEquip) equipWeapon(run, weaponId);
      return {status: "refined", refine: existing.refine, weapon: spec};
    }
    run.coins += 25;
    run.events.push({type: "message", text: `${spec.name} 已满精五，自动转化为 25 金币`});
    return {status: "maxed", weapon: spec};
  }
  run.bag.weapons.push({id: weaponId, refine: 1});
  run.weaponRefinements[weaponId] = 1;
  run.events.push({type: "message", text: `收入背包：${spec.name}（${spec.rarity}★）`});
  if (autoEquip || (WEAPONS[run.player.primary]?.rarity || 1) < spec.rarity) {
    equipWeapon(run, weaponId);
  }
  return {status: "added", refine: 1, weapon: spec};
}

function refineRunWeapon(run, weaponId) {
  if (!run.bag) return false;
  const entry = run.bag.weapons.find(w => w.id === weaponId);
  if (!entry || entry.refine >= 5) return false;
  entry.refine += 1;
  run.weaponRefinements[weaponId] = entry.refine;
  const spec = WEAPONS[weaponId];
  run.events.push({type: "message", text: `淬火成功！${spec?.name || "武器"} 精炼至 精${entry.refine}/5`});
  sound(run, "arm");
  return true;
}

function salvageRunWeapon(run, weaponId) {
  if (!run.bag || weaponId === run.player.primary) return false;
  const idx = run.bag.weapons.findIndex(w => w.id === weaponId);
  if (idx < 0) return false;
  const entry = run.bag.weapons[idx];
  const spec = WEAPONS[weaponId];
  const gain = Math.max(8, (spec?.rarity || 1) * 8 + (entry.refine - 1) * 6);
  run.bag.weapons.splice(idx, 1);
  run.coins += gain;
  run.events.push({type: "message", text: `分解 ${spec?.name || "武器"}，获得 ${gain} 金币`});
  return true;
}

// Roll and add an in-run relic to the backpack (auto-equips if slot is empty)
function addRunRelic(run, regionId = null, forcedRarity = 0) {
  if (!run.bag) initRunBackpack(run);
  if (typeof RELIC_SETS === "undefined" || !RELIC_SETS.length) return null;
  const reg = regionId || run.route?.[run.areaIndex] || "mondstadt";
  const regSets = RELIC_SETS.filter(s => s.region === reg);
  const pool = (regSets.length && Math.random() < 0.65) ? regSets : RELIC_SETS;
  const set = pool[Math.floor(Math.random() * pool.length)];
  const slots = Object.keys(RELIC_SLOT_LABEL);
  const slot = slots[Math.floor(Math.random() * slots.length)];
  const depth = run.areaIndex || 0;
  const rarity = forcedRarity || (Math.random() < Math.min(0.45, 0.14 + depth * 0.10) ? 5 : Math.random() < 0.72 ? 4 : 3);
  const item = (typeof newRelicItem === "function")
    ? newRelicItem(relicProfile, set, slot, Math.min(set.rarity || 5, rarity))
    : {id: "bag-relic-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6), set: set.id, slot, rarity, level: 0, main: "power", subs: []};
  run.bag.relics.push(item);
  if (!run.bag.equippedRelics[slot]) {
    run.bag.equippedRelics[slot] = item.id;
    rebuildRunRelicLoadout(run);
  }
  run.events.push({type: "message", text: `获得圣遗物：${set.name}·${RELIC_SLOT_LABEL[slot]}（${rarity}★）`});
  return item;
}

function equipRunRelic(run, itemId) {
  if (!run.bag) return;
  const item = run.bag.relics.find(r => r.id === itemId);
  if (!item) return;
  run.bag.equippedRelics[item.slot] = item.id;
  rebuildRunRelicLoadout(run);
}

function unequipRunRelic(run, slot) {
  if (!run.bag) return;
  run.bag.equippedRelics[slot] = null;
  rebuildRunRelicLoadout(run);
}

function autoEquipBestRelics(run) {
  if (!run.bag) return;
  const slots = Object.keys(RELIC_SLOT_LABEL);
  for (const slot of slots) {
    const cands = run.bag.relics.filter(r => r.slot === slot).sort((a, b) => (b.rarity - a.rarity) || ((b.level || 0) - (a.level || 0)));
    run.bag.equippedRelics[slot] = cands[0]?.id || null;
  }
  rebuildRunRelicLoadout(run);
}

// Recompute live run.relicActive.player stats & 2pc/4pc set bonuses from in-run Backpack equipped relics
function rebuildRunRelicLoadout(run) {
  if (!run.bag) return;
  const equipped = run.bag.equippedRelics;
  const items = Object.values(equipped).map(id => run.bag.relics.find(r => r.id === id)).filter(Boolean);
  const stats = {};
  const counts = new Map();
  const rules = [];
  const sets = [];
  const add = (key, val) => { if (key && Number.isFinite(val)) stats[key] = (stats[key] || 0) + val; };
  for (const item of items) {
    counts.set(item.set, (counts.get(item.set) || 0) + 1);
    if (typeof item.main === "string" && typeof relicMainValue === "function") {
      add(item.main, relicMainValue(item));
    } else if (item.main?.stat) {
      add(item.main.stat, item.main.value || 0);
    }
    for (const sub of (item.subs || [])) {
      if (sub?.stat) add(sub.stat, typeof relicSubValue === "function" ? relicSubValue(item, sub) : (sub.value || 0));
    }
  }
  for (const [setId, count] of counts.entries()) {
    const set = typeof RELIC_BY_ID !== "undefined" ? RELIC_BY_ID.get(setId) : null;
    if (!set) continue;
    const single = set.slots?.length === 1;
    if (count >= 2 || single) {
      if (set.stat) add(set.stat, set.value || 0);
      sets.push({set, count, active4: count >= 4 || single});
    }
    if (count >= 4 || single) rules.push(set);
  }
  const prev = run.relicActive?.player;
  if (!run.relicActive) run.relicActive = {player: null, partner: null};
  run.relicActive.player = {
    owner: "hero:" + (run.role?.name || ""),
    items,
    stats,
    counts,
    sets,
    rules,
    ready: prev?.ready instanceof Map ? prev.ready : new Map(),
    buffs: prev?.buffs instanceof Map ? prev.buffs : new Map(),
    activations: prev?.activations || {}
  };
  if (typeof syncWeaponLimits === "function") syncWeaponLimits(run);
}

// Grant room-clear / boss / elite loot directly into the Roguelike loop
function grantRoguelikeRoomRewards(run, room) {
  if (!run.bag || run.practice || run.elementTrial || run.terrainTrial || run.bossTrial) return;
  const isBoss = room.type === "boss";
  const isElite = room.type === "elite";
  // Digest fullness on room clear & drop random Genshin food!
  run.bag.fullness = Math.max(0, (run.bag.fullness || 0) - 35);
  if (typeof rollRunFoodId === "function" && typeof addRunFood === "function" && (isBoss || isElite || Math.random() < 0.55)) {
    const fid = rollRunFoodId(run);
    if (fid) addRunFood(run, fid, isBoss ? 2 : 1);
  }
  // 1. Talent points
  if (isBoss) {
    run.bag.talentPoints += 2;
    run.events.push({type: "message", text: "击败首领！获得 天赋启迪点 +2（按 B 打开背包加点）"});
  } else if (isElite || Math.random() < 0.35) {
    run.bag.talentPoints += 1;
    run.events.push({type: "message", text: "战斗感悟！获得 天赋启迪点 +1"});
  }
  // 2. Random Relic drop
  if (isBoss || isElite || Math.random() < 0.42) {
    addRunRelic(run, run.route?.[run.areaIndex], isBoss ? 5 : isElite ? 4 : 0);
  }
  // 3. Random Weapon drop on floor (ready to pick up!)
  if (isBoss || isElite || Math.random() < 0.48) {
    const wid = rollRunWeaponId(run, isBoss ? "boss" : isElite ? "elite" : "normal");
    if (wid) {
      const pt = findOpenPoint(run, FIELD.width * 0.5 + (Math.random() - 0.5) * 90, FIELD.height * 0.5 + (Math.random() - 0.5) * 60, 20);
      room.drops.push({kind: "weapon", weapon: wid, x: pt.x, y: pt.y, radius: 14});
    }
  }
}

// ===== In-Run Backpack Modal UI =====
function canOpenBackpack() {
  return Boolean(run && ["battle", "explore", "passage", "hub"].includes(run.mode) && !run.bossScene);
}

function openBackpack(tab = backpackTab) {
  if (!canOpenBackpack()) return;
  if (!run.bag) initRunBackpack(run);
  backpackOpen = true;
  backpackTab = tab || "weapons";
  if (typeof clearInput === "function") clearInput();
  renderBackpackView();
}

function closeBackpack() {
  if (!backpackOpen) return;
  backpackOpen = false;
  lastView = null;
  if (typeof updateView === "function") updateView();
}

function toggleBackpack() {
  if (backpackOpen && !overlay.hidden && overlay.classList.contains("backpack-overlay")) closeBackpack();
  else { backpackOpen = false; openBackpack(); }
}

function renderBackpackView() {
  const heroName = run.role?.name || "角色";
  const cLv = typeof heroConstellationLevel === "function" ? heroConstellationLevel(heroName) : 0;
  const tabs = [
    {id: "weapons", label: `武器 (${run.bag.weapons.length})`},
    {id: "relics", label: `圣遗物 (${run.bag.relics.length})`},
    {id: "talents", label: `天赋与命座 (C${cLv}${run.bag.talentPoints ? " · +" + run.bag.talentPoints : ""})`},
    {id: "food", label: `食物 (${(run.bag.foods || []).reduce((s, f) => s + f.count, 0)})`}
  ];
  const tabBar = `<div class="bag-tabs">${tabs.map(t =>
    `<button type="button" class="bag-tab${backpackTab === t.id ? " active" : ""}" data-bag-tab="${t.id}">${t.label}</button>`
  ).join("")}</div>`;

  let body = "";
  if (backpackTab === "weapons") {
    const curId = run.player.primary || run.player.weapon || (typeof BASIC_WEAPONS !== "undefined" && BASIC_WEAPONS[run.weaponKind]);
    const curSpec = WEAPONS[curId] || WEAPONS[BASIC_WEAPONS?.[run.weaponKind]] || Object.values(WEAPONS)[0];
    const curRef = runWeaponRefineLevel(run, curSpec.id || curId);
    const subStatStr = (curSpec.substat && curSpec.substat !== "无" && curSpec.subvalue && curSpec.subvalue !== "—")
      ? ` · ${curSpec.substat} ${curSpec.subvalue}` : "";
    const mythicSpec = typeof FORGED_MYTHIC_WEAPONS !== "undefined" ? FORGED_MYTHIC_WEAPONS[run.weaponKind] : null;
    const fuseMaterials = (run.bag.weapons || []).filter(w => w.id !== curId && (WEAPONS[w.id]?.rarity || 1) >= 3);
    const mythicHtml = run.player?.forgedWeapon
      ? `<div class="constellation-reward-banner">✦ 已融合神武：<strong>【${run.player.forgedWeapon.name}】</strong><small>${run.player.forgedWeapon.desc}</small></div>`
      : (mythicSpec ? `<div class="bag-current-bar" style="border-color:#e5c37a">
          <div><strong>✦ 融合锻造：可锻造异形神武【${mythicSpec.name}】</strong>
          <small>${mythicSpec.desc}（需背包中额外持有 2 把 3★ 及以上非当前武器：当前 ${fuseMaterials.length}/2）</small></div>
          <button type="button" class="action primary" data-bag-action="forge-mythic-weapon"${fuseMaterials.length < 2 ? " disabled" : ""}>融合锻造</button>
        </div>` : "");
    body = `${mythicHtml}<div class="bag-current-bar">
      ${typeof weaponThumb === "function" ? weaponThumb(curSpec) : ""}
      <div><strong>当前装备：${curSpec.name}（${curSpec.rarity}★ · 精${curRef}/5）</strong>
      <small>基础攻击 ${curSpec.baseAttack || curSpec.shot}${subStatStr} · 精炼加成 +${(curRef - 1) * 10}%</small>
      <small>${curSpec.passiveName ? "【" + curSpec.passiveName + "】" : ""}${typeof weaponPassiveText === "function" ? weaponPassiveText(curSpec, 2) : curSpec.description}</small></div>
    </div>
    <div class="bag-grid">${run.bag.weapons.map(entry => {
      const w = WEAPONS[entry.id];
      if (!w) return "";
      const active = entry.id === curId;
      return `<div class="bag-card${active ? " equipped" : ""}">
        <div class="bag-card-head">${typeof weaponThumb === "function" ? weaponThumb(w) : ""}
          <div><strong>${w.name}</strong><small>${w.rarity}★ · 精${entry.refine}/5 · 攻 ${w.baseAttack || w.shot}</small></div>
        </div>
        <small class="bag-desc">${w.passiveName ? "【" + w.passiveName + "】" : ""}${w.description}</small>
        <div class="bag-card-actions">
          ${active ? '<span class="bag-badge">已装备</span>' : `<button type="button" class="action primary" data-bag-action="equip-weapon" data-id="${entry.id}">装备</button>`}
          ${!active && entry.id !== BASIC_WEAPONS[run.weaponKind] ? `<button type="button" class="action" data-bag-action="salvage-weapon" data-id="${entry.id}">分解 +${Math.max(8, w.rarity * 8 + (entry.refine - 1) * 6)}金</button>` : ""}
        </div>
      </div>`;
    }).join("")}</div>`;
  } else if (backpackTab === "relics") {
    const slots = Object.keys(RELIC_SLOT_LABEL);
    const activeSets = (run.relicActive?.player?.sets || []).map(s =>
      `<span class="bag-set-pill">${s.set.name} (${s.count}件${s.active4 ? " · 4件套生效" : " · 2件套生效"})</span>`
    ).join("") || '<span class="bag-muted">尚未凑齐 2 件套（本局拾取或奇遇可获得更多圣遗物）</span>';
    const equippedHtml = `<div class="bag-relic-slots">${slots.map(slot => {
      const id = run.bag.equippedRelics[slot];
      const item = id ? run.bag.relics.find(r => r.id === id) : null;
      const set = item && RELIC_BY_ID.get(item.set);
      return `<div class="bag-slot${item ? " filled" : ""}">
        <small>${RELIC_SLOT_LABEL[slot]}</small>
        ${item && set ? `<img class="relic-icon small" src="${relicIcon(set, slot)}" alt="${set.name}">
          <strong>${set.name}</strong><small>${item.rarity}★</small>
          <button type="button" class="bag-mini-btn" data-bag-action="unequip-relic" data-id="${slot}">卸下</button>`
        : '<span class="bag-muted">空槽</span>'}
      </div>`;
    }).join("")}</div>`;
    const listHtml = run.bag.relics.length ? `<div class="bag-grid">${run.bag.relics.map(item => {
      const set = RELIC_BY_ID.get(item.set);
      if (!set) return "";
      const isEq = run.bag.equippedRelics[item.slot] === item.id;
      return `<div class="bag-card${isEq ? " equipped" : ""}">
        <div class="bag-card-head">
          <img class="relic-icon small" src="${relicIcon(set, item.slot)}" alt="${set.name}">
          <div><strong>${set.name} · ${RELIC_SLOT_LABEL[item.slot]}</strong><small>${item.rarity}★ · 2件:${set.two?.label || ""}</small></div>
        </div>
        <div class="bag-card-actions">
          ${isEq ? '<span class="bag-badge">已装备</span>' : `<button type="button" class="action primary" data-bag-action="equip-relic" data-id="${item.id}">装配</button>`}
        </div>
      </div>`;
    }).join("")}</div>` : '<p class="bag-empty">本局暂未拾取圣遗物。击败精英、首领或触发【遗珍秘匣】奇遇即可获得！</p>';
    body = `<div class="bag-relic-top"><div class="bag-set-bar">${activeSets}</div>
      <button type="button" class="action" data-bag-action="auto-relics">一键最优搭配</button></div>${equippedHtml}${listHtml}`;
  } else if (backpackTab === "talents") {
    const pts = run.bag.talentPoints || 0;
    const cBonus = typeof constellationBonuses === "function" ? constellationBonuses(run) : {normalLv:0,skillLv:0,burstLv:0};
    const rows = [
      {slot: "normal", name: "普通攻击 / 重击", bonus: cBonus.normalLv},
      {slot: "skill", name: "元素战技 (F)", bonus: cBonus.skillLv},
      {slot: "burst", name: "元素爆发 (G)", bonus: cBonus.burstLv}
    ];
    const activeHtml = rows.map(r => {
      const base = run.bag.talents[r.slot] || 1;
      const eff = base + r.bonus;
      const pct = Math.round((eff - 1) * 7.5);
      return `<div class="bag-talent-row">
        <div><strong>${r.name}</strong><small>Lv.${base}${r.bonus ? ` <b style="color:#7ceeff">+${r.bonus}</b>` : ""}（伤害倍率 +${pct}%）</small></div>
        <button type="button" class="action${pts > 0 && base < 10 ? " primary" : ""}" data-bag-action="up-talent" data-id="${r.slot}"${pts <= 0 || base >= 10 ? " disabled" : ""}>+1 升级</button>
      </div>`;
    }).join("");
    const passives = (typeof CHARACTER_TALENTS !== "undefined" && CHARACTER_TALENTS[heroName]) || [];
    const passiveHtml = passives.slice(0, 4).map(p =>
      `<div class="bag-passive-item"><strong>${p.name}</strong><small>${p.detail}</small></div>`
    ).join("") || '<small class="bag-muted">暂无固有天赋说明</small>';
    const cList = typeof heroConstellationList === "function" ? heroConstellationList(heroName) : [];
    const uStars = typeof constellationProfile !== "undefined" ? (constellationProfile.universalStars || 0) : 0;
    const constHtml = cList.map((c, idx) => {
      const unlocked = idx < cLv;
      return `<div class="bag-const-item${unlocked ? " unlocked" : ""}">
        <strong>${unlocked ? "★" : "☆"} ${idx + 1}命 · ${c.name}</strong>
        <small>${c.desc}</small>
      </div>`;
    }).join("");
    body = `<div class="bag-split">
      <div class="bag-col">
        <div class="bag-col-head"><strong>主动天赋（可用点数：${pts}）</strong>
          <button type="button" class="bag-mini-btn" data-bag-action="reset-talents">免费洗点</button></div>
        ${activeHtml}
        <div class="bag-col-head" style="margin-top:10px"><strong>原神固有天赋（自动生效）</strong></div>
        ${passiveHtml}
      </div>
      <div class="bag-col">
        <div class="bag-col-head"><strong>命之座（${heroName} · ${cLv}/6 命）</strong>
          ${uStars > 0 && cLv < 6 ? `<button type="button" class="bag-mini-btn primary" data-bag-action="spend-star">消耗通用命星 +1 (余${uStars})</button>` : `<small class="bag-muted">通关冒险永久 +1 命</small>`}
        </div>
        ${constHtml}
      </div>
    </div>`;
  } else {
    body = typeof renderBackpackFoodTab === "function" ? renderBackpackFoodTab(run) : '<p class="bag-empty">食物系统加载中…</p>';
  }

  setView(dialog(`行囊背包 · ${heroName}（金币 ${run.coins}）`, tabBar + `<div class="bag-body">${body}</div>`,
    action("关闭背包 (B / Esc)", "close-backpack", true)), "backpack-overlay");
}

function handleBackpackAction(button) {
  if (typeof handleBackpackFoodAction === "function" && handleBackpackFoodAction(button)) return true;
  if (button.dataset.bagTab) {
    backpackTab = button.dataset.bagTab;
    renderBackpackView();
    return true;
  }
  const act = button.dataset.bagAction;
  const id = button.dataset.id;
  if (!act) return false;
  if (act === "equip-weapon") {
    equipWeapon(run, id);
    renderBackpackView();
    return true;
  }
  if (act === "salvage-weapon") {
    salvageRunWeapon(run, id);
    renderBackpackView();
    return true;
  }
  if (act === "forge-mythic-weapon") {
    const curId = run.player.primary;
    const mythicSpec = typeof FORGED_MYTHIC_WEAPONS !== "undefined" ? FORGED_MYTHIC_WEAPONS[run.weaponKind] : null;
    const mats = (run.bag.weapons || []).filter(w => w.id !== curId && (WEAPONS[w.id]?.rarity || 1) >= 3);
    if (mythicSpec && mats.length >= 2 && !run.player.forgedWeapon) {
      for (const m of mats.slice(0, 2)) {
        const idx = run.bag.weapons.findIndex(w => w.id === m.id);
        if (idx >= 0) run.bag.weapons.splice(idx, 1);
      }
      run.player.forgedWeapon = mythicSpec;
      sound(run, "arm");
      run.events.push({type: "message", text: `✦ 融合成功！获得异形神武【${mythicSpec.name}】！`});
      renderBackpackView();
    }
    return true;
  }
  if (act === "equip-relic") {
    equipRunRelic(run, id);
    renderBackpackView();
    return true;
  }
  if (act === "unequip-relic") {
    unequipRunRelic(run, id);
    renderBackpackView();
    return true;
  }
  if (act === "auto-relics") {
    autoEquipBestRelics(run);
    renderBackpackView();
    return true;
  }
  if (act === "up-talent" && run.bag.talentPoints > 0) {
    const cur = run.bag.talents[id] || 1;
    if (cur < 10) {
      run.bag.talents[id] = cur + 1;
      run.bag.talentPoints -= 1;
      renderBackpackView();
    }
    return true;
  }
  if (act === "reset-talents") {
    const spent = (run.bag.talents.normal - 1) + (run.bag.talents.skill - 1) + (run.bag.talents.burst - 1);
    run.bag.talents = {normal: 1, skill: 1, burst: 1};
    run.bag.talentPoints += spent;
    renderBackpackView();
    return true;
  }
  if (act === "spend-star") {
    if (typeof spendUniversalStar === "function" && spendUniversalStar(run.role?.name)) {
      renderBackpackView();
    }
    return true;
  }
  return false;
}
