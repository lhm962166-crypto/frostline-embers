"use strict";

// Swept line against the room boundaries and expanded obstacle rectangles.
// A positive margin reserves space for a moving creature's collision circle.
function mobRayDistance(run, origin, angle, limit, margin = 0) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let reach = limit;
  if (Math.abs(dx) > .00001) reach = Math.min(reach,
    ((dx > 0 ? FIELD.right - margin : FIELD.left + margin) - origin.x) / dx);
  if (Math.abs(dy) > .00001) reach = Math.min(reach,
    ((dy > 0 ? FIELD.bottom - margin : FIELD.top + margin) - origin.y) / dy);
  for (const rect of run.layout.cover) {
    let near = -Infinity, far = Infinity;
    for (const [position, direction, low, high] of [
      [origin.x, dx, rect.x - margin, rect.x + rect.w + margin],
      [origin.y, dy, rect.y - margin, rect.y + rect.h + margin]
    ]) {
      if (Math.abs(direction) < .00001) {
        if (position <= low || position >= high) { near = Infinity; break; }
      } else {
        const first = (low - position) / direction, second = (high - position) / direction;
        near = Math.max(near, Math.min(first, second));
        far = Math.min(far, Math.max(first, second));
      }
    }
    if (near <= far && far > .001 && near < reach) reach = Math.max(0, near - 1);
  }
  return Math.max(0, reach);
}

function mobPoint(origin, angle, length) {
  return {x:origin.x + Math.cos(angle) * length, y:origin.y + Math.sin(angle) * length};
}

function mobVisible(run, from, to, margin = 0) {
  const length = distance(from, to);
  return length < 1 || mobRayDistance(run, from, directionTo(from,to), length, margin) >= length - .05;
}

// Visibility graph over the corners of the painted obstacles; it also works
// in the older procedural rooms because both use the same collision rectangles.
function mobRoute(run, enemy, target) {
  const r = enemy.radius + 5;
  const finish = findOpenPoint(run, target.x, target.y, enemy.radius + 1);
  const nodes = [{x:enemy.x,y:enemy.y}, finish];
  for (const rect of run.layout.cover) {
    for (const x of [rect.x-r,rect.x+rect.w+r]) {
      for (const y of [rect.y-r,rect.y+rect.h+r]) {
        if (openAt(run,x,y,enemy.radius+1)) nodes.push({x,y});
      }
    }
  }
  const cost = nodes.map(() => Infinity);
  const previous = nodes.map(() => -1);
  const visited = new Set();
  cost[0] = 0;
  while (!visited.has(1)) {
    let current = -1;
    for (let i=0; i<nodes.length; i++) {
      if (!visited.has(i) && (current === -1 || cost[i] < cost[current])) current = i;
    }
    if (current === -1 || !Number.isFinite(cost[current])) return [];
    if (current === 1) break;
    visited.add(current);
    for (let next=1; next<nodes.length; next++) {
      if (next === current || visited.has(next)) continue;
      const length = cost[current] + distance(nodes[current],nodes[next]);
      if (length < cost[next] && mobVisible(run,nodes[current],nodes[next],enemy.radius)) {
        cost[next] = length;
        previous[next] = current;
      }
    }
  }
  const waypoints = [];
  for (let i=1; i>0; i=previous[i]) waypoints.unshift(nodes[i]);
  return waypoints;
}

function moveMobToward(run, enemy, target, speed, dt) {
  const finish = findOpenPoint(run,target.x,target.y,enemy.radius+1);
  let waypoint = finish;
  if (!mobVisible(run,enemy,finish,enemy.radius)) {
    if (!enemy.mobRoute || run.time >= enemy.mobRouteUntil || distance(enemy.mobRouteGoal,finish)>75) {
      enemy.mobRoute = mobRoute(run,enemy,finish);
      enemy.mobRouteGoal = finish;
      enemy.mobRouteUntil = run.time + .55 + (enemy.id % 5) * .035;
    }
    while (enemy.mobRoute.length && distance(enemy,enemy.mobRoute[0]) < 7) enemy.mobRoute.shift();
    waypoint = enemy.mobRoute[0] || finish;
  } else enemy.mobRoute = null;
  const travel = Math.min(distance(enemy,waypoint),speed*dt);
  const angle = directionTo(enemy,waypoint);
  if (travel > .1) steer(run,enemy,angle,travel/dt,dt);
}

function mobSeparate(run, enemy, dt) {
  for (const other of run.enemies) {
    if (other === enemy || other.hp <= 0) continue;
    const gap = distance(enemy,other);
    const overlap = enemy.radius + other.radius + 5 - gap;
    if (overlap <= 0) continue;
    const angle = gap < .01 ? enemy.id * 2.4 : directionTo(other,enemy);
    const travel = Math.min(overlap,60*dt);
    slide(run,enemy,Math.cos(angle)*travel,Math.sin(angle)*travel);
  }
}

