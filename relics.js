"use strict";

const RELIC_STORAGE_KEY = "frostline-relics-v1";
const RELIC_CAPACITY = 1500;
const RELIC_LEVEL_MAX = 20;
let relicSaveError=false;

function relicInteger(value,fallback=0,max=999999) {
  return Number.isFinite(value)?Math.max(0,Math.min(max,Math.floor(value))):fallback;
}

function relicMainValue(item) {
  const factor={3:.64,4:.83,5:1}[item.rarity]||.64;
  return Math.round((1.8+item.level*.25)*factor*10)/10;
}

function relicSubValue(item,sub) {
  const factor={3:.55,4:.78,5:1}[item.rarity]||.55;
  return Math.round((.7+sub.rank*.52)*factor*10)/10;
}

function relicRandom(items) {
  return items[Math.floor(Math.random()*items.length)];
}

function newRelicItem(profile,set,slot,rarity=set.rarity) {
  const main=relicRandom(RELIC_MAIN_STATS[slot]);
  const available=RELIC_SUB_STATS.filter(stat=>stat!==main);
  const subs=[];
  for (let n=0;n<Math.max(1,rarity-2);n++) {
    const stat=relicRandom(available);
    available.splice(available.indexOf(stat),1);
    subs.push({stat,rank:0});
  }
  return {id:"r"+(++profile.nextId),set:set.id,slot,rarity,level:0,main,subs,locked:false};
}

function freshRelicProfile() {
  const profile={version:1,nextId:0,dust:70,seals:3,forgeMarks:2,refinements:{},items:[],equipped:{},presets:{},seen:[],clears:{},totalFound:0,adventureRewards:{}};
  for(const slot of RELIC_SLOTS) {
    const set=RELIC_BY_ID.get(slot==="crown"?"lucky":"adventurer");
    addRelicItem(profile,set,slot,3);
  }
  return profile;
}

function loadRelicProfile() {
  try {
    const stored=JSON.parse(localStorage.getItem(RELIC_STORAGE_KEY));
    if (!stored || stored.version!==1 || !Array.isArray(stored.items)) return freshRelicProfile();
    const profile={version:1,nextId:relicInteger(stored.nextId),dust:relicInteger(stored.dust),
      seals:relicInteger(stored.seals),forgeMarks:relicInteger(stored.forgeMarks,2),refinements:{},items:[],equipped:{},presets:{},seen:[],clears:{},totalFound:relicInteger(stored.totalFound),adventureRewards:{}};
    for(const [key,value] of Object.entries(stored.adventureRewards||{}).slice(-500))if(value&&Array.isArray(value.items)&&typeof value.text==="string")profile.adventureRewards[key]=value;
    for(const [id,level] of Object.entries(stored.refinements||{}))if(WEAPONS[id]?.number)profile.refinements[id]=Math.max(1,relicInteger(level,1,5));
    const ids=new Set();
    for(const item of stored.items.slice(0,RELIC_CAPACITY)) {
      const set=RELIC_BY_ID.get(item?.set);
      if(!set||!set.slots.includes(item.slot)||!/^r\d+$/.test(item.id)||ids.has(item.id)) continue;
      const rarity=Math.min(set.rarity,Math.max(3,relicInteger(item.rarity,3,5)));
      const main=RELIC_MAIN_STATS[item.slot].includes(item.main)?item.main:RELIC_MAIN_STATS[item.slot][0];
      const subs=[],names=new Set([main]);
      for(const sub of Array.isArray(item.subs)?item.subs.slice(0,4):[]) {
        if(!RELIC_SUB_STATS.includes(sub.stat)||names.has(sub.stat)) continue;
        names.add(sub.stat);subs.push({stat:sub.stat,rank:relicInteger(sub.rank,0,4)});
      }
      const level=relicInteger(item.level,0,RELIC_LEVEL_MAX);
      const safe={id:item.id,set:set.id,slot:item.slot,rarity,level,main,subs,locked:item.locked===true};
      profile.items.push(safe);ids.add(safe.id);
      profile.nextId=Math.max(profile.nextId,Number(safe.id.slice(1)));
    }
    const seenKeys=new Set(RELIC_PIECE_TYPES.map(type=>type.key));
    profile.seen=Array.isArray(stored.seen)?[...new Set(stored.seen.filter(key=>seenKeys.has(key)))]:[];
    for(const item of profile.items) if(!profile.seen.includes(item.set+"/"+item.slot)) profile.seen.push(item.set+"/"+item.slot);
    const used=new Set();
    const items=new Map(profile.items.map(item=>[item.id,item]));
    for(const [owner,slots] of Object.entries(stored.equipped||{})) {
      if(!/^hero:.+|^partner:.+/.test(owner)||!slots||typeof slots!=="object") continue;
      const equip={};
      for(const slot of RELIC_SLOTS) {
        const item=items.get(slots[slot]);
        if(item?.slot===slot&&!used.has(item.id)) {equip[slot]=item.id;used.add(item.id);}
      }
      if(Object.keys(equip).length) profile.equipped[owner]=equip;
    }
    for(const [owner,saved] of Object.entries(stored.presets||{})) {
      if(!/^hero:.+|^partner:.+/.test(owner)||!Array.isArray(saved)) continue;
      profile.presets[owner]=[0,1,2].map(n=>{
        if(!saved[n]||typeof saved[n]!=="object") return null;
        const preset={};
        for(const slot of RELIC_SLOTS) {
          const item=items.get(saved[n][slot]);
          if(item?.slot===slot) preset[slot]=item.id;
        }
        return Object.keys(preset).length?preset:null;
      });
    }
    for(const region of Object.keys(RELIC_REGION_NAMES)) profile.clears[region]=relicInteger(stored.clears?.[region],0,100000);
    return profile;
  } catch {return freshRelicProfile();}
}

