"use strict";

// Footprints are in the same 960 × 560 world coordinates as the painted rooms.
// Each feature is placed in open ground, with dry paths around it.
const TERRAIN_BY_SCENE = {
  "mondstadt-02": [{type:"wind",x:394,y:199,w:176,h:150,controlX:482,controlY:166}],
  "liyue-05": [{type:"cart",x:145,y:180,w:670,h:38,from:155,to:805}],
  "inazuma-05": [{type:"conductive",x:390,y:218,w:205,h:120,controlX:491,controlY:179}],
  "sumeru-04": [{type:"vines",x:382,y:210,w:194,h:126,controlX:478,controlY:176}],
  "fontaine-04": [{type:"current",x:402,y:192,w:174,h:168,controlX:489,controlY:163}],
  "natlan-06": [{type:"lava",x:384,y:212,w:194,h:135,controlX:481,controlY:177}],
  "nodkrai-04": [{type:"magnet",x:386,y:206,w:193,h:153,controlX:482,controlY:173}],
  "snezhnaya-02": [{type:"ice",x:420,y:164,w:150,h:222}]
};
const REGIONAL_FEATURES = {
  wind:{name:"风场",color:"#9ef1ce",duration:1.2,warning:.48,cooldown:4.2,element:"wind",hint:"启动风场后，强风将敌人与主角推向上方。"},
  vines:{name:"藤蔓机关",color:"#bce477",duration:2.6,warning:.55,cooldown:5,element:"grass",hint:"预警后藤蔓缠绕区域内的敌人，困在藤蔓中的主角也会减速。"},
  current:{name:"水流闸门",color:"#81d8ff",duration:0,warning:0,cooldown:1.2,element:"water",hint:"水流持续改变站位并为敌人附水，按 E 反转流向。"},
  lava:{name:"熔岩喷口",color:"#ffab71",duration:.85,warning:.85,cooldown:4.2,element:"fire",hint:"熔岩间歇喷发，明显预警后同时伤害敌人与主角。可主动开启喷口。"},
  magnet:{name:"月矩磁场",color:"#bda3fe",duration:1.6,warning:.65,cooldown:4.8,element:"lightning",hint:"按 E 交替激活吸引、排斥磁场，聚拢或推开敌群。"}
};
const REGION_TERRAIN_LABELS={mondstadt:"风场",liyue:"矿车",inazuma:"导电水域",sumeru:"藤蔓机关",fontaine:"水流",natlan:"熔岩喷口",nodkrai:"月矩磁场",snezhnaya:"薄冰"};

function terrainForScene(key) {
  return (TERRAIN_BY_SCENE[key]||[]).map(tile=>({...tile}));
}

function terrainTile(run,type) {
  return run.layout?.terrain?.find(tile=>tile.type===type);
}

function terrainContains(tile,point,margin=0) {
  return tile && point.x>=tile.x-margin && point.x<=tile.x+tile.w+margin &&
    point.y>=tile.y-margin && point.y<=tile.y+tile.h+margin;
}

function roomLayout(room) {
  const base=LAYOUTS[room?.layout]||EMPTY_LAYOUT;
  if (room?.type!=="entry") return base;
  const cover=[...base.cover];
  const props=[];
  const candidates=[
    {kind:"tent",x:295,y:349,w:84,h:46},{kind:"tent",x:690,y:260,w:84,h:46},
    {kind:"tent",x:282,y:186,w:84,h:46},{kind:"tent",x:668,y:418,w:84,h:46},
    {kind:"crate",x:246,y:398,w:46,h:29},{kind:"crate",x:614,y:172,w:46,h:29},
    {kind:"crate",x:235,y:401,w:46,h:29},{kind:"crate",x:720,y:348,w:46,h:29}
  ];
  for (const prop of candidates) {
    if (props.some(other=>other.kind===prop.kind)) continue;
    const rect={x:prop.x-prop.w/2,y:prop.y-prop.h/2,w:prop.w,h:prop.h,painted:true};
    if (cover.some(other=>rect.x<other.x+other.w+10 && rect.x+rect.w+10>other.x &&
        rect.y<other.y+other.h+10 && rect.y+rect.h+10>other.y)) continue;
    // Keep the main north/south approach and the supply chest clear.
    if (Math.abs(prop.x-480)<148) continue;
    cover.push(rect);props.push(prop);
  }
  return {...base,cover,terrain:[],campProps:props};
}

function initializeRoomTerrain(run,room) {
  const cart=terrainTile(run,"cart"),water=terrainTile(run,"conductive");
  const regional=run.layout?.terrain?.find(tile=>REGIONAL_FEATURES[tile.type]);
  if (!room.terrainState) {
    room.terrainState={
      cart:cart?{x:cart.from,phase:"ready",readyAt:0,direction:1,hits:new Set()}:null,
      water:water?{phase:"ready",readyAt:0,pulses:0}:null,
      regional:regional?{type:regional.type,phase:"ready",readyAt:0,activations:0,direction:1,nextAutomaticAt:run.time+4.5}:null
    };
  }
  run.terrainState=room.terrainState;
  run.terrainState.inside=false;
  // An abandoned room cannot resume a dangerous attack as a surprise.
  cancelTerrainDanger(run);
}

function cancelTerrainDanger(run) {
  const state=run.terrainState;
  if (!state) return;
  if (state.cart&&["warning","moving"].includes(state.cart.phase)) {
    state.cart.phase="cooldown";state.cart.readyAt=run.time+1;
  }
  if (state.water&&["warning","active"].includes(state.water.phase)) {
    state.water.phase="cooldown";state.water.readyAt=run.time+1;
  }
  if(state.regional&&["warning","active"].includes(state.regional.phase)) {
    state.regional.phase="cooldown";state.regional.readyAt=run.time+1;
  }
}

