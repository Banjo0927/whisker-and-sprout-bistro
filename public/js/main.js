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

const audio = new CozyAudio();
let openSheet = null; // null | 'upgrades' | 'quests' | 'album' | 'guide'
let upgradeSubTab = 'stations'; // 'stations' | 'helpers' | 'decor'
let questSubTab = 'quests'; // 'quests' | 'crates' | 'wok' | 'menu'
let albumSubTab = 'cats'; // 'cats' | 'recipes' | 'hats' | 'seasons'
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

function triggerPillPop(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.classList.remove('pill-pop');
  void el.offsetWidth;
  el.classList.add('pill-pop');
}

// Wok Toss Mini-Game interactive state
const wokMini = {
  pos: 0.5, // 0..1
  dir: 1,
  speed: 1.05,
  round: 0, // 0..3
  hits: 0,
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
        showToast(`👑 VIP Craving Bonus! +${formatNumber(evt.bonusCoins)} 🐾 & +${evt.gems} 💎!`);
        break;
      case 'recipeMasteryUp':
        audio.playQuest();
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
        showToast(`🎈 Gift Balloon! +${evt.coinReward} 🐾 +${evt.gemReward} 💎 +2 ${CROPS[evt.bonusCrop].emoji}`);
        break;
      case 'weatherMagic':
        audio.playGolden();
        showToast('🌈 Cozy Weather Magic! 2x Growth!');
        break;
      case 'happyHourStart':
        audio.playLevelUp();
        showToast('✨ Happy Hour Active! x2 Coins!');
        break;
      case 'questReady':
        audio.playQuest();
        showToast(`🎯 Quest Complete: ${evt.title}!`);
        break;
      case 'questClaimed':
        audio.playQuest();
        showToast(`🎁 Quest Reward! +${formatNumber(evt.rewardCoins)} 🐾 +${evt.rewardGems} 💎`);
        saveGame();
        if (openSheet) renderSheet();
        break;
      case 'albumClaimed':
        audio.playQuest();
        showToast(`📖 Sticker Reward Claimed! +${evt.gems} 💎`);
        saveGame();
        if (openSheet) renderSheet();
        break;
      case 'wokCompleted':
        audio.playLevelUp();
        showToast(`🍳 Wok Feast (${evt.hits}/3 Perfect)! +${formatNumber(evt.rewardCoins)} 🐾 +${evt.rewardGems} 💎`);
        saveGame();
        break;
      case 'levelUp':
        audio.playLevelUp();
        if (evt.gemsReward > 0) {
          showToast(`⭐ Bistro Level ${evt.level}! +${evt.gemsReward} 💎`);
        } else {
          showToast(`⭐ Bistro Level ${evt.level} Unlocked!`);
        }
        renderSeedRow();
        saveGame();
        if (openSheet) renderSheet();
        break;
      case 'decorUnlocked':
        audio.playLevelUp();
        showToast(`${evt.item.emoji} Placed ${evt.item.name}! (${evt.item.bonusText})`);
        saveGame();
        if (openSheet) renderSheet();
        break;
      case 'menuUpdated':
        audio.playTab();
        saveGame();
        if (openSheet) renderSheet();
        break;
      case 'seasonalPrestige':
        audio.playLevelUp();
        showToast(`${evt.season.icon} Welcome to ${evt.season.name}! +${evt.earnedAcorns} 🌰 Golden Acorns!`, 3600);
        renderSeedRow();
        saveGame();
        if (openSheet) renderSheet();
        break;
      case 'prestigePerkBought':
        audio.playUpgrade();
        showToast('🌰 Permanent Golden Acorn Perk Upgraded!');
        saveGame();
        if (openSheet) renderSheet();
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
          showToast(`🚚 Crate Sent! +${formatNumber(evt.rewardCoins)} 🐾 +${evt.rewardGems} 💎`);
        }
        saveGame();
        if (openSheet) renderSheet();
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
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveGame();
});

const canvas = document.getElementById('game-canvas');
const renderer = new GameRenderer(canvas, engine);
window.addEventListener('resize', () => renderer.resize());

