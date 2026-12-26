"use strict";

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const directionTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

function newRun(starter = "scout", galleryEntry = null) {
  const weaponKind = galleryEntry?.[2] || null;
  const galleryKit = GALLERY_KITS[galleryEntry?.[1]] || ROSTER_KITS[galleryEntry?.[0]];
  const roleName = galleryEntry?.[0] || STARTERS[starter]?.name || "旅行者";
  const role = weaponKind ? {name: roleName, hp: MAX_HP, armor: 25, energy: 112, weapon: BASIC_WEAPONS[weaponKind],
    galleryKit, ...galleryKit} : {name: roleName, ...STARTERS[starter]};
  return {
    mode: "route", adventureMode:"full", route: [], areaIndex: 0, district: null, room: null, passage: null, time: 0, elapsed: 0, starter, coins: 0, panel: null,
    wave: 0, perks: new Set(), growth:newRunGrowth(), weaponRefinements:{...relicProfile.refinements}, weaponRuntimes: new Map(), weaponTimers: [], weaponAction: null,
    feel:newCombatFeel(),bossScene:null,bossReport:null,
    damageTotals:{player:0,partner:0,reaction:0,terrain:0,relic:0,growth:0},
    terrainCounts:{cartActivations:0,cartHits:0,waterActivations:0,waterHits:0,iceSlides:0},reactionCounts:{},reactionHistory:[],lastReaction:null,
    damageNumbers:[],lastHitEnemyId:null,lastHitAt:0,
    role, weaponKind, partner: null,
    burstIntros: {},
    player: {x: 480, y: 448, vx: 0, vy: 0, radius: 12, hp: role.hp, maxHp: role.hp, armor: 0,
      maxArmor: 0, armorDelay: 0, energy: role.energy, maxEnergy: role.energy, primary: role.weapon, weapon: role.weapon,
      emergencyWeapon: false, actor: starter, sidearm: weaponKind || role.combo || role.special ? role.weapon : "wrench",
      talents: newCharacterPassives(galleryEntry?.[0]),
      combo: 0, comboWindow: 0, skillWait: 0, skillBoost: 0, special: newSpecialist(role),
      gallery: newGalleryCombat(role),
      appearance: galleryEntry?.[1] || null, avatarMotion: null, weaponMotion: null, castPose: null, avatarStride: 0,
      weaponShield: 0, weaponShieldUntil: 0,
      core: null, coreToken:0, angle: -Math.PI / 2,
      attack: 0, dash: 0, dashLeft: 0, invulnerable: 0, coreWait: 0, armed: false},
    kills: 0, bosses: 0, leaders: 0, casts: {frost: 0, saw: 0}, enemies: [], shots: [], hazards: [], deploys: [],
    particles: [], effects: [], events: [], cleared: 0, nextEnemy: 0
  };
}

function startEncounter(run, roster, elite = false) {
  const entering=run.mode!=="battle";
  if(entering)triggerWeaponEvent(run,"enter");
  run.mode="battle";
  if(entering)partnerWeaponProc(run,"enter");
  run.player.invulnerable = Math.max(run.player.invulnerable, 0.62);
  const positions = [[355, 157], [602, 166], [764, 323], [169, 335], [510, 251], [405, 318],
    [180, 155], [731, 450], [229, 454], [801, 150], [467, 427], [541, 141]];
  const available = shuffled(positions);
  // Put close-range guards in front and fragile ranged/support monsters behind.
  const ordered = [...roster].sort((a,b) => {
    const priority = id => ({guard:0,front:1,flank:2,ranged:3,control:4,support:5}[ENEMIES[id].style?.role] ?? 0);
    return priority(a)-priority(b);
  });
  if (run.elementTrial || run.terrainTrial) {
    const positions=run.terrainTrial ? (({cart:[[355,180],[505,180],[670,180]],water:[[423,254],[550,256],[493,320]],ice:[[480,196],[660,282],[292,290]]})[run.terrainTrial]||[[420,275],[550,281],[493,345]]) : [[420,306],[490,286],[554,310]];
    roster.forEach((kind,index)=>{
      const [x,y]=positions[index];
      const spec=ENEMIES[kind];
      const point=findOpenPoint(run,x,y,spec.radius+4,(px,py)=>
        distance(run.player,{x:px,y:py})>=72 && run.enemies.every(e=>distance(e,{x:px,y:py})>=e.radius+spec.radius+12));
      spawnEnemy(run,kind,point.x,point.y);
      const enemy=run.enemies.at(-1);
      enemy.wait=1.8;
      enemy.talentAura=null;
    });
    return;
  }
  ordered.forEach(kind => {
    const spec = ENEMIES[kind];
    const canSpawn = (x, y) => distance(run.player, {x, y}) >= (spec.boss ? 125 : 146) &&
      run.enemies.every(enemy => distance(enemy, {x, y}) >= enemy.radius + spec.radius + 10);
    if (spec.mob) {
      available.sort((a,b) => distance(run.player,{x:a[0],y:a[1]}) -
        distance(run.player,{x:b[0],y:b[1]}));
    }
    const backline = ["ranged","control","support"].includes(spec.style?.role);
    const trainingPositions={"mob-mondstadt-01":[340,365],"mob-mondstadt-03":[416,400],"mob-mondstadt-02":[180,308]};
    const desired = run.practice && trainingPositions[kind] ? trainingPositions[kind] :
      spec.boss ? [480,179] : (backline ? available.pop() : available.shift()) || [480,232];
    if (run.practice) {
      const minimum=run.wave===0?62:96;
      const point=findOpenPoint(run,desired[0],desired[1],spec.radius+4,(x,y)=>
        distance(run.player,{x,y})>=minimum && run.enemies.every(enemy=>distance(enemy,{x,y})>enemy.radius+spec.radius+10));
      spawnEnemy(run,kind,point.x,point.y,elite);
      const entrant=run.enemies.at(-1);
      entrant.wait=run.wave===0?2.2:.9;
      return;
    }
    const point = findOpenPoint(run, desired[0], desired[1], spec.radius + 4, canSpawn);
    spawnEnemy(run, kind, point.x, point.y, elite);
  });
}

function spawnEnemy(run, kind, x, y, elite = false) {
  const spec = ENEMIES[kind];
  const point = findOpenPoint(run, x, y, spec.radius + 3);
  x = point.x;
  y = point.y;
  const hp = encounterHealth(run,spec,elite);
  const enemy = {
    id: ++run.nextEnemy, kind, x, y, hp, maxHp: hp, elite, radius: spec.radius, angle: Math.PI / 2,
    wait: spec.boss ? 1.7 : 0.55 + Math.random() * 0.85, attackCount: 0, flash: 0, slow: 0, move: null,
    mobAttack:null,mobStride:0,mobWalking:false,mobTime:0
  };
  if (spec.mob) initializeRegionalMob(enemy,spec);
  initializeEnemyElements(run,enemy);
  run.enemies.push(enemy);
  if (spec.boss && spec.mob) initializeBoss(run,enemy);
}

function overlaps(rect, x, y, margin = 0) {
  return x > rect.x - margin && y > rect.y - margin && x < rect.x + rect.w + margin && y < rect.y + rect.h + margin;
}

function openAt(run, x, y, radius) {
  return x >= FIELD.left + radius && x <= FIELD.right - radius &&
    y >= FIELD.top + radius && y <= FIELD.bottom - radius &&
    !(run.layout?.cover || []).some(rect => overlaps(rect, x, y, radius));
}

function findOpenPoint(run, x, y, radius, preferred = null) {
  // Search outward from the intended location to avoid both painted obstacles
  // and room boundaries, including when entering from a side door.
  const origin = {x: clamp(x, FIELD.left + radius, FIELD.right - radius),
    y: clamp(y, FIELD.top + radius, FIELD.bottom - radius)};
  let fallback = null;
  function accept(point) {
    if (!openAt(run, point.x, point.y, radius)) return false;
    fallback ||= point;
    return !preferred || preferred(point.x, point.y);
  }
  if (accept(origin)) return origin;
  for (let ring = 16; ring <= 880; ring += 16) {
    const samples = Math.max(12, Math.ceil(TAU * ring / 28));
    for (let index = 0; index < samples; index++) {
      const angle = index * TAU / samples;
      const point = {x: Math.round(origin.x + Math.cos(angle) * ring),
        y: Math.round(origin.y + Math.sin(angle) * ring)};
      if (accept(point)) return point;
    }
  }
  return fallback || origin;
}