function mobHealingTarget(run, enemy) {
  return run.enemies.filter(other => other !== enemy && other.hp > 0 && other.hp < other.maxHp - 7
    && ENEMIES[other.kind].style?.role !== "support")
    .sort((a,b) => distance(enemy,a)-distance(enemy,b))[0];
}

function mobAttackGeometry(run, enemy, target, style) {
  const origin = {x:enemy.x,y:enemy.y};
  const angle = directionTo(enemy,target);
  const move = {style, origin, angle, phase:"windup", left:style.windup,
    duration:style.windup, targetId:target.id,label:style.label||bossAttackLabel(style)};
  switch (style.shape) {
    case "target":
    case "zone":
      move.point = {x:clamp(target.x + (target.vx || 0)*.12,FIELD.left+8,FIELD.right-8),
        y:clamp(target.y + (target.vy || 0)*.12,FIELD.top+8,FIELD.bottom-8)};
      break;
    case "jump":
      move.length = Math.min(distance(enemy,target),mobRayDistance(run,enemy,angle,style.range,enemy.radius+1));
      move.point = mobPoint(origin,angle,move.length);
      break;
    case "rush":
      move.plannedLength=style.wallBreak?style.range:Math.min(style.range,distance(enemy,target)+45);
      move.length = mobRayDistance(run,enemy,angle,move.plannedLength,enemy.radius+1);
      move.point = mobPoint(origin,angle,move.length);
      move.crashPoint=bossCrashPoint(run,enemy,move);
      break;
    case "beam":
      move.length = mobRayDistance(run,enemy,angle,style.range);
      move.point = mobPoint(origin,angle,move.length);
      break;
    case "shots":
    case "ring":
      move.angles = Array.from({length:style.count},(_,i) => style.shape === "ring"
        ? angle + i*TAU/style.count : angle+(i-(style.count-1)/2)*style.spread);
      move.rays = move.angles.map(a => mobPoint(origin,a,mobRayDistance(run,origin,a,style.range)));
      break;
    case "heal":
      move.point = {x:target.x,y:target.y};
      break;
    case "summon": {
      const spec=ENEMIES[enemy.kind];
      const pool=REGION_MONSTER_POOLS[spec.regionIds[0]].filter(id=>ENEMIES[id].hp<85);
      move.summonKind=pool[(enemy.id+(enemy.mobSummons||0))%pool.length];
      if (move.summonKind) {
        const point=mobPoint(enemy,angle+1.8,enemy.radius+55), radius=ENEMIES[move.summonKind].radius+3;
        move.point=findOpenPoint(run,point.x,point.y,radius,(x,y)=>
          distance(run.player,{x,y})>85&&run.enemies.every(e=>distance(e,{x,y})>e.radius+radius+4));
      } else move.point=origin;
      break;
    }
    default:
      move.point = origin;
  }
  return move;
}

function mobAudioDetails(enemy,style,point=enemy) {
  const spec=ENEMIES[enemy.kind];
  const element={fire:"fire",ice:"ice",frost:"ice",water:"water",lightning:"lightning",root:"grass",wind:"wind",meteor:"stone"}[style.cue]||enemyAura(enemy);
  return {point,actor:enemy.id,body:spec.body,boss:spec.boss,shape:style.shape,element,cue:style.cue,windup:style.windup};
}

function mobHitDetails(enemy,style,origin=enemy) {
  return {...bossHitInfo(enemy,style),element:mobAudioDetails(enemy,style).element,
    sourceX:origin.x,sourceY:origin.y};
}
function mobBeginAttack(run, enemy, target, style) {
  const move = mobAttackGeometry(run,enemy,target,style);
  if ((style.shape === "rush" || style.shape === "jump") && move.length < 20) return false;
  move.chain = [...(style.follow || [])];
  enemy.angle = move.angle;
  enemy.mobAttack = move;
  enemy.mobIntent="windup";
  sound(run,"enemy-ready",mobAudioDetails(enemy,style));
  return true;
}

function mobInSector(move, point) {
  const gap = distance(move.origin,point);
  if (gap > move.style.range + point.radius) return false;
  if (gap <= point.radius) return true;
  const offset = Math.atan2(Math.sin(directionTo(move.origin,point)-move.angle),
    Math.cos(directionTo(move.origin,point)-move.angle));
  return Math.abs(offset) <= move.style.spread + Math.asin(Math.min(1,point.radius/gap));
}

