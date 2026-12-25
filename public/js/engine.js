import {
  CROPS,
  CROP_ORDER,
  STATIONS,
  STATION_MAX_LEVEL,
  STATION_MILESTONES,
  TERRACE_UNLOCK_COST,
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
  getStationMilestoneInfo,
  xpForLevel,
} from './data.js';

// Logical portrait canvas coordinate space (scales crisply to any mobile/desktop DPR)
export const WORLD_W = 420;
export const WORLD_H = 680;
export const BISTRO_WORLD_H = 980;
export const MEADOW_WORLD_H = 760;

// Key Bistro architectural coordinates matching References 1 & 2
export const ARCHWAY_POS = { x: 274, y: 314 };
export const SIGNBOARD_POS = { x: 364, y: 318 };
export const TERRACE_BOUNDS = { x: 8, y: 122, w: 196, h: 162 };
export const WAITER_HOME_Y = 786;
export const WAITER_HOME_XS = [104, 156, 208, 260, 312];

export const TIP_JAR_POS = { x: 374, y: 404 };

// Sprout Meadow landmarks matching Reference 3
export const COMPOST_POS = { x: 64, y: 148 };
export const SHED_POS = { x: 348, y: 118 };
export const PLANTER_POS = { x: 124, y: 78 };
export const BASKET_POS = { x: 66, y: 356 };
export const STUMP_POS = { x: 352, y: 356 };
export const WELL_POS = { x: 210, y: 696 };

export const INDOOR_TABLE_COUNT = 6;

export const TABLE_LAYOUT = [
  // Indoor dining hall (6 tables, top front-facing + bottom back-facing seats like References 1 & 2)
  {
    id: 0,
    x: 102,
    y: 492,
    w: 98,
    h: 42,
    cloth: 'pink',
    isTerrace: false,
    seats: [
      { dx: -24, dy: -26, side: 'top', facing: 'front' },
      { dx: 24, dy: -26, side: 'top', facing: 'front' },
      { dx: -24, dy: 28, side: 'bottom', facing: 'back' },
    ],
  },
  {
    id: 1,
    x: 318,
    y: 492,
    w: 98,
    h: 42,
    cloth: 'pink',
    isTerrace: false,
    seats: [
      { dx: -24, dy: -26, side: 'top', facing: 'front' },
      { dx: 24, dy: -26, side: 'top', facing: 'front' },
      { dx: 24, dy: 28, side: 'bottom', facing: 'back' },
    ],
  },
  {
    id: 2,
    x: 102,
    y: 604,
    w: 98,
    h: 42,
    cloth: 'pink',
    isTerrace: false,
    seats: [
      { dx: -24, dy: -26, side: 'top', facing: 'front' },
      { dx: 24, dy: -26, side: 'top', facing: 'front' },
      { dx: -24, dy: 28, side: 'bottom', facing: 'back' },
    ],
  },
  {
    id: 3,
    x: 318,
    y: 604,
    w: 98,
    h: 42,
    cloth: 'pink',
    isTerrace: false,
    seats: [
      { dx: -24, dy: -26, side: 'top', facing: 'front' },
      { dx: 24, dy: -26, side: 'top', facing: 'front' },
      { dx: 24, dy: 28, side: 'bottom', facing: 'back' },
    ],
  },
  {
    id: 4,
    x: 210,
    y: 548,
    w: 78,
    h: 40,
    cloth: 'pink',
    isTerrace: false,
    seats: [
      { dx: 0, dy: -25, side: 'top', facing: 'front' },
      { dx: 0, dy: 27, side: 'bottom', facing: 'back' },
    ],
  },
  {
    id: 5,
    x: 210,
    y: 706,
    w: 112,
    h: 42,
    cloth: 'pink',
    isTerrace: false,
    seats: [
      { dx: -26, dy: -26, side: 'top', facing: 'front' },
      { dx: 26, dy: -26, side: 'top', facing: 'front' },
      { dx: -26, dy: 28, side: 'bottom', facing: 'back' },
      { dx: 26, dy: 28, side: 'bottom', facing: 'back' },
    ],
  },
  // Outdoor Wooden Terrace tables (unlocked via Outdoor Terrace Expansion, matching Reference 2!)
  {
    id: 6,
    x: 102,
    y: 232,
    w: 112,
    h: 36,
    cloth: 'wood',
    isTerrace: true,
    seats: [
      { dx: -30, dy: -24, side: 'top', facing: 'front' },
      { dx: 0, dy: -24, side: 'top', facing: 'front' },
      { dx: 30, dy: -24, side: 'top', facing: 'front' },
      { dx: 0, dy: 24, side: 'bottom', facing: 'back' },
    ],
  },
  {
    id: 7,
    x: 102,
    y: 162,
    w: 92,
    h: 34,
    cloth: 'wood',
    isTerrace: true,
    seats: [
      { dx: -24, dy: -22, side: 'top', facing: 'front' },
      { dx: 24, dy: -22, side: 'top', facing: 'front' },
    ],
  },
];

export const STATION_LAYOUT = [
  { id: 'juicer', x: 60, y: 878, w: 86, h: 72, pickupX: 60, pickupY: 822, isTopBar: false },
  { id: 'sandwich', x: 160, y: 878, w: 86, h: 72, pickupX: 160, pickupY: 822, isTopBar: false },
  { id: 'skillet', x: 260, y: 878, w: 86, h: 72, pickupX: 260, pickupY: 822, isTopBar: false },
  { id: 'hearth', x: 360, y: 878, w: 86, h: 72, pickupX: 360, pickupY: 822, isTopBar: false },
  // 5th Station: Top-left Milkshake & Coffee Dispenser Bar (exact spot in References 1 & 2!)
  { id: 'drink_bar', x: 114, y: 368, w: 166, h: 58, pickupX: 114, pickupY: 416, isTopBar: true },
];