function saveRelicProfile() {
  try {localStorage.setItem(RELIC_STORAGE_KEY,JSON.stringify(relicProfile));relicSaveError=false;return true;}
  catch {relicSaveError=true;return false;}
}

function weaponRefinementLevel(id,levels=relicProfile.refinements) {
  return Math.max(1,Math.min(5,Number(levels?.[id])||1));
}

function weaponRefinementCost(id) {
  const level=weaponRefinementLevel(id);
  return level>=5?0:level*2;
}

function refineWeapon(id) {
  const weapon=WEAPONS[id],cost=weaponRefinementCost(id);
  if(!weapon?.number||!cost||relicProfile.forgeMarks<cost)return false;
  const previous=relicProfile.refinements[id];
  relicProfile.forgeMarks-=cost;
  relicProfile.refinements[id]=weaponRefinementLevel(id)+1;
  if(saveRelicProfile())return true;
  relicProfile.forgeMarks+=cost;
  if(previous===undefined)delete relicProfile.refinements[id];else relicProfile.refinements[id]=previous;
  return false;
}

function weaponForgeScale(run,id) {
  const ref = weaponRefinementLevel(id, run.weaponRefinements || {});
  return 1 + (run.bag ? 0.10 : 0.03) * (ref - 1);
}

function relicOwnerLabel(owner) {
  if(owner?.startsWith("hero:")) return owner.slice(5);
  return PARTNERS.get(owner?.slice(8))?.name||"伙伴";
}

function relicItem(id) {
  return relicProfile.items.find(item=>item.id===id);
}

function relicWearer(id,profile=relicProfile) {
  for(const [owner,slots] of Object.entries(profile.equipped)) {
    if(Object.values(slots).includes(id)) return owner;
  }
  return null;
}

function relicEquipped(owner,profile=relicProfile) {
  const slots=profile.equipped[owner]||{};
  return RELIC_SLOTS.map(slot=>profile.items.find(item=>item.id===slots[slot]&&item.slot===slot)).filter(Boolean);
}

function relicEquip(owner,id) {
  const item=relicItem(id);
  if(!item||!/^hero:.+|^partner:.+/.test(owner)) return false;
  const previous=relicWearer(id);
  if(previous) delete relicProfile.equipped[previous][item.slot];
  (relicProfile.equipped[owner]||={})[item.slot]=id;
  return saveRelicProfile();
}

function relicUnequip(owner,slot) {
  if(!relicProfile.equipped[owner]?.[slot]) return false;
  delete relicProfile.equipped[owner][slot];
  return saveRelicProfile();
}

function addRelicItem(profile,set,slot,rarity=set.rarity) {
  const key=set.id+"/"+slot;
  if(!profile.seen.includes(key)) profile.seen.push(key);
  profile.totalFound++;
  if(profile.items.length>=RELIC_CAPACITY) {
    profile.dust+=8+3*rarity;
    return null;
  }
  const item=newRelicItem(profile,set,slot,rarity);
  profile.items.push(item);
  return item;
}

function relicUpgradeCost(item) {
  return 5+(item.rarity-3)*2+Math.floor(item.level/4)*3;
}