function mobLineHit(move, point, width) {
  const dx = point.x-move.origin.x, dy = point.y-move.origin.y;
  const along = dx*Math.cos(move.angle)+dy*Math.sin(move.angle);
  const across = Math.abs(-dx*Math.sin(move.angle)+dy*Math.cos(move.angle));
  return along >= -point.radius && along <= move.length+point.radius && across <= width+point.radius;
}

function mobRecovery(enemy, move, interrupted = false) {
  move.interrupted=interrupted;
  if (!interrupted && move.chain?.length) {
    move.phase = "link";
    move.duration = move.left = Math.max(.14,move.style.recovery * (enemy.mobForm ? .74 : .86));
    return;
  }
  move.phase = "recover";
  const formRecovery = enemy.mobForm ? .76 : .90;
  move.duration = move.left = move.style.recovery * formRecovery;
  enemy.mobIntent="recover";
  const spec = ENEMIES[enemy.kind];
  const bossMult = spec.boss ? ((enemy.bossPhase || 1) >= 3 ? .56 : (enemy.bossPhase || 1) === 2 ? .68 : .82) : 1;
  const delayMult = (enemy.mobForm === "fury" ? .62
    : enemy.mobForm === "overdrive" ? .66
    : enemy.mobForm ? .74 : .86) * bossMult;
  enemy.wait = move.duration + move.style.delay * delayMult + (enemy.id%3)*.05;
}

