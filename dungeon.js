"use strict";

const ROOM_DIRECTIONS = {
  north: {dx: 0, dy: -1, opposite: "south", x: 480, y: FIELD.top},
  south: {dx: 0, dy: 1, opposite: "north", x: 480, y: FIELD.bottom},
  west: {dx: -1, dy: 0, opposite: "east", x: FIELD.left, y: 302},
  east: {dx: 1, dy: 0, opposite: "west", x: FIELD.right, y: 302}
};

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function regionEncounter(regionId, count, deck = null, layout = null) {
  const pool = REGION_MONSTER_POOLS[regionId] || [];
  const scene = AREAS[regionId].scenes.findIndex(item=>item.layout===layout)+1;
  const selected = [];
  const available = deck || shuffled(pool);
  while (selected.length < count && pool.length) {
    if (!available.length) available.push(...shuffled(pool));
    // Mix the roles in the encounter and rotate through the entire regional
    // roster before repeating it. Support and heavy enemies seldom stack.
    const unique = available.filter(id => !selected.includes(id));
    const candidates = unique.length ? unique : available;
    const score = id => {
      const role = ENEMIES[id].style.role;
      const same = selected.filter(other=>ENEMIES[other].style.role===role).length;
      const front = selected.some(other=>["front","guard","flank"].includes(ENEMIES[other].style.role));
      const habitat = ENEMIES[id].habitats?.includes(scene) || !scene;
      return same*4 + (habitat?0:6) + (role==="support"&&count<=3?3:0)
        + (!front && selected.length===0 && !["front","guard","flank"].includes(role)?3:0);
    };
    const choice = candidates.reduce((a,b)=>score(b)<score(a)?b:a);
    selected.push(choice);
    available.splice(available.indexOf(choice),1);
  }
  return selected;
}

// Every edge joins adjacent grid cells. The first and final steps head north,
// leaving the entry and the post-boss boundary open for inter-region travel.
function districtMainPath(count) {
  const directions=Object.values(ROOM_DIRECTIONS);
  const candidates=[];
  function extend(path) {
    if(path.length===count+2) {
      const boss=path.at(-1);
      if(!path.some(point=>point.col===boss.col&&point.row===boss.row-1)) candidates.push(path);
      return;
    }
    const last=path.at(-1);
    const steps=path.length===1||path.length===count+1?[ROOM_DIRECTIONS.north]:directions;
    for(const {dx,dy} of steps) {
      const next={col:last.col+dx,row:last.row+dy};
      if(next.col===0&&next.row===1) continue;
      if(path.some(point=>point.col===next.col&&point.row===next.row)) continue;
      extend([...path,next]);
    }
  }
  extend([{col:0,row:0}]);
  return candidates[Math.floor(Math.random()*candidates.length)];
}

