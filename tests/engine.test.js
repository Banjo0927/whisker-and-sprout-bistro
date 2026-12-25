import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../public/js/engine.js';
import { CROPS, RECIPES, getRecipeMasteryStars, formatNumber } from '../public/js/data.js';

function createDeterministicRng() {
  let seed = 42;
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

test('1. initial state starts lively with customers, starter crops, tip jar, and 3 quests', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engine.level, 1);
  assert.equal(engine.bedsUnlocked, 2);
  assert.equal(engine.tablesUnlocked, 2);
  assert.equal(engine.customers.length, 2);
  assert.equal(engine.getReadyCropCount(), 2);
  assert.equal(engine.crateOrders.length, 3);
  assert.equal(engine.quests.length, 3);
  assert.ok(engine.tipJarCoins >= 18);
});

test('2. Sprout Meadow: harvest, plant, water, seed cycling, and swipe intent locking', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const initialCarrots = engine.pantry.carrot;

  // Plot 0 starts ripe -> intent is harvest
  assert.equal(engine.getPlotAction(0), 'harvest');
  const resHarvest = engine.interactPlot(0, { preferAction: 'harvest' });
  assert.equal(resHarvest.action, 'harvest');
  assert.equal(engine.pantry.carrot, initialCarrots + CROPS.carrot.harvestYield);

  // Swiping with locked 'harvest' intent over now-empty Plot 0 must NOT plant accidentally!
  assert.equal(engine.interactPlot(0, { preferAction: 'harvest' }), null);
  assert.equal(engine.plots[0].cropId, null);

  // Tree stump seed cycler cycles unlocked Lv.1 seeds (carrot -> wheat -> tomato)
  assert.equal(engine.cycleSelectedSeed(), 'wheat');
  assert.equal(engine.cycleSelectedSeed(), 'tomato');

  // Plant & water
  const resPlant = engine.interactPlot(0);
  assert.equal(resPlant.action, 'plant');
  assert.equal(resPlant.cropId, 'tomato');
  engine.plots[0].golden = false; // normalize random lucky golden proc for deterministic check

  const beforeWater = engine.plots[0].progress;
  const resWater = engine.interactPlot(0);
  assert.equal(resWater.action, 'water');
  assert.equal(engine.plots[0].watered, true);
  assert.ok(engine.plots[0].progress > beforeWater);

  for (let i = 0; i < 60; i++) engine.tick(0.1);
  assert.equal(engine.plots[0].progress, 1);
});

test('3. Organic Compost blesses Golden Super-Crops yielding 2x harvest and +1 Star Gem', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const res = engine.useCompost();
  assert.equal(res.ready, true);
  assert.equal(res.blessed, 3);
  assert.ok(engine.compostCooldown > 0);

  // Plot 0 was already ripe & got blessed golden!
  assert.equal(engine.plots[0].golden, true);
  const gemsBefore = engine.gems;
  const carrotsBefore = engine.pantry.carrot;
  const harvest = engine.interactPlot(0);
  assert.equal(harvest.golden, true);
  assert.equal(harvest.qty, CROPS.carrot.harvestYield * 2);
  assert.equal(engine.pantry.carrot, carrotsBefore + CROPS.carrot.harvestYield * 2);
  assert.equal(engine.gems, gemsBefore + 1);
});

test('4. Bug fix: getAvailableRecipes never leaks recipes whose crops are still locked', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  // At Lv.1, even if player unlocks Skillet & Hearth early, potato (Lv.2), berry (Lv.3), mushroom (Lv.4) dishes stay gated
  for (const st of engine.stations) st.unlocked = true;
  const lv1Recipes = engine.getAvailableRecipes();
  for (const r of lv1Recipes) {
    assert.ok(r.unlockLevel <= 1, `Recipe ${r.id} should require <= Lv.1`);
    assert.ok(CROPS[r.cropId].unlockLevel <= 1, `Crop ${r.cropId} should require <= Lv.1`);
  }
});

