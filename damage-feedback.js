"use strict";

const DAMAGE_FLOAT_COLORS = {
  physical:"#fff2dc", partner:"#8ce9cf", incoming:"#ff8d92",
  shield:"#8bddfc", reaction:"#eac3ff", terrain:"#84e5ce", relic:"#ffd48d", growth:"#9df2d3"
};

function formatDamageNumber(value) {
  if (value > 0 && value < .05) return "<0.1";
  if (value > 0 && value < 1) return value.toFixed(1);
  return String(Math.round(value));
}

function addDamageNumber(run, target, value, details = {}) {
  if (value <= 0 && !details.shield && !details.armor) return;
  const source = details.source || "player";
  const id = source === "incoming" ? "player" : target.id;
  const element = normalizeElement(details.element) || "physical";
  const signature = [id, source, element, details.critical, details.reaction, details.guarded, details.exposed,details.broken].join("/");
  const mergeWindow=source==="incoming"?.12:["growth","relic","terrain","reaction","partner"].includes(source)?.25:.18;
  const recent = run.damageNumbers.findLast(item => item.signature === signature && item.age < mergeWindow);
  if (recent) {
    recent.value += value;
    recent.shield += details.shield || 0;
    recent.armor += details.armor || 0;
    recent.hits++;
    recent.x=target.x;
    recent.y=target.y-target.radius-8;
    return;
  }
  const slot = run.damageNumbers.filter(item => item.id === id && item.age < .56).length;
  const offsets = [25,-25,51,-51,0];
  run.damageNumbers.push({
    signature, id, source, element, x:target.x, y:target.y-target.radius-8,
    value, shield:details.shield || 0, armor:details.armor || 0,
    critical:Boolean(details.critical), reaction:details.reaction,
    guarded:details.guarded, exposed:details.exposed,broken:details.broken,
    offset:offsets[slot % offsets.length], lift:Math.floor(slot / offsets.length)*19,
    age:0, life:details.critical ? 1.13 : .91, hits:1
  });
  if (run.damageNumbers.length > 72) run.damageNumbers.shift();
}

function stepDamageNumbers(run, dt) {
  for (const item of run.damageNumbers) item.age += dt;
  run.damageNumbers = run.damageNumbers.filter(item => item.age < item.life);
}

function damageNumberAppearance(item) {
  if (item.source === "incoming") return DAMAGE_FLOAT_COLORS.incoming;
  if (item.source === "reaction") return REACTION_INFO[item.reaction]?.color || DAMAGE_FLOAT_COLORS.reaction;
  if (item.element !== "physical" && ELEMENT_INFO[item.element]) return ELEMENT_INFO[item.element].color;
  if (item.source === "partner") return DAMAGE_FLOAT_COLORS.partner;
  if (item.source === "terrain") return DAMAGE_FLOAT_COLORS.terrain;
  if (item.source === "relic") return DAMAGE_FLOAT_COLORS.relic;
  if (item.source === "growth") return DAMAGE_FLOAT_COLORS.growth;
  return DAMAGE_FLOAT_COLORS.physical;
}

function damageNumberPriority(item) {
  if(item.source==="incoming")return 5;
  if(item.broken||item.critical)return 4;
  if(item.reaction||item.exposed||item.guarded)return 3;
  return item.source==="player"?2:item.source==="partner"?1:0;
}

