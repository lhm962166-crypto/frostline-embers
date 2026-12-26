"use strict";

const PASSAGE_LENGTH = 288;
const PASSAGE_HALF_WIDTH = 58;
const PASSAGE_SPEED = 238;
const PASSAGE_FAST_SPEED = 345;

function safeTraversedRoom(room) {
  return room.seen && (room.cleared || room.type==="entry" || room.type==="shop");
}


function roomExitDistance(direction) {
  const gate = ROOM_DIRECTIONS[direction];
  if (gate.dx > 0) return FIELD.width - gate.x;
  if (gate.dx < 0) return gate.x;
  if (gate.dy > 0) return FIELD.height - gate.y;
  return gate.y;
}

function exitDescriptors(run, room = run.room, areaIndex = run.areaIndex) {
  if (!room) return [];
  const exits=Object.entries(room.links).filter(([,destination])=>!destination.hidden||destination.revealed)
    .map(([direction,destination])=>{
      const name=destination.name.split(" · ").at(-1);
      const label=destination.hidden?"秘密房":destination.type==="shop"?"补给站":
        destination.type==="cache"?"宝箱房":destination.type==="event"?"奇遇 · "+GROWTH_EVENTS[destination.eventType]?.name:
        destination.type==="elite"?"险 · "+name:destination.type==="boss"?"首领 · "+name:destination.name;
      const blocked=destination.branchParentKey===room.key&&!room.claimed&&
        ["elite","cache","event"].includes(room.type)&&!destination.hidden;
      return {direction,destination,label:areaIndex===run.areaIndex&&quickBranchLocked(run,destination)?"奖励已锁 · "+label:label,regionExit:false,blocked};
    });
  if (room.type === "boss" && room.cleared && room.claimed) {
    const next = run.route[areaIndex + 1];
    exits.push({direction: "north", destination: null, regionExit: true,
      label: next ? `前往${AREAS[next].name}` : "完成旅程"});
  }
  return exits;
}

function beginRoomPassage(run, exit) {
  if (run.mode !== "explore" || run.passage || exit.blocked) return false;
  checkpointAdventure(run,true);
  const {direction, regionExit} = exit;
  const gate = ROOM_DIRECTIONS[direction];
  const regionRandomState=run.randomState;
  let targetIndex = run.areaIndex;
  let targetDistrict = run.district;
  let targetRoom = exit.destination;
  if (regionExit) {
    if (run.areaIndex + 1 >= run.route.length) {
      run.mode = "won";
      return true;
    }
    targetIndex++;
    targetDistrict = adventureRandomScope(run,()=>makeDistrict(run.route[targetIndex],growthEnabled(run)?run.growth.eventOrder[targetIndex]:null,run.adventureMode));
    targetRoom = targetDistrict.nodes[0];
    targetRoom.incomingRegion = true;
    preloadRegionalScenes(targetDistrict.id,targetDistrict);
  }
  if (!targetRoom) return false;
  sound(run,"door",{point:run.player,source:"player"});
  const targetGate = ROOM_DIRECTIONS[gate.opposite];
  const axisLength = gate.dx ? FIELD.width : FIELD.height;
  const offset = {x: gate.dx * (axisLength + PASSAGE_LENGTH), y: gate.dy * (axisLength + PASSAGE_LENGTH)};
  const player = run.player;
  const lateralAxis = {x: -gate.dy, y: gate.dx};
  const laneLimit = PASSAGE_HALF_WIDTH - player.radius - 2;
  const startDistance = (player.x - gate.x) * gate.dx + (player.y - gate.y) * gate.dy;
  const lateral = clamp((player.x - gate.x) * lateralAxis.x + (player.y - gate.y) * lateralAxis.y, -laneLimit, laneLimit);
  const finishDistance = roomExitDistance(direction) + PASSAGE_LENGTH + roomExitDistance(gate.opposite) + 58;
  const fast=!regionExit && safeTraversedRoom(run.room) && safeTraversedRoom(targetRoom);
  cancelTerrainDanger(run);
  run.passage = {direction, gate, targetGate, offset, axisLength, lateralAxis, startDistance, fast,
    speed:fast?PASSAGE_FAST_SPEED:PASSAGE_SPEED,targetLayout:roomLayout(targetRoom),
    distance: startDistance, finishDistance, lateral, laneLimit, targetRoom, targetDistrict, targetIndex,
    sourceRoom: run.room, sourceIndex: run.areaIndex, sourceRegion: run.district.id,
    targetRegion: targetDistrict.id, regionExit,regionRandomState};
  run.mode = "passage";
  player.dashLeft = 0;
  player.armed = false;
  player.avatarMotion = null;
  player.weaponMotion = null;
  player.castPose = null;
  run.burstIntros = {};
  run.burstView = null;
  for (const list of [run.shots, run.hazards, run.deploys, run.effects, run.particles]) list.length = 0;
  if (run.partner) {
    run.partner.cast = null;
    run.partner.burstMotion = null;
    run.partner.skillMotion = null;
  }
  return true;
}