test('5. Farm-to-Bistro cooking, Tap-to-Sizzle Golden Dish (+125%), and serving payout', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const startCoins = engine.coins;

  engine.tick(0.05);
  const juicer = engine.stations.find((s) => s.id === 'juicer');
  assert.ok(juicer.activeOrderId !== null);
  assert.equal(juicer.isFarmFresh, true);

  engine.tapCookingStation('juicer');
  engine.tapCookingStation('juicer');
  const thirdTap = engine.tapCookingStation('juicer');
  assert.equal(thirdTap.isGolden, true);
  assert.equal(engine.goldenDishesCooked, 1);

  for (let i = 0; i < 80; i++) engine.tick(0.05);
  assert.ok(engine.totalDishesServed >= 1);
  assert.ok(engine.coins > startCoins);
});

test('6. Honey-Paw Tip Jar accumulates passive & dining tips and collects cleanly', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const initialJar = engine.tipJarCoins;
  engine.tick(0.25);
  assert.ok(engine.tipJarCoins > initialJar);

  const coinsBefore = engine.coins;
  const collected = engine.collectTipJar();
  assert.ok(collected >= 18);
  assert.equal(engine.coins, coinsBefore + collected);
  assert.ok(engine.tipJarCoins < 1);
});

test('7. Lucky Paw Gift Balloon grants coins, gems, and bonus fresh pantry crops', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  engine.balloon = { x: 200, y: 165, vx: 26, seed: 1 };
  const coinsBefore = engine.coins;
  const gemsBefore = engine.gems;
  const pop = engine.tapBalloon();
  assert.ok(pop);
  assert.equal(engine.balloon, null);
  assert.equal(engine.coins, coinsBefore + pop.coinReward);
  assert.equal(engine.gems, gemsBefore + pop.gemReward);
});

test('8. Cozy Quests track gameplay actions and replenish upon claiming', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const quest = engine.quests[0];
  quest.progress = quest.target;
  assert.ok(engine.getClaimableQuestCount() >= 1);

  const gemsBefore = engine.gems;
  assert.equal(engine.claimQuest(quest.id), true);
  assert.equal(engine.questsCompleted, 1);
  assert.equal(engine.gems, gemsBefore + quest.rewardGems);
  assert.equal(engine.quests.length, 3);
});

test('9. Sticker Album: Cat Friend milestones and Recipe Mastery Stars (+15% price/star)', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const price0 = engine.getDishPrice('carrot_juice');

  // Cook 12 Carrot Fizz Juices -> 2 Mastery Stars!
  engine.recipeServed.carrot_juice = 12;
  assert.equal(getRecipeMasteryStars(12), 2);
  const price2 = engine.getDishPrice('carrot_juice');
  assert.ok(price2 > price0, 'Recipe Mastery stars should boost dish price permanently');

  // Claim Recipe Mastery gems (2 stars * 3 gems = +6 gems)
  const gemsBefore = engine.gems;
  assert.equal(engine.claimRecipeMastery('carrot_juice'), true);
  assert.equal(engine.gems, gemsBefore + 6);
  assert.equal(engine.claimRecipeMastery('carrot_juice'), false);

  // Cat Friend milestone claim
  engine.catVisits.calico = 5;
  const gemsBeforeCat = engine.gems;
  assert.equal(engine.claimCatMilestone('calico'), true);
  assert.ok(engine.gems > gemsBeforeCat);
});

test('10. Chef Wok Toss Mini-Game awards coins, gems, XP, and enters cooldown', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const coinsBefore = engine.coins;
  const gemsBefore = engine.gems;
  const res = engine.completeWokMiniGame(3);
  assert.equal(res.hits, 3);
  assert.equal(res.rewardGems, 3);
  assert.ok(engine.coins > coinsBefore);
  assert.equal(engine.gems, gemsBefore + 3);
  assert.ok(engine.wokCooldown > 0);
  assert.equal(engine.completeWokMiniGame(2), null);
});