function slide(run, entity, dx, dy, ignoreCover = false) {
  const { radius } = entity;
  const blocked = (x, y) => run.layout.cover.some(rect =>
    (!ignoreCover || rect.boundary) && overlaps(rect, x, y, radius));
  const x = clamp(entity.x + dx, FIELD.left + radius, FIELD.right - radius);
  if (!blocked(x, entity.y)) entity.x = x;
  const y = clamp(entity.y + dy, FIELD.top + radius, FIELD.bottom - radius);
  if (!blocked(entity.x, y)) entity.y = y;
}

function effect(run, name, x, y, color, options = {}) {
  run.effects.push({name, x, y, color, age: 0, life: 0.36, ...options});
}

function sparks(run, x, y, color, count = 7) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU;
    const speed = 35 + Math.random() * 165;
    run.particles.push({x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      color, life: 0.15 + Math.random() * 0.36, size: 2 + Math.floor(Math.random() * 4)});
  }
}

function sound(run, name, details = {}) {
  const {point,...data}=details;
  run.events.push({type:"sound",name,...data,x:point?.x??data.x,y:point?.y??data.y});
}

function damageEnemy(run, enemy, value, armorPiercing = false, origin = null, feedUltimate = true, action = run.weaponAction) {
  if (enemy.hp <= 0 || value <= 0) return;
  const remaining = attackDamageRemaining(enemy,action);
  if (remaining <= 0) return;
  const spec=ENEMIES[enemy.kind];
  if (spec.boss && run.bossScene) return;
  const guarded = ENEMIES[enemy.kind].behavior === "shield" && !armorPiercing && origin
    && enemy.mobAttack?.phase !== "recover" && enemy.mobAttack?.phase !== "active"
    && Math.cos(directionTo(enemy, origin) - enemy.angle) > 0.42;
  const elementPlan=planElementalHit(run,enemy,action);
  const talent = prepareCharacterHit(run, enemy, value, action,elementPlan);
  if (elementPlan?.element) action={...action,element:elementPlan.element};
  if (talent) {
    action = {...action, element: talent.element, talentCrit: (action.talentCrit || 0) + talent.critBonus};
    value *= 1 + talent.bonus / 100;
  }
  if(action?.kind==="partner"&&run.partner&&!action.noBuild) value*=partnerWeaponDamageScale(run,enemy);
  const hit = relicAdjustHit(run,enemy,resolveWeaponHit(run, enemy, value, action),action);
  if (action?.kind !== "partner" && typeof constellationBonuses === "function") {
    const cb = constellationBonuses(run);
    const extraCrit = cb.crit + (run.player.hp <= run.player.maxHp * 0.5 ? cb.lowHpCrit : 0);
    if (!hit.crit && extraCrit > 0 && Math.random() * 100 < extraCrit) {
      hit.crit = true;
      hit.value *= 1.5;
    }
    if (hit.crit) {
      const cd = cb.critDmg + (action?.kind === "charged" ? (cb.chargedCritDmg || 0) : 0);
      if (cd > 0) hit.value *= 1 + cd / 150;
    }
  }
  if (action?.kind !== "partner" && typeof foodStatBonus === "function") {
    const fAtk = foodStatBonus(run, "atkPct") + foodStatBonus(run, "elDmg", action?.element || run.role?.galleryKit?.element || "");
    if (fAtk > 0) hit.value *= 1 + fAtk / 100;
    const fCrit = foodStatBonus(run, "critPct");
    if (!hit.crit && fCrit > 0 && Math.random() * 100 < fCrit) { hit.crit = true; hit.value *= 1.5; }
    const fCd = foodStatBonus(run, "critDmg");
    if (hit.crit && fCd > 0) hit.value *= 1 + fCd / 150;
  }
  if (action?.kind !== "partner" && run.plantCritBonus && !hit.crit && Math.random() * 100 < run.plantCritBonus) {
    hit.crit = true; hit.value *= 1.5;
  }
  if (action?.kind !== "partner" && typeof hasDailyFactor === "function") {
    if (hasDailyFactor(run, "crit_frenzy")) {
      if (!hit.crit && Math.random() < 0.20) { hit.crit = true; hit.value *= 1.5; }
      if (hit.crit) hit.value *= 1.23;
    }
    if (hasDailyFactor(run, "glass_cannon")) hit.value *= 1.25;
  }
  const meal=run.areaIndex===0&&action?.kind!=="partner"&&!["reaction","terrain","relic","growth"].includes(action?.source)?(run.mealDamageScale||1):1;
  const growthBonus=growthHitBonus(run,enemy,action);
  // Early-game 1-star starter floor (+18% in region 1) + 7-layer multiplier soft-cap (>2.6x smooth log taper)
  let rawBoosted = hit.value * meal * (run.perks.has("impact") ? 1.15 : 1) * growthBonus.scale;
  if (action?.kind !== "partner" && run.areaIndex === 0 && (WEAPONS[run.player.primary]?.rarity || 1) <= 1) {
    rawBoosted *= 1.18;
  }
  const baseRef = Math.max(1, value);
  const totalMult = rawBoosted / baseRef;
  if (totalMult > 2.6 && action?.kind !== "partner") {
    rawBoosted = baseRef * (2.6 + Math.log1p((totalMult - 2.6) * 1.35) * 1.15);
  }
  const boosted = balanceOutgoingDamage(rawBoosted, action);
  const previousHp = enemy.hp;
  const wardBefore=enemy.mobWard || 0;
  const warded=wardBefore>0;
  const exposed=spec.mob && enemyExposure(enemy,run.time)>1;
  const damage=Math.min(remaining,guarded ? boosted*.26 : boosted);
  const worldMod = typeof modifyWorldBossDamage === "function" ? modifyWorldBossDamage(run, enemy, damage, action) : null;
  const effectiveDamage = worldMod ? worldMod.damage : damage;
  const floor=Math.max(spec.boss && enemy.bossPhase ? bossPhaseFloor(enemy) : 0, worldMod ? worldMod.floor : 0);
  const mitigated=spec.mob?regionalMobDamage(run,enemy,effectiveDamage,armorPiercing,action?.element):effectiveDamage;
  const healthDamage=mitigated>0?Math.max(1,Math.round(mitigated)):0;
  enemy.hp = Math.min(previousHp,Math.max(floor,previousHp-Math.min(remaining,healthDamage)));
  const dealt = previousHp - enemy.hp, killed = enemy.hp === 0;
  const shieldDamage=Math.max(0,wardBefore-(enemy.mobWard||0));
  const wardBroken=warded&&!enemy.mobWard;
  const relicData={enemy,action,kind:relicActionKind(action),element:action?.element,hpBefore:previousHp,critical:hit.crit,exposed,frozen:enemy.rosterFrozenUntil>run.time};
  const source=action?.source==="growth"?"growth":action?.source==="relic"?"relic":action?.source==="terrain"?"terrain":action?.source==="reaction"?"reaction":action?.kind==="partner"?"partner":"player";
  run.damageTotals[source]+=dealt;
  recordAttackDamage(enemy,action,dealt);
  addDamageNumber(run,enemy,dealt,{source,element:action?.element,critical:hit.crit,
    reaction:action?.reaction,guarded,exposed,shield:shieldDamage,broken:wardBroken});
  if (dealt>0) {run.lastHitEnemyId=enemy.id;run.lastHitAt=run.time;}
  if (source!=="reaction" && (dealt>0 || shieldDamage>0)) {
    const weapon=source==="partner"?run.partner?.weapon?.kind:WEAPONS[action?.id || run.player.weapon]?.kind;
    sound(run,"hit",{point:enemy,source,body:spec.body,material:spec.state==="wood"?"wood":spec.state==="rock"?"stone":undefined,
      element:action?.element,weapon,heavy:["charged","plunge","burst"].includes(action?.kind),
      actor:enemy.id,critical:hit.crit,guarded:guarded||warded,ward:warded,break:wardBroken});
  }
  if (feedUltimate) chargeUltimate(run, dealt, killed);
  if(dealt>0||shieldDamage>0){
    enemy.flash=Math.max(enemy.flash,wardBroken?.17:guarded||warded?.055:action?.kind==="charged"?.12:.075);
    combatImpact(run,enemy,origin,action,guarded||warded,killed,{source,
      critical:hit.crit,break:wardBroken,exposed,damage:dealt,shieldDamage});
  }
  if (killed) {
    run.kills++;
    const isMajorKill = Boolean(spec.boss || spec.worldBoss || enemy.elite);
    if (isMajorKill && !run.bossScene) {
      run.feel.slowmo = Math.max(run.feel.slowmo || 0, spec.boss ? 0.42 : 0.24);
      run.feel.slowmoScale = spec.boss ? 0.26 : 0.42;
      run.feel.shake = Math.max(run.feel.shake || 0, spec.boss ? 0.28 : 0.16);
      run.feel.shakeStrength = Math.max(run.feel.shakeStrength || 0, spec.boss ? 6.5 : 4.0);
      effect(run, "ring", enemy.x, enemy.y, "#ffe596", {radius: enemy.radius + (spec.boss ? 68 : 42), life: 0.45});
      sparks(run, enemy.x, enemy.y, "#ffe596", spec.boss ? 26 : 16);
    }
    if (ENEMIES[enemy.kind].worldBoss) run.leaders=(run.leaders||0)+1;
    else if (ENEMIES[enemy.kind].boss) {
      run.bosses++;
      if (typeof hubProfile !== "undefined" && ENEMIES[enemy.kind].name) {
        if (!Array.isArray(hubProfile.defeatedWeeklyBosses)) hubProfile.defeatedWeeklyBosses = [];
        if (!hubProfile.defeatedWeeklyBosses.includes(ENEMIES[enemy.kind].name)) {
          hubProfile.defeatedWeeklyBosses.push(ENEMIES[enemy.kind].name);
          if (typeof saveHubProfile === "function") saveHubProfile();
        }
      }
    }
    if (typeof addBattleDecal === "function") addBattleDecal(run, enemy.x, enemy.y, "remnant", ENEMIES[enemy.kind].color, Math.max(12, Math.round((enemy.radius || 14) * 0.85)), Math.random() * TAU);
    if (run.room && (!ENEMIES[enemy.kind].boss || ENEMIES[enemy.kind].worldBoss)) {
      const coinCount = ENEMIES[enemy.kind].worldBoss ? 5 : enemy.elite ? 3 : 1;
      const drops = [];
      for (let ci = 0; ci < coinCount; ci++) {
        const a = (TAU * ci) / Math.max(1, coinCount) + Math.random() * 0.5;
        const r = ci === 0 ? 0 : 12 + Math.random() * 18;
        drops.push({x: enemy.x + Math.cos(a) * r, y: enemy.y + Math.sin(a) * r, kind: "coin", value: enemy.elite ? 2 : 2, bornAt: run.time});
      }
      characterEvent(run, "drop", {drops, enemy});
      run.room.drops.push(...drops);
    }
    if (typeof growthOnKill === "function") growthOnKill(run, enemy, action);
    if (spec.state==="volatile") {
      hazard(run,{x:enemy.x,y:enemy.y,kind:"circle",radius:enemy.radius+32,tell:.66,
        duration:.25,damage:12,color:spec.color,deathHazard:true,mobZone:true});
    }
    if (spec.boss && spec.mob) completeBoss(run,enemy);
    else if (spec.mob) {
      effect(run,"mob-defeat",enemy.x,enemy.y,ENEMIES[enemy.kind].color,{
        kind:enemy.kind, actor:{...enemy,mobAttack:null,flash:0,mobWalking:false},life:
          ["heavy","machine"].includes(spec.body)?.72:spec.body==="slime"?.39:.54,radius:enemy.radius,
        angle:origin?directionTo(origin,enemy):enemy.angle
      });
    }
    const isBigKill = Boolean(ENEMIES[enemy.kind].boss || ENEMIES[enemy.kind].worldBoss || enemy.elite);
    const aliveAfter = run.enemies.filter(other => other !== enemy && other.hp > 0).length;
    if ((isBigKill || aliveAfter === 0) && run.feel) {
      const stopTime = ENEMIES[enemy.kind].boss || ENEMIES[enemy.kind].worldBoss ? 0.14 : 0.095;
      run.feel.stop = Math.max(run.feel.stop || 0, stopTime);
      run.feel.shake = Math.max(run.feel.shake || 0, isBigKill ? 0.22 : 0.16);
      run.feel.shakeStrength = Math.max(run.feel.shakeStrength || 0, isBigKill ? 5.2 : 3.4);
      effect(run, "ring", enemy.x, enemy.y, isBigKill ? "#ffe394" : "#d8fff0",
        {radius: isBigKill ? 148 : 96, life: 0.42});
    }
    effect(run, "burst", enemy.x, enemy.y, ENEMIES[enemy.kind].color,
      {radius: ENEMIES[enemy.kind].boss ? 125 : 38, life: 0.48});
    sparks(run, enemy.x, enemy.y, ENEMIES[enemy.kind].color, ENEMIES[enemy.kind].boss ? 42 : 13);
    if (!spec.boss || !spec.mob) sound(run,spec.boss?"boss-defeat":"enemy-defeat",{point:enemy,body:spec.body,actor:enemy.id});
    if (action) triggerWeaponEvent(run, "kill", {action, enemy, hpBefore: previousHp, ...hit});
    if(!action?.noRelic&&["player","partner"].includes(source)) relicEvent(run,"kill",source,relicData);
    if(!action?.noBuild&&["player","partner"].includes(source)) growthAdventureEvent(run,"kill",{enemy,point:enemy,actor:source});
  }
  if(!killed&&spec.boss&&enemy.bossPhase)bossMechanicHit(run,enemy,dealt||Math.min(healthDamage,remaining),shieldDamage,wardBroken);
  if (typeof onWeeklyBossHitEnemy === "function") {
    const sigMult = onWeeklyBossHitEnemy(run, enemy, dealt || value, origin);
    if (!killed && sigMult > 1 && enemy.hp > 1) enemy.hp = Math.max(1, enemy.hp - Math.round((dealt || 0) * (sigMult - 1)));
  }
  if (!killed && spec.boss && enemy.bossPhase) advanceBossPhase(run,enemy);
  resolveElementalHit(run,enemy,elementPlan,dealt,origin);
  if (dealt>0&&!run.bossScene) terrainElementAt(run,enemy,action?.element,source);
  finishCharacterHit(run, talent, dealt, hit.crit, killed);
  if (action) triggerWeaponEvent(run, "hit", {action, enemy, hpBefore: previousHp, ...hit});
  triggerCoreOnHit(run,enemy,origin,action,dealt);
  if(dealt>0&&!action?.noRelic&&["player","partner"].includes(source)) relicEvent(run,"hit",source,relicData);
  if(!action?.noBuild){growthAfterHit(run,enemy,action,dealt,{...growthBonus,crit:hit.crit},exposed);
    if (dealt > 0 && ["normal", "charged"].includes(action?.kind) && typeof triggerForgedWeaponProc === "function") {
      triggerForgedWeaponProc(run, action.kind, enemy);
    }
    if(dealt>0)buildHit(run,enemy,action,growthBonus); }
}