function relicUpgrade(id,steps=1) {
  const item=relicItem(id);
  if(!item) return 0;
  let upgraded=0;
  while(upgraded<steps&&item.level<RELIC_LEVEL_MAX&&relicProfile.dust>=relicUpgradeCost(item)) {
    relicProfile.dust-=relicUpgradeCost(item);
    item.level++;
    upgraded++;
    if(item.level%5===0) {
      const choices=RELIC_SUB_STATS.filter(stat=>stat!==item.main&&!item.subs.some(sub=>sub.stat===stat));
      if(item.subs.length<4&&choices.length) item.subs.push({stat:relicRandom(choices),rank:0});
      else if(item.subs.some(sub=>sub.rank<4)) relicRandom(item.subs.filter(sub=>sub.rank<4)).rank++;
    }
  }
  if(upgraded) saveRelicProfile();
  return upgraded;
}

function relicSalvageValue(item) {
  return 3+item.rarity*2+Math.floor(item.level*2.5);
}

function relicSalvage(id) {
  const item=relicItem(id);
  if(!item||item.locked||relicWearer(id)) return false;
  relicProfile.dust+=relicSalvageValue(item);
  if(item.rarity===5) relicProfile.seals++;
  relicProfile.items.splice(relicProfile.items.indexOf(item),1);
  return saveRelicProfile();
}

function relicReforge(id,stat) {
  const item=relicItem(id);
  if(!item||item.level<5||item.locked||relicProfile.dust<24||relicProfile.seals<1||
     !RELIC_SUB_STATS.includes(stat)||stat===item.main||item.subs.some(sub=>sub.stat===stat)) return false;
  const weakest=[...item.subs].sort((a,b)=>a.rank-b.rank)[0];
  if(!weakest) return false;
  relicProfile.dust-=24;relicProfile.seals--;
  weakest.stat=stat;
  return saveRelicProfile();
}

function relicToggleLock(id) {
  const item=relicItem(id);
  if(!item) return false;
  item.locked=!item.locked;
  return saveRelicProfile();
}

function relicAutoEquip(owner) {
  const current=relicProfile.equipped[owner]||{};
  // Fill empty slots first. This leaves manual set decisions intact.
  for(const slot of RELIC_SLOTS) {
    if(current[slot]) continue;
    const setCounts=new Map();
    for(const item of relicEquipped(owner)) setCounts.set(item.set,(setCounts.get(item.set)||0)+1);
    const candidates=relicProfile.items.filter(item=>item.slot===slot&&!relicWearer(item.id));
    const score=item=>item.rarity*4+item.level+(setCounts.get(item.set)||0)*7;
    candidates.sort((a,b)=>score(b)-score(a));
    if(candidates[0]) relicEquip(owner,candidates[0].id);
  }
}

function relicSavePreset(owner,index) {
  if(index<0||index>2||!relicEquipped(owner).length) return false;
  const presets=relicProfile.presets[owner]||= [null,null,null];
  presets[index]={...relicProfile.equipped[owner]};
  return saveRelicProfile();
}

function relicApplyPreset(owner,index) {
  const preset=relicProfile.presets[owner]?.[index];
  if(!preset) return 0;
  const pieces=RELIC_SLOTS.map(slot=>relicItem(preset[slot])).filter(Boolean);
  if(!pieces.length) return 0;
  // Unequip only pieces being moved. Missing or salvaged preset pieces leave
  // their current slot intact so a partial preset can still be used.
  for(const item of pieces) {
    const previous=relicWearer(item.id);
    if(previous) delete relicProfile.equipped[previous][item.slot];
    (relicProfile.equipped[owner]||={})[item.slot]=item.id;
  }
  saveRelicProfile();
  return pieces.length;
}

function relicLoadout(owner,profile=relicProfile) {
  const stats={},counts=new Map(),rules=[];
  const items=relicEquipped(owner,profile);
  const add=(key,value)=>{stats[key]=(stats[key]||0)+value;};
  for(const item of items) {
    add(item.main,relicMainValue(item));
    for(const sub of item.subs) add(sub.stat,relicSubValue(item,sub));
    counts.set(item.set,(counts.get(item.set)||0)+1);
  }
  for(const [id,count] of counts) {
    const set=RELIC_BY_ID.get(id);
    if(count>=2||set.slots.length===1) add(set.stat,set.value);
    if(count>=4||set.slots.length===1) rules.push(set);
  }
  return {owner,items:items.map(item=>({...item,subs:item.subs.map(sub=>({...sub}))})),stats,counts,rules,ready:new Map(),buffs:new Map(),activations:{}};
}

