import {
  CROPS,
  CROP_ORDER,
  STATIONS,
  RECIPES,
  RECIPE_ORDER,
  CAT_BREEDS,
  HATS,
  BED_UNLOCK_COSTS,
  TABLE_UNLOCK_COSTS,
  HELPER_UPGRADES,
  AMBIANCE_MODES,
  DECOR_ITEMS,
  SEASONS,
  PRESTIGE_PERKS,
  QUEST_TEMPLATES,
  evaluateMenuSynergy,
  getRecipeMasteryStars,
  xpForLevel,
} from './data.js';

// Logical portrait canvas coordinate space (scales crisply to any mobile/desktop DPR)
export const WORLD_W = 420;
export const WORLD_H = 680;
export const WAITER_HOME_XS = [110, 165, 220, 275, 330];

export const TIP_JAR_POS = { x: 372, y: 174 };
export const COMPOST_POS = { x: 64, y: 154 };
export const WELL_POS = { x: 68, y: 566 };
export const BASKET_POS = { x: 210, y: 566 };
export const STUMP_POS = { x: 352, y: 566 };

export const TABLE_LAYOUT = [
  { id: 0, x: 112, y: 282, cloth: 'pink', seats: [{ dx: -44, dy: -10, side: 'left' }, { dx: 44, dy: -10, side: 'right' }] },
  { id: 1, x: 308, y: 282, cloth: 'blue', seats: [{ dx: -44, dy: -10, side: 'left' }, { dx: 44, dy: -10, side: 'right' }] },
  { id: 2, x: 112, y: 386, cloth: 'blue', seats: [{ dx: -44, dy: -10, side: 'left' }, { dx: 44, dy: -10, side: 'right' }] },
  { id: 3, x: 308, y: 386, cloth: 'pink', seats: [{ dx: -44, dy: -10, side: 'left' }, { dx: 44, dy: -10, side: 'right' }] },
  { id: 4, x: 210, y: 214, cloth: 'pink', seats: [{ dx: -40, dy: -8, side: 'left' }, { dx: 40, dy: -8, side: 'right' }] },
  { id: 5, x: 210, y: 452, cloth: 'blue', seats: [{ dx: -40, dy: -8, side: 'left' }, { dx: 40, dy: -8, side: 'right' }] },
];

export const STATION_LAYOUT = [
  { id: 'juicer', x: 64, y: 556, w: 84, h: 66 },
  { id: 'sandwich', x: 161, y: 556, w: 84, h: 66 },
  { id: 'skillet', x: 259, y: 556, w: 84, h: 66 },
  { id: 'hearth', x: 356, y: 556, w: 84, h: 66 },
];

// 6 cozy 2x2 beds arranged like the Sprout Meadow inspiration image
export const BED_LAYOUT = [
  { id: 0, x: 210, y: 175 },
  { id: 1, x: 86, y: 278 },
  { id: 2, x: 334, y: 278 },
  { id: 3, x: 210, y: 374 },
  { id: 4, x: 86, y: 474 },
  { id: 5, x: 334, y: 474 },
];

export const PLOT_OFFSETS = [
  { dx: -26, dy: -18 },
  { dx: 26, dy: -18 },
  { dx: -26, dy: 18 },
  { dx: 26, dy: 18 },
];

export class GameEngine {
  constructor({ rng = Math.random, onEvent = () => {} } = {}) {
    this.rng = rng;
    this.onEvent = onEvent;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.activeScene = 'bistro'; // 'bistro' | 'meadow'
    this.ambiance = 'day'; // 'day' | 'sunset' | 'night'
    this.coins = 65;
    this.gems = 12;
    this.level = 1;
    this.xp = 0;
    this.totalDishesServed = 0;
    this.totalCropsHarvested = 0;
    this.goldenDishesCooked = 0;

    // Cozy Boost ("Happy Hour x2")
    this.boostCharge = 55; // 0..100
    this.boostTimer = 0; // seconds remaining of x2 coin boost

    // Cozy Flow Combo (stress-free active streak multiplier)
    this.comboCount = 0;
    this.comboTimer = 0;
    this.comboDecayTick = 0;

    // Honey-Paw Tip Jar & Offline Welcome
    this.tipJarLevel = 1;
    this.tipJarCoins = 18;
    this.tipJarBounce = 0;
    this.pendingWelcomeBack = null;

    // Organic Compost Sack & Wok Toss Mini-Game cooldowns
    this.compostCooldown = 0;
    this.wokCooldown = 0;
    this.wokGamesPlayed = 0;

    // Meadow weather magic
    this.weather = null; // { type: 'rain'|'sun', x, y, vx }
    this.weatherBonusTimer = 0;
    this.nextWeatherIn = 14;

    // Floating Lucky Paw Gift Balloon (appears across both scenes!)
    this.balloon = null; // { x, y, vx, seed }
    this.nextBalloonIn = 10;

    // Pantry inventory (Farm-to-Table fresh crops)
    this.pantry = {
      carrot: 4,
      wheat: 2,
      tomato: 2,
      potato: 0,
      berry: 0,
      mushroom: 0,
    };
    this.selectedSeed = 'carrot';

    // Unlocked beds & 24 plots
    this.bedsUnlocked = 2;
    this.plots = [];
    for (let bedIdx = 0; bedIdx < BED_LAYOUT.length; bedIdx++) {
      for (let slotIdx = 0; slotIdx < 4; slotIdx++) {
        const plotId = bedIdx * 4 + slotIdx;
        let cropId = null;
        let progress = 0;
        let watered = false;
        let golden = false;
        if (bedIdx === 0) {
          cropId = 'carrot';
          progress = slotIdx < 2 ? 1 : 0.65;
          watered = slotIdx >= 2;
        } else if (bedIdx === 1 && slotIdx < 2) {
          cropId = 'tomato';
          progress = 0.4;
          watered = true;
        }
        this.plots.push({
          id: plotId,
          bedIdx,
          slotIdx,
          cropId,
          progress, // 0..1
          watered,
          golden,
          bounce: 0,
        });
      }
    }

    // Bistro stations
    this.stations = STATIONS.map((s, idx) => ({
      id: s.id,
      unlocked: s.unlockedByDefault,
      level: 1,
      slot: idx,
      activeOrderId: null,
      cookProgress: 0,
      cookDuration: 3.4,
      sizzleTaps: 0,
      isGolden: false,
      isFarmFresh: false,
      chefBreed: CAT_BREEDS[idx % 4].id,
      chefBounce: 0,
    }));

    // Bistro tables & seats
    this.tablesUnlocked = 2;
    this.customers = [];
    this.nextCustomerId = 1;
    this.spawnTimer = 0.6;

    // Waiters carrying dishes (evenly spaced!)
    this.waiterLevel = 1;
    this.waiters = [
      this._createWaiter(0, 'tabby', WAITER_HOME_XS[0], 496),
      this._createWaiter(1, 'calico', WAITER_HOME_XS[1], 496),
    ];

    // Sprout Meadow Helper Buddies
    this.helpers = {
      pip: { level: 1, x: 185, y: 318, targetX: 185, targetY: 318, actionTimer: 2.2, bounce: 0, state: 'idle' },
      mochi_sprout: { level: 0, x: 235, y: 318, targetX: 235, targetY: 318, actionTimer: 3.5, bounce: 0, state: 'idle' },
    };

    // Wardrobe (hats) & Visible Bistro/Meadow Decor
    this.unlockedHats = ['none', 'straw'];
    this.equippedHat = 'straw';
    this.unlockedDecor = [];

    // Today's Featured Menu (up to 3 recipes for flavor tag synergies!)
    this.featuredMenu = ['carrot_juice'];

    // Seasonal Grand Opening Prestige & Golden Acorn Perks
    this.seasonIndex = 0;
    this.prestigeCount = 0;
    this.acorns = 0;
    this.prestigePerks = {
      head_start: 0,
      golden_touch: 0,
      sprout_blessing: 0,
      vip_magnet: 0,
      offline_mastery: 0,
    };

    // Sticker Album: Cat Guest Visits & Recipe Mastery
    this.catVisits = {};
    this.claimedCatMilestones = {};
    for (const b of CAT_BREEDS) {
      this.catVisits[b.id] = 0;
      this.claimedCatMilestones[b.id] = false;
    }

    this.recipeServed = {};
    this.claimedRecipeStars = {};
    for (const rid of RECIPE_ORDER) {
      this.recipeServed[rid] = 0;
      this.claimedRecipeStars[rid] = 0;
    }

    // Delivery Truck Crate Orders
    this.nextCrateId = 1;
    this.crateOrders = [];
    this.cratesCompleted = 0;
    this._ensureCrateOrders();

    // Cozy Quests
    this.nextQuestId = 1;
    this.questsCompleted = 0;
    this.quests = [];
    this._ensureQuests();

    // Visual effects (particles, floating text, coin pops)
    this.effects = [];

    // Gentle guided hint step (0: tap glowing customer/station, 1: harvest in meadow, 2: done)
    this.tutorialStep = 0;

    // Spawn 2 welcoming customers immediately so the Bistro feels cozy & alive on frame 1!
    this.spawnCustomer({ immediateSeat: true });
    this.spawnCustomer({ immediateSeat: true });
  }

  _createWaiter(idx, breedId, x, y) {
    return {
      id: `waiter_${idx}`,
      breedId,
      homeX: x,
      homeY: y,
      x,
      y,
      state: 'idle',
      orderId: null,
      carryingRecipeId: null,
      carryingGolden: false,
      carryingFresh: false,
      bounce: 0,
    };
  }

  emit(type, payload = {}) {
    this.onEvent({ type, ...payload });
  }

  // --- Computed Modifiers ---

  cycleAmbiance() {
    const ids = AMBIANCE_MODES.map((m) => m.id);
    const nextIdx = (ids.indexOf(this.ambiance) + 1) % ids.length;
    this.ambiance = ids[nextIdx];
    this.emit('ambianceChanged', { ambiance: this.ambiance });
    return this.ambiance;
  }

  getEquippedHatDef() {
    return HATS.find((h) => h.id === this.equippedHat) || HATS[0];
  }

  getCurrentSeason() {
    return SEASONS[this.seasonIndex % SEASONS.length] || SEASONS[0];
  }