function terrainControl(run) {
  const bossControl=bossArenaControl(run);if(bossControl)return bossControl;
  if (!["battle","explore"].includes(run.mode)||run.bossScene||!run.terrainState) return null;
  const p=run.player,cart=run.terrainState.cart,water=run.terrainState.water;
  const track=terrainTile(run,"cart"),pool=terrainTile(run,"conductive");
  if (cart&&track&&Math.hypot(p.x-cart.x,p.y-track.y)<64) {
    return {kind:"terrain",feature:"cart",label:cart.phase==="ready"?"推动矿车":
      cart.phase==="cooldown"?"矿车冷却 "+Math.max(0,Math.ceil(cart.readyAt-run.time))+" 秒":"矿车正在运行"};
  }
  if (water&&pool&&Math.hypot(p.x-pool.controlX,p.y-pool.controlY)<63) {
    return {kind:"terrain",feature:"water",label:water.phase==="ready"?"启动导电机关":
      water.phase==="cooldown"?"机关冷却 "+Math.max(0,Math.ceil(water.readyAt-run.time))+" 秒":"导电水域激活中"};
  }
  const regional=run.terrainState.regional,tile=regional&&terrainTile(run,regional.type);
  if(tile&&Math.hypot(p.x-tile.controlX,p.y-tile.controlY)<65) {
    const feature=REGIONAL_FEATURES[regional.type];
    const label=regional.phase==="ready"?(regional.type==="current"?"反转水流":"启动"+feature.name):
      regional.phase==="cooldown"?feature.name+" · "+Math.max(0,Math.ceil(regional.readyAt-run.time))+" 秒":feature.name+"激活中";
    return {kind:"terrain",feature:regional.type,label};
  }
  return null;
}

function activateTerrainWater(run) {
  const tile=terrainTile(run,"conductive"),state=run.terrainState?.water;
  if (!tile||!state||state.phase!=="ready"||run.bossScene) return false;
  state.phase="warning";state.warningUntil=run.time+.48;state.pulses=0;
  run.terrainCounts.waterActivations++;
  growthAdventureEvent(run,"terrain-activate",{point:run.player,feature:"conductive"});
  sound(run,"terrain-charge",{point:{x:tile.x+tile.w/2,y:tile.y+tile.h/2},element:"lightning",source:"terrain"});
  run.events.push({type:"message",text:"导电水域即将通电 · 离开水面，诱敌进入"});
  return true;
}

function interactTerrain(run) {
  const control=terrainControl(run);
  if (!control) return false;
  if(control.feature==="boss-arena")return activateBossArena(run,control.enemy);
  if (control.feature==="cart") {
    const cart=run.terrainState.cart,tile=terrainTile(run,"cart");
    if (cart.phase!=="ready") return true;
    cart.direction=cart.x<(tile.from+tile.to)/2?1:-1;
    cart.phase="warning";cart.warningUntil=run.time+.42;
    cart.hits=new Set();cart.playerHit=false;
    run.terrainCounts.cartActivations++;
    growthAdventureEvent(run,"terrain-activate",{point:run.player,feature:"cart"});
    sound(run,"terrain-cart",{point:{x:cart.x,y:tile.y},source:"terrain"});
    run.events.push({type:"message",text:"矿车即将驶出 · 引敌进入轨道，注意避让"});
  } else if(control.feature==="water") activateTerrainWater(run);
  else activateRegionalFeature(run);
  return true;
}

function terrainElementAt(run,point,element,source) {
  if (source==="terrain"||source==="reaction"||run.mode!=="battle"||normalizeElement(element)!=="lightning") return;
  const tile=terrainTile(run,"conductive");
  if (terrainContains(tile,point)) activateTerrainWater(run);
}

function terrainAreaStrike(run,point,radius,element,source) {
  const tile=terrainTile(run,"conductive");
  if (!tile||normalizeElement(element)!=="lightning") return;
  const nearest={x:clamp(point.x,tile.x,tile.x+tile.w),y:clamp(point.y,tile.y,tile.y+tile.h)};
  if (distance(nearest,point)<=radius && mobVisible(run,point,nearest)) terrainElementAt(run,nearest,element,source);
}

function terrainLineStrike(run,from,to,element,source) {
  if (!terrainTile(run,"conductive")||normalizeElement(element)!=="lightning") return;
  const steps=Math.max(1,Math.ceil(distance(from,to)/10));
  for (let i=0;i<=steps;i++) {
    terrainElementAt(run,{x:from.x+(to.x-from.x)*i/steps,y:from.y+(to.y-from.y)*i/steps},element,source);
  }
}

function terrainProjectile(run,shot) {
  if (!terrainTile(run,"conductive")) return;
  let element=shot.terrainElement||shot.weaponAction?.element;
  const roster=shot.roster;
  if (roster) {
    const {move,context}=roster;
    const elemental=move.physical!==true&&(context.kind!=="normal"||context.form||run.weaponKind==="catalyst"||move.element);
    if (elemental) element=move.element||run.role.galleryKit?.element;
  }
  terrainElementAt(run,shot,element,shot.enemy?"enemy":"player");
}

function terrainHit(run,enemy,damage,point,element) {
  if (run.bossScene||enemy.hp<=0) return 0;
  const hp=enemy.hp;
  damageEnemy(run,enemy,damage,true,point,false,{kind:"terrain",source:"terrain",noTalent:true,element});
  const dealt=hp-enemy.hp;
  if(dealt>0) growthAdventureEvent(run,"terrain-impact",{point:enemy,enemy,dealt});
  return dealt;
}