test('11. Upgrades, Bumble Hat, Crate Swap, and Crate Fulfillment work end-to-end', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  engine.coins = 800;
  engine.gems = 50;

  assert.equal(engine.upgradeOrUnlockStation('sandwich'), true);
  assert.equal(engine.unlockNextBed(), true);
  assert.equal(engine.unlockNextTable(), true);
  assert.equal(engine.upgradeHelper('tip_jar'), true);
  assert.equal(engine.tipJarLevel, 2);

  assert.equal(engine.buyOrEquipHat('bee'), true);
  assert.equal(engine.equippedHat, 'bee');

  const oldCrateId = engine.crateOrders[0].id;
  assert.equal(engine.swapCrateOrder(oldCrateId), true);
  assert.notEqual(engine.crateOrders[0].id, oldCrateId);

  const crate = engine.crateOrders[0];
  for (const item of crate.items) engine.pantry[item.cropId] = item.qty + 1;
  assert.equal(engine.fulfillCrate(crate.id), true);
  assert.equal(engine.cratesCompleted, 1);
});

test('12. Ambiance modes cycle cleanly day -> sunset -> night -> day', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engine.ambiance, 'day');
  assert.equal(engine.cycleAmbiance(), 'sunset');
  assert.equal(engine.cycleAmbiance(), 'night');
  assert.equal(engine.cycleAmbiance(), 'day');
});

test('13. Save/Load v2 persistence and Offline Idle Earnings catch-up work accurately', () => {
  const engineA = new GameEngine({ rng: createDeterministicRng() });
  engineA.coins = 500;
  engineA.gems = 25;
  engineA.ambiance = 'night';
  engineA.recipeServed.carrot_juice = 5;
  engineA.catVisits.sakura = 3;
  // Plant an unripe crop on plot 2
  engineA.plots[2].cropId = 'carrot';
  engineA.plots[2].progress = 0.2;

  const snapshot = engineA.serialize();
  snapshot.savedAt = 1_000_000;

  const engineB = new GameEngine({ rng: createDeterministicRng() });
  // Simulate returning 5 minutes (300,000 ms) later
  assert.equal(engineB.hydrate(snapshot, { now: 1_300_000 }), true);
  assert.equal(engineB.ambiance, 'night');
  assert.equal(engineB.recipeServed.carrot_juice, 5);
  assert.equal(engineB.catVisits.sakura, 3);
  assert.equal(engineB.plots[2].progress, 1, 'Crop should ripen during 5-minute offline break');
  assert.ok(engineB.coins > 500, 'Offline idle bistro coins should be awarded');
  assert.ok(engineB.pendingWelcomeBack && engineB.pendingWelcomeBack.coinsEarned > 0);
});

test('14. formatNumber formats idle-tycoon alphabetic currency cleanly (a, b, c...)', () => {
  assert.equal(formatNumber(42), '42');
  assert.equal(formatNumber(1250), '1.25a');
  assert.equal(formatNumber(28090), '28.1a');
  assert.equal(formatNumber(619660), '619.66a');
  assert.equal(formatNumber(1_500_000), '1.50b');
  assert.equal(formatNumber(14_500_000), '14.5b');
  assert.equal(formatNumber(2_500_000_000), '2.50c');
});

test('15. Visible Decor Shop unlocks props and boosts coins, growth, tips, and cook speed', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const baseCoinMult = engine.getCoinMultiplier();
  const baseGrowthMult = engine.getGrowthMultiplier();
  const baseTipMult = engine.getTipRateMultiplier();

  engine.coins = 1000;
  assert.equal(engine.buyDecor('woven_rug'), true);
  assert.equal(engine.buyDecor('woven_rug'), false, 'Cannot buy same decor twice');
  assert.equal(engine.buyDecor('garden_fountain'), true);
  assert.equal(engine.buyDecor('fairy_lights'), true);

  assert.ok(engine.getCoinMultiplier() > baseCoinMult, 'Woven rug should boost coin multiplier');
  assert.ok(engine.getGrowthMultiplier() > baseGrowthMult, 'Garden fountain should boost growth multiplier');
  assert.ok(engine.getTipRateMultiplier() > baseTipMult, 'Fairy lights should boost tip rate multiplier');
});

