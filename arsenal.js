"use strict";

const ARSENAL_TYPES = {
  sword: { label: "单手剑", sheet: "single-swords.png", range: 87, reach: 0.15, delay: 0.31, shot: 46 },
  greatsword: { label: "双手剑", sheet: "greatswords.png", range: 112, reach: -0.15, delay: 0.60, shot: 94 },
  polearm: { label: "长柄武器", sheet: "polearms.png", range: 142, reach: 0.91, delay: 0.42, shot: 73 },
  catalyst: { label: "法器", sheet: "catalysts.png" },
  bow: { label: "弓", sheet: "bows.png" }
};

const ARSENAL_PATTERNS = {
  orb: { delay: 0.30, shot: 33, speed: 455, cost: 2, radius: 7, hint: "发射缓行法弹" },
  burst: { delay: 0.46, shot: 48, speed: 430, cost: 3, radius: 7, splash: 53, hint: "法弹命中时爆开" },
  spread: { delay: 0.40, shot: 20, speed: 510, cost: 3, radius: 5, spread: [-0.2, 0, 0.2], hint: "扇形发射三枚法弹" },
  needle: { delay: 0.27, shot: 27, speed: 575, cost: 2, radius: 4, pierce: true, hint: "发射穿透法弹" },
  arrow: { delay: 0.37, shot: 56, speed: 795, cost: 2, radius: 3, hint: "射出高速单箭" },
  rapid: { delay: 0.22, shot: 30, speed: 700, cost: 1, radius: 3, hint: "快速连续射击" },
  split: { delay: 0.49, shot: 34, speed: 760, cost: 3, radius: 3, spread: [-0.12, 0.12], hint: "同时射出两支箭" },
  pierce: { delay: 0.51, shot: 65, speed: 840, cost: 3, radius: 4, pierce: true, hint: "射出可穿透的重箭" }
};

const MELEE_HINTS = {
  sword: "快速斩击，适合近身",
  greatsword: "宽弧重斩，可打多个敌人",
  polearm: "向前突刺，攻击距离较远"
};

function buildArsenal() {
  const typeSlots = new Map();
  return ARSENAL_DATA.map(([name, kind, rarity, color, pattern, held, angle, baseAttack, substat, subvalue, passiveName, passives], index) => {
    const type = ARSENAL_TYPES[kind];
    const attack = ARSENAL_PATTERNS[pattern] || type;
    const slot = typeSlots.get(kind) || 0;
    typeSlots.set(kind, slot + 1);
    const cost = rarity === 1 ? 0 : attack.cost || 0;
    const shot = Math.round(attack.shot * baseAttack / 42);
    return {
      ...attack, name, kind, rarity, color, held, angle, cost, shot, slot,
      baseAttack, substat, subvalue, subAmount: Number.parseFloat(subvalue) || 0, passiveName,
      passives:passives.length?passives:WEAPON_ADAPTATIONS[name]||passives,
      id: "atlas-" + (index + 1), number: String(index + 1).padStart(3, "0"),
      sheet: "原神武器像素图鉴/spritesheets/" + type.sheet + "?v=hd46",
      description: (attack.hint || MELEE_HINTS[kind]) + " · 基础伤害 " + shot,
      mount: type.range ? "在挥击位置释放招式" : "首个命中目标处释放招式"
    };
  });
}

const ATLAS_WEAPONS = buildArsenal();

const BASIC_WEAPONS = Object.fromEntries(ATLAS_WEAPONS.filter(weapon => weapon.rarity === 1)
  .map(weapon => [weapon.kind, weapon.id]));

function canEquipWeapon(run, id) {
  return !!WEAPONS[id] && (!run.weaponKind || WEAPONS[id].kind === run.weaponKind);
}

function arsenalPoint(player, weapon) {
  const distance = weapon.kind === "catalyst" && !weapon.held ? 30 : 16;
  return {
    x: player.x + Math.cos(player.angle) * distance,
    y: player.y + Math.sin(player.angle) * distance + 4
  };
}