function makeDistrict(id,eventType=null,adventureMode="full") {
  const nodes=[];
  function add(key,type,col,row,data) {
    const room={key,type,col,row,...data,links:{},seen:false,cleared:false,claimed:false,
      drops:[],purchases:new Set(),weaponOffers:null,perkOffers:null,perkChosen:false};
    nodes.push(room);
    return room;
  }
  function connect(first,second) {
    const [direction,vector]=Object.entries(ROOM_DIRECTIONS)
      .find(([,step])=>first.col+step.dx===second.col&&first.row+step.dy===second.row);
    first.links[direction]=second;
    second.links[vector.opposite]=first;
  }
  const area=AREAS[id],extras=area.extras,quick=adventureMode==="quick";
  const deck=shuffled(REGION_MONSTER_POOLS[id]);
  const weekly=shuffled(REGION_WEEKLY_BOSSES[id])[0],leader=shuffled(REGION_WORLD_BOSSES[id])[0];
  const weeklyScene=area.scenes[ENEMIES[weekly].habitat-1];
  const leaderScene=area.scenes[ENEMIES[leader].habitat-1];
  const normalScenes=area.scenes.filter(scene=>scene!==weeklyScene);
  const feature=normalScenes.find(scene=>terrainForScene(scene.layout).length);
  const chosen=quick?shuffled(feature?[feature,...shuffled(normalScenes.filter(scene=>scene!==feature)).slice(0,2)]:
    shuffled(normalScenes).slice(0,3)):shuffled(normalScenes);
  const camp=normalScenes.find(scene=>!chosen.includes(scene)&&!terrainForScene(scene.layout).length)||
    normalScenes.find(scene=>!terrainForScene(scene.layout).length)||normalScenes[0];
  const coordinates=districtMainPath(chosen.length);
  const entry=add("entry","entry",0,0,{name:area.name+" · 行旅营地",layout:camp.layout});
  let previous=entry;
  const path=chosen.map((scene,i)=>{
    const {col,row}=coordinates[i+1];
    const count=quick?[2,3,4][i]:[3,3,4,4,5][i];
    const enemies=regionEncounter(id,count,deck,scene.layout);
    const reinforcementCount=quick?[0,2,3][i]:[0,2,0,3,3][i];
    let waves=null;
    if(!quick&&i===4){
      waves=[enemies.slice(0,4),[...new Set([...enemies.slice(4),...regionEncounter(id,reinforcementCount,deck,scene.layout)])]];
    }else if(reinforcementCount>0){
      waves=[enemies,regionEncounter(id,reinforcementCount,deck,scene.layout)];
    }
    const room=add(["first","second","third","fourth","fifth"][i],"battle",col,row,{name:scene.name,
      layout:scene.layout,enemies,waves});
    connect(previous,room);previous=room;return room;
  });
  const bossPoint=coordinates.at(-1);
  const boss=add("boss","boss",bossPoint.col,bossPoint.row,{name:weeklyScene.name+" · "+ENEMIES[weekly].name,
    layout:weeklyScene.layout,enemies:[weekly]});
  connect(previous,boss);
  const reserved=[{col:0,row:1},{col:boss.col,row:boss.row-1}];
  function available(origins) {
    return origins.flatMap(origin=>Object.values(ROOM_DIRECTIONS).map(({dx,dy})=>
      ({origin,col:origin.col+dx,row:origin.row+dy}))).filter(point=>
      ![...nodes,...reserved].some(room=>room.col===point.col&&room.row===point.row));
  }
  function branch(key,type,data,origins=path) {
    let choices=available(origins);
    if(!choices.length) choices=available([entry,...path,...nodes.filter(room=>room.quickBranch||room.type==="cache"||room.type==="shop"||room.type==="event"||room.type==="elite")]);
    if(!choices.length) throw Error("No free branch cell");
    const {origin,col,row}=choices[Math.floor(Math.random()*choices.length)];
    const group=origin.branchGroup||key;
    const room=add(key,type,col,row,{...data,quickBranch:quick&&!data.hidden,branchGroup:group,
      branchParentKey:origin.type==="entry"||origin.type==="battle"?null:origin.key});
    connect(origin,room);
    return room;
  }
  function eventData(event,scene) {
    return {name:scene.name+" · "+GROWTH_EVENTS[event].name,layout:scene.layout,eventType:event,
      waves:[regionEncounter(id,2,deck,scene.layout),regionEncounter(id,quick?2:3,deck,scene.layout)]};
  }
  const localEvent=REGION_EXPLORATION_EVENTS[id];
  const localScene=area.scenes.find(scene=>terrainForScene(scene.layout).length)||chosen[1];
  const generic=GROWTH_EVENTS[eventType]&&!GROWTH_EVENTS[eventType].region?eventType:shuffled(GENERIC_EXPLORATION_EVENTS)[0];
  const eventScene=shuffled(normalScenes)[0];
  const definitions=[
    ["shop","shop",extras.shop],
    ["elite","elite",{name:leaderScene.name+" · "+ENEMIES[leader].name,layout:leaderScene.layout,
      leaderId:leader,enemies:[leader],waves:quick?[[leader]]:[regionEncounter(id,3,null,leaderScene.layout),[leader]],elite:true}],
    ["event","event",eventData(localEvent,localScene)],
    ["cache","cache",{...extras.cache,enemies:regionEncounter(id,3,null,extras.cache.layout)}],
    ["oddity","event",eventData(generic,eventScene)]
  ];
  // Quick expeditions offer three to four competing branches. Complete routes
  // also allow a treasure or event beyond a previously explored side room.
  const primary=quick?definitions.slice(0,3).concat([definitions[Math.random()<.5?3:4]]):definitions;
  for(const [key,type,data] of shuffled(primary)) {
    const side=nodes.filter(room=>room.quickBranch||["shop","cache","elite","event"].includes(room.type));
    const origins=side.length&&Math.random()<.27&&available(side).length?side:path;
    branch(key,type,data,origins);
  }
  if(!quick||Math.random()<.65) {
    const scene=shuffled(normalScenes)[0];
    branch("secret","event",{...eventData("secret",scene),hidden:true,revealed:false},[entry,...path]);
  }
  return {id,nodes,weekly,leader,quick,branchChoice:null,topologyVersion:2};
}