test('16. Today Featured Menu Synergies & Auto-Best boost dish coins and speed', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  engine.level = 3;
  for (const st of engine.stations) st.unlocked = true;

  const baseCoinMult = engine.getCoinMultiplier();
  const best = engine.autoOptimizeMenu();
  assert.equal(best.length, 3);
  const syn = engine.getMenuSynergy();
  assert.ok(syn.activeSynergies.length >= 2, 'Auto-Best should activate Chef Tasting Trio + at least one flavor synergy');
  assert.ok(engine.getCoinMultiplier() > baseCoinMult, 'Active synergies should raise coin multiplier');

  // Toggle off and back on cleanly
  const firstId = best[0];
  assert.equal(engine.toggleFeaturedRecipe(firstId), true);
  assert.equal(engine.featuredMenu.includes(firstId), false);
  assert.equal(engine.toggleFeaturedRecipe(firstId), true);
  assert.equal(engine.featuredMenu.includes(firstId), true);
});

test('17. Cozy Flow Combo scales smoothly up to 3.0x and decays gently with zero harsh cliff', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engine.getComboMultiplier(), 1);

  for (let i = 0; i < 6; i++) engine.recordCozyFlow(1);
  assert.ok(engine.getComboMultiplier() > 1.3);
  const peakCount = engine.comboCount;

  // Let comboTimer (9s) expire plus one decay step (2.2s)
  for (let i = 0; i < 50; i++) engine.tick(0.25);
  assert.ok(engine.comboCount < peakCount, 'Combo should gently step down after timer expires');
  assert.ok(engine.comboCount > 0, 'Combo should decay gently by steps, not cliff to 0 instantly');
});

test('18. VIP Special Cravings award bonus coins + 2 gems when timely, and zero penalty when expired', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const vip = engine.customers[0];
  vip.isVip = true;
  vip.vipCravingTimer = 18;
  vip.vipCravingMax = 22;

  const gemsBefore = engine.gems;
  const coinsBefore = engine.coins;
  engine._completeServing(vip, { isGolden: false, isFarmFresh: true });
  assert.equal(engine.gems, gemsBefore + 2, 'Timely VIP Craving should award 2 Star Gems');
  assert.ok(engine.coins > coinsBefore + 40);

  // Expired VIP Craving still pays normal VIP reward (+1 gem) with zero penalty!
  const vip2 = engine.customers[1];
  vip2.isVip = true;
  vip2.vipCravingTimer = 0;
  vip2.vipCravingMax = 22;
  const gemsBefore2 = engine.gems;
  engine._completeServing(vip2, { isGolden: false, isFarmFresh: false });
  assert.equal(engine.gems, gemsBefore2 + 1);
});

test('19. Seasonal Grand Opening Prestige preserves collections/decor/hats, rotates season, and funds Acorn perks', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engine.canPrestige(), false);

  engine.coins = 600;
  engine.gems = 40;
  engine.buyDecor('woven_rug');
  engine.buyOrEquipHat('toque');
  engine.catVisits.calico = 7;
  engine.recipeServed.carrot_juice = 15;
  engine.level = 5;

  assert.equal(engine.canPrestige(), true);
  const pending = engine.getPendingAcorns();
  assert.ok(pending >= 2);

  const res = engine.performSeasonalPrestige();
  assert.ok(res);
  assert.equal(engine.prestigeCount, 1);
  assert.equal(engine.getCurrentSeason().id, 'summer');
  assert.equal(engine.acorns, pending);
  assert.equal(engine.level, 1);
  assert.equal(engine.unlockedDecor.includes('woven_rug'), true, 'Decor must persist across seasons');
  assert.equal(engine.unlockedHats.includes('toque'), true, 'Hats must persist across seasons');
  assert.equal(engine.catVisits.calico, 7, 'Cat visits/postcards must persist across seasons');
  assert.equal(engine.recipeServed.carrot_juice, 15, 'Recipe mastery must persist across seasons');

  // Buy a permanent Golden Acorn perk
  const multBefore = engine.getCoinMultiplier();
  assert.equal(engine.buyPrestigePerk('golden_touch'), true);
  assert.ok(engine.getCoinMultiplier() > multBefore);
});