function drawDamageNumbers(ctx, run, view, reducedMotion) {
  if (!run.damageNumbers.length) return;
  const occupied = [];
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const visible=[...run.damageNumbers].sort((a,b)=>damageNumberPriority(b)-damageNumberPriority(a)||a.age-b.age).slice(0,reducedMotion?20:32);
  for (const item of visible) {
    const progress = clamp(item.age / item.life, 0, 1);
    const alpha = progress < .68 ? 1 : (1-progress)/.32;
    const big = item.critical || item.source === "reaction" || item.broken || item.source==="incoming";
    const size = big ? 24 : 18;
    const pop = reducedMotion ? 0 : item.age < .16 ? Math.sin((item.age / .16) * Math.PI) * (big ? 9 : 4.5) : 0;
    const sign = item.source === "incoming" ? "-" : "";
    const value = item.value > 0 ? sign + formatDamageNumber(item.value) : "";
    const tag = [item.source === "partner" ? "伙伴" : item.source==="terrain"?"地形":item.source==="relic"?"圣遗物":item.source==="growth"?"强化":"",
      item.reaction ? REACTION_INFO[item.reaction]?.name : "",
      item.critical ? "暴击" : "", item.exposed ? "破绽" : "",
      item.broken?(item.source==="incoming"?"护甲破碎":"破盾"):item.guarded?"格挡":"", item.hits > 1 ? "×"+item.hits : ""].filter(Boolean).join(" · ");
    const defense = [item.shield>0 ? "护盾 -" + formatDamageNumber(item.shield) : "",
      item.armor>0 ? "护甲 -" + formatDamageNumber(item.armor) : ""].filter(Boolean).join("  ");
    const number = value;
    const numberFont = "bold " + Math.round(size + pop) + "px Microsoft YaHei,sans-serif";
    const labelFont = "bold 11px Microsoft YaHei,sans-serif";
    ctx.font = numberFont;
    const numberWidth = ctx.measureText(number).width;
    ctx.font = labelFont;
    const width = Math.max(numberWidth, ctx.measureText(tag).width, ctx.measureText(defense).width, 22) + 10;
    const height = (number ? size + 3 : 0) + (tag ? 12 : 0) + (defense ? 13 : 0);
    let x = clamp(item.x * view.scale + view.x + item.offset, width/2+4, FIELD.width-width/2-4);
    let y = clamp(item.y * view.scale + view.y - (reducedMotion ? 18 : 18+progress*46) - item.lift,
      FIELD.top-15+height/2, FIELD.height-height/2-4);
    for (let attempt=0; attempt<6; attempt++) {
      const conflict=occupied.find(previous =>
        Math.abs(x-previous.x)<(width+previous.width)/2+3 &&
        Math.abs(y-previous.y)<(height+previous.height)/2+3);
      if (!conflict) break;
      const next=Math.max(FIELD.top-15+height/2,conflict.y-(height+conflict.height)/2-4);
      if (next<y) y=next;
      else {
        const sign=attempt%2===0?1:-1;
        x=clamp(conflict.x+sign*(width+conflict.width)/2+sign*4,width/2+4,FIELD.width-width/2-4);
      }
    }
    const blocked=occupied.some(previous=>Math.abs(x-previous.x)<(width+previous.width)/2+3&&
      Math.abs(y-previous.y)<(height+previous.height)/2+3);
    if(blocked&&damageNumberPriority(item)<3)continue;
    occupied.push({x,y,width,height});
    ctx.globalAlpha = alpha;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111723";
    ctx.lineWidth = 4;
    let lineY = y - height/2;
    if (tag) {
      ctx.font = labelFont;
      ctx.fillStyle = item.broken ? "#ffdd93" : item.critical ? "#ffd58a" : damageNumberAppearance(item);
      ctx.strokeText(tag,x,lineY+5); ctx.fillText(tag,x,lineY+5);
      lineY += 12;
    }
    if (number) {
      ctx.font = numberFont;
      const numColor = damageNumberAppearance(item);
      ctx.fillStyle = numColor;
      if (item.critical || item.broken || item.source === "reaction") {
        ctx.shadowColor = item.broken ? "#ffd875" : numColor;
        ctx.shadowBlur = reducedMotion ? 0 : 8;
        ctx.strokeStyle = item.critical ? "#492b0e" : "#111723";
      } else {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#111723";
      }
      ctx.strokeText(number,x,lineY+size/2); ctx.fillText(number,x,lineY+size/2);
      ctx.shadowBlur = 0;
      lineY += size+3;
    }
    if (defense) {
      ctx.font = labelFont;
      ctx.strokeStyle = "#111723";
      ctx.fillStyle = DAMAGE_FLOAT_COLORS.shield;
      ctx.strokeText(defense,x,lineY+6); ctx.fillText(defense,x,lineY+6);
    }
  }
  ctx.restore();
}