// --- Pointer & Intent-Locked Swipe Gardening Controls ---
let isDragging = false;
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
  if (hit.kind === 'tip_jar') {
    const collected = engine.collectTipJar();
    if (collected === 0) {
      showToast('🍯 Happy cat guests will drop tips here as they dine!');
    }
  } else if (hit.kind === 'station') {
    const res = engine.tapCookingStation(hit.stationId);
    if (res?.action === 'locked') {
      openDrawer('upgrades', 'stations');
    }
  } else if (hit.kind === 'customer') {
    engine.tapCustomer(hit.customerId);
  } else if (hit.kind === 'locked_table') {
    openDrawer('upgrades', 'stations');
  }
  updateHud();
}

canvas.addEventListener('pointerdown', (e) => {
  isDragging = true;
  dragPlotIntent = 'auto';
  touchedPlotsThisDrag.clear();
  canvas.setPointerCapture?.(e.pointerId);
  handleWorldInteraction(e.clientX, e.clientY, false);
});

canvas.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  if (engine.activeScene === 'meadow') {
    handleWorldInteraction(e.clientX, e.clientY, true);
  }
});

const endDrag = () => {
  isDragging = false;
  dragPlotIntent = 'auto';
  touchedPlotsThisDrag.clear();
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// --- 1-Tap Scene Switching & Elevated Drawer Navigation ---
function syncActiveNavHighlight() {
  const activeTab = openSheet || engine.activeScene;
  for (const id of ['bistro', 'meadow', 'upgrades', 'quests', 'album']) {
    const btn = document.getElementById(`nav-${id}`);
    if (btn) btn.classList.toggle('active', activeTab === id);
  }
}

function syncSceneBadge() {
  const season = engine.getCurrentSeason();
  document.getElementById('scene-badge').textContent =
    engine.activeScene === 'bistro'
      ? `${season.icon} Whisker Bistro`
      : `${season.icon} Sprout Meadow`;
}

function switchScene(scene) {
  audio.startBgmIfAllowed();
  engine.activeScene = scene;
  closeDrawer();
  audio.playTab();
  syncSceneBadge();
  document.getElementById('meadow-dock').classList.toggle('hidden', scene !== 'meadow');
  syncActiveNavHighlight();
  renderer.resize();
  renderSeedRow();
  updateHud();
}

function openDrawer(sheetName, subTab = null) {
  audio.startBgmIfAllowed();
  if (openSheet === sheetName && subTab === null) {
    closeDrawer();
    audio.playTab();
    return;
  }
  openSheet = sheetName;
  if (sheetName === 'upgrades' && subTab) upgradeSubTab = subTab;
  if (sheetName === 'quests' && subTab) questSubTab = subTab;
  if (sheetName === 'album' && subTab) albumSubTab = subTab;
  pendingResetConfirm = false;
  clearTimeout(resetConfirmTimer);
  audio.playTab();
  document.getElementById('sheet-backdrop').classList.remove('hidden');
  document.getElementById('drawer-sheet').classList.remove('hidden');
  syncActiveNavHighlight();
  renderSheet();
}

function closeDrawer() {
  openSheet = null;
  pendingResetConfirm = false;
  clearTimeout(resetConfirmTimer);
  document.getElementById('sheet-backdrop').classList.add('hidden');
  document.getElementById('drawer-sheet').classList.add('hidden');
  syncActiveNavHighlight();
}

document.getElementById('nav-bistro').addEventListener('click', () => switchScene('bistro'));
document.getElementById('nav-meadow').addEventListener('click', () => switchScene('meadow'));
document.getElementById('nav-upgrades').addEventListener('click', () => openDrawer('upgrades'));
document.getElementById('nav-quests').addEventListener('click', () => openDrawer('quests'));
document.getElementById('nav-album').addEventListener('click', () => openDrawer('album'));
document.getElementById('btn-truck').addEventListener('click', () => openDrawer('quests', 'crates'));
document.getElementById('btn-wok').addEventListener('click', () => openDrawer('quests', 'wok'));
document.getElementById('btn-menu-quick').addEventListener('click', () => openDrawer('quests', 'menu'));
document.getElementById('btn-guide').addEventListener('click', () => openDrawer('guide'));
document.getElementById('btn-sheet-close').addEventListener('click', closeDrawer);
document.getElementById('sheet-backdrop').addEventListener('click', closeDrawer);

document.getElementById('btn-welcome-collect').addEventListener('click', () => {
  audio.startBgmIfAllowed();
  audio.playCoins();
  engine.collectWelcomeBack();
  document.getElementById('welcome-modal').classList.add('hidden');
  updateHud();
  saveGame();
});

document.getElementById('btn-next-goal').addEventListener('click', () => {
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
  const btn = document.getElementById('btn-ambiance');
  btn.textContent = mode.icon;
  btn.title = `Lighting: ${mode.label} (tap to change)`;
}

document.getElementById('btn-ambiance').addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const next = engine.cycleAmbiance();
  audio.playTab();
  syncAmbianceButton();
  const mode = AMBIANCE_MODES.find((m) => m.id === next);
  showToast(`${mode.icon} Switched to ${mode.label} ambiance!`);
  saveGame();
});

