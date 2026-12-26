"use strict";

const byId = id => document.getElementById(id);
const canvas = byId("arena");
const overlay = byId("overlay");
const viewport = byId("viewport");
const announcement = byId("announcement");
const talentAlerts = byId("talent-alerts");
const pauseButton = byId("pause");
const soundButton = byId("sound");
const reduceMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const render = makeRenderer(canvas);
const keys = new Set();
const input = {x: 0, y: 0, aim: {x: 480, y: 190, visible: false}, firing: false, dash: false, core: false,
  autoAttack:false,autoTap:false,manualOverride:false,manualTap:false};
const hubProfile=loadHubProfile();
const relicProfile=loadRelicProfile();
saveRelicProfile();
let selectedPortrait=PORTRAIT_FILES.find(entry=>entry[0]===hubProfile.hero)||PORTRAIT_FILES[0];
let run = newRun("scout", selectedPortrait);
let messageUntil = 0;
let mouseFire = false;
let stick = null;
let aimFinger = null;
let autoFinger = null;
let practiceSelection = null;
const gameAudio = new GameAudio();
const audioPreferenceKey="frostline-audio-v2";
let audioEnabled=true;
let audioVolume=.8;
try {
  const saved=JSON.parse(localStorage.getItem(audioPreferenceKey));
  if (saved) {
    audioEnabled=saved.enabled!==false;
    if (Number.isFinite(saved.volume)) audioVolume=clamp(saved.volume,0,1);
  }
} catch {}
gameAudio.enabled=audioEnabled;
gameAudio.volume=audioVolume;
let lastTime = performance.now();
let lastView;
let lastBoss = null;
let lastLoadout = "";
let suspendedMode;
let starterWeapon=canEquipWeapon(run,hubProfile.weapon)?hubProfile.weapon:null;
let arsenalOpen = false;
let portraitDraft = null;
let partnerDraft;
let talentAlertRun;
const careerKey = "frostline-career-v1";
const partnerKey = "frostline-partner-v1";
const partnerSetup = loadPartnerSetup();
let selectedPartner = PARTNERS.get(partnerSetup.id) || null;
let lastPartner = null;
const combatPreferenceKey="frostline-combat-feedback-v1";
const combatPreferences=loadCombatPreferences();
Object.assign(run.feel,combatPreferences);

function loadCombatPreferences() {
  try {
    const data=JSON.parse(localStorage.getItem(combatPreferenceKey));
    return {assist:data?.assist!==false,shakeEnabled:data?.shakeEnabled!==false};
  } catch {
    return {assist:true,shakeEnabled:true};
  }
}

