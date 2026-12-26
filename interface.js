"use strict";

const INTERFACE_KEY = "frostline-interface-v1";
const DEFAULT_ACTION_KEYS = {
  fire:"KeyZ", heavy:"KeyC", dash:"Space", skill:"KeyF", ultimate:"KeyG",
  partnerSkill:"KeyH", partnerBurst:"KeyJ", core:"KeyQ", swap:"KeyR"
};
const ACTION_NAMES = {
  fire:"辅助普攻", heavy:"重击", dash:"闪避", skill:"战技", ultimate:"大招",
  partnerSkill:"伙伴战技", partnerBurst:"伙伴大招", core:"首领招式", swap:"切换武器"
};
const RESERVED_ACTION_KEYS = new Set(["KeyW","KeyA","KeyS","KeyD","KeyE","Escape",
  "ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]);

function readInterfacePreferences() {
  const defaults = {damageNumbers:true, reducedEffects:false, touchSize:"standard", bindings:{...DEFAULT_ACTION_KEYS}};
  try {
    const saved = JSON.parse(localStorage.getItem(INTERFACE_KEY));
    if (!saved) return defaults;
    const bindings = {...defaults.bindings, ...Object.fromEntries(Object.entries(saved.bindings || {})
      .filter(([action,code]) => action in DEFAULT_ACTION_KEYS && validActionKey(code)))};
    if (new Set(Object.values(bindings)).size !== Object.keys(bindings).length) return defaults;
    return {damageNumbers:saved.damageNumbers !== false, reducedEffects:saved.reducedEffects === true,
      touchSize:saved.touchSize === "large" ? "large" : "standard", bindings};
  } catch { return defaults; }
}

function validActionKey(code) {
  return typeof code === "string" && /^(Key[A-Z]|Digit[0-9]|Space)$/.test(code) && !RESERVED_ACTION_KEYS.has(code);
}

const interfacePreferences = readInterfacePreferences();

function saveInterfacePreferences() {
  try { localStorage.setItem(INTERFACE_KEY, JSON.stringify(interfacePreferences)); } catch {}
}

function actionKeyLabel(action) {
  return interfacePreferences.bindings[action]?.replace(/^Key|^Digit/,"") || "";
}

function formatControlHints(text) {
  return typeof text==="string" ? text.replace(/\b(Z|C|F|G|H|J|Q|R)\b/g,letter=>{
    const action=Object.keys(DEFAULT_ACTION_KEYS).find(key=>DEFAULT_ACTION_KEYS[key]==="Key"+letter);
    return action ? actionKeyLabel(action) : letter;
  }) : text;
}

function boundAction(code) {
  return Object.keys(interfacePreferences.bindings).find(action => interfacePreferences.bindings[action] === code);
}

function boundKeyHeld(action) {
  return keys.has(interfacePreferences.bindings[action]);
}

// Hand-drawn pixel glyphs at the same scale as the game's item art.
// "." is clear, "x" is the main colour, and "+" is a highlight.
const HUD_PIXEL_ICONS = {
  coin:["....xxxx....","..xx++++xx..",".xx+xxxx+xx.","xx+xx++xx+xx","x+xx+xx+xx+x","x+xx+xx+xx+x","x+xx+xx+xx+x","x+xx+xx+xx+x","xx+xx++xx+xx",".xx+xxxx+xx.","..xx++++xx..","....xxxx...."],
  compass:[".....x......","....xxx.....","...x+x+x....","..x..+..x...","..x.+++..x..",".x..+x+..x..",".x.++x+..x..","..x.+x...x..","..x.+...x...","...xxx.x....","....xxx.....",".....x......"],
  book:[".xxxxx.xxxxx",".x+++x.x+++x",".x...xxx...x",".x.xx.x.xx.x",".x...x.x...x",".x.xx.x.xx.x",".x...x.x...x",".x.xx.x.xx.x",".x...x.x...x",".xxxxx.xxxxx",".....xxx...."],
  gear:["....xxxx....","..x.xxxx.x..","..xxxxxxx...",".xx..xx..xx.","xxx..xx..xxx","xxxx....xxxx","xxxx....xxxx","xxx..xx..xxx",".xx..xx..xx.","...xxxxxxx..","..x.xxxx.x..","....xxxx...."],
  map:[".xxxx..xxxx.","xx..xxxx..xx","x...x..x...x","x.x.x..x.x.x","x...xxxx...x","x...x..x...x","x.x.x..x.x.x","x...x..x...x","xx..xxxx..xx",".xxxx..xxxx."],
  interact:["....xxxx....","...x++++x...","...x+..+x...","...x+..+x...","...x++++x...",".....xx.....",".....xx.....","....xxxx....","...xxxxxx...","...xx..xx...","....xxxx...."],
  swap:[".......xx...","........xx..",".xxxxxxxxxx.","xxxxxxxxxxxx",".........x..","..x.........","xxxxxxxxxxxx",".xxxxxxxxxx.","..xx........","...xx......."],
  dash:[".........x..","........xx..",".......xx...","......xxx...","...xxxxxx...","..xxx++xxxxx",".xxx+++xxxx.","xxx+++xxx...","...+xxx.....","..xxx.......",".xx.........","xx.........."],
  fire:[".........xxx","........x++x",".......x++x.","......x++x..",".....x++x...","....x++x....","...x++x.....","..x++xx.....",".x++xx.x....",".xxxxxx.....","xxxxx.x.....","xxx........."],
  heavy:[".......xxxxx","......x++++x",".....x++++x.","....x++++x..","...x++++x...","..x++++x....",".x++++x.....","xx+++x......",".xxxxxx.....","..xx..xx....",".xx.........","xx.........."],
  skill:[".....xx.....","...xx++xx...","..x++++++x..",".x++x++x++x.",".x++x++x++x.","x++++xx++++x","x++++xx++++x",".x++x++x++x.",".x++x++x++x.","..x++++++x..","...xx++xx...",".....xx....."],
  burst:[".....xx.....","..x..xx..x..","...x++++x...","....++++....",".xx++++++xx.","x++++++++++x","x++++++++++x",".xx++++++xx.","....++++....","...x++++x...","..x..xx..x..",".....xx....."],
  ally:["...xxxx.....","..x++++x....","..x+xx+x....","...x++x.....","...xxxx.....",".xx++++xx...","x+x++++x+x..","x.x++++x.x..","..x++++x....","..xxxxxx....","..xx..xx....",".xxx..xxx..."],
  allyburst:[".....xx.....","..x..xx..x..","...xxxxxx...","...x++++x...",".xxx+xx+xxx.","x..x++++x..x","x..xxxxxx..x",".xxx++++xxx.","...x++++x...","...xxxxxx...","..x..xx..x..",".....xx....."],
  core:[".....xx.....","....x++x....","...x++++x...","..x++xx++x..",".x++x++x++x.","x++x++++x++x","x++x++++x++x",".x++x++x++x.","..x++xx++x..","...x++++x...","....x++x....",".....xx....."],
  bow:[".......xx...","......x..x..",".....x....x.","....x......x","...x......xx","..x.....xx..",".x....xx....","x...xx......",".xxx........","xx.........."],
  spear:[".........xxx","........x++x",".......x++x.","......x++x..",".....xxxx...","....xx......","...xx.......","..xx........",".xx.........","xx.........."],
  beam:[".........xxx",".......xxxx.",".....xxxx...","...xxx......",".xxx...xxx..","xxx..xxxx...","...xxxx.....","..xxx.......",".xx........."],
  orb:["....xxxx....","..xx++++xx..",".x++++++++x.","x+++xxxx+++x","x+++x++x+++x","x+++x++x+++x","x+++xxxx+++x",".x++++++++x.","..xx++++xx..","....xxxx...."],
  guard:["xxxxxxxxxxxx","x++++++++++x","x+xxxxxxxx+x","x+x++++++x+x","xx+x++++x+xx",".x+x++++x+x.",".xx+x++x+xx.","..x+x++x+x..","...xxxxxx...","....xxxx....",".....xx....."],
  field:[".....xx.....","..xxx..xxx..",".x..++++..x.","x..++..++..x","x.+..++..+.x","x.+..++..+.x","x..++..++..x",".x..++++..x.","..xxx..xxx..",".....xx....."],
  flame:["......x.....",".....xx.....","....x+x..x..","....x++xx...","...x++++x...","..x++++++x..",".x++xx++++x.","x++x++x++++x","x++x+++x+++x",".x++++++++x.","..xxxxxxxx.."],
  phoenix:["x..........x","xx........xx","x+x..xx..x+x","x++xx++xx++x",".x++++++++x.","..x++xx++x..","...x++++x...","....x++x....","...x+xx+x...","..xx....xx.."],
  ice:[".....xx.....","..x..xx..x..","...x.xx.x...","....xxxx....","xx..xxxx..xx","xxxxxxxxxxxx","xxxxxxxxxxxx","xx..xxxx..xx","....xxxx....","...x.xx.x...","..x..xx..x..",".....xx....."],
  wave:["............","....xx......","...x++x.....","..x++++x....",".x++++++xx..","x+++xxx+++xx","xxxx...x+++x","........xxxx",".xxx...xxx..","x+++xxx+++xx","xxxx...xxxxx"],
  leaf:["........xxxx","......xx+++x","....xx+++++x","...x++xx++x.","..x++x++x+x.","..x+x++x+x..",".x+x++x+x...",".xx++x+x....","x++++xx.....","xxxxxx......"],
  bolt:["......xxxxx.",".....xxxxx..","....xxxxx...","...xxxxx....","..xxxxxxx...","...xxxxx....","....xxxx....","...xxxx.....","..xxxx......",".xxxx.......","xxxx........","xx.........."],
  rock:["....xxxx....","..xx++++xx..",".x++xxxx++x.","x++x++++x++x","x+x++xx++x+x","x+x++xx++x+x","x++x++++x++x",".x++xxxx++x.","..xx++++xx..","....xxxx...."],
  wind:["....xxxx....","..xx++++xx..",".x++xxxx++x.","x++xx..x++x.","x+x..xx++x..","x+x.x++++x..","x+x.x+xxx...","x+x.x+xxxx..",".x+x..x++xx.","..xxxxxxxx.."]
};

function drawHudIcon(canvas, name, color="#c9deb8") {
  const pattern = HUD_PIXEL_ICONS[name];
  if (!pattern) return;
  const key = name + color;
  if (canvas.dataset.drawn === key) return;
  canvas.dataset.drawn = key;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,20,20);
  ctx.imageSmoothingEnabled = false;
  const offsetY = Math.floor((20-pattern.length)/2);
  const offsetX = Math.floor((20-Math.max(...pattern.map(row => row.length)))/2);
  // A one-pixel dark silhouette keeps the glyph legible on bright artwork.
  ctx.fillStyle = "#0d2223";
  pattern.forEach((row,y) => Array.from(row).forEach((pixel,x) => {
    if (pixel !== ".") ctx.fillRect(offsetX+x-1, offsetY+y-1, 3, 3);
  }));
  pattern.forEach((row,y) => Array.from(row).forEach((pixel,x) => {
    if (pixel === ".") return;
    ctx.fillStyle = pixel === "+" ? "#fff0c7" : color;
    ctx.fillRect(offsetX+x,offsetY+y,1,1);
  }));
}

const DRAWER_TITLES = {guide:"庭院指引",stats:"本局战况",equipment:"角色与装备",partner:"随行伙伴",map:"历练路线",settings:"游戏设置"};
let drawerRun = null;
let drawerOwnsPause = false;
let listeningAction = null;
let mapSignature = "";
let hudWeaponId = "";
let hudBackdrop = "";

function inHousingHub() {
  return Boolean(run.hub && !run.room);
}

function availableDrawerTabs() {
  const hub = inHousingHub();
  return new Set(hub ? ["guide","settings"] :
    ["stats","equipment","map","settings",...(run.partner ? ["partner"] : [])]);
}

function showDrawerTab(tab) {
  if (!availableDrawerTabs().has(tab)) tab = "settings";
  const drawer = byId("hud-drawer");
  drawer.dataset.tab = tab;
  setText("hud-drawer-title", DRAWER_TITLES[tab]);
  const tabs = availableDrawerTabs();
  for (const button of byId("hud-tabs").querySelectorAll("[data-hud-tab]")) {
    button.hidden = !tabs.has(button.dataset.hudTab);
    button.setAttribute("aria-selected", String(button.dataset.hudTab === tab));
  }
  drawer.scrollTop = 0;
  if (tab !== "settings") cancelKeyListening();
}

function openHudDrawer(tab) {
  const drawer = byId("hud-drawer");
  if (!drawer.hidden) {
    showDrawerTab(tab);
    return;
  }
  drawerRun = run;
  drawerOwnsPause = isPlaying() && (tab !== "guide" || !inHousingHub());
  if (drawerOwnsPause) togglePause();
  else clearInput();
  document.body.classList.toggle("hud-drawer-paused",drawerOwnsPause);
  drawer.hidden = byId("hud-drawer-shade").hidden = false;
  byId("hud-drawer").setAttribute("aria-modal","true");
  showDrawerTab(tab);
  byId("hud-drawer-close").focus({preventScroll:true});
}

function closeHudDrawer(resume=true) {
  if (byId("hud-drawer").hidden) return;
  byId("hud-drawer").hidden = byId("hud-drawer-shade").hidden = true;
  byId("hud-drawer").removeAttribute("aria-modal");
  document.body.classList.remove("hud-drawer-paused");
  cancelKeyListening();
  const shouldResume = resume && drawerOwnsPause && drawerRun === run && run.mode === "paused";
  drawerOwnsPause = false;
  drawerRun = null;
  if (shouldResume) togglePause();
  clearInput();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function setHudVital(id,value,max) {
  const ratio = max > 0 ? value/max : 0;
  setMeter(byId("hud-"+id+"-fill"),ratio);
  setText("hud-"+id+"-text",Math.ceil(value)+" / "+max);
}

function updateHudMap() {
  const source = byId("minimap");
  const preview = byId("hud-minimap");
  const signature = source.getAttribute("style") + source.innerHTML;
  if (signature !== mapSignature) {
    mapSignature = signature;
    const nodes = [...source.children].map(node=>({
      node:node.cloneNode(true),col:Number(node.style.getPropertyValue("--col")),row:Number(node.style.getPropertyValue("--row"))
    }));
    if (!nodes.length) return preview.replaceChildren();
    const minCol=Math.min(...nodes.map(node=>node.col)), minRow=Math.min(...nodes.map(node=>node.row));
    preview.style.setProperty("--map-cols",Math.max(...nodes.map(node=>node.col))-minCol+1);
    preview.style.setProperty("--map-rows",Math.max(...nodes.map(node=>node.row))-minRow+1);
    preview.replaceChildren(...nodes.map(({node,col,row})=>{
      node.style.setProperty("--col",col-minCol+1);
      node.style.setProperty("--row",row-minRow+1);
      return node;
    }));
  }
}

function updateActionFeedback(id,progress,status,color,title,icon) {
  const button = byId("touch-"+id);
  const percent = Math.round(clamp(progress,0,1)*100)+"%";
  if (button.style.getPropertyValue("--fill") !== percent) button.style.setProperty("--fill",percent);
  if (color && button.style.getPropertyValue("--action-color") !== color) button.style.setProperty("--action-color",color);
  const state = button.querySelector(".action-state");
  if (state && state.textContent !== status) state.textContent = status;
  if (title && button.title !== title) button.title = title;
  if (color) drawHudIcon(button.querySelector("canvas"),icon||button.querySelector("canvas").dataset.pixelIcon,color);
}

function actionIcon(move,element,weaponKind) {
  return ({cut:weaponKind==="polearm"?"spear":weaponKind==="greatsword"?"heavy":"fire",
    dash:"dash",beam:"beam",field:"field",area:"burst",bolt:weaponKind==="bow"?"bow":"orb",
    guard:"guard",stance:"skill",stock:"core"})[move] ||
    ({fire:"flame",water:"wave",grass:"leaf",lightning:"bolt",stone:"rock",ice:"ice",wind:"wind"})[element] || "skill";
}

function syncInterfaceHUD() {
  const hub = inHousingHub();
  const active = isPlaying();
  const hasRoute = Boolean(run.room && run.district);
  const player = run.player;
  const scenePath=hub?"hub-assets/cloud-courtyard.png":run.layout?.scene?.image||"";
  if (scenePath!==hudBackdrop) {
    hudBackdrop=scenePath;
    viewport.style.setProperty("--world-background",scenePath?'url("'+encodeURI(scenePath)+'")':"none");
  }
  byId("hud-brand").hidden = !hub && hasRoute;
  byId("hud-party").hidden = hub || !hasRoute;
  byId("hud-guide-toggle").hidden = !hub || run.mode!=="hub";
  byId("hud-details-toggle").hidden = !hasRoute || hub;
  const bagBtn = byId("hud-bag-toggle");
  if (bagBtn) {
    bagBtn.hidden = !["battle", "explore", "passage", "hub"].includes(run.mode) || Boolean(run.bossScene);
    const pts = run.bag?.talentPoints || 0;
    const bagSpan = bagBtn.querySelector("span");
    if (bagSpan) bagSpan.textContent = pts > 0 ? `背包 B (+${pts})` : "背包 B";
  }
  if (typeof updateHudQuickFoods === "function") updateHudQuickFoods(run);
  byId("hud-coin").hidden = !hasRoute && !hub;
  byId("hud-command").hidden = !active || hub;
  byId("hud-joystick").hidden = !active || hub;
  byId("hud-weapon").hidden = hub || !hasRoute;
  byId("hud-hub-help").hidden = !hub;
  byId("hud-map").hidden = !hasRoute || !active;
  byId("hud-coin").title = hub ? "洞天宝钱" : "本局金币";
  setText("hud-coin-count",String(hub ? hubProfile.coins : run.coins));
  if (hub) {
    const hName = selectedPortrait?.[0] || "旅者";
    const cLv = typeof heroConstellationLevel === "function" ? heroConstellationLevel(hName) : 0;
    const pantryN = typeof foodProfile !== "undefined" ? (foodProfile.pantry?.length || 0) : 0;
    setText("stage-detail", `${hName} · C${cLv}命 · 口粮 ${pantryN}/3 · 步入北门出征`);
  }

  if (!byId("hud-drawer").hidden && (drawerRun !== run || (!availableDrawerTabs().has(byId("hud-drawer").dataset.tab)))) closeHudDrawer(false);
  if (!byId("hud-drawer").hidden && byId("hud-drawer").dataset.tab==="guide" && run.mode==="route") closeHudDrawer(false);

  if (hasRoute) {
    const heroUrl = byId("battle-portrait-image").getAttribute("src");
    if (heroUrl && byId("hud-hero-portrait").getAttribute("src") !== heroUrl) byId("hud-hero-portrait").src = heroUrl;
    setText("hud-hero-name", selectedPortrait[0]);
    setHudVital("hp",player.hp,player.maxHp);
    const activeShield = Math.max(0, (player.weaponShield || 0) + (run.partner?.shield || 0));
    const shieldEl = byId("hud-shield");
    if (activeShield > 0.5) {
      window._hudShieldMax = Math.max(window._hudShieldMax || 0, activeShield);
      if (shieldEl) shieldEl.hidden = false;
      setHudVital("shield", activeShield, Math.ceil(window._hudShieldMax));
    } else {
      window._hudShieldMax = 0;
      if (shieldEl) shieldEl.hidden = true;
    }
    if (hudWeaponId !== player.weapon) {
      hudWeaponId = player.weapon;
      equipmentArt(byId("hud-weapon-art"),player.weapon,null);
      setText("hud-weapon-name",WEAPONS[player.weapon].name);
    }
    updateHudMap();
  }
  const partner = run.partner;
  byId("hud-ally").hidden = !partner || hub || !hasRoute;
  if (partner && !hub && hasRoute) {
    const url = partnerPortraitUrl(partner.entry);
    if (byId("hud-ally-portrait").getAttribute("src")!==url) byId("hud-ally-portrait").src=url;
    setText("hud-ally-name",partner.entry.name);
    const wait = Math.max(0,partner.readyAt-run.time);
    const charge = clamp(partner.charge/PARTNER_BURST_MAX,0,1);
    setText("hud-ally-skill",partner.cast ? "施放中" : wait>0 ? "战技 "+Math.ceil(wait)+"s" : "战技就绪");
    setMeter(byId("hud-ally-fill"),charge);
    setText("hud-ally-burst",charge>=1?"大招就绪":"大招 "+Math.floor(charge*100)+"%");
    const color = partnerColor(partner.entry);
    updateActionFeedback("partner",wait>0?1-wait/partner.skill.cooldown:1,wait>0?Math.ceil(wait)+"s":"",color,partner.skill.name);
    updateActionFeedback("partner-burst",charge,charge>=1?"":Math.floor(charge*100)+"%",color,partner.burst.name);
  }
  // Exploration permits movement, interaction and switching weapons. Attacks are
  // deliberately disabled until the room enters battle.
  const battle = run.mode==="battle";
  byId("touch-swap").disabled = hub || !hasRoute;
  byId("touch-heavy").disabled = !battle || run.cleared>0;
  byId("touch-core").disabled = !battle || !player.core || player.armed || player.coreWait>0;
  const kit = run.role.galleryKit;
  const element = kit?.element || (selectedPortrait[0]==="迪卢克" ? "fire" : "physical");
  const color = ROSTER_COLORS[element] || "#b5d2ae";
  const ability = kit?.ability?.moves?.find(move=>move.power>0) || kit?.ability?.moves?.[0];
  const burst = kit?.burst?.moves?.find(move=>move.power>0) || kit?.burst?.moves?.[0];
  const skillPercent = parseFloat(byId("role-skill-fill").style.width || "100")/100;
  const burstPercent = parseFloat(byId("role-ultimate-fill").style.width || "0")/100;
  const skillStatus = player.skillWait>0 ? player.skillWait.toFixed(1)+"s" : "";
  updateActionFeedback("dash",1-player.dash/DASH_TIME,player.dash>0?player.dash.toFixed(1)+"s":"","#9ad8df","闪避 ("+actionKeyLabel("dash")+")");
  updateActionFeedback("skill",skillPercent,skillStatus,color,byId("role-skill").textContent,actionIcon(ability?.kind,element,run.weaponKind));
  updateActionFeedback("ultimate",burstPercent,burstPercent>=1?"":Math.floor(burstPercent*100)+"%",color,byId("role-ultimate-name").textContent,
    selectedPortrait[0]==="迪卢克"?"phoenix":actionIcon(burst?.kind,element,run.weaponKind));
  updateActionFeedback("core",player.core?1-player.coreWait/coreCooldown(player.core):0,player.armed?"已准备":player.coreWait>0?player.coreWait.toFixed(1)+"s":"",
    player.core?CORES[player.core].color:"#b4a9c9",player.core?CORES[player.core].name:"击败首领后获得招式");
  byId("touch-core").setAttribute("aria-current",String(Boolean(player.armed)));
  const fireIcon = {sword:"fire",greatsword:"heavy",polearm:"spear",bow:"bow",catalyst:"orb"}[run.weaponKind] || "fire";
  drawHudIcon(byId("touch-fire").querySelector("canvas"),fireIcon,"#f2d48d");
  if (!stick?.hud) {
    byId("hud-joystick-thumb").style.removeProperty("--joy-x");
    byId("hud-joystick-thumb").style.removeProperty("--joy-y");
  }
}

function syncInterfaceSettings() {
  for (const [id,enabled] of [["hud-damage-toggle",interfacePreferences.damageNumbers],["hud-effects-toggle",interfacePreferences.reducedEffects]]) {
    const button = byId(id);
    button.setAttribute("aria-pressed",String(enabled));
    button.querySelector("span").textContent = enabled ? "开" : "关";
  }
  document.querySelector(".cabinet").dataset.touchSize = interfacePreferences.touchSize;
  byId("hud-touch-size").value = interfacePreferences.touchSize;
  for (const button of document.querySelectorAll("[data-bind-action]")) {
    button.querySelector("kbd").textContent = actionKeyLabel(button.dataset.bindAction);
  }
  for (const label of document.querySelectorAll("[data-key-action]")) label.textContent = actionKeyLabel(label.dataset.keyAction);
}

function cancelKeyListening() {
  listeningAction = null;
  document.querySelectorAll("[data-bind-action].listening").forEach(button => button.classList.remove("listening"));
  setText("hud-key-message","");
}

function handleBindingInput(event) {
  if (!listeningAction) return false;
  event.preventDefault();
  if (event.code==="Escape") {cancelKeyListening(); return true;}
  if (!validActionKey(event.code)) {
    setText("hud-key-message","请选择未占用的字母键、数字键或空格。");
    return true;
  }
  const conflict = boundAction(event.code);
  if (conflict && conflict!==listeningAction) {
    setText("hud-key-message","此键已用于"+ACTION_NAMES[conflict]+"。");
    return true;
  }
  interfacePreferences.bindings[listeningAction] = event.code;
  lastLoadout = "";
  lastPartner = null;
  clearInput();
  saveInterfacePreferences();
  syncInterfaceSettings();
  cancelKeyListening();
  return true;
}

function initializeInterface() {
  for (const icon of document.querySelectorAll("canvas[data-pixel-icon]")) {
    drawHudIcon(icon,icon.dataset.pixelIcon,icon.dataset.pixelIcon==="coin"?"#edc873":"#c7dcc0");
  }
  byId("hud-key-bindings").innerHTML = Object.entries(ACTION_NAMES).map(([action,label]) =>
    `<button type="button" data-bind-action="${action}"><span>${label}</span><kbd></kbd></button>`).join("");
  byId("hud-key-bindings").addEventListener("click", event => {
    const button = event.target.closest("[data-bind-action]");
    if (!button) return;
    cancelKeyListening();
    listeningAction = button.dataset.bindAction;
    button.classList.add("listening");
    setText("hud-key-message","按下新的按键，Esc 取消。");
  });
  byId("hud-reset-keys").addEventListener("click",() => {
    interfacePreferences.bindings={...DEFAULT_ACTION_KEYS};
    lastLoadout = "";
    lastPartner = null;
    cancelKeyListening();
    clearInput();
    saveInterfacePreferences();
    syncInterfaceSettings();
  });
  document.addEventListener("click",event=>{
    const tab = event.target.closest("[data-hud-tab]");
    if (tab) openHudDrawer(tab.dataset.hudTab);
  });
  byId("hud-drawer-close").addEventListener("click",()=>closeHudDrawer());
  byId("hud-drawer-shade").addEventListener("click",()=>closeHudDrawer());
  byId("hub-guide").addEventListener("click",event=>{
    if (event.target.closest("[data-hub-npc]")) closeHudDrawer(false);
  });
  byId("hud-damage-toggle").addEventListener("click",()=>{
    interfacePreferences.damageNumbers=!interfacePreferences.damageNumbers;
    saveInterfacePreferences();syncInterfaceSettings();
  });
  byId("hud-effects-toggle").addEventListener("click",()=>{
    interfacePreferences.reducedEffects=!interfacePreferences.reducedEffects;
    saveInterfacePreferences();syncInterfaceSettings();
  });
  byId("hud-touch-size").addEventListener("change",event=>{
    interfacePreferences.touchSize=event.target.value;
    saveInterfacePreferences();syncInterfaceSettings();
  });
  const fullscreen = byId("hud-fullscreen");
  fullscreen.disabled = !document.fullscreenEnabled;
  fullscreen.addEventListener("click",async()=>{
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { setText("hud-key-message","当前浏览器无法切换全屏，可以使用浏览器的全屏功能。"); }
  });
  document.addEventListener("fullscreenchange",()=>setText("hud-fullscreen",document.fullscreenElement?"退出全屏":"全屏显示"));
  const exportBtn = byId("hud-export-save");
  const importBtn = byId("hud-import-save");
  const importFile = byId("hud-import-file");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      try {
        const dump = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("frostline-")) dump[k] = localStorage.getItem(k);
        }
        const blob = new Blob([JSON.stringify({version: 1, exportedAt: new Date().toISOString(), data: dump}, null, 2)], {type: "application/json"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `霜轨余烬_全量存档备份_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        setText("hud-key-message", `已导出 ${Object.keys(dump).length} 项全量存档数据！`);
      } catch { setText("hud-key-message", "导出存档失败。"); }
    });
  }
  if (importBtn && importFile) {
    importBtn.addEventListener("click", () => importFile.click());
    importFile.addEventListener("change", async () => {
      const file = importFile.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const entries = parsed?.data || parsed;
        let restored = 0;
        for (const [k, v] of Object.entries(entries || {})) {
          if (k.startsWith("frostline-") && typeof v === "string") {
            localStorage.setItem(k, v);
            restored++;
          }
        }
        if (restored > 0) {
          setText("hud-key-message", `已恢复 ${restored} 项存档，正在刷新生效…`);
          setTimeout(() => location.reload(), 650);
        } else setText("hud-key-message", "未识别到有效的霜轨余烬存档数据。");
      } catch { setText("hud-key-message", "存档文件解析失败，请确认是导出的 JSON 备份。"); }
      importFile.value = "";
    });
  }
  const bgmFile = byId("hud-bgm-file");
  let pendingBgmMood = "hub";
  for (const btn of document.querySelectorAll("[data-bgm-pick]")) {
    btn.addEventListener("click", () => {
      pendingBgmMood = btn.dataset.bgmPick;
      bgmFile?.click();
    });
  }
  if (bgmFile) {
    bgmFile.addEventListener("change", () => {
      const file = bgmFile.files?.[0];
      if (!file || typeof gameAudio === "undefined" || !gameAudio.registerCustomTrack) return;
      const url = URL.createObjectURL(file);
      gameAudio.registerCustomTrack(pendingBgmMood, url);
      setText("hud-key-message", `已替换【${pendingBgmMood === "hub" ? "云庭" : pendingBgmMood === "boss" ? "首领战" : "战斗"}】配乐：${file.name}`);
      bgmFile.value = "";
    });
  }
  const animToggle = byId("hud-anim-sheets-toggle");
  const syncAnimToggle = () => {
    if (!animToggle || typeof animatedSheetsEnabled === "undefined") return;
    animToggle.setAttribute("aria-pressed", String(animatedSheetsEnabled));
    const sp = animToggle.querySelector("span");
    if (sp) sp.textContent = animatedSheetsEnabled ? "开" : "关";
  };
  if (animToggle) {
    syncAnimToggle();
    animToggle.addEventListener("click", () => {
      if (typeof setAnimatedSheetsEnabled === "function") setAnimatedSheetsEnabled(!animatedSheetsEnabled);
      syncAnimToggle();
    });
  }
  const sheetBtn = byId("hud-load-sheet");
  const sheetFile = byId("hud-sheet-file");
  if (sheetBtn && sheetFile) {
    sheetBtn.addEventListener("click", () => sheetFile.click());
    sheetFile.addEventListener("change", () => {
      const file = sheetFile.files?.[0];
      if (!file || typeof registerLiveAnimatedSheet !== "function") return;
      const heroName = (typeof selectedPortrait !== "undefined" && selectedPortrait?.[0]) || "当前角色";
      const url = URL.createObjectURL(file);
      registerLiveAnimatedSheet("hero", heroName, url, 4, 3);
      setText("hud-key-message", `已为【${heroName}】载入 4×3 多帧逐帧动画表：${file.name}（立刻移动/挥砍查看效果！）`);
      sheetFile.value = "";
    });
  }
  const joystick = byId("hud-joystick");
  const thumb = byId("hud-joystick-thumb");
  function moveJoystick(event) {
    if (!stick?.hud || stick.id !== event.pointerId) return;
    const rect = joystick.getBoundingClientRect();
    const dx = event.clientX-rect.left-rect.width/2;
    const dy = event.clientY-rect.top-rect.height/2;
    const radius = (rect.width-37)/2;
    const distance = Math.max(radius,Math.hypot(dx,dy));
    stick.dx=dx/distance;
    stick.dy=dy/distance;
    thumb.style.setProperty("--joy-x",stick.dx*radius+"px");
    thumb.style.setProperty("--joy-y",stick.dy*radius+"px");
  }
  joystick.addEventListener("pointerdown",event=>{
    if (!isPlaying() || stick || event.button!==0) return;
    event.preventDefault();
    joystick.setPointerCapture(event.pointerId);
    stick={id:event.pointerId,hud:true,dx:0,dy:0};
    moveJoystick(event);
  });
  joystick.addEventListener("pointermove",moveJoystick);
  joystick.addEventListener("lostpointercapture",event=>{
    if (stick?.id===event.pointerId) stick=null;
    thumb.style.removeProperty("--joy-x");
    thumb.style.removeProperty("--joy-y");
  });
  syncInterfaceSettings();
}