  getDecorBonuses() {
    let coinBonus = 0;
    let tipBonus = 0;
    let speedBonus = 0;
    let growthBonus = 0;
    let vipBonus = 0;
    let goldenChanceBonus = 0;
    for (const id of this.unlockedDecor) {
      const item = DECOR_ITEMS.find((d) => d.id === id);
      if (!item) continue;
      coinBonus += item.coinBonus || 0;
      tipBonus += item.tipBonus || 0;
      speedBonus += item.speedBonus || 0;
      growthBonus += item.growthBonus || 0;
      vipBonus += item.vipBonus || 0;
      goldenChanceBonus += item.goldenChanceBonus || 0;
    }
    return { coinBonus, tipBonus, speedBonus, growthBonus, vipBonus, goldenChanceBonus };
  }

  getMenuSynergy() {
    const availIds = new Set(this.getAvailableRecipes().map((r) => r.id));
    const valid = this.featuredMenu.filter((id) => availIds.has(id));
    return evaluateMenuSynergy(valid);
  }

  getComboMultiplier() {
    if (this.comboCount < 2) return 1;
    const seasonFlow = this.getCurrentSeason().flowBonus || 0;
    const step = 0.08 * (1 + seasonFlow);
    return Number(Math.min(3.0, 1 + (this.comboCount - 1) * step).toFixed(2));
  }

  recordCozyFlow(steps = 1) {
    this.comboCount = Math.min(20, this.comboCount + steps);
    this.comboTimer = 9.0;
    this.comboDecayTick = 0;
  }

  getCoinMultiplier() {
    const hatBonus = this.getEquippedHatDef().coinBonus || 0;
    const decor = this.getDecorBonuses();
    const synergy = this.getMenuSynergy();
    const season = this.getCurrentSeason();
    const prestigeCoin = (this.prestigePerks.golden_touch || 0) * 0.2;
    const boostMult = this.boostTimer > 0 ? 2 : 1;
    const levelBonus = 1 + (this.level - 1) * 0.08;
    const additive = 1 + hatBonus + decor.coinBonus + synergy.coinBonus + (season.coinBonus || 0);
    return additive * (1 + prestigeCoin) * boostMult * levelBonus;
  }

  getGrowthMultiplier() {
    const hatBonus = this.getEquippedHatDef().growthBonus || 0;
    const decor = this.getDecorBonuses();
    const season = this.getCurrentSeason();
    const prestigeGrowth = (this.prestigePerks.sprout_blessing || 0) * 0.18;
    const weatherMult = this.weatherBonusTimer > 0 ? 2.2 : 1;
    return (1 + hatBonus + decor.growthBonus + (season.growthBonus || 0) + prestigeGrowth) * weatherMult;
  }

  getTipRateMultiplier() {
    const decor = this.getDecorBonuses();
    const synergy = this.getMenuSynergy();
    const season = this.getCurrentSeason();
    return 1 + decor.tipBonus + synergy.tipBonus + (season.tipBonus || 0);
  }

  getCookSpeedBonus() {
    const decor = this.getDecorBonuses();
    const synergy = this.getMenuSynergy();
    return decor.speedBonus + synergy.speedBonus;
  }

  getVipChance() {
    const decor = this.getDecorBonuses();
    const synergy = this.getMenuSynergy();
    const season = this.getCurrentSeason();
    const perk = (this.prestigePerks.vip_magnet || 0) * 0.06;
    return Math.min(0.55, 0.16 + decor.vipBonus + synergy.vipBonus + (season.vipBonus || 0) + perk);
  }

  getTipJarCap() {
    return Math.round(130 * Math.pow(1.65, this.tipJarLevel - 1));
  }

  getUnlockedCrops() {
    return CROP_ORDER.filter((id) => CROPS[id].unlockLevel <= this.level);
  }

  getAvailableRecipes() {
    const list = [];
    for (const st of this.stations) {
      if (!st.unlocked) continue;
      const def = STATIONS.find((s) => s.id === st.id);
      for (const rId of def.recipes) {
        const rec = RECIPES[rId];
        // Only allow recipes whose crop is also unlocked at the current Bistro level!
        if (rec && rec.unlockLevel <= this.level && CROPS[rec.cropId].unlockLevel <= this.level) {
          list.push(rec);
        }
      }
    }
    return list.length ? list : [RECIPES.carrot_juice];
  }

  getDishPrice(recipeId, { isGolden = false, isFarmFresh = false, isVip = false, includeCombo = false } = {}) {
    const rec = RECIPES[recipeId];
    if (!rec) return 20;
    const st = this.stations.find((s) => s.id === rec.stationId);
    const stationLevelMult = 1 + ((st?.level || 1) - 1) * 0.35;
    const masteryStars = getRecipeMasteryStars(this.recipeServed[recipeId] || 0);
    const masteryMult = 1 + masteryStars * 0.15;
    const featuredMult = this.featuredMenu.includes(recipeId) ? 1.15 : 1;

    let price = rec.basePrice * stationLevelMult * masteryMult * featuredMult * this.getCoinMultiplier();
    if (includeCombo) price *= this.getComboMultiplier();
    if (isFarmFresh) price *= 1.5;
    if (isGolden) price *= 2.25; // +125% Golden Dish!
    if (isVip) price *= 2.2;
    return Math.round(price);
  }

  getReadyCropCount() {
    let count = 0;
    for (const p of this.plots) {
      if (p.bedIdx < this.bedsUnlocked && p.cropId && p.progress >= 1) count++;
    }
    return count;
  }

  getStationUpgradeCost(stationId) {
    const st = this.stations.find((s) => s.id === stationId);
    const def = STATIONS.find((s) => s.id === stationId);
    if (!st || !def) return Infinity;
    if (!st.unlocked) return def.unlockCost;
    return Math.round(def.baseUpgradeCost * Math.pow(1.62, st.level - 1));
  }

  getNextBedCost() {
    if (this.bedsUnlocked >= BED_LAYOUT.length) return null;
    return BED_UNLOCK_COSTS[this.bedsUnlocked];
  }

  getNextTableCost() {
    if (this.tablesUnlocked >= TABLE_LAYOUT.length) return null;
    return TABLE_UNLOCK_COSTS[this.tablesUnlocked];
  }

  getHelperLevel(helperId) {
    if (helperId === 'waiter') return this.waiterLevel;
    if (helperId === 'tip_jar') return this.tipJarLevel;
    return this.helpers[helperId]?.level || 0;
  }

  getHelperCost(helperId) {
    const cfg = HELPER_UPGRADES[helperId];
    if (!cfg) return null;
    const curLevel = this.getHelperLevel(helperId);
    if (curLevel >= cfg.maxLevel) return null;
    return Math.round(cfg.baseCost * Math.pow(1.72, curLevel));
  }

  // --- Progression & Quests ---

  addXp(amount) {
    this.xp += amount;
    let leveledUp = false;
    while (this.xp >= xpForLevel(this.level)) {
      this.xp -= xpForLevel(this.level);
      this.level += 1;
      this.gems += 5;
      leveledUp = true;
      this.emit('levelUp', { level: this.level, gemsReward: 5 });
    }
    return leveledUp;
  }

  addCoins(amount, x = null, y = null, scene = null, label = null) {
    const rounded = Math.max(1, Math.round(amount));
    this.coins += rounded;
    if (x !== null && y !== null) {
      this.pushEffect({
        kind: 'coin_float',
        scene: scene || this.activeScene,
        x,
        y,
        text: label || `+${rounded}`,
        age: 0,
        duration: 1.15,
      });
    }
    return rounded;
  }

  pushEffect(effect) {
    if (this.effects.length > 80) this.effects.shift();
    this.effects.push(effect);
  }

  _ensureQuests() {
    const activeTypes = new Set(this.quests.map((q) => q.type));
    const tier = Math.floor(this.questsCompleted / 3);
    while (this.quests.length < 3) {
      const candidates = QUEST_TEMPLATES.filter((t) => !activeTypes.has(t.type));
      const tpl = candidates.length
        ? candidates[Math.floor(this.rng() * candidates.length)]
        : QUEST_TEMPLATES[Math.floor(this.rng() * QUEST_TEMPLATES.length)];
      const target = tpl.baseTarget + Math.min(4, tier) * tpl.stepTarget;
      const rewardCoins = Math.round(tpl.baseCoins * (1 + tier * 0.25) * this.getCoinMultiplier());
      const rewardGems = tpl.baseGems + (tier >= 2 ? 1 : 0);
      activeTypes.add(tpl.type);
      this.quests.push({
        id: `quest_${this.nextQuestId++}`,
        type: tpl.type,
        icon: tpl.icon,
        title: tpl.titleFn(target),
        progress: 0,
        target,
        rewardCoins,
        rewardGems,
      });
    }
  }

  _recordQuestProgress(type, amount = 1) {
    for (const q of this.quests) {
      if (q.type === type && q.progress < q.target) {
        const wasDone = q.progress >= q.target;
        q.progress = Math.min(q.target, q.progress + amount);
        if (!wasDone && q.progress >= q.target) {
          this.emit('questReady', { questId: q.id, title: q.title });
        }
      }
    }
  }

  getClaimableQuestCount() {
    return this.quests.filter((q) => q.progress >= q.target).length;
  }

  claimQuest(questId) {
    const idx = this.quests.findIndex((q) => q.id === questId);
    if (idx === -1) return false;
    const q = this.quests[idx];
    if (q.progress < q.target) return false;

    this.coins += q.rewardCoins;
    this.gems += q.rewardGems;
    this.boostCharge = Math.min(100, this.boostCharge + 15);
    this.questsCompleted += 1;
    this.addXp(24 + this.level * 4);
    this.quests.splice(idx, 1);
    this._ensureQuests();
    this.emit('questClaimed', {
      rewardCoins: q.rewardCoins,
      rewardGems: q.rewardGems,
    });
    return true;
  }

  // --- Album Milestone Claims (Cat Friends & Recipe Mastery) ---

  getClaimableAlbumCount() {
    let count = 0;
    for (const b of CAT_BREEDS) {
      if ((this.catVisits[b.id] || 0) >= b.milestoneVisits && !this.claimedCatMilestones[b.id]) {
        count++;
      }
    }
    for (const rid of RECIPE_ORDER) {
      const stars = getRecipeMasteryStars(this.recipeServed[rid] || 0);
      if (stars > (this.claimedRecipeStars[rid] || 0)) {
        count++;
      }
    }
    return count;
  }