function setCombatPreference(key) {
  combatPreferences[key]=!combatPreferences[key];
  Object.assign(run.feel,combatPreferences);
  if (!run.feel.assist) run.feel.target=null;
  try { localStorage.setItem(combatPreferenceKey,JSON.stringify(combatPreferences)); } catch {}
  updateCombatPreferenceButtons();
  if (isPlaying() && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
}

function updateCombatPreferenceButtons() {
  for (const [id,key] of [["aim-assist","assist"],["screen-shake","shakeEnabled"]]) {
    const button=byId(id),enabled=combatPreferences[key];
    button.setAttribute("aria-pressed",String(enabled));
    button.querySelector("span").textContent=enabled?"开":"关";
  }
}

function loadPartnerSetup() {
  const defaults = {id: "", auto: true, autoBurst:false, weapons: {}};
  try {
    const stored = localStorage.getItem(partnerKey);
    if (PARTNERS.has(stored)) return {...defaults, id: stored};
    const setup = JSON.parse(stored);
    return {id: PARTNERS.has(setup?.id) ? setup.id : "", auto: setup?.auto !== false, autoBurst:setup?.autoBurst===true,
      weapons: Object.fromEntries(Object.entries(setup?.weapons || {}).filter(([id, weapon]) =>
        canEquipPartnerWeapon(PARTNERS.get(id), weapon)))};
  } catch {
    return defaults;
  }
}

function savePartnerSetup() {
  partnerSetup.id = selectedPartner?.id || "";
  try {
    localStorage.setItem(partnerKey, JSON.stringify(partnerSetup));
  } catch {
    // Local file storage may be blocked. The current selection is still usable.
  }
}

function loadCareer() {
  try {
    const value = JSON.parse(localStorage.getItem(careerKey));
    if (Number.isSafeInteger(value?.wins) && value.wins >= 0) {
      return {wins:value.wins,best:Number.isFinite(value.best)&&value.best>0?value.best:null,fullWins:Number.isSafeInteger(value.fullWins)?Math.max(0,value.fullWins):0,endlessRecord:Number.isSafeInteger(value.endlessRecord)?Math.max(0,value.endlessRecord):0,recordedIds:Array.isArray(value.recordedIds)?value.recordedIds.slice(-100):[]};
    }
  } catch {
    // Some browsers restrict storage for local files.
  }
  return {wins:0,best:null,fullWins:0,endlessRecord:0,recordedIds:[]};
}

const career = loadCareer();

function saveCareer() {
  try{localStorage.setItem(careerKey,JSON.stringify(career));}catch{}
}

function recordVictory() {
  if(run.recorded||run.bossTrial||run.endless||career.recordedIds.includes(run.adventureId))return;
  run.recorded=true;career.wins++;
  if(run.adventureMode==="full")career.fullWins++;
  if (typeof awardVictoryConstellation === "function") {
    run.constellationReward = awardVictoryConstellation(run.role?.name);
  }
  if(run.adventureId){career.recordedIds.push(run.adventureId);career.recordedIds=career.recordedIds.slice(-100);}
  career.best=Math.min(career.best??Infinity,run.elapsed);saveCareer();
}

function clearInput() {
  keys.clear();
  input.firing = input.fireTap = input.heavy = input.heavyTap = input.dash = input.core = input.skill = input.ultimate = input.interact = input.swap = mouseFire = false;
  input.partnerSkill = input.partnerBurst = false;
  if (run.player.special) run.player.special.charge = null;
  if (run.player.gallery) run.player.gallery.charge = null;
  input.x=input.y=0;
  input.aimScreen=null;
  input.aim.visible = false;
  input.autoAttack=input.autoTap=input.manualOverride=input.manualTap=false;
  stick = aimFinger = autoFinger = input.joystick = null;
  clearCombatInputs(run);
}

function playSound(event) {
  if (!audioEnabled || document.hidden) return;
  gameAudio.play(event,run.player);
}

function enableAudio() {
  if (!audioEnabled) return;
  try {gameAudio.unlock();}
  catch {
    audioEnabled=false;
    gameAudio.enabled=false;
    setSoundButton();
  }
}

function saveAudioPreferences() {
  try {localStorage.setItem(audioPreferenceKey,JSON.stringify({enabled:audioEnabled,volume:audioVolume}));}
  catch {}
}

function setSoundButton() {
  soundButton.setAttribute("aria-pressed",String(audioEnabled));
  soundButton.querySelector("span").textContent=audioEnabled?"开":"关";
  byId("audio-volume").value=Math.round(audioVolume*100);
  byId("audio-volume").setAttribute("aria-valuetext",Math.round(audioVolume*100)+"%");
}

function say(text, seconds = 2.15) {
  announcement.textContent = text;
  announcement.hidden = false;
  messageUntil = performance.now() + seconds * 1000;
}

function showTalentAlert(event, now) {
  const existing = Array.from(talentAlerts.children).find(item => item.dataset.name === event.name);
  if (existing) existing.remove();
  const notice = document.createElement("div");
  const title = document.createElement("strong");
  const detail = document.createElement("span");
  notice.dataset.name = event.name;
  notice.dataset.until = now + 2450;
  title.textContent = event.name;
  detail.textContent = event.detail;
  notice.append(title, detail);
  talentAlerts.prepend(notice);
  if (talentAlerts.children.length > 3) talentAlerts.lastElementChild.remove();
}

function renderCharacterTalents(rules) {
  const detail = byId("character-talents");
  const list = byId("character-talent-list");
  detail.hidden = !rules?.length;
  list.replaceChildren();
  for (const rule of rules || []) {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = rule.name;
    if (rule.adapted) term.title = "按地牢内的补给和探索机制实现";
    description.textContent = rule.detail;
    list.append(term, description);
  }
}

function setView(html, name = "") {
  overlay.className = "overlay " + name;
  overlay.innerHTML = html;
  overlay.hidden = !html;
  if (html && name !== "route-overlay") {
    overlay.querySelector("button.primary")?.focus({preventScroll: true});
  }
}

function routeCard(id) {
  const area = AREAS[id];
  const image = LAYOUTS[area.rooms[0].layout].scene.image;
  const mobs=REGION_MONSTER_POOLS[id],leaders=REGION_WORLD_BOSSES[id],weekly=REGION_WEEKLY_BOSSES[id];
  const names=ids=>ids.map(kind=>ENEMIES[kind].name).join("、");
  const roster=`小怪：${names(mobs)}&#10;地区首领：${names(leaders)}&#10;周本首领：${names(weekly)}`;
  return `<button type="button" class="route-card ${id}" data-route="${id}" style="--route:${area.color}" title="${roster}">
    <span class="route-art" aria-hidden="true"><img src="${encodeURI(image)}" alt="" decoding="async"></span>
    <span class="route-caption"><strong>${area.name}</strong><small>${area.subtitle} · ${REGION_TERRAIN_LABELS[id]}</small><small>${mobs.length} 小怪 · ${leaders.length} 地区首领 · ${weekly.length} 周本</small><span class="route-arrow" aria-hidden="true">↗</span></span>
  </button>`;
}

let travelMode=releasePreferences.departed?"full":"quick";
function showTravelPicker() {
  const quick=travelMode==="quick",saved=getAdventureCheckpoint();
  setView(`<div class="route-picker hub-travel">
    <div class="screen-heading"><h3>冒险家协会 · 出征</h3><p>选择冒险方式和历练首站。</p></div>
    ${saved?`<div class="adventure-resume"><div><strong>${saved.backup?"找到备用存档":"继续上次历练"}</strong><small>${adventureCheckpointText(saved)}。开启新历练会覆盖本存档。</small></div>${action("继续历练","adventure-resume")}</div>`:""}
    ${endlessUnlocked()?`<div class="endless-entry">${action("无尽挑战 · 最高 "+career.endlessRecord+" 波","endless-start",false)}</div>`:""}
    <div class="travel-mode-options" role="group" aria-label="冒险方式">
      <button type="button" class="action travel-mode${quick?" active":""}" data-action="travel-mode-quick" aria-pressed="${quick}"><strong>快速冒险</strong><small>3 个地区 · 每区 3 场普通战、1 场周本、可选一条支路</small></button>
      <button type="button" class="action travel-mode${!quick?" active":""}" data-action="travel-mode-full" aria-pressed="${!quick}"><strong>完整冒险</strong><small>8 个地区 · 全区域场景及独立支路</small></button>
    </div>
    ${difficultyCards()}${typeof dailyFactorBannerHtml==="function"?dailyFactorBannerHtml():""}<div class="route-crew">
      ${portraitImage(selectedPortrait,"route-portrait")}
      <div><strong>${selectedPortrait[0]} · ${WEAPONS[starterWeapon||run.role.weapon].name}</strong>
        <small>伙伴 ${selectedPartner?.name||"独自出发"} · ${hubMealText()}</small></div>
    </div>
    <div class="route-options">${REGION_ORDER.map(routeCard).join("")}</div>
    <div class="route-arsenal">${action("返回庭院","hub-close",false)}</div>
  </div>`,"route-overlay hub-travel-overlay");
}

function showRoute() {leaveHubPanel();}

function portraitUrl(entry) {
  return "主C像素图/" + encodeURIComponent(entry[1]);
}

function portraitImage(entry, cssClass = "") {
  return `<img class="${cssClass}" src="${portraitUrl(entry)}" alt="" loading="lazy" decoding="async">`;
}

function showPortraitPicker() {
  if (run.mode !== "route") return;
  portraitDraft = selectedPortrait;
  const form = `<div class="arsenal-filters"><label>搜索角色<input id="portrait-search" type="search" autocomplete="off" placeholder="角色名或武器类型"></label></div>
    <p id="portrait-status" class="arsenal-count" aria-live="polite"></p>
    <div id="portrait-list" class="portrait-list" aria-label="图鉴角色"></div>`;
  const buttons = action("确认选择", "apply-portrait") + action("返回尘歌壶", "close-portraits", false);
  setView(dialog("选择角色", form, buttons), "arsenal-overlay");
  byId("portrait-search").addEventListener("input", renderPortraitChoices);
  renderPortraitChoices();
}

function portraitMatches(entry, search) {
  return entry[0].includes(search) || ARSENAL_TYPES[entry[2]].label.includes(search);
}

function renderPortraitChoices() {
  const search = byId("portrait-search").value.trim();
  const list = byId("portrait-list");
  const choices = PORTRAIT_FILES.map((entry, index) => ({entry, index})).filter(({entry}) => portraitMatches(entry, search));
  list.innerHTML = choices.map(({entry, index}) =>
    `<button type="button" class="action portrait-card" data-portrait-choice="${index}">
      ${portraitImage(entry)}<strong>${entry[0]}</strong><small>${ARSENAL_TYPES[entry[2]].label}</small>
    </button>`).join("");
  list.scrollTop = 0;
  updatePortraitPicker();
}

function updatePortraitPicker() {
  for (const button of overlay.querySelectorAll("[data-portrait-choice]")) {
    button.setAttribute("aria-pressed", String(PORTRAIT_FILES[button.dataset.portraitChoice] === portraitDraft));
  }
  const search = byId("portrait-search").value.trim();
  const count = PORTRAIT_FILES.filter(entry => portraitMatches(entry, search)).length;
  setText("portrait-status", "已选 " + portraitDraft[0] + " · " + ARSENAL_TYPES[portraitDraft[2]].label + " · " + count + " 名角色");
}

function closePortraitPicker(apply = false) {
  if (!portraitDraft) return;
  if (apply) {
    const arrival={x:run.player.x,y:run.player.y};
    selectedPortrait = portraitDraft;
    run = newRun("scout", selectedPortrait);
    Object.assign(run.feel,combatPreferences);
    if (!canEquipWeapon(run, starterWeapon)) starterWeapon = null;
    prepareHub(run,arrival);
  }
  portraitDraft = null;
  syncPlayerAvatar();
  showRoute();
  updateHUD();
}

function syncPlayerAvatar() {
  const file = selectedPortrait[1];
  run.player.appearance = file;
  loadAvatar(file);
}

function showPartnerPicker() {
  if (run.mode !== "route") return;
  partnerDraft = selectedPartner;
  const roles = Object.keys(PARTNER_SKILLS).map(role => `<option value="${role}">${role}</option>`).join("");
  const form = `<div class="arsenal-filters">
      <label>搜索伙伴<input id="partner-search" type="search" autocomplete="off" placeholder="名字、元素或武器"></label>
      <label>定位<select id="partner-role"><option value="">全部定位</option>${roles}</select></label>
    </div>
    <p id="partner-choice-status" class="arsenal-count" aria-live="polite"></p>
    <label id="partner-auto-option" class="partner-auto"><input type="checkbox" id="partner-auto"${partnerSetup.auto ? " checked" : ""}>
      自动释放战技 <small>${actionKeyLabel("partnerSkill")} 手动战技</small></label>
    <label id="partner-auto-burst-option" class="partner-auto"><input type="checkbox" id="partner-auto-burst"${partnerSetup.autoBurst ? " checked" : ""}> 自动释放大招 <small>关闭时保留充能，${actionKeyLabel("partnerBurst")} 手动大招</small></label>
    <div id="partner-list" class="portrait-list partner-list" aria-label="伙伴列表"></div>`;
  const buttons = action("确认选择", "apply-partner") + action("返回尘歌壶", "close-partners", false);
  setView(dialog("选择随行伙伴", form, buttons), "arsenal-overlay");
  byId("partner-search").addEventListener("input", renderPartnerChoices);
  byId("partner-role").addEventListener("change", renderPartnerChoices);
  renderPartnerChoices();
}

function renderPartnerChoices() {
  const search = byId("partner-search").value.trim();
  const role = byId("partner-role").value;
  const choices = PARTNER_ROSTER.filter(entry => (!role || entry.role === role)
    && [entry.name, entry.element, entry.weapon].some(value => value.includes(search)));
  const list = byId("partner-list");
  list.innerHTML = `<button type="button" class="action portrait-card partner-solo" data-partner-choice="">
    <strong>独自出发</strong><small>无随行伙伴</small></button>` + choices.map(entry =>
    `<button type="button" class="action portrait-card" data-partner-choice="${entry.id}">
      <img src="${partnerPortraitUrl(entry)}" alt="" loading="lazy" decoding="async">
      <strong>${entry.name}</strong><small>${entry.element} · ${entry.role}</small>
    </button>`).join("");
  list.scrollTop = 0;
  list.dataset.count = choices.length;
  updatePartnerPicker();
}

function updatePartnerPicker() {
  const id = partnerDraft?.id || "";
  for (const button of overlay.querySelectorAll("[data-partner-choice]")) {
    button.setAttribute("aria-pressed", String(button.dataset.partnerChoice === id));
  }
  const count = byId("partner-list").dataset.count;
  const loadout = partnerDraft && partnerLoadout(partnerDraft, partnerSetup.weapons[id]);
  let detail = "独自出发";
  if (loadout) {
    const {skill, burst} = loadout;
    detail = `${partnerDraft.name} · ${partnerDraft.weapon}。战技 ${skill.name} · ${describePartnerSkill(partnerDraft, skill)} 大招 ${burst.name} · ${describePartnerBurst(partnerDraft, burst)}`;
  }
  byId("partner-auto-option").hidden = !partnerDraft;
  byId("partner-auto-burst-option").hidden=!partnerDraft;
  setText("partner-choice-status", count + " 位可选 · " + detail);
}

function closePartnerPicker(apply = false) {
  if (partnerDraft === undefined) return;
  if (apply) {
    selectedPartner = partnerDraft;
    partnerSetup.auto = byId("partner-auto").checked;
    partnerSetup.autoBurst=byId("partner-auto-burst").checked;
    savePartnerSetup();
  }
  partnerDraft = undefined;
  showRoute();
}

function updatePartnerHUD() {
  const partner = run.partner;
  if (lastPartner !== partner) {
    lastPartner = partner;
    byId("partner-panel").hidden = !partner;
    byId("key-guide-partner").hidden = !partner;
    if (partner) {
      byId("partner-portrait-image").src = partnerPortraitUrl(partner.entry);
      setText("partner-name", partner.entry.name);
      byId("partner-skill-auto-live").checked=partner.autoSkill;
      byId("partner-burst-auto-live").checked=partner.autoBurst;
      setText("partner-detail", partner.entry.role + " · " + partner.skill.name);
      setText("partner-skill-detail", describePartnerSkill(partner.entry, partner.skill));
      setText("partner-burst-name", partner.burst.name);
      setText("partner-burst-detail", describePartnerBurst(partner.entry, partner.burst));
      byId("partner-weapon").innerHTML = weaponThumb(partner.weapon) + `<strong>${partner.weapon.name}</strong>`;
    }
  }
  const touchSkill = byId("touch-partner");
  const touchBurst = byId("touch-partner-burst");
  const outsideBattle = !partner || run.mode !== "battle";
  touchSkill.hidden = touchBurst.hidden = outsideBattle;
  if (!partner) return;
  const target=run.enemies.find(e=>e.id===partner.targetId && e.hp>0);
  setText("partner-target","目标 · "+(target?ENEMIES[target.kind].name:partner.cast?.target===run.player?"主角":"待命"));
  const wait = Math.max(0, partner.readyAt - run.time);
  touchSkill.disabled = wait > 0 || run.cleared > 0 || !!partner.cast;
  touchBurst.disabled = partner.charge < PARTNER_BURST_MAX || run.cleared > 0 || !!partner.cast;
  let status = wait > 0 ? "冷却 " + Math.ceil(wait) + " 秒" : partner.autoSkill ? "就绪 · 自动释放 / "+actionKeyLabel("partnerSkill") : "就绪 · 按 "+actionKeyLabel("partnerSkill")+" 释放";
  if (partner.cast && !partner.cast.burst) status = "战技施放中";
  if (partner.shield > 0) status += " · 护盾 " + Math.ceil(partner.shield);
  setText("partner-readiness", status);
  const charge = Math.floor(partner.charge);
  const meter = byId("partner-charge-meter");
  setMeter(meter.firstElementChild, charge / PARTNER_BURST_MAX);
  if (meter.getAttribute("aria-valuenow") !== String(charge)) meter.setAttribute("aria-valuenow", charge);
  setText("partner-burst-state", partner.cast?.burst ? "大招施放中" : charge >= PARTNER_BURST_MAX
    ? (partner.autoBurst?"大招就绪 · 自动择机 / "+actionKeyLabel("partnerBurst"):"大招就绪 · 按 "+actionKeyLabel("partnerBurst")) : "伙伴命中与战技充能 " + charge + "%");
}

function weaponThumb(weapon) {
  if (!weapon?.kind) return "";
  const x = -(weapon.slot % 8) * 40;
  const y = -Math.floor(weapon.slot / 8) * 40;
  return `<span class="arsenal-thumb" aria-hidden="true" style="background-image:url('${weapon.sheet}');background-position:${x}px ${y}px"></span>`;
}

function showArsenal(owner = "player") {
  if (run.mode !== "route") return;
  const partner = owner === "partner" ? selectedPartner : null;
  if (owner === "partner" && !partner) return;
  arsenalOpen = owner;
  const selectedWeapon = partner ? partnerSetup.weapons[partner.id] : starterWeapon;
  const currentWeapon = partner ? partnerWeapon(partner,selectedWeapon) : WEAPONS[selectedWeapon||run.role.weapon];
  const title = partner ? "选择伙伴武器" : "自选起始武器";
  const summary = partner ? `${partner.name} · ${partner.weapon} · 基础攻击和副属性影响支援表现` :
    selectedPortrait[0] + " · " + ARSENAL_TYPES[run.weaponKind].label;
  const fields = `<div class="arsenal-filters">
      <label>搜索<input id="arsenal-search" type="search" placeholder="名称或编号" autocomplete="off"></label>
    </div>
    <p class="arsenal-count" id="arsenal-count" aria-live="polite"></p>
    <div class="arsenal-list" id="arsenal-list"></div>`;
  const level=weaponRefinementLevel(currentWeapon.id),cost=weaponRefinementCost(currentWeapon.id);
  const refinementButton=currentWeapon.number?'<button type="button" class="action" data-refine="'+currentWeapon.id+'"'+(!cost||relicProfile.forgeMarks<cost?" disabled":"")+'>'+(cost?"精炼当前武器 · "+cost+" 印记":"已达最高精炼")+'</button>':"";
  const buttons = refinementButton+action("使用角色默认武器", "default-weapon", false) + action("返回尘歌壶", "close-arsenal", false);
  setView(dialog(title, "<p>" + summary + "</p>" + `<div class="weapon-compare-current">${weaponThumb(currentWeapon)}<span>当前武器　<strong>${currentWeapon.name}</strong><small>${formatWeaponAttributes(currentWeapon)}</small><small>精炼 ${level}/5 · 输出或支援 +${(level-1)*3}% · 锻造印记 ${relicProfile.forgeMarks}</small><small>${currentWeapon.description} · 基础间隔 ${currentWeapon.delay} 秒</small><small>${partner?"伙伴支援适配 · ":""}${weaponPassiveText(currentWeapon,3)}</small></span></div>` + fields, buttons), "arsenal-overlay");
  const search = byId("arsenal-search");
  const list = byId("arsenal-list");
  function renderArsenal() {
    const query = search.value.trim();
    const matching = ATLAS_WEAPONS.filter(weapon => (partner ? canEquipPartnerWeapon(partner, weapon.id) : canEquipWeapon(run, weapon.id)) &&
      (!query || weapon.name.includes(query) || weapon.number.includes(query)));
    byId("arsenal-count").textContent = matching.length ? matching.length + " 把可选" : "没有找到武器";
    list.innerHTML = matching.map(weapon => {
      const difference=weapon.baseAttack-currentWeapon.baseAttack;
      return `<button type="button" class="action arsenal-item" data-arsenal="${weapon.id}"
      aria-pressed="${weapon.id === currentWeapon.id}"${partner ? "" : ` title="${weaponPassiveText(weapon, 2)}"`}>
      ${weaponThumb(weapon)}<span><strong>${weapon.name}</strong><small>${ARSENAL_TYPES[weapon.kind].label} · ${weapon.rarity} 星</small>
      <small>${formatWeaponAttributes(weapon)}</small>
      <small>精炼 ${weaponRefinementLevel(weapon.id)}/5 · 参考伤害 ${weapon.shot} · ${weapon.delay}秒</small>
      <small class="weapon-difference ${difference>0?"gain":difference<0?"loss":""}">${weapon.id===currentWeapon.id?"已装备":difference?"基础攻击 "+(difference>0?"+":"")+difference:"基础攻击持平"}</small>
      ${weapon.passiveName ? `<small class="arsenal-passive">${partner?"支援 · ":""}${weapon.passiveName}</small>` : ""}</span>
    </button>`;}).join("");
    list.scrollTop = 0;
  }
  search.addEventListener("input", renderArsenal);
  renderArsenal();
}

function closeArsenal() {
  arsenalOpen = false;
  showRoute();
}

function dialog(title, body, buttons, options = {}) {
  const accent = options.accent ? ` style="--dialog-accent:${options.accent}"` : "";
  return `<section class="dialog" aria-label="${title}"${accent}>
    <h3>${title}</h3>${body}
    ${options.choices || ""}
    <div class="dialog-actions">${buttons}</div>
  </section>`;
}

function action(label, id, primary = true) {
  return `<button type="button" class="action${primary ? " primary" : ""}" data-action="${id}">${label}</button>`;
}

function chooseRoute(id,mode=travelMode) {
  if (run.mode !== "route" || !REGION_ORDER.includes(id)) return;
  enableAudio();
  const start = REGION_ORDER.indexOf(id);
  run=newRun("scout",selectedPortrait);
  beginAdventureIdentity(run);
  run.growth.enabled=true;
  run.adventureMode=mode==="quick"?"quick":"full";run.difficulty=releasePreferences.difficulty;markGuideProgress("departed");
  Object.assign(run.feel,combatPreferences);
  syncPlayerAvatar();
  const route=[...REGION_ORDER.slice(start), ...REGION_ORDER.slice(0, start)];
  run.route=run.adventureMode==="quick"?route.slice(0,3):route;
  run.partner = makePartner(selectedPartner, run.time, partnerSetup.weapons[selectedPartner?.id], partnerSetup.auto,partnerSetup.autoBurst);
  prepareRelicLoadout(run,selectedPortrait[0],selectedPartner);
  if (typeof initRunBackpack === "function") initRunBackpack(run);
  applyHubMeal(run);
  if (typeof applyDailyFactorsToRun === "function") applyDailyFactorsToRun(run);
  syncWeaponLimits(run);run.player.hp=run.player.maxHp;run.player.armor=run.player.maxArmor;
  clearInput();
  if (overlay.contains(document.activeElement)) document.activeElement.blur();
  enterDistrict(run);
  checkpointAdventure(run,true);
  updateView();
}

function showPracticePicker() {
  if (run.mode!=="route") return;
  setView(dialog("操作训练",
    "<p>蒙德星落湖 · 固定两波敌人 · 无随行伙伴。训练时受伤较轻，可以专注练习瞄准、攻击及闪避。</p>",
    action("大剑训练","practice-sword")+action("弓箭训练","practice-bow",false)+
    action("首领挑战","boss-picker",false)+action("元素与伙伴训练","element-picker",false)+action("地形互动训练","terrain-picker",false)+action("返回尘歌壶","close-practice",false)),
    "practice-overlay");
}

function startPractice(kind="greatsword") {
  if (!["route","practice-end","lost"].includes(run.mode)) return;
  practiceSelection ||= {portrait:selectedPortrait,weapon:starterWeapon};
  selectedPortrait=PORTRAIT_FILES.find(entry=>entry[2]===kind);
  run=newRun("scout",selectedPortrait);
  Object.assign(run.feel,combatPreferences);
  run.practice=true;
  run.route=["mondstadt"];
  const room={
    key:"first",type:"battle",col:0,row:0,name:"星落湖 · 操作训练",
    layout:AREAS.mondstadt.scenes[0].layout,links:{},seen:false,cleared:false,claimed:false,
    enemies:["mob-mondstadt-01","mob-mondstadt-03","mob-mondstadt-02"],
    waves:[["mob-mondstadt-01"],["mob-mondstadt-03","mob-mondstadt-02"]],
    drops:[],purchases:new Set()
  };
  run.district={id:"mondstadt",nodes:[room]};
  enableAudio();
  syncPlayerAvatar();
  clearInput();
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  preloadRegionalScenes("mondstadt");
  visitRoom(run,room,null,{x:300,y:434});
  lastView=null;
  updateView();
}

const ELEMENT_TRIALS={
  freeze:{name:"冻结与碎冰",character:"优菈",partner:"哥伦比娅",hint:"H 挂水 → F 冰系战技 → C 大剑重击碎冰。"},
  shock:{name:"感电",character:"刻晴",partner:"哥伦比娅",hint:"J 给附近敌人挂水 → F 雷系战技，观察感电在带水或雷的敌人之间传导。"},
  overload:{name:"超载",character:"迪卢克",partner:"菲谢尔",hint:"H 雷系战技 → F 火系战技，观察爆炸波及与击退。"},
  solo:{name:"单人对照",character:"迪卢克",partner:null,hint:"单人作战，比较伤害统计和清场节奏。"}
};
function showElementPicker() {
  if (!["route","element-end","lost"].includes(run.mode)) return;
  setView(dialog("镇守之森 · 元素训练","<p>固定三名敌人，每组可重复练习。伙伴战技和大招先保留手动控制。</p>",
    Object.entries(ELEMENT_TRIALS).map(([key,trial])=>action(trial.name,"element-trial-"+key,key==="freeze")).join("")+
    action("返回尘歌壶","route",false)),"practice-overlay");
}
function startElementTrial(key) {
  const trial=ELEMENT_TRIALS[key];
  if (!trial || !["route","element-end","lost"].includes(run.mode)) return;
  practiceSelection ||= {portrait:selectedPortrait,weapon:starterWeapon};
  selectedPortrait=PORTRAIT_FILES.find(entry=>entry[0]===trial.character);
  run=newRun("scout",selectedPortrait);
  Object.assign(run.feel,combatPreferences);
  run.elementTrial=key;
  run.route=["inazuma"];
  run.partner=makePartner(PARTNER_ROSTER.find(entry=>entry.name===trial.partner),run.time,null,false,false);
  if (run.partner) {run.partner.charge=PARTNER_BURST_MAX;run.partner.readyAt=0;}
  if (run.player.gallery) run.player.gallery.power=100;
  const room={key:"element-trial",type:"battle",col:0,row:0,name:"镇守之森 · "+trial.name,
    layout:AREAS.inazuma.scenes[2].layout,links:{},seen:false,cleared:false,claimed:false,
    enemies:["mob-inazuma-01","mob-inazuma-02","mob-inazuma-03"],drops:[],purchases:new Set()};
  run.district={id:"inazuma",nodes:[room]};
  enableAudio();syncPlayerAvatar();clearInput();preloadRegionalScenes("inazuma");
  visitRoom(run,room,null,{x:480,y:418});
  lastView=null;updateView();
}
const TERRAIN_TRIALS={
  wind:{name:"风场换位",region:"mondstadt",layout:"mondstadt-02",spawn:{x:482,y:166},enemies:["mob-mondstadt-01","mob-mondstadt-02","mob-mondstadt-03"],hint:"按 E 激活风场，利用阵风把敌群推向上方。"},
  cart:{name:"矿车伏击",region:"liyue",layout:"liyue-05",spawn:{x:135,y:226},enemies:["mob-liyue-01","mob-liyue-03","mob-liyue-02"],
    hint:"靠近矿车按 E 推动，提前离开轨道，将敌人引入轨道。矿车可双向往返。"},
  water:{name:"导电水域",region:"inazuma",layout:"inazuma-05",spawn:{x:490,y:140},enemies:["mob-inazuma-01","mob-inazuma-02","mob-inazuma-06"],
    hint:"在干燥岸边按 E 启动机关，或雷元素攻击水面。预警后连续通电三次，避开水域。"},
  vines:{name:"藤蔓缠绕",region:"sumeru",layout:"sumeru-04",spawn:{x:478,y:176},enemies:["mob-sumeru-03","mob-sumeru-06","mob-sumeru-01"],hint:"按 E 激活藤蔓，让敌人进入机关区域，注意自身也会减速。"},
  current:{name:"水流换向",region:"fontaine",layout:"fontaine-04",spawn:{x:489,y:163},enemies:["mob-fontaine-01","mob-fontaine-02","mob-fontaine-03"],hint:"按 E 反转水流，将敌人引入水域附水并改变站位。"},
  lava:{name:"熔岩诱敌",region:"natlan",layout:"natlan-06",spawn:{x:481,y:177},enemies:["mob-natlan-01","mob-natlan-02","mob-natlan-03"],hint:"按 E 激活喷口，或等待喷发预警，离开熔岩区域并让敌人留在其中。"},
  magnet:{name:"磁场聚敌",region:"nodkrai",layout:"nodkrai-04",spawn:{x:482,y:173},enemies:["mob-nodkrai-01","mob-nodkrai-02","mob-nodkrai-03"],hint:"按 E 交替激活吸引和排斥磁场，观察敌人的换位。"},
  ice:{name:"冰面站位",region:"snezhnaya",layout:"snezhnaya-02",spawn:{x:480,y:410},enemies:["mob-snezhnaya-03","mob-snezhnaya-04","mob-snezhnaya-02"],
    hint:"穿过中央冰面，测试急停和闪避后滑行。也可以沿两侧干燥路线绕行。"}
};

function showTerrainPicker() {
  if (!["route","terrain-end","lost"].includes(run.mode)) return;
  setView(dialog("道路与地形训练","<p>使用当前角色练习八区特色地形，靠近机关按 E 即可操作。</p>",
    Object.entries(TERRAIN_TRIALS).map(([key,trial])=>action(trial.name,"terrain-trial-"+key,key==="cart")).join("")+
    action("返回尘歌壶","route",false)),"practice-overlay");
}

function startTerrainTrial(key) {
  const trial=TERRAIN_TRIALS[key];
  if (!trial||!["route","terrain-end","lost"].includes(run.mode)) return;
  practiceSelection ||= {portrait:selectedPortrait,weapon:starterWeapon};
  run=newRun("scout",selectedPortrait);
  Object.assign(run.feel,combatPreferences);
  run.terrainTrial=key;
  run.route=[trial.region];
  const scene=AREAS[trial.region].scenes.find(item=>item.layout===trial.layout);
  const room={key:"terrain-trial",type:"battle",col:0,row:0,name:scene.name+" · "+trial.name,
    layout:trial.layout,links:{},seen:false,cleared:false,claimed:false,
    enemies:[...trial.enemies],drops:[],purchases:new Set()};
  run.district={id:trial.region,nodes:[room]};
  enableAudio();syncPlayerAvatar();clearInput();preloadRegionalScenes(trial.region);
  visitRoom(run,room,null,trial.spawn);
  lastView=null;updateView();
}

let bossPickerRegion="mondstadt";

function showBossPicker(region=bossPickerRegion) {
  if(!["route","lost","won"].includes(run.mode))return;
  if(AREAS[region])bossPickerRegion=region;
  const id=bossPickerRegion,area=AREAS[id];
  const tabs=REGION_ORDER.map(key=>`<button class="action boss-region-tab" data-boss-region="${key}" aria-pressed="${key===id}">${AREAS[key].name}</button>`).join("");
  const cards=[...REGION_WEEKLY_BOSSES[id],...REGION_WORLD_BOSSES[id]].map(key=>{
    const spec=ENEMIES[key],plan=BOSS_MECHANIC_PLAN[key];
    return `<button class="action boss-choice" data-action="boss-trial-${key}" style="--boss-color:${spec.color}">
      <img src="monster-sprites/${spec.sprite}.png" alt="">
      <span><strong>${spec.name}</strong><small>${spec.weekly?"周本首领 · 三阶段":"地区首领 · 两阶段"}</small><small>${plan.label} · ${plan.counters[0]==="interrupt"?"可打断":plan.counters[0]==="anchor"?"机关反制":"走位规避"}</small></span></button>`;
  }).join("");
  setView(dialog("首领挑战",`<p>使用当前角色、武器和伙伴练习首领机制。训练结束后可重试或更换首领。</p>
    <div class="boss-region-tabs">${tabs}</div><div class="boss-picker-heading">${area.name} · ${REGION_WEEKLY_BOSSES[id].length+REGION_WORLD_BOSSES[id].length} 位首领</div>
    <div class="boss-choice-list">${cards}</div>`,action("返回尘歌壶","route",false),{accent:area.color}),"boss-picker-overlay");
}

function startBossTrial(id=typeof run.bossTrial==="string"?run.bossTrial:"b03") {
  const spec=ENEMIES[id];
  if(!["route","lost","won"].includes(run.mode)||!spec?.boss||!BOSS_MECHANIC_PLAN[id])return;
  practiceSelection ||= {portrait:selectedPortrait,weapon:starterWeapon};
  run=newRun("scout",selectedPortrait);
  Object.assign(run.feel,combatPreferences);
  run.bossTrial=id;
  const region=spec.regionIds[0],scene=AREAS[region].scenes[spec.habitat-1];
  run.route=[region];
  const room={key:"boss",type:"boss",col:0,row:0,name:scene.name+" · "+spec.name,
    layout:scene.layout,links:{},seen:false,cleared:false,claimed:false,enemies:[id],drops:[],purchases:new Set()};
  run.district={id:region,weekly:id,nodes:[room]};
  run.partner=makePartner(selectedPartner,run.time,partnerSetup.weapons[selectedPartner?.id],partnerSetup.auto,partnerSetup.autoBurst);
  if(starterWeapon&&canEquipWeapon(run,starterWeapon))equipWeapon(run,starterWeapon);
  prepareRelicLoadout(run,selectedPortrait[0],selectedPartner);
  enableAudio();syncPlayerAvatar();clearInput();
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
  preloadRegionalScenes(region);
  visitRoom(run,room,null,{x:480,y:438});
  lastView=null;updateView();
}

function resetRun() {
  const reward=settleHubAdventure(run);
  if(run.adventureId)clearAdventureCheckpoint();
  const restore=practiceSelection;
  if (restore) selectedPortrait=restore.portrait;
  practiceSelection=null;
  run = newRun("scout", selectedPortrait);
  Object.assign(run.feel,combatPreferences);
  syncPlayerAvatar();
  starterWeapon=restore?restore.weapon:starterWeapon;
  if (!canEquipWeapon(run,starterWeapon)) starterWeapon=null;
  arsenalOpen = false;
  portraitDraft = null;
  partnerDraft = undefined;
  prepareHub(run);
  clearInput();
  lastView = null;
  updateView();
  if (reward) say(reward);
}

function retryAdventure(sameParty=true) {
  const party=run.startParty,first=run.route[0],mode=run.adventureMode,difficulty=run.difficulty||"standard";
  resetRun();
  if(!sameParty){run.mode="route";run.hub.activeNpc="keeper";lastView=null;updateView();return;}
  if(!party)return;
  selectedPortrait=PORTRAIT_FILES.find(entry=>entry[0]===party.hero)||selectedPortrait;
  selectedPartner=PARTNERS.get(party.partnerId)||null;starterWeapon=party.weapon;
  if(selectedPartner) {
    if(party.partnerWeapon)partnerSetup.weapons[selectedPartner.id]=party.partnerWeapon;
    else delete partnerSetup.weapons[selectedPartner.id];
  }
  partnerSetup.auto=party.autoSkill;partnerSetup.autoBurst=party.autoBurst;
  run.mode="route";
  selectDifficulty(difficulty);if(mode==="endless")startEndlessAdventure();else chooseRoute(first,mode);
}

function showInteraction() {
  const branchNote=run.room.quickBranch&&!run.district.branchChoice?" · 结算此支路后，本区其他支路奖励关闭。":"";
  const area=AREAS[run.district.id];
  if(run.panel==="growth"||run.panel==="event") {
    const growth=run.panel==="growth";
    const event=GROWTH_EVENTS[run.room.eventType];
    const title=growth?"选择本局强化":event.title;
    const detail=growth?run.growth.reward.source+" · 选择一项，效果持续到本局结束。":event.detail;
    const offers=panelOffers(run);
    const cards=offers.map(offer=>{
      const group=GROWTH_GROUPS[offer.group||"general"];
      return `<button type="button" class="action growth-choice" data-offer="${offer.id}" style="--growth-color:${group.color}"${offer.disabled?" disabled":""}>
        <span class="growth-emblem" aria-hidden="true">${group.icon}</span>
        <span class="growth-group">${growth?group.name:offer.id==="event-leave"?"安全离开":"挑战选项"}</span>
        <strong>${offer.label}</strong><small>${offer.detail}</small>
        ${growth&&offer.build?'<span class="build-stage">'+COMBAT_BUILDS[offer.build].name+' · 第 '+offer.stage+'/3 阶</span>':""}
        ${growth&&offer.cooldown?'<small>触发间隔 '+offer.cooldown+' 秒</small>':""}
        ${offer.requires?'<span class="growth-prerequisite">组合 · '+offer.requires+'</span>':""}
        ${growth&&offer.perk?'<span class="growth-available">'+(offer.group==="partner"?"伙伴 · "+(run.partner?.entry.name||"待搭配"):offer.group==="element"?"元素反应触发":offer.group==="dodge"?"闪避触发":"当前队伍可用")+'</span>':""}
        ${offer.disabled?'<span class="growth-prerequisite">资源不足</span>':""}
      </button>`;
    }).join("");
    const choices=`<div class="growth-choices${growth?"":" event-choices"}">${cards}</div>`;
    setView(dialog(title,`<p>${detail}${growth?"":branchNote}</p>${growth?'<div class="build-current">'+combatBuildCards(run)+'</div>':""}`,growth?"":action("稍后再来","close-panel",false),
      {choices,accent:growth?"#d9edaa":event.color}),"growth-overlay");
    return;
  }
  const title = {shop: "行旅补给摊", cache: "封存宝箱", elite: "地区首领挑战", armory: "挑选奖励",
    core: ENEMIES[run.district.weekly].name + "已击败", perk: "挑选本局强化"}[run.panel];
  const detail = {
    shop: "持有金币 " + run.coins + " 枚",
    cache: "可以直接取走补给，或启动守卫来换取武器。",
    elite: "这条支路可以跳过。启动后，房门会锁到战斗结束。",
    armory: run.room.leaderId?"选择一项专属招式、武器或补给。":"选一把武器，或领取急救和能量补给。",
    core: "装配后按 Q 准备，下一次武器攻击实际命中时触发一次。也可以保留原招式。",
    perk: "任选一项。从现在起持续到本局结束。"
  }[run.panel];
  const offers = panelOffers(run);
  const choices = offers.length ? `<div class="weapon-options">${offers.map(offer => `
    <button type="button" class="action weapon-choice" data-offer="${offer.id}"${offer.price > run.coins ? " disabled" : ""}>
      ${weaponThumb(WEAPONS[offer.weapon])}<strong>${offer.label}</strong><small>${offer.detail}</small>
      ${offer.passive ? `<small>${offer.passive}</small>` : ""}
      ${offer.price ? `<span class="offer-price">${offer.price} 金币</span>` : ""}
    </button>`).join("")}</div>` : "";
  setView(dialog(title, `<p>${detail}${branchNote}${offers.length === 0 ? " · 已售罄" : ""}</p>`,
    action("返回房间", "close-panel"), {choices, accent: area.color}));
}

function isPlaying() {
  return !backpackOpen && (run.mode === "battle" || run.mode === "explore" || run.mode === "passage" || run.mode==="hub");
}

function formatTime(elapsed) {
  return Math.floor(elapsed / 60) + ":" + String(Math.floor(elapsed % 60)).padStart(2, "0");
}

function updateView() {
  if (typeof backpackOpen !== "undefined" && backpackOpen && !overlay.hidden && overlay.classList.contains("backpack-overlay")) return;
  const current = [run.mode, run.areaIndex, run.room?.key, run.room?.claimed, run.panel,run.district?.branchChoice,run.district?.nodes.filter(room=>room.hidden&&room.revealed).length].join("/");
  if (lastView === current) return;
  lastView = current;
  syncReleaseSettings();
  const live = isPlaying();
  viewport.classList.toggle("is-live", live);
  canvas.style.cursor="";
  byId("touch-actions").hidden = !live;
  byId("hud-command").hidden = !live;
  pauseButton.disabled = !live && run.mode !== "paused";
  pauseButton.firstChild.textContent = run.mode === "paused" ? "继续 " : "暂停 ";
  if (!live) {
    clearInput();
    announcement.hidden = true;
  }
  switch (run.mode) {
    case "hub":
      setText("stage-title","尘歌壶 / 云庭");
      setText("stage-detail","洞天大厅 · 自由探索");
      setText("objective","WASD 移动，靠近 NPC 按 E，或点击 NPC 自动走近。");
      setView("");
      break;
    case "route":
      setText("stage-title","尘歌壶 / 云庭");
      setText("stage-detail","与 NPC 交谈");
      setText("objective","关闭对话后可以继续探索庭院。");
      if (run.hub?.activeNpc) showHubNpcPanel(run.hub.activeNpc);
      else showTravelPicker();
      break;
    case "explore":
    case "battle": {
      const area = AREAS[run.district.id];
      const room = run.room;
      setText("stage-title", area.name + " / " + room.name);
      setText("stage-detail", run.relicDomain?"圣遗物秘境 · 难度 "+run.relicDomain.level+" · 第 "+(run.wave+1)+" 波":(run.endless?"无尽 · 第 "+run.endless.wave+" 波":ROOM_TYPES[room.type].name) + (run.mode === "battle" ? (run.practice||run.elementTrial||run.terrainTrial||run.bossTrial?" · 训练":" · 强度 "+(run.areaIndex+1)+"/"+run.route.length)+" · 门已锁" : ""));
      let objective = "沿场景边缘的道路前往相邻房间。靠近设施时按 E。";
      if (run.mode === "battle") objective = run.terrainTrial ? TERRAIN_TRIALS[run.terrainTrial].hint : run.elementTrial ? ELEMENT_TRIALS[run.elementTrial].hint : run.practice ? "完成两波操作训练，可选择大剑或弓箭复练。"
        : room.type === "boss" ? "躲开预警，抓住首领的收招破绽，击败守卫夺取招式。" : "观察预警，抓住收招破绽；清理敌人后门会重新开启。";
      else if (room.type === "entry") objective = room.claimed ? "沿北侧道路进入下一场景。" : "按 E 打开补给，沿北侧道路进入下一场景。";
      else if (room.type === "boss") objective = room.claimed ? "可按 E 使用强化台，再沿北侧道路继续旅行。" : "靠近 Boss 核心柜按 E，选择装配招式。";
      else if (room.type === "extraction") objective = "靠近撤离信标按 E，完成本局。";
      else if (room.type === "battle" && room.cleared) objective = "清场完成 · 靠近武器按 E 换装，沿道路选择下一房间。";
      else if (room.type === "event") objective=room.claimed?"事件已结束 · 可沿道路返回。":"发现随机事件 · 靠近遗迹设施按 E 查看。";
      if(run.mode==="battle"&&room.eventState?.active) objective=GROWTH_EVENTS[room.eventType].detail;
      if(quickBranchLocked(run,room)) objective="本区已经选定其他支路 · 沿原路返回主线。";
      if(run.relicDomain) objective="击败全部地区守卫 · 奖励 "+RELIC_BY_ID.get(run.relicDomain.set).name+"，共 "+room.waves.length+" 波。";
      if (!run.terrainTrial) {
        const feature=Object.values(TERRAIN_TRIALS).find(trial=>trial.layout===room.layout&&room.type!=="entry");
        if (feature) objective+=" "+feature.hint;
      }
      setText("objective", objective);
      setView("");
      break;
    }
    case "passage": {
      const passage = run.passage;
      const direction = {north: "↑", south: "↓", west: "←", east: "→"}[passage.direction];
      setText("stage-title", `${passage.sourceRoom.name} ${direction} ${passage.targetRoom.name}`);
      setText("stage-detail", passage.regionExit ? "地区间道路" : passage.fast?"已清理道路 · 快行":"连接通道");
      setText("objective", `沿道路${direction}继续步行，反向移动可返回上一房间。`);
      setView("");
      break;
    }
    case "panel":
      if(run.panel==="growth"||run.panel==="event") {
        setText("stage-title",AREAS[run.district.id].name+" / "+run.room.name);
        setText("stage-detail",run.panel==="growth"?"本局成长":"随机事件");
        setText("objective",run.panel==="growth"?"选择一项强化继续冒险。":"根据当前生命、资源和搭配决定是否挑战。");
      }
      showInteraction();
      break;
    case "paused":
      setView(dialog("游戏已暂停",run.adventureId?"<p>最近安全房已自动保存。战斗中退出将回到最近安全房。</p>":"",action("继续闯关","resume")+
        (run.adventureId?action("保存进度，返回尘歌壶","adventure-suspend",false)+action("结束本局","route",false):action("返回尘歌壶","route",false))));
      break;
    case "endless-ready":
      showEndlessReady();break;
    case "endless-end":
    case "relic-end":
    case "terrain-end":
    case "element-end":
    case "practice-end":
    case "lost":
    case "won": {
      if(run.relicDomain) {showRelicDomainResult();break;}
      if (run.terrainTrial) {
        const trial=TERRAIN_TRIALS[run.terrainTrial],counts=run.terrainCounts;
        const detail=run.terrainTrial==="cart"? "推动 "+counts.cartActivations+" 次 · 矿车命中 "+counts.cartHits+" 次":
          run.terrainTrial==="water"? "通电 "+counts.waterActivations+" 次 · 水域命中 "+counts.waterHits+" 次":
          run.terrainTrial==="ice"?"冰面闪避 "+counts.iceSlides+" 次":"地形激活 "+(counts[run.terrainTrial+"Activations"]||0)+" 次 · 影响敌人 "+(counts[run.terrainTrial+"Hits"]||0)+" 次";
        setText("objective","地形训练结束");
        setView(dialog(trial.name+" · 训练结束", "<p>"+detail+"</p><p>地形伤害 "+Math.round(run.damageTotals.terrain)+"</p>",
          action("重新练习","terrain-trial-"+run.terrainTrial)+action("切换训练","terrain-picker",false)+action("返回尘歌壶","route",false)));
        break;
      }
      if (run.elementTrial) {
        const trial=ELEMENT_TRIALS[run.elementTrial];
        const totals=run.damageTotals;
        const counts=Object.entries(REACTION_INFO).map(([key,info])=>info.name+" "+(run.reactionCounts[key]||0)+" 次").join(" · ");
        setText("objective","元素训练结束");
        setView(dialog(trial.name+" · 训练结束",
          `<p>${counts}</p><p>主角 ${Math.round(totals.player)} · 伙伴 ${Math.round(totals.partner)} · 反应 ${Math.round(totals.reaction)}</p>`,
          action("重新练习","element-trial-"+run.elementTrial)+action("切换训练","element-picker",false)+action("返回尘歌壶","route",false)));
        break;
      }
      if (run.practice) {
        const lesson=run.feel.lesson;
        const completed=run.mode==="practice-end";
        const first=lesson.firstHit==null?"未命中":lesson.firstHit.toFixed(1)+" 秒";
        const tasks=[lesson.moved>=20,lesson.hit,lesson.dashed].filter(Boolean).length;
        const detail=`<p>基础操作 ${tasks}/3 · 首次命中 ${first}</p>
          <p>普攻命中 ${lesson.hits.light} · 重击命中 ${lesson.hits.heavy} · 打盾 ${lesson.hits.guard}</p>`;
        setText("objective",completed?"操作训练完成":"操作训练结束");
        setView(dialog(completed?"训练完成":"训练结束",detail,
          action("大剑复练","practice-sword")+action("弓箭复练","practice-bow",false)+action("返回尘歌壶","route",false)));
        break;
      }
      if(run.endless) {
        recordEndlessWave(run);if(run.adventureId){run.hubReward=settleHubAdventure(run)||run.hubReward;clearAdventureCheckpoint();}
        const title=run.mode==="lost"?"无尽挑战结束":"无尽挑战 · 已结算";
        setText("objective",title);
        setView(dialog(title,`<p>完成 ${run.endless.completed} 波 · 最高纪录 ${career.endlessRecord} 波 · 击败敌人 ${run.kills}</p><p>用时 ${formatTime(run.playedSeconds||run.elapsed)}</p>${adventureReview(run)}`,
          action("导出战绩海报 (PNG)","export-poster",false)+action("同队重试","adventure-retry")+action("换队重开","adventure-reteam",false)+action("返回尘歌壶","route",false),{accent:"#9dded1"}));
        break;
      }
      const win = run.mode === "won";
      const fired = Object.values(run.casts).reduce((sum, amount) => sum + amount, 0);
      const title=run.bossTrial?(win?"首领挑战完成":"首领挑战结束"):(win?"成功撤离":"本局结束");
      if (win) recordVictory();
      if(run.adventureId){run.hubReward=settleHubAdventure(run)||run.hubReward;clearAdventureCheckpoint();}
      const report=run.bossReport;
      const hint=report && (run.bossTrial || run.room?.type==="boss" || run.room?.type==="elite")
        ? `${report.lastHit?`<p>首次受到的首领招式 · ${report.firstHit.label}。最近招式 · ${report.lastHit.label}，${report.lastHit.tip}。</p>`:""}<p>成功反制 ${report.breaks} 次 · 到达第 ${report.phase} 阶段 · 大型招式命中 ${report.mechanicHits||0} 次</p>`:"";
      const growthLine=growthEnabled(run)?`<p>局内强化 ${run.perks.size} 项 · 额外伤害 ${Math.round(run.damageTotals.growth)} · 事件成功 ${run.growth.eventsWon} 次 · 失败 ${run.growth.eventsFailed} 次</p>`:"";
      const constRewardHtml = run.constellationReward
        ? (run.constellationReward.type === "hero"
          ? `<div class="constellation-reward-banner">★ 通关凝聚命星！<strong>${run.constellationReward.name}</strong> 永久解锁 <strong>第 ${run.constellationReward.level}/6 命 · ${run.constellationReward.info?.name || ""}</strong><small>${run.constellationReward.info?.desc || ""}</small></div>`
          : `<div class="constellation-reward-banner">★ ${run.constellationReward.name} 已满六命！获得 <strong>通用命星 +1</strong>（当前共 ${run.constellationReward.stars} 枚，可在背包点亮任意角色命座）</div>`)
        : "";
      const line = `${constRewardHtml}<p>${run.bossTrial?ENEMIES[run.bossTrial]?.name+" · 首领训练":run.adventureMode==="quick"?"快速冒险 · 3区":"完整冒险 · "+run.route.length+"区"}</p>
        <div class="run-summary-grid">
          <div><strong>${run.bossTrial?run.bosses+run.leaders:run.bosses}/${run.bossTrial?1:run.route.length}</strong><small>${run.bossTrial?"挑战目标":"周本首领"}</small></div>
          <div><strong>${run.leaders}</strong><small>地区首领</small></div>
          <div><strong>${run.kills}</strong><small>击败敌人</small></div>
          <div><strong>${formatTime(run.playedSeconds||run.elapsed)}</strong><small>本局用时</small></div>
          <div><strong>${run.coins}</strong><small>剩余金币</small></div>
          <div><strong>${fired}</strong><small>首领招式</small></div>
          <div><strong>${run.relicLoot?.length||0}</strong><small>圣遗物入库</small></div>
          <div><strong>${run.relicTriggers||0}</strong><small>套装触发</small></div>
        </div>${growthLine}${hint}${run.adventureId?`<p class="settlement-note">${run.hubReward||"历练结算完成"} · 难度 ${difficultyFor(run).name}</p><p>${win?"可在琢玉处装备或强化圣遗物，在砚伯处精炼武器。":"查看下方最后一次生命伤害，调整站位或选择同队重试。"}${win&&endlessUnlocked()?" 八区完整冒险已解锁无尽挑战。":""}</p>`:""}
        <details class="run-damage-review"><summary>本局伤害统计</summary><div class="run-summary-grid damage-summary">
          ${Object.entries({player:"主角",partner:"伙伴",reaction:"元素反应",terrain:"地形",relic:"圣遗物",growth:"强化"}).map(([key,label])=>`<div><strong>${Math.round(run.damageTotals[key]||0)}</strong><small>${label}</small></div>`).join("")}
        </div></details>`;
      setView(dialog(title,line+adventureReview(run),(run.bossTrial?action("重试此首领","boss-trial")+action("选择其他首领","boss-picker",false):
        action("导出战绩海报 (PNG)","export-poster",false)+action("同队重试","adventure-retry")+action("换队重开","adventure-reteam",false)+(endlessUnlocked()?action("无尽挑战","endless-start",false):""))+action("返回尘歌壶","route",!run.bossTrial),{accent:win?"#a1e8ba":"#ff9eaa"}));
      setText("objective", title);
      break;
    }
  }
  updateJourney();
}

function updateJourney() {
  const list = byId("journey-list");
  const map = byId("minimap");
  map.hidden = !run.district;
  byId("map-legend").hidden = !run.district;
  if (run.route.length === 0) {
    list.innerHTML = REGION_ORDER.map((id, index) => `<li class="route-step ${id} todo" style="--step-color:${AREAS[id].color}">
      <span class="station-mark">${index + 1}</span><strong>${AREAS[id].name}</strong><small>可作为首站</small></li>`).join("");
    return;
  }
  const nodes = run.district.nodes.filter(room=>!room.hidden||room.revealed);
  const minRow = Math.min(...nodes.map(node => node.row));
  const maxRow = Math.max(...nodes.map(node => node.row));
  const minCol = Math.min(...nodes.map(node => node.col));
  const maxCol = Math.max(...nodes.map(node => node.col));
  const visible = new Set(nodes.filter(room => room.seen || Object.values(room.links).some(adjacent => adjacent.seen)));
  map.style.setProperty("--map-rows", maxRow - minRow + 1);
  map.style.setProperty("--map-cols", maxCol - minCol + 1);
  map.setAttribute("aria-label", "区域地图，当前位置 " + run.room.name);
  map.innerHTML = [...visible].map(room => {
    const type = room.hidden ? {name:"秘密房",mark:"秘",color:"#b8e4cf"} : ROOM_TYPES[room.type];
    const current = room === run.room;
    const directions = Object.entries(room.links).filter(([, adjacent]) => visible.has(adjacent))
      .map(([id]) => `<i class="map-link ${id}"></i>`).join("");
    return `<span class="map-node${current ? " here" : ""}${room.seen ? " seen" : ""}${room.cleared ? " cleared" : ""}${quickBranchLocked(run,room)?" branch-locked":""}"
      style="--col:${room.col - minCol + 1};--row:${room.row - minRow + 1};--node:${type.color};"
      title="${room.name} · ${type.name}${room.cleared ? " · 已清理" : ""}">${directions}<b>${type.mark}</b></span>`;
  }).join("");
  list.innerHTML = run.route.map((id, i) => {
    const done = i < run.areaIndex || run.mode === "won";
    const current = i === run.areaIndex && !done;
    return `<li class="route-step ${id} ${done ? "done" : current ? "current" : "todo"}" style="--step-color:${AREAS[id].color}"${current ? ' aria-current="step"' : ""}>
      <span class="station-mark">${done ? "✓" : i + 1}</span><strong>${AREAS[id].name}</strong>
      <small>${done ? "已通过" : current ? "当前区域" : "待抵达"}</small>
    </li>`;
  }).join("");
}

function setText(id, value) {
  const element = byId(id);
  if (element.textContent !== value) element.textContent = value;
}

function setMeter(element, value) {
  const width = Math.round(clamp(value, 0, 1) * 1000) / 10 + "%";
  if (element.style.width !== width) element.style.width = width;
}

function resourceMeter(id, value, max) {
  const meter = byId(id + "-meter");
  const rounded = Math.ceil(value);
  setText(id + "-num", rounded + " / " + max);
  if (meter.getAttribute("aria-valuemax") !== String(max)) meter.setAttribute("aria-valuemax", max);
  if (meter.getAttribute("aria-valuenow") !== String(rounded)) meter.setAttribute("aria-valuenow", rounded);
  setMeter(meter.firstElementChild, value / max);
}

function updateHUD() {
  const p = run.player;
  const role = run.role;
  const lesson=run.feel.lesson;
  const teaching=Boolean(tutorialEnabled(run)&&lesson?.active&&!lesson.skillHint&&run.mode==="battle");
  viewport.classList.toggle("intro-lesson",teaching);
  updateTutorialUI();
  byId("touch-fire").disabled=run.mode!=="battle" || run.cleared>0;
  updatePartnerHUD();
  byId("element-status").hidden=!run.room;
  for (const source of ["player","partner","reaction","terrain","relic","growth"]) setText("damage-"+source,Math.round(run.damageTotals[source]));
  const builds=run.growth?.enabled?combatBuildSummary(run):"";
  byId("combat-build-status").hidden=!builds;
  if(builds)setText("combat-build-status",builds);
  const tracker=combatBuildTracker(run);byId("build-combat-tracker").hidden=!tracker;
  if(tracker)setText("build-combat-tracker",tracker);
  byId("relic-battle-status").hidden=!run.relicActive;
  if(run.relicActive) setText("relic-battle-status",relicBattleSummary(run));
  if(run.relicDomain&&run.mode==="battle") setText("stage-detail","圣遗物秘境 · 难度 "+run.relicDomain.level+" · "+(run.wave+1)+"/"+run.room.waves.length+" 波");
  if(run.mode==="battle"&&growthEventStatus(run)) setText("stage-detail",growthEventStatus(run));
  const reaction=run.lastReaction;
  setText("reaction-last",reaction?REACTION_INFO[reaction.reaction].name+" · "+(reaction.actor==="partner"?"伙伴":reaction.actor==="terrain"?"地形":"主角")+"触发 · "+reaction.hits+"目标 · "+Math.round(reaction.damage)+"伤害":"等待元素反应");
  const target=run.feel.target?.hp>0?run.feel.target:run.enemies.find(enemy=>enemy.id===run.lastHitEnemyId && enemy.hp>0 && run.time-run.lastHitAt<4);
  setText("combat-target-hp",target?ENEMIES[target.kind].name+" · "+Math.ceil(target.hp)+" / "+target.maxHp+" 生命"+(target.mobWard>0?" · 护盾 "+Math.ceil(target.mobWard):""):"目标 · 待命");
  resourceMeter("hp", p.hp, p.maxHp);
  const activeShield = Math.max(0, (p.weaponShield || 0) + (run.partner?.shield || 0));
  const shieldLabel = byId("shield-label"), shieldMeter = byId("shield-meter");
  if (shieldLabel && shieldMeter) {
    shieldLabel.hidden = shieldMeter.hidden = activeShield <= 0.5;
    if (activeShield > 0.5) resourceMeter("shield", activeShield, Math.ceil(Math.max(activeShield, window._hudShieldMax || activeShield)));
  }
  setText("coin-num", String(run.coins));
  setMeter(byId("dash-fill"), 1 - p.dash / DASH_TIME);
  setText("dash-num", p.dash > 0 ? p.dash.toFixed(1) + "s" : "就绪");
  if (talentAlertRun !== run) {
    renderCharacterTalents(p.talents?.rules);
    talentAlerts.replaceChildren();
    talentAlertRun = run;
  }
  const display = run.starter + "/" + p.weapon + "/" + p.core + "/" + selectedPortrait[1];
  if (lastLoadout !== display) {
    lastLoadout = display;
    const image = byId("battle-portrait-image");
    image.src = portraitUrl(selectedPortrait);
    setText("role-name", selectedPortrait[0]);
    setText("role-weapon-kind", ARSENAL_TYPES[run.weaponKind].label);
    byId("role-reference").href = "https://wiki.biligame.com/ys/" + encodeURIComponent(selectedPortrait[0]);
    const hasSkill = Boolean(role.skill || role.special || role.galleryKit);
    const hasUltimate = Boolean(role.special || role.galleryKit);
    setText("role-normal-detail", formatControlHints(role.normalDetail || ""));
    byId("role-normal-detail").hidden = !role.normalDetail;
    byId("touch-skill").hidden = !hasSkill;
    byId("role-skill-block").hidden = !hasSkill;
    byId("key-guide-skill").hidden = !hasSkill;
    if (hasSkill) {
      setText("role-skill", role.skillName);
      setText("role-skill-detail", formatControlHints(role.skillDetail || describeMoves(role.skill, " ＋ ")));
    }
    byId("role-ultimate").hidden = !hasUltimate;
    byId("touch-ultimate").hidden = !hasUltimate;
    byId("key-guide-ultimate").hidden = !hasUltimate;
    if (hasUltimate) {
      setText("role-ultimate-name", role.ultimateName);
      setText("role-ultimate-detail", formatControlHints(role.ultimateDetail));
    }
    setText("weapon-name", WEAPONS[p.weapon].name);
    const cost = WEAPONS[p.weapon].cost;
    const weapon = WEAPONS[p.weapon];
    const identification = weapon.kind ? "#" + weapon.number + " · " + ARSENAL_TYPES[weapon.kind].label + " · " + weapon.rarity + " 星 · " : "";
    setText("weapon-detail", identification + weapon.description + " · 无能量消耗");
    byId("weapon-passive-block").hidden = !weapon.passives;
    byId("touch-heavy").hidden = !weapon.passives;
    if (weapon.passives) {
      setText("weapon-attributes", formatWeaponAttributes(weapon));
      setText("weapon-passive", weaponPassiveText(weapon));
    }
    setText("core-name", p.core ? CORES[p.core].name : "空插槽");
    byId("core-meter").hidden = !p.core;
    if (p.core) byId("core-meter").style.setProperty("--core-color", CORES[p.core].color);
    equipmentArt(byId("weapon-icon"), p.weapon, null);
    equipmentArt(byId("core-icon"), null, p.core);
  }
  const roster = Boolean(role.galleryKit?.normals);
  const form = roster ? rosterForm(run) : null;
  const alternate = roster && rosterFollowReady(run);
  const stage = p.gallery?.queue ? p.gallery.stage + p.gallery.queue.length : 0;
  const stagesLeft = EMBER_STEPS.length - stage;
  if (role.skill || role.special || role.galleryKit) {
    let status = "技能就绪";
    if (alternate) status = "再按 "+actionKeyLabel("skill")+" · " + role.galleryKit.follow.name;
    else if (p.skillWait > 0) status = "冷却 " + p.skillWait.toFixed(1) + " 秒";
    else if (stage && !stagesLeft) status = "第三段已输入";
    else if (stage) status = "剩余 " + stagesLeft + " 段 · " + Math.max(0, p.gallery.until - run.time).toFixed(1) + " 秒内接续";
    setText("role-skill-status", status);
    const progress = stage ? stagesLeft / EMBER_STEPS.length : 1 - p.skillWait / role.cooldown;
    setMeter(byId("role-skill-fill"), alternate ? 1 : progress);
  }
  const locked = roster && (p.gallery.busy > run.time || !!p.gallery.travel);
  byId("touch-skill").disabled = run.mode !== "battle" || (p.skillWait > 0 && !alternate) || stagesLeft === 0
    || !!p.gallery?.birdCast || locked;
  if (p.special || p.gallery) {
    const state = p.special || p.gallery;
    const burst = roster ? rosterBurst(run) : null;
    const threshold = burst?.threshold || ULTIMATE_MAX;
    const ready = state.power >= threshold;
    if (roster) {
      setText("role-ultimate-name", burst.name);
      setText("role-ultimate-detail", formatControlHints(burst.detail));
    }
    setText("role-ultimate-status", state.birdCast ? "聚火中" : ready ? "大招就绪" : "命中充能 " + Math.floor(state.power) + "%");
    setMeter(byId("role-ultimate-fill"), Math.min(1, state.power / threshold));
    byId("touch-ultimate").disabled = run.mode !== "battle" || !ready || !!state.dive || !!state.dash
      || !!state.queue?.length || !!state.birdCast || state.scan > 0 || locked;
    let action = "";
    if (role.special === "switchrail") {
      action = (state.form === "close" ? "近战形态" : "远射形态") +
        (state.overdrive > 0 ? " · 交替 " + state.overdrive.toFixed(1) + " 秒" : "");
    } else if (role.special === "lens") {
      action = state.scan ? "扫描中，可转向" : state.charge !== null
        ? "蓄力 " + Math.round(state.charge / FULL_CHARGE * 100) + "%" : state.lens ? "棱镜已布置" : "";
    } else if (state.dive || state.lift > 0) {
      if (p.special) action = state.dive ? "下坠中" : state.heavyDive ? "大招起跳中" : "空中 · 点击攻击下坠";
    }
    if (roster) {
      const charge = state.charge;
      const phase = state.airUntil > run.time ? "空中 · 左键下坠" : form?.label;
      action = [charge && "蓄力 " + Math.round(charge.elapsed / charge.need * 100) + "%",
        locked && state.castName, phase, role.galleryKit.stockLabel && role.galleryKit.stockLabel + " " + state.stock]
        .filter(Boolean).join(" · ");
    }
    setText("role-action-state", action);
    byId("role-action-state").hidden = !action;
  }
  if (p.core) {
    const state=p.armed?"已准备 · 等待命中":p.coreWait>0?"冷却 "+p.coreWait.toFixed(1)+"s":actionKeyLabel("core")+" 准备招式";
    setText("core-detail",state+" · "+CORES[p.core].description);
    setMeter(byId("core-fill"),1-p.coreWait/coreCooldown(p.core));
  } else {
    setText("core-detail", "击败区域 Boss 后可取得招式");
  }
  const boss = run.bossScene?.enemy || run.enemies.find(enemy => enemy.hp>0 && ENEMIES[enemy.kind].boss);
  if (boss !== lastBoss) {
    lastBoss = boss;
    byId("boss-meter").hidden = !boss;
  }
  if (boss) {
    const state=run.bossScene?.type==="entry"?"入场":run.bossScene?.type==="defeat"?"已击败":
      boss.mobWeakUntil>run.time?"破绽 · 伤害提高50%":"第 "+(boss.bossPhase||1)+" 阶段";
    setText("boss-label",ENEMIES[boss.kind].name+" · "+state);
    const mechanics=bossMechanicStatus(boss,run.time);setText("boss-mechanic",mechanics);byId("boss-mechanic").hidden=!mechanics;
    const thresholds=bossPhaseThresholds(ENEMIES[boss.kind]);const meter=byId("boss-meter");
    meter.style.setProperty("--boss-upper",thresholds[0]*100+"%");
    meter.style.setProperty("--boss-lower",(thresholds[1]||0)*100+"%");
    meter.classList.toggle("leader-phases",thresholds.length===1);
    setMeter(byId("boss-fill"),boss.hp/boss.maxHp);
    byId("boss-meter").classList.toggle("weekly-phases",!!ENEMIES[boss.kind].weekly);
    byId("boss-meter").classList.toggle("weak-point",boss.mobWeakUntil>run.time);
  }
  const waveLabel = run.room?.waves ? "第 " + (run.wave + 1) + "/" + run.room.waves.length + " 波 · " : "";
  setText("encounter", run.mode === "battle" ? waveLabel + "敌人 " + run.enemies.length : "");
  const activeGrowth=[];
  if(run.growth.counterUntil>run.time) activeGrowth.push("反击就绪");
  if(run.growth.rallyUntil>run.time) activeGrowth.push("协攻就绪");
  setText("run-perks", run.perks.size ? "本局强化 " + [...run.perks].map(id => RUN_PERKS[id].name).join(" · ")+(activeGrowth.length?" ｜ "+activeGrowth.join(" · "):"") : "");
  byId("run-perks").title=[...run.perks].map(id=>RUN_PERKS[id].name+" · "+RUN_PERKS[id].detail).join("\n");
  byId("run-perks").hidden = !run.perks.size;
  const saveIndicator=byId("save-indicator");
  saveIndicator.hidden=!run.adventureId||!adventureSaveStatus||["hub","route","won","lost","endless-end"].includes(run.mode);
  if(!saveIndicator.hidden){saveIndicator.textContent=adventureSaveStatus.startsWith("存档写入失败")?"存档失败":"已存档";saveIndicator.title=adventureSaveStatus;}
  updateHubHUD();
  const npc=run.mode==="hub"?nearestHubNpc(run):null;
  const item=npc?{kind:"npc",label:"与 "+npc.name+" 交谈 · "+npc.function}:
    (run.mode==="explore"?nearbyFixture(run):null)||terrainControl(run);
  if (run.mode==="passage") setText("stage-detail",(run.passage.fast?"已清理道路 · 快行":"连接通道")+" · "+Math.round(passageProgress(run.passage)*100)+"%");
  byId("touch-interact").hidden = !item;
  if (item) setText("touch-interact-label", item.kind === "weapon" ? "拾取" : "互动");
  byId("interaction-tip").hidden = !item;
  if (item) {
    const label = byId("interaction-tip").lastElementChild;
    if (label.textContent !== item.label) label.textContent = item.label;
  }
  syncInterfaceHUD();
}

function togglePause() {
  if (run.mode === "panel") {
    closeInteraction(run);
  } else if (isPlaying()) {
    suspendedMode = run.mode;
    run.mode = "paused";
  } else if (run.mode === "paused") {
    run.mode = suspendedMode;
  } else return;
  if (isPlaying() && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  clearInput();
  updateView();
}

overlay.addEventListener("change",handleRelicField);
overlay.addEventListener("input",event=>{if(event.target.dataset.relicField==="search") handleRelicField(event);});
overlay.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (handleRelicAction(button)) return;
  const command=button.dataset.action;if(button.dataset.difficulty){selectDifficulty(button.dataset.difficulty);showTravelPicker();return;}
  if(command==="export-poster"){if(typeof downloadRunPoster==="function")downloadRunPoster(run);return;}
  if(command==="toggle-daily-factor"){if(typeof dailyChallengeEnabled!=="undefined"){dailyChallengeEnabled=!dailyChallengeEnabled;showTravelPicker();}return;}
  if(command==="adventure-resume"){resumeSavedAdventure();return;}
  if(command==="adventure-retry"){retryAdventure();return;}
  if(command==="adventure-reteam"){retryAdventure(false);return;}
  if(command==="adventure-suspend") {
    const previous=run.mode;run.mode=suspendedMode;
    checkpointAdventure(run,true);run.mode=previous;
    // Keep the durable checkpoint while returning to the hub without settling this adventure.
    run=newRun("scout",selectedPortrait);Object.assign(run.feel,combatPreferences);syncPlayerAvatar();prepareHub(run);clearInput();lastView=null;updateView();say("已返回尘歌壶 · 可在冒险家协会继续历练");return;
  }
  if(handleEndlessAction(command))return;
  if (handleHubAction(button.dataset.action)) return;
  if (portraitDraft && button.dataset.portraitChoice !== undefined) {
    portraitDraft = PORTRAIT_FILES[button.dataset.portraitChoice];
    updatePortraitPicker();
  } else if (button.dataset.action === "open-portraits") showPortraitPicker();
  else if (button.dataset.action === "close-portraits") closePortraitPicker();
  else if (button.dataset.action === "apply-portrait") closePortraitPicker(true);
  else if (partnerDraft !== undefined && button.dataset.partnerChoice !== undefined) {
    partnerDraft = PARTNERS.get(button.dataset.partnerChoice) || null;
    updatePartnerPicker();
  }
  else if (button.dataset.action === "open-partners") showPartnerPicker();
  else if (button.dataset.action === "close-partners") closePartnerPicker();
  else if (button.dataset.action === "apply-partner") closePartnerPicker(true);
  else if (button.dataset.route) chooseRoute(button.dataset.route);
  else if (button.dataset.action==="travel-mode-quick"||button.dataset.action==="travel-mode-full") {
    travelMode=button.dataset.action.endsWith("quick")?"quick":"full";
    showTravelPicker();
  }
  else if (button.dataset.offer) chooseOffer(run, button.dataset.offer);
  else if(button.dataset.refine&&arsenalOpen){
    if(refineWeapon(button.dataset.refine)){say("武器精炼成功");showArsenal(arsenalOpen);}
  }
  else if (button.dataset.arsenal && arsenalOpen) {
    const id = button.dataset.arsenal;
    if (arsenalOpen === "partner") {
      if (!canEquipPartnerWeapon(selectedPartner, id)) return;
      partnerSetup.weapons[selectedPartner.id] = id;
      savePartnerSetup();
    } else {
      if (!canEquipWeapon(run, id)) return;
      starterWeapon = id;
    }
    closeArsenal();
  }
  else if (button.dataset.codexCat && typeof showFoodCodex === "function") { showFoodCodex(button.dataset.codexCat); return; }
  else if (typeof handleBackpackAction === "function" && handleBackpackAction(button)) return;
  else if (button.dataset.action === "close-backpack") closeBackpack();
  else if (button.dataset.action === "open-arsenal") showArsenal();
  else if (button.dataset.action === "open-partner-arsenal") showArsenal("partner");
  else if (button.dataset.action === "close-arsenal") closeArsenal();
  else if (button.dataset.action === "default-weapon") {
    if (arsenalOpen === "partner" && selectedPartner) {
      delete partnerSetup.weapons[selectedPartner.id];
      savePartnerSetup();
    } else starterWeapon = null;
    closeArsenal();
  }
  else if (button.dataset.action === "route") resetRun();
  else if (button.dataset.action === "open-practice") showPracticePicker();
  else if (button.dataset.action === "close-practice") showRoute();
  else if (button.dataset.action === "practice-sword") startPractice("greatsword");
  else if (button.dataset.action === "practice-bow") startPractice("bow");
  else if(button.dataset.bossRegion)showBossPicker(button.dataset.bossRegion);
  else if(button.dataset.action==="boss-picker")showBossPicker();
  else if(button.dataset.action?.startsWith("boss-trial-"))startBossTrial(button.dataset.action.slice(11));
  else if (button.dataset.action === "boss-trial") startBossTrial();
  else if (button.dataset.action === "terrain-picker") showTerrainPicker();
  else if (button.dataset.action?.startsWith("terrain-trial-")) startTerrainTrial(button.dataset.action.slice("terrain-trial-".length));
  else if (button.dataset.action === "element-picker") showElementPicker();
  else if (button.dataset.action?.startsWith("element-trial-")) startElementTrial(button.dataset.action.slice(14));
  else if (button.dataset.action === "resume") togglePause();
  else if (button.dataset.action === "close-panel") closeInteraction(run);
});

