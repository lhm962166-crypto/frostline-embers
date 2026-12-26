"use strict";

const ELEMENT_INFO = {
  fire:{label:"火",color:"#ff8845"},water:{label:"水",color:"#52cfff"},
  ice:{label:"冰",color:"#c2f6ff"},lightning:{label:"雷",color:"#c29aff"},
  grass:{label:"草",color:"#a8de67"},wind:{label:"风",color:"#7bf1cf"},
  stone:{label:"岩",color:"#ffcf76"}
};
const REACTION_INFO = {
  freeze:{name:"冻结",color:"#b9f5ff"},shatter:{name:"碎冰",color:"#e6faff"},
  shock:{name:"感电",color:"#ce9bff"},overload:{name:"超载",color:"#ffb15c"},
  melt:{name:"融化",color:"#ffcc9c"},vapor:{name:"蒸发",color:"#a8d9ea"},
  burn:{name:"燃烧",color:"#f88957"},bloom:{name:"绽放",color:"#b9e96b"},
  hyperbloom:{name:"超绽放",color:"#bde882"},burgeon:{name:"烈绽放",color:"#ffb95a"},
  quicken:{name:"激化",color:"#c6eb82"},superconduct:{name:"超导",color:"#b8d9f4"},
  swirl:{name:"扩散",color:"#9ce7d2"},iceSwirl:{name:"冰扩散",color:"#beeefe"},
  crystal:{name:"结晶",color:"#edce90"},waterCrystal:{name:"水结晶",color:"#8bd6ec"}
};
const ELEMENT_PAIRS = {fireice:"melt",firewater:"vapor",grasswater:"bloom",
  icelightning:"superconduct",icewater:"freeze",lightningwater:"shock",
  firegrass:"burn",firelightning:"overload",grasslightning:"quicken"};

function normalizeElement(element) {
  return GAME_ELEMENT_AURAS[element] || ({electro:"lightning",anemo:"wind",dendro:"grass",geo:"stone",
    pyro:"fire",hydro:"water",cryo:"ice"})[element] || element || "";
}

function initializeEnemyElements(run,enemy) {
  enemy.elementInitialized=true;
  const element=enemyAura(enemy);
  if (element) enemy.talentAura={element,until:run.time+6};
}

function currentElementAura(enemy,now) {
  return enemy.talentAura?.until>now ? enemy.talentAura.element :
    enemy.elementInitialized ? "" : enemyAura(enemy);
}

function detectElementReaction(enemy,element,now,action={}) {
  element=normalizeElement(element);
  const frozen=enemy.rosterFrozenUntil>now;
  if(enemy.reactionBloom?.at>now){if(element==="lightning")return "hyperbloom";if(element==="fire")return "burgeon";}
  if (frozen && (action.kind==="charged" || action.kind==="plunge" || action.blunt)
      && (!element || element==="physical")) return "shatter";
  if (frozen && element==="fire") return "melt";
  const other=currentElementAura(enemy,now);
  if (!ELEMENT_INFO[element] || !other || other===element) return "";
  if (element==="wind" && ["ice","fire","water","lightning"].includes(other))
    return other==="ice"?"iceSwirl":"swirl";
  if (element==="stone" && ["ice","fire","water","lightning"].includes(other))
    return other==="water"?"waterCrystal":"crystal";
  return ELEMENT_PAIRS[[element,other].sort().join("")] || "";
}

function planElementalHit(run,enemy,action) {
  if (!action || ["reaction","relic","growth","partner-weapon"].includes(action.source) || run.mode!=="battle") return null;
  const basic=["normal","charged","plunge"].includes(action.kind);
  const infusion=run.player.talents?.buffs.get("infusion");
  const element=normalizeElement(action.element || (basic && infusion?.until>run.time ? infusion.element : ""));
  const reaction=detectElementReaction(enemy,element,run.time,action);
  return {element,reaction,actor:action.source==="terrain"?"terrain":action.kind==="partner"?"partner":"player"};
}

function elementalDamage(run,enemy,amount,origin,reaction,actor) {
  if (enemy.hp<=0 || run.bossScene) return 0;
  const before=enemy.hp;
  damageEnemy(run,enemy,amount*(1+(["player","partner"].includes(actor)?relicStat(run,"mastery",actor):0)/100),true,origin,false,
    {kind:"reaction",source:"reaction",noTalent:true,element:"physical",reaction});
  return before-enemy.hp;
}