function mobDirectImpact(run, enemy, move) {
  const p = run.player, style = move.style, spec = ENEMIES[enemy.kind];
  const impactOrigin=["target","circle","jump","zone"].includes(style.shape)?move.point:move.origin;
  const info=mobHitDetails(enemy,style,impactOrigin);
  let hit = false;
  switch (style.shape) {
    case "sector":
      hit = mobInSector(move,p) && mobVisible(run,move.origin,p);
      break;
    case "circle":
    case "target":
    case "jump":
      hit = distance(move.point,p) < style.radius+p.radius
        && mobVisible(run,move.point,p);
      break;
    case "beam":
      hit = mobLineHit(move,p,style.width) && mobVisible(run,move.origin,p);
      break;
    case "zone":
      hazard(run,{...move.point,kind:"circle",radius:style.radius,tell:.10,
        duration:style.zoneTime,damage:style.damage,color:spec.color,mobInterval:.78,
        nextPulse:0,source:enemy.id,mobZone:true,hitInfo:info});
      break;
    case "summon": {
      const id=move.summonKind,spawn=move.point;
      if ((enemy.mobSummons||0)<2&&run.enemies.filter(e=>e.hp>0).length<4&&id&&
        openAt(run,spawn.x,spawn.y,ENEMIES[id].radius+3)&&distance(p,spawn)>p.radius+ENEMIES[id].radius+7) {
        spawnEnemy(run,id,spawn.x,spawn.y);
        run.enemies.at(-1).summonedBy=enemy.id;
        enemy.mobSummons=(enemy.mobSummons||0)+1;
        sparks(run,spawn.x,spawn.y,spec.color,15);
        effect(run,"mob-impact",spawn.x,spawn.y,"#b7eeb3",{move:{...move,style:{...style,shape:"circle",radius:30}},life:.4,radius:30});
      }
      break;
    }
    case "shots":
    case "ring": {
      const powered = Boolean(enemy.mobForm || enemy.elite || (spec.boss && (enemy.bossPhase || 1) >= 2));
      const p3 = Boolean(spec.boss && (enemy.bossPhase || 1) >= 3);
      for (const angle of move.angles) {
        const end = mobRayDistance(run,enemy,angle,style.range);
        if (end > enemy.radius+3) bullet(run,enemy,angle,style.speed,style.damage,{
          enemy:true, life:(style.range-enemy.radius-3)/style.speed, radius:style.cue==="arrow"?4.5:6.5,
          color:spec.color, mobShot:style.cue,hitInfo:info,terrainElement:mobAudioDetails(enemy,style).element
        });
      }
      // Soul Knight-style layered second wave for powered/elite/Phase-2+ enemies.
      if (powered && style.shape === "ring") {
        const halfStep = TAU / Math.max(6, move.angles.length * 2);
        const waveCount = p3 ? 2 : 1;
        for (let w = 1; w <= waveCount; w++) {
          for (const angle of move.angles) {
            const a2 = angle + halfStep * w;
            const spd2 = style.speed * (1 - w * .16);
            bullet(run, enemy, a2, spd2, Math.max(6, Math.round(style.damage * .85)), {
              enemy: true, life: (style.range - enemy.radius - 3) / spd2, radius: 5.5,
              color: w === 2 ? "#ffe296" : spec.color, mobShot: style.cue, hitInfo: info,
              terrainElement: mobAudioDetails(enemy, style).element
            });
          }
        }
      } else if (powered && style.shape === "shots" && move.angles.length <= 5) {
        for (const offset of [-.22, .22]) {
          const a2 = move.angle + offset;
          const spd2 = style.speed * .84;
          bullet(run, enemy, a2, spd2, Math.max(6, Math.round(style.damage * .85)), {
            enemy: true, life: (style.range - enemy.radius - 3) / spd2, radius: 5.5,
            color: spec.color, mobShot: style.cue, hitInfo: info,
            terrainElement: mobAudioDetails(enemy, style).element
          });
        }
      }
      break;
    }
    case "heal": {
      const ally = run.enemies.find(other => other.id === move.targetId && other.hp > 0);
      if (ally && distance(enemy,ally) <= style.range && mobVisible(run,enemy,ally)) {
        const amount=ENEMIES[ally.kind].boss ? 10 :
          Math.max(style.amount,Math.min(30,Math.round(ally.maxHp*.09)));
        ally.hp = Math.min(ally.maxHp,ally.hp+amount);
        effect(run,"link",enemy.x,enemy.y,"#a2f5a3",{toX:ally.x,toY:ally.y,life:.34});
        sparks(run,ally.x,ally.y,"#a2f5a3",7);
      }
      break;
    }
  }
  if (style.shape==="beam") {
    terrainLineStrike(run,move.origin,move.point,mobAudioDetails(enemy,style).element,"enemy");
    if (enemy.mobForm || spec.boss) {
      const sprays = spec.boss ? 6 : 4;
      for (let i = 0; i < sprays; i++) {
        const a = move.angle + (i % 2 ? 1 : -1) * (.28 + (i >> 1) * .18);
        bullet(run, enemy, a, 210 + i * 18, Math.max(6, Math.round(style.damage * .55)), {
          enemy: true, life: .85, radius: 5, color: spec.color, mobShot: style.cue, hitInfo: info,
          terrainElement: mobAudioDetails(enemy, style).element
        });
      }
    }
  }
  if (["circle","target","jump","zone"].includes(style.shape)) {
    terrainAreaStrike(run,move.point,style.radius,mobAudioDetails(enemy,style).element,"enemy");
    // Radial bullet shockwave on heavy slam/meteor/dive impacts for Bosses & Phase-2+ mobs.
    if ((spec.boss || enemy.mobForm || enemy.elite) && ["stomp","meteor","dive","jump","ice","fire","lightning"].includes(style.cue)) {
      const burstCount = spec.boss ? ((enemy.bossPhase || 1) >= 3 ? 10 : 8) : 6;
      const spd = spec.boss ? 215 : 185;
      for (let i = 0; i < burstCount; i++) {
        const a = move.angle + i * TAU / burstCount;
        bullet(run, move.point, a, spd, Math.max(6, Math.round(style.damage * .55)), {
          enemy: true, life: .95, radius: 5.5, color: spec.color, mobShot: style.cue, hitInfo: info,
          terrainElement: mobAudioDetails(enemy, style).element
        });
      }
    }
  }
  if (["sector","circle","target","jump","beam","zone"].includes(style.shape)) {
    sound(run,"enemy-impact",mobAudioDetails(enemy,style,move.point||move.origin));
    const heavyMobMove = ["stomp","meteor","cleave","dive","beam","lightning"].includes(style.cue);
    if (heavyMobMove && (spec.boss || enemy.elite || enemy.mobForm || ["heavy","machine","beast"].includes(spec.body))) {
      run.feel.shake = Math.max(run.feel.shake || 0, spec.boss ? .18 : .11);
      run.feel.shakeStrength = Math.max(run.feel.shakeStrength || 0, spec.boss ? 3.8 : 2.1);
      sparks(run, (move.point || move.origin).x, (move.point || move.origin).y, spec.color, spec.boss ? 14 : 7);
    }
  }
  if (hit) hurtPlayer(run,style.damage,info);
  if (style.shape !== "heal") effect(run,"mob-impact",move.origin.x,move.origin.y,spec.color,
    {move:{...move},life:style.shape==="beam"?.26:.31,radius:style.radius||style.range});
}