for (const [id,key,stored] of [["partner-skill-auto-live","autoSkill","auto"],["partner-burst-auto-live","autoBurst","autoBurst"]]) {
  byId(id).addEventListener("change",event=>{
    if (!run.partner) return;
    run.partner[key]=event.target.checked;
    if (!run.elementTrial) {partnerSetup[stored]=event.target.checked;savePartnerSetup();}
  });
}

soundButton.addEventListener("click", () => {
  audioEnabled=!audioEnabled;
  gameAudio.setEnabled(audioEnabled);
  setSoundButton();
  saveAudioPreferences();
  if (audioEnabled) playSound("ui-confirm");
});
byId("audio-volume").addEventListener("input",event=>{
  audioVolume=Number(event.target.value)/100;
  gameAudio.setVolume(audioVolume);
  setSoundButton();
  saveAudioPreferences();
});
document.addEventListener("pointerdown",enableAudio,{capture:true,passive:true});
document.addEventListener("keydown",enableAudio,{capture:true,passive:true});
document.addEventListener("click",event=>{
  const button=event.target.closest?.("button");
  if (button && button!==soundButton && !button.disabled) playSound("ui-click");
},true);
document.addEventListener("visibilitychange",()=>{
  if (document.hidden) {checkpointAdventure(run,true);gameAudio.stopAmbience();}
  else if (audioEnabled && gameAudio.context) enableAudio();
});
byId("aim-assist").addEventListener("click",()=>setCombatPreference("assist"));
byId("screen-shake").addEventListener("click",()=>setCombatPreference("shakeEnabled"));
pauseButton.addEventListener("click", togglePause);
byId("touch-dash").addEventListener("pointerdown", event => {
  event.preventDefault();
  input.dash = true;
});
byId("touch-core").addEventListener("pointerdown", event => {
  event.preventDefault();
  input.core = true;
});
byId("touch-skill").addEventListener("pointerdown", event => {
  event.preventDefault();
  input.skill = true;
});
byId("touch-heavy").addEventListener("pointerdown", event => {
  event.preventDefault();
  input.heavyTap = true;
});
byId("touch-fire").addEventListener("pointerdown",event=>{
  if (run.mode!=="battle" || autoFinger!==null) return;
  event.preventDefault();
  event.currentTarget.setPointerCapture(event.pointerId);
  autoFinger=event.pointerId;
  input.autoTap=input.fireTap=true;
  input.manualOverride=mouseFire || aimFinger!==null;
});
byId("touch-ultimate").addEventListener("pointerdown", event => {
  event.preventDefault();
  input.ultimate = true;
});
byId("touch-partner").addEventListener("pointerdown", event => {
  event.preventDefault();
  input.partnerSkill = true;
});
byId("touch-partner-burst").addEventListener("pointerdown", event => {
  event.preventDefault();
  input.partnerBurst = true;
});
byId("touch-interact").addEventListener("click", () => {
  input.interact = true;
});
byId("touch-swap").addEventListener("click", () => {
  input.swap = true;
});