function stepMinecart(run,cart,tile,dt,fighting) {
  if (cart.phase==="cooldown") {
    if (run.time>=cart.readyAt) cart.phase="ready";
    return;
  }
  if (cart.phase==="warning"&&run.time>=cart.warningUntil) {
    cart.phase="moving";
    sound(run,"terrain-cart-roll",{point:{x:cart.x,y:tile.y},source:"terrain"});
  }
  if (cart.phase!=="moving") return;
  const previous=cart.x;
  const finish=cart.direction>0?tile.to:tile.from;
  cart.x=cart.direction>0?Math.min(finish,cart.x+390*dt):Math.max(finish,cart.x-390*dt);
  const position={x:cart.x,y:tile.y};
  const swept=actor=>Math.abs(actor.y-tile.y)<19+actor.radius &&
    actor.x>=Math.min(previous,cart.x)-23-actor.radius &&
    actor.x<=Math.max(previous,cart.x)+23+actor.radius;
  if (fighting) {
    for (const enemy of run.enemies) {
      if (enemy.hp<=0||cart.hits.has(enemy.id)||!swept(enemy)) continue;
      cart.hits.add(enemy.id);
      const boss=ENEMIES[enemy.kind].boss;
      const dealt=terrainHit(run,enemy,boss?30:58,position,"physical");
      if (dealt>0) {
        run.terrainCounts.cartHits++;
        if (!boss&&enemy.hp>0) {
          enemy.mobAttack=null;enemy.move=null;enemy.mobStagger=Math.max(enemy.mobStagger||0,.65);
          enemy.wait=Math.max(enemy.wait,.78);
          slide(run,enemy,cart.direction*22,0);
        }
      }
      if (run.bossScene) return;
    }
    if (!cart.playerHit&&swept(run.player)) {
      cart.playerHit=true;hurtPlayer(run,12,{label:"矿车撞击",tip:"矿车预警后离开轨道。"});
    }
  }
  if (cart.x===finish) {
    cart.phase="cooldown";cart.readyAt=run.time+2.6;
    sound(run,"terrain-cart-stop",{point:position,source:"terrain"});
  }
}

function stepConductiveWater(run,water,tile,fighting) {
  // Water attachment has a reapplication interval even when a reaction consumes it.
  if (fighting) for (const enemy of run.enemies) {
    if (enemy.hp<=0||!terrainContains(tile,enemy)||enemy.rosterFrozenUntil>run.time||
        (enemy.terrainWetAt||0)>run.time) continue;
    enemy.terrainWetAt=run.time+1.35;
    if (!currentElementAura(enemy,run.time)) {
      enemy.talentAura={element:"water",until:run.time+2.6};
      enemy.elementInitialized=true;
    }
  }
  if (water.phase==="cooldown") {
    if (run.time>=water.readyAt) water.phase="ready";
    return;
  }
  if (water.phase==="warning"&&run.time>=water.warningUntil) {
    water.phase="active";water.nextAt=run.time;
  }
  if (water.phase!=="active"||run.time<water.nextAt) return;
  const center={x:tile.x+tile.w/2,y:tile.y+tile.h/2};
  water.pulses++;water.nextAt=run.time+.68;
  sound(run,"terrain-pulse",{point:center,element:"lightning",source:"terrain"});
  if (fighting) {
    for (const enemy of run.enemies) {
      if (enemy.hp<=0||!terrainContains(tile,enemy)) continue;
      const damage=terrainHit(run,enemy,ENEMIES[enemy.kind].boss?10:16,center,"lightning");
      if (damage>0) {
        run.terrainCounts.waterHits++;
        enemy.slow=Math.max(enemy.slow,.38);
      }
      if (run.bossScene) return;
    }
    if (terrainContains(tile,run.player)) hurtPlayer(run,9,{element:"lightning",label:"导电水域",tip:"沿岸边移动，避开通电区域。"});
  }
  if (water.pulses>=3) {water.phase="cooldown";water.readyAt=run.time+3.2;}
}

function stepRegionalTerrain(run,dt,fighting) {
  const state=run.terrainState;
  if (!state||run.bossScene) return;
  const cart=terrainTile(run,"cart"),water=terrainTile(run,"conductive");
  if (cart&&state.cart) stepMinecart(run,state.cart,cart,dt,fighting);
  if (!run.bossScene&&water&&state.water) stepConductiveWater(run,state.water,water,fighting);
  if(!run.bossScene&&state.regional) stepRegionalFeature(run,state.regional,terrainTile(run,state.regional.type),dt,fighting);
  if(fighting&&!run.bossScene) {
    const inside=run.layout.terrain.some(tile=>terrainContains(tile,run.player));
    if(inside!==state.inside) {
      growthAdventureEvent(run,inside?"terrain-enter":"terrain-leave",{point:run.player});
      state.inside=inside;
    }
  }
}

function countRegionalTerrain(run,type,field,amount=1) {
  const key=type+field;
  run.terrainCounts[key]=(run.terrainCounts[key]||0)+amount;
}

function activateRegionalFeature(run,automatic=false) {
  const state=run.terrainState?.regional,feature=state&&REGIONAL_FEATURES[state.type];
  if(!feature||state.phase!=="ready"||run.bossScene) return false;
  state.activations++;
  countRegionalTerrain(run,state.type,"Activations");
  if(state.type==="current") {
    state.direction*=-1;
    state.phase="cooldown";state.readyAt=run.time+feature.cooldown;
    run.events.push({type:"message",text:"水流已反向"});
  } else {
    state.direction=state.type==="magnet"?(state.activations%2?1:-1):1;
    state.phase="warning";state.warningUntil=run.time+feature.warning;state.hasPulsed=false;
    run.events.push({type:"message",text:feature.name+"预警 · "+(state.type==="magnet"?(state.direction>0?"即将吸引":"即将排斥"):feature.hint)});
  }
  if(!automatic) growthAdventureEvent(run,"terrain-activate",{point:run.player,feature:state.type});
  sound(run,"terrain-charge",{point:run.player,element:feature.element,source:"terrain"});
  return true;
}