function reactionEffect(run,enemy,reaction,options={}) {
  const info=REACTION_INFO[reaction];
  effect(run,"element-reaction",enemy.x,enemy.y,info.color,
    {reaction,life:.65,radius:options.radius||enemy.radius+30,...options});
}

function resolveElementalHit(run,enemy,plan,dealt,origin) {
  if (!plan || dealt<=0 || run.bossScene) return;
  const {element,reaction,actor}=plan, now=run.time;
  enemy.elementInitialized=true;
  if (!reaction) {
    if(enemy.reactionQuickenUntil>now&&["grass","lightning"].includes(element)&&!(enemy.reactionQuickenReady>now)){
      enemy.reactionQuickenReady=now+1.2;elementalDamage(run,enemy,12,origin||enemy,"quicken",actor);
    }
    if (ELEMENT_INFO[element] && !(enemy.rosterFrozenUntil>now && ["water","ice"].includes(element)))
      enemy.talentAura={element,until:now+5};
    return;
  }
  enemy.talentAura=null;
  if (reaction==="melt") enemy.rosterFrozenUntil=0;
  if(["player","partner"].includes(actor)) relicEvent(run,"reaction",actor,{enemy,reaction,element});
  if(actor==="player")triggerWeaponEvent(run,"reaction",{enemy,reaction,elemental:true});
  if(actor==="partner")partnerWeaponProc(run,"reaction",{enemy,reaction,elemental:true});
  growthReaction(run,enemy,actor,reaction);
  if (run.bossScene||!REACTION_INFO[reaction]) return;
  const record={reaction,actor,time:now,target:ENEMIES[enemy.kind].name,damage:0,hits:1};
  run.reactionCounts[reaction]=(run.reactionCounts[reaction]||0)+1;
  run.lastReaction=record;
  run.reactionHistory.push(record);
  if (run.reactionHistory.length>24) run.reactionHistory.shift();
  reactionEffect(run,enemy,reaction,{label:reaction==="freeze"&&ENEMIES[enemy.kind].boss?"霜滞":REACTION_INFO[reaction].name});
  sound(run,"reaction",{point:enemy,source:"reaction",reaction});
  if (reaction==="freeze" && enemy.hp>0) {
    const boss=ENEMIES[enemy.kind].boss;
    enemy.rosterFrozenUntil=now+(boss ? .9 : 2.2);
    if (boss) enemy.slow=Math.max(enemy.slow,.9);
    if (!boss) {
      enemy.mobAttack=null;
      enemy.move=null;
      enemy.mobWalking=false;
      enemy.wait=Math.max(enemy.wait,.5);
    }
  } else if (reaction==="shatter") {
    enemy.rosterFrozenUntil=0;
    record.damage+=elementalDamage(run,enemy,35,origin||enemy,"shatter",actor);
  } else if (reaction==="shock") {
    const chain=[enemy];
    while (chain.length<3) {
      const from=chain.at(-1);
      const next=run.enemies.filter(target=>target.hp>0 && !chain.includes(target)
        && ["water","lightning"].includes(currentElementAura(target,now))
        && distance(from,target)<=140 && crewClearPath(run,from,target))
        .sort((a,b)=>distance(from,a)-distance(from,b))[0];
      if (!next) break;
      chain.push(next);
      effect(run,"element-chain",from.x,from.y,"#d7b3ff",{toX:next.x,toY:next.y,life:.32});
    }
    record.hits=chain.length;
    for (const target of chain) {
      target.talentAura=null;
      record.damage+=elementalDamage(run,target,target===enemy?18:13,origin||enemy,"shock",actor);
      if (run.bossScene) break;
      if (target.hp>0) target.reactionShock={at:now+.62,record};
    }
  } else if (reaction==="overload") {
    const targets=[enemy,...run.enemies.filter(target=>target!==enemy && target.hp>0
      && distance(enemy,target)<=85+target.radius && crewClearPath(run,enemy,target))
      .sort((a,b)=>distance(enemy,a)-distance(enemy,b)).slice(0,5)];
    record.hits=targets.length;
    for (const target of targets) {
      record.damage+=elementalDamage(run,target,target===enemy?30:22,enemy,"overload",actor);
      if (run.bossScene) break;
      if (target.hp>0 && !ENEMIES[target.kind].boss) {
        const from=target===enemy?(origin||run.player):enemy;
        const angle=directionTo(from,target);
        slide(run,target,Math.cos(angle)*17,Math.sin(angle)*17);
      }
    }
  } else if(reaction==="melt"||reaction==="vapor") {
    record.damage+=elementalDamage(run,enemy,Math.min(28,Math.round(dealt*.42)),origin||enemy,reaction,actor);
  } else if(reaction==="burn") {
    enemy.reactionBurn={at:now+.55,ticks:3,record};
    record.damage+=elementalDamage(run,enemy,9,enemy,reaction,actor);
  } else if(reaction==="bloom") {
    enemy.reactionBloom={at:now+1.3,record};
  } else if(reaction==="hyperbloom"||reaction==="burgeon") {
    enemy.reactionBloom=null;
    const targets=run.enemies.filter(e=>e.hp>0&&distance(enemy,e)<=110&&crewClearPath(run,enemy,e)).slice(0,reaction==="burgeon"?4:2);
    record.hits=targets.length;
    for(const target of targets)record.damage+=elementalDamage(run,target,24,enemy,reaction,actor);
  } else if(reaction==="quicken") {
    enemy.reactionQuickenUntil=now+5;enemy.reactionQuickenReady=now+.8;
    record.damage+=elementalDamage(run,enemy,15,enemy,reaction,actor);
  } else if(reaction==="superconduct") {
    enemy.slow=Math.max(enemy.slow,1.1);
    record.damage+=elementalDamage(run,enemy,19,enemy,reaction,actor);
  } else if(reaction==="swirl"||reaction==="iceSwirl") {
    const targets=run.enemies.filter(e=>e.hp>0&&distance(enemy,e)<=125&&crewClearPath(run,enemy,e)).slice(0,4);
    record.hits=targets.length;
    for(const target of targets)record.damage+=elementalDamage(run,target,14,enemy,reaction,actor);
  } else if(reaction==="crystal"||reaction==="waterCrystal") {
    record.damage+=elementalDamage(run,enemy,16,enemy,reaction,actor);
  }
}