document.getElementById('btn-sound').addEventListener('click', (e) => {
  const mode = audio.cycleMode();
  const icons = { all: '🎵', sfx: '🔊', mute: '🔇' };
  const labels = { all: '🎵 Kalimba Music + Cozy SFX', sfx: '🔊 Cozy SFX Only', mute: '🔇 Sound Muted' };
  e.currentTarget.textContent = icons[mode];
  showToast(labels[mode]);
});

document.getElementById('btn-boost').addEventListener('click', () => {
  audio.startBgmIfAllowed();
  if (engine.activateHappyHour()) {
    updateHud();
  } else if (engine.boostTimer > 0) {
    showToast(`✨ Happy Hour: ${Math.ceil(engine.boostTimer)}s left!`);
  } else {
    showToast('Cook, quest & harvest to charge x2 Happy Hour! ✨');
  }
});

document.getElementById('btn-plant-all').addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const n = engine.plantAllEmpty();
  showToast(n > 0 ? `🌱 Planted ${n} ${CROPS[engine.selectedSeed].shortName}s!` : '🌱 All unlocked plots are planted!');
  updateHud();
});

document.getElementById('btn-water-all').addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const n = engine.waterAllPlots();
  showToast(n > 0 ? `💧 Watered ${n} growing plots!` : '💧 All crops are already cozy & damp!');
  updateHud();
});

document.getElementById('btn-harvest-all').addEventListener('click', () => {
  audio.startBgmIfAllowed();
  const n = engine.harvestAllReady();
  showToast(n > 0 ? `🧺 Harvested ${n} organic veggies!` : '🌱 Wait a moment for crops to ripen!');
  updateHud();
});

// --- Seed Selector & Cached Pantry Rendering ---
function renderSeedRow() {
  const row = document.getElementById('seed-row');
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
    });
    row.appendChild(btn);
  }
}

function renderPantryStrip() {
  const unlocked = engine.getUnlockedCrops();
  const key = unlocked.map((cid) => `${cid}:${engine.pantry[cid] || 0}`).join('|');
  if (key === lastPantryKey) return;
  lastPantryKey = key;

  const strip = document.getElementById('pantry-strip');
  strip.innerHTML = unlocked
    .map((cid) => {
      const crop = CROPS[cid];
      const qty = engine.pantry[cid] || 0;
      return `<span class="pantry-chip${qty === 0 ? ' low' : ''}" title="${crop.name}">${crop.emoji} ${qty}</span>`;
    })
    .join('');
}