function stepRegionalFeature(run,state,tile,dt,fighting) {
  if(!tile) return;
  const feature=REGIONAL_FEATURES[state.type],center={x:tile.x+tile.w/2,y:tile.y+tile.h/2};
  if(state.phase==="cooldown"&&run.time>=state.readyAt) state.phase="ready";
  const targets=fighting?run.enemies.filter(enemy=>enemy.hp>0&&terrainContains(tile,enemy)):[];
  const playerInside=terrainContains(tile,run.player);
  if(state.type==="current") {
    for(const actor of [...targets, ...(playerInside?[run.player]:[])]) {
      if(ENEMIES[actor.kind]?.boss) continue;
      slide(run,actor,70*state.direction*dt,0);
    }
    for(const enemy of targets) {
      if((enemy.terrainWetAt||0)>run.time||currentElementAura(enemy,run.time)) continue;
      enemy.terrainWetAt=run.time+1.5;enemy.talentAura={element:"water",until:run.time+2.8};enemy.elementInitialized=true;
      countRegionalTerrain(run,state.type,"Hits");
    }
    return;
  }
  if(state.type==="lava"&&fighting&&state.phase==="ready"&&run.time>=state.nextAutomaticAt)
    activateRegionalFeature(run,true);
  if(state.phase==="warning"&&run.time>=state.warningUntil) {
    state.phase="active";state.endsAt=run.time+feature.duration;
    sound(run,"terrain-pulse",{point:center,element:feature.element,source:"terrain"});
  }
  if(state.phase!=="active") return;
  if(!state.hasPulsed) {
    state.hasPulsed=true;
    for(const enemy of targets) {
      const boss=ENEMIES[enemy.kind].boss;
      const amount=state.type==="lava"?30:state.type==="wind"?14:state.type==="vines"?11:12;
      if(terrainHit(run,enemy,boss?Math.round(amount*.5):amount,center,feature.element)>0)
        countRegionalTerrain(run,state.type,"Hits");
      if(run.bossScene) return;
    }
    if(state.type==="lava"&&playerInside&&fighting) hurtPlayer(run,13,{element:"fire",label:"熔岩喷发",tip:"离开橙色预警范围，等待喷发结束。"});
  }
  for(const enemy of targets) {
    if(enemy.hp<=0) continue;
    if(state.type==="vines") {
      enemy.slow=Math.max(enemy.slow,.6);
      if(!ENEMIES[enemy.kind].boss&&enemy.mobAttack?.phase==="windup")
        enemy.mobStagger=Math.max(enemy.mobStagger||0,.12);
    } else if(!ENEMIES[enemy.kind].boss) {
      if(state.type==="wind") slide(run,enemy,0,-145*dt);
      else if(state.type==="magnet") {
        const gap=Math.max(14,distance(enemy,center)),factor=145*state.direction*dt/gap;
        slide(run,enemy,(center.x-enemy.x)*factor,(center.y-enemy.y)*factor);
      }
    }
  }
  if(playerInside) {
    const p=run.player;
    if(state.type==="wind") slide(run,p,0,-125*dt);
    else if(state.type==="magnet") {
      const gap=Math.max(14,distance(p,center)),factor=105*state.direction*dt/gap;
      slide(run,p,(center.x-p.x)*factor,(center.y-p.y)*factor);
    }
  }
  if(run.time>=state.endsAt) {
    state.phase="cooldown";state.readyAt=run.time+feature.cooldown;
    state.nextAutomaticAt=state.readyAt+2;
  }
}

function regionalMovementRate(run,point) {
  if(bossArenaInside(run,point,"mondstadt"))return 1.15;
  const state=run.terrainState?.regional;
  return state?.type==="vines"&&state.phase==="active"&&terrainContains(terrainTile(run,"vines"),point) ? .62 : 1;
}

function onIce(run,point) {
  return !bossArenaInside(run,point,"snezhnaya")&&terrainContains(terrainTile(run,"ice"),point);
}