function hurtPlayer(run, value, hitInfo = null) {
  const p = run.player;
  if (run.bossScene||p.hp<=0) return;
  if(p.invulnerable>0) {
    if(p.dashLeft>0&&!p.dodgeConfirmed) {
      p.dodgeConfirmed=true;
      p.perfectDodgeUntil=run.time+3.5;
      p.attack=0;
      p.skillWait=Math.max(0,(p.skillWait||0)-0.8);
      if (run.feel) {
        run.feel.slowmo=Math.max(run.feel.slowmo||0,0.28);
        run.feel.slowmoScale=0.36;
      }
      relicEvent(run,"dodge","team",{element:hitInfo?.element});
      growthOnDodge(run);
      effect(run,"dodge-confirmed",p.x,p.y,"#9df5d6",{radius:p.radius+18,life:.42,angle:p.dashAngle||0});
      effect(run,"ring",p.x,p.y,"#b8ffea",{radius:p.radius+44,life:.32});
      sound(run,"dodge-success",{point:p,source:"player"});
    }
    return;
  }
  if (typeof onWeeklyBossPlayerHurt === "function") value = onWeeklyBossPlayerHurt(run, value, hitInfo);
  if (typeof hasDailyFactor === "function" && hasDailyFactor(run, "fierce_mobs")) value *= 1.18;
  value=balanceIncomingDamage(run,value)*(bossArenaInside(run,p,"liyue")?.80:1);
  const previousHp = p.hp;
  const shieldBefore=p.weaponShield+(run.partner?.shield||0), armorBefore=p.armor;
  const adjusted = characterEvent(run, "beforeHurt", {amount: value});
  const relicDefense = relicStat(run,"defense")+relicStat(run,"defense","partner")*.25;
  const incoming = adjusted.amount * Math.max(0,1-characterStat(run,"defense")/100)*(1-relicDefense/100);
  const damage = takeWeaponDamage(run, absorbPartnerShield(run, incoming));
  if (hitInfo?.kind && run.bossReport?.kind===hitInfo.kind) {
    const record={...hitInfo,damage};
    run.bossReport.firstHit ||= record;
    run.bossReport.lastHit=record;
  }
  p.hp = Math.max(0, p.hp - damage);
  addDamageNumber(run,p,previousHp-p.hp,{source:"incoming",
    shield:Math.max(0,shieldBefore-p.weaponShield-(run.partner?.shield||0)),
    armor:Math.max(0,armorBefore-p.armor),broken:armorBefore>0&&p.armor===0});
  p.armorDelay = 3.35;
  p.invulnerable = 0.72;
  const color = damage === 0 ? "#92dced" : "#ff8996";
  const armorLost=Math.max(0,armorBefore-p.armor);
  const armorBroken=armorBefore>0&&p.armor===0&&armorLost>0;
  const contactAngle=Number.isFinite(hitInfo?.sourceX)&&Number.isFinite(hitInfo?.sourceY)?
    directionTo({x:hitInfo.sourceX,y:hitInfo.sourceY},p):p.angle+Math.PI;
  p.hitPose={angle:contactAngle,start:run.time,until:run.time+(damage>0?.27:.18),amount:damage>0?5:2.5,kind:damage>0?"hurt":"guard"};
  effect(run,"combat-impact",p.x,p.y,color,{radius:p.radius+10,angle:contactAngle,flavor:"impact",
    impactKind:armorBroken?"break":damage===0?"guard":"heavy",life:armorBroken?.35:.23});
  sparks(run,p.x,p.y,color,armorBroken?12:damage>0?7:4);
  sound(run,"hurt",{point:p,source:"player",shieldOnly:p.hp===previousHp,armorBroken});
  run.feel.shake=Math.max(run.feel.shake,damage>0?.13:.06);
  run.feel.shakeStrength=Math.max(run.feel.shakeStrength,damage>0?3:1.2);
  rememberAdventureHit(run,hitInfo,previousHp-p.hp);
  if (p.hp === 0) {
    if (!(typeof tryFoodAutoRevive === "function" && tryFoodAutoRevive(run))) run.mode = "lost";
  }
  else {
    relicEvent(run,"hurt","team",{element:hitInfo?.element,amount:damage});
    if(damage>0) growthAdventureEvent(run,"hurt",{point:p,damage});
    characterEvent(run, "hurt", {before: previousHp, damage});
    if (p.hp !== previousHp) characterEvent(run, "life", {before: previousHp, amount: p.hp - previousHp, source: "damage"});
    triggerWeaponEvent(run, "hurt");
    if (p.hp !== previousHp) triggerWeaponEvent(run, "life");
  }
}