function hasAffordableUpgrade() {
  if (engine.stations.some((s) => engine.coins >= engine.getStationUpgradeCost(s.id))) return true;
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
    openSheet,
    upgradeSubTab,
    questSubTab,
    albumSubTab,
    Math.floor(engine.coins),
    Math.floor(engine.gems),
    engine.acorns,
    engine.level,
    readyQ,
    readyC,
    albumClaims,
    Math.ceil(engine.wokCooldown),
    engine.unlockedDecor.length,
    engine.featuredMenu.join(','),
  ].join(':');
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
  document.getElementById('xp-fill').style.width = `${pct}%`;
  document.getElementById('xp-label').textContent = `⭐ Lv.${engine.level}  •  ${engine.xp} / ${needed} XP`;

  // Next Goal pill
  const goal = engine.getNextGoal();
  const gKey = `${goal.icon}:${goal.text}`;
  if (gKey !== lastGoalKey) {
    lastGoalKey = gKey;
    document.getElementById('goal-icon').textContent = goal.icon;
    document.getElementById('goal-text').textContent = goal.text;
  }

  // Action bar: Wok Toss button state
  const wokBtn = document.getElementById('btn-wok');
  const wokTag = document.getElementById('wok-tag');
  if (engine.wokCooldown > 0) {
    wokBtn.classList.add('cooldown');
    wokTag.textContent = `${Math.ceil(engine.wokCooldown)}s`;
  } else {
    wokBtn.classList.remove('cooldown');
    wokTag.textContent = 'Wok!';
  }

  // Action bar: Happy Hour x2 button state
  const boostBtn = document.getElementById('btn-boost');
  const boostLabel = document.getElementById('boost-label');
  const boostSub = document.getElementById('boost-sub');
  if (engine.boostTimer > 0) {
    boostBtn.classList.remove('ready');
    boostBtn.classList.add('active');
    boostLabel.textContent = 'x2!';
    boostSub.textContent = `${Math.ceil(engine.boostTimer)}s`;
  } else if (engine.boostCharge >= 100) {
    boostBtn.classList.add('ready');
    boostBtn.classList.remove('active');
    boostLabel.textContent = 'x2!';
    boostSub.textContent = 'GO!';
  } else {
    boostBtn.classList.remove('ready', 'active');
    boostLabel.textContent = 'x2';
    boostSub.textContent = `${Math.floor(engine.boostCharge)}%`;
  }

  // Action bar: Menu Synergy chip state
  const syn = engine.getMenuSynergy();
  const menuBtn = document.getElementById('btn-menu-quick');
  const menuTag = document.getElementById('menu-tag');
  menuBtn.classList.toggle('has-synergy', syn.activeSynergies.length > 0);
  menuTag.textContent = syn.activeSynergies.length > 0 ? `Menu +${syn.activeSynergies.length}` : 'Menu';

  // Notification badges
  const ripe = engine.getReadyCropCount();
  const ripeDot = document.getElementById('meadow-ripe-dot');
  ripeDot.textContent = String(ripe);
  ripeDot.classList.toggle('hidden', ripe === 0);

  const upgDot = document.getElementById('upgrade-dot');
  upgDot.classList.toggle('hidden', !hasAffordableUpgrade());

  const readyCrates = engine.crateOrders.filter((c) => engine.canFulfillCrate(c.id)).length;
  const readyQuests = engine.getClaimableQuestCount();
  const totalTasksReady = readyQuests + readyCrates;

  const questsDot = document.getElementById('quests-dot');
  questsDot.textContent = String(totalTasksReady);
  questsDot.classList.toggle('hidden', totalTasksReady === 0);

  const truckBadge = document.getElementById('truck-ready-badge');
  truckBadge.textContent = String(readyCrates);
  truckBadge.classList.toggle('hidden', readyCrates === 0);

  const albumClaims = engine.getClaimableAlbumCount() + (engine.canPrestige() ? 1 : 0);
  const albumDot = document.getElementById('album-dot');
  albumDot.textContent = String(albumClaims);
  albumDot.classList.toggle('hidden', albumClaims === 0);

  renderPantryStrip();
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