const fixedGameKeys = new Set(["KeyA", "KeyS", "KeyD", "KeyW", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyE"]);
window.addEventListener("keydown", event => {
  if (handleBindingInput(event)) return;
  if (!byId("hud-drawer").hidden) {
    if (event.code === "Escape" && !event.repeat) closeHudDrawer();
    return;
  }
  if (event.code === "Escape") {
    if (!event.repeat) {
      if (typeof backpackOpen !== "undefined" && backpackOpen) closeBackpack();
      else if (portraitDraft) closePortraitPicker();
      else if (partnerDraft !== undefined) closePartnerPicker();
      else if (arsenalOpen) closeArsenal();
      else if (run.hub&&run.mode==="route") showRoute();
      else if (overlay.classList.contains("practice-overlay") && run.hub) showRoute();
      else togglePause();
    }
    return;
  }
  if ((event.code === "KeyB" || event.code === "Tab") && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
    if (typeof toggleBackpack === "function" && (backpackOpen || canOpenBackpack())) {
      event.preventDefault();
      toggleBackpack();
      return;
    }
  }
  if (!event.repeat && isPlaying() && !event.ctrlKey && !event.metaKey && !event.altKey) {
    if (event.code === "Digit1" && typeof useQuickFoodSlot === "function") { useQuickFoodSlot(run, 0); return; }
    if (event.code === "Digit2" && typeof useQuickFoodSlot === "function") { useQuickFoodSlot(run, 1); return; }
    if (event.code === "Digit3" && typeof useQuickFoodSlot === "function") { useQuickFoodSlot(run, 2); return; }
  }
  const mapped = boundAction(event.code);
  if (!isPlaying() || (!fixedGameKeys.has(event.code) && !mapped) || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === "Space" && event.target.closest?.("button")) return;
  event.preventDefault();
  keys.add(event.code);
  if (!event.repeat && mapped==="fire") {
    input.autoTap=input.fireTap=true;
    input.manualOverride=mouseFire || aimFinger!==null;
  }
  if (!event.repeat && mapped==="heavy") input.heavyTap=true;
  if (!event.repeat && mapped==="dash") input.dash = true;
  if (!event.repeat && mapped==="core") input.core = true;
  if (!event.repeat && mapped==="skill") input.skill = true;
  if (!event.repeat && mapped==="ultimate") input.ultimate = true;
  if (!event.repeat && mapped==="partnerSkill") input.partnerSkill = true;
  if (!event.repeat && mapped==="partnerBurst") input.partnerBurst = true;
  if (!event.repeat && event.code === "KeyE") input.interact = true;
  if (!event.repeat && mapped==="swap") input.swap = true;
});
window.addEventListener("keyup", event => {
  keys.delete(event.code);
  if (boundAction(event.code)==="fire" && autoFinger===null) input.manualOverride=false;
});
window.addEventListener("blur", clearInput);
window.addEventListener("pagehide",()=>checkpointAdventure(run,true));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && isPlaying()) togglePause();
});

function getPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clamp((event.clientX - rect.left) / rect.width * FIELD.width, 0, FIELD.width),
    y: clamp((event.clientY - rect.top) / rect.height * FIELD.height, 0, FIELD.height)
  };
}

function updateWorldAim() {
  if (!input.aimScreen) return;
  const screen = input.aimScreen;
  const view = run.burstView || {scale: 1, x: 0, y: 0};
  input.aim.x = clamp((screen.x - view.x) / view.scale, 0, FIELD.width);
  input.aim.y = clamp((screen.y - view.y) / view.scale, 0, FIELD.height);
}

function aimAtScreen(point) {
  input.aimScreen = point;
  updateWorldAim();
}

canvas.addEventListener("contextmenu", event => event.preventDefault());
canvas.addEventListener("pointerdown", event => {
  if (!isPlaying() || event.button !== 0) return;
  event.preventDefault();
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  const point = getPosition(event);
  if (run.mode==="hub") {
    const npc=hubNpcAt(point);
    if (npc) {walkToHubNpc(npc);return;}
    if (run.hub?.dummy && distance(run.player, run.hub.dummy) < 235) {
      input.fireTap = true;
      mouseFire = true;
      return;
    }
    if (event.pointerType==="touch"&&!stick) {canvas.setPointerCapture(event.pointerId);stick={id:event.pointerId,...point,dx:0,dy:0};}
    return;
  }
  if (event.pointerType === "touch") {
    canvas.setPointerCapture(event.pointerId);
    if (point.x < FIELD.width / 2 && !stick) {
      stick = {id: event.pointerId, ...point, dx: 0, dy: 0};
    } else if (point.x >= FIELD.width / 2 && aimFinger === null) {
      aimFinger = event.pointerId;
      input.fireTap = true;
      input.manualTap=true;
      if (autoFinger!==null || boundKeyHeld("fire")) input.manualOverride=true;
      aimAtScreen(point);
      input.aim.visible = true;
    }
  } else {
    canvas.setPointerCapture(event.pointerId);
    mouseFire = true;
    input.fireTap = true;
    input.manualTap=true;
    if (autoFinger!==null || boundKeyHeld("fire")) input.manualOverride=true;
    aimAtScreen(point);
    input.aim.visible = true;
  }
});