  claimCatMilestone(breedId) {
    const breed = CAT_BREEDS.find((b) => b.id === breedId);
    if (!breed) return false;
    if ((this.catVisits[breedId] || 0) < breed.milestoneVisits || this.claimedCatMilestones[breedId]) {
      return false;
    }
    this.claimedCatMilestones[breedId] = true;
    this.gems += breed.gemReward;
    this.addXp(20);
    this.emit('albumClaimed', { kind: 'cat', breedId, gems: breed.gemReward });
    return true;
  }

  claimRecipeMastery(recipeId) {
    if (!RECIPES[recipeId]) return false;
    const stars = getRecipeMasteryStars(this.recipeServed[recipeId] || 0);
    const claimed = this.claimedRecipeStars[recipeId] || 0;
    if (stars <= claimed) return false;
    const diff = stars - claimed;
    const gemReward = diff * 3;
    this.claimedRecipeStars[recipeId] = stars;
    this.gems += gemReward;
    this.addXp(18 * diff);
    this.emit('albumClaimed', { kind: 'recipe', recipeId, gems: gemReward, stars });
    return true;
  }

  // --- Honey-Paw Tip Jar, Balloon & Wok Toss Mini-Game ---

  collectTipJar() {
    const amount = Math.floor(this.tipJarCoins);
    if (amount < 1) return 0;
    this.tipJarCoins -= amount;
    this.tipJarBounce = 1.0;
    this.addCoins(amount, TIP_JAR_POS.x, TIP_JAR_POS.y - 20, 'bistro', `🍯 +${amount}`);
    this.pushEffect({
      kind: 'sparkle',
      scene: 'bistro',
      x: TIP_JAR_POS.x,
      y: TIP_JAR_POS.y - 8,
      color: '#FFD24D',
      age: 0,
      duration: 0.6,
    });
    this.pushEffect({
      kind: 'tap_ring',
      scene: 'bistro',
      x: TIP_JAR_POS.x,
      y: TIP_JAR_POS.y,
      color: '#FFD24D',
      age: 0,
      duration: 0.45,
    });
    for (let i = 0; i < 4; i++) {
      this.pushEffect({
        kind: 'coin_arc',
        scene: 'bistro',
        x: TIP_JAR_POS.x,
        y: TIP_JAR_POS.y - 10,
        vx: (i - 1.5) * 34,
        vy: -78 - i * 10,
        age: 0,
        duration: 0.72,
      });
    }
    this._recordQuestProgress('collect_tips', 1);
    this.emit('tipJarCollected', { amount });
    return amount;
  }

  tapBalloon() {
    if (!this.balloon) return null;
    const bx = this.balloon.x;
    const by = this.balloon.y;
    const coinReward = Math.max(25, Math.round(32 * this.getCoinMultiplier()));
    const gemReward = this.rng() < 0.55 ? 2 : 1;
    const unlocked = this.getUnlockedCrops();
    const bonusCrop = unlocked[Math.floor(this.rng() * unlocked.length)];
    this.pantry[bonusCrop] = (this.pantry[bonusCrop] || 0) + 2;

    this.coins += coinReward;
    this.gems += gemReward;
    this.boostCharge = Math.min(100, this.boostCharge + 12);

    this.pushEffect({
      kind: 'coin_float',
      scene: this.activeScene,
      x: bx,
      y: by - 10,
      text: `🎈 +${coinReward} 🐾 +${gemReward} 💎`,
      age: 0,
      duration: 1.45,
    });
    this.pushEffect({
      kind: 'sparkle',
      scene: this.activeScene,
      x: bx,
      y: by,
      color: '#FF99C8',
      age: 0,
      duration: 0.7,
    });

    this.balloon = null;
    this.nextBalloonIn = 26 + this.rng() * 14;
    this.emit('balloonPopped', { coinReward, gemReward, bonusCrop });
    return { coinReward, gemReward, bonusCrop };
  }

  completeWokMiniGame(sweetSpotHits = 0) {
    if (this.wokCooldown > 0) return null;
    const hits = Math.max(0, Math.min(3, Number(sweetSpotHits) || 0));
    const baseCoins = Math.round((35 + hits * 30) * this.getCoinMultiplier());
    const gemReward = hits >= 3 ? 3 : hits >= 2 ? 2 : 1;
    this.coins += baseCoins;
    this.gems += gemReward;
    this.boostCharge = Math.min(100, this.boostCharge + 15 + hits * 8);
    this.wokCooldown = 18;
    this.wokGamesPlayed += 1;
    this.addXp(20 + hits * 10);
    this.emit('wokCompleted', { hits, rewardCoins: baseCoins, rewardGems: gemReward });
    return { hits, rewardCoins: baseCoins, rewardGems: gemReward };
  }

  // --- Farm Actions (Sprout Meadow) ---

  getPlotWorldPos(plot) {
    const bed = BED_LAYOUT[plot.bedIdx];
    const off = PLOT_OFFSETS[plot.slotIdx];
    return { x: bed.x + off.dx, y: bed.y + off.dy };
  }

  getPlotAction(plotId) {
    const plot = this.plots[plotId];
    if (!plot || plot.bedIdx >= this.bedsUnlocked) return null;
    if (plot.cropId && plot.progress >= 1) return 'harvest';
    if (!plot.cropId) return 'plant';
    return 'water';
  }

  selectSeed(cropId) {
    if (CROPS[cropId] && CROPS[cropId].unlockLevel <= this.level) {
      this.selectedSeed = cropId;
      this.emit('seedSelected', { cropId });
      return true;
    }
    return false;
  }

  cycleSelectedSeed() {
    const unlocked = this.getUnlockedCrops();
    if (!unlocked.length) return this.selectedSeed;
    const nextIdx = (unlocked.indexOf(this.selectedSeed) + 1) % unlocked.length;
    this.selectedSeed = unlocked[nextIdx];
    this.emit('seedSelected', { cropId: this.selectedSeed });
    return this.selectedSeed;
  }

  useCompost() {
    if (this.compostCooldown > 0) return { ready: false, remaining: Math.ceil(this.compostCooldown) };
    const unlockedPlots = this.plots.filter((p) => p.bedIdx < this.bedsUnlocked);
    // Bless up to 3 growing or empty plots into Golden Super-Crops!
    let blessed = 0;
    for (const p of unlockedPlots) {
      if (blessed >= 3) break;
      if (!p.cropId) {
        p.cropId = this.getUnlockedCrops().includes(this.selectedSeed) ? this.selectedSeed : 'carrot';
        p.progress = 0.35;
      } else if (p.progress < 1) {
        p.progress = Math.min(1, p.progress + 0.42);
      } else if (p.golden) {
        continue;
      }
      p.watered = true;
      p.golden = true;
      p.bounce = 1.0;
      const pos = this.getPlotWorldPos(p);
      this.pushEffect({
        kind: 'sparkle',
        scene: 'meadow',
        x: pos.x,
        y: pos.y,
        color: '#FFE054',
        age: 0,
        duration: 0.8,
      });
      blessed++;
    }
    this.compostCooldown = 16;
    this.emit('compostUsed', { blessed });
    return { ready: true, blessed };
  }

  interactPlot(plotId, { preferAction = 'auto', fromHelper = false } = {}) {
    const plot = this.plots[plotId];
    if (!plot || plot.bedIdx >= this.bedsUnlocked) return null;

    const pos = this.getPlotWorldPos(plot);

    // 1. Ready to harvest
    if (plot.cropId && plot.progress >= 1 && (preferAction === 'auto' || preferAction === 'harvest')) {
      const crop = CROPS[plot.cropId];
      const bonusYield = this.helpers.mochi_sprout.level >= 2 ? 1 : 0;
      const goldenMult = plot.golden ? 2 : 1;
      const qty = (crop.harvestYield + bonusYield) * goldenMult;
      const wasGolden = Boolean(plot.golden);

      this.pantry[crop.id] = (this.pantry[crop.id] || 0) + qty;
      this.totalCropsHarvested += qty;
      if (wasGolden) {
        this.gems += 1;
      }

      plot.cropId = null;
      plot.progress = 0;
      plot.watered = false;
      plot.golden = false;
      plot.bounce = 1;

      this.addXp(crop.xp * goldenMult);
      this.boostCharge = Math.min(100, this.boostCharge + 4);
      if (!fromHelper) this.recordCozyFlow(1);
      this._recordQuestProgress('harvest_crops', qty);

      this.pushEffect({
        kind: 'harvest_pop',
        scene: 'meadow',
        x: pos.x,
        y: pos.y - 8,
        cropId: crop.id,
        text: wasGolden ? `✨ +${qty} ${crop.emoji} +1💎` : `+${qty} ${crop.emoji}`,
        age: 0,
        duration: 1.05,
      });
      this.emit('harvest', { plotId, cropId: crop.id, qty, golden: wasGolden });
      if (this.tutorialStep === 1) this.tutorialStep = 2;
      return { action: 'harvest', cropId: crop.id, qty, golden: wasGolden };
    }

    // 2. Empty -> plant selected seed
    if (!plot.cropId && (preferAction === 'auto' || preferAction === 'plant')) {
      const seedId = this.getUnlockedCrops().includes(this.selectedSeed) ? this.selectedSeed : 'carrot';
      const goldenChance = 0.06 + this.getDecorBonuses().goldenChanceBonus;
      plot.cropId = seedId;
      plot.progress = 0.04;
      plot.watered = false;
      plot.golden = this.rng() < goldenChance;
      plot.bounce = 0.85;
      this.pushEffect({
        kind: 'sparkle',
        scene: 'meadow',
        x: pos.x,
        y: pos.y,
        color: plot.golden ? '#FFE054' : '#88C462',
        age: 0,
        duration: 0.55,
      });
      this.emit('plant', { plotId, cropId: seedId, golden: plot.golden });
      return { action: 'plant', cropId: seedId, golden: plot.golden };
    }

    // 3. Growing -> water for 2x growth speed + instant tiny boost
    if (plot.cropId && plot.progress < 1 && (preferAction === 'auto' || preferAction === 'water')) {
      const alreadyWatered = plot.watered;
      plot.watered = true;
      plot.progress = Math.min(1, plot.progress + (alreadyWatered ? 0.14 : 0.22));
      plot.bounce = 0.7;
      if (!alreadyWatered) {
        this._recordQuestProgress('water_plots', 1);
      }
      this.pushEffect({
        kind: 'water_splash',
        scene: 'meadow',
        x: pos.x,
        y: pos.y - 6,
        age: 0,
        duration: 0.65,
      });
      this.emit('water', { plotId, cropId: plot.cropId });
      return { action: 'water', cropId: plot.cropId };
    }

    return null;
  }