// 9 staggered 2x2 beds arranged like Reference 3 (1-2-1-2-1-2 rhythm)
export const BED_LAYOUT = [
  { id: 0, x: 210, y: 176 },
  { id: 1, x: 92, y: 264 },
  { id: 2, x: 328, y: 264 },
  { id: 3, x: 210, y: 356 },
  { id: 4, x: 92, y: 446 },
  { id: 5, x: 328, y: 446 },
  { id: 6, x: 210, y: 536 },
  { id: 7, x: 92, y: 626 },
  { id: 8, x: 328, y: 626 },
];

export const PLOT_OFFSETS = [
  { dx: -25, dy: -16 },
  { dx: 25, dy: -16 },
  { dx: -25, dy: 16 },
  { dx: 25, dy: 16 },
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

    // Pantry inventory (Farm-to-Table fresh crops) + non-blocking shortage hints
    this.pantry = {
      carrot: 4,
      wheat: 2,
      tomato: 2,
      potato: 0,
      berry: 0,
      mushroom: 0,
    };
    this.pantryShortages = {};
    this.selectedSeed = 'carrot';

    // Unlocked beds & 36 plots (9 beds x 4 slots)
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

    // Bistro stations (5 stations including Milkshake & Coffee Bar)
    const chefBreeds = ['calico', 'tabby', 'gray_striped', 'persian', 'brown_tabby'];
    this.stations = STATIONS.map((s, idx) => ({
      id: s.id,
      unlocked: s.unlockedByDefault,
      level: 1,
      slot: idx,
      activeOrderId: null,
      activeRecipeId: null,
      cookProgress: 0,
      cookDuration: 3.4,
      sizzleTaps: 0,
      isGolden: false,
      isFarmFresh: false,
      readyOrder: null, // { customerId, recipeId, isGolden, isFarmFresh, claimedByWaiterId }
      upgradeGlow: 0,
      chefBreed: chefBreeds[idx % chefBreeds.length],
      chefBounce: 0,
    }));
    this.claimedStationMilestones = {};
    for (const s of STATIONS) this.claimedStationMilestones[s.id] = 0;

    // Bistro indoor tables + Outdoor Wooden Terrace expansion
    this.tablesUnlocked = 2;
    this.terraceUnlocked = false;
    this.customers = [];
    this.nextCustomerId = 1;
    this.spawnTimer = 0.6;

    // Waiters carrying dishes (evenly spaced in front of kitchen counter)
    this.waiterLevel = 1;
    this.waiters = [
      this._createWaiter(0, 'tabby', WAITER_HOME_XS[0], WAITER_HOME_Y),
      this._createWaiter(1, 'calico', WAITER_HOME_XS[1], WAITER_HOME_Y),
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
      facing: 'front',
      state: 'idle', // 'idle' | 'to_pickup' | 'to_customer' | 'returning'
      stationId: null,
      orderId: null,
      carryingRecipeId: null,
      carryingGolden: false,
      carryingFresh: false,
      waypoints: [],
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

  getDishPrice(
    recipeId,
    { isGolden = false, isFarmFresh = false, isVip = false, includeCombo = false, overrideStationLevel = null } = {}
  ) {
    const rec = RECIPES[recipeId];
    if (!rec) return 20;
    const st = this.stations.find((s) => s.id === rec.stationId);
    const stLv = overrideStationLevel ?? st?.level ?? 1;
    const stationLevelMult = 1 + (stLv - 1) * 0.32;
    const milestoneMult = getStationMilestoneInfo(stLv).activeMult;
    const masteryStars = getRecipeMasteryStars(this.recipeServed[recipeId] || 0);
    const masteryMult = 1 + masteryStars * 0.15;
    const featuredMult = this.featuredMenu.includes(recipeId) ? 1.15 : 1;

    let price =
      rec.basePrice *
      stationLevelMult *
      milestoneMult *
      masteryMult *
      featuredMult *
      this.getCoinMultiplier();
    if (includeCombo) price *= this.getComboMultiplier();
    if (isFarmFresh) price *= 1.5;
    if (isGolden) price *= 2.25; // +125% Golden Dish!
    if (isVip) price *= 2.2;
    return Math.max(1, Math.round(Number.isFinite(price) ? price : 20));
  }

  getStationCookDuration(stationId, overrideLevel = null) {
    const st = this.stations.find((s) => s.id === stationId);
    const def = STATIONS.find((s) => s.id === stationId);
    if (!st || !def) return 3.4;
    const rec = RECIPES[def.recipes[0]];
    const lv = overrideLevel ?? st.level;
    const speedFactor = 1 + (lv - 1) * 0.1 + this.getCookSpeedBonus() + (this.boostTimer > 0 ? 0.45 : 0);
    return Math.max(0.75, (rec?.cookTime || 3.4) / speedFactor);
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
    if (st.level >= STATION_MAX_LEVEL) return null;
    // Balanced smooth curve up to Lv 100 (fast early milestones, rewarding late upgrades)
    const exp = st.level <= 15 ? 1.24 : 1.18;
    const cost = Math.round(def.baseUpgradeCost * Math.pow(exp, st.level - 1));
    return Number.isFinite(cost) ? Math.max(1, cost) : null;
  }

  getStationStats(stationId) {
    const st = this.stations.find((s) => s.id === stationId);
    const def = STATIONS.find((s) => s.id === stationId);
    if (!st || !def) return null;
    const primaryRecipeId = def.recipes[0];
    const primaryRec = RECIPES[primaryRecipeId];
    const milestone = getStationMilestoneInfo(st.level);
    const cost = this.getStationUpgradeCost(stationId);
    const isMax = st.unlocked && st.level >= STATION_MAX_LEVEL;
    const currentRev = this.getDishPrice(primaryRecipeId);
    const nextRev = isMax ? currentRev : this.getDishPrice(primaryRecipeId, { overrideStationLevel: st.level + 1 });
    const currentCook = this.getStationCookDuration(stationId);
    const nextCook = isMax ? currentCook : this.getStationCookDuration(stationId, st.level + 1);
    const cropStock = primaryRec ? this.pantry[primaryRec.cropId] || 0 : 0;
    return {
      stationId,
      def,
      state: st,
      unlocked: st.unlocked,
      level: st.level,
      maxLevel: STATION_MAX_LEVEL,
      isMax,
      upgradeCost: cost,
      canAfford: cost !== null && this.coins >= cost,
      primaryRecipeId,
      primaryRec,
      revenuePerServing: currentRev,
      nextRevenuePerServing: nextRev,
      cookDuration: currentCook,
      nextCookDuration: nextCook,
      milestone,
      recipes: def.recipes.map((rid) => RECIPES[rid]).filter(Boolean),
      shortageCropId: primaryRec && cropStock <= 0 ? primaryRec.cropId : null,
      cropStock,
    };
  }

  getBistroGrowthProgress() {
    // Tracks: 5 stations + 6 indoor tables + Outdoor Terrace + 5 station milestones (17 steps total, starts at 3/17)
    const unlockedStations = this.stations.filter((s) => s.unlocked).length;
    const unlockedIndoorTables = Math.min(INDOOR_TABLE_COUNT, this.tablesUnlocked);
    const terraceStep = this.terraceUnlocked ? 1 : 0;
    let milestonesHit = 0;
    for (const st of this.stations) {
      if (st.unlocked) milestonesHit += getStationMilestoneInfo(st.level).achievedCount;
    }
    const cappedMilestones = Math.min(5, milestonesHit);
    const totalSteps = STATIONS.length + INDOOR_TABLE_COUNT + 1 + 5;
    const completedSteps = unlockedStations + unlockedIndoorTables + terraceStep + cappedMilestones;
    const percent = Math.min(100, Math.round((completedSteps / totalSteps) * 100));

    let nextStepText = 'Grand Opening Ready!';
    const nextLockedSt = this.stations.find((s) => !s.unlocked);
    if (nextLockedSt) {
      const def = STATIONS.find((s) => s.id === nextLockedSt.id);
      nextStepText = `Unlock ${def.shortName}`;
    } else if (!this.terraceUnlocked) {
      nextStepText = 'Expand Outdoor Terrace';
    } else if (this.tablesUnlocked < INDOOR_TABLE_COUNT) {
      nextStepText = 'Add Dining Table';
    } else if (cappedMilestones < 5) {
      nextStepText = 'Reach Station Milestones';
    }

    return {
      percent,
      completedSteps,
      totalSteps,
      unlockedStations,
      totalStations: STATIONS.length,
      unlockedIndoorTables,
      totalIndoorTables: INDOOR_TABLE_COUNT,
      terraceUnlocked: this.terraceUnlocked,
      milestonesHit: cappedMilestones,
      isReadyToExpand: percent >= 100 || this.canPrestige(),
      nextStepText,
    };
  }

  getNextBedCost() {
    if (this.bedsUnlocked >= BED_LAYOUT.length) return null;
    return BED_UNLOCK_COSTS[this.bedsUnlocked];
  }

  getNextTableCost() {
    if (this.tablesUnlocked >= INDOOR_TABLE_COUNT) return null;
    return TABLE_UNLOCK_COSTS[this.tablesUnlocked];
  }

  getTerraceUnlockCost() {
    return this.terraceUnlocked ? null : TERRACE_UNLOCK_COST;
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
    const safeAmt = Math.max(0, Math.floor(Number(amount) || 0));
    if (safeAmt <= 0) return false;
    this.xp += safeAmt;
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
    const raw = Number(amount);
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    const rounded = Math.max(1, Math.round(raw));
    this.coins = Math.max(0, this.coins + rounded);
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

  _buildPath(fromX, fromY, toX, toY) {
    const pts = [];
    const WALL_Y = 308;
    const fromOutdoor = fromY < WALL_Y;
    const toOutdoor = toY < WALL_Y;
    const fromTerrace = fromOutdoor && fromX < 214;
    const toTerrace = toOutdoor && toX < 214;
    const ARCH_OUT = { x: ARCHWAY_POS.x, y: 256 };
    const ARCH_IN = { x: ARCHWAY_POS.x, y: 368 };
    const TERRACE_GATE = { x: 206, y: 228 };

    const pushPt = (x, y) => {
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(last.x - x, last.y - y) > 10) {
        pts.push({ x, y });
      }
    };

    let curX = fromX;
    let curY = fromY;

    // 1. Leave terrace cleanly through terrace gate onto pink path
    if (fromTerrace && !toTerrace) {
      pushPt(TERRACE_GATE.x, TERRACE_GATE.y);
      pushPt(ARCH_OUT.x, ARCH_OUT.y);
      curX = ARCH_OUT.x;
      curY = ARCH_OUT.y;
    }

    // 2. Cross indoor/outdoor wall strictly through wooden archway
    if (fromOutdoor && !toOutdoor) {
      pushPt(ARCH_OUT.x, ARCH_OUT.y);
      pushPt(ARCH_IN.x, ARCH_IN.y);
      curX = ARCH_IN.x;
      curY = ARCH_IN.y;
    } else if (!fromOutdoor && toOutdoor) {
      // Navigate indoor aisle to archway approach without cutting across tables
      const aisleX = curX < 185 ? 204 : 274;
      if (Math.abs(curY - ARCH_IN.y) > 40) {
        pushPt(aisleX, curY > 640 ? 662 : curY > 540 ? 548 : 434);
        pushPt(ARCH_IN.x, 434);
      }
      pushPt(ARCH_IN.x, ARCH_IN.y);
      pushPt(ARCH_OUT.x, ARCH_OUT.y);
      curX = ARCH_OUT.x;
      curY = ARCH_OUT.y;
    }

    // 3. Enter terrace cleanly from outdoor path
    if (toTerrace && !fromTerrace) {
      pushPt(ARCH_OUT.x, ARCH_OUT.y);
      pushPt(TERRACE_GATE.x, TERRACE_GATE.y);
      curX = TERRACE_GATE.x;
      curY = TERRACE_GATE.y;
    }

    // 4. Indoor obstacle avoidance around dining tables using clean horizontal & vertical corridors
    if (!toOutdoor && curY >= WALL_Y) {
      const corridorsY = [434, 548, 662, 786];
      const nearestY = (y) =>
        corridorsY.reduce((best, c) => (Math.abs(c - y) < Math.abs(best - y) ? c : best), corridorsY[0]);
      const startRow = nearestY(curY);
      const endRow = nearestY(toY);

      if (Math.abs(curX - toX) > 45 || Math.abs(startRow - endRow) > 50) {
        // Choose vertical lane that avoids center table 4 (x=210, y=548)
        const laneX = toX < 175 ? 168 : toX > 245 ? 256 : curX < 210 ? 168 : 256;
        pushPt(curX, startRow);
        if (Math.abs(startRow - endRow) > 10) {
          pushPt(laneX, startRow);
          pushPt(laneX, endRow);
        }
        pushPt(toX, endRow);
      }
    }

    pushPt(toX, toY);
    return pts;
  }

  _isTableActive(tableIdx) {
    const tbl = TABLE_LAYOUT[tableIdx];
    if (!tbl) return false;
    if (tbl.isTerrace) return Boolean(this.terraceUnlocked);
    return tableIdx < this.tablesUnlocked;
  }

  _findFreeSeat() {
    const free = [];
    for (let t = 0; t < TABLE_LAYOUT.length; t++) {
      if (!this._isTableActive(t)) continue;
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

    // Multi-quantity orders (1x–4x like References 1 & 2) ramp in naturally after early onboarding
    let qty = 1;
    if (!immediateSeat && (this.level >= 2 || this.totalDishesServed >= 4)) {
      const roll = this.rng();
      const maxQty = this.level >= 4 ? 4 : this.level >= 2 ? 3 : 2;
      if (roll > 0.78 && maxQty >= 4) qty = 4;
      else if (roll > 0.54 && maxQty >= 3) qty = 3;
      else if (roll > 0.32 && maxQty >= 2) qty = 2;
    }

    const startX = immediateSeat ? targetX : ARCHWAY_POS.x + (this.rng() * 18 - 9);
    const startY = immediateSeat ? targetY : 24;
    const waypoints = immediateSeat ? [] : this._buildPath(startX, startY, targetX, targetY);

    const customer = {
      id: this.nextCustomerId++,
      breedId: breed.id,
      isVip: Boolean(breed.isVip),
      vipCravingTimer: breed.isVip ? 22 : 0,
      vipCravingMax: breed.isVip ? 22 : 0,
      tableIdx: slot.tableIdx,
      seatIdx: slot.seatIdx,
      seatSide: seat.side,
      seatFacing: seat.facing || 'front',
      facing: immediateSeat ? seat.facing || 'front' : 'front',
      x: startX,
      y: startY,
      targetX,
      targetY,
      waypoints,
      state: immediateSeat ? 'waiting' : 'walking_in',
      recipeId: recipe.id,
      isFavoriteOrder: recipe.id === breed.favRecipe,
      qty,
      remainingQty: qty,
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
      y: this.activeScene === 'bistro' ? 460 : 190,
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
    if (cost === null || !Number.isFinite(cost) || this.coins < cost) return false;
    this.coins = Math.max(0, this.coins - cost);
    st.upgradeGlow = 1.0;
    const layout = STATION_LAYOUT[st.slot];

    if (!st.unlocked) {
      st.unlocked = true;
      st.level = 1;
      this.addXp(25);
      if (layout) {
        this.pushEffect({ kind: 'sparkle', scene: 'bistro', x: layout.x, y: layout.y - 16, color: '#F4C65D', age: 0, duration: 0.85 });
      }
      this.emit('stationUnlocked', { stationId });
    } else {
      st.level = Math.min(STATION_MAX_LEVEL, st.level + 1);
      this.addXp(15);
      // Check for newly reached Cat Snack Bar station milestones (Lv 10 / 25 / 50 / 75 / 100)
      const msInfo = getStationMilestoneInfo(st.level);
      const prevClaimed = this.claimedStationMilestones[stationId] || 0;
      if (msInfo.achievedCount > prevClaimed) {
        const hitMilestone = STATION_MILESTONES[msInfo.achievedCount - 1];
        this.claimedStationMilestones[stationId] = msInfo.achievedCount;
        if (hitMilestone) {
          this.gems += hitMilestone.gemReward;
          if (layout) {
            this.pushEffect({
              kind: 'coin_float',
              scene: 'bistro',
              x: layout.x,
              y: layout.y - 44,
              text: `⭐ ${hitMilestone.label}! +${hitMilestone.gemReward}💎`,
              age: 0,
              duration: 1.5,
            });
          }
          this.emit('stationMilestone', { stationId, milestone: hitMilestone, level: st.level });
        }
      } else if (layout) {
        this.pushEffect({ kind: 'sparkle', scene: 'bistro', x: layout.x, y: layout.y - 18, color: '#F4C65D', age: 0, duration: 0.65 });
      }
      this.emit('stationUpgraded', { stationId, level: st.level });
    }
    return true;
  }

  unlockTerrace() {
    const cost = this.getTerraceUnlockCost();
    if (cost === null || this.coins < cost) return false;
    this.coins = Math.max(0, this.coins - cost);
    this.terraceUnlocked = true;
    this.addXp(45);
    this.pushEffect({
      kind: 'coin_float',
      scene: 'bistro',
      x: 108,
      y: 204,
      text: '🌿 Outdoor Terrace Open!',
      age: 0,
      duration: 1.6,
    });
    this.emit('terraceUnlocked', { terraceUnlocked: true });
    return true;
  }

  buyPantryRestock(cropId, qty = 3) {
    const crop = CROPS[cropId];
    if (!crop || crop.unlockLevel > this.level) return false;
    const bundleCost = Math.max(12, Math.round(crop.sellValue * qty * 1.15));
    if (this.coins < bundleCost) return false;
    this.coins = Math.max(0, this.coins - bundleCost);
    this.pantry[cropId] = (this.pantry[cropId] || 0) + qty;
    delete this.pantryShortages[cropId];
    this.emit('pantryRestocked', { cropId, qty, cost: bundleCost });
    return true;
  }

  unlockNextBed() {
    const cost = this.getNextBedCost();
    if (cost === null || this.coins < cost) return false;
    this.coins = Math.max(0, this.coins - cost);
    this.bedsUnlocked += 1;
    this.addXp(25);
    this.emit('bedUnlocked', { bedsUnlocked: this.bedsUnlocked });
    return true;
  }

  unlockNextTable() {
    const cost = this.getNextTableCost();
    if (cost === null || this.coins < cost) return false;
    this.coins = Math.max(0, this.coins - cost);
    this.tablesUnlocked += 1;
    this.addXp(25);
    this.emit('tableUnlocked', { tablesUnlocked: this.tablesUnlocked });
    return true;
  }

  upgradeHelper(helperId) {
    const cost = this.getHelperCost(helperId);
    if (cost === null || this.coins < cost) return false;
    this.coins = Math.max(0, this.coins - cost);
    if (helperId === 'waiter') {
      this.waiterLevel += 1;
      if (this.waiters.length < this.waiterLevel + 1) {
        const idx = this.waiters.length;
        const breed = CAT_BREEDS[(idx + 2) % 8].id;
        const homeX = WAITER_HOME_XS[idx] ?? 104 + idx * 52;
        this.waiters.push(this._createWaiter(idx, breed, homeX, WAITER_HOME_Y));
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
    if (!rec) return false;
    const st = this.stations.find((s) => s.id === rec.stationId && s.unlocked && !s.activeOrderId && !s.readyOrder);
    if (!st) return false;

    st.activeOrderId = customer.id;
    st.activeRecipeId = customer.recipeId;
    st.cookProgress = 0;
    st.sizzleTaps = 0;
    st.isGolden = false;

    // Atomic ingredient consumption for Farm-Fresh bonus; non-blocking basic supply fallback if out of stock
    if ((this.pantry[rec.cropId] || 0) > 0) {
      this.pantry[rec.cropId] -= 1;
      st.isFarmFresh = true;
      delete this.pantryShortages[rec.cropId];
    } else {
      st.isFarmFresh = false;
      this.pantryShortages[rec.cropId] = true;
    }

    const speedFactor = 1 + (st.level - 1) * 0.1 + this.getCookSpeedBonus() + (this.boostTimer > 0 ? 0.45 : 0);
    st.cookDuration = Math.max(0.75, rec.cookTime / speedFactor);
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

  _stepAlongWaypoints(entity, speed, dt) {
    if (!entity.waypoints || entity.waypoints.length === 0) return true;
    let budget = speed * dt;
    while (budget > 0 && entity.waypoints.length > 0) {
      const next = entity.waypoints[0];
      const dx = next.x - entity.x;
      const dy = next.y - entity.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.5) {
        if (Math.abs(dy) >= Math.abs(dx) * 0.75) {
          entity.facing = dy < 0 ? 'back' : 'front';
        } else {
          entity.facing = dx < 0 ? 'left' : 'right';
        }
      }
      if (dist <= budget + 2) {
        entity.x = next.x;
        entity.y = next.y;
        budget -= dist;
        entity.waypoints.shift();
      } else {
        entity.x += (dx / dist) * budget;
        entity.y += (dy / dist) * budget;
        budget = 0;
      }
    }
    return entity.waypoints.length === 0;
  }

  _completeServing(customer, { isGolden, isFarmFresh }) {
    const prevMastery = getRecipeMasteryStars(this.recipeServed[customer.recipeId] || 0);
    this.recipeServed[customer.recipeId] = (this.recipeServed[customer.recipeId] || 0) + 1;
    const newMastery = getRecipeMasteryStars(this.recipeServed[customer.recipeId]);

    const remainingBefore = customer.remainingQty ?? customer.qty ?? 1;
    const remainingAfter = Math.max(0, remainingBefore - 1);
    customer.remainingQty = remainingAfter;

    const price = this.getDishPrice(customer.recipeId, {
      isGolden,
      isFarmFresh,
      isVip: customer.isVip,
      includeCombo: true,
    });
    const cravingFulfilled = Boolean(remainingAfter === 0 && customer.isVip && customer.vipCravingTimer > 0);
    const vipBonusMult = 0.6 + (this.prestigePerks.vip_magnet || 0) * 0.15;
    const cravingBonusCoins = cravingFulfilled ? Math.round(price * vipBonusMult) : 0;

    if (remainingAfter > 0) {
      // Multi-quantity order: cat enjoys the first portion and waits for the rest!
      customer.state = 'waiting';
      customer.bounce = 0.85;
    } else {
      this.catVisits[customer.breedId] = (this.catVisits[customer.breedId] || 0) + 1;
      customer.state = 'eating';
      customer.eatTimer = 2.4;
      customer.vipCravingTimer = 0;
      customer.servedGolden = isGolden;
      customer.servedFresh = isFarmFresh;
      customer.bounce = 1.0;
    }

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
    if (remainingAfter === 0 && customer.isVip) {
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
      remainingQty: remainingAfter,
    });
  }

  tick(dtRaw) {
    const dt = Math.min(Math.max(Number(dtRaw) || 0, 0), 0.25);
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
      (0.55 + this.tipJarLevel * 0.55 + this.tablesUnlocked * 0.2 + (this.terraceUnlocked ? 0.5 : 0)) *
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
        y: this.activeScene === 'bistro' ? 430 + this.rng() * 48 : 158 + this.rng() * 34,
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
      buddy.targetY = 250 + this.rng() * 200;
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

  _dispatchReadyOrders() {
    for (const st of this.stations) {
      if (!st.readyOrder || st.readyOrder.claimedByWaiterId) continue;
      const customer = this.customers.find((c) => c.id === st.readyOrder.customerId && c.state !== 'leaving');
      if (!customer) {
        st.readyOrder = null;
        continue;
      }
      const layout = STATION_LAYOUT[st.slot];
      // Pick closest idle waiter so pickup is snappy and never duplicated
      const idleWaiters = this.waiters.filter((w) => w.state === 'idle');
      if (!idleWaiters.length) continue;
      idleWaiters.sort(
        (a, b) => Math.hypot(a.x - layout.pickupX, a.y - layout.pickupY) - Math.hypot(b.x - layout.pickupX, b.y - layout.pickupY)
      );
      const waiter = idleWaiters[0];
      st.readyOrder.claimedByWaiterId = waiter.id;
      waiter.state = 'to_pickup';
      waiter.stationId = st.id;
      waiter.orderId = customer.id;
      waiter.waypoints = this._buildPath(waiter.x, waiter.y, layout.pickupX, layout.pickupY);
    }
  }

  _tickBistro(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnCustomer();
      const activeTableCount = this.tablesUnlocked + (this.terraceUnlocked ? 2 : 0);
      this.spawnTimer = Math.max(1.2, 3.4 - activeTableCount * 0.25);
    }

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      if (c.bounce > 0) c.bounce = Math.max(0, c.bounce - dt * 3.5);
      // Optional VIP Craving bonus timer (never makes them angry or leave when it expires!)
      if (c.isVip && (c.state === 'waiting' || c.state === 'cooking') && c.vipCravingTimer > 0) {
        c.vipCravingTimer = Math.max(0, c.vipCravingTimer - dt);
      }
      if (c.state === 'walking_in' || c.state === 'leaving') {
        const speed = 104;
        if (!c.waypoints || c.waypoints.length === 0) {
          c.waypoints = this._buildPath(c.x, c.y, c.targetX, c.targetY);
        }
        const arrived = this._stepAlongWaypoints(c, speed, dt);
        if (arrived) {
          c.x = c.targetX;
          c.y = c.targetY;
          if (c.state === 'walking_in') {
            c.state = 'waiting';
            c.facing = c.seatFacing || 'front';
            c.bounce = 0.65;
          } else {
            this.customers.splice(i, 1);
          }
        }
      } else if (c.state === 'eating') {
        c.eatTimer -= dt;
        if (c.eatTimer <= 0) {
          c.state = 'leaving';
          c.targetX = ARCHWAY_POS.x + (this.rng() * 14 - 7);
          c.targetY = 18;
          c.waypoints = this._buildPath(c.x, c.y, c.targetX, c.targetY);
        }
      }
    }

    // Clear pantry shortage flags automatically if stock replenished
    for (const cid of Object.keys(this.pantryShortages)) {
      if ((this.pantry[cid] || 0) > 0) delete this.pantryShortages[cid];
    }

    this._assignWaitingOrders();

    for (const st of this.stations) {
      if (st.chefBounce > 0) st.chefBounce = Math.max(0, st.chefBounce - dt * 3.5);
      if (st.upgradeGlow > 0) st.upgradeGlow = Math.max(0, st.upgradeGlow - dt * 1.4);
      if (!st.unlocked || !st.activeOrderId) continue;

      const customer = this.customers.find((c) => c.id === st.activeOrderId && c.state !== 'leaving');
      if (!customer) {
        st.activeOrderId = null;
        st.activeRecipeId = null;
        st.cookProgress = 0;
        continue;
      }

      st.cookProgress = Math.min(1, st.cookProgress + dt / st.cookDuration);
      if (st.cookProgress >= 1) {
        st.readyOrder = {
          customerId: customer.id,
          recipeId: customer.recipeId,
          isGolden: st.isGolden,
          isFarmFresh: st.isFarmFresh,
          claimedByWaiterId: null,
        };
        st.activeOrderId = null;
        st.activeRecipeId = null;
        st.cookProgress = 0;
        st.sizzleTaps = 0;
        st.isGolden = false;
        st.isFarmFresh = false;
        st.chefBounce = 0.75;
      }
    }

    this._dispatchReadyOrders();

    const waiterSpeed = 165 + this.waiterLevel * 26 + (this.boostTimer > 0 ? 45 : 0);
    for (const w of this.waiters) {
      if (w.bounce > 0) w.bounce = Math.max(0, w.bounce - dt * 3.5);

      if (w.state === 'to_pickup') {
        const st = this.stations.find((s) => s.id === w.stationId);
        if (!st || !st.readyOrder || st.readyOrder.claimedByWaiterId !== w.id) {
          w.state = 'returning';
          w.stationId = null;
          w.orderId = null;
          w.waypoints = this._buildPath(w.x, w.y, w.homeX, w.homeY);
          continue;
        }
        const arrived = this._stepAlongWaypoints(w, waiterSpeed, dt);
        if (arrived) {
          const ready = st.readyOrder;
          st.readyOrder = null;
          const target = this.customers.find((c) => c.id === ready.customerId && c.state !== 'leaving');
          if (!target) {
            w.state = 'returning';
            w.stationId = null;
            w.orderId = null;
            w.waypoints = this._buildPath(w.x, w.y, w.homeX, w.homeY);
            continue;
          }
          w.state = 'to_customer';
          w.stationId = null;
          w.orderId = target.id;
          w.carryingRecipeId = ready.recipeId;
          w.carryingGolden = ready.isGolden;
          w.carryingFresh = ready.isFarmFresh;
          w.bounce = 0.65;
          const serveY = target.seatSide === 'bottom' ? target.y + 18 : target.y - 12;
          w.waypoints = this._buildPath(w.x, w.y, target.x, serveY);
        }
      } else if (w.state === 'to_customer') {
        const target = this.customers.find((c) => c.id === w.orderId && c.state !== 'leaving');
        if (!target) {
          w.state = 'returning';
          w.carryingRecipeId = null;
          w.orderId = null;
          w.waypoints = this._buildPath(w.x, w.y, w.homeX, w.homeY);
          continue;
        }
        const arrived = this._stepAlongWaypoints(w, waiterSpeed, dt);
        if (arrived) {
          this._completeServing(target, {
            isGolden: w.carryingGolden,
            isFarmFresh: w.carryingFresh,
          });
          w.state = 'returning';
          w.carryingRecipeId = null;
          w.carryingGolden = false;
          w.carryingFresh = false;
          w.orderId = null;
          w.bounce = 0.7;
          w.waypoints = this._buildPath(w.x, w.y, w.homeX, w.homeY);
        }
      } else if (w.state === 'returning') {
        // Immediately pick up another ready order instead of wasting a trip home if one is waiting!
        const waitingStation = this.stations.find((s) => s.readyOrder && !s.readyOrder.claimedByWaiterId);
        if (waitingStation) {
          const lay = STATION_LAYOUT[waitingStation.slot];
          waitingStation.readyOrder.claimedByWaiterId = w.id;
          w.state = 'to_pickup';
          w.stationId = waitingStation.id;
          w.orderId = waitingStation.readyOrder.customerId;
          w.waypoints = this._buildPath(w.x, w.y, lay.pickupX, lay.pickupY);
          continue;
        }
        const arrived = this._stepAlongWaypoints(w, waiterSpeed, dt);
        if (arrived) {
          w.x = w.homeX;
          w.y = w.homeY;
          w.facing = 'front';
          w.state = 'idle';
        }
      }
    }

    // Stuck-state recovery watchdog: ensure no 'cooking' customer is ever orphaned
    for (const c of this.customers) {
      if (c.state === 'cooking') {
        const hasStation = this.stations.some(
          (s) => s.activeOrderId === c.id || (s.readyOrder && s.readyOrder.customerId === c.id)
        );
        const hasWaiter = this.waiters.some((w) => w.orderId === c.id);
        if (!hasStation && !hasWaiter) {
          c.state = 'waiting';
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
      (1.25 +
        unlockedStationCount * 0.9 * (1 + (avgStationLv - 1) * 0.25) +
        (this.tablesUnlocked + (this.terraceUnlocked ? 2 : 0)) * 0.4 +
        this.waiterLevel * 0.25) *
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

  // --- Save / Load Serialization (Supports v1, v2, v3, and v4 revision seamlessly!) ---

  serialize() {
    return {
      v: 3,
      revision: 4,
      savedAt: Date.now(),
      ambiance: this.ambiance,
      coins: Number.isFinite(this.coins) ? Math.max(0, Math.floor(this.coins)) : 0,
      gems: Number.isFinite(this.gems) ? Math.max(0, Math.floor(this.gems)) : 0,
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
      terraceUnlocked: Boolean(this.terraceUnlocked),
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
      claimedStationMilestones: { ...this.claimedStationMilestones },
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
    if (!data || (data.v !== 1 && data.v !== 2 && data.v !== 3 && data.v !== 4)) return false;

    const safeNonNeg = (val, fallback = 0) => {
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? n : fallback;
    };

    if (data.ambiance && AMBIANCE_MODES.some((m) => m.id === data.ambiance)) {
      this.ambiance = data.ambiance;
    }
    this.coins = safeNonNeg(data.coins, 0);
    this.gems = Math.floor(safeNonNeg(data.gems, 0));
    this.level = Math.max(1, Math.floor(safeNonNeg(data.level, 1)));
    this.xp = Math.floor(safeNonNeg(data.xp, 0));
    this.totalDishesServed = Math.floor(safeNonNeg(data.totalDishesServed, 0));
    this.totalCropsHarvested = Math.floor(safeNonNeg(data.totalCropsHarvested, 0));
    this.goldenDishesCooked = Math.floor(safeNonNeg(data.goldenDishesCooked, 0));
    this.boostCharge = Math.min(100, safeNonNeg(data.boostCharge, 0));
    this.tipJarLevel = Math.max(1, Math.floor(safeNonNeg(data.tipJarLevel, 1)));
    this.tipJarCoins = Math.min(this.getTipJarCap(), safeNonNeg(data.tipJarCoins, 0));

    if (data.pantry) {
      for (const id of CROP_ORDER) {
        this.pantry[id] = Math.floor(safeNonNeg(data.pantry[id], 0));
      }
    }
    if (data.selectedSeed && CROPS[data.selectedSeed]) {
      this.selectedSeed = data.selectedSeed;
    }
    this.bedsUnlocked = Math.min(BED_LAYOUT.length, Math.max(2, Math.floor(safeNonNeg(data.bedsUnlocked, 2))));
    this.tablesUnlocked = Math.min(INDOOR_TABLE_COUNT, Math.max(2, Math.floor(safeNonNeg(data.tablesUnlocked, 2))));
    this.terraceUnlocked = Boolean(data.terraceUnlocked);
    this.waiterLevel = Math.max(1, Math.floor(safeNonNeg(data.waiterLevel, 1)));
    while (this.waiters.length < this.waiterLevel + 1) {
      const idx = this.waiters.length;
      const homeX = WAITER_HOME_XS[idx] ?? 104 + idx * 52;
      this.waiters.push(this._createWaiter(idx, CAT_BREEDS[(idx + 2) % 8].id, homeX, WAITER_HOME_Y));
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
    this.seasonIndex = Math.floor(safeNonNeg(data.seasonIndex, 0)) % SEASONS.length;
    this.prestigeCount = Math.floor(safeNonNeg(data.prestigeCount, 0));
    this.acorns = Math.floor(safeNonNeg(data.acorns, 0));
    if (data.prestigePerks && typeof data.prestigePerks === 'object') {
      for (const perk of PRESTIGE_PERKS) {
        this.prestigePerks[perk.id] = Math.min(
          perk.maxLevel,
          Math.floor(safeNonNeg(data.prestigePerks[perk.id], 0))
        );
      }
    }

    if (data.catVisits) {
      for (const b of CAT_BREEDS) {
        this.catVisits[b.id] = Math.floor(safeNonNeg(data.catVisits[b.id], 0));
      }
    }
    if (data.claimedCatMilestones) {
      for (const b of CAT_BREEDS) {
        this.claimedCatMilestones[b.id] = Boolean(data.claimedCatMilestones[b.id]);
      }
    }
    if (data.recipeServed) {
      for (const rid of RECIPE_ORDER) {
        this.recipeServed[rid] = Math.floor(safeNonNeg(data.recipeServed[rid], 0));
      }
    }
    if (data.claimedRecipeStars) {
      for (const rid of RECIPE_ORDER) {
        this.claimedRecipeStars[rid] = Math.floor(safeNonNeg(data.claimedRecipeStars[rid], 0));
      }
    }
    if (data.claimedStationMilestones && typeof data.claimedStationMilestones === 'object') {
      for (const s of STATIONS) {
        this.claimedStationMilestones[s.id] = Math.floor(safeNonNeg(data.claimedStationMilestones[s.id], 0));
      }
    }

    this.cratesCompleted = Math.floor(safeNonNeg(data.cratesCompleted, 0));
    this.questsCompleted = Math.floor(safeNonNeg(data.questsCompleted, 0));
    this.wokGamesPlayed = Math.floor(safeNonNeg(data.wokGamesPlayed, 0));
    this.tutorialStep = Math.floor(safeNonNeg(data.tutorialStep, 0));

    if (Array.isArray(data.plots)) {
      for (const saved of data.plots) {
        const target = this.plots[saved.id];
        if (target) {
          target.cropId = saved.cropId && CROPS[saved.cropId] ? saved.cropId : null;
          target.progress = Math.min(1, safeNonNeg(saved.progress, 0));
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
          target.level = Math.min(STATION_MAX_LEVEL, Math.max(1, Math.floor(safeNonNeg(saved.level, 1))));
          if (!data.claimedStationMilestones) {
            this.claimedStationMilestones[target.id] = getStationMilestoneInfo(target.level).achievedCount;
          }
        }
      }
    }

    if (data.helpers?.pip) this.helpers.pip.level = Math.floor(safeNonNeg(data.helpers.pip.level, 0));
    if (data.helpers?.mochi_sprout) this.helpers.mochi_sprout.level = Math.floor(safeNonNeg(data.helpers.mochi_sprout.level, 0));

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