function enterDistrict(run) {
  run.district = adventureRandomScope(run,()=>makeDistrict(run.route[run.areaIndex],growthEnabled(run)?run.growth.eventOrder[run.areaIndex]:null,run.adventureMode));
  preloadRegionalScenes(run.district.id,run.district);
  const startNode = run.pureBossRush
    ? (run.district.nodes.find(n => n.type === "boss") || run.district.nodes[0])
    : run.district.nodes[0];
  visitRoom(run, startNode);
}

function visitRoom(run, room, approach = null, arrival = null) {
  preloadRoomAssets(room);
  for(const adjacent of Object.values(room.links))if(!adjacent.hidden||adjacent.revealed)preloadRoomAssets(adjacent);
  run.room = room;
  run.passage = null;
  run.bossScene=null;
  run.bossArenaEffect=null;
  run.pendingCore=null;
  run.burstIntros = {};
  run.burstView = null;
  clearCombatInputs(run);
  run.feel.stop=run.feel.shake=run.feel.shakeStrength=0;
  room.seen = true;
  run.layout = roomLayout(room);
  initializeRoomTerrain(run,room);
  if (typeof initRoomDestructibles === "function") initRoomDestructibles(run, room);
  run.mode = "explore";
  run.panel = null;
  run.cleared = 0;
  run.wave = 0;
  resetSpecialistRoom(run.player.special);
  leaveCharacterRoom(run.player);
  if (run.role.galleryKit?.normals) clearRosterRoom(run.player);
  else if (run.player.gallery) {
    finishEmberChain(run.player, run.role);
    run.player.gallery.birdCast = null;
    run.player.gallery.swing = null;
  }
  run.player.avatarMotion = null;
  run.player.weaponMotion = null;
  run.player.castPose = null;
  run.player.avatarStride = 0;
  for (const list of [run.enemies, run.shots, run.hazards, run.deploys, run.particles, run.effects,run.damageNumbers]) list.length = 0;
  run.lastHitEnemyId=null;
  resetBuildRoom(run);
  if(run.growth) {
    run.growth.counterUntil=0;
    run.growth.rallyUntil=0;
  }
  run.audioStride=0;
  const gate = approach ? ROOM_DIRECTIONS[approach] : null;
  const spawn = findOpenPoint(run, arrival?.x ?? (gate ? gate.x - gate.dx * 58 : 480),
    arrival?.y ?? (gate ? gate.y - gate.dy * 58 : 450), run.player.radius + 1);
  Object.assign(run.player, {
    x: spawn.x, y: spawn.y, vx: 0, vy: 0,
    dashLeft: 0, armed: false, angle: gate ? Math.atan2(-gate.dy, -gate.dx) : -Math.PI / 2
  });
  if (run.partner) {
    run.partner.cast = null;
    run.partner.burstMotion = null;
    run.partner.skillMotion = null;
  }
  if (run.partner && arrival?.partner && openAt(run, arrival.partner.x, arrival.partner.y, run.partner.radius)) {
    Object.assign(run.partner, arrival.partner, {walking: false});
  } else positionPartner(run);
  if (!room.cleared && (room.type === "battle" || room.type === "boss")) startRoomEncounter(run);
  characterEvent(run, "room", {safe: run.mode === "explore", room});
  run.events.push({type: "message", text: room.name});
  checkpointAdventure(run,true);
}

function startRoomEncounter(run) {
  const room = run.room;
  run.wave = 0;
  if (room.key==="first" && run.areaIndex===0 && !room.waves && room.enemies.length>1) {
    const easiest=[...room.enemies].sort((a,b)=>ENEMIES[a].hp-ENEMIES[b].hp)[0];
    const rest=[...room.enemies];
    rest.splice(rest.indexOf(easiest),1);
    room.waves=[[easiest],rest];
  }
  beginCombatLesson(run);
  startEncounter(run, room.waves ? room.waves[0] : room.enemies, Boolean(room.elite));
}