function stepMobAttack(run, enemy, dt) {
  const move = enemy.mobAttack, style = move.style;
  if (move.phase === "windup" && distance(enemy,move.origin)>6) {
    mobRecovery(enemy,move,true);
    return;
  }
  move.left -= dt;
  if (move.phase === "link") {
    if (move.left > 0) return;
    const next = MONSTER_ATTACKS[move.chain.shift()];
    const target = rosterLure(run,enemy) || run.player;
    if (next && distance(enemy,target)<=next.range+target.radius && bossCanAim(run,enemy,target,next)
        && mobBeginAttack(run,enemy,target,next)) {
      enemy.mobAttack.chain.push(...move.chain);
    } else mobRecovery(enemy,move,true);
    return;
  }
  if (move.phase === "recover") {
    if (move.left <= 0) enemy.mobAttack = null;
    return;
  }
  if (move.phase === "windup") {
    if (move.left > 0) return;
    sound(run,"enemy-release",mobAudioDetails(enemy,style));
    if (style.shape === "spin") {
      move.phase = "active";
      move.duration = move.left = style.activeTime;
      move.nextPulse=0;
    } else if (style.shape === "rush" || style.shape === "jump") {
      move.phase = "active";
      move.duration = move.left = Math.max(.18,move.length/style.speed);
      move.traveled = 0;
    } else {
      mobDirectImpact(run,enemy,move);
      mobRecovery(enemy,move);
    }
    return;
  }
  if (style.shape === "spin") {
    const p=run.player;
    moveMobToward(run,enemy,p,style.speed,dt);
    enemy.angle+=dt*9;
    move.nextPulse-=dt;
    if (move.nextPulse<=0) {
      move.nextPulse=.52;
      sound(run,"enemy-impact",mobAudioDetails(enemy,style));
      if (distance(enemy,p)<style.radius+p.radius && mobVisible(run,enemy,p)) hurtPlayer(run,style.damage,mobHitDetails(enemy,style));
      effect(run,"mob-impact",enemy.x,enemy.y,ENEMIES[enemy.kind].color,{
        move:{...move,point:{x:enemy.x,y:enemy.y}},life:.27,radius:style.radius});
    }
    if (move.left<=0) mobRecovery(enemy,move);
    return;
  }
  const remaining = move.length-move.traveled;
  const expected = mobPoint(move.origin,move.angle,move.traveled);
  if (distance(enemy,expected)>8) {
    mobRecovery(enemy,move,true);
    return;
  }
  const travel = Math.min(remaining,move.length*dt/move.duration);
  const old = {x:enemy.x,y:enemy.y};
  slide(run,enemy,Math.cos(move.angle)*travel,Math.sin(move.angle)*travel);
  move.traveled += travel;
  const p = run.player;
  if (style.shape === "rush" && !move.hit && distance(enemy,p) < enemy.radius+p.radius+2
    && mobVisible(run,enemy,p)) {
    move.hit = true;
    hurtPlayer(run,style.damage,mobHitDetails(enemy,style));
    effect(run,"mob-impact",enemy.x,enemy.y,ENEMIES[enemy.kind].color,{
      move:{...move,point:{x:enemy.x,y:enemy.y}},life:.25,radius:enemy.radius+10
    });
    sound(run,"enemy-impact",mobAudioDetails(enemy,style));
  }
  if (move.left <= 0 || remaining <= travel || distance(enemy,old)<travel*.35) {
    if (bossWallBreak(run,enemy,move)) return;
    if (style.shape === "jump") {
      move.point = {x:enemy.x,y:enemy.y};
      mobDirectImpact(run,enemy,move);
    }
    mobRecovery(enemy,move);
  }
}

const MOB_WARDS = {
  wood:{ratio:.26,color:"#c6a574",weak:"火"},
  ice:{ratio:.30,color:"#b7eaff",weak:"火"},
  fire:{ratio:.34,color:"#ff9971",weak:"水"},
  rock:{ratio:.25,color:"#edcc83",weak:"岩"},
  construct:{ratio:.20,color:"#b7dcff",weak:"雷"},
  cocoon:{ratio:.22,color:"#bbef87",weak:"火",low:true}
};

const MOB_FORM_META = {
  fury: {label:"狂暴", color:"#ff6542", speed:1.22, windup:.84, damage:1.12},
  phantom: {label:"迅影", color:"#6ef2ff", speed:1.24, windup:.86, damage:1.06},
  overcharge: {label:"过载", color:"#c78bff", speed:1.10, windup:.82, damage:1.10},
  overdrive: {label:"超载", color:"#ffbe4f", speed:1.12, windup:.86, damage:1.10},
  armored: {label:"武装", color:"#ffd57a", speed:1.08, windup:.92, damage:1.14}
};

function mobTargetForm(spec) {
  if (spec.state === "fury") return "fury";
  if (spec.state === "nimble") return "phantom";
  if (spec.state === "chant") return "overcharge";
  if (spec.state === "construct") return "overdrive";
  if (["rock","wood","ice","fire"].includes(spec.state)) return "armored";
  return "fury";
}