function drawCampDecoration(ctx,layout,region) {
  if (!layout.campProps?.length) return;
  const accent=REGION_COLORS[region]||"#d8b878";
  for (const prop of layout.campProps) {
    const {x,y,kind}=prop;
    shadow(ctx,x,y+17,prop.w*.66,15);
    if (kind==="tent") {
      glow(ctx,"#ffd38240",x+18,y+14,58);
      line(ctx,"#4b382ab0",2,x-36,y-14,x-54,y+16);
      line(ctx,"#d9c598",1,x-36,y-14,x-54,y+16);
      line(ctx,"#4b382ab0",2,x+36,y-14,x+54,y+16);
      line(ctx,"#d9c598",1,x+36,y-14,x+54,y+16);
      fill(ctx,"#2b1e16cc",x-56,y+13,5,9);fill(ctx,"#8a6544",x-55,y+13,3,7);
      fill(ctx,"#2b1e16cc",x+51,y+13,5,9);fill(ctx,"#8a6544",x+52,y+13,3,7);
      poly(ctx,"#2a201acc",[[x-47,y+18],[x-37,y-19],[x-10,y-48],[x,y-56],[x+10,y-48],[x+37,y-19],[x+47,y+18]],"#261c16cc",1.4);
      poly(ctx,"#8e7652",[[x-44,y+16],[x-33,y-18],[x-8,y-45],[x,y-53],[x,y+16]],"#4a3b2a",1);
      poly(ctx,"#c7ae7e",[[x,y-53],[x+8,y-45],[x+33,y-18],[x+44,y+16],[x,y+16]],"#5b4a35",1);
      line(ctx,"#6f593b",1.5,x-26,y+15,x-4,y-44);
      line(ctx,"#ead8aa",1.5,x+14,y+15,x+4,y-43);
      line(ctx,"#a88d61",1.5,x+28,y+14,x+10,y-36);
      poly(ctx,accent,[[x-34,y-19],[x-8,y-45],[x,y-53],[x+8,y-45],[x+34,y-19],[x+22,y-10],[x+11,y-18],[x,y-11],[x-11,y-18],[x-22,y-10]],"#2d241c",1.5);
      line(ctx,"#fff2c6aa",1.5,x-24,y-25,x,y-48);
      line(ctx,"#fff2c6aa",1.5,x,y-48,x+24,y-25);
      fill(ctx,"#3d2c20",x-3,y-63,6,10);fill(ctx,"#e8c479",x-4,y-65,8,4);
      poly(ctx,"#261b17",[[x-17,y+16],[x-13,y-14],[x,y-32],[x+13,y-14],[x+17,y+16]],"#1a1412",2);
      poly(ctx,"#3b2a1e",[[x-11,y+16],[x-8,y-10],[x,y-24],[x+8,y-10],[x+11,y+16]],null);
      poly(ctx,"#786043",[[x-19,y+16],[x-14,y-12],[x-4,y-26],[x-10,y+2]],"#2d2219",1);
      poly(ctx,"#dfd0a6",[[x+19,y+16],[x+14,y-12],[x+4,y-26],[x+10,y+2]],"#2d2219",1);
      line(ctx,"#4a372a",2,x+22,y-22,x+22,y-13);
      glow(ctx,"#ffcf6b66",x+22,y-9,18);
      fill(ctx,"#2b221e",x+18,y-13,8,10);
      fill(ctx,"#ffe899",x+19,y-11,6,6);
      fill(ctx,"#fffdf0",x+21,y-10,2,3);
      poly(ctx,"#7a3f3a",[[x-12,y+16],[x+12,y+16],[x+15,y+21],[x-15,y+21]],"#2d1a19",1);
      fill(ctx,"#d9a85e",x-9,y+17,18,2);
    } else {
      const crates=[[-14,2,22,20],[10,5,21,18],[2,-12,20,18]];
      for (const [dx,dy,cw,ch] of crates) {
        const cx=x+dx-cw/2, cy=y+dy-ch/2;
        fill(ctx,"#1f1814",cx-1,cy-1,cw+2,ch+2);
        fill(ctx,"#6f4f32",cx,cy+5,cw,ch-5);
        fill(ctx,"#b68955",cx,cy,cw,6);
        fill(ctx,"#dfc089",cx+1,cy+1,cw-2,2);
        line(ctx,"#463020",1.5,cx+1,cy+6,cx+cw-1,cy+ch-1);
        line(ctx,"#463020",1,cx+1,cy+ch/2+2,cx+cw-1,cy+ch/2+2);
        fill(ctx,"#343a44",cx,cy,3,3);fill(ctx,"#343a44",cx+cw-3,cy,3,3);
        fill(ctx,"#343a44",cx,cy+ch-3,3,3);fill(ctx,"#343a44",cx+cw-3,cy+ch-3,3,3);
        fill(ctx,accent,cx+cw/2-2,cy+7,4,4);
      }
      poly(ctx,"#9f845e",[[x+19,y+15],[x+22,y+2],[x+29,y+2],[x+32,y+15]],"#3b2f21",1.5);
      fill(ctx,"#c9ae82",x+23,y+4,4,6);
      fill(ctx,"#5c402d",x+23,y+1,5,2);
    }
  }
  // Keep the central north vista and gate destination label unobstructed.
  const bx=64, by=96, bw=158, bh=24;
  ctx.save();
  const grad=ctx.createLinearGradient(bx,by,bx,by+bh);
  grad.addColorStop(0,"#1c2e2bd8");grad.addColorStop(1,"#131e22d8");
  ctx.fillStyle=grad;
  ctx.beginPath();ctx.roundRect(bx,by,bw,bh,4);ctx.fill();
  ctx.strokeStyle="#c9ab6bcc";ctx.lineWidth=1.2;
  ctx.beginPath();ctx.roundRect(bx+0.5,by+0.5,bw-1,bh-1,4);ctx.stroke();
  fill(ctx,"#f0d797",bx+6,by+bh/2-2,4,4);
  ctx.font="bold 11px Microsoft YaHei UI,Microsoft YaHei,sans-serif";ctx.textAlign="left";ctx.textBaseline="middle";
  ctx.fillStyle="#f7e7c1";ctx.fillText("行旅营地 · 安全补给",bx+16,by+bh/2);
  ctx.restore();
}