function relicRegionSets(region) {
  return RELIC_SETS.filter(set=>set.region===region);
}

function relicAward(run,set,count,rarityMin=3) {
  const found=[];
  for(let i=0;i<count;i++) {
    const rarity=Math.min(set.rarity,rarityMin);
    const missing=set.slots.filter(slot=>!relicProfile.seen.includes(set.id+"/"+slot));
    const slot=relicRandom(missing.length&&Math.random()<.80?missing:set.slots);
    const item=addRelicItem(relicProfile,set,slot,rarity);
    if(item) found.push(item);
  }
  run.relicLoot ||= [];
  run.relicLoot.push(...found);
  return found;
}

function relicRewardRoom(run,room) {
  if(!run.relicActive||room.relicRewarded||run.practice||run.elementTrial||run.terrainTrial||run.bossTrial||run.relicDomain) return;
  room.relicRewarded=true;
  const rewardKey=adventureRewardKey(run,room),already=rewardKey&&relicProfile.adventureRewards[rewardKey];
  if(already) {
    run.relicLoot||=[];
    const recorded=new Set(run.relicLoot.map(item=>item.id));
    run.relicLoot.push(...already.items.filter(item=>!recorded.has(item.id)));
    room.relicRewardText=already.text;
    return;
  }
  const region=run.district.id;
  const boss=room.type==="boss",elite=room.type==="elite";
  const sets=relicRegionSets(region);
  const rarity=boss||elite?5:run.areaIndex>=3?4:3;
  const eligible=sets.filter(set=>set.rarity>=rarity);
  const set=relicRandom(eligible.length?eligible:sets);
  const found=relicAward(run,set,boss?2:1,rarity);
  relicProfile.dust+=boss?24:elite?16:7;
  const marks=boss?3:elite?2:room.type==="cache"||room.key==="first"?1:0;
  relicProfile.forgeMarks+=marks;
  if(boss||elite) relicProfile.seals++;
  room.relicRewardText=found.length?`圣遗物入库 · ${set.name} ×${found.length} · 遗尘 +${boss?24:elite?16:7}`:
    "圣遗物仓库已满，掉落转换为遗尘";
  if(marks)room.relicRewardText+=" · 锻造印记 +"+marks;
  if(rewardKey) {
    relicProfile.adventureRewards[rewardKey]={items:found.map(item=>({...item,subs:item.subs.map(sub=>({...sub}))})),text:room.relicRewardText};
    const keys=Object.keys(relicProfile.adventureRewards);
    for(const key of keys.slice(0,Math.max(0,keys.length-500)))delete relicProfile.adventureRewards[key];
  }
  saveRelicProfile();
  run.events.push({type:"talent",name:"遗珍入库",detail:room.relicRewardText});
}

function adventureMaterialChoice(run,room,offer) {
  if(!offer.forgeMarks&&!offer.dust)return;
  const key=adventureRewardKey(run,room);
  const recordKey=key?key+"/materials/"+offer.id:null;
  if(recordKey&&relicProfile.adventureRewards[recordKey])return;
  const marks=offer.forgeMarks||0,dust=offer.dust||0;
  relicProfile.forgeMarks+=marks;relicProfile.dust+=dust;
  const text=[marks?"锻造印记 +"+marks:"",dust?"遗尘 +"+dust:""].filter(Boolean).join(" · ");
  if(recordKey)relicProfile.adventureRewards[recordKey]={items:[],text};
  saveRelicProfile();
  run.events.push({type:"message",text});
}

function relicDomainLevel(region) {
  const clears=relicProfile.clears[region]||0;
  return clears>=3?3:clears>=1?2:1;
}

function relicCompleteDomain(run) {
  const domain=run.relicDomain;
  if(!domain||domain.completed) return;
  domain.completed=true;
  const set=RELIC_BY_ID.get(domain.set);
  const count=domain.level+1;
  const grade=Math.min(set.rarity,domain.level+2);
  domain.loot=relicAward(run,set,count,grade);
  domain.dust=14+domain.level*8;
  domain.seals=domain.level>=2?1:0;
  relicProfile.dust+=domain.dust;
  relicProfile.seals+=domain.seals;
  relicProfile.clears[domain.region]=(relicProfile.clears[domain.region]||0)+1;
  saveRelicProfile();
}