function initializeRegionalMob(enemy,spec) {
  const ward=MOB_WARDS[spec.state];
  enemy.mobWardMax=ward ? Math.round(enemy.maxHp*ward.ratio) : 0;
  enemy.mobWard=ward && !ward.low ? enemy.mobWardMax : 0;
  enemy.mobFury=false;
  enemy.mobForm=null;
  enemy.mobFormFlash=0;
  enemy.mobDash=null;
  enemy.mobDashCd=1.6 + (enemy.id % 4) * .45;
  enemy.mobStrafeSign=enemy.id % 2 ? 1 : -1;
  enemy.mobStrafeSwap=1.4 + (enemy.id % 3) * .5;
  enemy.mobTrail=[];
  enemy.mobAttackIndex=enemy.id%Math.max(1,spec.moves?.length || 1);
  enemy.mobStagger=0;
  enemy.mobIntent="idle";
}

function regionalMobDamage(run,enemy,damage,armorPiercing,element) {
  damage*=enemyExposure(enemy,run.time);
  if (!enemy.mobWard) return damage;
  const spec=ENEMIES[enemy.kind],ward=MOB_WARDS[spec.state];
  const multiplier=armorPiercing || normalizeElement(element)===normalizeElement(ward.weak) ? 1.75 : 1;
  enemy.mobWard=Math.max(0,enemy.mobWard-damage*multiplier);
  if (!enemy.mobWard) {
    enemy.mobStagger=spec.boss?1.1:1.35;
    enemy.mobAttack=null;
    enemy.mobDash=null;
    enemy.wait=Math.max(enemy.wait,enemy.mobStagger);
    effect(run,"burst",enemy.x,enemy.y,ward.color,{radius:enemy.radius+25,life:.45});
    sparks(run,enemy.x,enemy.y,ward.color,18);
  }
  return damage*.42;
}

function enterMobSecondForm(run,enemy,spec,formId) {
  const meta=MOB_FORM_META[formId] || MOB_FORM_META.fury;
  enemy.mobForm=formId;
  enemy.mobFury=formId==="fury";
  enemy.mobFormFlash=.58;
  enemy.wait=Math.min(enemy.wait,.35);
  effect(run,"burst",enemy.x,enemy.y,meta.color,{radius:enemy.radius+34,life:.52});
  sparks(run,enemy.x,enemy.y,meta.color,16);
  if (formId==="armored" && enemy.mobWardMax>0 && enemy.mobWard<=0) {
    enemy.mobWard=Math.round(enemy.mobWardMax*.55);
  }
  if (formId==="overcharge" && distance(enemy,run.player)<115) {
    effect(run,"burst",enemy.x,enemy.y,spec.color,{radius:88,life:.42});
  }
}

function updateMobState(run,enemy,spec,dt) {
  if (enemy.mobFormFlash>0) enemy.mobFormFlash=Math.max(0,enemy.mobFormFlash-dt);
  if (enemy.mobDashCd>0) enemy.mobDashCd=Math.max(0,enemy.mobDashCd-dt);
  if (enemy.bossDashCd>0) enemy.bossDashCd=Math.max(0,enemy.bossDashCd-dt);
  const threshold = enemy.elite ? .58 : .45;
  if (!spec.boss && !enemy.mobForm && spec.state!=="cocoon" && enemy.hp<=enemy.maxHp*threshold) {
    enterMobSecondForm(run,enemy,spec,mobTargetForm(spec));
  }
  if (spec.state==="cocoon" && !enemy.mobCocoon && enemy.hp<enemy.maxHp*.48) {
    enemy.mobCocoon=true;
    enemy.mobWard=enemy.mobWardMax;
    enemy.mobCocoonTime=2.8;
    enemy.mobAttack=null;
    enemy.mobDash=null;
  }
  if (enemy.mobCocoonTime>0) {
    enemy.mobCocoonTime-=dt;
    if (!enemy.mobWard) {
      enemy.mobCocoonTime=0;
      if (!enemy.mobForm) enterMobSecondForm(run,enemy,spec,"fury");
    } else if (enemy.mobCocoonTime<=0) {
      enemy.hp=Math.min(enemy.maxHp,enemy.hp+Math.round(enemy.maxHp*.13));
      enemy.mobWard=0;
      sparks(run,enemy.x,enemy.y,"#bbef87",14);
      if (!enemy.mobForm) enterMobSecondForm(run,enemy,spec,"fury");
    } else return false;
  }
  if (enemy.mobStagger>0) {
    enemy.mobStagger=Math.max(0,enemy.mobStagger-dt);
    return false;
  }
  return true;
}