canvas.addEventListener("pointermove", event => {
  if (!isPlaying()) return;
  const point = getPosition(event);
  if (run.mode==="hub"&&!stick) {canvas.style.cursor=hubNpcAt(point)?"pointer":"default";return;}
  if (event.pointerType !== "touch" || event.pointerId === aimFinger) {
    aimAtScreen(point);
    input.aim.visible = true;
    if (autoFinger!==null || boundKeyHeld("fire")) input.manualOverride=true;
  } else if (stick?.id === event.pointerId) {
    const dx = point.x - stick.x;
    const dy = point.y - stick.y;
    const scale = Math.max(45, Math.hypot(dx, dy));
    stick.dx = dx / scale;
    stick.dy = dy / scale;
  }
});

function releasePointer(event) {
  const cancelled=event.type==="pointercancel";
  if(cancelled&&(mouseFire||aimFinger===event.pointerId||autoFinger===event.pointerId)){
    input.fireTap=input.autoTap=input.manualTap=false;
    input.manualOverride=false;
    if(run.player.special)run.player.special.charge=null;
    if(run.player.gallery)run.player.gallery.charge=null;
    clearCombatInputs(run);
  }
  if (mouseFire || aimFinger === event.pointerId) {
    if(!cancelled)aimAtScreen(getPosition(event));
  }
  if (event.pointerType !== "touch") mouseFire = false;
  if (stick?.id === event.pointerId) stick = null;
  if (autoFinger===event.pointerId) {
    autoFinger=null;
    if (!boundKeyHeld("fire")) input.manualOverride=false;
  }
  if (aimFinger === event.pointerId) {
    aimFinger = null;
    input.aim.visible = false;
  }
}