  waterAllPlots() {
    let count = 0;
    for (const p of this.plots) {
      if (p.bedIdx < this.bedsUnlocked && p.cropId && p.progress < 1) {
        if (!p.watered) this._recordQuestProgress('water_plots', 1);
        p.watered = true;
        p.progress = Math.min(1, p.progress + 0.18);
        p.bounce = 0.65;
        const pos = this.getPlotWorldPos(p);
        this.pushEffect({ kind: 'water_splash', scene: 'meadow', x: pos.x, y: pos.y - 6, age: 0, duration: 0.65 });
        count++;
      }
    }
    if (count > 0) this.emit('waterAll', { count });
    return count;
  }

  harvestAllReady() {
    let harvested = 0;
    for (const p of this.plots) {
      if (p.bedIdx < this.bedsUnlocked && p.cropId && p.progress >= 1) {
        const res = this.interactPlot(p.id, { preferAction: 'harvest' });
        if (res) harvested += res.qty;
      }
    }
    return harvested;
  }

  plantAllEmpty() {
    let planted = 0;
    for (const p of this.plots) {
      if (p.bedIdx < this.bedsUnlocked && !p.cropId) {
        const res = this.interactPlot(p.id, { preferAction: 'plant' });
        if (res) planted++;
      }
    }
    return planted;
  }

  tapSproutBuddy(helperId) {
    const h = this.helpers[helperId];
    if (!h || h.level <= 0) return false;
    h.bounce = 1.2;
    this.recordCozyFlow(1);
    const bonus = Math.max(4, Math.round(5 * this.getCoinMultiplier() * this.getComboMultiplier()));
    this.addCoins(bonus, h.x, h.y - 26, 'meadow', `+${bonus} ✨`);
    this.pushEffect({ kind: 'heart', scene: 'meadow', x: h.x, y: h.y - 30, age: 0, duration: 0.9 });
    this._recordQuestProgress('pet_friends', 1);
    this.emit('buddyTap', { helperId, bonus });
    return true;
  }

  tapWeatherCloud() {
    if (!this.weather) return false;
    const type = this.weather.type;
    this.weatherBonusTimer = 14;
    for (const p of this.plots) {
      if (p.bedIdx < this.bedsUnlocked && p.cropId && p.progress < 1) {
        p.watered = true;
        p.progress = Math.min(1, p.progress + 0.45);
        p.bounce = 0.9;
      }
    }
    this.pushEffect({
      kind: 'coin_float',
      scene: 'meadow',
      x: this.weather.x,
      y: this.weather.y,
      text: type === 'rain' ? '🌈 Cozy Rain 2x!' : '☀️ Sunbeam 2x!',
      age: 0,
      duration: 1.5,
    });
    this.weather = null;
    this.nextWeatherIn = 24 + this.rng() * 14;
    this.emit('weatherMagic', { type });
    return true;
  }

  // --- Bistro Actions (Cooking & Dining) ---

  _findFreeSeat() {
    const free = [];
    for (let t = 0; t < this.tablesUnlocked; t++) {
      const tbl = TABLE_LAYOUT[t];
      for (let s = 0; s < tbl.seats.length; s++) {
        const occupied = this.customers.some((c) => c.tableIdx === t && c.seatIdx === s && c.state !== 'leaving');
        if (!occupied) free.push({ tableIdx: t, seatIdx: s });
      }
    }
    if (!free.length) return null;
    return free[Math.floor(this.rng() * free.length)];
  }

  spawnCustomer({ immediateSeat = false } = {}) {
    const slot = this._findFreeSeat();
    if (!slot) return null;

    const tbl = TABLE_LAYOUT[slot.tableIdx];
    const seat = tbl.seats[slot.seatIdx];
    const targetX = tbl.x + seat.dx;
    const targetY = tbl.y + seat.dy;

    const isVip = this.totalDishesServed >= 2 && this.rng() < this.getVipChance();
    const vipBreeds = CAT_BREEDS.filter((b) => b.isVip);
    const regularBreeds = CAT_BREEDS.filter((b) => !b.isVip);
    const breed = isVip
      ? vipBreeds[Math.floor(this.rng() * vipBreeds.length)]
      : regularBreeds[Math.floor(this.rng() * regularBreeds.length)];

    const availableRecipes = this.getAvailableRecipes();
    // 38% chance for cat to crave their favorite dish if available; otherwise slight bias toward Featured Menu!
    const favAvailable = availableRecipes.find((r) => r.id === breed.favRecipe);
    const featuredAvailable = availableRecipes.filter((r) => this.featuredMenu.includes(r.id));
    let recipe;
    if (favAvailable && this.rng() < 0.38) {
      recipe = favAvailable;
    } else if (featuredAvailable.length > 0 && this.rng() < 0.45) {
      recipe = featuredAvailable[Math.floor(this.rng() * featuredAvailable.length)];
    } else {
      recipe = availableRecipes[Math.floor(this.rng() * availableRecipes.length)];
    }

    const customer = {
      id: this.nextCustomerId++,
      breedId: breed.id,
      isVip: Boolean(breed.isVip),
      vipCravingTimer: breed.isVip ? 22 : 0,
      vipCravingMax: breed.isVip ? 22 : 0,
      tableIdx: slot.tableIdx,
      seatIdx: slot.seatIdx,
      seatSide: seat.side,
      x: immediateSeat ? targetX : 210 + (this.rng() * 24 - 12),
      y: immediateSeat ? targetY : 68,
      targetX,
      targetY,
      state: immediateSeat ? 'waiting' : 'walking_in',
      recipeId: recipe.id,
      isFavoriteOrder: recipe.id === breed.favRecipe,
      qty: 1,
      eatTimer: 0,
      servedGolden: false,
      servedFresh: false,
      bounce: 0,
      patienceWave: this.rng() * Math.PI * 2,
    };

    this.customers.push(customer);
    return customer;
  }

  tapCookingStation(stationId) {
    const st = this.stations.find((s) => s.id === stationId);
    if (!st) return null;

    if (!st.unlocked) {
      return { action: 'locked', stationId, cost: this.getStationUpgradeCost(stationId) };
    }

    const layout = STATION_LAYOUT[st.slot];

    if (st.activeOrderId) {
      st.sizzleTaps += 1;
      st.cookProgress = Math.min(1, st.cookProgress + 0.34);
      st.chefBounce = 1.1;
      this.recordCozyFlow(1);
      this.pushEffect({
        kind: 'tap_ring',
        scene: 'bistro',
        x: layout.x,
        y: layout.y + 8,
        color: st.sizzleTaps >= 3 ? '#FFD24D' : '#FFF7CE',
        age: 0,
        duration: 0.42,
      });
      if (st.sizzleTaps >= 3 && !st.isGolden) {
        st.isGolden = true;
        this.goldenDishesCooked += 1;
        this._recordQuestProgress('sizzle_golden', 1);
        this.pushEffect({
          kind: 'coin_float',
          scene: 'bistro',
          x: layout.x,
          y: layout.y - 42,
          text: '✨ +125% GOLDEN!',
          age: 0,
          duration: 1.25,
        });
        this.emit('goldenDish', { stationId });
      } else {
        this.pushEffect({
          kind: 'sparkle',
          scene: 'bistro',
          x: layout.x,
          y: layout.y - 26,
          color: '#FFD24D',
          age: 0,
          duration: 0.55,
        });
        this.emit('sizzleTap', { stationId, taps: st.sizzleTaps });
      }
      this.boostCharge = Math.min(100, this.boostCharge + 3);
      if (this.tutorialStep === 0) this.tutorialStep = 1;
      return { action: 'sizzle', stationId, isGolden: st.isGolden, cookProgress: st.cookProgress };
    }

    st.chefBounce = 0.8;
    this._assignWaitingOrders();
    this._recordQuestProgress('pet_friends', 1);
    this.emit('chefTap', { stationId });
    return { action: 'cheer', stationId };
  }

  tapCustomer(customerId) {
    const c = this.customers.find((x) => x.id === customerId);
    if (!c) return null;
    c.bounce = 1.0;

    if (c.state === 'waiting') {
      this._assignOrderToStation(c);
      this.recordCozyFlow(1);
      this.pushEffect({ kind: 'heart', scene: 'bistro', x: c.x, y: c.y - 26, age: 0, duration: 0.8 });
      this._recordQuestProgress('pet_friends', 1);
      this.emit('customerTap', { customerId, state: c.state });
      if (this.tutorialStep === 0) this.tutorialStep = 1;
      return { action: 'prioritize', customerId };
    }
    if (c.state === 'cooking') {
      const st = this.stations.find((s) => s.activeOrderId === c.id);
      if (st) return this.tapCookingStation(st.id);
    }
    if (c.state === 'eating') {
      c.eatTimer = Math.max(0.15, c.eatTimer - 0.6);
      this.recordCozyFlow(1);
      // Petting a happy dining cat drops a bonus coin into the Tip Jar!
      this.tipJarCoins = Math.min(
        this.getTipJarCap(),
        this.tipJarCoins + Math.max(2, Math.round(3 * this.getCoinMultiplier() * this.getTipRateMultiplier()))
      );
      this.pushEffect({ kind: 'heart', scene: 'bistro', x: c.x, y: c.y - 26, age: 0, duration: 0.8 });
      this._recordQuestProgress('pet_friends', 1);
      this.emit('catPurr', { customerId });
      return { action: 'pet', customerId };
    }
    return null;
  }

  activateHappyHour() {
    if (this.boostCharge < 100 || this.boostTimer > 0) return false;
    this.boostCharge = 0;
    this.boostTimer = 25;
    this.pushEffect({
      kind: 'coin_float',
      scene: this.activeScene,
      x: WORLD_W / 2,
      y: 190,
      text: '✨ COZY x2 HAPPY HOUR! ✨',
      age: 0,
      duration: 1.6,
    });
    this.emit('happyHourStart', { duration: 25 });
    return true;
  }

  // --- Upgrades, Decor, Menu Synergies, Seasonal Prestige & Crate Orders ---

