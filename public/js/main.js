import {
  CROPS,
  CROP_ORDER,
  STATIONS,
  RECIPES,
  RECIPE_ORDER,
  RECIPE_MASTERY_THRESHOLDS,
  FLAVOR_TAGS,
  CAT_BREEDS,
  HATS,
  HELPER_UPGRADES,
  AMBIANCE_MODES,
  DECOR_ITEMS,
  PRESTIGE_PERKS,
  getRecipeMasteryStars,
  xpForLevel,
  formatNumber,
} from './data.js';
import { GameEngine } from './engine.js';
import { GameRenderer } from './renderer.js';
import { CozyAudio } from './audio.js';
import { drawCat, drawDishIcon } from './sprites.js';

const SAVE_KEY = 'whisker_sprout_save_v1';
const DESKTOP_MQ = window.matchMedia('(min-width: 880px)');
const REDUCED_MOTION_MQ = window.matchMedia('(prefers-reduced-motion: reduce)');

const audio = new CozyAudio();
let openSheet = null; // null | 'upgrades' | 'quests' | 'album' | 'guide'
let desktopSheet = 'upgrades'; // Persistent right-hand Command Deck tab on desktop
let upgradeSubTab = 'stations'; // 'stations' | 'helpers' | 'decor'
let questSubTab = 'quests'; // 'quests' | 'crates' | 'menu'
let albumSubTab = 'cats'; // 'cats' | 'recipes' | 'hats' | 'seasons'
let selectedPostcardCatId = null;
let activeStationPopoverId = null;
let leftRailCollapsed = false;
let terraceViewFocused = false;
let wokModalOpen = false;
let toastTimer = null;
let lastPantryKey = '';
let lastGoalKey = '';
let lastSheetSignature = '';
let pendingResetConfirm = false;
let resetConfirmTimer = null;
let displayedCoins = 65;
let lastKnownCoins = 65;
let lastKnownGems = 12;
let lastKnownAcorns = 0;

function isDesktopLayout() {
  return DESKTOP_MQ.matches;
}

function getEffectiveSheet() {
  return openSheet || (isDesktopLayout() ? desktopSheet : null);
}

function triggerPillPop(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.classList.remove('pill-pop');
  void el.offsetWidth;
  el.classList.add('pill-pop');
}