function finishEncounter(run) {
  run.cleared = 0;
  if (run.mode !== "battle") return;
  const next = run.room.waves?.[run.wave + 1];
  if (next) {
    run.wave++;
    clearCombatInputs(run);
    startEncounter(run, next, Boolean(run.room.elite));
    if (run.feel.lesson?.active && !run.feel.lesson.skillHint) {
      run.feel.lesson.skillHint=true;
      run.events.push({type:"message",text:"首波完成 · F 战技 / G 大招，C 武器重击"});
    } else run.events.push({type: "message", text: "援军入场 · 第 " + (run.wave + 1) + " 波"});
    return;
  }
  run.room.cleared = true;
  if (typeof grantRoguelikeRoomRewards === "function") grantRoguelikeRoomRewards(run, run.room);
  if(run.feel.lesson&&run.room.key==="first"){run.feel.lesson.active=false;if(!run.practice)markGuideProgress("battleLearned");}
  clearCombatInputs(run);
  if(run.endless) {finishEndlessWave(run);return;}
  if(run.bossTrial){run.mode="won";sound(run,"room-clear");return;}
  if(run.relicDomain) {
    relicCompleteDomain(run);run.mode="relic-end";sound(run,"room-clear");return;
  }
  if (run.elementTrial || run.practice || run.terrainTrial) {
    run.mode=run.terrainTrial?"terrain-end":run.elementTrial?"element-end":"practice-end";
    sound(run,"room-clear");
    return;
  }
  run.mode = "explore";
  run.player.armed = false;
  if (run.perks.has("salvage")) giveSupplies(run, {energy: 12, hp: 7});
  characterEvent(run, "clear", {room: run.room});
  const room = run.room;
  relicEvent(run,"clear","team",{room});
  relicRewardRoom(run,room);
  if (room.type === "battle") {
    const weapon = rollWeaponOffers(run, {count: 1})[0];
    const point = findOpenPoint(run, 480, 105 + (FIELD.bottom - FIELD.top) / 2, 16);
    room.drops.push({kind: "weapon", weapon, ...point, bornAt: run.time});
    giveSupplies(run, {coins: 6, energy: 20, hp: room.key === "second" ? 9 : 0});
  }
  sound(run,"room-clear");
  let message = "房间已清理";
  if (room.type === "boss") message = "首领已击败 · 按 E 领取 "+CORES[BOSS_REWARD_CORES[run.district.weekly]].name;
  else if (room.type === "battle") message += " · 靠近地上的武器按 E 拾取";
  else if (room.type === "cache" || room.type === "elite") message += " · 奖励箱已出现";
  if(room.relicRewardText) message+=" · "+room.relicRewardText;
  run.events.push({type: "message", text: message});
  if (run.player.hp > 0 && run.player.hp < run.player.maxHp) {
    healCharacter(run, Math.max(6, Math.round(run.player.maxHp * 0.08)), "clear");
  }
  growthAfterRoom(run,room);
  checkpointAdventure(run,true);
}

function giveSupplies(run, {coins = 0, energy = 0, hp = 0, source = "", origin = ""}) {
  const payload = characterSupplies(run, {coins, energy, hp, source, origin});
  run.coins += payload.coins;
  const p = run.player;
  const previousHp = p.hp;
  p.energy = Math.min(p.maxEnergy, p.energy + payload.energy * weaponRecharge(run));
  healCharacter(run, payload.hp * (1 + weaponStat(run, arsenalWeapon(run), "healing") / 100), source || "supplies");
  if (p.hp > previousHp) {
    triggerWeaponEvent(run, "heal");
    triggerWeaponEvent(run, "life");
  }
}

function collectDrops(run, dt) {
  const p = run.player;
  const drops = run.room.drops;
  const roomCleared = run.mode === "explore";
  const magnetRange = roomCleared ? 1400 : (run.perks.has("magnet") ? 145 : 89);
  const pullSpeed = roomCleared ? 540 : 260;
  for (let i = drops.length - 1; i >= 0; i--) {
    const drop = drops[i];
    if (drop.kind === "weapon") continue;
    if (drop.kind === "energy") { drops.splice(i, 1); continue; }
    const range = distance(drop, p);
    if (range < 19) {
      const gain = drop.kind === "coin" ? {coins: drop.value} : {energy: drop.value};
      giveSupplies(run, {...gain, source: "drop", origin: drop.kind});
      if (drop.kind === "energy") triggerWeaponEvent(run, "pickup");
      sound(run,drop.kind==="coin"?"pickup-coin":"pickup-energy",{point:p,source:"player"});
      drops.splice(i, 1);
      relicEvent(run,"pickup","team",{kind:drop.kind});
    } else if (range < (drop.talentFound ? magnetRange + 42 : magnetRange)) {
      const speed = Math.min(1, pullSpeed * dt / range);
      drop.x += (p.x - drop.x) * speed;
      drop.y += (p.y - drop.y) * speed;
    }
  }
}