function stepElementStatus(run,enemy) {
  if (enemy.hp<=0) return;
  if (enemy.talentAura && enemy.talentAura.until<=run.time) enemy.talentAura=null;
  const burn=enemy.reactionBurn;
  if(burn&&burn.at<=run.time){
    burn.record.damage+=elementalDamage(run,enemy,7,enemy,"burn",burn.record.actor);
    burn.at=run.time+.55;if(--burn.ticks<=0)enemy.reactionBurn=null;
    reactionEffect(run,enemy,"burn",{radius:enemy.radius+14});
  }
  const bloom=enemy.reactionBloom;
  if(bloom&&bloom.at<=run.time){
    enemy.reactionBloom=null;
    const targets=run.enemies.filter(e=>e.hp>0&&distance(enemy,e)<100&&crewClearPath(run,enemy,e)).slice(0,3);
    bloom.record.hits=targets.length;for(const target of targets)bloom.record.damage+=elementalDamage(run,target,18,enemy,"bloom",bloom.record.actor);
    reactionEffect(run,enemy,"bloom",{radius:100});
  }
  const tick=enemy.reactionShock;
  if (tick && tick.at<=run.time) {
    enemy.reactionShock=null;
    tick.record.damage+=elementalDamage(run,enemy,9,enemy,"shock",tick.record.actor);
    reactionEffect(run,enemy,"shock",{radius:enemy.radius+12});
    sound(run,"reaction-tick",{point:enemy,source:"reaction",reaction:"shock"});
  }
}