function burstSparkles() {
  if (REDUCED_MOTION_MQ.matches) return;
  const layer = document.getElementById('sparkle-layer');
  if (!layer) return;
  const glyphs = ['✨', '⭐', '🐾', '💛'];
  for (let i = 0; i < 6; i++) {
    const dot = document.createElement('span');
    dot.className = 'sparkle-dot';
    dot.textContent = glyphs[i % glyphs.length];
    dot.style.left = `${30 + Math.random() * 40}%`;
    dot.style.top = `${42 + Math.random() * 20}%`;
    dot.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 90)}px`);
    layer.appendChild(dot);
    setTimeout(() => dot.remove(), 900);
  }
}

// Wok Toss Mini-Game interactive state
const wokMini = {
  pos: 0.5, // 0..1
  dir: 1,
  speed: 1.05,
  round: 0, // 0..3
  hits: 0,
  roundHits: [],
  lastResult: null,
};

function showToast(msg, duration = 2600) {
  const el = document.getElementById('toast-banner');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('hidden');
  }, duration);
}

function formatDuration(sec) {
  const s = Math.max(1, Math.round(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
}

function showWelcomeBackModal() {
  const wb = engine.pendingWelcomeBack;
  if (!wb) return;
  const modal = document.getElementById('welcome-modal');
  const timeLbl = document.getElementById('welcome-time-label');
  const statsEl = document.getElementById('welcome-stats');
  if (!modal || !timeLbl || !statsEl) return;

  timeLbl.textContent = `You rested for ${formatDuration(wb.elapsedSec)} — your kitties & sprout buddies kept everything cozy!`;
  const cards = [
    { val: `+${formatNumber(wb.coinsEarned)} 🐾`, lbl: 'Bistro Earnings' },
    { val: `+${formatNumber(wb.tipJarAdded || 0)} 🍯`, lbl: 'Added to Tip Jar' },
    { val: `${wb.cropsRipened} 🌱`, lbl: 'Crops Ripened' },
    { val: `+${wb.cropsHarvestedOffline || 0} 🧺`, lbl: 'Buddy Harvests' },
  ];
  statsEl.innerHTML = cards
    .map(
      (c) => `
      <div class="welcome-stat">
        <div class="welcome-stat-val">${c.val}</div>
        <div class="welcome-stat-lbl">${c.lbl}</div>
      </div>`
    )
    .join('');
  modal.classList.remove('hidden');
}

const engine = new GameEngine({
  onEvent(evt) {
    switch (evt.type) {
      case 'plant':
        audio.playPlant();
        break;
      case 'water':
      case 'waterAll':
        audio.playWater();
        break;
      case 'harvest':
        if (evt.golden) {
          audio.playGolden();
          showToast(`✨ Golden ${CROPS[evt.cropId].shortName}! +${evt.qty} & +1 💎`);
        } else {
          audio.playHarvest();
        }
        break;
      case 'compostUsed':
        audio.playGolden();
        showToast(`✨ Organic Compost blessed ${evt.blessed} Golden Sprouts!`);
        break;
      case 'sizzleTap':
        audio.playSizzle();
        break;
      case 'goldenDish':
        audio.playGolden();
        showToast('✨ Golden Dish! +125% Coins!');
        break;
      case 'dishServed':
        audio.playServe();
        break;
      case 'vipCravingFulfilled':
        audio.playGolden();
        burstSparkles();
        showToast(`👑 VIP Craving Bonus! +${formatNumber(evt.bonusCoins)} 🐾 & +${evt.gems} 💎!`);
        break;
      case 'recipeMasteryUp':
        audio.playQuest();
        burstSparkles();
        showToast(`🍲 ${RECIPES[evt.recipeId].name} reached ${evt.stars}★ Mastery!`);
        break;
      case 'catPurr':
      case 'customerTap':
      case 'chefTap':
        audio.playMeow();
        break;
      case 'buddyTap':
        audio.playHarvest();
        break;
      case 'tipJarCollected':
        audio.playCoins();
        showToast(`🍯 Collected +${formatNumber(evt.amount)} Paw Coins from Tip Jar!`);
        break;
      case 'balloonPopped':
        audio.playPop();
        burstSparkles();
        showToast(`🎈 Gift Balloon! +${formatNumber(evt.coinReward)} 🐾 +${evt.gemReward} 💎 +2 ${CROPS[evt.bonusCrop].emoji}`);
        break;
      case 'weatherMagic':
        audio.playGolden();
        showToast('🌈 Cozy Weather Magic! 2x Growth!');
        break;
      case 'happyHourStart':
        audio.playLevelUp();
        burstSparkles();
        showToast('✨ Happy Hour Active! x2 Coins!');
        break;
      case 'questReady':
        audio.playQuest();
        showToast(`🎯 Quest Complete: ${evt.title}!`);
        break;
      case 'questClaimed':
        audio.playQuest();
        burstSparkles();
        showToast(`🎁 Quest Reward! +${formatNumber(evt.rewardCoins)} 🐾 +${evt.rewardGems} 💎`);
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'albumClaimed':
        audio.playQuest();
        burstSparkles();
        showToast(`📖 Sticker Reward Claimed! +${evt.gems} 💎`);
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'wokCompleted':
        audio.playLevelUp();
        burstSparkles();
        showToast(`🍳 Wok Feast (${evt.hits}/3 Perfect)! +${formatNumber(evt.rewardCoins)} 🐾 +${evt.rewardGems} 💎`);
        saveGame();
        break;
      case 'levelUp':
        audio.playLevelUp();
        burstSparkles();
        if (evt.gemsReward > 0) {
          showToast(`⭐ Bistro Level ${evt.level}! +${evt.gemsReward} 💎`);
        } else {
          showToast(`⭐ Bistro Level ${evt.level} Unlocked!`);
        }
        renderSeedRow();
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'decorUnlocked':
        audio.playLevelUp();
        burstSparkles();
        showToast(`${evt.item.emoji} Placed ${evt.item.name}! (${evt.item.bonusText})`);
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'menuUpdated':
        audio.playTab();
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'seasonalPrestige':
        audio.playLevelUp();
        burstSparkles();
        showToast(`${evt.season.icon} Welcome to ${evt.season.name}! +${evt.earnedAcorns} 🌰 Golden Acorns!`, 3600);
        renderSeedRow();
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'prestigePerkBought':
        audio.playUpgrade();
        showToast('🌰 Permanent Golden Acorn Perk Upgraded!');
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'stationMilestone':
        audio.playLevelUp();
        burstSparkles();
        showToast(`⭐ ${evt.milestone.label} (Lv.${evt.level})! +${evt.milestone.gemReward} 💎 & x${evt.milestone.mult} value!`, 3200);
        saveGame();
        if (activeStationPopoverId) renderStationPopover();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'terraceUnlocked':
        audio.playLevelUp();
        burstSparkles();
        showToast('🌿 Outdoor Wooden Terrace Open! Extra sunny tables unlocked!', 3200);
        renderer.scrollToWorldY(210);
        saveGame();
        if (getEffectiveSheet()) renderSheet();
        break;
      case 'pantryRestocked':
        audio.playHarvest();
        showToast(`🧺 Restocked +${evt.qty} ${CROPS[evt.cropId]?.shortName || 'crops'} for Farm-Fresh bonus!`);
        saveGame();
        if (activeStationPopoverId) renderStationPopover();
        break;
      case 'stationUnlocked':
      case 'stationUpgraded':
      case 'bedUnlocked':
      case 'tableUnlocked':
      case 'helperUpgraded':
      case 'hatUnlocked':
      case 'hatEquipped':
      case 'crateFulfilled':
      case 'crateSwapped':
        audio.playUpgrade();
        if (evt.type === 'crateFulfilled') {
          burstSparkles();
          showToast(`🚚 Crate Sent! +${formatNumber(evt.rewardCoins)} 🐾 +${evt.rewardGems} 💎`);
        }
        saveGame();
        if (activeStationPopoverId) renderStationPopover();
        if (getEffectiveSheet()) renderSheet();
        break;
      default:
        break;
    }
  },
});

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(engine.serialize()));
  } catch {
    // Ignore storage quota errors
  }
}

// Load saved progress if present
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) {
    engine.hydrate(JSON.parse(raw));
  }
} catch {
  // Ignore malformed or blocked storage
}

window.addEventListener('pagehide', saveGame);

const canvas = document.getElementById('game-canvas');
const renderer = new GameRenderer(canvas, engine);
window.addEventListener('resize', () => renderer.resize());

// Observe canvas container size changes (desktop/mobile layout transitions)
const canvasWrap = document.querySelector('.canvas-wrap');
if (typeof ResizeObserver !== 'undefined' && canvasWrap) {
  const ro = new ResizeObserver(() => renderer.resize());
  ro.observe(canvasWrap);
}

// --- Popover Helpers (Mobile Pantry, Meadow Seed Picker & Station Upgrade Popover) ---
function closeStationPopover() {
  activeStationPopoverId = null;
  document.getElementById('station-popover')?.classList.add('hidden');
}

function renderStationPopover() {
  if (!activeStationPopoverId) return;
  const stats = engine.getStationStats(activeStationPopoverId);
  if (!stats) {
    closeStationPopover();
    return;
  }
  const pop = document.getElementById('station-popover');
  if (!pop) return;
  pop.classList.remove('hidden');

  const portraitHost = document.getElementById('station-pop-portrait');
  if (portraitHost) {
    portraitHost.innerHTML = '';
    portraitHost.appendChild(
      createPortraitCanvas((ctx) => {
        drawDishIcon(ctx, stats.primaryRecipeId, 22, 23, 1.55, false);
      })
    );
  }

  document.getElementById('station-pop-name').textContent =
    stats.capacity > 1 ? `${stats.def.name} (${stats.capacity} Slots)` : stats.def.name;
  document.getElementById('station-pop-lv').textContent = stats.unlocked
    ? `Lv. ${stats.level} / ${stats.maxLevel} • x${stats.milestone.activeMult} Milestone Bonus`
    : 'Locked Station — Ready to Build!';

  // Milestone bar
  const ms = stats.milestone;
  const msLabel = document.getElementById('station-pop-ms-label');
  const msReward = document.getElementById('station-pop-ms-reward');
  const msFill = document.getElementById('station-pop-ms-fill');
  if (ms.nextMilestone) {
    msLabel.textContent = `Next Milestone: Lv.${ms.nextMilestone.level} (${ms.nextMilestone.label})`;
    msReward.textContent = `x${ms.nextMilestone.mult} • +${ms.nextMilestone.gemReward}💎`;
    msFill.style.width = `${Math.max(4, Math.round(ms.progress * 100))}%`;
  } else {
    msLabel.textContent = 'All Station Milestones Complete!';
    msReward.textContent = `MAX x${ms.activeMult} ⭐`;
    msFill.style.width = '100%';
  }

  document.getElementById('station-pop-rev').textContent = stats.isMax
    ? `🪙 ${formatNumber(stats.revenuePerServing)}`
    : `🪙 ${formatNumber(stats.revenuePerServing)} → ${formatNumber(stats.nextRevenuePerServing)}`;
  const secondRec = stats.recipeDetails[1];
  const cookSuffix = secondRec && secondRec.unlocked ? ` / ${secondRec.cookDuration.toFixed(1)}s` : '';
  document.getElementById('station-pop-time').textContent = stats.isMax
    ? `⏱️ ${stats.cookDuration.toFixed(1)}s${cookSuffix}`
    : `⏱️ ${stats.cookDuration.toFixed(1)}s → ${stats.nextCookDuration.toFixed(1)}s`;

  // Non-blocking Farm Stock hint (checks ALL unlocked recipes of this station!)
  const stockEl = document.getElementById('station-pop-stock');
  const focusCrop = stats.focusCropId ? CROPS[stats.focusCropId] : null;
  if (stockEl && focusCrop) {
    stockEl.classList.remove('hidden');
    const qty = stats.cropStock;
    const restockCost = Math.max(12, Math.round(focusCrop.sellValue * 3 * 1.15));
    stockEl.innerHTML = '';
    const msg = document.createElement('span');
    msg.textContent =
      qty > 0
        ? `${focusCrop.emoji} ${focusCrop.shortName} Stock: ${qty} (+50% Fresh!)`
        : `${focusCrop.emoji} Low ${focusCrop.shortName} — basic supply`;
    stockEl.appendChild(msg);

    if (qty <= 1) {
      const actions = document.createElement('div');
      actions.className = 'station-stock-actions';

      const restockBtn = document.createElement('button');
      restockBtn.type = 'button';
      restockBtn.className = 'mini-pill-btn restock';
      restockBtn.textContent = `+3 (🪙${formatNumber(restockCost)})`;
      restockBtn.disabled = engine.coins < restockCost || focusCrop.unlockLevel > engine.level;
      restockBtn.addEventListener('click', () => {
        engine.buyPantryRestock(focusCrop.id, 3);
        updateHud();
        renderStationPopover();
      });
      actions.appendChild(restockBtn);

      const farmBtn = document.createElement('button');
      farmBtn.type = 'button';
      farmBtn.className = 'mini-pill-btn';
      farmBtn.textContent = 'Farm 🌱';
      farmBtn.addEventListener('click', () => {
        closeStationPopover();
        switchScene('meadow');
      });
      actions.appendChild(farmBtn);
      stockEl.appendChild(actions);
    }
  }

  const upgBtn = document.getElementById('btn-station-pop-upgrade');
  if (upgBtn) {
    if (stats.isMax) {
      upgBtn.textContent = 'MAX LEVEL ⭐';
      upgBtn.disabled = true;
    } else if (!stats.unlocked) {
      upgBtn.textContent = `Unlock Station • 🪙 ${formatNumber(stats.upgradeCost)}`;
      upgBtn.disabled = !stats.canAfford;
    } else {
      upgBtn.textContent = `Upgrade to Lv.${stats.level + 1} • 🪙 ${formatNumber(stats.upgradeCost)}`;
      upgBtn.disabled = !stats.canAfford;
    }
  }
}

function openStationPopover(stationId) {
  closePopovers();
  activeStationPopoverId = stationId;
  audio.playTab();
  renderStationPopover();
}

function closePopovers() {
  const seedPop = document.getElementById('seed-popover');
  const seedBtn = document.getElementById('btn-seed-switcher');
  if (seedPop) seedPop.classList.add('hidden');
  if (seedBtn) seedBtn.setAttribute('aria-expanded', 'false');

  const pantryPop = document.getElementById('pantry-popover');
  const pantryBtn = document.getElementById('btn-pantry-toggle');
  if (pantryPop) pantryPop.classList.add('hidden');
  if (pantryBtn) pantryBtn.setAttribute('aria-expanded', 'false');

  closeStationPopover();
}

document.getElementById('btn-station-pop-close')?.addEventListener('click', () => {
  closeStationPopover();
  audio.playTab();
});

document.getElementById('btn-station-pop-upgrade')?.addEventListener('click', () => {
  if (!activeStationPopoverId) return;
  if (engine.upgradeOrUnlockStation(activeStationPopoverId)) {
    updateHud();
    renderStationPopover();
  }
});

document.addEventListener('pointerdown', (e) => {
  const target = e.target;
  if (!target.closest?.('.seed-picker-wrap')) {
    document.getElementById('seed-popover')?.classList.add('hidden');
    document.getElementById('btn-seed-switcher')?.setAttribute('aria-expanded', 'false');
  }
  if (!target.closest?.('.mobile-pantry-wrap')) {
    document.getElementById('pantry-popover')?.classList.add('hidden');
    document.getElementById('btn-pantry-toggle')?.setAttribute('aria-expanded', 'false');
  }
  if (!target.closest?.('#station-popover') && target !== canvas) {
    closeStationPopover();
  }
});

document.getElementById('btn-pantry-toggle')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const pop = document.getElementById('pantry-popover');
  const willOpen = pop.classList.contains('hidden');
  closePopovers();
  pop.classList.toggle('hidden', !willOpen);
  e.currentTarget.setAttribute('aria-expanded', String(willOpen));
  audio.playTab();
});

document.getElementById('btn-seed-switcher')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const pop = document.getElementById('seed-popover');
  const willOpen = pop.classList.contains('hidden');
  closePopovers();
  pop.classList.toggle('hidden', !willOpen);
  e.currentTarget.setAttribute('aria-expanded', String(willOpen));
  audio.playTab();
});

// --- Floating Reference-Inspired Left & Right HUD Rail Actions ---
document.getElementById('btn-rail-toggle')?.addEventListener('click', () => {
  leftRailCollapsed = !leftRailCollapsed;
  document.getElementById('hud-rail-left-items')?.classList.toggle('collapsed', leftRailCollapsed);
  const toggleBtn = document.getElementById('btn-rail-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = leftRailCollapsed ? '▼' : '▲';
    toggleBtn.setAttribute('aria-expanded', String(!leftRailCollapsed));
  }
  audio.playTab();
});

document.getElementById('rail-btn-shop')?.addEventListener('click', () => openDrawer('upgrades', 'stations'));
document.getElementById('rail-btn-quests')?.addEventListener('click', () => openDrawer('quests', 'quests'));
document.getElementById('rail-btn-album')?.addEventListener('click', () => openDrawer('album', 'cats'));
document.getElementById('rail-btn-crates')?.addEventListener('click', () => openDrawer('quests', 'crates'));
document.getElementById('rail-btn-boost')?.addEventListener('click', () => {
  if (!engine.activateHappyHour()) {
    showToast(
      engine.boostTimer > 0
        ? `✨ Happy Hour active (${Math.ceil(engine.boostTimer)}s left)!`
        : `⚡ Serve dishes & harvest to charge Happy Hour (${Math.floor(engine.boostCharge)}%)!`
    );
  }
  updateHud();
});
document.getElementById('rail-btn-farm')?.addEventListener('click', () => {
  switchScene(engine.activeScene === 'bistro' ? 'meadow' : 'bistro');
});
document.getElementById('rail-btn-wok')?.addEventListener('click', () => openWokModal());
document.getElementById('rail-btn-menu')?.addEventListener('click', () => openDrawer('quests', 'menu'));
document.getElementById('rail-btn-camera')?.addEventListener('click', () => {
  audio.playTab();
  if (engine.activeScene === 'bistro') {
    terraceViewFocused = !terraceViewFocused;
    renderer.scrollToWorldY(terraceViewFocused ? 175 : 740);
  } else {
    terraceViewFocused = !terraceViewFocused;
    renderer.scrollToWorldY(terraceViewFocused ? 560 : 180);
  }
  updateHud();
});

document.getElementById('btn-growth-expand')?.addEventListener('click', () => {
  const g = engine.getBistroGrowthProgress();
  if (engine.canPrestige() && g.percent >= 100) {
    openDrawer('album', 'seasons');
  } else {
    openDrawer('upgrades', 'stations');
  }
});

// --- Pointer, Smooth Camera Panning, Wheel Zoom & Swipe Gardening Controls ---
let isDragging = false;
let dragMode = 'tap'; // 'tap' | 'pan' | 'farm_swipe'
let dragStartX = 0;
let dragStartY = 0;
let dragLastY = 0;
let dragPlotIntent = 'auto';
const touchedPlotsThisDrag = new Set();

function handleWorldInteraction(clientX, clientY, isDragMove = false) {
  audio.startBgmIfAllowed();
  const { x, y } = renderer.screenToWorld(clientX, clientY);
  const hit = renderer.hitTest(x, y);
  if (!hit) return;

  if (!isDragMove && hit.kind === 'balloon') {
    engine.tapBalloon();
    updateHud();
    return;
  }

  if (engine.activeScene === 'meadow') {
    if (hit.kind === 'plot') {
      if (isDragMove && touchedPlotsThisDrag.has(hit.plotId)) return;
      if (!isDragMove) {
        dragPlotIntent = engine.getPlotAction(hit.plotId) || 'auto';
      }
      touchedPlotsThisDrag.add(hit.plotId);
      engine.interactPlot(hit.plotId, { preferAction: isDragMove ? dragPlotIntent : 'auto' });
      updateHud();
      return;
    }
    if (isDragMove) return;
    if (hit.kind === 'weather') {
      engine.tapWeatherCloud();
    } else if (hit.kind === 'compost') {
      const res = engine.useCompost();
      if (!res.ready) {
        showToast(`⏳ Organic Compost mixing (${res.remaining}s)...`);
      } else if (res.skipped) {
        showToast('✨ All unlocked plots are already ripe & golden!');
      }
    } else if (hit.kind === 'well') {
      const n = engine.waterAllPlots();
      showToast(n > 0 ? `💧 Watered ${n} cozy crops!` : '💧 All crops are already watered!');
    } else if (hit.kind === 'basket') {
      const n = engine.harvestAllReady();
      showToast(n > 0 ? `🧺 Harvested ${n} fresh crops!` : '🌱 Crops are still growing!');
    } else if (hit.kind === 'stump') {
      const nextSeed = engine.cycleSelectedSeed();
      audio.playTab();
      renderSeedRow();
      showToast(`🌱 Switched seed pouch to ${CROPS[nextSeed].emoji} ${CROPS[nextSeed].name}!`);
    } else if (hit.kind === 'buddy') {
      engine.tapSproutBuddy(hit.helperId);
    } else if (hit.kind === 'locked_bed') {
      openDrawer('upgrades', 'stations');
    }
    updateHud();
    return;
  }

  // Bistro scene tap interactions
  if (isDragMove) return;
  if (hit.kind === 'tip_jar' || hit.kind === 'pos_register') {
    const collected = engine.collectTipJar();
    if (collected === 0) {
      audio.playTab();
      showToast('🍯 Happy cat guests drop tips into the POS & Honey-Paw Tip Jar!');
    }
  } else if (hit.kind === 'order_phone') {
    audio.playTab();
    const rider = engine.spawnDeliveryRider();
    if (rider) {
      showToast('📞 Ring! A Scooter Delivery Rider just pulled up outside!');
      terraceViewFocused = true;
      renderer.scrollToWorldY(175);
    } else {
      showToast('🛵 Both Delivery Scooter lanes are already bustling outside!');
    }
  } else if (hit.kind === 'boost_mascot') {
    if (!engine.activateHappyHour()) {
      audio.playMeow();
      const pct = engine.getActiveBoostPercent();
      showToast(
        engine.boostTimer > 0
          ? `✨ Happy Hour Active! Total Coin Boost: +${pct}% (${Math.ceil(engine.boostTimer)}s left)`
          : `🍔 Total Bistro Boost: +${pct}% • Happy Hour ${Math.floor(engine.boostCharge)}% charged!`
      );
    }
  } else if (hit.kind === 'station_upgrade') {
    openStationPopover(hit.stationId);
  } else if (hit.kind === 'station') {
    const st = engine.stations.find((s) => s.id === hit.stationId);
    if (!st || !st.unlocked || !st.activeOrderId) {
      openStationPopover(hit.stationId);
    } else {
      engine.tapCookingStation(hit.stationId);
    }
  } else if (hit.kind === 'locked_terrace') {
    const cost = engine.getTerraceUnlockCost();
    if (cost !== null && engine.coins >= cost) {
      engine.unlockTerrace();
    } else {
      openDrawer('upgrades', 'stations');
      showToast(`🌿 Save 🪙 ${formatNumber(cost)} to expand the Outdoor Wooden Terrace!`);
    }
  } else if (hit.kind === 'customer') {
    engine.tapCustomer(hit.customerId);
  } else if (hit.kind === 'locked_table') {
    openDrawer('upgrades', 'stations');
  }
  updateHud();
}

canvas.addEventListener('pointerdown', (e) => {
  closePopovers();
  isDragging = true;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragLastY = e.clientY;
  dragPlotIntent = 'auto';
  touchedPlotsThisDrag.clear();
  canvas.setPointerCapture?.(e.pointerId);

  const { x, y } = renderer.screenToWorld(e.clientX, e.clientY);
  const hit = renderer.hitTest(x, y);
  if (engine.activeScene === 'meadow' && hit?.kind === 'plot') {
    dragMode = 'farm_swipe';
    handleWorldInteraction(e.clientX, e.clientY, false);
  } else {
    dragMode = 'tap';
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  if (dragMode === 'farm_swipe') {
    handleWorldInteraction(e.clientX, e.clientY, true);
    return;
  }
  const dyTotal = e.clientY - dragStartY;
  const dxTotal = e.clientX - dragStartX;
  if (dragMode === 'tap' && Math.hypot(dxTotal, dyTotal) > 8) {
    dragMode = 'pan';
  }
  if (dragMode === 'pan') {
    const deltaY = e.clientY - dragLastY;
    renderer.panBy(deltaY);
  }
  dragLastY = e.clientY;
});

const endDrag = (e) => {
  if (!isDragging) return;
  const wasTap = dragMode === 'tap';
  isDragging = false;
  dragMode = 'tap';
  dragPlotIntent = 'auto';
  touchedPlotsThisDrag.clear();
  if (wasTap && e?.clientX !== undefined) {
    handleWorldInteraction(e.clientX, e.clientY, false);
  }
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', () => {
  isDragging = false;
  dragMode = 'tap';
  dragPlotIntent = 'auto';
  touchedPlotsThisDrag.clear();
});

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      renderer.zoomBy(e.deltaY > 0 ? -0.08 : 0.08);
    } else {
      renderer.panBy(-e.deltaY * 0.75);
    }
  },
  { passive: false }
);

// --- Adaptive Navigation, Scene Switching & Persistent Desktop Command Deck ---
function syncActiveNavHighlight() {
  const activeMobileTab = openSheet || engine.activeScene;
  for (const id of ['bistro', 'meadow', 'upgrades', 'quests', 'album']) {
    const btn = document.getElementById(`nav-${id}`);
    if (btn) btn.classList.toggle('active', activeMobileTab === id);
  }

  // Desktop header scene switcher
  document.getElementById('desk-nav-bistro')?.classList.toggle('active', engine.activeScene === 'bistro');
  document.getElementById('desk-nav-meadow')?.classList.toggle('active', engine.activeScene === 'meadow');

  // Desktop Command Deck tabs
  const activeDeck = getEffectiveSheet() || desktopSheet;
  for (const id of ['upgrades', 'quests', 'album', 'guide']) {
    document.getElementById(`deck-tab-${id}`)?.classList.toggle('active', activeDeck === id);
  }
}

function syncSceneBadge() {
  const season = engine.getCurrentSeason();
  const badge = document.getElementById('scene-badge');
  if (badge) {
    badge.textContent =
      engine.activeScene === 'bistro'
        ? `${season.icon} Whisker Bistro`
        : `${season.icon} Sprout Meadow`;
  }
  const bistroLbl = document.getElementById('scene-badge-bistro');
  const meadowLbl = document.getElementById('scene-badge-meadow');
  if (bistroLbl) bistroLbl.textContent = `${season.icon} Whisker Bistro`;
  if (meadowLbl) meadowLbl.textContent = `${season.icon} Sprout Meadow`;
}

function switchScene(scene) {
  audio.startBgmIfAllowed();
  engine.activeScene = scene;
  terraceViewFocused = false;
  closePopovers();
  if (!isDesktopLayout()) {
    closeDrawer();
  }
  audio.playTab();
  syncSceneBadge();
  document.getElementById('bistro-dock')?.classList.toggle('hidden', scene !== 'bistro');
  document.getElementById('meadow-dock')?.classList.toggle('hidden', scene !== 'meadow');
  syncActiveNavHighlight();
  renderer.resize();
  renderer.focusOnScene(scene);
  renderSeedRow();
  updateHud();
}

function openDrawer(sheetName, subTab = null) {
  audio.startBgmIfAllowed();
  closePopovers();

  // Route Wok requests directly to the dedicated centered Wok Toss Modal
  if (sheetName === 'quests' && subTab === 'wok') {
    openWokModal();
    return;
  }

  if (isDesktopLayout()) {
    desktopSheet = sheetName;
    openSheet = sheetName;
    if (sheetName === 'upgrades' && subTab) upgradeSubTab = subTab;
    if (sheetName === 'quests' && subTab) questSubTab = subTab;
    if (sheetName === 'album' && subTab) albumSubTab = subTab;
    pendingResetConfirm = false;
    clearTimeout(resetConfirmTimer);
    audio.playTab();
    syncActiveNavHighlight();
    renderSheet();
    return;
  }

  if (openSheet === sheetName && subTab === null) {
    closeDrawer();
    audio.playTab();
    return;
  }
  openSheet = sheetName;
  desktopSheet = sheetName;
  if (sheetName === 'upgrades' && subTab) upgradeSubTab = subTab;
  if (sheetName === 'quests' && subTab) questSubTab = subTab;
  if (sheetName === 'album' && subTab) albumSubTab = subTab;
  pendingResetConfirm = false;
  clearTimeout(resetConfirmTimer);
  audio.playTab();
  document.getElementById('sheet-backdrop')?.classList.remove('hidden');
  document.getElementById('drawer-sheet')?.classList.remove('hidden');
  syncActiveNavHighlight();
  renderSheet();
}

function closeDrawer() {
  pendingResetConfirm = false;
  clearTimeout(resetConfirmTimer);
  if (isDesktopLayout()) {
    // Keep desktop Command Deck open cleanly
    openSheet = desktopSheet;
    document.getElementById('sheet-backdrop')?.classList.add('hidden');
    syncActiveNavHighlight();
    return;
  }
  openSheet = null;
  document.getElementById('sheet-backdrop')?.classList.add('hidden');
  document.getElementById('drawer-sheet')?.classList.add('hidden');
  syncActiveNavHighlight();
}

// --- Dedicated Centered Wok Toss Mini-Game Modal ---
function openWokModal() {
  audio.startBgmIfAllowed();
  closePopovers();
  wokModalOpen = true;
  audio.playTab();
  document.getElementById('wok-modal')?.classList.remove('hidden');
  renderWokModal();
}

function closeWokModal() {
  wokModalOpen = false;
  document.getElementById('wok-modal')?.classList.add('hidden');
}

function renderWokModal() {
  const container = document.getElementById('wok-modal-body');
  if (!container) return;
  container.innerHTML = '';

  const card = document.createElement('div');
  card.className = 'wok-card';

  if (engine.wokCooldown > 0) {
    card.innerHTML = `
      <div class="card-title">🍳 Chef's Sizzling Wok Resting</div>
      <div class="card-sub" id="wok-cooldown-label">Ready again in ${Math.ceil(engine.wokCooldown)}s!${
        wokMini.lastResult
          ? ` Last Feast: ${wokMini.lastResult.hits}/3 Sweet-Spot Tosses (+${formatNumber(wokMini.lastResult.rewardCoins)} 🐾 +${wokMini.lastResult.rewardGems} 💎)`
          : ''
      }</div>
    `;
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'action-btn ghost';
    okBtn.textContent = 'Back to Bistro';
    okBtn.addEventListener('click', closeWokModal);
    card.appendChild(okBtn);
    container.appendChild(card);
    return;
  }

  const pipsHtml = [0, 1, 2]
    .map((idx) => {
      const done = idx < wokMini.round;
      const hit = wokMini.roundHits[idx];
      const active = idx === wokMini.round;
      const cls = done ? (hit ? 'wok-pip hit' : 'wok-pip') : active ? 'wok-pip active' : 'wok-pip';
      const label = done ? (hit ? '★' : '•') : String(idx + 1);
      return `<span class="${cls}">${label}</span>`;
    })
    .join('');

  card.innerHTML = `
    <div class="wok-rounds-row">${pipsHtml}</div>
    <div class="card-sub">Tap <strong>TOSS THE WOK!</strong> when the slider glides into the golden-sage sweet zone!</div>
    <div class="wok-meter">
      <div class="wok-sweet-zone"></div>
      <div class="wok-cursor" id="wok-cursor" style="left: ${Math.round(wokMini.pos * 100)}%"></div>
    </div>
    <div class="card-sub" id="wok-score-sub">✨ Sweet-Spot Hits: <strong>${wokMini.hits}</strong> / 3</div>
  `;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'action-btn wok-toss-btn';
  btn.id = 'btn-wok-action';
  btn.textContent = `🔥 TOSS THE WOK! (${wokMini.round + 1}/3)`;
  btn.addEventListener('click', () => {
    const inSweetZone = wokMini.pos >= 0.31 && wokMini.pos <= 0.69;
    if (inSweetZone) {
      wokMini.hits += 1;
      wokMini.roundHits.push(true);
      audio.playGolden();
    } else {
      wokMini.roundHits.push(false);
      audio.playSizzle();
    }
    wokMini.round += 1;
    wokMini.speed = 1.05 + wokMini.round * 0.28;

    if (wokMini.round >= 3) {
      const res = engine.completeWokMiniGame(wokMini.hits);
      wokMini.lastResult = res;
      wokMini.round = 0;
      wokMini.hits = 0;
      wokMini.roundHits = [];
      wokMini.speed = 1.05;
    }
    updateHud();
    renderWokModal();
  });
  card.appendChild(btn);
  container.appendChild(card);
}

// Wire Navigation & Modal Buttons
document.getElementById('nav-bistro')?.addEventListener('click', () => switchScene('bistro'));
document.getElementById('nav-meadow')?.addEventListener('click', () => switchScene('meadow'));
document.getElementById('desk-nav-bistro')?.addEventListener('click', () => switchScene('bistro'));
document.getElementById('desk-nav-meadow')?.addEventListener('click', () => switchScene('meadow'));

document.getElementById('nav-upgrades')?.addEventListener('click', () => openDrawer('upgrades'));
document.getElementById('nav-quests')?.addEventListener('click', () => openDrawer('quests'));
document.getElementById('nav-album')?.addEventListener('click', () => openDrawer('album'));

for (const id of ['upgrades', 'quests', 'album', 'guide']) {
  document.getElementById(`deck-tab-${id}`)?.addEventListener('click', () => openDrawer(id));
}

document.getElementById('btn-truck')?.addEventListener('click', () => openDrawer('quests', 'crates'));
document.getElementById('btn-wok')?.addEventListener('click', () => openWokModal());
document.getElementById('btn-menu-quick')?.addEventListener('click', () => openDrawer('quests', 'menu'));
document.getElementById('btn-guide')?.addEventListener('click', () => openDrawer('guide'));
document.getElementById('btn-sheet-close')?.addEventListener('click', closeDrawer);
document.getElementById('sheet-backdrop')?.addEventListener('click', closeDrawer);
document.getElementById('btn-wok-close')?.addEventListener('click', closeWokModal);
document.getElementById('wok-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'wok-modal') closeWokModal();
});

DESKTOP_MQ.addEventListener?.('change', () => {
  if (isDesktopLayout()) {
    openSheet = openSheet || desktopSheet;
    document.getElementById('sheet-backdrop')?.classList.add('hidden');
    renderSheet();
  } else {
    openSheet = null;
    document.getElementById('sheet-backdrop')?.classList.add('hidden');
    document.getElementById('drawer-sheet')?.classList.add('hidden');
  }
  syncActiveNavHighlight();
  renderer.resize();
});

document.getElementById('btn-welcome-collect')?.addEventListener('click', () => {
  audio.startBgmIfAllowed();
  audio.playCoins();
  burstSparkles();
  engine.collectWelcomeBack();
  document.getElementById('welcome-modal')?.classList.add('hidden');
  updateHud();
  saveGame();
});

document.getElementById('btn-next-goal')?.addEventListener('click', () => {
  const goal = engine.getNextGoal();
  if (goal.action === 'boost') {
    engine.activateHappyHour();
    updateHud();
  } else if (goal.action === 'drawer') {
    openDrawer(goal.sheet, goal.subTab || null);
  } else if (goal.action === 'scene') {
    switchScene(goal.scene);
  }
});

function syncAmbianceButton() {
  const mode = AMBIANCE_MODES.find((m) => m.id === engine.ambiance) || AMBIANCE_MODES[0];
  document.body.dataset.ambiance = mode.id;
  const btn = document.getElementById('btn-ambiance');
  if (btn) {
    btn.textContent = mode.icon;
    btn.title = `Lighting: ${mode.label} (tap to change)`;
  }
}

document.getElementById('btn-ambiance')?.addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const next = engine.cycleAmbiance();
  audio.playTab();
  syncAmbianceButton();
  const mode = AMBIANCE_MODES.find((m) => m.id === next);
  showToast(`${mode.icon} Switched to ${mode.label} ambiance!`);
  saveGame();
});

document.getElementById('btn-sound')?.addEventListener('click', (e) => {
  const mode = audio.cycleMode();
  const icons = { all: '🎵', sfx: '🔊', mute: '🔇' };
  const labels = { all: '🎵 Kalimba Music + Cozy SFX', sfx: '🔊 Cozy SFX Only', mute: '🔇 Sound Muted' };
  e.currentTarget.textContent = icons[mode];
  showToast(labels[mode]);
});

document.getElementById('btn-boost')?.addEventListener('click', () => {
  audio.startBgmIfAllowed();
  if (engine.activateHappyHour()) {
    updateHud();
  } else if (engine.boostTimer > 0) {
    showToast(`✨ Happy Hour: ${Math.ceil(engine.boostTimer)}s left!`);
  } else {
    showToast('Cook, quest & harvest to charge x2 Happy Hour! ✨');
  }
});

document.getElementById('btn-plant-all')?.addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const n = engine.plantAllEmpty();
  showToast(n > 0 ? `🌱 Planted ${n} ${CROPS[engine.selectedSeed].shortName}s!` : '🌱 All unlocked plots are planted!');
  updateHud();
});

document.getElementById('btn-water-all')?.addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const n = engine.waterAllPlots();
  showToast(n > 0 ? `💧 Watered ${n} growing plots!` : '💧 All crops are already cozy & damp!');
  updateHud();
});

document.getElementById('btn-harvest-all')?.addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const n = engine.harvestAllReady();
  showToast(n > 0 ? `🧺 Harvested ${n} organic veggies!` : '🌱 Wait a moment for crops to ripen!');
  updateHud();
});

// --- Seed Selector (Single-Row Active Pill + Popover) & Cached Pantry ---
function renderSeedRow() {
  const activeCrop = CROPS[engine.selectedSeed] || CROPS.carrot;
  const activeEmoji = document.getElementById('active-seed-emoji');
  const activeName = document.getElementById('active-seed-name');
  if (activeEmoji) activeEmoji.textContent = activeCrop.emoji;
  if (activeName) activeName.textContent = activeCrop.shortName;

  const row = document.getElementById('seed-row');
  if (!row) return;
  row.innerHTML = '';
  for (const cid of CROP_ORDER) {
    const crop = CROPS[cid];
    const unlocked = crop.unlockLevel <= engine.level;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `seed-btn${engine.selectedSeed === cid ? ' selected' : ''}${!unlocked ? ' locked' : ''}`;
    btn.innerHTML = unlocked
      ? `<span class="seed-emoji">${crop.emoji}</span><span>${crop.shortName}</span>`
      : `<span class="seed-emoji">🔒</span><span>Lv.${crop.unlockLevel}</span>`;
    btn.disabled = !unlocked;
    btn.addEventListener('click', () => {
      engine.selectSeed(cid);
      audio.playTab();
      renderSeedRow();
      closePopovers();
    });
    row.appendChild(btn);
  }
}

function renderPantryStrip() {
  const unlocked = engine.getUnlockedCrops();
  const key = unlocked.map((cid) => `${cid}:${engine.pantry[cid] || 0}`).join('|');
  if (key === lastPantryKey) return;
  lastPantryKey = key;

  let total = 0;
  const html = unlocked
    .map((cid) => {
      const crop = CROPS[cid];
      const qty = engine.pantry[cid] || 0;
      total += qty;
      return `<span class="pantry-chip${qty === 0 ? ' low' : ''}" title="${crop.name}">${crop.emoji} ${qty}</span>`;
    })
    .join('');

  const mobileStrip = document.getElementById('pantry-strip');
  const desktopStrip = document.getElementById('pantry-strip-desktop');
  const summary = document.getElementById('pantry-summary-text');
  if (mobileStrip) mobileStrip.innerHTML = html;
  if (desktopStrip) desktopStrip.innerHTML = html;
  if (summary) summary.textContent = String(total);
}

function hasAffordableUpgrade() {
  if (
    engine.stations.some((s) => {
      const c = engine.getStationUpgradeCost(s.id);
      return c !== null && engine.coins >= c;
    })
  ) {
    return true;
  }
  const terraceCost = engine.getTerraceUnlockCost();
  if (terraceCost !== null && engine.coins >= terraceCost) return true;
  const bedCost = engine.getNextBedCost();
  if (bedCost !== null && engine.coins >= bedCost) return true;
  const tblCost = engine.getNextTableCost();
  if (tblCost !== null && engine.coins >= tblCost) return true;
  for (const hid of Object.keys(HELPER_UPGRADES)) {
    const hc = engine.getHelperCost(hid);
    if (hc !== null && engine.coins >= hc) return true;
  }
  if (DECOR_ITEMS.some((d) => !engine.unlockedDecor.includes(d.id) && engine.coins >= d.costCoins)) return true;
  return false;
}

function computeSheetSignature() {
  const readyQ = engine.getClaimableQuestCount();
  const readyC = engine.crateOrders.filter((c) => engine.canFulfillCrate(c.id)).length;
  const albumClaims = engine.getClaimableAlbumCount();
  return [
    getEffectiveSheet(),
    upgradeSubTab,
    questSubTab,
    albumSubTab,
    selectedPostcardCatId || '',
    Math.floor(engine.coins),
    Math.floor(engine.gems),
    engine.acorns,
    engine.level,
    engine.terraceUnlocked ? 1 : 0,
    readyQ,
    readyC,
    albumClaims,
    engine.unlockedDecor.length,
    engine.featuredMenu.join(','),
  ].join(':');
}

function syncBadge(id, countOrBool) {
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof countOrBool === 'boolean') {
    el.classList.toggle('hidden', !countOrBool);
  } else {
    el.textContent = String(countOrBool);
    el.classList.toggle('hidden', countOrBool === 0);
  }
}

function updateHud() {
  if (engine.coins > lastKnownCoins) triggerPillPop('hud-coins-pill');
  if (engine.gems > lastKnownGems) triggerPillPop('hud-gems-pill');
  if (engine.acorns > lastKnownAcorns) triggerPillPop('hud-acorns-pill');
  lastKnownCoins = engine.coins;
  lastKnownGems = engine.gems;
  lastKnownAcorns = engine.acorns;

  document.getElementById('hud-coins').textContent = formatNumber(Math.round(displayedCoins));
  document.getElementById('hud-gems').textContent = formatNumber(engine.gems);
  document.getElementById('hud-level').textContent = `Lv.${engine.level}`;

  const acornsPill = document.getElementById('hud-acorns-pill');
  const showAcorns = engine.acorns > 0 || engine.prestigeCount > 0;
  acornsPill.classList.toggle('hidden', !showAcorns);
  if (showAcorns) {
    document.getElementById('hud-acorns').textContent = formatNumber(engine.acorns);
  }

  syncSceneBadge();

  const needed = xpForLevel(engine.level);
  const pct = Math.min(100, Math.round((engine.xp / needed) * 100));
  const xpFill = document.getElementById('xp-fill');
  if (xpFill) xpFill.style.width = `${pct}%`;
  const xpLabel = document.getElementById('xp-label');
  if (xpLabel) xpLabel.textContent = `Lv.${engine.level} • ${engine.xp} / ${needed} XP`;
  const guideBtn = document.getElementById('btn-guide');
  if (guideBtn) guideBtn.title = `Bistro Lv.${engine.level} (${engine.xp}/${needed} XP) — Tap for Guide & Stats`;

  // Next Goal pill
  const goal = engine.getNextGoal();
  const gKey = `${goal.icon}:${goal.text}`;
  if (gKey !== lastGoalKey) {
    lastGoalKey = gKey;
    document.getElementById('goal-icon').textContent = goal.icon;
    document.getElementById('goal-text').textContent = goal.text;
  }

  // Action bar + Right Rail: Wok Toss button state
  const wokBtn = document.getElementById('btn-wok');
  const wokTag = document.getElementById('wok-tag');
  const railWokSub = document.getElementById('rail-wok-sub');
  if (engine.wokCooldown > 0) {
    wokBtn.classList.add('cooldown');
    const txt = `${Math.ceil(engine.wokCooldown)}s`;
    wokTag.textContent = txt;
    if (railWokSub) railWokSub.textContent = txt;
  } else {
    wokBtn.classList.remove('cooldown');
    wokTag.textContent = 'Wok!';
    if (railWokSub) railWokSub.textContent = 'Wok';
  }

  // Action bar + Left Rail: Happy Hour x2 button state
  const boostBtn = document.getElementById('btn-boost');
  const boostLabel = document.getElementById('boost-label');
  const boostSub = document.getElementById('boost-sub');
  const railBoostBtn = document.getElementById('rail-btn-boost');
  const railBoostSub = document.getElementById('rail-boost-sub');
  if (engine.boostTimer > 0) {
    boostBtn.classList.remove('ready');
    boostBtn.classList.add('active');
    boostLabel.textContent = 'x2!';
    const tStr = `${Math.ceil(engine.boostTimer)}s`;
    boostSub.textContent = tStr;
    if (railBoostBtn) {
      railBoostBtn.classList.remove('ready');
      railBoostBtn.classList.add('active');
    }
    if (railBoostSub) railBoostSub.textContent = tStr;
  } else if (engine.boostCharge >= 100) {
    boostBtn.classList.add('ready');
    boostBtn.classList.remove('active');
    boostLabel.textContent = 'x2!';
    boostSub.textContent = 'GO!';
    if (railBoostBtn) {
      railBoostBtn.classList.add('ready');
      railBoostBtn.classList.remove('active');
    }
    if (railBoostSub) railBoostSub.textContent = 'GO!';
  } else {
    boostBtn.classList.remove('ready', 'active');
    boostLabel.textContent = 'x2';
    const pctStr = `${Math.floor(engine.boostCharge)}%`;
    boostSub.textContent = pctStr;
    if (railBoostBtn) railBoostBtn.classList.remove('ready', 'active');
    if (railBoostSub) railBoostSub.textContent = pctStr;
  }

  // Right Rail: Farm/Bistro switcher & Camera Terrace jump labels
  const railFarmIcon = document.getElementById('rail-farm-icon');
  const railFarmLabel = document.getElementById('rail-farm-label');
  if (railFarmIcon && railFarmLabel) {
    railFarmIcon.textContent = engine.activeScene === 'bistro' ? '🌱' : '🍽️';
    railFarmLabel.textContent = engine.activeScene === 'bistro' ? 'Farm' : 'Bistro';
  }
  const railCamIcon = document.getElementById('rail-cam-icon');
  const railCamLabel = document.getElementById('rail-cam-label');
  if (railCamIcon && railCamLabel) {
    if (engine.activeScene === 'bistro') {
      railCamIcon.textContent = terraceViewFocused ? '🍽️' : '🌿';
      railCamLabel.textContent = terraceViewFocused ? 'Hall' : 'Terrace';
    } else {
      railCamIcon.textContent = terraceViewFocused ? '🏡' : '💧';
      railCamLabel.textContent = terraceViewFocused ? 'Top' : 'Well';
    }
  }

  // Bottom Bistro Growth Progress Bar
  const growth = engine.getBistroGrowthProgress();
  const growthLabel = document.getElementById('growth-bar-label');
  const growthNext = document.getElementById('growth-bar-next');
  const growthFill = document.getElementById('growth-bar-fill');
  const growthBtn = document.getElementById('btn-growth-expand');
  if (growthLabel) growthLabel.textContent = `Bistro Growth • ${growth.percent}%`;
  if (growthNext) growthNext.textContent = growth.nextStepText;
  if (growthFill) growthFill.style.width = `${growth.percent}%`;
  if (growthBtn) {
    growthBtn.textContent = growth.isReadyToExpand && engine.canPrestige() ? 'Season ✨' : 'Expand';
    growthBtn.classList.toggle('ready', growth.isReadyToExpand || hasAffordableUpgrade());
  }

  // Action bar: Menu Synergy chip state
  const syn = engine.getMenuSynergy();
  const menuBtn = document.getElementById('btn-menu-quick');
  const menuTag = document.getElementById('menu-tag');
  menuBtn.classList.toggle('has-synergy', syn.activeSynergies.length > 0);
  menuTag.textContent = syn.activeSynergies.length > 0 ? `Menu +${syn.activeSynergies.length}` : 'Menu';

  // Notification badges (Mobile + Desktop + Floating Rails)
  const ripe = engine.getReadyCropCount();
  syncBadge('meadow-ripe-dot', ripe);
  syncBadge('desk-meadow-ripe-dot', ripe);
  syncBadge('rail-meadow-dot', engine.activeScene === 'bistro' ? ripe : 0);

  const canUpg = hasAffordableUpgrade();
  syncBadge('upgrade-dot', canUpg);
  syncBadge('desk-upgrade-dot', canUpg);
  syncBadge('rail-upgrade-dot', canUpg);

  const readyCrates = engine.crateOrders.filter((c) => engine.canFulfillCrate(c.id)).length;
  const readyQuests = engine.getClaimableQuestCount();
  const totalTasksReady = readyQuests + readyCrates;

  syncBadge('quests-dot', totalTasksReady);
  syncBadge('desk-quests-dot', totalTasksReady);
  syncBadge('truck-ready-badge', readyCrates);
  syncBadge('rail-quests-dot', readyQuests);
  syncBadge('rail-crates-dot', readyCrates);

  const albumClaims = engine.getClaimableAlbumCount() + (engine.canPrestige() ? 1 : 0);
  syncBadge('album-dot', albumClaims);
  syncBadge('desk-album-dot', albumClaims);
  syncBadge('rail-album-dot', albumClaims);

  renderPantryStrip();

  // Keep open Station Upgrade Popover button affordability synced live!
  if (activeStationPopoverId) {
    const stats = engine.getStationStats(activeStationPopoverId);
    const upgBtn = document.getElementById('btn-station-pop-upgrade');
    if (stats && upgBtn) {
      upgBtn.disabled = stats.isMax || !stats.canAfford;
    }
  }
}

// --- Mini Portrait Canvas Helpers for Sticker Album ---
function createPortraitCanvas(drawFn) {
  const wrap = document.createElement('div');
  wrap.className = 'portrait-badge';
  const c = document.createElement('canvas');
  c.width = 88;
  c.height = 88;
  c.style.width = '44px';
  c.style.height = '44px';
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawFn(ctx);
  wrap.appendChild(c);
  return wrap;
}

// --- Cozy Drawers & Desktop Command Deck ---
function renderSubTabs(tabs, activeId, onSelect) {
  const tabsEl = document.getElementById('sheet-tabs');
  tabsEl.innerHTML = '';
  tabsEl.classList.remove('hidden');
  for (const t of tabs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `subtab-btn${t.id === activeId ? ' active' : ''}`;
    b.textContent = t.label;
    b.addEventListener('click', () => {
      audio.playTab();
      onSelect(t.id);
    });
    tabsEl.appendChild(b);
  }
}

function renderSheet() {
  const activeSheet = getEffectiveSheet();
  if (!activeSheet) return;

  const titleEl = document.getElementById('sheet-title');
  const tabsEl = document.getElementById('sheet-tabs');
  const bodyEl = document.getElementById('sheet-body');
  const prevScroll = bodyEl.scrollTop;
  tabsEl.classList.add('hidden');
  tabsEl.innerHTML = '';
  bodyEl.innerHTML = '';

  lastSheetSignature = computeSheetSignature();

  const addSection = (label) => {
    const h = document.createElement('div');
    h.className = 'sheet-section-title';
    h.textContent = label;
    bodyEl.appendChild(h);
  };

  const addNote = (text) => {
    const n = document.createElement('div');
    n.className = 'sheet-intro-note';
    n.textContent = text;
    bodyEl.appendChild(n);
  };

  const addRow = ({ title, sub, btnText, btnClass = '', disabled, progressPct = null, onClick }) => {
    const row = document.createElement('div');
    row.className = 'card-row';
    const progressHtml =
      progressPct !== null
        ? `<div class="mini-progress"><div class="mini-progress-fill" style="width:${progressPct}%"></div></div>`
        : '';
    row.innerHTML = `<div class="card-info"><div class="card-title">${title}</div><div class="card-sub">${sub}</div>${progressHtml}</div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `action-btn${btnClass ? ` ${btnClass}` : ''}`;
    btn.textContent = btnText;
    btn.disabled = disabled;
    btn.addEventListener('click', () => {
      onClick();
      updateHud();
      renderSheet();
    });
    row.appendChild(btn);
    bodyEl.appendChild(row);
  };

  if (activeSheet === 'upgrades') {
    titleEl.textContent = 'Bistro, Helpers & Decor';
    renderSubTabs(
      [
        { id: 'stations', label: 'Stations' },
        { id: 'helpers', label: 'Helpers' },
        { id: 'decor', label: `Decor (${engine.unlockedDecor.length}/${DECOR_ITEMS.length})` },
      ],
      upgradeSubTab,
      (id) => {
        upgradeSubTab = id;
        renderSheet();
      }
    );

    if (upgradeSubTab === 'stations') {
      addSection('Cooking & Drink Stations (5 Total)');
      for (const st of engine.stations) {
        const stats = engine.getStationStats(st.id);
        const def = stats.def;
        const cost = stats.upgradeCost;
        const recNames = def.recipes.map((r) => RECIPES[r].name).join(' & ');
        const msTxt = stats.milestone.nextMilestone
          ? `Next milestone Lv.${stats.milestone.nextMilestone.level} (x${stats.milestone.nextMilestone.mult})`
          : `Max Milestone x${stats.milestone.activeMult}`;
        addRow({
          title: st.unlocked ? `${def.name} (Lv.${st.level})` : `🔒 Unlock ${def.name}`,
          sub: st.unlocked ? `🪙 ${formatNumber(stats.revenuePerServing)}/dish • ${msTxt} • ${recNames}` : `Adds ${recNames}`,
          btnText: stats.isMax ? 'MAX ⭐' : `🐾 ${formatNumber(cost)}`,
          disabled: stats.isMax || !stats.canAfford,
          progressPct: st.unlocked ? Math.round(stats.milestone.progress * 100) : 0,
          onClick: () => engine.upgradeOrUnlockStation(st.id),
        });
      }

      addSection('Expand Bistro, Terrace & Sprout Meadow');
      const terraceCost = engine.getTerraceUnlockCost();
      addRow({
        title: engine.terraceUnlocked ? '🌿 Outdoor Wooden Terrace (Open!)' : '🌿 Unlock Outdoor Wooden Terrace',
        sub: engine.terraceUnlocked
          ? '2 sunlit wooden outdoor tables (+6 seats) welcoming guests!'
          : 'Expand outside the archway with 2 wooden terrace tables (+6 seats)!',
        btnText: terraceCost !== null ? `🐾 ${formatNumber(terraceCost)}` : 'OPEN ✨',
        disabled: terraceCost === null || engine.coins < terraceCost,
        progressPct: engine.terraceUnlocked ? 100 : 0,
        onClick: () => engine.unlockTerrace(),
      });

      const tableCost = engine.getNextTableCost();
      addRow({
        title: `🪑 Indoor Dining Tables (${engine.tablesUnlocked}/6)`,
        sub: tableCost !== null ? 'Add another gingham table for more cat guests!' : 'All indoor dining tables placed!',
        btnText: tableCost !== null ? `🐾 ${formatNumber(tableCost)}` : 'MAX ✨',
        disabled: tableCost === null || engine.coins < tableCost,
        progressPct: Math.round((engine.tablesUnlocked / 6) * 100),
        onClick: () => engine.unlockNextTable(),
      });

      const bedCost = engine.getNextBedCost();
      addRow({
        title: `🌱 Meadow Soil Beds (${engine.bedsUnlocked}/9)`,
        sub: bedCost !== null ? 'Unlock 4 more organic garden plots in Sprout Meadow!' : 'All 9 cozy meadow beds (36 plots) unlocked!',
        btnText: bedCost !== null ? `🐾 ${formatNumber(bedCost)}` : 'MAX ✨',
        disabled: bedCost === null || engine.coins < bedCost,
        progressPct: Math.round((engine.bedsUnlocked / 9) * 100),
        onClick: () => engine.unlockNextBed(),
      });
    } else if (upgradeSubTab === 'helpers') {
      addSection('Tip Jar, Waiters & Sprout Buddies');
      for (const hid of Object.keys(HELPER_UPGRADES)) {
        const cfg = HELPER_UPGRADES[hid];
        const curLv = engine.getHelperLevel(hid);
        const cost = engine.getHelperCost(hid);
        addRow({
          title: `${cfg.name} (Lv.${curLv})`,
          sub: cfg.role,
          btnText: cost !== null ? `🐾 ${formatNumber(cost)}` : 'MAX ✨',
          disabled: cost === null || engine.coins < cost,
          progressPct: cfg.maxLevel ? Math.round((curLv / cfg.maxLevel) * 100) : null,
          onClick: () => engine.upgradeHelper(hid),
        });
      }
    } else {
      // Decor: 3-column Collectible Sticker Grid
      addNote('Every cozy prop appears live in your Bistro or Meadow and stays forever across Seasons!');
      const grid = document.createElement('div');
      grid.className = 'sticker-grid';
      for (const item of DECOR_ITEMS) {
        const owned = engine.unlockedDecor.includes(item.id);
        const sceneLbl = item.scene === 'bistro' ? 'Bistro' : 'Meadow';
        const card = document.createElement('div');
        card.className = `sticker-card${owned ? '' : engine.coins >= item.costCoins ? ' claimable' : ''}`;
        card.innerHTML = `
          <div class="portrait-badge">${item.emoji}</div>
          <div class="sticker-name">${item.name}</div>
          <div class="sticker-meta">${sceneLbl} • ${item.bonusText}</div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `action-btn${owned ? ' equipped' : ''}`;
        btn.textContent = owned ? 'Placed ✓' : `🐾 ${formatNumber(item.costCoins)}`;
        btn.disabled = owned || engine.coins < item.costCoins;
        btn.addEventListener('click', () => {
          engine.buyDecor(item.id);
          updateHud();
          renderSheet();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
      bodyEl.appendChild(grid);
    }

    bodyEl.scrollTop = prevScroll;
    return;
  }

  if (activeSheet === 'quests') {
    const readyQ = engine.getClaimableQuestCount();
    const readyC = engine.crateOrders.filter((c) => engine.canFulfillCrate(c.id)).length;
    titleEl.textContent = 'Quests, Crates & Menu';
    renderSubTabs(
      [
        { id: 'quests', label: `Quests${readyQ ? ` (${readyQ})` : ''}` },
        { id: 'crates', label: `Crates${readyC ? ` (${readyC})` : ''}` },
        { id: 'menu', label: 'Menu' },
      ],
      questSubTab,
      (id) => {
        questSubTab = id;
        renderSheet();
      }
    );

    if (questSubTab === 'quests') {
      addNote(`Completed ${engine.questsCompleted} cozy quests! Claim rewards to charge Happy Hour & earn Star Gems.`);

      for (const q of engine.quests) {
        const done = q.progress >= q.target;
        const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
        const row = document.createElement('div');
        row.className = 'card-row';
        row.innerHTML = `
          <div class="card-info">
            <div class="card-title">${q.icon} ${q.title}</div>
            <div class="card-sub">Progress: ${q.progress}/${q.target} • Reward: 🐾 ${formatNumber(q.rewardCoins)} + 💎 ${q.rewardGems}</div>
            <div class="mini-progress"><div class="mini-progress-fill" style="width:${pct}%"></div></div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'action-btn';
        btn.textContent = done ? 'Claim! 🎁' : `${q.progress}/${q.target}`;
        btn.disabled = !done;
        btn.addEventListener('click', () => {
          engine.claimQuest(q.id);
          updateHud();
        });
        row.appendChild(btn);
        bodyEl.appendChild(row);
      }
      bodyEl.scrollTop = prevScroll;
      return;
    }

    if (questSubTab === 'menu') {
      const syn = engine.getMenuSynergy();
      const banner = document.createElement('div');
      banner.className = 'synergy-banner';
      const synPills = syn.activeSynergies.length
        ? syn.activeSynergies.map((s) => `<span class="synergy-pill">${s.emoji} ${s.name}: ${s.desc}</span>`).join('')
        : '<span class="card-sub">Feature 2–3 unlocked dishes with matching flavor tags to activate Bistro Synergies!</span>';
      banner.innerHTML = `
        <div class="season-header">
          <div class="card-title">Today's Featured Menu (${syn.featuredIds.length}/3)</div>
          <button type="button" class="action-btn ghost" id="btn-auto-menu">✨ Auto-Best</button>
        </div>
        <div class="card-sub">Featured dishes earn <strong>+15%</strong> extra coins &amp; unlock flavor tag combos!</div>
        <div class="tag-row">${synPills}</div>
      `;
      bodyEl.appendChild(banner);
      banner.querySelector('#btn-auto-menu').addEventListener('click', () => {
        engine.autoOptimizeMenu();
        updateHud();
        showToast('✨ Auto-selected your strongest Menu Synergy!');
      });

      const avail = engine.getAvailableRecipes();
      for (const rec of avail) {
        const featured = engine.featuredMenu.includes(rec.id);
        const tagsHtml = (rec.tags || [])
          .map((t) => `<span class="flavor-tag">${FLAVOR_TAGS[t].emoji} ${FLAVOR_TAGS[t].name}</span>`)
          .join('');
        const row = document.createElement('div');
        row.className = 'card-row';
        row.innerHTML = `
          <div class="card-info">
            <div class="card-title">${rec.emoji} ${rec.name}</div>
            <div class="tag-row">${tagsHtml}</div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `action-btn${featured ? ' equipped' : ''}`;
        btn.textContent = featured ? 'Featured ★' : 'Feature';
        btn.addEventListener('click', () => {
          engine.toggleFeaturedRecipe(rec.id);
          updateHud();
        });
        row.appendChild(btn);
        bodyEl.appendChild(row);
      }
      bodyEl.scrollTop = prevScroll;
      return;
    }

    // Crates sub-tab
    addNote('Pack fresh Sprout Meadow veggies for neighbors! Tap 🔄 to swap any crate order.');
    for (const crate of engine.crateOrders) {
      const ready = engine.canFulfillCrate(crate.id);
      const row = document.createElement('div');
      row.className = 'card-row';

      const pillsHtml = crate.items
        .map((it) => {
          const crop = CROPS[it.cropId];
          const have = engine.pantry[it.cropId] || 0;
          const ok = have >= it.qty;
          return `<span class="crate-pill${ok ? ' done' : ''}">${crop.emoji} ${have}/${it.qty}</span>`;
        })
        .join('');

      row.innerHTML = `
        <div class="card-info">
          <div class="card-title">📦 ${crate.title}</div>
          <div class="card-sub">Reward: 🐾 ${formatNumber(crate.rewardCoins)} • 💎 ${crate.rewardGems}</div>
          <div class="crate-items">${pillsHtml}</div>
        </div>
      `;
      const stack = document.createElement('div');
      stack.className = 'btn-stack';

      const swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.className = 'action-btn ghost';
      swapBtn.title = 'Swap for a different neighbor order';
      swapBtn.textContent = '🔄';
      swapBtn.addEventListener('click', () => {
        engine.swapCrateOrder(crate.id);
        updateHud();
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'action-btn';
      btn.textContent = ready ? 'Send! 🚚' : 'Grow';
      btn.disabled = !ready;
      btn.addEventListener('click', () => {
        engine.fulfillCrate(crate.id);
        updateHud();
      });

      stack.appendChild(swapBtn);
      stack.appendChild(btn);
      row.appendChild(stack);
      bodyEl.appendChild(row);
    }
    bodyEl.scrollTop = prevScroll;
    return;
  }

  if (activeSheet === 'album') {
    titleEl.textContent = 'Album, Hats & Seasons';
    renderSubTabs(
      [
        { id: 'cats', label: 'Guests' },
        { id: 'recipes', label: 'Recipes' },
        { id: 'hats', label: 'Hats' },
        { id: 'seasons', label: engine.canPrestige() ? 'Seasons ✨' : 'Seasons' },
      ],
      albumSubTab,
      (id) => {
        albumSubTab = id;
        renderSheet();
      }
    );

    if (albumSubTab === 'cats') {
      const metCount = CAT_BREEDS.filter((b) => (engine.catVisits[b.id] || 0) > 0).length;
      addNote(`Friends Served: ${metCount}/${CAT_BREEDS.length} • Tap a friend to read their favorite dish & signed postcard!`);

      // Show selected cat's bio/postcard banner above the 3-column sticker grid
      const selectedBreed = CAT_BREEDS.find((b) => b.id === selectedPostcardCatId);
      if (selectedBreed) {
        const visits = engine.catVisits[selectedBreed.id] || 0;
        const fav = RECIPES[selectedBreed.favRecipe];
        const unlocked = visits >= selectedBreed.milestoneVisits;
        const banner = document.createElement('div');
        banner.className = 'postcard-banner';
        banner.innerHTML = unlocked
          ? `<div class="postcard-title">💌 ${selectedBreed.name} — ${selectedBreed.postcardTitle}</div><div>${selectedBreed.postcardNote}</div><div class="card-sub" style="margin-top:4px">💕 Loves ${fav.emoji} ${fav.name} • Served ${visits}x</div>`
          : `<div class="postcard-title">🐾 ${selectedBreed.name} • ${selectedBreed.title}</div><div>${selectedBreed.bio}</div><div class="card-sub" style="margin-top:4px">💕 Loves ${fav.emoji} ${fav.name} • Serve ${selectedBreed.milestoneVisits}x for postcard (${visits}/${selectedBreed.milestoneVisits})</div>`;
        bodyEl.appendChild(banner);
      }

      const grid = document.createElement('div');
      grid.className = 'sticker-grid';
      for (const breed of CAT_BREEDS) {
        const visits = engine.catVisits[breed.id] || 0;
        const claimed = engine.claimedCatMilestones[breed.id];
        const canClaim = visits >= breed.milestoneVisits && !claimed;
        const fav = RECIPES[breed.favRecipe];

        const card = document.createElement('div');
        card.className = `sticker-card${canClaim ? ' claimable' : visits === 0 ? ' locked-card' : ''}`;
        card.style.cursor = 'pointer';
        card.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          selectedPostcardCatId = selectedPostcardCatId === breed.id ? null : breed.id;
          audio.playTab();
          renderSheet();
        });

        card.appendChild(
          createPortraitCanvas((ctx) => {
            drawCat(ctx, { x: 22, y: 27, breedId: breed.id, scale: 0.92, happy: visits > 0 });
          })
        );

        const nameEl = document.createElement('div');
        nameEl.className = 'sticker-name';
        nameEl.textContent = breed.name;
        card.appendChild(nameEl);

        const metaEl = document.createElement('div');
        metaEl.className = 'sticker-meta';
        metaEl.textContent = `${fav.emoji} ${visits}x`;
        card.appendChild(metaEl);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `action-btn${claimed ? ' equipped' : ' gem'}`;
        btn.textContent = claimed
          ? 'Bestie ♥'
          : canClaim
            ? `+${breed.gemReward} 💎`
            : `${visits}/${breed.milestoneVisits}`;
        btn.disabled = !canClaim;
        btn.addEventListener('click', () => {
          engine.claimCatMilestone(breed.id);
          updateHud();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
      bodyEl.appendChild(grid);
      bodyEl.scrollTop = prevScroll;
      return;
    }

    if (albumSubTab === 'recipes') {
      addNote('Cook dishes to earn up to 3★ Mastery (+15% permanent dish value per star & +3 💎 bonus)!');
      const grid = document.createElement('div');
      grid.className = 'sticker-grid';

      for (const rid of RECIPE_ORDER) {
        const rec = RECIPES[rid];
        const served = engine.recipeServed[rid] || 0;
        const stars = getRecipeMasteryStars(served);
        const claimedStars = engine.claimedRecipeStars[rid] || 0;
        const canClaim = stars > claimedStars;
        const nextGoal = RECIPE_MASTERY_THRESHOLDS[stars] || RECIPE_MASTERY_THRESHOLDS[2];
        const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        const curPrice = engine.getDishPrice(rid, { isFarmFresh: true });

        const card = document.createElement('div');
        card.className = `sticker-card${canClaim ? ' claimable' : served === 0 ? ' locked-card' : ''}`;
        card.appendChild(
          createPortraitCanvas((ctx) => {
            drawDishIcon(ctx, rid, 22, 23, 1.35, stars >= 3);
          })
        );

        const nameEl = document.createElement('div');
        nameEl.className = 'sticker-name';
        nameEl.textContent = rec.name;
        card.appendChild(nameEl);

        const starsEl = document.createElement('div');
        starsEl.className = 'sticker-stars';
        starsEl.textContent = starText;
        card.appendChild(starsEl);

        const metaEl = document.createElement('div');
        metaEl.className = 'sticker-meta';
        metaEl.textContent = `🐾 ${formatNumber(curPrice)}`;
        card.appendChild(metaEl);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `action-btn${stars >= 3 && !canClaim ? ' equipped' : ' gem'}`;
        btn.textContent = canClaim
          ? `+${(stars - claimedStars) * 3} 💎`
          : stars >= 3
            ? 'Mastered ★'
            : `${served}/${nextGoal}`;
        btn.disabled = !canClaim;
        btn.addEventListener('click', () => {
          engine.claimRecipeMastery(rid);
          updateHud();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
      bodyEl.appendChild(grid);
      bodyEl.scrollTop = prevScroll;
      return;
    }

    if (albumSubTab === 'seasons') {
      const season = engine.getCurrentSeason();
      const pendingAcorns = engine.getPendingAcorns();
      const canPre = engine.canPrestige();

      const card = document.createElement('div');
      card.className = 'season-card';
      card.innerHTML = `
        <div class="season-header">
          <div class="card-title">${season.icon} ${season.name} (Season #${engine.prestigeCount + 1})</div>
          <span class="acorn-pill-inline">🌰 ${engine.acorns} Acorns</span>
        </div>
        <div class="card-sub"><strong>Active Seasonal Blessing:</strong> ${season.bonusText}</div>
        <div class="card-sub">Host a voluntary <strong>Seasonal Grand Opening</strong> at Bistro Lv.5+ to rotate seasons and earn permanent <strong>Golden Acorns</strong>.</div>
        <div class="card-sub"><strong>Always Kept:</strong> 💎 Gems, 👒 Hats, 🛋️ Decor, 📖 Guest Postcards, 🍲 Recipe Mastery &amp; 🌰 Perks!</div>
      `;
      const preBtn = document.createElement('button');
      preBtn.type = 'button';
      preBtn.className = 'action-btn prestige-btn';
      preBtn.textContent = canPre
        ? `🎉 Host Grand Opening (+${pendingAcorns} 🌰)`
        : `Reach Bistro Lv.5 to Host (Now Lv.${engine.level})`;
      preBtn.disabled = !canPre;
      preBtn.addEventListener('click', () => {
        engine.performSeasonalPrestige();
        updateHud();
        renderSheet();
      });
      card.appendChild(preBtn);
      bodyEl.appendChild(card);

      addSection('Permanent Golden Acorn Perks');
      for (const perk of PRESTIGE_PERKS) {
        const curLv = engine.prestigePerks[perk.id] || 0;
        const cost = engine.getPrestigePerkCost(perk.id);
        addRow({
          title: `${perk.emoji} ${perk.name} (Lv.${curLv}/${perk.maxLevel})`,
          sub: perk.desc,
          btnText: cost !== null ? `🌰 ${cost}` : 'MAX ✨',
          btnClass: cost === null ? 'equipped' : '',
          disabled: cost === null || engine.acorns < cost,
          progressPct: Math.round((curLv / perk.maxLevel) * 100),
          onClick: () => engine.buyPrestigePerk(perk.id),
        });
      }
      bodyEl.scrollTop = prevScroll;
      return;
    }

    // Hats Wardrobe: 3-column Collectible Sticker Grid
    addNote('Collect adorable hats for your Chef Cat — each hat grants a cozy bonus!');
    const grid = document.createElement('div');
    grid.className = 'sticker-grid';
    for (const hat of HATS) {
      const owned = engine.unlockedHats.includes(hat.id);
      const equipped = engine.equippedHat === hat.id;
      const card = document.createElement('div');
      card.className = `sticker-card${equipped ? ' claimable' : ''}`;
      card.appendChild(
        createPortraitCanvas((ctx) => {
          drawCat(ctx, { x: 22, y: 29, breedId: 'calico', scale: 0.86, hatId: hat.id, happy: equipped });
        })
      );

      const nameEl = document.createElement('div');
      nameEl.className = 'sticker-name';
      nameEl.textContent = hat.name;
      card.appendChild(nameEl);

      const metaEl = document.createElement('div');
      metaEl.className = 'sticker-meta';
      metaEl.textContent = hat.bonusText;
      card.appendChild(metaEl);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `action-btn${equipped ? ' equipped' : !owned ? ' gem' : ''}`;
      btn.textContent = equipped ? 'Wearing ✓' : owned ? 'Wear' : `💎 ${hat.costGems}`;
      btn.disabled = !owned && engine.gems < hat.costGems;
      btn.addEventListener('click', () => {
        engine.buyOrEquipHat(hat.id);
        updateHud();
        renderSheet();
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
    bodyEl.appendChild(grid);
    bodyEl.scrollTop = prevScroll;
    return;
  }

  if (activeSheet === 'guide') {
    const season = engine.getCurrentSeason();
    const needed = xpForLevel(engine.level);
    titleEl.textContent = 'Cozy Guide & Bistro Stats';
    const box = document.createElement('div');
    box.className = 'guide-box';
    box.innerHTML = `
      <p><strong>⭐ Progress:</strong> Bistro Lv.${engine.level} (${engine.xp} / ${needed} XP) • ${season.icon} ${season.name}</p>
      <p><strong>🔥 1. Cozy Flow &amp; VIP Cravings:</strong> Chain harvests, sizzles &amp; pets for up to <strong>3.0x Cozy Flow</strong>! Serve VIPs while their golden 👑 ring glows for a Bonus Chest.</p>
      <p><strong>🍽️ 2. Featured Menu Synergies:</strong> Pick 3 specials in <strong>Quests → Menu</strong> (or tap <strong>Auto-Best</strong>) to activate flavor tag multipliers!</p>
      <p><strong>🛋️ 3. Visible Decor &amp; Postcards:</strong> Buy props in <strong>Shop → Decor</strong> to place them live in your Bistro &amp; Meadow, and collect signed cat postcards in <strong>Album → Guests</strong>.</p>
      <p><strong>🌸 4. Seasonal Grand Opening:</strong> At Lv.5+, host a cozy prestige in <strong>Album → Seasons</strong> to earn permanent 🌰 Golden Acorns while keeping all Decor, Hats, Postcards &amp; Mastery!</p>
      <p><strong>Stats:</strong> 🍽️ ${engine.totalDishesServed} dishes • 🥕 ${engine.totalCropsHarvested} crops • ✨ ${engine.goldenDishesCooked} golden • 🛋️ ${engine.unlockedDecor.length}/${DECOR_ITEMS.length} decor</p>
    `;
    bodyEl.appendChild(box);

    // Safe 2-Tap Reset Confirmation
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = `action-btn${pendingResetConfirm ? ' confirm-danger' : ' gem'}`;
    resetBtn.textContent = pendingResetConfirm ? 'Tap Again to Confirm Fresh Save ⚠️' : 'Start Fresh Save';
    resetBtn.addEventListener('click', () => {
      if (!pendingResetConfirm) {
        pendingResetConfirm = true;
        resetBtn.className = 'action-btn confirm-danger';
        resetBtn.textContent = 'Tap Again to Confirm Fresh Save ⚠️';
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(() => {
          pendingResetConfirm = false;
          if (getEffectiveSheet() === 'guide') renderSheet();
        }, 4000);
        return;
      }
      pendingResetConfirm = false;
      clearTimeout(resetConfirmTimer);
      engine.reset();
      saveGame();
      syncAmbianceButton();
      renderSeedRow();
      updateHud();
      if (isDesktopLayout()) {
        renderSheet();
      } else {
        closeDrawer();
      }
      showToast('🌱 Started a fresh cozy bistro!');
    });
    bodyEl.appendChild(resetBtn);
  }
}

// --- Main 60fps Game Loop ---
let lastTs = performance.now();
let hudAccum = 0;
let saveAccum = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;

  engine.tick(dt);
  renderer.render(dt);

  // Smooth coin counter roll-up for cozy tactile feedback
  const coinDiff = engine.coins - displayedCoins;
  if (Math.abs(coinDiff) < 0.8) {
    displayedCoins = engine.coins;
  } else {
    displayedCoins += coinDiff * Math.min(1, dt * 12);
    const coinsEl = document.getElementById('hud-coins');
    if (coinsEl) coinsEl.textContent = formatNumber(Math.round(displayedCoins));
  }

  // Animate Wok Toss Mini-Game cursor smoothly if modal is open!
  if (wokModalOpen) {
    if (engine.wokCooldown <= 0) {
      if (document.getElementById('wok-cooldown-label')) {
        renderWokModal();
      }
      wokMini.pos += wokMini.dir * wokMini.speed * dt;
      if (wokMini.pos >= 0.95) {
        wokMini.pos = 0.95;
        wokMini.dir = -1;
      } else if (wokMini.pos <= 0.05) {
        wokMini.pos = 0.05;
        wokMini.dir = 1;
      }
      const cursorEl = document.getElementById('wok-cursor');
      if (cursorEl) cursorEl.style.left = `${(wokMini.pos * 100).toFixed(1)}%`;
    } else {
      const cdEl = document.getElementById('wok-cooldown-label');
      if (cdEl) {
        const secs = Math.ceil(engine.wokCooldown);
        cdEl.textContent = `Ready again in ${secs}s!${
          wokMini.lastResult
            ? ` Last Feast: ${wokMini.lastResult.hits}/3 Sweet-Spot Tosses (+${formatNumber(wokMini.lastResult.rewardCoins)} 🐾 +${wokMini.lastResult.rewardGems} 💎)`
            : ''
        }`;
      }
    }
  }

  hudAccum += dt;
  if (hudAccum >= 0.2) {
    hudAccum = 0;
    updateHud();

    // Live-refresh open drawers / desktop Command Deck when state changes
    if (getEffectiveSheet()) {
      const sig = computeSheetSignature();
      if (sig !== lastSheetSignature) {
        renderSheet();
      }
    }
  }

  saveAccum += dt;
  if (saveAccum >= 5) {
    saveAccum = 0;
    saveGame();
  }

  requestAnimationFrame(frame);
}

// Single visibilitychange handler: save, pause/resume audio, and reset frame delta on resume
document.addEventListener('visibilitychange', () => {
  audio.setTabHidden(document.hidden);
  if (document.hidden) {
    saveGame();
  } else {
    lastTs = performance.now();
  }
});

displayedCoins = engine.coins;
lastKnownCoins = engine.coins;
lastKnownGems = engine.gems;
lastKnownAcorns = engine.acorns;

syncAmbianceButton();
renderSeedRow();
renderer.focusOnScene('bistro');
updateHud();
if (isDesktopLayout()) {
  openSheet = desktopSheet;
  renderSheet();
}
syncActiveNavHighlight();

if (engine.pendingWelcomeBack) {
  showWelcomeBackModal();
}

requestAnimationFrame(frame);

// Expose for clean debugging & automated browser inspection
window.__whiskerSprout = {
  engine,
  renderer,
  audio,
  switchScene,
  openDrawer,
  closeDrawer,
  openStationPopover,
  closeStationPopover,
  openWokModal,
  closeWokModal,
  showWelcomeBackModal,
};