function standardRoomFixtures(run) {
  const room = run.room;
  if (!room || run.mode === "battle" || run.mode === "lost") return [];
  if (quickBranchLocked(run,room)) return [];
  const fixture = (kind, x, y, label, color) => ({kind, ...findOpenPoint(run, x, y, 18), label, color});
  switch (room.type) {
    case "entry":
      return room.claimed ? [] : [fixture("supplies", 480, 320, "起始补给", "#a9daca")];
    case "shop":
      return [fixture("shop", 480, 269, "行旅补给摊", "#ffdb88")];
    case "event":
      return room.claimed||room.eventState ? [] : [fixture("event",480,302,GROWTH_EVENTS[room.eventType].name,GROWTH_EVENTS[room.eventType].color)];
    case "cache":
    case "elite":
      if (room.claimed) return [];
      if (room.cleared) return [fixture("armory", 480, 240, "奖励箱", "#ffdb88")];
      return room.type === "cache" ? [fixture("cache", 480, 262, "封存宝箱", "#ffdb88")]
        : [fixture("elite", 480, 312, "挑战终端", "#f4a998")];
    case "battle":
      return [];
    case "boss":
      if (!room.cleared) return [];
      if (!room.claimed) return [fixture("core",480,279,"首领招式",CORES[BOSS_REWARD_CORES[run.district.weekly]].color)];
      return !room.perkChosen ? [fixture("perk", 480, 279, "本局强化", "#c8e7a1")] : [];
    case "extraction":
      return [fixture("extract", 480, 206, "撤离信标", "#a9edb9")];
    default:
      return [];
  }
}

function roomFixtures(run) {
  const fixtures=standardRoomFixtures(run);
  if(run.mode!=="explore") return fixtures;
  for(const [direction,room] of Object.entries(run.room.links)) {
    if(!room.hidden||room.revealed) continue;
    const gate=ROOM_DIRECTIONS[direction];
    const point=findOpenPoint(run,gate.x-gate.dx*57,gate.y-gate.dy*57,18);
    fixtures.push({kind:"secret-"+direction,...point,label:"可疑裂缝 · E 调查",color:"#b8e4cf"});
  }
  return fixtures;
}

function nearbyFixture(run, fixtures = roomFixtures(run)) {
  const drops = run.room.drops.filter(item =>
    item.kind === "weapon" && canEquipWeapon(run, item.weapon) && item.weapon !== run.player.primary);
  let nearest = null;
  let radius = 65;
  for (const item of [...fixtures, ...drops]) {
    const range = distance(item, run.player);
    if (range >= radius) continue;
    nearest = item;
    radius = range;
  }
  if (nearest?.kind === "weapon") {
    return {kind: "weapon", drop: nearest, label: "装备 " + WEAPONS[nearest.weapon].name};
  }
  return nearest;
}

function pickUpWeapon(run, drop) {
  const index = run.room.drops.indexOf(drop);
  if (index < 0 || !canEquipWeapon(run, drop.weapon)) return;
  if (run.bag && typeof addRunWeapon === "function") {
    addRunWeapon(run, drop.weapon, true);
    run.room.drops.splice(index, 1);
    if(run.adventureId)markGuideProgress("weaponLearned");
    sound(run, "arm");
    return;
  }
  if (drop.weapon === run.player.primary) return;
  const old = run.player.primary;
  equipWeapon(run, drop.weapon);
  if(run.adventureId)markGuideProgress("weaponLearned");
  if (old === run.player.sidearm) run.room.drops.splice(index, 1);
  else drop.weapon = old;
  sound(run, "arm");
}