function drawElementalPylon(ctx, cx, cy, color, state, time, reducedMotion) {
  const ready = state.phase === "ready";
  const active = state.phase === "active";
  const warning = state.phase === "warning";
  const bob = reducedMotion ? 0 : Math.sin(time * 3.4) * 2.5;
  // Grounded AO shadow and subtle rune ring on floor.
  shadow(ctx, cx, cy + 12, 24, 7);
  if (ready || active || warning) {
    const ringCol = warning ? "#ffd385aa" : active ? color : color + "66";
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 10, warning ? 26 : 22, warning ? 10 : 8, 0, 0, TAU);
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = active || warning ? 2.2 : 1.4;
    ctx.stroke();
    ctx.restore();
  }
  // Stepped mossy stone plinth.
  poly(ctx, "#232830", [[cx - 21, cy + 13], [cx - 17, cy + 4], [cx + 17, cy + 4], [cx + 21, cy + 13]], "#161920", 1.5);
  poly(ctx, "#5c646d", [[cx - 18, cy + 10], [cx - 14, cy + 2], [cx + 14, cy + 2], [cx + 18, cy + 10]], "#2c313a", 1);
  fill(ctx, "#8c9399", cx - 13, cy + 2, 26, 2);
  // Tapered fluted stone pillar body with bronze collar.
  poly(ctx, "#2c333e", [[cx - 13, cy + 4], [cx - 9, cy - 11], [cx + 9, cy - 11], [cx + 13, cy + 4]], "#171a22", 1.5);
  poly(ctx, "#525b68", [[cx - 10, cy + 3], [cx - 7, cy - 10], [cx, cy - 10], [cx, cy + 3]], null);
  poly(ctx, "#727c8a", [[cx, cy - 10], [cx + 7, cy - 10], [cx + 10, cy + 3], [cx, cy + 3]], null);
  // Bronze/gold collar band and carved side wings.
  fill(ctx, "#9e7d47", cx - 10, cy - 11, 20, 4);
  fill(ctx, "#e8cb86", cx - 9, cy - 11, 18, 1.5);
  poly(ctx, "#b89555", [[cx - 14, cy - 9], [cx - 9, cy - 15], [cx - 7, cy - 7]], "#32271a", 1);
  poly(ctx, "#b89555", [[cx + 14, cy - 9], [cx + 9, cy - 15], [cx + 7, cy - 7]], "#32271a", 1);
  // Vertical inlaid elemental channel.
  fill(ctx, "#1e262e", cx - 2, cy - 7, 4, 8);
  fill(ctx, ready || active || warning ? color : "#58626e", cx - 1, cy - 6, 2, 6);
  // Levitating faceted elemental crystal core.
  const gy = cy - 20 + bob;
  glow(ctx, (warning ? "#ffc86b" : color) + (active ? "88" : ready ? "50" : "24"), cx, gy, active ? 28 : 20);
  if (active && !reducedMotion) {
    ctx.save();
    ctx.translate(cx, gy);
    ctx.rotate(time * 2.8);
    circle(ctx, 0, 0, 14, null, color + "cc", 1.5);
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      fill(ctx, "#fffbe8", Math.cos(a) * 13 - 1.5, Math.sin(a) * 13 - 1.5, 3, 3);
    }
    ctx.restore();
  }
  const coreCol = ready || active ? color : warning ? "#ffd17f" : "#6c7682";
  poly(ctx, coreCol, [[cx, gy - 11], [cx + 8, gy], [cx, gy + 11], [cx - 8, gy]], "#182028", 1.6);
  poly(ctx, "#ffffff88", [[cx, gy - 10], [cx - 6, gy - 1], [cx - 1, gy + 1]], null);
  poly(ctx, "#121a2266", [[cx, gy + 1], [cx + 6, gy - 1], [cx, gy + 9]], null);
  fill(ctx, "#fffef0", cx - 2, gy - 5, 2, 3);
}

function terrainLabel(ctx,text,x,y,color) {
  ctx.save();ctx.font="bold 11px Microsoft YaHei UI,Microsoft YaHei,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
  const width=Math.ceil(ctx.measureText(text).width)+14;
  const rx=Math.round(x-width/2),ry=Math.round(y-9);
  ctx.fillStyle="#142026e2";
  ctx.beginPath();ctx.roundRect(rx,ry,width,18,4);ctx.fill();
  ctx.strokeStyle=color+"88";ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(rx+0.5,ry+0.5,width-1,17,4);ctx.stroke();
  ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore();
}

function drawMinecart(ctx,tile,cart,time) {
  const {from,to,y}=tile;
  ctx.save();
  // Crushed gravel ballast bed with soft feathered edges.
  const bed=ctx.createLinearGradient(0,y-22,0,y+22);
  bed.addColorStop(0,"rgba(40,33,28,0)");
  bed.addColorStop(0.2,"rgba(46,37,30,0.62)");
  bed.addColorStop(0.8,"rgba(46,37,30,0.62)");
  bed.addColorStop(1,"rgba(40,33,28,0)");
  ctx.fillStyle=bed;
  ctx.fillRect(from-12,y-22,to-from+24,44);
  // Weathered timber sleepers with bevel highlight.
  for(let x=from-8;x<to+10;x+=22) {
    fill(ctx,"#281e18aa",x+1,y-19,8,40);
    fill(ctx,"#5c402d",x,y-20,7,40);
    fill(ctx,"#8a6343",x,y-20,6,3);
    fill(ctx,"#3e2a1d",x,y+16,7,3);
  }
  // Twin flanged iron rails with metallic specular highlight.
  for(const z of [-13,13]) {
    fill(ctx,"#1f1b1d",from,y+z-3,to-from,8);
    fill(ctx,"#565359",from,y+z-2,to-from,5);
    fill(ctx,"#d4c2a3",from,y+z-2,to-from,2);
    fill(ctx,"#2d2a30",from,y+z+3,to-from,2);
  }
  // Rail bumper end-stops.
  for(const bx of [from-4,to-4]) {
    fill(ctx,"#2d231e",bx,y-20,9,40);
    fill(ctx,"#8c6642",bx+1,y-18,7,36);
    fill(ctx,"#d4a562",bx+2,y-16,5,4);
  }
  if (["warning","moving"].includes(cart.phase)) {
    const pulseCol=cart.phase==="warning"?"rgba(255,186,98,0.28)":"rgba(255,118,68,0.30)";
    fill(ctx,pulseCol,from-9,y-22,to-from+18,44);
    strokeRect(ctx,cart.phase==="warning"?"#ffc773":"#ff8c5e",from-9,y-22,to-from+18,44,2);
    for(let i=0;i<8;i++) {
      const ax=from+26+i*80;
      poly(ctx,"#ffd998",[[ax,y-6],[ax+cart.direction*10,y],[ax,y+6]],"#3a2314",1);
    }
  }
  const x=cart.x;
  shadow(ctx,x,y+14,31,9);
  // Spoked iron wheels.
  for (const dx of [-16,16]) {
    circle(ctx,x+dx,y+14,7,"#23262e","#14161b",1.5);
    circle(ctx,x+dx,y+14,4.5,"#4a4f5c","#d2be9e",1.2);
    fill(ctx,"#e8cf9b",x+dx-1.5,y+12.5,3,3);
  }
  // Riveted iron-bound wooden hopper body.
  poly(ctx,"#2a2220",[[x-29,y-18],[x+29,y-18],[x+22,y+13],[x-22,y+13]],"#151215",2);
  poly(ctx,"#6a4a33",[[x-26,y-15],[x+26,y-15],[x+20,y+11],[x-20,y+11]],null);
  // Vertical wood plank seams & diagonal iron strapping.
  for(const sx of [-12,0,12]) line(ctx,"#3f2b1e",1.2,x+sx,y-14,x+sx*0.8,y+10);
  fill(ctx,"#3c414d",x-24,y-4,48,4);
  fill(ctx,"#3c414d",x-21,y+6,42,3);
  for(const rx of [-18,-6,6,18]) {fill(ctx,"#d4c09a",x+rx-1,y-3,2,2);fill(ctx,"#d4c09a",x+rx-1,y+6.5,2,2);}
  // Top rim flange.
  poly(ctx,"#8a6f59",[[x-28,y-20],[x+28,y-20],[x+26,y-13],[x-26,y-13]],"#262022",1.5);
  fill(ctx,"#e6c89a",x-25,y-19,50,2);
  // Glowing golden Cor Lapis ore crystals heaped inside.
  glow(ctx,"#ffba5248",x,y-21,26);
  const shards=[[-15,-28,6],[-5,-33,8],[6,-30,7],[15,-26,6]];
  for(let i=0;i<shards.length;i++) {
    const [ox,oy,w]=shards[i];
    poly(ctx,i%2?"#ffd373":"#e89e3c",[[x+ox-w,y-16],[x+ox-1,y+oy],[x+ox+w,y-16]],"#5e3819",1.2);
    poly(ctx,"#fff5c4aa",[[x+ox-1,y+oy+1],[x+ox-w+2,y-16],[x+ox,y-16]],null);
  }
  const label=cart.phase==="ready"?"矿车 · E 推动":cart.phase==="cooldown"?"矿车 · "+Math.max(0,Math.ceil(cart.readyAt-time))+" 秒":cart.phase==="warning"?"注意轨道":"矿车通过";
  terrainLabel(ctx,label,x,y-44,cart.phase==="ready"?"#ffe0a0":"#ffb294");
  ctx.restore();
}