function activateCore(run, x, y, angle, token, initial) {
  const p = run.player;
  if (!p.armed || !p.core || token==null || token!==p.coreToken) return false;
  const id=p.core;
  p.armed = false;
  p.coreWait = coreCooldown(id);
  run.casts[id]=(run.casts[id]||0)+1;
  triggerWeaponEvent(run, "burst");
  withWeaponAction(run, "burst", () => {
    const action={...run.weaponAction,source:"core",element:CORES[id].element || (id==="frost"?"ice":null)};
    if (run.bossScene?.type==="phase") run.pendingCore={id,point:{x,y},angle,initial,action};
    else castBossCore(run,id,{x,y},angle,initial,action);
  });
  sound(run,"core",{point:{x,y},element:CORES[id].element,source:"player"});
  growthAdventureEvent(run,"core",{point:{x,y},enemy:initial,core:id});
  run.events.push({type:"message",text:CORES[id].name+" · 命中触发"});
  return true;
}

function bullet(run, from, angle, speed, damage, options = {}) {
  const {offset = options.enemy ? from.radius + 3 : 16, ...shotOptions} = options;
  const shot = {
    x: from.x + Math.cos(angle) * offset, y: from.y + Math.sin(angle) * offset,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, damage, angle,
    life: 1.2, radius: 4, color: "#ff9b8a", hit: new Map(),
    weaponAction: options.enemy ? null : run.weaponAction, ...shotOptions
  };
  run.shots.push(shot);
  return shot;
}

function swingArsenal(run, weapon, swing = null) {
  const p = run.player;
  const angle = swing?.angle ?? p.angle;
  const action = swing?.action ?? run.weaponAction;
  const extent = Math.acos(weapon.reach);
  if (swing) {
    effect(run, "roster-cut", p.x, p.y, weapon.color, {
      radius: Math.min(weapon.range, swing.heavy ? 88 : 72), life: 0.23, angle,
      sweep: extent, turn: swing.turn, heavy: swing.heavy
    });
    sound(run,"attack",{point:p,weapon:weapon.kind,heavy:swing.heavy,source:"player"});
  } else effect(run, "slash", p.x, p.y, weapon.color, {radius: weapon.range, life: 0.23, angle, extent});
  if (typeof cleaveEnemyBullets === "function") {
    cleaveEnemyBullets(run, p, angle, weapon.range, weapon.reach, Boolean(swing?.heavy || action?.kind === "charged"));
  }
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || distance(p, enemy) > weapon.range + enemy.radius) continue;
    if (Math.cos(directionTo(p, enemy) - angle) < weapon.reach) continue;
    const blocked=!mobVisible(run,p,enemy);
    if (blocked) continue;
    damageEnemy(run, enemy, weapon.shot, weapon.kind === "greatsword", p, true, action);
  }
}

function fireArsenal(run, weapon) {
  const point = arsenalPoint(run.player, weapon);
  if (run.layout.cover.some(rect => overlaps(rect, point.x, point.y))) {
    point.x = run.player.x;
    point.y = run.player.y;
  }
  for (const spread of weapon.spread || [0]) {
    bullet(run, point, run.player.angle + spread, weapon.speed, weapon.shot, {
      offset: 0, color: weapon.color, radius: weapon.radius, pierce: weapon.pierce,
      splash: weapon.splash, core: run.player.armed, projectile: weapon.kind, life: weapon.kind === "bow" ? 1.25 : 1.5
    });
  }
  effect(run, "muzzle", point.x, point.y, weapon.color, {angle: run.player.angle, life: 0.12});
}