canvas.addEventListener("pointerleave", event => {
  if (event.pointerType !== "touch") {
    mouseFire = false;
    input.aim.visible = false;
  }
});
window.addEventListener("pointerup", releasePointer);
window.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("lostpointercapture",event=>{
  if(stick?.id===event.pointerId)stick=null;
  if(aimFinger===event.pointerId){aimFinger=null;input.aim.visible=false;}
  if(event.pointerType!=="touch")mouseFire=false;
  if(autoFinger===event.pointerId){autoFinger=null;if(!boundKeyHeld("fire"))input.manualOverride=false;}
});
byId("touch-fire").addEventListener("lostpointercapture",event=>{
  if(autoFinger===event.pointerId){autoFinger=null;if(!boundKeyHeld("fire"))input.manualOverride=false;}
});

function startPureBossRush() {
  if (!["route", "lost", "won", "endless-end"].includes(run.mode)) return;
  enableAudio();
  run = newRun("scout", selectedPortrait);
  beginAdventureIdentity(run);
  run.growth.enabled = true;
  run.adventureMode = "full";
  run.difficulty = releasePreferences.difficulty;
  run.pureBossRush = true;
  Object.assign(run.feel, combatPreferences);
  syncPlayerAvatar();
  run.route = [...REGION_ORDER];
  run.partner = makePartner(selectedPartner, run.time, partnerSetup.weapons[selectedPartner?.id], partnerSetup.auto, partnerSetup.autoBurst);
  prepareRelicLoadout(run, selectedPortrait[0], selectedPartner);
  if (typeof initRunBackpack === "function") initRunBackpack(run);
  // Pure Trial: clear pantry food, grant a strong 4-star starter weapon + 3 talent points for pure Boss Rush!
  if (run.bag) {
    run.bag.foods = [];
    run.bag.quickFoods = [null, null, null];
    run.bag.talentPoints = 3;
    const rushW = typeof rollRunWeaponId === "function" ? rollRunWeaponId(run, "elite") : null;
    if (rushW && typeof addRunWeapon === "function") addRunWeapon(run, rushW, true);
  }
  applyHubMeal(run);
  syncWeaponLimits(run);
  run.player.hp = run.player.maxHp;
  clearInput();
  if (overlay.contains(document.activeElement)) document.activeElement.blur();
  enterDistrict(run);
  say("✦ 纯粹试炼开启：连续挑战 8 大地区周本首领！");
  updateView();
}