  upgradeOrUnlockStation(stationId) {
    const st = this.stations.find((s) => s.id === stationId);
    if (!st) return false;
    const cost = this.getStationUpgradeCost(stationId);
    if (this.coins < cost) return false;
    this.coins -= cost;
    if (!st.unlocked) {
      st.unlocked = true;
      st.level = 1;
      this.addXp(25);
      this.emit('stationUnlocked', { stationId });
    } else {
      st.level += 1;
      this.addXp(15);
      this.emit('stationUpgraded', { stationId, level: st.level });
    }
    return true;
  }

  unlockNextBed() {
    const cost = this.getNextBedCost();
    if (cost === null || this.coins < cost) return false;
    this.coins -= cost;
    this.bedsUnlocked += 1;
    this.addXp(25);
    this.emit('bedUnlocked', { bedsUnlocked: this.bedsUnlocked });
    return true;
  }

  unlockNextTable() {
    const cost = this.getNextTableCost();
    if (cost === null || this.coins < cost) return false;
    this.coins -= cost;
    this.tablesUnlocked += 1;
    this.addXp(25);
    this.emit('tableUnlocked', { tablesUnlocked: this.tablesUnlocked });
    return true;
  }

  upgradeHelper(helperId) {
    const cost = this.getHelperCost(helperId);
    if (cost === null || this.coins < cost) return false;
    this.coins -= cost;
    if (helperId === 'waiter') {
      this.waiterLevel += 1;
      if (this.waiters.length < this.waiterLevel + 1) {
        const idx = this.waiters.length;
        const breed = CAT_BREEDS[(idx + 2) % 6].id;
        const homeX = WAITER_HOME_XS[idx] ?? 110 + idx * 55;
        this.waiters.push(this._createWaiter(idx, breed, homeX, 496));
      }
      this.emit('helperUpgraded', { helperId, level: this.waiterLevel });
    } else if (helperId === 'tip_jar') {
      this.tipJarLevel += 1;
      this.tipJarBounce = 1.0;
      this.emit('helperUpgraded', { helperId, level: this.tipJarLevel });
    } else {
      this.helpers[helperId].level += 1;
      this.emit('helperUpgraded', { helperId, level: this.helpers[helperId].level });
    }
    this.addXp(20);
    return true;
  }

  buyOrEquipHat(hatId) {
    const hat = HATS.find((h) => h.id === hatId);
    if (!hat) return false;
    if (this.unlockedHats.includes(hatId)) {
      this.equippedHat = hatId;
      this.emit('hatEquipped', { hatId });
      return true;
    }
    if (this.gems < hat.costGems) return false;
    this.gems -= hat.costGems;
    this.unlockedHats.push(hatId);
    this.equippedHat = hatId;
    this.emit('hatUnlocked', { hatId });
    return true;
  }

  buyDecor(decorId) {
    const item = DECOR_ITEMS.find((d) => d.id === decorId);
    if (!item || this.unlockedDecor.includes(decorId)) return false;
    if (this.coins < item.costCoins) return false;
    this.coins -= item.costCoins;
    this.unlockedDecor.push(decorId);
    this.addXp(30);
    this.emit('decorUnlocked', { decorId, item });
    return true;
  }

  toggleFeaturedRecipe(recipeId) {
    const availIds = this.getAvailableRecipes().map((r) => r.id);
    if (!availIds.includes(recipeId)) return false;
    const idx = this.featuredMenu.indexOf(recipeId);
    if (idx !== -1) {
      this.featuredMenu.splice(idx, 1);
    } else {
      if (this.featuredMenu.length >= 3) {
        this.featuredMenu.shift();
      }
      this.featuredMenu.push(recipeId);
    }
    this.emit('menuUpdated', { featuredMenu: [...this.featuredMenu], synergy: this.getMenuSynergy() });
    return true;
  }

  autoOptimizeMenu() {
    const avail = this.getAvailableRecipes();
    if (avail.length <= 3) {
      this.featuredMenu = avail.map((r) => r.id);
      this.emit('menuUpdated', { featuredMenu: [...this.featuredMenu], synergy: this.getMenuSynergy() });
      return [...this.featuredMenu];
    }

    let bestCombo = avail.slice(0, 3).map((r) => r.id);
    let bestScore = -1;
    for (let i = 0; i < avail.length; i++) {
      for (let j = i + 1; j < avail.length; j++) {
        for (let k = j + 1; k < avail.length; k++) {
          const trio = [avail[i].id, avail[j].id, avail[k].id];
          const syn = evaluateMenuSynergy(trio);
          const avgPrice = (avail[i].basePrice + avail[j].basePrice + avail[k].basePrice) / 300;
          const score = syn.coinBonus * 4 + syn.speedBonus * 2 + syn.tipBonus * 1.5 + syn.vipBonus * 2 + avgPrice;
          if (score > bestScore) {
            bestScore = score;
            bestCombo = trio;
          }
        }
      }
    }
    this.featuredMenu = bestCombo;
    this.emit('menuUpdated', { featuredMenu: [...this.featuredMenu], synergy: this.getMenuSynergy() });
    return [...this.featuredMenu];
  }

  canPrestige() {
    return this.level >= 5;
  }

  getPendingAcorns() {
    if (!this.canPrestige()) return 0;
    return Math.max(
      2,
      Math.floor((Math.max(5, this.level) - 3) * 1.5 + this.totalDishesServed / 18 + (this.tablesUnlocked - 1))
    );
  }

  getPrestigePerkCost(perkId) {
    const def = PRESTIGE_PERKS.find((p) => p.id === perkId);
    if (!def) return null;
    const cur = this.prestigePerks[perkId] || 0;
    if (cur >= def.maxLevel) return null;
    return def.baseCost + cur;
  }

  buyPrestigePerk(perkId) {
    const cost = this.getPrestigePerkCost(perkId);
    if (cost === null || this.acorns < cost) return false;
    this.acorns -= cost;
    this.prestigePerks[perkId] = (this.prestigePerks[perkId] || 0) + 1;
    this.emit('prestigePerkBought', { perkId, level: this.prestigePerks[perkId] });
    return true;
  }

  performSeasonalPrestige() {
    if (!this.canPrestige()) return null;
    const earnedAcorns = this.getPendingAcorns();

    // Preserve permanent collections, cosmetics, decor, mastery, and prestige meta-state!
    const kept = {
      ambiance: this.ambiance,
      gems: this.gems,
      unlockedHats: [...this.unlockedHats],
      equippedHat: this.equippedHat,
      unlockedDecor: [...this.unlockedDecor],
      catVisits: { ...this.catVisits },
      claimedCatMilestones: { ...this.claimedCatMilestones },
      recipeServed: { ...this.recipeServed },
      claimedRecipeStars: { ...this.claimedRecipeStars },
      seasonIndex: (this.seasonIndex + 1) % SEASONS.length,
      prestigeCount: this.prestigeCount + 1,
      acorns: this.acorns + earnedAcorns,
      prestigePerks: { ...this.prestigePerks },
      questsCompleted: this.questsCompleted,
      cratesCompleted: this.cratesCompleted,
      wokGamesPlayed: this.wokGamesPlayed,
    };

    this.reset();

    this.ambiance = kept.ambiance;
    this.gems = kept.gems;
    this.unlockedHats = kept.unlockedHats;
    this.equippedHat = kept.equippedHat;
    this.unlockedDecor = kept.unlockedDecor;
    this.catVisits = kept.catVisits;
    this.claimedCatMilestones = kept.claimedCatMilestones;
    this.recipeServed = kept.recipeServed;
    this.claimedRecipeStars = kept.claimedRecipeStars;
    this.seasonIndex = kept.seasonIndex;
    this.prestigeCount = kept.prestigeCount;
    this.acorns = kept.acorns;
    this.prestigePerks = kept.prestigePerks;
    this.questsCompleted = kept.questsCompleted;
    this.cratesCompleted = kept.cratesCompleted;
    this.wokGamesPlayed = kept.wokGamesPlayed;
    this.tutorialStep = 2;

    // Apply Grand Opening Nest Egg starting coin bonus!
    this.coins = 65 + (this.prestigePerks.head_start || 0) * 120;

    const season = this.getCurrentSeason();
    this.emit('seasonalPrestige', {
      earnedAcorns,
      totalAcorns: this.acorns,
      season,
      prestigeCount: this.prestigeCount,
    });
    return { earnedAcorns, season, prestigeCount: this.prestigeCount };
  }

  collectWelcomeBack() {
    const wb = this.pendingWelcomeBack;
    this.pendingWelcomeBack = null;
    return wb;
  }

  // --- Subtle "Next Goal" Guidance Pill ---

  getNextGoal() {
    if (this.boostCharge >= 100 && this.boostTimer <= 0) {
      return { icon: '✨', text: 'Happy Hour x2 is ready! Tap x2 below', action: 'boost' };
    }
    const readyQ = this.getClaimableQuestCount();
    if (readyQ > 0) {
      return { icon: '🎁', text: `${readyQ} Cozy Quest reward${readyQ > 1 ? 's' : ''} ready to claim!`, action: 'drawer', sheet: 'quests', subTab: 'quests' };
    }
    const albumClaims = this.getClaimableAlbumCount();
    if (albumClaims > 0) {
      return { icon: '📖', text: `${albumClaims} Album Gem reward${albumClaims > 1 ? 's' : ''} ready!`, action: 'drawer', sheet: 'album', subTab: 'cats' };
    }
    const readyCrates = this.crateOrders.filter((c) => this.canFulfillCrate(c.id)).length;
    if (readyCrates > 0) {
      return { icon: '🚚', text: `${readyCrates} Neighbor Crate ready to ship!`, action: 'drawer', sheet: 'quests', subTab: 'crates' };
    }
    const nextLockedStation = this.stations.find((s) => !s.unlocked);
    if (nextLockedStation) {
      const def = STATIONS.find((s) => s.id === nextLockedStation.id);
      const cost = this.getStationUpgradeCost(nextLockedStation.id);
      if (this.coins >= cost) {
        return { icon: '🍳', text: `Unlock ${def.shortName} now!`, action: 'drawer', sheet: 'upgrades', subTab: 'stations' };
      }
      return { icon: '🍳', text: `Next: Unlock ${def.shortName} (${cost} 🐾)`, action: 'drawer', sheet: 'upgrades', subTab: 'stations' };
    }
    const nextDecor = DECOR_ITEMS.find((d) => !this.unlockedDecor.includes(d.id) && this.coins >= d.costCoins);
    if (nextDecor) {
      return { icon: nextDecor.emoji, text: `Decorate with ${nextDecor.name}!`, action: 'drawer', sheet: 'upgrades', subTab: 'decor' };
    }
    if (this.canPrestige()) {
      return { icon: '🌰', text: `Host Seasonal Grand Opening (+${this.getPendingAcorns()} Acorns)!`, action: 'drawer', sheet: 'album', subTab: 'seasons' };
    }
    const ripe = this.getReadyCropCount();
    if (ripe > 0 && this.activeScene === 'bistro') {
      return { icon: '🌱', text: `${ripe} fresh crops ripe in Sprout Meadow!`, action: 'scene', scene: 'meadow' };
    }
    const availRecs = this.getAvailableRecipes();
    if (availRecs.length >= 2 && this.featuredMenu.length < Math.min(3, availRecs.length)) {
      return { icon: '🍽️', text: 'Set Today’s Featured Menu for synergy bonuses!', action: 'drawer', sheet: 'quests', subTab: 'menu' };
    }
    return { icon: '✨', text: 'Tap counters to Sizzle Golden Dishes & build Cozy Flow!', action: 'none' };
  }