function mobStyle(spec,id,enemy) {
  const style=id===spec.attack ? spec.style : MONSTER_ATTACKS[id];
  if (!spec.boss) {
    const meta = enemy.mobForm ? MOB_FORM_META[enemy.mobForm] : null;
    if (!meta) return style;
    return {...style, windup:Math.max(.32, style.windup * meta.windup), damage:Math.round(style.damage * meta.damage)};
  }
  const phase=enemy.bossPhase||1;
  return {...style,label:bossAttackLabel(style),windup:Math.max(.45,style.windup*(phase===3?.87:phase===2?.94:1)),
    damage:style.damage*(phase===3?1.13:phase===2?1.06:1)};
}

function mobCanCommit(run,enemy,style) {
  if(ENEMIES[enemy.kind].boss||["heal","summon"].includes(style.shape))return true;
  const closeShapes=["sector","circle","rush","jump","spin"];
  const close=closeShapes.includes(style.shape);
  const limit=close?4:5;
  const threats=run.enemies.filter(other=>other!==enemy&&other.hp>0&&!ENEMIES[other.kind].boss&&
    ["windup","active","link"].includes(other.mobAttack?.phase)&&
    !["heal","summon"].includes(other.mobAttack.style.shape)&&
    closeShapes.includes(other.mobAttack.style.shape)===close);
  return threats.length<limit;
}

function selectMobMove(run,enemy,target,spec) {
  // Save the last move of a leader's repertoire for the second phase.
  const ids=bossRepertoire(spec,enemy);
  // Rotate through feasible moves, with healing reserved for visible wounded allies.
  for (let offset=0;offset<ids.length;offset++) {
    const index=(enemy.mobAttackIndex+offset)%ids.length;
    const id=ids[index],style=mobStyle(spec,id,enemy);
    const goal=style.shape==="heal"?mobHealingTarget(run,enemy):target;
    if (!goal || (style.shape==="summon" && (enemy.mobSummons||0)>=2)) continue;
    const reach=style.shape==="circle"?style.radius+8:style.range;
    const gap=distance(enemy,goal);
    if (gap>reach || !bossCanAim(run,enemy,goal,style)) continue;
    if (["rush","jump"].includes(style.shape) && gap<22) continue;
    if (!mobCanCommit(run,enemy,style)) continue;
    if (mobBeginAttack(run,enemy,goal,style)) {
      enemy.mobAttackIndex=(index+1)%ids.length;
      return true;
    }
  }
  return false;
}

function startMobDash(run, enemy, angle, speed, duration) {
  const reach = mobRayDistance(run, enemy, angle, speed * duration, enemy.radius + 2);
  if (reach < 28) return false;
  enemy.mobDash = {angle, speed: Math.min(speed, reach / duration), left: duration, duration};
  enemy.mobDashCd = (enemy.mobForm === "phantom" ? 1.7 : enemy.mobForm ? 2.3 : 3.2) + (enemy.id % 3) * .35;
  enemy.angle = angle;
  enemy.mobIntent = "dash";
  return true;
}

