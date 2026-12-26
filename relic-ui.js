"use strict";

const relicUI={tab:"equip",owner:"",selected:null,slot:"all",set:"all",quality:"all",page:0,search:"",
  region:"mondstadt",domainSet:null,level:1,catalogSet:"adventurer",reforge:"",confirm:null,note:""};

function relicEscape(value) {
  return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
}

function relicIcon(set,slot) {
  return "relic-art/" + set.id + "-" + slot + ".png?v=hd46";
}

function relicItemImage(item,size="") {
  const set=RELIC_BY_ID.get(item.set);
  return `<img class="relic-icon ${size}" src="${relicIcon(set,item.slot)}" alt="${set.name}·${RELIC_SLOT_LABEL[item.slot]}" style="--relic-color:${RELIC_RARITY_COLORS[item.rarity]}">`;
}

function relicButton(label,id,disabled=false,primary=false) {
  return `<button type="button" class="relic-button${primary?" primary":""}" data-relic-action="${id}"${disabled?" disabled":""}>${label}</button>`;
}

function relicOption(value,label,selected) {
  return `<option value="${relicEscape(value)}"${selected===value?" selected":""}>${relicEscape(label)}</option>`;
}

function relicOwnerOptions() {
  return '<optgroup label="主角">'+PORTRAIT_FILES.map(entry=>relicOption("hero:"+entry[0],entry[0],relicUI.owner)).join("")+'</optgroup>'+
    '<optgroup label="伙伴">'+PARTNER_ROSTER.map(entry=>relicOption("partner:"+entry.id,entry.name,relicUI.owner)).join("")+"</optgroup>";
}

function relicSetStatus(owner=relicUI.owner) {
  const loadout=relicLoadout(owner);
  if(!loadout.counts.size) return '<span class="relic-muted">尚未装备</span>';
  return [...loadout.counts].map(([id,count])=>{
    const set=RELIC_BY_ID.get(id);
    const active=count>=2||set.slots.length===1;
    const tier=set.slots.length===1?"单件生效":count>=4?"四件生效":count>=2?"两件生效":"未激活";
    return `<span class="relic-set-tag${active?" active":""}" title="${relicEscape(relicRuleText(set))}">${set.name} ${count}/${set.slots.length===1?1:4} · ${tier}</span>`;
  }).join("");
}

function relicComparison(item,owner) {
  if (relicWearer(item.id)===owner) return "";
  const current=relicLoadout(owner);
  const replaced=current.items.find(piece=>piece.slot===item.slot);
  const projectedProfile={...relicProfile,equipped:{...relicProfile.equipped,
    [owner]:{...relicProfile.equipped[owner],[item.slot]:item.id}}};
  const projected=relicLoadout(owner,projectedProfile);
  const changes=[...new Set([...Object.keys(current.stats),...Object.keys(projected.stats)])].map(key=>{
    const cap=RELIC_STAT_CAPS[key]||25;
    const oldValue=Math.min(current.stats[key]||0,cap),newValue=Math.min(projected.stats[key]||0,cap);
    return {key,delta:Math.round((newValue-oldValue)*10)/10};
  }).filter(change=>change.delta!==0);
  const activeTier=(loadout,id)=>{
    const count=loadout.counts.get(id)||0;
    return RELIC_BY_ID.get(id).slots.length===1 ? (count?1:0) : count>=4?4:count>=2?2:0;
  };
  const tiers=[...new Set([...current.counts.keys(),...projected.counts.keys()])].map(id=>({
    name:RELIC_BY_ID.get(id).name,old:activeTier(current,id),next:activeTier(projected,id)
  })).filter(tier=>tier.old!==tier.next);
  const stats=changes.map(({key,delta})=>`<span class="${delta>0?"gain":"loss"}">${RELIC_STAT_LABEL[key]} ${delta>0?"+":""}${delta.toFixed(1)}%</span>`).join("");
  const setChanges=tiers.map(tier=>`<span class="${tier.next>tier.old?"gain":"loss"}">${tier.name} · ${tier.old?(tier.old+"件"):"未激活"} → ${tier.next?(tier.next+"件"):"未激活"}</span>`).join("");
  return `<div class="relic-compare"><strong>换装预览</strong><small>${replaced?"替换 "+RELIC_BY_ID.get(replaced.set).name+" +"+replaced.level:"填补空位"}</small>
    <div class="relic-compare-values">${stats||'<span>属性总值无变化</span>'}</div>
    ${setChanges?`<div class="relic-compare-values">${setChanges}</div>`:""}</div>`;
}