  _buildCrateOrder() {
    const unlockedCrops = this.getUnlockedCrops();
    const cropA = unlockedCrops[Math.floor(this.rng() * unlockedCrops.length)];
    const cropB = unlockedCrops.length > 1
      ? unlockedCrops.filter((c) => c !== cropA)[Math.floor(this.rng() * (unlockedCrops.length - 1))]
      : cropA;
    const qtyA = 2 + Math.floor(this.rng() * (2 + Math.min(3, this.level)));
    const qtyB = cropB !== cropA ? 1 + Math.floor(this.rng() * (1 + Math.min(2, this.level))) : 0;

    const items = [{ cropId: cropA, qty: qtyA }];
    if (qtyB > 0) items.push({ cropId: cropB, qty: qtyB });

    const baseVal = items.reduce((sum, it) => sum + CROPS[it.cropId].sellValue * it.qty, 0);
    const rewardCoins = Math.round(baseVal * 2.4 * this.getCoinMultiplier());
    const rewardGems = 2 + Math.min(4, Math.floor(this.level / 2) + (qtyB > 0 ? 1 : 0));

    const customerNames = ['Grandma Whiskers', 'Baker Barnaby', 'Picnic Kitty Club', 'Sprout School', 'Cozy Train Cafe'];
    return {
      id: `crate_${this.nextCrateId++}`,
      title: customerNames[Math.floor(this.rng() * customerNames.length)],
      items,
      rewardCoins,
      rewardGems,
      xp: 28 + this.level * 6,
    };
  }

  _ensureCrateOrders() {
    while (this.crateOrders.length < 3) {
      this.crateOrders.push(this._buildCrateOrder());
    }
  }

  swapCrateOrder(crateId) {
    const idx = this.crateOrders.findIndex((c) => c.id === crateId);
    if (idx === -1) return false;
    this.crateOrders[idx] = this._buildCrateOrder();
    this.emit('crateSwapped', { crateId });
    return true;
  }

  canFulfillCrate(crateId) {
    const crate = this.crateOrders.find((c) => c.id === crateId);
    if (!crate) return false;
    return crate.items.every((it) => (this.pantry[it.cropId] || 0) >= it.qty);
  }

  fulfillCrate(crateId) {
    const idx = this.crateOrders.findIndex((c) => c.id === crateId);
    if (idx === -1) return false;
    const crate = this.crateOrders[idx];
    if (!this.canFulfillCrate(crateId)) return false;

    for (const it of crate.items) {
      this.pantry[it.cropId] -= it.qty;
    }
    this.coins += crate.rewardCoins;
    this.gems += crate.rewardGems;
    this.cratesCompleted += 1;
    this.addXp(crate.xp);
    this.crateOrders.splice(idx, 1);
    this._ensureCrateOrders();
    this.emit('crateFulfilled', {
      rewardCoins: crate.rewardCoins,
      rewardGems: crate.rewardGems,
    });
    return true;
  }

  // --- Core Simulation Loop ---

  _assignOrderToStation(customer) {
    if (customer.state !== 'waiting') return false;
    const rec = RECIPES[customer.recipeId];
    const st = this.stations.find((s) => s.id === rec.stationId && s.unlocked && !s.activeOrderId);
    if (!st) return false;

    st.activeOrderId = customer.id;
    st.cookProgress = 0;
    st.sizzleTaps = 0;
    st.isGolden = false;

    if ((this.pantry[rec.cropId] || 0) > 0) {
      this.pantry[rec.cropId] -= 1;
      st.isFarmFresh = true;
    } else {
      st.isFarmFresh = false;
    }

    const speedFactor = 1 + (st.level - 1) * 0.14 + this.getCookSpeedBonus() + (this.boostTimer > 0 ? 0.45 : 0);
    st.cookDuration = Math.max(1.0, rec.cookTime / speedFactor);
    customer.state = 'cooking';
    return true;
  }

  _assignWaitingOrders() {
    for (const c of this.customers) {
      if (c.state === 'waiting') {
        this._assignOrderToStation(c);
      }
    }
  }

  _completeServing(customer, { isGolden, isFarmFresh }) {
    const prevMastery = getRecipeMasteryStars(this.recipeServed[customer.recipeId] || 0);
    this.recipeServed[customer.recipeId] = (this.recipeServed[customer.recipeId] || 0) + 1;
    const newMastery = getRecipeMasteryStars(this.recipeServed[customer.recipeId]);

    this.catVisits[customer.breedId] = (this.catVisits[customer.breedId] || 0) + 1;

    const price = this.getDishPrice(customer.recipeId, {
      isGolden,
      isFarmFresh,
      isVip: customer.isVip,
      includeCombo: true,
    });
    const cravingFulfilled = Boolean(customer.isVip && customer.vipCravingTimer > 0);
    const vipBonusMult = 0.6 + (this.prestigePerks.vip_magnet || 0) * 0.15;
    const cravingBonusCoins = cravingFulfilled ? Math.round(price * vipBonusMult) : 0;

    customer.state = 'eating';
    customer.eatTimer = 2.6;
    customer.vipCravingTimer = 0;
    customer.servedGolden = isGolden;
    customer.servedFresh = isFarmFresh;
    customer.bounce = 1.0;

    // Favorite Dish bonus tip into the Honey-Paw Tip Jar!
    const tipRate = (customer.isFavoriteOrder ? 0.35 : 0.15) * this.getTipRateMultiplier();
    const tipAdded = Math.max(2, Math.round(price * tipRate));
    this.tipJarCoins = Math.min(this.getTipJarCap(), this.tipJarCoins + tipAdded);

    const totalPayout = price + cravingBonusCoins;
    const label = cravingFulfilled
      ? `👑 +${totalPayout}`
      : isGolden
        ? `+${price} ✨`
        : customer.isFavoriteOrder
          ? `+${price} 💕`
          : isFarmFresh
            ? `+${price} 🌱`
            : `+${price}`;

    this.addCoins(totalPayout, customer.x, customer.y - 26, 'bistro', label);
    const arcCount = isGolden || customer.isVip ? 4 : 2;
    for (let i = 0; i < arcCount; i++) {
      this.pushEffect({
        kind: 'coin_arc',
        scene: 'bistro',
        x: customer.x,
        y: customer.y - 12,
        vx: (i - (arcCount - 1) / 2) * 32,
        vy: -70 - (i % 2) * 16,
        age: 0,
        duration: 0.68,
      });
    }
    if (customer.isVip) {
      const gemGain = cravingFulfilled ? 2 : 1;
      this.gems += gemGain;
      this.pushEffect({
        kind: 'coin_float',
        scene: 'bistro',
        x: customer.x + 18,
        y: customer.y - 44,
        text: cravingFulfilled ? `👑 +${gemGain} 💎` : '+1 💎',
        age: 0,
        duration: 1.35,
      });
      if (cravingFulfilled) {
        this.boostCharge = Math.min(100, this.boostCharge + 15);
        this.emit('vipCravingFulfilled', {
          breedId: customer.breedId,
          bonusCoins: cravingBonusCoins,
          gems: gemGain,
        });
      }
    }

    if (newMastery > prevMastery) {
      this.emit('recipeMasteryUp', { recipeId: customer.recipeId, stars: newMastery });
    }

    this.totalDishesServed += 1;
    this._recordQuestProgress('serve_dishes', 1);
    this.boostCharge = Math.min(100, this.boostCharge + 8);
    this.addXp(RECIPES[customer.recipeId]?.xp || 12);
    this.pushEffect({ kind: 'heart', scene: 'bistro', x: customer.x, y: customer.y - 16, age: 0, duration: 0.95 });
    this.emit('dishServed', {
      recipeId: customer.recipeId,
      breedId: customer.breedId,
      price: totalPayout,
      isGolden,
      isFarmFresh,
      isVip: customer.isVip,
      cravingFulfilled,
      isFavorite: customer.isFavoriteOrder,
    });
  }

  tick(dtRaw) {
    const dt = Math.min(Math.max(dtRaw, 0), 0.25);
    this.time += dt;

    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.weatherBonusTimer > 0) this.weatherBonusTimer = Math.max(0, this.weatherBonusTimer - dt);
    if (this.compostCooldown > 0) this.compostCooldown = Math.max(0, this.compostCooldown - dt);
    if (this.wokCooldown > 0) this.wokCooldown = Math.max(0, this.wokCooldown - dt);
    if (this.tipJarBounce > 0) this.tipJarBounce = Math.max(0, this.tipJarBounce - dt * 3.5);

    // Gentle, stress-free Cozy Flow decay
    if (this.comboCount > 0) {
      if (this.comboTimer > 0) {
        this.comboTimer = Math.max(0, this.comboTimer - dt);
      } else {
        this.comboDecayTick += dt;
        if (this.comboDecayTick >= 2.2) {
          this.comboDecayTick = 0;
          this.comboCount = Math.max(0, this.comboCount - 1);
        }
      }
    }

    // Passive Honey-Paw Tip Jar accumulation
    const passiveTipPerSec =
      (0.55 + this.tipJarLevel * 0.55 + this.tablesUnlocked * 0.2) *
      this.getCoinMultiplier() *
      this.getTipRateMultiplier();
    this.tipJarCoins = Math.min(this.getTipJarCap(), this.tipJarCoins + passiveTipPerSec * dt);