test('20. Fair offline earnings include Sprout Buddy harvests and v3 save/load round-trips cleanly', () => {
  const engineA = new GameEngine({ rng: createDeterministicRng() });
  engineA.coins = 500;
  engineA.buyDecor('woven_rug');
  engineA.featuredMenu = ['carrot_juice', 'tomato_salad'];
  engineA.acorns = 4;
  engineA.prestigePerks.offline_mastery = 1;
  engineA.seasonIndex = 2;

  const snap = engineA.serialize();
  assert.equal(snap.v, 3);
  snap.savedAt = 2_000_000;

  const engineB = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engineB.hydrate(snap, { now: 2_000_000 + 3_600_000 }), true);
  assert.equal(engineB.unlockedDecor.includes('woven_rug'), true);
  assert.equal(engineB.acorns, 4);
  assert.equal(engineB.getCurrentSeason().id, 'autumn');
  assert.ok(engineB.pendingWelcomeBack);
  assert.ok(engineB.pendingWelcomeBack.coinsEarned > 0);
  assert.ok(engineB.pendingWelcomeBack.cropsHarvestedOffline > 0, 'Pip helper should harvest crops offline');
  assert.ok(engineB.collectWelcomeBack());
  assert.equal(engineB.pendingWelcomeBack, null);
});

test('21. Next Goal guidance dynamically reflects current player priorities', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const goal = engine.getNextGoal();
  assert.ok(goal && goal.icon && goal.text);

  engine.boostCharge = 100;
  assert.equal(engine.getNextGoal().action, 'boost');
});

test('22. 5th Milkshake & Coffee Bar, Station Milestones (Lv.10 gem + multiplier), and Station Stats', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engine.stations.length, 5);
  const drinkBar = engine.stations.find((s) => s.id === 'drink_bar');
  assert.ok(drinkBar && drinkBar.unlocked === false);

  engine.coins = 500_000;
  assert.equal(engine.upgradeOrUnlockStation('drink_bar'), true);
  assert.equal(drinkBar.unlocked, true);
  assert.ok(engine.getAvailableRecipes().some((r) => r.id === 'berry_milkshake'));

  // Upgrade to Lv.10 milestone -> awards +2 gems & x1.5 revenue boost
  const milestoneEvents = [];
  engine.onEvent = (e) => {
    if (e.type === 'stationMilestone') milestoneEvents.push(e);
  };
  const revLv1 = engine.getDishPrice('berry_milkshake');
  for (let i = 0; i < 8; i++) {
    assert.equal(engine.upgradeOrUnlockStation('drink_bar'), true);
  }
  const gemsBeforeMilestone = engine.gems;
  assert.equal(engine.upgradeOrUnlockStation('drink_bar'), true);
  assert.equal(drinkBar.level, 10);
  assert.equal(milestoneEvents.length, 1);
  assert.equal(milestoneEvents[0].milestone.gemReward, 2);
  assert.ok(engine.gems >= gemsBeforeMilestone + 2);
  assert.ok(engine.getDishPrice('berry_milkshake') > revLv1 * 3);

  const stats = engine.getStationStats('drink_bar');
  assert.equal(stats.milestone.activeMult, 1.5);
  assert.equal(stats.milestone.nextMilestone.level, 25);
});

test('23. Outdoor Wooden Terrace unlocks terrace tables and waypoint pathing routes through archway', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engine.terraceUnlocked, false);
  assert.equal(engine.unlockTerrace(), false, 'Should block terrace unlock with insufficient coins');

  engine.coins = 1000;
  assert.equal(engine.unlockTerrace(), true);
  assert.equal(engine.terraceUnlocked, true);

  // Path from indoor counter (104, 786) to terrace table (102, 232) must pass through archway (x=274) and terrace gate (x=206)
  const path = engine._buildPath(104, 786, 102, 232);
  assert.ok(path.some((p) => p.x === 274 && p.y === 368), 'Should route via indoor archway approach');
  assert.ok(path.some((p) => p.x === 274 && p.y === 256), 'Should pass through outdoor archway exit');
  assert.ok(path.some((p) => p.x === 206 && p.y === 228), 'Should enter terrace via terrace gate');

  // Persist terraceUnlocked across serialize/hydrate
  const snap = engine.serialize();
  const restored = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(restored.hydrate(snap), true);
  assert.equal(restored.terraceUnlocked, true);
});