function relicEquipmentPanel() {
  const equipped=relicEquipped(relicUI.owner);
  const slots=RELIC_SLOTS.map(slot=>{
    const item=equipped.find(piece=>piece.slot===slot);
    return `<div class="relic-equipped-slot"><button type="button" class="relic-equipped-icon" data-relic-action="${item?"select:"+item.id:"slot:"+slot}">${item?
      relicItemImage(item):`<span class="relic-empty">${RELIC_SLOT_LABEL[slot]}</span>`}<small>${RELIC_SLOT_LABEL[slot]}${item?" · +"+item.level:""}</small></button>
      ${item?relicButton("卸下","unequip:"+slot):""}</div>`;
  }).join("");
  const loadout=relicLoadout(relicUI.owner);
  const stats=Object.entries(loadout.stats)
    .map(([key,value])=>`${RELIC_STAT_LABEL[key]} +${Math.min(RELIC_STAT_CAPS[key]||25,value).toFixed(1)}%`).join(" · ");
  const presets=relicProfile.presets[relicUI.owner]||[];
  const presetButtons=[0,1,2].map(n=>`<div class="relic-preset"><span>搭配 ${n+1}</span>${relicButton("保存","savepreset:"+n,!equipped.length)}
    ${relicButton("应用","applypreset:"+n,!presets[n])}</div>`).join("");
  return `<section class="relic-equipped"><div class="relic-owner-row"><label>配装对象 <select data-relic-field="owner">${relicOwnerOptions()}</select></label>
    ${relicButton("补齐空位","auto")}</div><div class="relic-slot-grid">${slots}</div>
    <div class="relic-set-tags">${relicSetStatus()}</div><small class="relic-stats-line">${stats||"装备后显示战斗属性"}${relicUI.owner.startsWith("partner:")?" · 伙伴生命、护甲、减伤及闪避属性部分共享给主角":""}</small>
    ${loadout.rules.length?`<details class="relic-active-rules"><summary>已激活套装效果（${loadout.rules.length}）</summary>${loadout.rules.map(set=>`<p><strong>${set.name}</strong> · ${relicRuleText(set)}</p>`).join("")}</details>`:""}
    <div class="relic-presets">${presetButtons}<small>预设记录装备实例，应用时会转移相应圣遗物。</small></div></section>`;
}

function relicInventoryList() {
  const query=relicUI.search.trim().toLowerCase();
  const filtered=relicProfile.items.filter(item=>{
    const set=RELIC_BY_ID.get(item.set);
    return (relicUI.slot==="all"||item.slot===relicUI.slot)&&(relicUI.set==="all"||item.set===relicUI.set)&&
      (relicUI.quality==="all"||item.rarity===Number(relicUI.quality))&&
      (!query||(set.name+RELIC_SLOT_LABEL[item.slot]+relicWearer(item.id)).toLowerCase().includes(query));
  }).sort((a,b)=>b.rarity-a.rarity||b.level-a.level||Number(b.id.slice(1))-Number(a.id.slice(1)));
  const pages=Math.max(1,Math.ceil(filtered.length/24));
  relicUI.page=Math.max(0,Math.min(pages-1,relicUI.page));
  const items=filtered.slice(relicUI.page*24,relicUI.page*24+24);
  return `<div class="relic-inventory-grid">${items.length?items.map(item=>{
    const set=RELIC_BY_ID.get(item.set),wearer=relicWearer(item.id);
    return `<button type="button" class="relic-piece${relicUI.selected===item.id?" selected":""}" data-relic-action="select:${item.id}" style="--relic-color:${RELIC_RARITY_COLORS[item.rarity]}" title="${set.name} · ${RELIC_SLOT_LABEL[item.slot]}">
      ${relicItemImage(item)}<b>+${item.level}</b><small>${set.name}</small><span>${wearer?"已装备":item.locked?"已锁定":RELIC_SLOT_LABEL[item.slot]}</span></button>`;
  }).join(""):'<p class="relic-muted">当前筛选下没有圣遗物，请调整筛选或挑战秘境。</p>'}</div>
    <div class="relic-pagination">${relicButton("上一页","page:-1",relicUI.page===0)}<span>${filtered.length} 件 · ${relicUI.page+1}/${pages}</span>${relicButton("下一页","page:1",relicUI.page===pages-1)}</div>`;
}