function stepExploration(run, input) {
  const p = run.player;
  const item = input.interact ? nearbyFixture(run) : null;
  if (item) {
    if (item.kind === "weapon") pickUpWeapon(run, item.drop);
    else interactWith(run, item.kind);
    return;
  }
  for (const exit of exitDescriptors(run)) {
    const {direction} = exit;
    const gate = ROOM_DIRECTIONS[direction];
    const along = gate.dx ? p.x : p.y;
    const edge = gate.dx ? gate.x : gate.y;
    const across = gate.dx ? Math.abs(p.y - gate.y) : Math.abs(p.x - gate.x);
    const motion = input.x * gate.dx + input.y * gate.dy;
    if (motion > 0.25 && Math.abs(along - edge) <= p.radius + 4 && across <= PASSAGE_HALF_WIDTH-p.radius-2) {
      if(exit.blocked) break;
      beginRoomPassage(run, exit);
      break;
    }
  }
}

function interactWith(run, kind) {
  try {return adventureRandomScope(run,()=>applyRoomInteraction(run,kind));} finally {checkpointAdventure(run,true);}
}

function applyRoomInteraction(run,kind) {
  const room = run.room;
  if(kind.startsWith("secret-")) {
    const secret=room.links[kind.slice(7)];
    if(!secret?.hidden||secret.revealed) return;
    secret.revealed=true;
    run.events.push({type:"message",text:"隐秘通道已开启 · 顺着裂缝后的道路探索"});
    sound(run,"door",{point:run.player,source:"player"});
    return;
  }
  if(quickBranchLocked(run,room)) {
    run.events.push({type:"message",text:"本区已经选择过一条支路"});
    return;
  }
  if (kind === "supplies") { if(room.type!=="entry"||room.claimed||run.mode!=="explore")return;
    room.claimed = true;
    const hp = run.areaIndex > 0 ? 21 : 0;
    const coins = 8;
    const energy = 30;
    const actualEnergy = Math.min(energy, run.player.maxEnergy - run.player.energy);
    const actualHp = Math.min(hp, run.player.maxHp - run.player.hp);
    giveSupplies(run, {coins, energy, hp, source: "locker", origin: "supplies"});
    sound(run, "arm");
    const message = ["金币 +" + coins];
    if (actualEnergy > 0) message.push("能量 +" + actualEnergy);
    if (actualHp > 0) message.push("生命 +" + actualHp);
    run.events.push({type: "message", text: message.join(" · ")});
  } else if (kind === "portal") {
    run.events.push({type: "message", text: "沿北侧道路步行前往下一地区。"});
  } else if (kind === "extract") {
    run.mode = "won";
  } else if (kind==="perk"&&growthEnabled(run)) {
    openGrowthReward(run,"周本首领奖励",true);
  } else {
    run.panel = kind;
    run.mode = "panel";
  }
}

function rollWeaponOffers(run, {count = 3, panel = run.panel} = {}) {
  const weights = run.areaIndex > 0 || panel === "armory" ? [0, 3, 4, 6, 7, 5] : [0, 6, 6, 6, 4, 2];
  const pool = ATLAS_WEAPONS.filter(weapon => canEquipWeapon(run, weapon.id) && weapon.id !== run.player.primary);
  const offerKinds = new Set();
  const offers = [];
  while (offers.length < count) {
    const candidates = pool.filter(weapon => run.weaponKind ? !offers.includes(weapon.id) : !offerKinds.has(weapon.kind));
    if (!candidates.length) break;
    const total = candidates.reduce((sum, weapon) => sum + weights[weapon.rarity], 0);
    let roll = Math.random() * total;
    const selected = candidates.find(weapon => (roll -= weights[weapon.rarity]) < 0) || candidates.at(-1);
    offerKinds.add(selected.kind);
    offers.push(selected.id);
  }
  if (panel === "shop" && !run.weaponKind) {
    const original = (WEAPON_DROPS[run.district.id] || []).filter(id => id !== run.player.primary && id !== "wrench");
    if (original.length) offers.push(original[Math.floor(Math.random() * original.length)]);
  }
  return offers;
}

function roomWeapons(run, forSale = false) {
  const room = run.room;
  room.weaponOffers ||= rollWeaponOffers(run);
  return room.weaponOffers.filter(id => canEquipWeapon(run, id) && id !== run.player.primary &&
    !room.purchases.has("weapon-" + id)).map(id => {
    const weapon = WEAPONS[id];
    return {
      id: "weapon-" + id, label: weapon.name, detail: weapon.passives ? formatWeaponAttributes(weapon) : weapon.description,
      passive: weapon.passives ? weaponPassiveText(weapon, 1) : "", weapon: id,
      price: forSale ? (weapon.rarity ? 9 + weapon.rarity * 3 : 25)+run.areaIndex*2 : 0
    };
  });
}