// --- Cozy Slide-Up Sheets ---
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

  const addRow = ({ title, sub, btnText, btnClass = '', disabled, onClick }) => {
    const row = document.createElement('div');
    row.className = 'card-row';
    row.innerHTML = `<div class="card-info"><div class="card-title">${title}</div><div class="card-sub">${sub}</div></div>`;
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

  if (openSheet === 'upgrades') {
    titleEl.textContent = '⬆️ Bistro, Helpers & Decor';
    renderSubTabs(
      [
        { id: 'stations', label: '🍳 Stations' },
        { id: 'helpers', label: '🐾 Helpers' },
        { id: 'decor', label: `🛋️ Decor (${engine.unlockedDecor.length}/${DECOR_ITEMS.length})` },
      ],
      upgradeSubTab,
      (id) => {
        upgradeSubTab = id;
        renderSheet();
      }
    );

    if (upgradeSubTab === 'stations') {
      addSection('🍳 Cooking Stations & Recipes');
      for (const st of engine.stations) {
        const def = STATIONS.find((s) => s.id === st.id);
        const cost = engine.getStationUpgradeCost(st.id);
        const recNames = def.recipes.map((r) => RECIPES[r].name).join(' & ');
        addRow({
          title: st.unlocked ? `${def.name} (Lv.${st.level})` : `🔒 Unlock ${def.name}`,
          sub: st.unlocked ? `Faster cooking & +35% value • ${recNames}` : `Adds ${recNames}`,
          btnText: `🐾 ${formatNumber(cost)}`,
          disabled: engine.coins < cost,
          onClick: () => engine.upgradeOrUnlockStation(st.id),
        });
      }

      addSection('🏡 Expand Bistro & Sprout Meadow');
      const bedCost = engine.getNextBedCost();
      addRow({
        title: `🌱 Soil Beds (${engine.bedsUnlocked}/6)`,
        sub: bedCost !== null ? 'Unlock 4 more organic garden plots!' : 'All cozy meadow beds unlocked!',
        btnText: bedCost !== null ? `🐾 ${formatNumber(bedCost)}` : 'MAX ✨',
        disabled: bedCost === null || engine.coins < bedCost,
        onClick: () => engine.unlockNextBed(),
      });

      const tableCost = engine.getNextTableCost();
      addRow({
        title: `🪑 Dining Tables (${engine.tablesUnlocked}/6)`,
        sub: tableCost !== null ? 'Welcome 2 more adorable cat guests at once!' : 'Full bustling cat cafe!',
        btnText: tableCost !== null ? `🐾 ${formatNumber(tableCost)}` : 'MAX ✨',
        disabled: tableCost === null || engine.coins < tableCost,
        onClick: () => engine.unlockNextTable(),
      });
    } else if (upgradeSubTab === 'helpers') {
      addSection('🐾 Tip Jar, Waiters & Sprout Buddies');
      for (const hid of Object.keys(HELPER_UPGRADES)) {
        const cfg = HELPER_UPGRADES[hid];
        const curLv = engine.getHelperLevel(hid);
        const cost = engine.getHelperCost(hid);
        addRow({
          title: `${cfg.name} (Lv.${curLv})`,
          sub: cfg.role,
          btnText: cost !== null ? `🐾 ${formatNumber(cost)}` : 'MAX ✨',
          disabled: cost === null || engine.coins < cost,
          onClick: () => engine.upgradeHelper(hid),
        });
      }
    } else {
      const note = document.createElement('div');
      note.className = 'card-sub';
      note.textContent = 'Every cozy prop appears right inside your Bistro or Meadow and stays with you forever across Seasons!';
      bodyEl.appendChild(note);

      for (const item of DECOR_ITEMS) {
        const owned = engine.unlockedDecor.includes(item.id);
        const sceneLbl = item.scene === 'bistro' ? '🍽️ Bistro' : '🌱 Meadow';
        addRow({
          title: `${item.emoji} ${item.name}`,
          sub: `${sceneLbl} • ${item.bonusText}`,
          btnText: owned ? 'Placed ✓' : `🐾 ${formatNumber(item.costCoins)}`,
          btnClass: owned ? 'equipped' : '',
          disabled: owned || engine.coins < item.costCoins,
          onClick: () => engine.buyDecor(item.id),
        });
      }
    }

    bodyEl.scrollTop = prevScroll;
    return;
  }

  if (openSheet === 'quests') {
    const readyQ = engine.getClaimableQuestCount();
    const readyC = engine.crateOrders.filter((c) => engine.canFulfillCrate(c.id)).length;
    titleEl.textContent = '🎯 Quests, Crates, Wok & Menu';
    renderSubTabs(
      [
        { id: 'quests', label: `🎯 Quests${readyQ ? ` (${readyQ})` : ''}` },
        { id: 'crates', label: `🚚 Crates${readyC ? ` (${readyC})` : ''}` },
        { id: 'wok', label: engine.wokCooldown <= 0 ? '🍳 Wok ✨' : '🍳 Wok' },
        { id: 'menu', label: '🍽️ Menu' },
      ],
      questSubTab,
      (id) => {
        questSubTab = id;
        renderSheet();
      }
    );

    if (questSubTab === 'quests') {
      const note = document.createElement('div');
      note.className = 'card-sub';
      note.textContent = `Completed ${engine.questsCompleted} cozy quests! Claim rewards to charge Happy Hour & earn Star Gems.`;
      bodyEl.appendChild(note);

      for (const q of engine.quests) {
        const done = q.progress >= q.target;
        const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
        const row = document.createElement('div');
        row.className = 'card-row';
        row.innerHTML = `
          <div class="card-info">
            <div class="card-title">${q.icon} ${q.title}</div>
            <div class="card-sub">Progress: ${q.progress}/${q.target}  •  Reward: 🐾 ${formatNumber(q.rewardCoins)} + 💎 ${q.rewardGems}</div>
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

    if (questSubTab === 'wok') {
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
        bodyEl.appendChild(card);
        return;
      }

      card.innerHTML = `
        <div class="card-title">🔥 Chef's Rainbow Wok Toss (${wokMini.round + 1}/3)</div>
        <div class="card-sub">Tap <strong>TOSS NOW!</strong> when the pink heart glides into the golden-green sweet zone! Every toss wins treats!</div>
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
      btn.textContent = `🔥 TOSS NOW! (${wokMini.round + 1}/3)`;
      btn.addEventListener('click', () => {
        const inSweetZone = wokMini.pos >= 0.31 && wokMini.pos <= 0.69;
        if (inSweetZone) {
          wokMini.hits += 1;
          audio.playGolden();
        } else {
          audio.playSizzle();
        }
        wokMini.round += 1;
        wokMini.speed = 1.05 + wokMini.round * 0.28;

        if (wokMini.round >= 3) {
          const res = engine.completeWokMiniGame(wokMini.hits);
          wokMini.lastResult = res;
          wokMini.round = 0;
          wokMini.hits = 0;
          wokMini.speed = 1.05;
        }
        updateHud();
        renderSheet();
      });
      card.appendChild(btn);
      bodyEl.appendChild(card);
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
          <div class="card-title">🍽️ Today's Featured Menu (${syn.featuredIds.length}/3)</div>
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
    const note = document.createElement('div');
    note.className = 'card-sub';
    note.textContent = 'Pack fresh Sprout Meadow veggies for neighbors! Tap 🔄 to swap any crate order.';
    bodyEl.appendChild(note);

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
          <div class="card-sub">Reward: 🐾 ${formatNumber(crate.rewardCoins)}  •  💎 ${crate.rewardGems}</div>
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

  if (openSheet === 'album') {
    titleEl.textContent = '📖 Album, Hats & Seasons';
    renderSubTabs(
      [
        { id: 'cats', label: '🐱 Guests' },
        { id: 'recipes', label: '🍲 Recipes' },
        { id: 'hats', label: '👒 Hats' },
        { id: 'seasons', label: engine.canPrestige() ? '🌸 Seasons ✨' : '🌸 Seasons' },
      ],
      albumSubTab,
      (id) => {
        albumSubTab = id;
        renderSheet();
      }
    );

    if (albumSubTab === 'cats') {
      const metCount = CAT_BREEDS.filter((b) => (engine.catVisits[b.id] || 0) > 0).length;
      const sub = document.createElement('div');
      sub.className = 'card-sub';
      sub.textContent = `Friends Served: ${metCount}/${CAT_BREEDS.length} • Serve cats to unlock heartwarming Postcards & Star Gems!`;
      bodyEl.appendChild(sub);

      for (const breed of CAT_BREEDS) {
        const visits = engine.catVisits[breed.id] || 0;
        const claimed = engine.claimedCatMilestones[breed.id];
        const canClaim = visits >= breed.milestoneVisits && !claimed;
        const fav = RECIPES[breed.favRecipe];
        const postcardUnlocked = visits >= breed.milestoneVisits;

        const row = document.createElement('div');
        row.className = 'card-row';
        row.appendChild(
          createPortraitCanvas((ctx) => {
            drawCat(ctx, { x: 22, y: 27, breedId: breed.id, scale: 0.92, happy: visits > 0 });
          })
        );

        const info = document.createElement('div');
        info.className = 'card-info';
        const postcardHtml = postcardUnlocked
          ? `<div class="postcard-box"><div class="postcard-title">💌 ${breed.postcardTitle}</div>${breed.postcardNote}</div>`
          : `<div class="card-sub">💌 Serve ${breed.milestoneVisits}x to unlock ${breed.name}'s signed postcard!</div>`;
        info.innerHTML = `
          <div class="card-title">${breed.name} <span style="font-weight:600;font-size:11.5px;color:#7e5a4d">• ${breed.title}</span></div>
          <div class="card-sub">${breed.bio}</div>
          <div class="card-sub"><strong>💕 Loves:</strong> ${fav.emoji} ${fav.name} • <strong>Served:</strong> ${visits}x</div>
          ${postcardHtml}
        `;
        row.appendChild(info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `action-btn${claimed ? ' equipped' : ' gem'}`;
        btn.textContent = claimed
          ? 'Bestie ♥'
          : canClaim
            ? `Claim +${breed.gemReward} 💎`
            : `${visits}/${breed.milestoneVisits}`;
        btn.disabled = !canClaim;
        btn.addEventListener('click', () => {
          engine.claimCatMilestone(breed.id);
          updateHud();
        });
        row.appendChild(btn);
        bodyEl.appendChild(row);
      }
      bodyEl.scrollTop = prevScroll;
      return;
    }

    if (albumSubTab === 'recipes') {
      const sub = document.createElement('div');
      sub.className = 'card-sub';
      sub.textContent = `Cook dishes to earn up to 3★ Mastery (+15% permanent dish value per star & +3 💎 bonus)!`;
      bodyEl.appendChild(sub);

      for (const rid of RECIPE_ORDER) {
        const rec = RECIPES[rid];
        const crop = CROPS[rec.cropId];
        const served = engine.recipeServed[rid] || 0;
        const stars = getRecipeMasteryStars(served);
        const claimedStars = engine.claimedRecipeStars[rid] || 0;
        const canClaim = stars > claimedStars;
        const nextGoal = RECIPE_MASTERY_THRESHOLDS[stars] || RECIPE_MASTERY_THRESHOLDS[2];
        const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        const curPrice = engine.getDishPrice(rid, { isFarmFresh: true });
        const tagsHtml = (rec.tags || [])
          .map((t) => `<span class="flavor-tag">${FLAVOR_TAGS[t].emoji} ${FLAVOR_TAGS[t].name}</span>`)
          .join('');

        const row = document.createElement('div');
        row.className = 'card-row';
        row.appendChild(
          createPortraitCanvas((ctx) => {
            drawDishIcon(ctx, rid, 22, 23, 1.35, stars >= 3);
          })
        );

        const info = document.createElement('div');
        info.className = 'card-info';
        info.innerHTML = `
          <div class="card-title">${rec.name} <span style="color:#e29d24">${starText}</span></div>
          <div class="card-sub">${rec.desc}</div>
          <div class="card-sub">🌱 Uses ${crop.emoji} ${crop.shortName} • Fresh: <strong>🐾 ${formatNumber(curPrice)}</strong> • Cooked: ${served}/${nextGoal}</div>
          <div class="tag-row">${tagsHtml}</div>
        `;
        row.appendChild(info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `action-btn${stars >= 3 && !canClaim ? ' equipped' : ' gem'}`;
        btn.textContent = canClaim
          ? `Claim +${(stars - claimedStars) * 3} 💎`
          : stars >= 3
            ? 'Mastered ★'
            : `${served}/${nextGoal}`;
        btn.disabled = !canClaim;
        btn.addEventListener('click', () => {
          engine.claimRecipeMastery(rid);
          updateHud();
        });
        row.appendChild(btn);
        bodyEl.appendChild(row);
      }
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

      addSection('🌰 Permanent Golden Acorn Perks');
      for (const perk of PRESTIGE_PERKS) {
        const curLv = engine.prestigePerks[perk.id] || 0;
        const cost = engine.getPrestigePerkCost(perk.id);
        addRow({
          title: `${perk.emoji} ${perk.name} (Lv.${curLv}/${perk.maxLevel})`,
          sub: perk.desc,
          btnText: cost !== null ? `🌰 ${cost}` : 'MAX ✨',
          btnClass: cost === null ? 'equipped' : '',
          disabled: cost === null || engine.acorns < cost,
          onClick: () => engine.buyPrestigePerk(perk.id),
        });
      }
      bodyEl.scrollTop = prevScroll;
      return;
    }

    // Hats Wardrobe sub-tab
    for (const hat of HATS) {
      const owned = engine.unlockedHats.includes(hat.id);
      const equipped = engine.equippedHat === hat.id;
      const row = document.createElement('div');
      row.className = 'card-row';
      row.appendChild(
        createPortraitCanvas((ctx) => {
          drawCat(ctx, { x: 22, y: 29, breedId: 'calico', scale: 0.86, hatId: hat.id, happy: equipped });
        })
      );
      const info = document.createElement('div');
      info.className = 'card-info';
      info.innerHTML = `
        <div class="card-title">${hat.emoji} ${hat.name}</div>
        <div class="card-sub">${hat.bonusText}</div>
      `;
      row.appendChild(info);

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
      row.appendChild(btn);
      bodyEl.appendChild(row);
    }
    bodyEl.scrollTop = prevScroll;
    return;
  }

  if (openSheet === 'guide') {
    const season = engine.getCurrentSeason();
    titleEl.textContent = '📖 Cozy Guide & Bistro Stats';
    const box = document.createElement('div');
    box.className = 'guide-box';
    box.innerHTML = `
      <p><strong>🔥 1. Cozy Flow &amp; VIP Cravings:</strong> Chain harvests, sizzles &amp; pets for up to <strong>3.0x Cozy Flow</strong>! Serve VIPs while their golden 👑 ring glows for a Bonus Chest (never any penalty if missed).</p>
      <p><strong>🍽️ 2. Featured Menu Synergies:</strong> Pick 3 specials in <strong>Quests → Menu</strong> (or tap <strong>Auto-Best</strong>) to activate flavor tag multipliers!</p>
      <p><strong>🛋️ 3. Visible Decor &amp; Postcards:</strong> Buy props in <strong>Upgrade → Decor</strong> to see them appear live in your Bistro &amp; Meadow, and collect signed cat postcards in <strong>Album → Guests</strong>.</p>
      <p><strong>🌸 4. Seasonal Grand Opening:</strong> At Lv.5+, host a cozy prestige in <strong>Album → Seasons</strong> to earn permanent 🌰 Golden Acorns while keeping all Decor, Hats, Postcards &amp; Mastery!</p>
      <p><strong>Stats:</strong> ${season.icon} ${season.name} • 🍽️ ${engine.totalDishesServed} dishes • 🥕 ${engine.totalCropsHarvested} crops • ✨ ${engine.goldenDishesCooked} golden • 🛋️ ${engine.unlockedDecor.length}/${DECOR_ITEMS.length} decor</p>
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
          if (openSheet === 'guide') renderSheet();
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
      closeDrawer();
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
  renderer.render();

  // Smooth coin counter roll-up for cozy tactile feedback
  const coinDiff = engine.coins - displayedCoins;
  if (Math.abs(coinDiff) < 0.8) {
    displayedCoins = engine.coins;
  } else {
    displayedCoins += coinDiff * Math.min(1, dt * 12);
    const coinsEl = document.getElementById('hud-coins');
    if (coinsEl) coinsEl.textContent = formatNumber(Math.round(displayedCoins));
  }

  // Animate Wok Toss Mini-Game cursor smoothly if open!
  if (openSheet === 'quests' && questSubTab === 'wok') {
    if (engine.wokCooldown <= 0) {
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

    // Live-refresh open drawers when state changes (skip active Wok cursor so it never stutters!)
    if (openSheet) {
      const isActiveWokPlaying = openSheet === 'quests' && questSubTab === 'wok' && engine.wokCooldown <= 0 && !document.getElementById('wok-cooldown-label');
      const sig = computeSheetSignature();
      if (!isActiveWokPlaying && sig !== lastSheetSignature) {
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

displayedCoins = engine.coins;
lastKnownCoins = engine.coins;
lastKnownGems = engine.gems;
lastKnownAcorns = engine.acorns;

syncAmbianceButton();
renderSeedRow();
updateHud();

if (engine.pendingWelcomeBack) {
  showWelcomeBackModal();
}

requestAnimationFrame(frame);

// Expose for clean debugging & automated browser inspection
window.__whiskerSprout = { engine, renderer, audio, switchScene, openDrawer, closeDrawer, showWelcomeBackModal };