function relicDetail() {
  const item=relicItem(relicUI.selected);
  if(!item) return '<section class="relic-detail"><h4>装备详情</h4><p class="relic-muted">选择一件圣遗物，查看词条与套装效果。</p></section>';
  const set=RELIC_BY_ID.get(item.set),wearer=relicWearer(item.id);
  const subs=item.subs.map(sub=>`<li>${RELIC_STAT_LABEL[sub.stat]} <b>+${relicSubValue(item,sub)}%</b></li>`).join("");
  const reforgeChoices=RELIC_SUB_STATS.filter(stat=>stat!==item.main&&!item.subs.some(sub=>sub.stat===stat));
  if(!reforgeChoices.includes(relicUI.reforge)) relicUI.reforge=reforgeChoices[0]||"";
  const equipLabel=wearer===relicUI.owner?"已装备":wearer?"转给 "+relicOwnerLabel(relicUI.owner):"装备到 "+relicOwnerLabel(relicUI.owner);
  const cost=relicUpgradeCost(item);
  const nextMain=item.level<20?Math.round((relicMainValue({...item,level:item.level+1})-relicMainValue(item))*10)/10:0;
  const ownerStats=wearer?relicLoadout(wearer).stats:{};
  const cap=RELIC_STAT_CAPS[item.main]||25;
  const effective=wearer?Math.max(0,Math.min(nextMain,cap-(ownerStats[item.main]||0))):nextMain;
  return `<section class="relic-detail"><header>${relicItemImage(item,"large")}<div><h4>${set.name} · ${RELIC_SLOT_LABEL[item.slot]}</h4><span class="relic-stars" style="color:${RELIC_RARITY_COLORS[item.rarity]}">${"★".repeat(item.rarity)} · +${item.level}/20</span>
    <small>${wearer?"装备于 "+relicEscape(relicOwnerLabel(wearer)):"仓库中"}</small></div></header>
    <div class="relic-main-stat">${RELIC_STAT_LABEL[item.main]}<strong>+${relicMainValue(item)}%</strong></div>
    <ul class="relic-substats">${subs}</ul>
    <div class="relic-set-detail"><strong>${set.name}</strong><p>${set.slots.length===1?"单件":"2件"} ${RELIC_STAT_LABEL[set.stat]} +${set.value}%</p><p>${set.slots.length===1?"单件效果":"4件效果"} · ${relicRuleText(set)}</p></div>
    ${relicComparison(item,relicUI.owner)}
    ${item.level<20?`<div class="relic-upgrade-preview"><strong>强化下一级</strong><small>${RELIC_STAT_LABEL[item.main]} +${nextMain.toFixed(1)}% ${wearer?"· 当前有效提升 +"+effective.toFixed(1)+"%":""}${(item.level+1)%5===0?" · 同时新增或提升副词条":""}</small></div>`:""}
    <div class="relic-detail-actions">${relicButton(equipLabel,"equip",wearer===relicUI.owner,true)}
      ${relicButton("强化 1 级 · "+cost+"尘","upgrade:1",item.level>=20||relicProfile.dust<cost)}
      ${relicButton("连续强化","upgrade:20",item.level>=20||relicProfile.dust<cost)}
      ${relicButton(item.locked?"解锁":"锁定","lock")}</div>
    <div class="relic-reforge"><label>定向重塑 <select data-relic-field="reforge">${reforgeChoices.map(key=>relicOption(key,RELIC_STAT_LABEL[key],relicUI.reforge)).join("")}</select></label>
      ${relicButton("重塑 · 24尘 + 1印","reforge",item.level<5||item.locked||relicProfile.dust<24||relicProfile.seals<1||!reforgeChoices.length)}<small>替换最低强化次数的副词条，保留强化等级。</small></div>
    ${relicButton(relicUI.confirm===item.id?"确认分解 · +"+relicSalvageValue(item)+"尘":"分解 · +"+relicSalvageValue(item)+"尘","salvage",Boolean(wearer)||item.locked)}</section>`;
}