function stepRegionalMob(run, enemy, target, dt) {
  const spec = ENEMIES[enemy.kind];
  const previous = {x:enemy.x,y:enemy.y};
  if (enemy.mobTrail?.length) {
    for (let i = enemy.mobTrail.length - 1; i >= 0; i--) {
      enemy.mobTrail[i].life -= dt;
      if (enemy.mobTrail[i].life <= 0) enemy.mobTrail.splice(i, 1);
    }
  }
  if(spec.boss&&stepBossMechanic(run,enemy))return;
  if (!updateMobState(run,enemy,spec,dt)) {
    enemy.mobWalking=false;
    enemy.mobDash=null;
    enemy.mobIntent=enemy.mobCocoonTime>0?"cocoon":"stagger";
    return;
  }
  if (enemy.mobDash) {
    const d = enemy.mobDash;
    d.left -= dt;
    slide(run, enemy, Math.cos(d.angle) * d.speed * dt, Math.sin(d.angle) * d.speed * dt);
    enemy.mobIntent = "dash";
    if (!enemy.mobTrail) enemy.mobTrail = [];
    if (enemy.mobTrail.length < 4) enemy.mobTrail.push({x: previous.x, y: previous.y, life: .16, max: .16});
    if (d.left <= 0) enemy.mobDash = null;
  } else if (enemy.mobAttack) {
    stepMobAttack(run,enemy,dt);
    enemy.mobIntent=enemy.mobAttack?.phase||"idle";
    if (enemy.mobAttack?.phase === "active" && ["rush","jump","spin"].includes(enemy.mobAttack.style.shape)) {
      if (!enemy.mobTrail) enemy.mobTrail = [];
      if (enemy.mobTrail.length < 4 && distance(enemy, previous) > dt * 95) {
        enemy.mobTrail.push({x: previous.x, y: previous.y, life: .18, max: .18});
      }
    }
  } else if(enemy.mobFlinchUntil>run.time) {
    enemy.mobWalking=false;enemy.mobIntent="flinch";return;
  }
  else {
    let style = spec.style, goal = target;
    const range = distance(enemy,target);
    if (style.role === "support") {
      const ally = mobHealingTarget(run,enemy);
      if (ally) goal = ally;
      else style = MONSTER_ATTACKS[spec.moves?.find(id=>MONSTER_ATTACKS[id].shape!=="heal") || "bolt"];
    }
    const goalRange = distance(enemy,goal);
    const targetAngle = directionTo(enemy,goal);
    const delta = Math.atan2(Math.sin(targetAngle-enemy.angle),Math.cos(targetAngle-enemy.angle));
    enemy.angle += clamp(delta,-8.5*dt,8.5*dt);
    const reach = style.shape==="circle" ? style.radius+8 : style.range;
    const sees = mobVisible(run,enemy,goal);
    const guardNear = style.role==="guard" || style.role==="front";
    const formSpeed = enemy.mobForm ? (MOB_FORM_META[enemy.mobForm]?.speed || 1) : 1;
    const speed=spec.speed*formSpeed*(onIce(run,enemy)&&!spec.boss ? .78 : 1);
    enemy.mobStrafeSwap = (enemy.mobStrafeSwap || 1.6) - dt;
    if (enemy.mobStrafeSwap <= 0) {
      enemy.mobStrafeSign = -(enemy.mobStrafeSign || 1);
      enemy.mobStrafeSwap = 1.3 + (enemy.id % 4) * .35;
    }
    if (enemy.wait<=0 && selectMobMove(run,enemy,target,spec)) {
      enemy.mobRoute = null;
    } else {
      // Tactical sidestep / backstep / lunge dashes so monsters & bosses feel agile and threatening.
      let dashed = false;
      if (spec.boss && typeof tryBossTacticalDash === "function") {
        dashed = tryBossTacticalDash(run, enemy, target, spec, speed, sees);
      } else if (!spec.boss && enemy.mobDashCd <= 0 && sees) {
        if ((spec.state === "nimble" || enemy.mobForm === "phantom" || (enemy.elite && enemy.mobForm === "fury"))
          && range > 58 && range < 210) {
          const flankAngle = targetAngle + (enemy.mobStrafeSign || 1) * .78;
          dashed = startMobDash(run, enemy, flankAngle, speed * 2.9, .21);
        } else if ((spec.state === "chant" || enemy.mobForm === "overcharge") && range < 78) {
          const awayAngle = directionTo(target, enemy) + (enemy.mobStrafeSign || 1) * .45;
          dashed = startMobDash(run, enemy, awayAngle, speed * 2.5, .20);
        }
      }
      if (!dashed) {
        if (goalRange > reach * .84 || !sees) {
          enemy.mobIntent = "approach";
          moveMobToward(run, enemy, goal, speed, dt);
        } else if (!guardNear && style.role !== "flank" && range < Math.min(130, reach * .54)) {
          enemy.mobIntent = "retreat";
          const retreat = mobPoint(enemy, directionTo(target, enemy) + (enemy.mobStrafeSign || 1) * .36, 86);
          moveMobToward(run, enemy, retreat, speed * .84, dt);
        } else if (guardNear && range > Math.max(46, enemy.radius + target.radius + 18)) {
          // Guard/front mobs stalk forward at an angle instead of freezing in place.
          enemy.mobIntent = "guard";
          const marchAngle = targetAngle + (enemy.mobStrafeSign || 1) * .58;
          moveMobToward(run, enemy, mobPoint(enemy, marchAngle, 72), speed * .68, dt);
        } else {
          // Active circle-strafe / predatory stalking while waiting for next attack slot.
          enemy.mobIntent = style.role === "support" ? "support" : "flank";
          const orbitAngle = targetAngle + (enemy.mobStrafeSign || 1) * 1.24;
          const strafeRate = (spec.state === "nimble" || enemy.mobForm === "phantom") ? .96 : .72;
          moveMobToward(run, enemy, mobPoint(enemy, orbitAngle, 88), speed * strafeRate, dt);
        }
      }
      mobSeparate(run,enemy,dt);
    }
  }
  const moved = distance(enemy,previous);
  enemy.mobWalking = moved > dt*8;
  if(enemy.mobWalking)enemy.mobMoveAngle=directionTo(previous,enemy);
  enemy.mobStride = (enemy.mobStride || 0) + moved*.19;
}