    this._tickFarm(dt);
    this._tickSproutHelpers(dt);
    this._tickWeather(dt);
    this._tickBalloon(dt);
    this._tickBistro(dt);
    this._tickEffects(dt);
  }

  _tickBalloon(dt) {
    if (this.balloon) {
      this.balloon.x += this.balloon.vx * dt;
      if (this.balloon.x > WORLD_W + 56 || this.balloon.x < -56) {
        this.balloon = null;
        this.nextBalloonIn = 24 + this.rng() * 14;
      }
      return;
    }
    this.nextBalloonIn -= dt;
    if (this.nextBalloonIn <= 0) {
      const fromLeft = this.rng() < 0.5;
      this.balloon = {
        x: fromLeft ? -36 : WORLD_W + 36,
        y: 158 + this.rng() * 34,
        vx: fromLeft ? 28 : -28,
        seed: this.rng() * 10,
      };
    }
  }

  _tickFarm(dt) {
    const mult = this.getGrowthMultiplier();
    for (const p of this.plots) {
      if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - dt * 3.5);
      if (p.bedIdx >= this.bedsUnlocked || !p.cropId || p.progress >= 1) continue;
      const crop = CROPS[p.cropId];
      const waterBonus = p.watered ? 1.85 : 1.0;
      p.progress = Math.min(1, p.progress + (dt * mult * waterBonus) / crop.growTime);
      if (p.progress >= 1) {
        p.bounce = 0.85;
      }
    }
  }

  _tickSproutHelpers(dt) {
    const updateBuddy = (id, buddy, canHarvest, canReplant) => {
      if (buddy.level <= 0) return;
      if (buddy.bounce > 0) buddy.bounce = Math.max(0, buddy.bounce - dt * 3);

      const dx = buddy.targetX - buddy.x;
      const dy = buddy.targetY - buddy.y;
      const dist = Math.hypot(dx, dy);
      const speed = 58 + buddy.level * 12;
      if (dist > 3) {
        buddy.x += (dx / dist) * Math.min(dist, speed * dt);
        buddy.y += (dy / dist) * Math.min(dist, speed * dt);
      }

      buddy.actionTimer -= dt;
      if (buddy.actionTimer > 0) return;

      const cooldown = Math.max(1.1, 4.6 - buddy.level * 0.58);
      buddy.actionTimer = cooldown;

      const unlockedPlots = this.plots.filter((p) => p.bedIdx < this.bedsUnlocked);
      if (canHarvest) {
        const ripe = unlockedPlots.find((p) => p.cropId && p.progress >= 1);
        if (ripe) {
          const pos = this.getPlotWorldPos(ripe);
          buddy.targetX = pos.x;
          buddy.targetY = pos.y + 8;
          this.interactPlot(ripe.id, { preferAction: 'harvest', fromHelper: true });
          buddy.bounce = 0.85;
          return;
        }
      }
      const dry = unlockedPlots.find((p) => p.cropId && p.progress < 1 && !p.watered);
      if (dry) {
        const pos = this.getPlotWorldPos(dry);
        buddy.targetX = pos.x;
        buddy.targetY = pos.y + 8;
        this.interactPlot(dry.id, { preferAction: 'water', fromHelper: true });
        buddy.bounce = 0.7;
        return;
      }
      if (canReplant) {
        const empty = unlockedPlots.find((p) => !p.cropId);
        if (empty) {
          const pos = this.getPlotWorldPos(empty);
          buddy.targetX = pos.x;
          buddy.targetY = pos.y + 8;
          const unlocked = this.getUnlockedCrops();
          let lowest = unlocked[0];
          for (const cid of unlocked) {
            if ((this.pantry[cid] || 0) < (this.pantry[lowest] || 0)) lowest = cid;
          }
          empty.cropId = lowest;
          empty.progress = 0.05;
          empty.watered = false;
          empty.golden = this.rng() < 0.06 + this.getDecorBonuses().goldenChanceBonus;
          empty.bounce = 0.75;
          buddy.bounce = 0.7;
          return;
        }
      }
      buddy.targetX = 140 + this.rng() * 140;
      buddy.targetY = 260 + this.rng() * 160;
    };

    updateBuddy('pip', this.helpers.pip, true, false);
    updateBuddy('mochi_sprout', this.helpers.mochi_sprout, true, true);
  }

  _tickWeather(dt) {
    if (this.weather) {
      this.weather.x += this.weather.vx * dt;
      if (this.weather.x > WORLD_W + 60) {
        this.weather = null;
        this.nextWeatherIn = 22 + this.rng() * 14;
      }
      return;
    }
    this.nextWeatherIn -= dt;
    if (this.nextWeatherIn <= 0) {
      this.weather = {
        type: this.rng() < 0.5 ? 'rain' : 'sun',
        x: -48,
        y: 108 + this.rng() * 35,
        vx: 26,
      };
    }
  }

  _tickBistro(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnCustomer();
      this.spawnTimer = Math.max(1.5, 3.8 - this.tablesUnlocked * 0.32);
    }

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      if (c.bounce > 0) c.bounce = Math.max(0, c.bounce - dt * 3.5);
      // Optional VIP Craving bonus timer (never makes them angry or leave when it expires!)
      if (c.isVip && (c.state === 'waiting' || c.state === 'cooking') && c.vipCravingTimer > 0) {
        c.vipCravingTimer = Math.max(0, c.vipCravingTimer - dt);
      }
      if (c.state === 'walking_in' || c.state === 'leaving') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        const speed = 96;
        if (dist <= 3) {
          c.x = c.targetX;
          c.y = c.targetY;
          if (c.state === 'walking_in') {
            c.state = 'waiting';
            c.bounce = 0.65;
          } else {
            this.customers.splice(i, 1);
          }
        } else {
          c.x += (dx / dist) * Math.min(dist, speed * dt);
          c.y += (dy / dist) * Math.min(dist, speed * dt);
        }
      } else if (c.state === 'eating') {
        c.eatTimer -= dt;
        if (c.eatTimer <= 0) {
          c.state = 'leaving';
          c.targetX = 210;
          c.targetY = 64;
        }
      }
    }

    this._assignWaitingOrders();

    for (const st of this.stations) {
      if (st.chefBounce > 0) st.chefBounce = Math.max(0, st.chefBounce - dt * 3.5);
      if (!st.unlocked || !st.activeOrderId) continue;

      const customer = this.customers.find((c) => c.id === st.activeOrderId);
      if (!customer) {
        st.activeOrderId = null;
        st.cookProgress = 0;
        continue;
      }

      st.cookProgress = Math.min(1, st.cookProgress + dt / st.cookDuration);
      if (st.cookProgress >= 1) {
        const freeWaiter = this.waiters.find((w) => w.state === 'idle');
        const layout = STATION_LAYOUT[st.slot];
        if (freeWaiter) {
          freeWaiter.state = 'to_customer';
          freeWaiter.x = layout.x;
          freeWaiter.y = layout.y - 26;
          freeWaiter.orderId = customer.id;
          freeWaiter.carryingRecipeId = customer.recipeId;
          freeWaiter.carryingGolden = st.isGolden;
          freeWaiter.carryingFresh = st.isFarmFresh;
        } else {
          this._completeServing(customer, { isGolden: st.isGolden, isFarmFresh: st.isFarmFresh });
        }
        st.activeOrderId = null;
        st.cookProgress = 0;
        st.sizzleTaps = 0;
        st.isGolden = false;
        st.isFarmFresh = false;
      }
    }

    const waiterSpeed = 128 + this.waiterLevel * 22 + (this.boostTimer > 0 ? 40 : 0);
    for (const w of this.waiters) {
      if (w.state === 'to_customer') {
        const target = this.customers.find((c) => c.id === w.orderId);
        if (!target) {
          w.state = 'returning';
          w.carryingRecipeId = null;
          continue;
        }
        const dx = target.x - w.x;
        const dy = target.y + 10 - w.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 12) {
          this._completeServing(target, {
            isGolden: w.carryingGolden,
            isFarmFresh: w.carryingFresh,
          });
          w.state = 'returning';
          w.carryingRecipeId = null;
          w.orderId = null;
        } else {
          w.x += (dx / dist) * Math.min(dist, waiterSpeed * dt);
          w.y += (dy / dist) * Math.min(dist, waiterSpeed * dt);
        }
      } else if (w.state === 'returning') {
        const dx = w.homeX - w.x;
        const dy = w.homeY - w.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 4) {
          w.x = w.homeX;
          w.y = w.homeY;
          w.state = 'idle';
        } else {
          w.x += (dx / dist) * Math.min(dist, waiterSpeed * dt);
          w.y += (dy / dist) * Math.min(dist, waiterSpeed * dt);
        }
      }
    }
  }

  _tickEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].age += dt;
      if (this.effects[i].age >= this.effects[i].duration) {
        this.effects.splice(i, 1);
      }
    }
  }

  // --- Fair Offline Idle Earnings & Sprout Helper Catch-up ---

  applyOfflineProgress(elapsedSecRaw) {
    const offlineLv = this.prestigePerks.offline_mastery || 0;
    const maxCapSec = 28800 + offlineLv * 7200; // 8h base + 2h per Cozy Night Shift level
    const elapsedSec = Math.min(maxCapSec, Math.max(0, Number(elapsedSecRaw) || 0));
    if (elapsedSec < 15) return null;

    // 1. Advance planted crops honoring hats, decor, season & prestige growth bonuses!
    const growthMult = this.getGrowthMultiplier();
    let cropsRipened = 0;
    for (const p of this.plots) {
      if (p.bedIdx >= this.bedsUnlocked || !p.cropId || p.progress >= 1) continue;
      const crop = CROPS[p.cropId];
      const waterBonus = p.watered ? 1.85 : 1.0;
      p.progress = Math.min(1, p.progress + (elapsedSec * growthMult * waterBonus) / crop.growTime);
      if (p.progress >= 1) cropsRipened++;
    }

    // 2. Sprout Helper offline harvest catch-up into pantry!
    let cropsHarvestedOffline = 0;
    const helperPower = (this.helpers.pip.level || 0) + (this.helpers.mochi_sprout.level || 0) * 1.6;
    if (helperPower > 0 && elapsedSec >= 60) {
      const unlocked = this.getUnlockedCrops();
      const cycles = Math.min(36, Math.floor((elapsedSec / 45) * (0.45 + helperPower * 0.18)));
      if (cycles > 0 && unlocked.length > 0) {
        const yieldPer = 2 + (this.helpers.mochi_sprout.level >= 2 ? 1 : 0);
        for (let i = 0; i < cycles; i++) {
          const cid = unlocked[i % unlocked.length];
          this.pantry[cid] = (this.pantry[cid] || 0) + yieldPer;
          cropsHarvestedOffline += yieldPer;
        }
        this.totalCropsHarvested += cropsHarvestedOffline;
      }
    }

    // 3. Fair idle bistro earnings + fill Tip Jar
    const unlockedStationCount = this.stations.filter((s) => s.unlocked).length;
    const avgStationLv =
      this.stations.filter((s) => s.unlocked).reduce((acc, s) => acc + s.level, 0) / Math.max(1, unlockedStationCount);
    const offlineMult = 1 + offlineLv * 0.25;
    const ratePerSec =
      (1.25 + unlockedStationCount * 0.9 * (1 + (avgStationLv - 1) * 0.25) + this.tablesUnlocked * 0.4 + this.waiterLevel * 0.25) *
      this.getCoinMultiplier() *
      offlineMult;
    const idleCoins = Math.max(8, Math.round(elapsedSec * ratePerSec * 0.42));
    this.coins += idleCoins;

    const tipBefore = this.tipJarCoins;
    const tipGain = Math.round(idleCoins * 0.35 * this.getTipRateMultiplier());
    this.tipJarCoins = Math.min(this.getTipJarCap(), this.tipJarCoins + tipGain);
    const tipJarAdded = Math.max(0, Math.round(this.tipJarCoins - tipBefore));

    const summary = {
      elapsedSec: Math.round(elapsedSec),
      coinsEarned: idleCoins,
      tipJarAdded,
      cropsRipened,
      cropsHarvestedOffline,
    };
    this.pendingWelcomeBack = summary;
    return summary;
  }

  // --- Save / Load Serialization (Supports v1, v2, and v3 seamlessly!) ---

  serialize() {
    return {
      v: 3,
      savedAt: Date.now(),
      ambiance: this.ambiance,
      coins: this.coins,
      gems: this.gems,
      level: this.level,
      xp: this.xp,
      totalDishesServed: this.totalDishesServed,
      totalCropsHarvested: this.totalCropsHarvested,
      goldenDishesCooked: this.goldenDishesCooked,
      boostCharge: this.boostCharge,
      tipJarLevel: this.tipJarLevel,
      tipJarCoins: Math.floor(this.tipJarCoins),
      pantry: { ...this.pantry },
      selectedSeed: this.selectedSeed,
      bedsUnlocked: this.bedsUnlocked,
      tablesUnlocked: this.tablesUnlocked,
      waiterLevel: this.waiterLevel,
      unlockedHats: [...this.unlockedHats],
      equippedHat: this.equippedHat,
      unlockedDecor: [...this.unlockedDecor],
      featuredMenu: [...this.featuredMenu],
      seasonIndex: this.seasonIndex,
      prestigeCount: this.prestigeCount,
      acorns: this.acorns,
      prestigePerks: { ...this.prestigePerks },
      catVisits: { ...this.catVisits },
      claimedCatMilestones: { ...this.claimedCatMilestones },
      recipeServed: { ...this.recipeServed },
      claimedRecipeStars: { ...this.claimedRecipeStars },
      cratesCompleted: this.cratesCompleted,
      crateOrders: this.crateOrders,
      questsCompleted: this.questsCompleted,
      quests: this.quests,
      wokGamesPlayed: this.wokGamesPlayed,
      tutorialStep: this.tutorialStep,
      plots: this.plots.map((p) => ({
        id: p.id,
        cropId: p.cropId,
        progress: Number(p.progress.toFixed(3)),
        watered: p.watered,
        golden: Boolean(p.golden),
      })),
      stations: this.stations.map((s) => ({
        id: s.id,
        unlocked: s.unlocked,
        level: s.level,
      })),
      helpers: {
        pip: { level: this.helpers.pip.level },
        mochi_sprout: { level: this.helpers.mochi_sprout.level },
      },
    };
  }

  hydrate(data, { now = Date.now() } = {}) {
    if (!data || (data.v !== 1 && data.v !== 2 && data.v !== 3)) return false;

    if (data.ambiance && AMBIANCE_MODES.some((m) => m.id === data.ambiance)) {
      this.ambiance = data.ambiance;
    }
    this.coins = Number(data.coins) || 0;
    this.gems = Number(data.gems) || 0;
    this.level = Math.max(1, Number(data.level) || 1);
    this.xp = Math.max(0, Number(data.xp) || 0);
    this.totalDishesServed = Number(data.totalDishesServed) || 0;
    this.totalCropsHarvested = Number(data.totalCropsHarvested) || 0;
    this.goldenDishesCooked = Number(data.goldenDishesCooked) || 0;
    this.boostCharge = Math.min(100, Math.max(0, Number(data.boostCharge) || 0));
    this.tipJarLevel = Math.max(1, Number(data.tipJarLevel) || 1);
    this.tipJarCoins = Math.min(this.getTipJarCap(), Math.max(0, Number(data.tipJarCoins) || 0));

    if (data.pantry) {
      for (const id of CROP_ORDER) {
        this.pantry[id] = Math.max(0, Number(data.pantry[id]) || 0);
      }
    }
    if (data.selectedSeed && CROPS[data.selectedSeed]) {
      this.selectedSeed = data.selectedSeed;
    }
    this.bedsUnlocked = Math.min(BED_LAYOUT.length, Math.max(2, Number(data.bedsUnlocked) || 2));
    this.tablesUnlocked = Math.min(TABLE_LAYOUT.length, Math.max(2, Number(data.tablesUnlocked) || 2));
    this.waiterLevel = Math.max(1, Number(data.waiterLevel) || 1);
    while (this.waiters.length < this.waiterLevel + 1) {
      const idx = this.waiters.length;
      const homeX = WAITER_HOME_XS[idx] ?? 110 + idx * 55;
      this.waiters.push(this._createWaiter(idx, CAT_BREEDS[(idx + 2) % 6].id, homeX, 496));
    }
    if (Array.isArray(data.unlockedHats)) {
      this.unlockedHats = Array.from(new Set(['none', 'straw', ...data.unlockedHats]));
    }
    if (data.equippedHat && this.unlockedHats.includes(data.equippedHat)) {
      this.equippedHat = data.equippedHat;
    }

    if (Array.isArray(data.unlockedDecor)) {
      const validIds = new Set(DECOR_ITEMS.map((d) => d.id));
      this.unlockedDecor = Array.from(new Set(data.unlockedDecor.filter((id) => validIds.has(id))));
    }
    if (Array.isArray(data.featuredMenu)) {
      this.featuredMenu = Array.from(new Set(data.featuredMenu.filter((id) => Boolean(RECIPES[id])))).slice(0, 3);
    }
    this.seasonIndex = Math.max(0, Number(data.seasonIndex) || 0) % SEASONS.length;
    this.prestigeCount = Math.max(0, Number(data.prestigeCount) || 0);
    this.acorns = Math.max(0, Number(data.acorns) || 0);
    if (data.prestigePerks && typeof data.prestigePerks === 'object') {
      for (const perk of PRESTIGE_PERKS) {
        this.prestigePerks[perk.id] = Math.min(
          perk.maxLevel,
          Math.max(0, Number(data.prestigePerks[perk.id]) || 0)
        );
      }
    }

    if (data.catVisits) {
      for (const b of CAT_BREEDS) {
        this.catVisits[b.id] = Math.max(0, Number(data.catVisits[b.id]) || 0);
      }
    }
    if (data.claimedCatMilestones) {
      for (const b of CAT_BREEDS) {
        this.claimedCatMilestones[b.id] = Boolean(data.claimedCatMilestones[b.id]);
      }
    }
    if (data.recipeServed) {
      for (const rid of RECIPE_ORDER) {
        this.recipeServed[rid] = Math.max(0, Number(data.recipeServed[rid]) || 0);
      }
    }
    if (data.claimedRecipeStars) {
      for (const rid of RECIPE_ORDER) {
        this.claimedRecipeStars[rid] = Math.max(0, Number(data.claimedRecipeStars[rid]) || 0);
      }
    }

    this.cratesCompleted = Number(data.cratesCompleted) || 0;
    this.questsCompleted = Number(data.questsCompleted) || 0;
    this.wokGamesPlayed = Number(data.wokGamesPlayed) || 0;
    this.tutorialStep = Number(data.tutorialStep) || 0;

    if (Array.isArray(data.plots)) {
      for (const saved of data.plots) {
        const target = this.plots[saved.id];
        if (target) {
          target.cropId = saved.cropId && CROPS[saved.cropId] ? saved.cropId : null;
          target.progress = Math.min(1, Math.max(0, Number(saved.progress) || 0));
          target.watered = Boolean(saved.watered);
          target.golden = Boolean(saved.golden);
        }
      }
    }

    if (Array.isArray(data.stations)) {
      for (const saved of data.stations) {
        const target = this.stations.find((s) => s.id === saved.id);
        if (target) {
          target.unlocked = Boolean(saved.unlocked);
          target.level = Math.max(1, Number(saved.level) || 1);
        }
      }
    }

    if (data.helpers?.pip) this.helpers.pip.level = Math.max(0, Number(data.helpers.pip.level) || 0);
    if (data.helpers?.mochi_sprout) this.helpers.mochi_sprout.level = Math.max(0, Number(data.helpers.mochi_sprout.level) || 0);

    if (Array.isArray(data.crateOrders) && data.crateOrders.length > 0) {
      this.crateOrders = data.crateOrders;
      this.nextCrateId = this.crateOrders.length + 10;
    } else {
      this.crateOrders = [];
    }
    this._ensureCrateOrders();

    if (Array.isArray(data.quests) && data.quests.length > 0) {
      this.quests = data.quests;
      this.nextQuestId = this.quests.length + 10;
    } else {
      this.quests = [];
    }
    this._ensureQuests();

    if (data.savedAt && Number(data.savedAt) > 0 && now > Number(data.savedAt)) {
      const elapsedSec = (now - Number(data.savedAt)) / 1000;
      this.applyOfflineProgress(elapsedSec);
    }

    return true;
  }
}