function relicEquipmentView() {
  return relicEquipmentPanel()+`<div class="relic-workspace"><section class="relic-inventory">
    <div class="relic-filters"><input data-relic-field="search" value="${relicEscape(relicUI.search)}" placeholder="搜索套装、部位或装备者" aria-label="搜索圣遗物">
      <select data-relic-field="slot">${relicOption("all","全部部位",relicUI.slot)}${RELIC_SLOTS.map(slot=>relicOption(slot,RELIC_SLOT_LABEL[slot],relicUI.slot)).join("")}</select>
      <select data-relic-field="quality">${relicOption("all","全部品质",relicUI.quality)}${[5,4,3].map(n=>relicOption(String(n),n+"星",relicUI.quality)).join("")}</select>
      <select data-relic-field="set">${relicOption("all","全部套装",relicUI.set)}${RELIC_SETS.map(set=>relicOption(set.id,set.name,relicUI.set)).join("")}</select></div>
      <div id="relic-inventory-list">${relicInventoryList()}</div></section>${relicDetail()}</div>`;
}

function relicCatalogView() {
  const selected=RELIC_BY_ID.get(relicUI.catalogSet)||RELIC_SETS[0];
  const entries=RELIC_SETS.map(set=>{
    const seen=set.slots.filter(slot=>relicProfile.seen.includes(set.id+"/"+slot)).length;
    return `<button type="button" class="relic-catalog-card${set===selected?" selected":""}" data-relic-action="catalog:${set.id}" style="--relic-color:${RELIC_RARITY_COLORS[set.rarity]}">
      ${relicItemImage({set:set.id,slot:set.slots[0],rarity:set.rarity})}<span><strong>${set.name}</strong><small>${set.rarity}星 · ${RELIC_REGION_NAMES[set.region]} · ${seen}/${set.slots.length}</small></span></button>`;
  }).join("");
  const icons=selected.slots.map(slot=>`<div class="relic-collection-piece${relicProfile.seen.includes(selected.id+"/"+slot)?" collected":""}">
    ${relicItemImage({set:selected.id,slot,rarity:selected.rarity},"large")}<small>${RELIC_SLOT_LABEL[slot]} · ${relicProfile.seen.includes(selected.id+"/"+slot)?"已收集":"未收集"}</small></div>`).join("");
  return `<div class="relic-catalog-layout"><section class="relic-catalog-list">${entries}</section><section class="relic-detail">
    <h4>${selected.name}</h4><p>${RELIC_REGION_NAMES[selected.region]} · ${selected.rarity} 星</p><div class="relic-collection">${icons}</div>
    <div class="relic-set-detail"><p>${selected.slots.length===1?"单件":"2件"} · ${RELIC_STAT_LABEL[selected.stat]} +${selected.value}%</p><p>${selected.slots.length===1?"单件效果":"4件"} · ${relicRuleText(selected)}</p></div>
    ${relicButton("前往指定套装秘境","target:"+selected.id,false,true)}</section></div>`;
}

function relicDomainView() {
  const sets=relicRegionSets(relicUI.region);
  if(!sets.some(set=>set.id===relicUI.domainSet)) relicUI.domainSet=sets[0]?.id;
  const set=RELIC_BY_ID.get(relicUI.domainSet),unlocked=relicDomainLevel(relicUI.region);
  relicUI.level=Math.min(relicUI.level,unlocked);
  const level=relicUI.level,region=relicUI.region;
  const scene=AREAS[region].scenes[set.index%AREAS[region].scenes.length];
  return `<div class="relic-domain-layout"><section><h4>选择秘境地区</h4><div class="relic-regions">${Object.entries(RELIC_REGION_NAMES).map(([id,name])=>
    relicButton(name,"region:"+id,false,id===region)).join("")}</div><h4>指定获取套装</h4><div class="relic-domain-sets">${sets.map(item=>
      `<button type="button" class="relic-catalog-card${item===set?" selected":""}" data-relic-action="domainset:${item.id}" style="--relic-color:${RELIC_RARITY_COLORS[item.rarity]}">${relicItemImage({set:item.id,slot:item.slots[0],rarity:item.rarity})}<span><strong>${item.name}</strong><small>${item.rarity}星 · ${item.slots.length} 件</small></span></button>`).join("")}</div></section>
    <section class="relic-detail"><img class="relic-domain-art" src="${encodeURI(scene.image)}" alt="${scene.name}"><h4>${scene.name} · 遗迹试炼</h4>
      <div class="relic-levels">${[1,2,3].map(n=>relicButton(["","入门","精英","深境"][n]+(n>unlocked?" · 锁定":""),"level:"+n,n>unlocked,n===level)).join("")}</div>
      <p>地区通关 ${relicProfile.clears[region]||0} 次 · 通关 1/3 次解锁下一阶</p>
      <p>胜利获得 ${level+1} 件 ${set.name}（最高 ${Math.min(set.rarity,level+2)} 星）及 ${14+level*8} 遗尘${level>=2?"、1枚精铸印":""}。试炼需要清理 ${level===3?3:2} 波地区敌人。</p>
      ${relicButton("进入秘境挑战","start-domain",false,true)}</section></div>`;
}