function panelOffers(run) {
  const room=run.room, weapons=room?.weaponOffers, perks=room?.perkOffers;
  const offers=adventureRandomScope(run,()=>resolvePanelOffers(run));
  if(room&&(weapons!==room.weaponOffers||perks!==room.perkOffers))checkpointAdventure(run,true);
  return offers;
}

function resolvePanelOffers(run) {
  const room = run.room;
  if (["core","armory"].includes(run.panel) && (!room.cleared || room.claimed)) return [];
  if (["cache","elite"].includes(run.panel)&&(room.claimed||room.cleared))return [];
  switch (run.panel) {
    case "growth":
      return run.growth.reward?.offers||[];
    case "event":
      return growthRoomOffers(run);
    case "shop": {
      const curW = WEAPONS[run.player.primary];
      const curRef = run.bag && typeof runWeaponRefineLevel === "function" ? runWeaponRefineLevel(run, run.player.primary) : 5;
      const shopExtras = run.bag ? [
        ...(curRef < 5 ? [{id: "shop-refine", label: `淬火精炼 · ${curW?.name || "武器"} (精${curRef}→精${curRef + 1})`, detail: "提升当前武器精炼等级（最高精五，伤害+10%）", price: 16 + curRef * 6, refineCurrent: true}] : []),
        {id: "shop-relic", label: "随机圣遗物秘匣", detail: "获得 1 件本区高星圣遗物收入背包（按 B 自由搭配）", price: 18 + run.areaIndex * 2, grantRelic: true},
        {id: "shop-food", label: "热腾腾的料理便当", detail: "获得 2 道随机原神料理收入背包（按 1/2/3 快捷食用）", price: 12 + run.areaIndex, grantFood: 2},
        {id: "shop-talent", label: "天赋启迪手卷", detail: "获得 天赋点 +1（按 B 随时加点/洗点）", price: 16 + run.areaIndex * 2, grantTalent: 1}
      ] : [];
      return [
        {id: "medkit", label: "急救包", detail: "恢复 40 点生命", price: 14+run.areaIndex*2, hp: 40},
        ...shopExtras,
        ...roomWeapons(run, true)
      ].filter(offer => !room.purchases.has(offer.id)).map(offer => characterBuyPrice(run, offer));
    }
    case "cache":
      return [
        {id: "safe-cache", label: "取走外层补给", detail: "金币 +12，能量 +35", coins: 12, energy: 35},
        {id:"salvage-cache",label:"回收古器",detail:"锻造印记 +1，遗尘 +10",forgeMarks:1,dust:10},
        {id: "challenge", label: "启动武器柜", detail: "触发守卫，清理后可选一把武器"}
      ];
    case "elite":
      return [{id: "challenge", label: "挑战 "+ENEMIES[room.leaderId].name,
        detail: run.district.quick?"挑战地区首领，胜利后可领强化和奖励箱。":"先击败地区精英，再挑战地区首领，胜利后可领武器或急救补给"}];
    case "armory": {
      const core=BOSS_REWARD_CORES[room.leaderId];
      return [...(core?[{id:"leader-core",label:"装配 "+CORES[core].name,detail:CORES[core].description+" · "+coreTacticalText(core)+" · 替换当前招式",core}]:[]),
        ...roomWeapons(run),{id:"forge-reward",label:"领取锻造秘料",detail:"锻造印记 +2，遗尘 +12",forgeMarks:2,dust:12},{id:"resupply",label:"领取补给",detail:"金币 +14，生命 +25，能量 +42",coins:14,hp:25,energy:42}];
    }
    case "core": {
      const core=BOSS_REWARD_CORES[run.district.weekly];
      return [
        {id:"equip",label:"装配 "+CORES[core].name,detail:CORES[core].description+" · "+coreTacticalText(core),core},
        ...(run.player.core ? [{id: "keep", label: "保留" + CORES[run.player.core].name, detail: "当前招式继续随身携带"}] : [])
      ];
    }
    case "perk":
      room.perkOffers ||= shuffled(Object.keys(RUN_PERKS).filter(id => !GROWTH_PERKS[id] &&
        !run.perks.has(id) && (id !== "focus" || run.role.skill || run.role.special || run.role.galleryKit))).slice(0, 3);
      return room.perkOffers.map(id => ({id, perk: id, label: RUN_PERKS[id].name, detail: RUN_PERKS[id].detail}));
    default:
      return [];
  }
}