test('24. Multi-quantity orders decrement remainingQty per serving until satisfied', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const c = engine.customers[0];
  c.qty = 3;
  c.remainingQty = 3;
  c.state = 'waiting';

  engine._completeServing(c, { isGolden: false, isFarmFresh: true });
  assert.equal(c.remainingQty, 2);
  assert.equal(c.state, 'waiting', 'Customer should remain waiting for remaining 2 servings');

  engine._completeServing(c, { isGolden: false, isFarmFresh: true });
  assert.equal(c.remainingQty, 1);
  assert.equal(c.state, 'waiting');

  engine._completeServing(c, { isGolden: false, isFarmFresh: true });
  assert.equal(c.remainingQty, 0);
  assert.equal(c.state, 'eating', 'Customer eats once all requested servings arrive');
});

test('25. Non-blocking pantry shortage tracking, quick restock bundle, and 9 Meadow beds (36 plots)', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  assert.equal(engine.plots.length, 36, '9 staggered 2x2 beds should yield 36 plots');

  // Deplete carrots -> station still cooks using basic supply and flags non-blocking shortage
  engine.pantry.carrot = 0;
  engine.customers[0].recipeId = 'carrot_juice';
  engine.customers[0].state = 'waiting';
  assert.equal(engine._assignOrderToStation(engine.customers[0]), true);
  const juicer = engine.stations.find((s) => s.id === 'juicer');
  assert.equal(juicer.isFarmFresh, false);
  assert.equal(engine.pantryShortages.carrot, true);

  // Quick restock clears shortage cleanly
  engine.coins = 500;
  assert.equal(engine.buyPantryRestock('carrot', 3), true);
  assert.equal(engine.pantry.carrot, 3);
  assert.equal(engine.pantryShortages.carrot, undefined);

  // Unlock all 9 Meadow beds
  engine.coins = 50_000;
  while (engine.getNextBedCost() !== null) {
    assert.equal(engine.unlockNextBed(), true);
  }
  assert.equal(engine.bedsUnlocked, 9);
  assert.equal(engine.getNextBedCost(), null);
});

test('26. Bistro Growth progress bar tracks stations, indoor tables, terrace, and milestones', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const initial = engine.getBistroGrowthProgress();
  assert.ok(initial.percent > 0 && initial.percent < 40);

  engine.coins = 5_000_000;
  for (const st of engine.stations) {
    if (!st.unlocked) engine.upgradeOrUnlockStation(st.id);
    for (let i = 0; i < 9; i++) engine.upgradeOrUnlockStation(st.id); // Lv.10 milestone each
  }
  engine.unlockTerrace();
  while (engine.getNextTableCost() !== null) engine.unlockNextTable();

  const maxed = engine.getBistroGrowthProgress();
  assert.equal(maxed.percent, 100);
  assert.equal(maxed.terraceUnlocked, true);
  assert.equal(maxed.unlockedStations, 5);
});

test('27. Economy safety, corrupt save recovery, and long-running simulation stability (no stuck states)', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  // Guard against NaN/Infinity/negative inputs
  assert.equal(engine.addCoins(NaN), 0);
  assert.equal(engine.addCoins(Infinity), 0);
  assert.equal(engine.addCoins(-50), 0);
  assert.equal(formatNumber(NaN), '0');
  assert.equal(formatNumber(2_500_000_000), '2.50c');

  // Corrupt numeric fields in save recover cleanly
  assert.equal(
    engine.hydrate({ v: 3, coins: NaN, gems: -99, level: 0, bedsUnlocked: 99, tablesUnlocked: -5 }),
    true
  );
  assert.equal(engine.coins, 0);
  assert.equal(engine.gems, 0);
  assert.equal(engine.level, 1);
  assert.equal(engine.bedsUnlocked, 9);
  assert.equal(engine.tablesUnlocked, 2);

  // Run 120 seconds of simulated bustling Bistro with multiple stations, waiters, and terrace unlocked
  engine.coins = 10_000;
  engine.upgradeOrUnlockStation('sandwich');
  engine.upgradeOrUnlockStation('drink_bar');
  engine.unlockTerrace();
  engine.upgradeHelper('waiter');

  for (let i = 0; i < 1200; i++) {
    engine.tick(0.1);
  }
  assert.ok(Number.isFinite(engine.coins) && engine.coins >= 0);
  assert.ok(engine.totalDishesServed >= 15, `Expected brisk service in 120s, served ${engine.totalDishesServed}`);
  // Verify no orphaned cooking customers & valid coordinates
  for (const c of engine.customers) {
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y));
  }
});