function showRelicPanel(tab="equip",owner=null) {
  if(!run.hub||run.mode!=="route") return;
  relicUI.tab=tab;
  if(owner) relicUI.owner=owner;
  if(!relicUI.owner) relicUI.owner="hero:"+selectedPortrait[0];
  const selected=RELIC_BY_ID.get(relicUI.catalogSet);
  if(!selected) relicUI.catalogSet=RELIC_SETS[0].id;
  if(!relicItem(relicUI.selected)) relicUI.selected=relicProfile.items[0]?.id||null;
  const content=tab==="catalog"?relicCatalogView():tab==="domain"?relicDomainView():relicEquipmentView();
  setView(`<section class="relic-panel" aria-label="圣遗物养成"><header class="relic-title"><div><h3>遗珍鉴藏 · 圣遗物</h3><p>库存 ${relicProfile.items.length}/${RELIC_CAPACITY} · 图鉴 ${relicProfile.seen.length}/309 · 遗尘 <b>${relicProfile.dust}</b> · 精铸印 <b>${relicProfile.seals}</b></p></div>
    ${relicButton("返回庭院","exit")}</header>
    <nav class="relic-tabs">${relicButton("装备与强化","tab:equip",false,tab==="equip")}${relicButton("65套收藏图鉴","tab:catalog",false,tab==="catalog")}${relicButton("地区秘境","tab:domain",false,tab==="domain")}</nav>
    ${relicSaveError?'<div class="relic-note" role="alert">浏览器未能写入存档，本次变更仅保存在当前页面。</div>':""}
    ${relicUI.note?`<div class="relic-note" role="status">${relicEscape(relicUI.note)}</div>`:""}<div class="relic-body">${content}</div></section>`,"relic-overlay");
}

function handleRelicAction(button) {
  const id=button.dataset.relicAction;
  if(!id) return false;
  if(id==="retry-domain"&&run.relicDomain) {
    startRelicDomain(run.relicDomain.region,run.relicDomain.set,run.relicDomain.level);return true;
  }
  if(!run.hub||run.mode!=="route") return true;
  const [kind,value]=id.split(":");
  let note="";
  if(kind==="exit"){relicUI.confirm=null;relicUI.note="";leaveHubPanel();return true;}
  if(kind==="tab") relicUI.tab=value;
  else if(kind==="select") {relicUI.selected=value;relicUI.confirm=null;}
  else if(kind==="slot") {relicUI.slot=value;relicUI.page=0;}
  else if(kind==="page") relicUI.page+=Number(value);
  else if(kind==="auto") {relicAutoEquip(relicUI.owner);note="已补齐可用空位";}
  else if(kind==="savepreset") {note=relicSavePreset(relicUI.owner,Number(value))?"搭配预设已保存":"预设保存失败";}
  else if(kind==="applypreset") {const n=relicApplyPreset(relicUI.owner,Number(value));note=n?"已恢复 "+n+" 件预设装备":"预设中的装备不可用";}
  else if(kind==="equip") {note=relicEquip(relicUI.owner,relicUI.selected)?"装备已保存":"装备存档未成功";}
  else if(kind==="unequip") {note=relicUnequip(relicUI.owner,value)?"圣遗物已卸下":"卸下存档未成功";}
  else if(kind==="upgrade") {const n=relicUpgrade(relicUI.selected,Number(value));note=n?"强化成功 · 等级 +"+n:"材料不足或已满级";}
  else if(kind==="lock") {relicToggleLock(relicUI.selected);note=relicItem(relicUI.selected)?.locked?"已锁定":"已解除锁定";}
  else if(kind==="salvage") {
    if(relicUI.confirm!==relicUI.selected) {relicUI.confirm=relicUI.selected;note="再次点击确认分解";}
    else {note=relicSalvage(relicUI.selected)?"分解成功，材料已到账":"无法分解已装备或锁定的圣遗物";relicUI.confirm=null;}
  }
  else if(kind==="reforge") {note=relicReforge(relicUI.selected,relicUI.reforge)?"副词条重塑成功":"当前无法重塑";}
  else if(kind==="catalog") relicUI.catalogSet=value;
  else if(kind==="target") {const set=RELIC_BY_ID.get(value);relicUI.region=set.region;relicUI.domainSet=value;relicUI.tab="domain";}
  else if(kind==="region") {relicUI.region=value;relicUI.domainSet=null;relicUI.level=1;}
  else if(kind==="domainset") relicUI.domainSet=value;
  else if(kind==="level") relicUI.level=Number(value);
  else if(kind==="start-domain"){startRelicDomain(relicUI.region,relicUI.domainSet,relicUI.level);return true;}
  relicUI.note=note;showRelicPanel(relicUI.tab);return true;
}