function passageProgress(passage) {
  return clamp((passage.distance - passage.startDistance) /
    (passage.finishDistance - passage.startDistance), 0, 1);
}

function finishRoomPassage(run) {
  const passage = run.passage;
  const arrival = {x: run.player.x - passage.offset.x, y: run.player.y - passage.offset.y,
    partner: run.partner ? {x: run.partner.x - passage.offset.x, y: run.partner.y - passage.offset.y} : null};
  run.passage = null;
  run.areaIndex = passage.targetIndex;
  run.district = passage.targetDistrict;
  visitRoom(run, passage.targetRoom, passage.gate.opposite, arrival);
}

function returnFromPassage(run) {
  const player = run.player;
  const passage = run.passage;
  // Return just inside the threshold. No encounter or room reset is needed.
  const place = findOpenPoint(run, passage.gate.x + passage.gate.dx * passage.distance + passage.lateralAxis.x * passage.lateral,
    passage.gate.y + passage.gate.dy * passage.distance + passage.lateralAxis.y * passage.lateral, player.radius + 1);
  Object.assign(player, place, {vx: 0, vy: 0, dashLeft: 0});
  if(passage.regionExit&&Number.isInteger(passage.regionRandomState)) run.randomState=passage.regionRandomState;
  run.passage = null;
  run.mode = "explore";
  if (run.partner) run.partner.walking=false;
  checkpointAdventure(run,true);
}

function stepRoomPassage(run, input, dt) {
  const passage = run.passage;
  if (!passage) return;
  const player = run.player;
  const {gate, lateralAxis} = passage;
  const old = {x: player.x, y: player.y};
  const forward = input.x * gate.dx + input.y * gate.dy;
  const sideways = input.x * lateralAxis.x + input.y * lateralAxis.y;
  passage.distance = clamp(passage.distance + forward * passage.speed * dt,passage.startDistance-8,passage.finishDistance);
  passage.lateral = clamp(passage.lateral + sideways * passage.speed * dt, -passage.laneLimit, passage.laneLimit);
  player.x = gate.x + gate.dx * passage.distance + lateralAxis.x * passage.lateral;
  player.y = gate.y + gate.dy * passage.distance + lateralAxis.y * passage.lateral;
  player.vx = (player.x - old.x) / dt;
  player.vy = (player.y - old.y) / dt;
  if (Math.hypot(player.vx, player.vy) > 2) player.angle = Math.atan2(player.vy, player.vx);
  for (const timer of ["attack", "dash", "coreWait", "skillBoost", "invulnerable", "armorDelay", "comboWindow"]) {
    player[timer] = Math.max(0, (player[timer] || 0) - dt);
  }
  player.skillWait = Math.max(0, (player.skillWait || 0) - dt * (run.perks.has("focus") ? 1.3 : 1));
  player.armor = 0;
  audioFootstep(run,Math.hypot(player.x-old.x,player.y-old.y));
  advanceAvatarMotion(player, dt, old.x, old.y);
  if (forward > .05) passage.heading=1;
  else if (forward < -.05) passage.heading=-1;
  const returning=passage.distance<=passage.startDistance-7.99;
  const arriving=passage.distance>=passage.finishDistance;
  const partnerReady=stepPassagePartner(run,dt,returning,arriving);
  if (returning && partnerReady) returnFromPassage(run);
  else if (arriving && partnerReady) finishRoomPassage(run);
}