function equipWeapon(run, id) {
  if (!canEquipWeapon(run, id)) return;
  Object.assign(run.player, {primary: id, armed: false, emergencyWeapon: false, attack: 0});
  setActiveWeapon(run, id);
  sound(run,"equip",{point:run.player,source:"player"});
  run.events.push({type: "message", text: "已装备 " + WEAPONS[id].name});
  checkpointAdventure(run,true);
}

function chooseOffer(run, id) {
  try {return adventureRandomScope(run,()=>applyRoomOffer(run,id));} finally {checkpointAdventure(run,true);}
}

function applyRoomOffer(run,id) {
  if (run.mode !== "panel") return;
  if(run.panel==="growth") {chooseGrowthOffer(run,id);return;}
  if(run.panel==="event") {chooseGrowthEvent(run,id);return;}
  const offer = panelOffers(run).find(item => item.id === id);
  if (!offer || run.coins < (offer.price || 0)||quickBranchLocked(run,run.room)) return;
  const room = run.room;
  const panel = run.panel;
  if(["shop","elite","cache"].includes(panel)) commitQuickBranch(run,room);
  run.coins -= offer.price || 0;
  giveSupplies(run, {...offer, source: "locker", origin: offer.id});
  adventureMaterialChoice(run,room,offer);
  characterPurchased(run, offer);
  if (offer.weapon) {
    if (run.bag && typeof addRunWeapon === "function") addRunWeapon(run, offer.weapon, true);
    else equipWeapon(run, offer.weapon);
    giveSupplies(run, {energy: 24});
  }
  if (offer.refineCurrent && typeof refineRunWeapon === "function") {
    refineRunWeapon(run, run.player.primary);
  }
  if (offer.grantRelic && typeof addRunRelic === "function") {
    addRunRelic(run, run.route?.[run.areaIndex], Math.random() < 0.45 ? 5 : 4);
  }
  if (offer.grantFood && typeof rollRunFoodId === "function" && typeof addRunFood === "function") {
    for (let i = 0; i < offer.grantFood; i++) addRunFood(run, rollRunFoodId(run), 1);
  }
  if (offer.grantTalent && run.bag) {
    run.bag.talentPoints += offer.grantTalent;
    run.events.push({type: "message", text: `获得 天赋启迪点 +${offer.grantTalent}（按 B 打开背包加点）`});
  }
  if (offer.core) {
    equipBossCore(run,offer.core);
    run.events.push({type:"message",text:"已装配 "+CORES[offer.core].name});
    characterEvent(run, "coreEquip", {core: offer.core});
  }
  if (offer.perk) {
    run.perks.add(offer.perk);
    room.perkChosen = true;
    if (offer.perk === "armor") {
      syncWeaponLimits(run);
      run.player.armor = run.player.maxArmor;
    }
    run.events.push({type: "message", text: "获得强化 · " + offer.label});
    closeInteraction(run);
    sound(run, "arm");
    return;
  }
  if (panel === "shop") {
    room.purchases.add(offer.id);
  } else if (offer.id === "challenge") {
    run.panel = null;
    startRoomEncounter(run);
    run.events.push({type: "message", text: panel === "elite" ? "精英入场 · 房门已锁" : "武器柜报警 · 房门已锁"});
  } else {
    room.claimed = true;
    if (panel === "core") {
      giveSupplies(run, {coins: 18, energy: 57, hp: 20, source: "locker", origin: "core"});
      run.events.push({type:"message",text:"北侧道路已开放 · Q 准备招式，武器命中触发"});
      if(!openGrowthReward(run,"周本首领奖励",true)) run.panel = "perk";
      sound(run, "core");
      return;
    }
  }
  if (run.mode === "panel") closeInteraction(run);
  sound(run, offer.core ? "core" : "arm");
}

function quickBranchLocked(run,room) {
  return Boolean(room?.quickBranch&&run.district?.branchChoice&&run.district.branchChoice!==(room.branchGroup||room.key));
}

function commitQuickBranch(run,room) {
  if(room?.quickBranch&&!run.district.branchChoice) run.district.branchChoice=room.branchGroup||room.key;
}

function closeInteraction(run) {
  if(run.panel==="growth"&&run.growth.reward) return;
  run.panel = null;
  run.mode = "explore";
}