function handleRelicField(event) {
  const field=event.target.dataset.relicField;
  if(!field) return;
  relicUI[field]=event.target.value;
  relicUI.page=0;
  if(field==="search") {
    const list=document.getElementById("relic-inventory-list");
    if(list) list.innerHTML=relicInventoryList();
  } else if(field!=="reforge") showRelicPanel(relicUI.tab);
}

function startRelicDomain(region,setId,level) {
  const set=RELIC_BY_ID.get(setId);
  if(!set||set.region!==region||level<1||level>relicDomainLevel(region)||
     !["route","relic-end","lost"].includes(run.mode)) return;
  enableAudio();
  run=newRun("scout",selectedPortrait);
  Object.assign(run.feel,combatPreferences);
  run.route=[region];
  run.relicDomain={region,set:setId,level,completed:false};
  run.partner=makePartner(selectedPartner,run.time,partnerSetup.weapons[selectedPartner?.id],partnerSetup.auto,partnerSetup.autoBurst);
  if(starterWeapon&&canEquipWeapon(run,starterWeapon)) equipWeapon(run,starterWeapon);
  prepareRelicLoadout(run,selectedPortrait[0],selectedPartner);
  const layout=AREAS[region].scenes[set.index%AREAS[region].scenes.length].layout;
  const deck=shuffled(REGION_MONSTER_POOLS[region]);
  const waves=[regionEncounter(region,level+1,deck,layout),regionEncounter(region,level+2,deck,layout)];
  if(level===3) waves.push(regionEncounter(region,4,deck,layout));
  const room={key:"relic-domain",type:"battle",col:0,row:0,name:set.name+" · 遗迹试炼",layout,links:{},seen:false,cleared:false,claimed:false,
    waves,enemies:waves[0],drops:[],purchases:new Set()};
  run.district={id:region,nodes:[room]};
  syncPlayerAvatar();clearInput();preloadRegionalScenes(region);
  visitRoom(run,room,null,{x:480,y:430});
  lastView=null;updateView();
}

function showRelicDomainResult() {
  const domain=run.relicDomain,success=domain.completed,set=RELIC_BY_ID.get(domain.set);
  const loot=success?(domain.loot||[]):[];
  const details=success?`<p>获得 ${loot.length} 件圣遗物 · 遗尘 +${domain.dust} · 精铸印 +${domain.seals}</p><div class="relic-result-grid">${loot.map(item=>
    `<div>${relicItemImage(item,"large")}<strong>${RELIC_SLOT_LABEL[item.slot]} · ${item.rarity}星</strong><small>${RELIC_STAT_LABEL[item.main]} +${relicMainValue(item)}%</small></div>`).join("")}</div>`:
    "<p>本次试炼未完成。可调整装备、伙伴和走位后再次挑战。</p>";
  setText("objective",success?"秘境奖励已存入仓库":"秘境挑战结束");
  setView(dialog(set.name+(success?" · 试炼完成":" · 试炼结束"),details+`<p>${relicBattleSummary(run)}</p>`,
    relicButton("再战一次","retry-domain",false,true)+action("返回尘歌壶","route",false)),"relic-result-overlay");
}