function attack(run, aim, heavy = false) {
  const p = run.player;
  const energyBefore = p.energy;
  const equipped = WEAPONS[p.weapon];
  const charged = heavy && equipped.kind;
  const cost = 0;
  const weapon = WEAPONS[p.weapon];
  if (weapon.native) {
    withWeaponAction(run,"normal",()=>{
      if (weapon.native==="lens") fireChargedShot(run,CREW.lens,0);
      else attackCrew(run,CREW[weapon.native]);
    });
    return;
  }
  const angle = p.angle;
  const heavyHit = charged && weapon === equipped;
  const emberSwing = !!p.gallery?.queue && weapon.kind === "greatsword";
  if (!emberSwing) playAvatarMotion(p, weapon.range || p.weapon === "wrench" ? "swing" : "shot");
  const terms = heavyHit ? characterCast(run, "charged",
    {cost, delay: weapon.delay * 1.65, mult: 1, crit: 0, parts: {}}) : {cost: 0, delay: weapon.delay};
  p.attack = terms.delay;
  if (!emberSwing) sound(run,"attack",{point:p,weapon:weapon.kind|| (p.weapon==="wrench"?"greatsword":""),heavy:heavyHit||["scatter","rail"].includes(p.weapon),element:run.role.galleryKit?.element,source:"player"});

  if (weapon.kind) {
    const strike = heavyHit ? {...weapon, shot: Math.round(weapon.shot * 1.52 * terms.mult),
      range: weapon.range ? weapon.range + 14 : 0, radius: weapon.radius ? weapon.radius + 2 : 0} : weapon;
    withWeaponAction(run, heavyHit ? "charged" : "normal", () => {
      if (heavyHit && run.weaponAction) run.weaponAction.talentCrit = terms.crit;
      if (emberSwing) prepareEmberSwing(run, strike, heavyHit);
      else if (strike.range) swingArsenal(run, strike);
      else fireArsenal(run, strike);
    }, energyBefore);
    return;
  }

  if (p.weapon === "wrench") {
    const action={id:p.weapon,kind:"normal",start:run.time,energy:energyBefore,...coreActionFields(run,"normal")};
    effect(run, "slash", p.x, p.y, weapon.color, {radius: 103, life: 0.24, angle});
    for (const enemy of run.enemies) {
      const facing = Math.cos(directionTo(p, enemy) - angle);
      if (distance(p, enemy) <= 102 + enemy.radius && facing > 0.04 && mobVisible(run,p,enemy)) {
        damageEnemy(run,enemy,weapon.shot,true,p,true,action);
        if (!ENEMIES[enemy.kind].boss) {
          const away = directionTo(p, enemy);
          slide(run, enemy, Math.cos(away) * 13, Math.sin(away) * 13);
        }
      }
    }
    return;
  }

  if (p.weapon === "drone") {
    const range = Math.min(212, distance(p, aim));
    const x = clamp(p.x + Math.cos(angle) * range, FIELD.left + 13, FIELD.right - 13);
    const y = clamp(p.y + Math.sin(angle) * range, FIELD.top + 13, FIELD.bottom - 13);
    const obstructed = run.layout.cover.some(rect => overlaps(rect, x, y, 11));
    const point = obstructed ? {x: p.x, y: p.y} : {x, y};
    const action={id:p.weapon,kind:"normal",start:run.time,energy:energyBefore,...coreActionFields(run,"normal")};
    run.deploys.push({kind:"drone",...point,life:2.8,wait:0,angle,weaponAction:action});
    return;
  }

  const spread = p.weapon === "scatter" ? [-0.27, -0.135, 0, 0.135, 0.27] : [0];
  const action={id:p.weapon,kind:"normal",start:run.time,energy:energyBefore,...coreActionFields(run,"normal")};
  for (const deviation of spread) {
    bullet(run, p, angle + deviation, weapon.speed, weapon.shot, {
      color: weapon.color, radius: p.weapon === "rail" ? 6 : 4,
      life: p.weapon === "scatter" ? 0.38 : 1.35, pierce: p.weapon === "rail",
      returning:p.weapon==="blade",age:0,speed:weapon.speed,weaponAction:action
    });
  }
  effect(run, "muzzle", p.x + Math.cos(angle) * 22, p.y + Math.sin(angle) * 22, weapon.color, {angle, life: 0.1});
}

function stepPlayer(run, input, dt, fighting) {
  const p = run.player;
  const {x: oldX, y: oldY} = p;
  const wasDashing = p.dashLeft > 0;
  tickWeaponPassives(run);
  stepSpecialistStatus(p, dt, run.mode === "battle");
  const speedBonus = weaponStat(run, arsenalWeapon(run), "speed") / 100;
  p.attack = Math.max(0, p.attack - dt * ((run.perks.has("cadence") ? 1.18 : 1) + speedBonus));
  p.dash = Math.max(0, p.dash - dt*(1+(relicStat(run,"dash")+relicStat(run,"dash","partner")*.25)/100));
  p.dashLeft = Math.max(0, p.dashLeft - dt);
  if (wasDashing && !p.dashLeft && fighting) characterEvent(run, "dashEnd");
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.coreWait = Math.max(0, p.coreWait - dt);
  p.skillWait = Math.max(0, p.skillWait - dt * (run.perks.has("focus") ? 1.30 : 1)*(1+relicStat(run,"haste")/100));
  p.skillBoost = Math.max(0, p.skillBoost - dt);
  p.comboWindow = Math.max(0, p.comboWindow - dt);
  p.armorDelay = 0;
  p.armor = 0;
  p.energy = p.maxEnergy;
  if (fighting) {
    input=queuedCombatInput(run,input);
    input={...input,aim:combatAim(run,input,true)};
  } else run.feel.target=null;
  if (input.aim.visible || input.firing || input.fireTap || input.dash || p.special?.charge != null) {
    p.angle = directionTo(p, input.aim);
  }
  else if (input.x || input.y) p.angle = Math.atan2(input.y, input.x);
  if (input.swap && p.primary !== p.sidearm) {
    const next = p.weapon === p.primary ? p.sidearm : p.primary;
    setActiveWeapon(run, next);
    if (p.special) p.special.charge = null;
    p.emergencyWeapon = false;
  }
  if (fighting && input.core) armBossCore(run);
  if (fighting && input.skill) {
    withWeaponAction(run, "skill", () => {
      if (run.role.galleryKit?.normals) useRosterSkill(run, rosterAim(p, input.aim));
      else if (p.gallery) queueEmberDash(run);
      else useCrewSkill(run, input);
    });
  }
  if (fighting && input.ultimate) {
    withWeaponAction(run, "burst", () => {
      if (run.role.galleryKit?.normals) useRosterBurst(run, rosterAim(p, input.aim));
      else if (p.gallery) gatherEmberBird(run);
      else useSpecialUltimate(run);
    });
  }
  const previousForm = fighting ? p.gallery?.form : null;
  const previousLift = p.gallery?.lift || 0;
  const galleryMoving = stepGalleryMovement(run, dt, fighting);
  stepCharacterPassives(run, fighting);
  if (p.gallery) stepFormTransition(run, previousForm, previousLift, fighting);
  if (p.gallery?.formMotion && !rosterForm(run)) p.gallery.formMotion = null;
  if (input.dash && p.dash === 0 && !p.special?.dive && !galleryMoving) {
    p.dash = DASH_TIME;
    p.dashLeft = 0.18;
    if (fighting && typeof growthOnDash === "function") growthOnDash(run);
    p.dodgeConfirmed=false;
    p.dashTrace={x:p.x,y:p.y,next:run.time};
    p.dashAngle = input.x || input.y ? Math.atan2(input.y, input.x) : p.angle;
    p.invulnerable = Math.max(p.invulnerable, 0.27);
    characterEvent(run, "dash", {fighting});
    if(fighting) relicEvent(run,"dash","player");
    if(fighting&&run.layout.terrain.some(tile=>terrainContains(tile,p))) growthAdventureEvent(run,"terrain-dash",{point:p});
    if(fighting) growthAdventureEvent(run,"dash",{point:p});
    triggerWeaponEvent(run, "dash");
    if (fighting && typeof onWeeklyBossDash === "function") onWeeklyBossDash(run);
    sound(run,"dash",{point:p,source:"player"});
    if (onIce(run,p)) {run.terrainCounts.iceSlides++;sound(run,"terrain-ice",{point:p,source:"terrain"});}
    if (run.feel.lesson?.active) run.feel.lesson.dashed=true;
  }
  if (!galleryMoving && p.dashLeft > 0) {
    const speed = 690;
    if (onIce(run,p)) {p.vx=Math.cos(p.dashAngle)*260;p.vy=Math.sin(p.dashAngle)*260;}
    slide(run, p, Math.cos(p.dashAngle) * speed * dt, Math.sin(p.dashAngle) * speed * dt);
    p.dashTrace||={x:oldX,y:oldY,next:run.time};
    if(run.time>=p.dashTrace.next) {
      if(distance(p,p.dashTrace)>3)effect(run,"dash-trail",p.dashTrace.x,p.dashTrace.y,"#9ddbd7",
        {toX:p.x,toY:p.y,angle:p.dashAngle,life:.17,radius:p.radius+4});
      p.dashTrace={x:p.x,y:p.y,next:run.time+.033};
    }
  } else if (!galleryMoving) {
    const tile = run.layout.terrain.find(rect => overlaps(rect, p.x, p.y));
    const response = Math.min(1, dt * (tile?.type === "ice" ? 3.2 : 24));
    const belt = tile?.type === "belt" ? tile.direction * 103 : 0;
    const speed = 252 * (tile?.type==="ice"?1.05:1) * regionalMovementRate(run,p) * specialistMoveRate(p) * rosterMoveRate(run)
      * (1 + (weaponStat(run, arsenalWeapon(run), "move") + characterStat(run, "move")+relicStat(run,"move")) / 100);
    const moveIn = typeof weeklyBossMoveModifier === "function" ? weeklyBossMoveModifier(run, input) : input;
    p.vx += (moveIn.x * speed + belt - p.vx) * response;
    p.vy += (moveIn.y * speed - p.vy) * response;
    slide(run, p, p.vx * dt, p.vy * dt);
  }
  const heavy = Boolean(input.heavy || input.heavyTap) && Boolean(arsenalWeapon(run));
  if (fighting && !galleryMoving) {
    const roster = run.role.galleryKit?.normals;
    const handled = roster ? stepRosterAttack(run, input, dt) : stepSpecialistAttack(run, input, dt);
    if (!handled && p.attack === 0 && (input.firing || input.fireTap || heavy)) {
      if (roster && !heavy) attackRoster(run, rosterAim(p, input.aim));
      else attack(run, input.aim, heavy);
    }
  }
  if (!galleryMoving && p.dashLeft<=0 && !wasDashing) audioFootstep(run,Math.hypot(p.x-oldX,p.y-oldY));
  advanceAvatarMotion(p, dt, oldX, oldY);
  if (fighting && run.feel.lesson?.active) run.feel.lesson.moved+=Math.hypot(p.x-oldX,p.y-oldY);
}