function strokeRect(ctx,color,x,y,w,h,width=1) {
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.strokeRect(x,y,w,h);
}

function drawConductivePool(ctx,tile,water,time,reduced) {
  const {x,y,w,h,controlX,controlY}=tile;
  const active=water.phase==="active",warning=water.phase==="warning";
  ctx.save();
  poly(ctx,active?"#4b62b0b0":"#4c8ea888",[[x+12,y],[x+w-14,y],[x+w,y+16],[x+w,y+h-13],
    [x+w-16,y+h],[x+12,y+h],[x,y+h-16],[x,y+14]],active||warning?"#e8b8ff":"#9be2eb",2.2);
  poly(ctx,null,[[x+14,y+4],[x+w-16,y+4],[x+w-4,y+17],[x+w-4,y+h-15],
    [x+w-18,y+h-4],[x+14,y+h-4],[x+4,y+h-18],[x+4,y+16]],"#e8faff44",1);
  for(let i=0;i<15;i++) {
    const shift=reduced?0:Math.sin(time*2.1+i)*4;
    const px=x+12+(i*43)%(w-45)+shift,py=y+11+(i*31)%(h-25);
    line(ctx,active?"#eccaffcc":"#d0f5f799",1.2,px,py,px+12+(i%4)*4,py);
  }
  if(active||warning) {
    strokeRect(ctx,warning?"#ffc294":"#e4b8ff",x-2,y-2,w+4,h+4,3);
    const phase=reduced?0:time*17;
    for(let i=0;i<6;i++) {
      const px=x+15+(i*34)%(w-36),py=y+23+(i*21)%(h-42),offset=Math.sin(phase+i)*6;
      line(ctx,"#f7e0ff",2.2,px,py,px+offset+8,py-11);
      line(ctx,"#b07aff",3.2,px+offset+8,py-11,px+20,py+7);
    }
  }
  drawElementalPylon(ctx,controlX,controlY,"#c896ff",water,time,reduced);
  terrainLabel(ctx,water.phase==="ready"?"导电机关 · E":active?"通电 "+water.pulses+"/3":warning?"通电预警":"机关冷却",controlX,controlY-42,"#f0ccff");
  terrainLabel(ctx,active?"危险 · 导电水面":warning?"即将通电 · 离开水面":"浅水 · 雷击可导电",x+w/2,y+h+11,active||warning?"#ffcab1":"#c3f1f4");
  ctx.restore();
}

function drawIcePatch(ctx,tile) {
  const {x,y,w,h}=tile;
  ctx.save();
  const sheen=ctx.createLinearGradient(x,y,x+w,y+h);
  sheen.addColorStop(0,"rgba(210,245,255,0.44)");
  sheen.addColorStop(0.5,"rgba(150,214,242,0.30)");
  sheen.addColorStop(1,"rgba(186,236,255,0.42)");
  poly(ctx,sheen,[[x+13,y],[x+w-16,y],[x+w,y+20],[x+w,y+h-18],
    [x+w-22,y+h],[x+16,y+h],[x,y+h-18],[x,y+15]],"#dff5ffbb",2.2);
  poly(ctx,null,[[x+17,y+5],[x+w-19,y+5],[x+w-5,y+22],[x+w-5,y+h-20],
    [x+w-24,y+h-5],[x+19,y+h-5],[x+5,y+h-20],[x+5,y+18]],"#ffffff66",1);
  for(let i=0;i<9;i++) {
    const px=x+18+(i*43)%(w-36),py=y+25+(i*71)%(h-46);
    line(ctx,"#f5fdffcc",1.3,px-8,py,px+6,py-6);
    line(ctx,"#6ca6ccaa",1.1,px+6,py-6,px+11,py+8);
  }
  terrainLabel(ctx,"薄冰 · 闪避后滑行",x+w/2,y+12,"#e3f6ff");
  ctx.restore();
}