let gamepadPrev = [];
function pollGamepadInput() {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return {x: 0, y: 0};
  const pads = navigator.getGamepads();
  const gp = pads && Array.from(pads).find(Boolean);
  if (!gp) return {x: 0, y: 0};
  const dead = v => Math.abs(v) < 0.22 ? 0 : v;
  const gx = dead(gp.axes[0] || 0), gy = dead(gp.axes[1] || 0);
  const rx = dead(gp.axes[2] || 0), ry = dead(gp.axes[3] || 0);
  if (Math.hypot(rx, ry) > 0.25 && run?.player) {
    input.aim.x = run.player.x + rx * 200;
    input.aim.y = run.player.y + ry * 200;
    input.aim.visible = true;
    input.manualOverride = true;
  }
  const btn = i => Boolean(gp.buttons[i]?.pressed);
  const tap = i => btn(i) && !gamepadPrev[i];
  if (isPlaying()) {
    if (btn(0) || btn(7)) { input.firing = true; if (tap(0) || tap(7)) input.fireTap = true; }
    if (tap(1) || tap(5)) input.dash = true;
    if (tap(2) || tap(4)) input.skill = true;
    if (btn(3) || btn(6)) { input.heavy = true; if (tap(3) || tap(6)) input.heavyTap = true; }
    if (tap(10) || tap(11)) input.ultimate = true;
    if (tap(14) && typeof useQuickFoodSlot === "function") useQuickFoodSlot(run, 0);
    if (tap(12) && typeof useQuickFoodSlot === "function") useQuickFoodSlot(run, 1);
    if (tap(15) && typeof useQuickFoodSlot === "function") useQuickFoodSlot(run, 2);
    if (tap(13)) input.interact = true;
  }
  if (tap(9)) togglePause();
  if (tap(8) && typeof toggleBackpack === "function" && (backpackOpen || canOpenBackpack())) toggleBackpack();
  gamepadPrev = gp.buttons.map(b => Boolean(b?.pressed));
  return {x: gx, y: gy};
}

let lastHUDUpdate=-Infinity,lastHUDRun=null;const frameClock={accumulated:0};
function tick(now) {
  const frameTime=Math.max(0,(now-lastTime)/1000);
  const active=!document.hidden&&isPlaying();
  if(run.adventureId&&!document.hidden&&["battle","explore","passage","panel","endless-ready"].includes(run.mode))run.playedSeconds=(run.playedSeconds||0)+Math.min(frameTime,.25);
  lastTime = now;
  const gpMove = pollGamepadInput();
  const pressed = (...codes) => codes.some(code => keys.has(code)) ? 1 : 0;
  const x = (stick?.dx || 0) + gpMove.x + pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft");
  const y = (stick?.dy || 0) + gpMove.y + pressed("KeyS", "ArrowDown") - pressed("KeyW", "ArrowUp");
  const norm = Math.max(1, Math.hypot(x, y));
  input.x = x / norm;
  input.y = y / norm;
  input.autoAttack=boundKeyHeld("fire") || autoFinger!==null;
  input.firing = input.firing || mouseFire || aimFinger !== null || input.autoAttack;
  input.heavy = input.heavy || boundKeyHeld("heavy");
  if (input.aim.visible) updateWorldAim();
  input.joystick = stick && !stick.hud ? {x: stick.x, y: stick.y, tipX: stick.x + stick.dx * 44, tipY: stick.y + stick.dy * 44} : null;

  stepFrameClock(frameClock,frameTime,active,dt=>{
    if(run.mode==="hub")stepHousingHub(run,input,dt);
    else adventureRandomScope(run,()=>stepCombat(run,input,dt*(run.bossScene?1:burstSlowdown(run,reduceMotionQuery.matches||interfacePreferences.reducedEffects))));
    input.fireTap=input.heavyTap=input.dash=input.core=input.skill=input.ultimate=input.interact=input.swap=false;
    input.autoTap=input.manualTap=false;
    input.partnerSkill=input.partnerBurst=false;
  });
  updateView();
  if(now-lastHUDUpdate>=75||lastHUDRun!==run){updateHUD();lastHUDUpdate=now;lastHUDRun=run;}
  checkpointAdventure(run);
  for (const event of run.events) {
    if (event.type === "sound") playSound(event);
    else if (event.type === "talent" || event.type === "partner") showTalentAlert(event, now);
    else if (isPlaying()) say(event.text);
  }
  run.events.length = 0;
  if (!document.hidden) gameAudio.setScene(run);
  if (!announcement.hidden && now >= messageUntil) announcement.hidden = true;
  for (const notice of Array.from(talentAlerts.children)) if (now >= Number(notice.dataset.until)) notice.remove();
  talentAlerts.hidden = !talentAlerts.children.length || (!isPlaying() && run.mode !== "panel");
  if(!document.hidden)render(run, now / 1000, input);
  viewport.classList.toggle("burst-cinematic", run.burstCutVisible);
  viewport.classList.toggle("warning-priority",run.burstWarningVisible);
  requestAnimationFrame(tick);
}

byId("hub-guide").innerHTML=HUB_NPCS.map(npc=>`<button type="button" data-hub-npc="${npc.id}" class="hub-guide-button"><i style="--npc-color:${npc.color}"></i><span><strong>${npc.name}</strong><small>${npc.function}</small></span><b>›</b></button>`).join("");
byId("hud-bag-toggle")?.addEventListener("click", () => { if (typeof toggleBackpack === "function") toggleBackpack(); });
byId("hud-quick-foods")?.addEventListener("click", event => {
  const btn = event.target.closest("[data-quick-food]");
  if (btn && typeof useQuickFoodSlot === "function") useQuickFoodSlot(run, Number(btn.dataset.quickFood));
});
byId("hub-guide").addEventListener("click",event=>{
  const button=event.target.closest("[data-hub-npc]");
  if (button&&run.mode==="hub") {walkToHubNpc(HUB_NPC_BY_ID.get(button.dataset.hubNpc));button.blur();}
});
prepareFirstLoadout();
syncPlayerAvatar();
prepareHub(run);
const initialCheckpoint=getAdventureCheckpoint();
if(initialCheckpoint){run.mode="route";run.hub.activeNpc="adventure";}
setSoundButton();
updateCombatPreferenceButtons();
initializeInterface();initializeReleaseUI();
updateView();
updateHUD();
requestAnimationFrame(tick);