function steer(run, enemy, angle, speed, dt) {
  const x = enemy.x;
  const y = enemy.y;
  const travel = speed * dt * (enemy.slow > 0 ? 0.53 : 1);
  slide(run, enemy, Math.cos(angle) * travel, Math.sin(angle) * travel);
  if (distance(enemy, {x, y}) < travel * 0.3 && travel > 0) {
    const side = enemy.id % 2 ? Math.PI / 2 : -Math.PI / 2;
    slide(run, enemy, Math.cos(angle + side) * travel, Math.sin(angle + side) * travel);
  }
}

function fan(run, enemy, angles, speed, damage, color) {
  for (const angle of angles) {
    bullet(run, enemy, angle, speed, damage, {enemy: true, life: 4.5, radius: 6, color});
  }
}

function hazard(run, options) {
  run.hazards.push({x: 0, y: 0, radius: 42, width: 55, duration: 0.25, tell: 0.68,
    age: 0, damage: 14, color: "#ff956d", struck: false, ...options});
}

function scheduleBossAttack(run, boss) {
  const p = run.player;
  const spec = ENEMIES[boss.kind];
  const frenzy = boss.hp < boss.maxHp * 0.45;
  const pattern = boss.attackCount++ % 3;
  const color = spec.color;
  const laneAttack = (width = 84, damage = 18) => {
    const y = clamp(p.y, 144, 453);
    const fromLeft = p.x > FIELD.width / 2;
    boss.x = fromLeft ? 115 : 845;
    boss.y = y;
    boss.angle = fromLeft ? 0 : Math.PI;
    boss.move = {kind: "rail", delay: 0.8, time: 0.72, speed: fromLeft ? 1030 : -1030};
    hazard(run, {kind: "lane", y, width: frenzy ? width * 1.24 : width, tell: 0.8, duration: 0.45, damage, color});
  };
  const ringAttack = () => { boss.move = {kind: "ring", delay: 0.62, time: 0, count: frenzy ? 17 : 12}; };
  const fanAttack = () => { boss.move = {kind: "fan", delay: 0.55, time: 0, count: frenzy ? 9 : 7}; };
  const circleAttack = (offsets, radius = 43, damage = 16) => {
    for (const [dx, dy] of offsets.slice(0, frenzy ? offsets.length : Math.max(2, offsets.length - 1))) {
      hazard(run, {kind: "circle", x: p.x + dx, y: p.y + dy, radius, color, tell: 0.82, damage});
    }
  };
  const bossStyle = spec.bossPattern;
  if (bossStyle === "mondstadt") {
    if (pattern === 0) laneAttack(83, 18);
    else if (pattern === 1) fanAttack();
    else circleAttack([[0, 0], [84, -32], [-80, 31], [0, -91]], 44);
  } else if (bossStyle === "liyue") {
    if (pattern === 0) {
      hazard(run, {kind: "cross", x: boss.x, y: boss.y, width: frenzy ? 96 : 76, damage: 20, tell: 1.0, duration: 0.48, color});
      boss.move = {kind: "hold", delay: 1.48, time: 0};
    } else if (pattern === 1) ringAttack();
    else circleAttack([[0, 0], [95, 18], [-95, -18], [0, -94]], 48, 19);
  } else if (bossStyle === "inazuma") {
    if (pattern === 0) {
      hazard(run, {kind: "cross", x: p.x, y: p.y, width: frenzy ? 94 : 74, damage: 19, tell: 0.9, duration: 0.42, color});
      boss.move = {kind: "hold", delay: 1.18, time: 0};
    } else if (pattern === 1) ringAttack();
    else {
      circleAttack([[-95, 0], [-32, 0], [32, 0], [95, 0]], 38, 17);
      fanAttack();
    }
  } else if (bossStyle === "sumeru") {
    if (pattern === 0) circleAttack([[0, 0], [84, 32], [-84, -32], [0, -91], [0, 90]], 42, 17);
    else if (pattern === 1) fanAttack();
    else {
      const adds = REGION_MONSTER_POOLS.sumeru || [];
      const add = adds[Math.floor(Math.random() * adds.length)];
      if (add && run.enemies.filter(enemy => !ENEMIES[enemy.kind].boss && enemy.hp > 0).length < 6) {
        spawnEnemy(run, add, clamp(boss.x + 95, 95, 854), clamp(boss.y - 47, 124, 464));
      }
      ringAttack();
    }
  } else if (bossStyle === "fontaine") {
    if (pattern === 0) circleAttack([[0, 0], [75, -50], [-75, 50], [0, -100]], 48, 18);
    else if (pattern === 1) ringAttack();
    else laneAttack(96, 19);
  } else if (bossStyle === "natlan") {
    if (pattern === 0) laneAttack(110, 20);
    else if (pattern === 1) {
      hazard(run, {kind: "cross", x: boss.x, y: boss.y, width: frenzy ? 102 : 82, damage: 21, tell: 0.94, duration: 0.47, color});
      boss.move = {kind: "hold", delay: 1.42, time: 0};
    } else circleAttack([[-94, -48], [0, 0], [94, 48], [0, -100]], 47, 20);
  } else if (bossStyle === "nodkrai") {
    if (pattern === 0) ringAttack();
    else if (pattern === 1) fanAttack();
    else {
      hazard(run, {kind: "cross", x: p.x, y: p.y, width: frenzy ? 100 : 78, damage: 18, tell: 0.95, duration: 0.45, color});
      boss.move = {kind: "hold", delay: 1.35, time: 0};
    }
  } else {
    if (pattern === 0) {
      hazard(run, {kind: "cross", x: boss.x, y: boss.y, width: frenzy ? 105 : 84, damage: 21, tell: 1.0, duration: 0.48, color});
      boss.move = {kind: "hold", delay: 1.44, time: 0};
    } else if (pattern === 1) laneAttack(86, 18);
    else ringAttack();
  }
  boss.wait = frenzy ? 2.05 : 2.45;
  sound(run, "warn");
}