function drawRegionalFeature(ctx,tile,state,time,reducedMotion) {
  const {x,y,w,h,controlX,controlY}=tile,feature=REGIONAL_FEATURES[tile.type];
  const active=state.phase==="active",warning=state.phase==="warning";
  const cx=x+w/2,cy=y+h/2,phase=reducedMotion?0:time*7;
  ctx.save();
  const corners=[[x+12,y],[x+w-12,y],[x+w,y+12],[x+w,y+h-12],[x+w-12,y+h],[x+12,y+h],[x,y+h-12],[x,y+12]];
  poly(ctx,feature.color+(active?"48":"1e"),corners,warning?"#ffd59b":feature.color+(active?"dd":"99"),warning?2.8:1.8);
  poly(ctx,null,[[x+16,y+4],[x+w-16,y+4],[x+w-4,y+16],[x+w-4,y+h-16],[x+w-16,y+h-4],[x+16,y+h-4],[x+4,y+h-16],[x+4,y+16]],"#ffffff28",1);
  if(tile.type==="wind"){
    for(let i=0;i<7;i++){
      const px=x+15+i*24,py=y+h-12-((i*27+phase*9)%(h-25));
      line(ctx,"#d0f7e5c0",2,px,py+10,px+12,py-12);
      poly(ctx,"#c2fbe8",[[px+12,py-19],[px+4,py-9],[px+16,py-8]],"#1c443888",0.8);
    }
    if(active) for(let i=0;i<5;i++) line(ctx,"#f5fff2",3,x+18+i*32,y+h-14,x+28+i*32,y+12);
  } else if(tile.type==="vines"){
    for(let i=0;i<7;i++){
      const px=x+14+(i*31)%(w-24),py=y+16+(i*47)%(h-32);
      poly(ctx,active?"#648c48":"#657b43",[[px-9,py+12],[px-4,py-7],[px+5,py-17],[px+11,py-10],[px+2,py+10]],"#365742",1);
      poly(ctx,"#c9db81",[[px-3,py-1],[px-15,py-10],[px-8,py-17],[px+2,py-12]],"#4e6b42",1);
      if(active) line(ctx,"#c8f17c",2,px,py+20,px+7,py-15);
    }
  } else if(tile.type==="current"){
    for(let i=0;i<6;i++){
      const py=y+15+i*25,px=x+10+((i*31+phase*10)%(w-35));
      line(ctx,"#a9ebffb0",2,px-6,py+5,px+35,py+5);
      poly(ctx,"#d4f6ff",[[px+17+state.direction*13,py],[px+17,py-7],[px+17,py+7]]);
    }
    for(let i=0;i<5;i++) fill(ctx,"#a8e3ec80",x+14+(i*37)%(w-24),y+16+(i*31)%(h-24),13,2);
  } else if(tile.type==="lava"){
    for(let i=0;i<8;i++){
      const px=x+12+i*23,py=y+12+(i*43)%(h-25);
      line(ctx,active?"#ffb268":"#944739",active?5:2,px,py,px+12,py+13);
      line(ctx,active?"#fff0a4":"#da7a4d",2,px+12,py+13,px+4,py+26);
    }
    for(let i=0;i<(active?9:4);i++){
      const px=x+18+(i*41)%(w-36),py=y+36+(i*39)%(h-50);
      poly(ctx,active?"#ffca79":"#e17b46",[[px-5,py],[px-4,py-6],[px+2,py-12],[px+5,py-2],[px+2,py+4]]);
    }
  } else if(tile.type==="magnet"){
    circle(ctx,cx,cy,active?53:42,null,feature.color,2);
    circle(ctx,cx,cy,active?25:20,"#8469c940","#e2d2ff",2);
    for(let i=0;i<8;i++){
      const angle=i*TAU/8,r=active?46:58,px=cx+Math.cos(angle)*r,py=cy+Math.sin(angle)*r;
      const direction=state.direction>0?-1:1;
      const tx=px+Math.cos(angle)*direction*13,ty=py+Math.sin(angle)*direction*13;
      line(ctx,"#d4b8ff",2,px,py,tx,ty);fill(ctx,"#f1e7ff",tx-2,ty-2,4,4);
    }
  }
  drawElementalPylon(ctx,controlX,controlY,feature.color,state,time,reducedMotion);
  const status=state.phase==="ready"?"E 操作":warning?"即将激活":active?"作用中":Math.max(0,Math.ceil(state.readyAt-time))+" 秒";
  // Place pylon prompt below the pedestal (not above) so it never collides with the north exit signboard
  terrainLabel(ctx,feature.name+" · "+status,controlX,controlY+28,feature.color);
  if(tile.type==="current") terrainLabel(ctx,state.direction>0?"水流 →":"← 水流",cx,y+h+10,feature.color);
  else if(tile.type==="magnet") terrainLabel(ctx,state.direction>0?"吸引极":"排斥极",cx,y+h+10,feature.color);
  else if(warning) terrainLabel(ctx,"即将激活 · 注意站位",cx,y+h+10,"#fff1b0");
  ctx.restore();
}

function drawRegionalTerrain(ctx,run,time,reducedMotion) {
  const state=run.terrainState;
  for (const tile of run.layout?.terrain||[]) {
    if (tile.type==="cart"&&state?.cart) drawMinecart(ctx,tile,state.cart,time);
    else if (tile.type==="conductive"&&state?.water) drawConductivePool(ctx,tile,state.water,time,reducedMotion);
    else if (tile.type==="ice") drawIcePatch(ctx,tile);
    else if(REGIONAL_FEATURES[tile.type]&&state?.regional) drawRegionalFeature(ctx,tile,state.regional,time,reducedMotion);
  }
}