test('28. Hybrid Kitchen Chef + Service Counter + Waiter Relay FSM runs deterministically with zero duplicate reservations', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const observedChefStates = new Set();
  let sawCounterPlated = false;
  let sawWaiterCarrying = false;

  for (let i = 0; i < 260; i++) {
    engine.tick(0.05);
    // Invariant: no two chefs claim the same order or same counter slot
    const chefOrders = engine.chefs.map((c) => c.orderId).filter((id) => id !== null);
    assert.equal(new Set(chefOrders).size, chefOrders.length, 'Two chefs must never claim the same order');

    const chefCounterSlots = engine.chefs.map((c) => c.counterSlotId).filter((id) => id !== null);
    assert.equal(new Set(chefCounterSlots).size, chefCounterSlots.length, 'Two chefs must never reserve the same counter slot');

    for (const ch of engine.chefs) observedChefStates.add(ch.state);
    if (engine.counterSlots.some((s) => s.item !== null)) sawCounterPlated = true;
    if (engine.waiters.some((w) => w.carryingRecipeId !== null)) sawWaiterCarrying = true;
  }

  assert.ok(observedChefStates.has('to_station'), 'Chef should navigate to station');
  assert.ok(observedChefStates.has('cooking'), 'Chef should cook with radial timer');
  assert.ok(observedChefStates.has('to_counter'), 'Chef should carry dish to service counter');
  assert.ok(sawCounterPlated, 'Finished dish should appear plated on horizontal service counter');
  assert.ok(sawWaiterCarrying, 'Waiter should pick up plated dish from counter and carry to customer');
  assert.ok(engine.totalDishesServed >= 2, 'Relay should fulfill initial customer orders');
});

test('29. Drink Dispenser Bar supports capacity 2 parallel cooking slots concurrently', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  engine.coins = 5000;
  assert.equal(engine.upgradeOrUnlockStation('drink_bar'), true);
  const drinkBar = engine.stations.find((s) => s.id === 'drink_bar');
  assert.equal(drinkBar.capacity, 2);
  assert.equal(drinkBar.cookSlots.length, 2);

  // Two customers both order berry_milkshake simultaneously
  const c0 = engine.customers[0];
  const c1 = engine.customers[1];
  c0.recipeId = 'berry_milkshake';
  c0.state = 'waiting';
  c1.recipeId = 'berry_milkshake';
  c1.state = 'waiting';

  engine.tick(0.05);
  const activeSlots = drinkBar.cookSlots.filter((sl) => sl.orderId !== null);
  assert.equal(activeSlots.length, 2, 'Both drink dispenser cook slots should run concurrently');
  assert.notEqual(activeSlots[0].chefId, activeSlots[1].chefId, 'Distinct chefs must occupy the 2 slots');
});

test('30. Delivery Scooter Queue spawns, receives service through archway, pays, and exits cleanly', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  const rider = engine.spawnDeliveryRider();
  assert.ok(rider);
  assert.equal(rider.customerKind, 'delivery');
  assert.ok(engine.phoneRingTimer > 0, 'Order phone should ring when delivery scooter arrives');

  const servedBefore = engine.totalDishesServed;
  for (let i = 0; i < 400; i++) {
    engine.tick(0.05);
  }
  assert.ok(engine.totalDishesServed > servedBefore);
  // Rider should eventually finish and exit (removed from customers array)
  assert.equal(engine.customers.some((c) => c.id === rider.id), false, 'Served delivery rider should exit cleanly');
});