function drawElementBadge(ctx,enemy,time) {
  if (enemy.hp<=0) return;
  const frozen=enemy.rosterFrozenUntil>time;
  const info=ELEMENT_INFO[currentElementAura(enemy,time)];
  const electric=enemy.reactionShock?.at>time;
  const status=enemy.reactionBurn?"burn":enemy.reactionBloom?"bloom":enemy.reactionQuickenUntil>time?"quicken":"";
  if (!frozen && !info && !electric&&!status) return;
  const color=frozen?ELEMENT_INFO.ice.color:electric?ELEMENT_INFO.lightning.color:status?REACTION_INFO[status].color:info.color;
  const label=frozen?(ENEMIES[enemy.kind].boss?"霜滞":"冻结"):electric?"感电":status?REACTION_INFO[status].name:info.label;
  const bSpec=ENEMIES[enemy.kind];
  const fallbackY=enemy.y-enemy.radius-(bSpec?.boss?84:62);
  const rawY=enemy._nameplateTop!=null?enemy._nameplateTop-11:fallbackY;
  const x=Math.round(enemy.x), y=Math.max(FIELD.top+6,Math.round(rawY));
  ctx.save();
  ctx.font="bold 11px sans-serif";
  ctx.textAlign="center";
  const width=Math.ceil(ctx.measureText(label).width)+10;
  fill(ctx,"#132337ed",x-width/2,y-9,width,15);
  fill(ctx,color,x-width/2,y+5,width,2);
  ctx.fillStyle=color;
  ctx.fillText(label,x,y+2);
  if (frozen) {
    const r=enemy.radius+5;
    circle(ctx,x,enemy.y+5,r,"#a8eeff19","#b9eeffc0",2);
    for (let i=0;i<5;i++) {
      const a=i*TAU/5;
      const px=x+Math.cos(a)*r, py=enemy.y+Math.sin(a)*r*.7;
      poly(ctx,"#a7eeffb0",[[px-3,py],[px,py-10],[px+4,py+1],[px,py+5]],"#d8fbff",1);
    }
  }
  ctx.restore();
}

function drawElementEffect(ctx,item) {
  const t=clamp(item.age/item.life,0,1), x=item.x, y=item.y;
  ctx.save();
  ctx.globalAlpha=Math.max(0,1-t);
  if (item.name==="element-chain") {
    const dx=item.toX-x,dy=item.toY-y;
    let lastX=x,lastY=y;
    for(let i=1;i<=7;i++){
      const f=i/7,offset=i===7?0:(i%2?8:-8);
      const px=x+dx*f+offset,py=y+dy*f-offset;
      line(ctx,item.color||"#9863ff",5,lastX,lastY,px,py);
      line(ctx,"#f3f9ed",1.5,lastX,lastY,px,py);
      lastX=px;lastY=py;
    }
  } else {
    const r=item.radius;
    if (item.reaction==="overload") {
      circle(ctx,x,y,r*(.25+t),null,"#ffcb79",5);
      circle(ctx,x,y,r*(.15+t*.7),"#ff852739","#ffefac",2);
    }
    for(let i=0;i<8;i++){
      const a=i*TAU/8, d=r*(.25+t*.8), px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.65;
      if(item.reaction==="shock"){
        line(ctx,"#d7aaff",3,x,y,px-5,py+8);
        line(ctx,"#f4dfff",2,px-5,py+8,px+4,py-4);
        line(ctx,"#d7aaff",3,px+4,py-4,px,py);
      } else if(["melt","vapor","burn"].includes(item.reaction)) {
        const rise=t*22,heat=item.reaction==="burn";
        fill(ctx,item.color,px-2,py-rise,5,7);
        line(ctx,heat?"#fff1a0":"#f1fcff",2,px-4,py-rise+5,px+3,py-rise-4);
        if(i%2===0)circle(ctx,px,py-rise,3+t*5,null,item.color,1);
      } else if(["bloom","hyperbloom","burgeon","quicken"].includes(item.reaction)) {
        const k=4+3*Math.sin(a+t*5);
        poly(ctx,item.color,[[px,py-k],[px+k,py],[px,py+k],[px-k,py]],"#e4f5aa",1);
        if(i%2===0)line(ctx,"#cfed8b",2,x,y,px,py);
      } else if(["swirl","iceSwirl"].includes(item.reaction)) {
        ctx.strokeStyle=item.color;ctx.lineWidth=2;ctx.beginPath();
        ctx.arc(x,y,d,a+t*3,a+t*3+.54);ctx.stroke();
      } else {
        const size=item.reaction==="overload"?5:7;
        poly(ctx,item.color,[[px,py-size],[px+size,py],[px,py+size],[px-size,py]],"#fff2db",1);
      }
    }
    if(item.label){
      ctx.font="bold 16px sans-serif";ctx.textAlign="center";
      ctx.strokeStyle="#101827";ctx.lineWidth=4;
      ctx.strokeText(item.label,x,y-25-t*25);
      ctx.fillStyle=item.color;ctx.fillText(item.label,x,y-25-t*25);
    }
  }
  ctx.restore();
}

function hasHostileDanger(run) {
  return run.mode==="battle" && (run.hazards.length>0 ||
    run.enemies.some(e=>e.hp>0 && ["windup","active"].includes(e.mobAttack?.phase)) ||
    run.shots.some(shot=>shot.owner==="enemy" || shot.enemy));
}