function stepBoss(run, boss, dt) {
  const move = boss.move;
  if (!move) {
    steer(run, boss, boss.angle, ENEMIES[boss.kind].speed * (distance(run.player, boss) > 167 ? 1 : 0), dt);
    if (boss.wait <= 0) scheduleBossAttack(run, boss);
    return;
  }
  move.delay -= dt;
  if (move.delay > 0) return;
  if (move.kind === "rail") {
    boss.angle = move.speed > 0 ? 0 : Math.PI;
    slide(run, boss, move.speed * dt, 0);
    effect(run, "afterimage", boss.x, boss.y, "#7fdcfa", {life: 0.2, radius: 33});
    move.time -= dt;
    if (move.time > 0) return;
  } else if (move.kind === "fan") {
    const angles = Array.from({length: move.count}, (_, i) => boss.angle + (i - (move.count - 1) / 2) * 0.2);
    fan(run, boss, angles, 275, 13, "#a8e6ff");
  } else if (move.kind === "ring") {
    const angles = Array.from({length: move.count}, (_, i) => boss.angle + 0.15 + i * TAU / move.count);
    fan(run, boss, angles, 250, 13, "#ffc07d");
  }
  boss.move = null;
}

function stepEnemy(run, enemy, dt) {
  if (enemy.hp <= 0) return;
  const p = run.player;
  const spec = ENEMIES[enemy.kind];
  const targetPoint = rosterLure(run, enemy) || p;
  const range = distance(enemy, targetPoint);
  enemy.wait -= dt;
  enemy.slow = Math.max(0, enemy.slow - dt);
  enemy.flash = Math.max(0, enemy.flash - dt);
  if (!spec.boss && enemy.rosterFrozenUntil>run.time) {
    enemy.mobWalking=false; enemy.wait=Math.max(enemy.wait,.45); return;
  }
  if (spec.mob) {
    enemy.mobTime += dt;
    stepRegionalMob(run,enemy,targetPoint,dt);
    const facing = Math.cos(enemy.angle);
    if (Math.abs(facing)>.08) enemy.mobFacing = Math.sign(facing);
    return;
  }
  const behavior = spec.behavior || enemy.kind;
  if (behavior === "shield") {
    const target = directionTo(enemy, targetPoint);
    const difference = Math.atan2(Math.sin(target - enemy.angle), Math.cos(target - enemy.angle));
    enemy.angle += clamp(difference, -4.6 * dt, 4.6 * dt);
  } else if (enemy.move?.kind !== "rail") {
    enemy.angle = directionTo(enemy, targetPoint);
  }

  switch (behavior) {
    case "crawler":
      steer(run, enemy, enemy.angle + Math.sin(run.time * 5 + enemy.id) * 0.27, spec.speed, dt);
      break;
    case "turret":
      if (range > 240) steer(run, enemy, enemy.angle, spec.speed, dt);
      if (enemy.wait <= 0) {
        fan(run, enemy, [enemy.angle - 0.18, enemy.angle, enemy.angle + 0.18], 257, 10, "#a5bcff");
        enemy.wait = 1.92;
      }
      break;
    case "skater":
      if (enemy.wait < -0.24) {
        enemy.wait = 1.56;
      } else if (enemy.wait < 0) {
        steer(run, enemy, enemy.move.angle, 350, dt);
      } else if (enemy.wait < 0.42) {
        enemy.move = {kind: "lunge", angle: enemy.angle};
      } else {
        steer(run, enemy, enemy.angle, spec.speed, dt);
      }
      break;
    case "shield":
      steer(run, enemy, enemy.angle, spec.speed, dt);
      break;
    case "repair": {
      const target = run.enemies.find(other => ENEMIES[other.kind].behavior !== "repair" && other.hp > 0 && other.hp < other.maxHp);
      if (target && range > 110 && distance(enemy, target) > 116) {
        steer(run, enemy, directionTo(enemy, target), spec.speed, dt);
      } else if (range < 146) {
        steer(run, enemy, enemy.angle + Math.PI + 0.35, spec.speed, dt);
      }
      if (target && distance(enemy, target) < 148 && enemy.wait <= 0) {
        target.hp = Math.min(target.maxHp, target.hp + (ENEMIES[target.kind].boss ? 9 : 15));
        effect(run, "link", enemy.x, enemy.y, "#a1f6a9", {toX: target.x, toY: target.y, life: 0.26});
        enemy.wait = 1.24;
      }
      break;
    }
    case "lobber":
      if (range > 315 || range < 154) steer(run, enemy, enemy.angle + (range < 154 ? Math.PI : 0), spec.speed, dt);
      if (enemy.wait <= 0) {
        hazard(run, {kind: "circle", x: p.x + p.vx * 0.11, y: p.y + p.vy * 0.11, radius: 39});
        enemy.wait = 2.14;
      }
      break;
    default:
      stepBoss(run, enemy, dt);
  }

  if (behavior !== "repair" && distance(p, enemy) < p.radius + enemy.radius - 2) hurtPlayer(run, spec.boss ? 18 : 12);
}

function stepShots(run, dt) {
  const p = run.player;
  for (const shot of run.shots) {
    const emberBird = shot.projectile === "ember-bird";
    shot.life -= dt;
    if (shot.life <= 0) {
      if (emberBird) endEmberBird(run, shot);
      if (shot.roster) endRosterShot(run, shot);
      continue;
    }
    if (emberBird) shot.age += dt;
    if (shot.roster) steerRosterShot(run, shot, dt);
    if (shot.returning) {
      shot.age += dt;
      if (shot.age > 0.31) {
        shot.angle = directionTo(shot, p);
        shot.vx = Math.cos(shot.angle) * shot.speed * 1.2;
        shot.vy = Math.sin(shot.angle) * shot.speed * 1.2;
        if (distance(shot, p) < 23) {
          shot.life = 0;
          continue;
        }
      }
    }
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (!shot.returning && (shot.x < FIELD.left || shot.x > FIELD.right || shot.y < FIELD.top || shot.y > FIELD.bottom
      || run.layout.cover.some(rect => overlaps(rect, shot.x, shot.y)))) {
      shot.life = 0;
      if (emberBird) {
        shot.x -= shot.vx * dt;
        shot.y -= shot.vy * dt;
        endEmberBird(run, shot);
      }
      if (shot.roster) {
        shot.x -= shot.vx * dt;
        shot.y -= shot.vy * dt;
        endRosterShot(run, shot);
      }
      continue;
    }
    terrainProjectile(run,shot);
    if (typeof hitRoomPropsWithShot === "function" && hitRoomPropsWithShot(run, shot)) continue;
    if (shot.enemy) {
      if (rosterShieldShot(run, shot)) shot.life = 0;
      else if (distance(shot, p) < shot.radius + p.radius) {
        hurtPlayer(run,shot.damage,{...shot.hitInfo,element:shot.terrainElement||shot.hitInfo?.element});
        shot.life = 0;
      }
      continue;
    }
    for (const enemy of run.enemies) {
      if (shot.life <= 0 || enemy.hp <= 0 || distance(shot, enemy) >= shot.radius + enemy.radius
        || ((emberBird || shot.roster) && !crewClearPath(run, shot, enemy))) continue;
      const repeat = shot.returning ? 0.29 : shot.roster?.move.rehit || Infinity;
      const age = shot.roster ? run.time : shot.age;
      const hitAt = shot.hit.get(enemy.id);
      if (hitAt !== undefined && (repeat === Infinity || age - hitAt < repeat)) continue;
      shot.hit.set(enemy.id, age ?? 0);
      const before = enemy.hp;
      if (shot.roster) strikeRosterShot(run, shot, enemy);
      else damageEnemy(run,enemy,shot.damage,shot.pierce,{x:shot.x-shot.vx*.04,y:shot.y-shot.vy*.04},
        !shot.ultimateFree,shot.weaponAction ? {...shot.weaponAction,coreAngle:shot.angle} : null);
      if (shot.coreSlow) enemy.slow=Math.max(enemy.slow,shot.coreSlow);
      if (emberBird) {
        igniteGalleryEnemy(enemy, 11, 4);
        if (shot.visuals && enemy.hp < before) castImpact(run, shot.visuals, enemy, {kind: "bolt"});
      }
      if (shot.splash) {
        effect(run, "burst", shot.x, shot.y, shot.color, {radius: shot.splash, life: 0.29});
        for (const nearby of run.enemies) {
          if (nearby !== enemy && distance(nearby, shot) <= shot.splash + nearby.radius) {
            damageEnemy(run, nearby, Math.round(shot.damage * 0.56), false, shot, !shot.ultimateFree, shot.weaponAction);
          }
        }
      }
      if (!shot.returning && !shot.pierce) shot.life = 0;
    }
  }
  run.shots = run.shots.filter(shot => shot.life > 0);
}