test('31. Pathfinding avoids Table 4 obstacle and enforces Horizontal Service Counter zone separation', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });
  // Route across indoor dining hall where Table 4 sits at x=210 (174..246), y=472 (456..488)
  const crossPath = engine._buildPath(90, 472, 330, 472);
  for (const pt of crossPath) {
    const insideTable4 = pt.x > 174 && pt.x < 246 && pt.y > 456 && pt.y < 488;
    assert.equal(insideTable4, false, `Waypoint (${pt.x}, ${pt.y}) must not clip Table 4`);
  }

  // Run simulation and verify chefs remain strictly in kitchen (y >= 740) and waiters strictly above counter (y <= 664)
  for (let i = 0; i < 200; i++) {
    engine.tick(0.1);
    for (const ch of engine.chefs) {
      assert.ok(ch.y >= 740, `Chef ${ch.id} crossed counter barrier: y=${ch.y}`);
    }
    for (const w of engine.waiters) {
      assert.ok(w.y <= 664, `Waiter ${w.id} crossed counter barrier into kitchen: y=${w.y}`);
    }
  }
});

test('32. Phase 5 Bug Fixes: compost 0-plot guard, corrupt save sanitization, 2nd recipe shortage, and stuck recovery', () => {
  const engine = new GameEngine({ rng: createDeterministicRng() });

  // 1) Compost with all unlocked plots already ripe & golden must NOT waste cooldown
  for (const p of engine.plots) {
    if (p.bedIdx < engine.bedsUnlocked) {
      p.cropId = 'carrot';
      p.progress = 1;
      p.golden = true;
    }
  }
  const compRes = engine.useCompost();
  assert.equal(compRes.blessed, 0);
  assert.equal(compRes.skipped, true);
  assert.equal(engine.compostCooldown, 0);

  // 2) Station stats detect 2nd recipe shortage (tomato on juicer when carrots are stocked)
  engine.pantry.carrot = 5;
  engine.pantry.tomato = 0;
  const juicerStats = engine.getStationStats('juicer');
  assert.ok(juicerStats.shortageCropIds.includes('tomato'), 'Should detect tomato shortage on 2nd juicer recipe');

  // 3) Hydrate sanitizes corrupt crateOrders/quests and avoids ID collisions
  engine.hydrate({
    v: 3,
    crateOrders: [
      { id: 'crate_42', title: 'Valid', items: [{ cropId: 'carrot', qty: 2 }], rewardCoins: 50, rewardGems: 2, xp: 20 },
      { id: 'crate_bad', title: 'Corrupt', items: [{ cropId: 'nonexistent_crop', qty: 2 }], rewardCoins: 50, rewardGems: 2 },
    ],
    quests: [
      { id: 'quest_99', type: 'serve_dishes', icon: '🍽️', title: 'Serve', progress: 1, target: 3, rewardCoins: 60, rewardGems: 2 },
      { id: 'quest_bad', type: 'bogus_type', target: 3 },
    ],
  });
  assert.equal(engine.crateOrders.length, 3);
  assert.equal(engine.crateOrders.some((c) => c.id === 'crate_bad'), false);
  assert.ok(engine.nextCrateId > 42, 'nextCrateId must exceed existing max ID to avoid collision');
  assert.equal(engine.quests.length, 3);
  assert.equal(engine.quests.some((q) => q.id === 'quest_bad'), false);
  assert.ok(engine.nextQuestId > 99, 'nextQuestId must exceed existing max ID to avoid collision');

  // 4) tapCustomer while dish is on counter/en route returns cheer_delivery feedback
  const c = engine.customers[0];
  c.state = 'cooking';
  const cheer = engine.tapCustomer(c.id);
  assert.ok(cheer && (cheer.action === 'cheer_delivery' || cheer.action === 'sizzle'));

  // 5) Active boost percentage reflects live multipliers (e.g. >= 200% during Happy Hour)
  engine.boostCharge = 100;
  engine.activateHappyHour();
  assert.ok(engine.getActiveBoostPercent() >= 200, 'Happy Hour should display >= +200% boost');
});