function passagePoint(passage,u,v) {
  const {gate,lateralAxis}=passage;
  return {x:gate.x+gate.dx*u+lateralAxis.x*v,y:gate.y+gate.dy*u+lateralAxis.y*v};
}

function passageLocal(passage,point) {
  const {gate,lateralAxis}=passage;
  const dx=point.x-gate.x,dy=point.y-gate.y;
  return {u:dx*gate.dx+dy*gate.dy,v:dx*lateralAxis.x+dy*lateralAxis.y};
}

function stepPassagePartner(run,dt,returning,arriving) {
  const partner=run.partner;
  if (!partner) return true;
  const passage=run.passage;
  const old={x:partner.x,y:partner.y};
  const lane=PASSAGE_HALF_WIDTH-partner.radius-5;
  const side=clamp(passage.lateral+23,-lane,lane);
  const local=passageLocal(passage,partner);
  const insideSource=local.u<=-partner.radius-2;
  const trailing=returning?-1:(passage.heading||1);
  const targetU=returning?passage.startDistance-30:arriving?passage.finishDistance-28:
    clamp(passage.distance-trailing*36,passage.startDistance-30,passage.finishDistance-28);
  let target=passagePoint(passage,targetU,side);
  // Approach the threshold along open floor before walking onto the passage.
  if (insideSource && (Math.abs(local.v)>lane || targetU>-partner.radius-2)) {
    const approach=passagePoint(passage,-partner.radius-8,side);
    if (distance(partner,approach)>6) {
      passage.partnerRoute ||= mobRoute(run,partner,approach);
      while (passage.partnerRoute.length && distance(partner,passage.partnerRoute[0])<6) passage.partnerRoute.shift();
      const waypoint=passage.partnerRoute[0]||approach;
      const gap=distance(partner,waypoint);
      if (gap>0) {
        const stride=Math.min(gap,(passage.speed+75)*dt);
        slide(run,partner,(waypoint.x-partner.x)*stride/gap,(waypoint.y-partner.y)*stride/gap);
      }
      target=null;
      passage.partnerRouteRefresh=(passage.partnerRouteRefresh||0)+dt;
      if (passage.partnerRouteRefresh>.45) {passage.partnerRoute=null;passage.partnerRouteRefresh=0;}
    }
  }
  if (target) {
    const gap=distance(partner,target);
    if (gap>0) {
      const stride=Math.min(gap,(passage.speed+75)*dt);
      const dx=(target.x-partner.x)*stride/gap,dy=(target.y-partner.y)*stride/gap;
      if (insideSource && targetU<=-partner.radius-2) slide(run,partner,dx,dy);
      else {partner.x+=dx;partner.y+=dy;}
    }
  }
  const dx=partner.x-old.x,dy=partner.y-old.y,travel=Math.hypot(dx,dy);
  if (travel>.01) partner.heading=Math.atan2(dy,dx);
  if (Math.abs(dx)>1) partner.facing=Math.sign(dx);
  partner.walking=travel>.1;
  partner.stride+=travel*.16;
  if (returning) return openAt(run,partner.x,partner.y,partner.radius) &&
    distance(partner,run.player)<90;
  if (arriving) return openAt({layout:passage.targetLayout},
    partner.x-passage.offset.x,partner.y-passage.offset.y,partner.radius) &&
    distance(partner,run.player)<90;
  return false;
}
