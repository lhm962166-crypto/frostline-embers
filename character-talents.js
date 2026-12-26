"use strict";

const CHARACTER_TALENTS = (() => {
  const t = (name, event, detail, apply, options) => ({name, event, detail, apply, ...options});
  const below = (run, ratio) => run.player.hp <= run.player.maxHp * ratio;
  const stock = run => run.player.gallery.stock || 0;
  const active = run => Boolean(rosterForm(run));
  const basic = data => ["normal", "charged", "plunge"].includes(data.kind);
  const plunge = data => data.kind === "plunge" || data.action?.plunge;
  const follow = data => Boolean(data.follow);
  const first = data => data.first;
  const status = (run, key) => talentFlag(run, key) > 0;
  const reactions = (...keys) => (_, data) => keys.includes(data.reaction);
  const kind = (...kinds) => (_, data) => kinds.includes(data.kind);
  const notifyCharge = (run, amount) => {
    const gained = talentCharge(run, amount);
    return gained ? "大招充能 +" + gained + "%" : "";
  };
  const notifyEnergy = (run, amount) => {
    const gained = talentEnergy(run, amount);
    return gained ? "武器能量 +" + gained : "";
  };
  const notifyHeal = (run, amount, source) => {
    const gained = healCharacter(run, amount, source);
    return gained > 0 ? "生命 +" + Math.ceil(gained) : "";
  };
  const hitBonus = (name, detail, amount, when, options) => t(name, "beforeHit", detail, (_, hit) => {
    hit.bonus += amount;
    return "本次伤害 +" + amount + "%";
  }, {when, ...options});
  const shorten = (name, event, detail, timer, amount, when) =>
    t(name, event, detail, run => {
      const saved = talentShorten(run, timer, amount);
      return saved && (timer === "skillWait" ? "战技冷却" : timer === "coreWait" ? "Boss 招式冷却" : "闪避冷却") + " -" + saved.toFixed(1) + " 秒";
    }, {when});
  const temp = (name, event, detail, key, stat, amount, seconds, when, options = {}) =>
    t(name, event, detail, run => {
      const count = talentBuff(run, key, stat, amount, seconds, options);
      const tags = {damage: "伤害", crit: "暴击率", recharge: "充能效率", move: "移速", defense: "减伤"};
      return tags[stat] + " +" + (count * amount) + "%";
    }, {when, cooldown: options.cooldown});
  const chargeOn = (name, event, detail, amount, when, cooldown) =>
    t(name, event, detail, run => notifyCharge(run, amount), {when, cooldown});
  const energyOn = (name, event, detail, amount, when, cooldown) =>
    t(name, event, detail, run => notifyEnergy(run, amount), {when, cooldown});
  const shield = (name, event, detail, amount, seconds, when, cooldown) =>
    t(name, event, detail, run => {
      const p = run.player;
      if (p.weaponShield >= amount && p.weaponShieldUntil >= run.time + seconds) return "";
      p.weaponShield = Math.max(p.weaponShield, amount);
      p.weaponShieldUntil = Math.max(p.weaponShieldUntil, run.time + seconds);
      effect(run, "roster-ring", p.x, p.y, "#ffdf95", {radius: 34, life: 0.37});
      return "获得 " + amount + " 点护盾";
    }, {when, cooldown});
  const infusion = (run, element, seconds) => talentBuff(run, "infusion", "element", 0, seconds, {element});
  const extend = (name, detail, seconds, when, cooldown) => t(name, "formEnd", detail, (run, data) => {
    if (run.player.energy < 6) return "";
    run.player.energy -= 6;
    run.player.gallery.form = data.form;
    run.player.gallery.formUntil = run.time + seconds;
    return "消耗 6 能量，延长形态 " + seconds + " 秒";
  }, {when, cooldown});
  const supply = (name, prop, extra, detail, when) =>
    t(name, "supply", detail, (run, data) => {
      const p = run.player;
      const room = prop === "hp" ? p.maxHp - p.hp : prop === "energy" ? p.maxEnergy - p.energy : Infinity;
      const added = Math.min(extra, Math.max(0, room - data[prop]));
      if (!added) return "";
      data[prop] += added;
      return "补给追加 " + Math.ceil(added) + ({coins: " 金币", energy: " 能量", hp: " 生命"}[prop]);
    }, {when: when || ((_, data) => data[prop] > 0), adapted: true});
  const finder = (name, prop = "energy") => t(name, "drop",
    prop === "energy" ? "周围的能量掉落会亮起标记，并从更远处被吸引。"
      : "周围的金币掉落会亮起标记，并从更远处被吸引。", (run, data) => {
    const drop = data.drops.find(item => item.kind === (prop === "coins" ? "coin" : prop));
    if (!drop) return "";
    drop.talentFound = true;
    return "发现附近的" + (prop === "energy" ? "能量补给" : "金币");
  }, {adapted: true});
  const discount = (name, amount, what, when) =>
    t(name, "purchase", what + "少付 " + amount + " 金币。", null, {discount: amount, when, adapted: true});
  const weapons = (_, offer) => Boolean(offer.weapon);
  const packs = (_, offer) => offer.id === "battery" || offer.id === "medkit";
  const clearReward = (name, amount, type, label) => t(name, "clear", label, (run) => {
    if (type === "coins") {
      run.coins += amount;
      return "结算金币 +" + amount;
    }
    return type === "charge" ? notifyCharge(run, amount) : notifyEnergy(run, amount);
  }, {adapted: true});
  const recoverOnDash = (name, amount = 0.20) => t(name, "dash", "闪避后少等 " + amount + " 秒。",
    run => talentShorten(run, "dash", amount) && "闪避冷却 -" + amount + " 秒");
  const extraHit = (run, hit, power, radius, color) => {
    const point = hit.enemy || run.player;
    effect(run, "roster-ring", point.x, point.y, color, {radius, life: 0.25});
    for (const target of run.enemies) if (target.hp > 0 && distance(target, point) <= radius + target.radius
      && crewClearPath(run, point, target)) damageEnemy(run, target, power, true, point, false, null);
  };
  const grantStock = (run, amount) => {
    const was = stock(run);
    rosterStock(run, amount);
    return stock(run) - was;
  };
  const mastery = run => weaponStat(run, arsenalWeapon(run), "mastery");
  const recharge = run => Math.max(0, (weaponRecharge(run) - 1) * 100);
  const defensive = run => run.player.maxArmor + run.player.weaponShield;
  const tagged = run => Boolean(run.player.core);
  const field = (run, check) => run.player.gallery.fields?.find(item => item.until > run.time && check(item));
  const countTo = (run, key, goal) => {
    const n = (talentFlag(run, key) || 0) + 1;
    setTalentFlag(run, key, n % goal, 35);
    return n >= goal;
  };

  return {
    "迪卢克": [
      t("永不休止", "charged", "双手剑重击消耗减半，收招快 20%。", (_, hit) => {
        hit.delay *= 0.8; return "重击消耗减半、收招加快";
      }, {price: (_, cost) => cost * 0.5}),
      t("熔毁之翼", "burst", "火鸟离手后，普攻和重击附火，火伤 +20%，持续 7 秒。", run => {
        infusion(run, "fire", 7);
        talentBuff(run, "wing", "damage", 20, 7, {element: "fire"});
        return "武器附火，火伤 +20%";
      }),
      discount("晨曦的传统", 3, "购买双手剑时", weapons)
    ],
    "可莉": [
      t("砰砰礼物", ["hit", "charged"], "普攻或战技命中有一半概率获得火花。下次重击免费且伤害 +50%。", (run, data) => {
        if (data.event === "charged") {
          if (!takeTalentFlag(run, "clover")) return "";
          data.cost = 0; data.mult *= 1.5; return "火花消耗，免费重击强化";
        }
        if (!data.first || !["normal", "skill"].includes(data.kind) || status(run, "clover") || Math.random() >= 0.5) return "";
        setTalentFlag(run, "clover", 1, 12); return "获得爆裂火花";
      }, {price: (run, cost) => status(run, "clover") ? 0 : cost}),
      chargeOn("火花无限", "hit", "重击暴击时补 5% 大招充能。", 5, (_, hit) => hit.kind === "charged" && hit.crit, 0.55),
      finder("全是宝藏", "coins")
    ],
    "胡桃": [
      temp("蝶隐之时", "formEnd", "蝶舞结束后，单人战斗中的下一轮出手获得 12% 暴击率，持续 8 秒。",
        "butterfly", "crit", 12, 8),
      hitBonus("血之灶火", "生命不超过一半时，火伤 +33%。", 33, (run, hit) => below(run, 0.5) && hit.element === "fire"),
      supply("多多益善", "hp", 12, "领取治疗补给时，有 18% 概率额外回复 12 生命。",
        (_, data) => data.hp > 0 && Math.random() < 0.18)
    ],
    "烟绯": [
      t("关联条款", "charged", "重击使用火印时，每枚提高 5% 火伤，持续 6 秒。", run => {
        if (!stock(run)) return "";
        const bonus = stock(run) * 5;
        talentBuff(run, "contract", "damage", bonus, 6, {element: "fire"});
        return "火伤 +" + bonus + "%";
      }),
      t("法兽灼眼", "hit", "重击暴击会在命中点追加火爆。", (run, hit) => {
        extraHit(run, hit, 19, 52, "#ff9761"); return "重击暴击，追加火爆";
      }, {when: (_, hit) => hit.kind === "charged" && hit.crit, cooldown: 0.40}),
      finder("博闻强记")
    ],
    "宵宫": [
      temp("袖火百景图", "hit", "燃芯连射命中每次加 2% 火伤，最多 10 层，持续 3 秒。",
        "fireworks", "damage", 2, 3, (run, hit) => active(run) && hit.kind === "normal" && first(hit),
        {element: "fire", cap: 10}),
      t("炎昼风物诗", "burst", "放大招时，把袖火层数转为 10% 起步的后续火伤加成。", run => {
        const count = run.player.talents.buffs.get("fireworks")?.count || 0;
        const amount = 10 + count;
        talentBuff(run, "festival", "damage", amount, 10, {element: "fire", kinds: ["normal", "skill"]});
        return "后续火伤 +" + amount + "%";
      }),
      supply("炎色配比法", "coins", 3, "拆开宝箱或军械补给时返还 3 金币。", (_, data) =>
        ["safe-cache", "resupply"].includes(data.origin))
    ],
    "林尼": [
      chargeOn("惊险演出", "hit", "消耗生命射出的重箭或礼帽命中时补 5% 大招充能。", 5,
        (_, hit) => hit.kind === "charged" && hit.action.lifeCost > 0, 0.65),
      hitBonus("完场喝彩", "攻击正在燃烧或已带火属性的敌人时伤害 +24%。", 24, (run, hit) =>
        !!hit.enemy.galleryBurn || hit.enemy.talentAura?.element === "fire" && hit.enemy.talentAura.until > run.time
        || enemyAura(hit.enemy) === "fire"),
      finder("琐碎观察术", "coins")
    ],
    "嘉明": [
      t("舞起升平", "hit", "踏云下坠命中后回复 6% 生命上限。", run =>
        notifyHeal(run, run.player.maxHp * 0.06, "talent"), {when: (_, hit) => plunge(hit), cooldown: 0.55}),
      t("祥烟瑞气", ["heal", "beforeHit"], "半血以下受治疗 +20%，半血及以上下坠伤害 +20%。",
        (run, data) => {
          if (data.event === "heal" && below(run, 0.5)) { data.amount *= 1.2; return "受治疗 +20%"; }
          if (data.event === "beforeHit" && !below(run, 0.499) && plunge(data)) { data.bonus += 20; return "下坠伤害 +20%"; }
          return "";
        }),
      temp("醒兽锐行", "room", "进入安全房间时移速 +10%，持续 8 秒。",
        "dayRun", "move", 10, 8, (_, room) => room.safe)
    ],
    "阿蕾奇诺": [
      t("唯苦痛可偿还", "kill", "击败挂有血焰标记的敌人时，额外补一格血焰。", run =>
        grantStock(run, 1) ? "血焰 +1" : "", {when: (_, hit) => hit.marked}),
      t("唯力量可守护", "beforeHurt", "基础攻击力较高的长柄武器能提供减伤，最多 20%。", (run, data) => {
        const amount = Math.min(20, Math.max(0, ((arsenalWeapon(run)?.baseAttack || 0) - 20) * 0.72));
        if (!amount) return "";
        data.amount *= 1 - amount / 100; return "本次受伤减免 " + Math.round(amount) + "%";
      }),
      t("唯厄月可知晓", ["beforeHit", "heal"], "战斗中火伤 +40%。战斗中的生命回复来自赤翼大招。", (run, data) => {
        if (data.event === "beforeHit" && data.element === "fire") {
          data.bonus += 40; return "火伤 +40%";
        }
        if (data.event === "heal" && run.mode === "battle" && data.source !== "burst") {
          data.amount = 0; return "战斗中由赤翼大招回复生命";
        }
        return "";
      })
    ],
    "玛薇卡": [
      temp("炎花献礼", "form", "进入火轮骑行，攻击伤害 +20%，持续 6 秒。",
        "blazeRide", "damage", 20, 6, (_, act) => act.kind === "skill"),
      t("「基扬戈兹」", "burst", "爆发消耗的战意决定后续伤害增幅，最高 20%。", (run, cast) => {
        const bonus = Math.floor((cast.charge || 100) / 5);
        talentBuff(run, "sun", "damage", bonus, 7, {kinds: ["normal", "skill", "charged"]});
        return "后续伤害 +" + bonus + "%";
      }),
      extend("夜域赐礼·耗竭模式", "骑行结束时，若武器能量足够，花 6 能量续骑两秒。", 2, null, 13),
      shorten("破夜的焰光", "dash", "骑行中的闪避冷却额外缩短 0.24 秒。", "dash", 0.24, active)
    ],
    "达达利亚": [
      t("永无谢幕", "mark", "水印持续时间延长 4 秒。", (_, mark) => { mark.duration += 4; return "水印持续 +4 秒"; }),
      t("水形剑", "hit", "双刃普攻或重击暴击会追加水印。", (run, hit) => {
        hit.enemy.rosterMark = run.time + 9; return "双刃暴击，附加水印";
      }, {when: (run, hit) => active(run) && basic(hit) && hit.crit && !hit.killed}),
      hitBonus("诸武精通", "普攻伤害 +8%。", 8, kind("normal"))
    ],
    "神里绫人": [
      temp("神里流·清泷绕峰", "form", "水影步后，水刃普攻加伤 18%，持续五秒。",
        "waterShadow", "damage", 18, 5, (_, cast) => cast.kind === "skill", {kinds: ["normal"]}),
      chargeOn("神里流·破月渐盈", "tick", "清场后的低充能状态下，每两秒补 3% 大招充能。", 3,
        (run, data) => !data.fighting && run.room?.type !== "entry" && run.player.gallery.power < 40, 2),
      supply("神里流·日常茶饭", "hp", 10, "领取治疗补给时，有 18% 概率多回 10 生命。",
        (_, data) => data.hp > 0 && Math.random() < 0.18)
    ],
    "那维莱特": [
      t("古海孑遗的权柄", "reaction", "触发不同的水系交互后叠一层水流重击伤害，每层 +10%，最多三层。", (run, hit) => {
        const key = "water:" + hit.reaction;
        if (status(run, key)) return "";
        setTalentFlag(run, key, 1, 25);
        const n = talentBuff(run, "dragon", "damage", 10, 25, {cap: 3, kinds: ["charged"]});
        return "重击水流 +" + n * 10 + "%";
      }, {when: reactions("vapor", "freeze", "shock", "bloom")}),
      t("至高仲裁的纪律", "beforeHit", "生命高于 30% 时，水属性伤害随当前血量提高，最多 30%。", (run, hit) => {
        const p = run.player;
        const extra = Math.min(30, Math.round(Math.max(0, p.hp / p.maxHp - 0.3) * 60));
        if (!extra) return "";
        hit.bonus += extra; return "水伤 +" + extra + "%";
      }, {when: (_, hit) => hit.element === "water"}),
      temp("汇聚如浪潮一般", "chargeStart", "蓄积水流时移速 +15%。", "current", "move", 15, 2, null, {charging: true})
    ],
    "玛拉妮": [
      t("耐热型淡水豚豚", "hit", "冲浪鲨咬命中后补一格浪层并续航 0.7 秒，每次上板最多两次。", (run, hit) => {
        if (!hit.form || hit.kind !== "normal") return "";
        const key = "surf:" + run.player.gallery.formAt;
        const count = talentFlag(run, key);
        if (count >= 2) return "";
        setTalentFlag(run, key, count + 1, 12);
        grantStock(run, 1);
        run.player.gallery.formUntil += 0.7;
        return "捡到豚豚球，续航 +0.7 秒";
      }, {cooldown: 0.80}),
      t("纳塔最好的向导", ["form", "burst"], "每次上板获得逐浪心得，最多三层。G 消耗心得提高鲨弹伤害。", (run, e) => {
        if (e.event === "form") {
          const count = Math.min(3, talentFlag(run, "surfSkill") + 1);
          setTalentFlag(run, "surfSkill", count, 22); return "逐浪心得 " + count + " 层";
        }
        const layers = takeTalentFlag(run, "surfSkill");
        if (!layers) return "";
        e.mult *= 1 + 0.15 * layers; return "鲨弹伤害 +" + layers * 15 + "%";
      }),
      extend("夜域赐礼·波涛顶底", "鲨板到时可花 6 武器能量续航两秒。", 2, null, 14),
      finder("要诀是保持笑容！")
    ],
    "提纳里": [
      temp("眼识殊明", "charged", "发射蓄力花箭后，重击与大招 +10% 伤害，持续 4 秒。",
        "vijnana", "damage", 10, 4, null, {kinds: ["charged", "burst"]}),
      t("诸叶辨通", "beforeHit", "重击和大招根据当前武器的元素精通再增伤。", (run, data) => {
        const amount = Math.min(25, 6 + Math.round(mastery(run) * 0.12));
        data.bonus += amount; return "藤箭伤害 +" + amount + "%";
      }, {when: kind("charged", "burst")}),
      finder("闳览博物")
    ],
    "艾尔海森": [
      temp("四因订顽", "hit", "重击或下坠命中会凝一枚镜，强化后续普攻与大招。每 8 秒一次。",
        "mirror", "damage", 18, 6, (_, hit) => hit.kind === "charged" || plunge(hit),
        {kinds: ["normal", "burst"], cooldown: 8}),
      t("谜林道破", "beforeHit", "镜光状态攻击与大招会按元素精通追加伤害。", (run, data) => {
        const amount = Math.min(30, 8 + Math.round(mastery(run) * 0.15));
        data.bonus += amount; return "镜光伤害 +" + amount + "%";
      }, {when: (_, hit) => hit.kind === "burst" || (hit.form && hit.kind === "normal")}),
      discount("超定归约律", 3, "购买新单手剑时", weapons)
    ],
    "卡维": [
      t("营造者的担当", "reaction", "引爆草核或接触绽放时，回复一小段生命。", run =>
        notifyHeal(run, 6, "talent"), {when: reactions("bloom"), cooldown: 0.75}),
      temp("工艺家的奇想", "hit", "立方工坊内命中每次获得 5% 草伤，最多四层。",
        "craft", "damage", 5, 2.1, (run, hit) => active(run) && basic(hit) && first(hit), {cap: 4, element: "grass", form: true}),
      supply("预算师的技艺", "coins", 4, "打开宝箱或军械奖励时节省材料，额外得 4 金币。", (_, data) =>
        ["safe-cache", "resupply"].includes(data.origin))
    ],
    "基尼奇": [
      t("噩地的代价", "reaction", "钩索状态引起燃烧时补一格炮槽。", run =>
        grantStock(run, 1) ? "炮槽 +1" : "", {when: (run, hit) => active(run) && hit.reaction === "burn", cooldown: 0.80}),
      t("焰灵的契约", ["form", "skill"], "钩索接敌时记录猎人心得，下一次钩索重炮额外增伤 26%。", (run, data) => {
        if (data.event === "form") { setTalentFlag(run, "hunt", 1, 12); return "获得猎人心得"; }
        if (!follow(data) || !takeTalentFlag(run, "hunt")) return "";
        data.mult *= 1.26; return "钩索重炮 +26%";
      }),
      shorten("夜域赐礼·索报皆偿", "dash", "空中摆荡时闪避少等 0.24 秒。", "dash", 0.24, active),
      temp("疾行的使令", "pickup", "拾取场内补给后移速 +15%，持续 5 秒。", "trailSense", "move", 15, 5, null, {cooldown: 3})
    ],
    "奈芙尔": [
      t("月下的豪赌", "charged", "影舞重击吸收已有的幻影，按层数提高本次重击伤害。", (run, data) => {
        const stacks = stock(run);
        if (!active(run) || !stacks) return "";
        rosterStock(run, -stacks);
        data.mult *= 1 + stacks * 0.14;
        return "吸收 " + stacks + " 层幻影";
      }),
      t("尘沙的女儿", "reaction", "影舞触发绽放后补一层幻影。", run =>
        grantStock(run, 1) ? "幻影 +1" : "", {when: (run, hit) => active(run) && hit.reaction === "bloom", cooldown: 0.6}),
      t("月兆祝赐·廊下暮影", "reaction", "草与水接触时追加一次月绽放。", (run, hit) => {
        extraHit(run, hit, 25, 47, "#a7ef79"); return "触发月绽放";
      }, {when: reactions("bloom"), cooldown: 0.9}),
      clearReward("金室的密谋", 3, "coins", "清理房间后，额外获得 3 金币。")
    ],
    "雷泽": [
      t("觉醒", ["skill", "burst"], "雷爪冷却缩短 18%。召出雷狼时重置战技。", (run, data) => {
        const p = run.player;
        if (data.event === "skill" && p.skillWait > 0) {
          p.skillWait *= 0.82; return "雷爪冷却缩短 18%";
        }
        if (!talentShorten(run, "skillWait", 99)) return "";
        return "雷狼登场，雷爪已就绪";
      }),
      t("饥饿", "recharge", "大招充能低于一半时，命中获得的充能 +30%。", (_, data) => {
        data.mult *= 1.30; return "低充能，回充 +30%";
      }, {when: run => run.player.gallery.power < 50}),
      recoverOnDash("奔狼")
    ],
    "刻晴": [
      t("抵天雷罚", "skill", "第二次按 F 跃到雷楔后，普攻附雷 5 秒。", run => {
        infusion(run, "lightning", 5);
        talentBuff(run, "thunderRecall", "damage", 10, 5, {element: "lightning", kinds: ["normal", "charged"]});
        return "武器附雷 5 秒";
      }, {when: (_, data) => follow(data)}),
      t("玉衡之贵", "burst", "施放大招后暴击率和充能效率各 +15%，持续 8 秒。", run => {
        talentBuff(run, "yuhengCrit", "crit", 15, 8);
        talentBuff(run, "yuhengRecharge", "recharge", 15, 8);
        return "暴击率、充能效率 +15%";
      }),
      clearReward("总务土地", 3, "coins", "清理房间后提前结算，额外获得 3 金币。")
    ],
    "赛诺": [
      t("落羽的裁择", "skill", "化身后每两秒出现裁定窗口。窗口内二段战技加伤 35% 并射出三道渡荒雷。", (run, data) => {
        const elapsed = run.time - run.player.gallery.formAt;
        if (elapsed % 2 > 1.15) return "";
        data.mult *= 1.35;
        for (const spread of [-0.21, 0, 0.21]) {
          bullet(run, run.player, run.player.angle + spread, 775, 23,
            {color: "#dca8ff", life: 0.39, radius: 5, pierce: true, weaponAction: null, ultimateFree: true});
        }
        return "触发裁定，射出三道雷";
      }, {when: (run, data) => active(run) && follow(data)}),
      t("九弓的执命", "beforeHit", "化身期间普攻按元素精通加伤。", (run, hit) => {
        const amount = Math.min(24, 9 + Math.round(mastery(run) * 0.12));
        hit.bonus += amount; return "雷爪伤害 +" + amount + "%";
      }, {when: (run, hit) => active(run) && hit.kind === "normal"}),
      clearReward("缄默的惠赐", 3, "coins", "每清理一个战斗房间，追加 3 金币。")
    ],
    "雷电将军": [
      t("万千的愿望", ["pickup", "burst"], "拾取能量积愿力，最多三层。G 消耗愿力，每层加伤 12%。", (run, data) => {
        if (data.event === "pickup") {
          if (!data.energy) return "";
          const before = talentFlag(run, "resolve");
          if (before >= 3) return "";
          setTalentFlag(run, "resolve", before + 1, 30); return "愿力 " + (before + 1) + "/3";
        }
        const n = takeTalentFlag(run, "resolve");
        if (!n) return "";
        data.mult *= 1 + n * 0.12; return "拔刀伤害 +" + (n * 12) + "%";
      }),
      t("殊胜之御体", ["beforeHit", "hit"], "多余的充能效率转为雷伤。持雷刀命中也能恢复少量武器能量。", (run, hit) => {
        if (hit.event === "hit") return active(run) && hit.kind === "normal" ? notifyEnergy(run, 2) : "";
        if (hit.element !== "lightning") return "";
        const bonus = Math.min(30, Math.round(recharge(run) * 0.4));
        if (!bonus) return "";
        hit.bonus += bonus; return "雷伤 +" + bonus + "%";
      }),
      discount("天下名物狩", 4, "购买长柄武器时", weapons)
    ],
    "克洛琳德": [
      temp("破夜的明焰", "reaction", "触发雷属性交互后，普攻和大招 +8% 雷伤，最多三层。",
        "nightWatchFire", "damage", 8, 10, reactions("overload", "superconduct", "shock", "quicken"),
        {kinds: ["normal", "burst"], cap: 3, element: "lightning"}),
      temp("契令的酬偿", "skill", "用积满的刺击格突刺后，暴击率 +10%，最多叠两层。",
        "huntBond", "crit", 10, 11, (_, data) => follow(data), {cap: 2}),
      finder("夜巡之获")
    ],
    "赛索斯": [
      t("黑鸢的密喻", ["chargeStart", "charged"], "有至少 16% 大招充能时，蓄贯影箭快 45%，射出时消耗 16% 充能。",
        (run, data) => {
          if (data.event === "charged") {
            if (!data.usedFocus || run.player.gallery.power < 16) return "";
            talentCharge(run, -16); return "消耗 16% 充能，射出快蓄箭";
          }
          if (run.player.gallery.power < 16) return "";
          data.need *= 0.55; data.usedFocus = true; return "蓄力时间 -45%";
        }),
      t("砂王的赐礼", "beforeHit", "首轮贯影箭获得热砂加成；五秒或四次命中后消退，间隔 15 秒可再触发。", (run, hit) => {
        if (hit.kind !== "charged") return "";
        if (!status(run, "sandWait")) {
          setTalentFlag(run, "sandWait", 1, 15);
          setTalentFlag(run, "sandShots", 4, 5);
        }
        const shots = talentFlag(run, "sandShots");
        if (!shots) return "";
        run.player.talents.flags.get("sandShots").amount = shots - 1;
        hit.bonus += 25 + Math.min(20, mastery(run) * 0.1);
        return "热砂强化贯影箭";
      }),
      finder("猿月的显迹")
    ],
    "瓦雷莎": [
      t("连势，三重腾跃！", ["skill", "beforeHit"], "战技后的下一次下坠冲击提高 40% 伤害。", (run, hit) => {
        if (hit.event === "skill") { setTalentFlag(run, "rainbow", 1, 5); return "下一次下坠蓄势"; }
        if (!plunge(hit) || !takeTalentFlag(run, "rainbow")) return "";
        hit.bonus += 40; return "下坠冲击 +40%";
      }),
      temp("英雄，二度归来！", "form", "进入追击或腾空姿态时，伤害 +12%，最多叠两层。",
        "wrestle", "damage", 12, 7, null, {cap: 2}),
      extend("夜域赐礼·炬照焚恶", "追击状态耗尽时可花 6 能量续两秒。", 2,
        (_, data) => data.form.label.includes("追击"), 15),
      t("炽心，一往直前！", "dash", "闪避滑行时间增加 0.06 秒。", run => {
        run.player.dashLeft += 0.06; return "闪避滑行延长";
      })
    ],
    "菲林斯": [
      hitBonus("寒冬的交响", "对能与雷发生感电或超导的目标施放枪阵或大招，伤害 +20%。", 20,
        (_, hit) => ["skill", "burst"].includes(hit.kind) && ["shock", "superconduct"].includes(hit.reaction)),
      t("幽焰的呢喃", "beforeHit", "高基础攻击力会强化提灯状态的雷伤。", (run, hit) => {
        const bonus = Math.min(18, Math.round(4 + (arsenalWeapon(run)?.baseAttack || 20) * 0.20));
        hit.bonus += bonus; return "幽焰雷伤 +" + bonus + "%";
      }, {when: (run, hit) => active(run) && hit.element === "lightning"}),
      t("月兆祝赐·旧世潜藏", "reaction", "触发感电时追加一次月感电。", (run, hit) => {
        extraHit(run, hit, 27, 65, "#dda8ff"); return "触发月感电";
      }, {when: reactions("shock"), cooldown: 0.75}),
      finder("掌灯暗行")
    ],
    "米提亚": [
      t("基准承压测验", ["beforeHit", "reaction"], "稳态炉使信标提高雷伤；过载时触发超导会额外补信标。",
        (run, hit) => {
          if (hit.event === "reaction") {
            return active(run) && hit.reaction === "superconduct" && grantStock(run, 1) ? "过载补充 1 枚信标" : "";
          }
          if (active(run) || !field(run, item => item.move.unique === "reactor") || !stock(run)) return "";
          hit.bonus += stock(run) * 7; return "稳态炉强化雷伤";
        }),
      temp("超限易爆试剂", ["burst", "reaction"], "大招产生信标或触发超导后暴击率 +5%，最多四层。",
        "beacons", "crit", 5, 12, (_, data) => data.event === "burst" || data.reaction === "superconduct", {cap: 4}),
      t("星耀祝礼·极密协议", "reaction", "超导会升级为星超导，在命中点追加电爆并生成 1 枚信标。", (run, hit) => {
        extraHit(run, hit, 23, 48, "#ecc5ff");
        const gained = grantStock(run, 1);
        return gained ? "星超导，生成信标" : "触发星超导";
      }, {when: reactions("superconduct"), cooldown: 0.85}),
      supply("能源活性催化", "energy", 7, "使用补给设施时追加 7 武器能量。")
    ],
    "诺艾尔": [
      shield("全心全意", "hurt", "生命降到 30% 以下时自动获得 30 点护盾，20 秒内一次。", 30, 8,
        run => below(run, 0.30) && run.player.hp > 0, 20),
      t("干净利落", "hit", "普攻或重击累计命中四次，护心铠冷却减 1 秒。", run => {
        if (!countTo(run, "cleanHits", 4) || !talentShorten(run, "skillWait", 1)) return "";
        return "护心铠冷却 -1 秒";
      }, {when: (_, hit) => first(hit) && ["normal", "charged"].includes(hit.kind)}),
      supply("女仆的态度", "hp", 16, "治疗补给有 12% 概率追加 16 生命。", (_, data) =>
        data.hp > 0 && Math.random() < 0.12)
    ],
    "凝光": [
      t("星移势转", "charged", "拥有星璇时，重击免武器能量消耗。", (run, data) => {
        if (!stock(run)) return "";
        data.cost = 0; data.delay *= 0.92; return "星璇在手，免重击消耗";
      }, {price: (run, cost) => stock(run) ? 0 : cost}),
      temp("储之千日，用之一刻", "tick", "经过自己立下的玉屏时，岩伤 +12%，持续 10 秒。",
        "jadeScreen", "damage", 12, 10, (run, data) => data.fighting && Boolean(field(run, item =>
          item.move.wall && distance(run.player, item) < 38)), {element: "stone", cooldown: 9}),
      finder("奇石珠宝录", "coins")
    ],
    "荒泷一斗": [
      t("荒泷第一", "charged", "携带怪力打出重击时，下一次出手更快。", (run, data) => {
        if (!stock(run)) return "";
        data.delay *= 1 - 0.05 * Math.min(5, stock(run));
        return "怪力缩短重击收招";
      }),
      t("赤鬼之血", "beforeHit", "重击根据最大护甲与当前护盾获得额外伤害。", (run, hit) => {
        const bonus = Math.min(30, Math.round(defensive(run) * 0.38));
        hit.bonus += bonus;
        return "重斩伤害 +" + bonus + "%";
      }, {when: kind("charged")}),
      t("干裂枝碎", "pickup", "拾取金币有 25% 概率多得 2 枚。", (_, data) => {
        data.coins += 2; return "多拾取 2 金币";
      }, {when: (_, item) => item.coins > 0 && Math.random() < 0.25, adapted: true})
    ],
    "娜维娅": [
      temp("不明流通渠道", "form", "散弹后四秒内基础招式附岩并加伤 24%。", "shellEdge", "damage", 24, 4,
        (_, data) => data.kind === "skill", {kinds: ["normal", "charged", "plunge"]}),
      temp("互助关系网", "coreEquip", "装配 Boss 招式相当于获得支援，接下来 20 秒伤害 +14%。",
        "supportNet", "damage", 14, 20),
      discount("流程细致的交易", 2, "购买急救包或电芯时", packs)
    ],
    "兹白": [
      t("月下素娥降仙", ["skill", "beforeHit"], "施放月步后四秒内，第一次特殊飞踏的收尾加伤。",
        (run, data) => {
          if (data.event === "skill") {
            if (!follow(data)) { setTalentFlag(run, "moonStep", 1, 4); return "下一次飞踏已强化"; }
            return "";
          }
          if (data.action.name !== "灵驹飞踏" || data.action.part !== "area" || !takeTalentFlag(run, "moonStep")) return "";
          data.bonus += 35; return "飞踏收尾伤害 +35%";
        }),
      shield("叠嶂峦岫出云", "coreEquip", "借助 Boss 招式抵御地牢伤害，装配后获得 20 点护盾。", 20, 14),
      t("月兆祝赐·浮明若流", "reaction", "水与岩交互形成月结晶，给予 14 点护盾。", run => {
        const p = run.player;
        p.weaponShield = Math.min(40, p.weaponShield + 14); p.weaponShieldUntil = run.time + 7;
        return "月结晶护盾 +14";
      }, {when: reactions("waterCrystal"), cooldown: 1.1}),
      chargeOn("花林如霰", "tick", "在安全房间内，每两秒补 2% 大招充能。", 2, (run, data) =>
        !data.fighting && run.player.gallery.power < 85, 2)
    ],
    "甘雨": [
      t("唯此一心", "charged", "五秒内连续射出的下一支霜箭获得 20% 暴击率。", (run, data) => {
        const previous = status(run, "frostArrow");
        setTalentFlag(run, "frostArrow", 1, 5);
        if (!previous) return "下一箭将提高暴击率";
        data.crit += 20; return "本次霜箭暴击率 +20%";
      }),
      temp("天地交泰", "tick", "站在自己大招的落冰范围时，冰伤 +20%。", "underSnow", "damage", 20, 0.55,
        (run, data) => data.fighting && Boolean(field(run, f =>
          f.context.kind === "burst" && distance(f, run.player) <= f.move.seek)),
        {element: "ice", cooldown: 0.40}),
      discount("藏弓待用", 3, "购买弓时", weapons)
    ],
    "神里绫华": [
      temp("天罪国罪镇词", "skill", "放出冰花后，普攻和重击 +30% 伤害，持续六秒。",
        "iceFlower", "damage", 30, 6, null, {kinds: ["normal", "charged"]}),
      t("寒天宣命祝词", "dashEnd", "结束闪避时，贴身寒气会冻结步边敌人，回 5 武器能量并强化冰伤。", run => {
        const found = rosterNearest(run, run.player, 85);
        if (!found) return "";
        found.slow = Math.max(found.slow, 1.25);
        talentEnergy(run, 5);
        talentBuff(run, "frostStep", "damage", 18, 7, {element: "ice"});
        infusion(run, "ice", 7);
        effect(run, "roster-petals", run.player.x, run.player.y, "#b2eeff", {radius: 85, life: 0.30});
        return "霜步减速敌人，冰伤 +18%";
      }, {cooldown: 2}),
      discount("鉴查心得", 3, "购买新单手剑时", weapons)
    ],
    "优菈": [
      t("潮卷冰削", "skill", "战技和大招提供冷酷之心。攒满两层后，下次战技会耗掉两层并炸出光剑。", run => {
        const count = talentFlag(run, "grim");
        if (count >= 2) {
          takeTalentFlag(run, "grim");
          extraHit(run, {}, 49, 103, "#f7eed9"); return "消耗两层，残缺光剑爆发";
        }
        setTalentFlag(run, "grim", count + 1, 20);
        return "冷酷之心 " + (count + 1) + "/2";
      }),
      t("战欲涌现", "burst", "召出光刃后清空战技冷却，并补一层冷酷之心。", run => {
        talentShorten(run, "skillWait", 99);
        setTalentFlag(run, "grim", Math.min(2, talentFlag(run, "grim") + 1), 20);
        return "战技已就绪，冷酷之心 +1";
      }),
      supply("贵族的自省", "coins", 4, "领取军械或核心补给时额外得到 4 金币。", (_, data) =>
        ["resupply", "core"].includes(data.origin))
    ],
    "菲米尼": [
      shorten("饱和深潜", "skill", "压力不足四格时打出第二次战技，战技冷却减少 1 秒。",
        "skillWait", 1, (run, data) => follow(data) && stock(run) < 4),
      t("并流式冷凝机关", "beforeHit", "增压期间，粉碎冻结、减速或被冰附着的敌人时伤害 +40%。", (_, hit) => {
        hit.bonus += 40; return "碎冰粉碎 +40%";
      }, {when: (_, hit) => hit.action.name === "满压破冰" && (hit.reaction === "shatter" || hit.enemy.slow > 0
        || enemyAura(hit.enemy) === "ice")}),
      temp("深水引航", "dash", "闪避后短暂提速 16%。", "diveGuide", "move", 16, 2.3)
    ],
    "莱欧斯利": [
      t("公理终有辩诉之日", ["charged", "hit"], "生命低于 60% 时，下一发重拳免费且加伤 50%，命中回复生命。每 5 秒一次。", (run, hit) => {
        if (hit.event === "charged") {
          if (!below(run, 0.60) || status(run, "graceWait")) return "";
          setTalentFlag(run, "graceWait", 1, 5); setTalentFlag(run, "graceStrike", 1, 1);
          hit.cost = 0; hit.mult *= 1.5; return "免费重拳强化";
        }
        if (hit.kind !== "charged" || !takeTalentFlag(run, "graceStrike")) return "";
        return notifyHeal(run, run.player.maxHp * 0.22, "talent");
      }, {price: (run, cost) => below(run, 0.60) && !status(run, "graceWait") ? 0 : cost}),
      temp("罪业终有报偿之时", "life", "寒拳状态中生命发生变化，每次加伤 6%，可叠五层。",
        "decree", "damage", 6, 6, active, {cap: 5, form: true}),
      discount("公爵的恩馈", 3, "购买法器时", weapons)
    ],
    "丝柯克": [
      t("理外之理", ["reaction", "charged", "burst"], "冰寒交互生成裂隙，最多三个。重击或大招吸收裂隙强化招式。", (run, hit) => {
        if (hit.event === "reaction") {
          if (!["freeze", "superconduct", "iceSwirl", "melt"].includes(hit.reaction)) return "";
          const amount = Math.min(3, talentFlag(run, "rift") + 1);
          setTalentFlag(run, "rift", amount, 17); return "裂隙 " + amount + "/3";
        }
        const amount = takeTalentFlag(run, "rift");
        if (!amount) return "";
        hit.mult *= 1 + amount * 0.11;
        return "吸收 " + amount + " 道裂隙";
      }),
      temp("万流归寂", "reaction", "冰与水或其他属性接触后，快斩和大招加伤 8%，最多三层。",
        "deadRiver", "damage", 8, 12, reactions("freeze", "superconduct", "melt", "iceSwirl"),
        {kinds: ["normal", "burst"], cap: 3, cooldown: 0.8}),
      temp("诸武相授", "coreEquip", "装上周本首领的招式后，自己的战技伤害 +15%，持续 20 秒。",
        "sharedArt", "damage", 15, 20, run => run.player.core === "frost", {kinds: ["skill"]})
    ],
    "洛恩": [
      t("禁问的训诫", "hit", "奇谋中单次命中造成至少 55 点伤害，额外补一格破绽。", run =>
        grantStock(run, 1) ? "重击破绽 +1" : "", {when: (run, hit) => active(run) && hit.dealt >= 55, cooldown: 0.72}),
      temp("戏言的杰作", "reaction", "奇谋期间触发冰属性交互，伤害 +15%，持续八秒。",
        "stratagem", "damage", 15, 8, (run, hit) => active(run) && ["freeze", "superconduct", "melt"].includes(hit.reaction)),
      temp("兴尽且去来", "skill", "开启奇谋时，接下来九秒的特殊战技伤害 +15%。",
        "revel", "damage", 15, 9, (_, cast) => !follow(cast), {kinds: ["skill"], cooldown: 12})
    ],
    "桑多涅": [
      t("悠久的演算机关", ["charged", "skill", "burst"], "C 让机关积热，F 清理过热并记录改进层数，G 用这些层数强化末段光束。",
        (run, data) => {
          if (data.event === "charged") { setTalentFlag(run, "machineHeat", 3, 15); return "机关进入解算，积热 3 级"; }
          if (data.event === "skill") {
            const heat = takeTalentFlag(run, "machineHeat");
            if (!heat) return "";
            setTalentFlag(run, "machinePlan", Math.min(6, heat + talentFlag(run, "machinePlan")), 32);
            data.mult *= 1.35; return "棱晶弹强化，记录改进";
          }
          const plan = takeTalentFlag(run, "machinePlan");
          if (!plan) return "";
          data.parts.beam = 1 + plan * 0.10; return "末段光束 +" + plan * 10 + "%";
        }),
      t("淑女的行事准则", "beforeHit", "武器基础攻击越高，机关对已附着元素的目标加伤越多。", (run, hit) => {
        if (!hit.reaction) return "";
        const bonus = Math.min(22, 5 + Math.round((arsenalWeapon(run)?.baseAttack || 20) * 0.27));
        hit.bonus += bonus; return "机关交互伤害 +" + bonus + "%";
      }),
      t("星耀祝礼·唯理为光", "reaction", "超导或冰扩散时额外触发一次星烁冲击。", (run, hit) => {
        extraHit(run, hit, 30, 52, "#b3efff"); return "星烁冲击";
      }, {when: reactions("superconduct", "iceSwirl"), cooldown: 0.85}),
      supply("茶会的序曲与长长的故事", "hp", 12, "领取 Boss 奖励时额外获得能回复 12 生命的茶点。",
        (_, data) => data.origin === "core")
    ],
    "魈": [
      t("降魔·平妖大圣", "beforeHit", "戴面具时立即加伤 5%，之后每过两秒再加 5%，最多 25%。", (run, hit) => {
        const bonus = 5 * Math.min(5, 1 + Math.floor((run.time - run.player.gallery.formAt) / 2));
        hit.bonus += bonus; return "傩面伤害 +" + bonus + "%";
      }, {when: active}),
      t("坏劫·国土碾尘", "skill", "在七秒内再踏风轮时，每次冲刺伤害加 15%，最多三层。", (run, data) => {
        const n = talentFlag(run, "windCycle");
        setTalentFlag(run, "windCycle", Math.min(3, n + 1), 7);
        if (n) data.mult *= 1 + n * 0.15;
        return n ? "风轮伤害 +" + n * 15 + "%" : "下一次风轮已蓄势";
      }),
      recoverOnDash("神通·空中自在法", 0.18)
    ],
    "鹿野院平藏": [
      t("反论稽古", "reaction", "触发扩散时额外补一格拳势。", run =>
        grantStock(run, 1) ? "扩散，拳势 +1" : "", {when: reactions("swirl", "iceSwirl"), cooldown: 0.60}),
      t("因由勘破", "hit", "蓄势风拳命中后，Boss 招式的剩余冷却缩短 1.2 秒。", run =>
        talentShorten(run, "coreWait", 1.2) ? "Boss 招式冷却 -1.2 秒" : notifyCharge(run, 3),
      {when: (_, hit) => hit.kind === "skill", cooldown: 1}),
      recoverOnDash("在罪之先")
    ],
    "恰斯卡": [
      t("子弹的戏法", "charged", "飞枪状态蓄力，若装了 Boss 招式，下一发追踪弹带额外伤害。", (run, data) => {
        data.mult *= 1.25; return "附灵追踪弹伤害 +25%";
      }, {when: run => active(run) && tagged(run)}),
      t("掩护的心意", "form", "踏上飞枪后，自动朝附近目标补射一发风弹。", run => {
        const target = rosterNearest(run, run.player, 318);
        if (!target) return "";
        const angle = directionTo(run.player, target);
        const spriteLaunch = run.player.gallery.formMotion ? flashFlyingGun(run, angle, 10, 16) : null;
        bullet(run, run.player, angle, 680, 49,
          {color: "#94efce", radius: 10, life: 0.55, ultimateFree: true, weaponAction: null, spriteLaunch});
        return "飞枪自动补射";
      }),
      extend("夜域赐礼·不熄炽心", "飞枪即将落地时，可花 6 武器能量延长两秒。", 2, null, 13),
      energyOn("调停的真意", "kill", "击败敌人补 6 武器能量，八秒内一次。", 6, null, 8)
    ],
    "流浪者": [
      t("拾玉得花", "form", "升空时依据附近敌人的属性取强化：水续航、火增伤、冰暴击、雷充能。", run => {
        const target = rosterNearest(run, run.player, 277);
        const element = target?.talentAura?.element || enemyAura(target);
        if (element === "water") { run.player.gallery.formUntil += 1.8; return "水接触，悬浮 +1.8 秒"; }
        if (element === "fire") { talentBuff(run, "jadeFire", "damage", 24, 6); return "火接触，伤害 +24%"; }
        if (element === "ice") { talentBuff(run, "jadeIce", "crit", 20, 6); return "冰接触，暴击率 +20%"; }
        if (element === "lightning") {
          talentBuff(run, "jadeThunder", "recharge", 24, 6); return "雷接触，充能效率 +24%";
        }
        return "";
      }),
      t("梦迹一风", ["hit", "dash"], "悬浮攻击命中概率获得倾落，未触发会提高下次概率。带倾落闪避会射出四支风矢。",
        (run, hit) => {
          if (!active(run)) return "";
          if (hit.event === "hit") {
            if (!first(hit) || !basic(hit) || status(run, "descent")) return "";
            const odds = 16 + talentFlag(run, "descentOdds");
            if (Math.random() * 100 >= odds) { setTalentFlag(run, "descentOdds", odds - 4, 7); return ""; }
            setTalentFlag(run, "descent", 1, 6); takeTalentFlag(run, "descentOdds"); return "倾落就绪";
          }
          if (!takeTalentFlag(run, "descent")) return "";
          for (const offset of [-0.21, -0.07, 0.07, 0.21]) {
            bullet(run, run.player, run.player.angle + offset, 720, 24,
              {color: "#96ffd8", radius: 4, life: 0.50, weaponAction: null, ultimateFree: true});
          }
          return "消耗倾落，射出风矢";
        }),
      discount("廻色云弦", 4, "购买法器时", weapons)
    ],
    "法尔伽": [
      hitBonus("晓风的行军", "装配 Boss 招式后，大剑突进状态的普攻伤害 +16%。", 16,
        (run, hit) => tagged(run) && active(run) && hit.kind === "normal"),
      temp("风帜的先引", "reaction", "触发扩散后积苍牙之誓，每层提高普通与重击伤害 7.5%，最多四层。",
        "windOath", "damage", 7.5, 8, reactions("swirl", "iceSwirl"), {cap: 4, kinds: ["normal", "charged"], cooldown: 0.60}),
      shorten("归风的凯歌", "skill", "跳斩时，战技冷却减少 0.8 秒。",
        "skillWait", 0.8)
    ],
    "薇斯纳": [
      t("仪典·春之行列", ["skill", "burst"], "特殊战技和大招提供一层整肃，灵剑增伤 10%，最高六层。开启列装时清除旧层数。",
        (run, data) => {
          if (data.event === "skill" && !follow(data)) {
            run.player.talents.buffs.delete("order"); return "";
          }
          const n = talentBuff(run, "order", "damage", 10, 20, {cap: 6, kinds: ["skill", "burst"]});
          return "整肃 " + n + "/6";
        }),
      temp("理典·冬之凯风", "reaction", "触发冰扩散后，风伤 +16%，持续八秒。", "winterCourt", "damage", 16, 8,
        reactions("iceSwirl"), {element: "wind"}),
      t("星耀祝礼·散华序饰", "reaction", "冰扩散升级为星扩散，清扫命中点周围的敌人。", (run, hit) => {
        extraHit(run, hit, 33, 73, "#9df9de"); return "触发星扩散";
      }, {when: reactions("iceSwirl"), cooldown: 0.85}),
      t("宝魄巡行", "dash", "探索状态下闪避，获得三秒巡游移速。", run => {
        talentBuff(run, "wanderCourt", "move", 21, 3.0);
        return "巡游移速 +21%";
      }, {when: (_, data) => !data.fighting, cooldown: 3.0})
    ],
  };
})();