function stepHazards(run, dt) {
  const p = run.player;
  for (const item of run.hazards) {
    item.age += dt;
    if (item.age < item.tell || item.age > item.tell + item.duration
      || (item.mobInterval ? item.age < item.nextPulse : item.struck)) continue;
    const inLane = Math.abs(p.y - item.y) < item.width / 2 + p.radius;
    const inCross = inLane || Math.abs(p.x - item.x) < item.width / 2 + p.radius;
    const hit = item.kind === "lane" ? inLane : item.kind === "cross" ? inCross : distance(item, p) < item.radius + p.radius;
    if (hit && (!item.mobZone || mobVisible(run,item,p))) {
      item.struck = true;
      if (item.mobInterval) item.nextPulse=item.age+item.mobInterval;
      hurtPlayer(run,item.damage,{...item.hitInfo,element:item.terrainElement||item.hitInfo?.element});
    }
  }
  run.hazards = run.hazards.filter(item => item.age < item.tell + item.duration);
}

function stepDeploys(run, dt) {
  for (const item of run.deploys) {
    item.life -= dt;
    item.wait -= dt;
    item.angle += item.kind === "saw" ? dt * 13 : 0;
    if (item.life > 0 && item.wait <= 0) {
      if(item.kind==="boss-core-field"){
        stepBossCoreField(run,item);
      } else if (item.kind === "saw") {
        for (const enemy of run.enemies) {
          if (distance(item, enemy) < 78 + enemy.radius) damageEnemy(run, enemy, 15, true, item, true, item.weaponAction);
        }
        item.wait = 0.22;
      } else if (item.kind === "weapon-vortex") {
        for (const enemy of run.enemies) {
          if (enemy.hp <= 0 || distance(item, enemy) > 92 + enemy.radius) continue;
          if (!ENEMIES[enemy.kind].boss) {
            const angle = directionTo(enemy, item);
            const pull = Math.min(18, distance(enemy, item));
            slide(run, enemy, Math.cos(angle) * pull, Math.sin(angle) * pull);
          }
          damageEnemy(run, enemy, item.shot, true, item, true, null);
        }
        item.wait = 0.5;
      } else if (item.kind === "crew-shockwave") {
        stepPlungeWave(run, item);
      } else if (item.kind === "crew-field") {
        for (const enemy of run.enemies) {
          if (enemy.hp <= 0 || distance(item, enemy) > item.range + enemy.radius) continue;
          enemy.slow = Math.max(enemy.slow, 0.45);
          damageEnemy(run, enemy, item.shot, false, item, true, item.weaponAction);
        }
        item.wait = 0.43;
      } else {
        let nearest = item.range || 415;
        let target = null;
        for (const enemy of run.enemies) {
          if (enemy.hp > 0 && distance(enemy, item) < nearest) {
            target = enemy;
            nearest = distance(enemy, item);
          }
        }
        if (target) {
          item.angle = directionTo(item, target);
          bullet(run, item, item.angle, 580, item.shot || WEAPONS.drone.shot,
            {color: item.color || WEAPONS.drone.color, core: item.core, weaponAction: item.weaponAction});
          item.wait = item.kind === "crew-turret" ? 0.38 : 0.26;
        }
      }
    }
  }
  run.deploys = run.deploys.filter(item => item.life > 0);
}

function stepEffects(run, dt) {
  for (const part of run.particles) {
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    part.life -= dt;
  }
  for (const item of run.effects) item.age += dt;
  run.effects = run.effects.filter(item => item.age < item.life);
  run.particles = run.particles.filter(part => part.life > 0);
  const particleLimit=interfacePreferences.reducedEffects?140:480;
  if(run.particles.length>particleLimit)run.particles.splice(0,run.particles.length-particleLimit);
}

function stepCombat(run, input, dt) {
  if (run.mode === "passage") {
    run.time += dt;
    run.elapsed += dt;
    stepRoomPassage(run, input, dt);
    return;
  }
  const fighting = run.mode === "battle";
  if (!fighting && run.mode !== "explore") return;
  stepDamageNumbers(run,dt);
  if (fighting && stepBossScene(run,dt)) return;
  const feel=run.feel;
  feel.shake=Math.max(0,feel.shake-dt);
  if (!feel.shake) feel.shakeStrength=0;
  if (fighting && run.cleared<=0) captureCombatInputs(run,input);
  if (fighting && feel.stop>0) {
    feel.stop=Math.max(0,feel.stop-dt);
    for (const key of COMBAT_DEFERRED_KEYS) if (input[key]) feel.deferred[key]=true;
    return;
  }
  if (fighting && feel.slowmo>0) {
    feel.slowmo=Math.max(0,feel.slowmo-dt);
    dt *= clamp(feel.slowmoScale || 0.38, 0.2, 1);
  }
  if (Object.keys(feel.deferred).length) {
    input={...input,...feel.deferred};
    feel.deferred={};
  }
  run.time += dt;
  run.elapsed += dt;
  if (input.interact && (fighting || !nearbyFixture(run)) && interactTerrain(run)) input={...input,interact:false};
  if (run.cleared > 0) {
    stepPlayer(run, input, dt, false);
    stepPartner(run, dt, false);
    stepRegionalTerrain(run,dt,false);
    collectDrops(run, dt);
    stepEffects(run, dt);
    run.cleared -= dt;
    if (run.cleared <= 0) finishEncounter(run);
    return;
  }
  stepPlayer(run, input, dt, fighting);
  if (typeof stepRoomProps === "function") stepRoomProps(run, dt);
  if (run.bossScene) return;
  stepPartner(run, dt, fighting, input.partnerSkill, input.partnerBurst);
  if (run.bossScene) return;
  collectDrops(run, dt);
  if (!fighting) {
    stepRegionalTerrain(run,dt,false);
    stepEffects(run, dt);
    stepExploration(run, input);
    return;
  }
  for (const enemy of run.enemies) {
    stepElementStatus(run,enemy);
    if (run.bossScene) break;
    if (enemy.hp<=0) continue;
    stepGalleryBurn(run, enemy, dt);
    if (run.bossScene) break;
    if (enemy.hp > 0) stepEnemy(run, enemy, dt);
  }
  if (run.bossScene) return;
  stepDeploys(run, dt);
  stepShots(run, dt);
  if (run.bossScene) return;
  stepRegionalTerrain(run,dt,true);
  if (run.bossScene) return;
  stepHazards(run, dt);
  stepBossArenaEffect(run,dt);
  if (typeof stepWeeklyBossSignature === "function") stepWeeklyBossSignature(run, dt);
  if (typeof stepWorldBossSignature === "function") stepWorldBossSignature(run, dt);
  if (typeof stepFoodSystem === "function") stepFoodSystem(run, dt);
  if(run.bossScene)return;
  stepGrowthEvent(run,dt);
  stepBuildFields(run,dt);
  stepEffects(run, dt);
  run.enemies = run.enemies.filter(enemy => enemy.hp > 0);
  if (run.enemies.length === 0 && run.mode === "battle" && !run.bossScene
      && !run.hazards.some(hazard=>hazard.deathHazard)) {
    run.shots.length = 0;
    run.hazards.length = 0;
    run.deploys.length = 0;
    run.cleared = 0.57;
  }
}
