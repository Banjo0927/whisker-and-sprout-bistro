import {
  CROPS,
  CROP_ORDER,
  STATIONS,
  RECIPES,
  RECIPE_ORDER,
  RECIPE_MASTERY_THRESHOLDS,
  CAT_BREEDS,
  HATS,
  HELPER_UPGRADES,
  AMBIANCE_MODES,
  getRecipeMasteryStars,
  xpForLevel,
  formatNumber,
} from './data.js?v=3';
import { GameEngine } from './engine.js?v=3';
import { GameRenderer } from './renderer.js?v=3';
import { CozyAudio } from './audio.js?v=3';
import { drawCat, drawDishIcon, drawHat } from './sprites.js?v=3';

const SAVE_KEY = 'whisker_sprout_save_v1';

const audio = new CozyAudio();
let openSheet = null; // null | 'upgrades' | 'quests' | 'album' | 'guide'
let questSubTab = 'quests'; // 'quests' | 'wok' | 'crates'
let albumSubTab = 'cats'; // 'cats' | 'recipes' | 'hats'
let toastTimer = null;

// Wok Toss Mini-Game interactive state
const wokMini = {
  pos: 0.5, // 0..1
  dir: 1,
  speed: 1.05,
  round: 0, // 0..3
  hits: 0,
  lastResult: null,
};

function showToast(msg, duration = 2500) {
  const el = document.getElementById('toast-banner');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('hidden');
  }, duration);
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
        showToast(`⭐ Bistro Level ${evt.level}! +${evt.gemsReward} 💎`);
        renderSeedRow();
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
      openDrawer('upgrades');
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
      openDrawer('upgrades');
    }
  } else if (hit.kind === 'customer') {
    engine.tapCustomer(hit.customerId);
  } else if (hit.kind === 'locked_table') {
    openDrawer('upgrades');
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

function switchScene(scene) {
  audio.startBgmIfAllowed();
  engine.activeScene = scene;
  closeDrawer();
  audio.playTab();
  document.getElementById('scene-badge').textContent =
    scene === 'bistro' ? '🍽️ Whisker Bistro' : '🌱 Sprout Meadow';
  document.getElementById('meadow-dock').classList.toggle('hidden', scene !== 'meadow');
  syncActiveNavHighlight();
  renderer.resize();
  renderSeedRow();
  updateHud();
}

function openDrawer(sheetName, subTab = null) {
  audio.startBgmIfAllowed();
  // Tapping the same drawer button again toggles it closed cleanly!
  if (openSheet === sheetName && subTab === null) {
    closeDrawer();
    audio.playTab();
    return;
  }
  openSheet = sheetName;
  if (sheetName === 'quests' && subTab) questSubTab = subTab;
  if (sheetName === 'album' && subTab) albumSubTab = subTab;
  audio.playTab();
  document.getElementById('sheet-backdrop').classList.remove('hidden');
  document.getElementById('drawer-sheet').classList.remove('hidden');
  syncActiveNavHighlight();
  renderSheet();
}

function closeDrawer() {
  openSheet = null;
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
document.getElementById('btn-guide').addEventListener('click', () => openDrawer('guide'));
document.getElementById('btn-sheet-close').addEventListener('click', closeDrawer);
document.getElementById('sheet-backdrop').addEventListener('click', closeDrawer);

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

// --- Seed Selector & Pantry Rendering ---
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
  const strip = document.getElementById('pantry-strip');
  const unlocked = engine.getUnlockedCrops();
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
  return false;
}

function updateHud() {
  document.getElementById('hud-coins').textContent = formatNumber(engine.coins);
  document.getElementById('hud-gems').textContent = formatNumber(engine.gems);
  document.getElementById('hud-level').textContent = `Lv.${engine.level}`;

  const needed = xpForLevel(engine.level);
  const pct = Math.min(100, Math.round((engine.xp / needed) * 100));
  document.getElementById('xp-fill').style.width = `${pct}%`;
  document.getElementById('xp-label').textContent = `⭐ Lv.${engine.level}  •  ${engine.xp} / ${needed} XP`;

  // Floating Wok Toss button state
  const wokBtn = document.getElementById('btn-wok');
  const wokTag = document.getElementById('wok-tag');
  if (engine.wokCooldown > 0) {
    wokBtn.classList.add('cooldown');
    wokTag.textContent = `${Math.ceil(engine.wokCooldown)}s`;
  } else {
    wokBtn.classList.remove('cooldown');
    wokTag.textContent = 'TOSS!';
  }

  // Boost button state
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

  const albumClaims = engine.getClaimableAlbumCount();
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
  tabsEl.classList.add('hidden');
  tabsEl.innerHTML = '';
  bodyEl.innerHTML = '';

  if (openSheet === 'upgrades') {
    titleEl.textContent = '⬆️ Bistro & Meadow Upgrades';

    const addSection = (label) => {
      const h = document.createElement('div');
      h.className = 'sheet-section-title';
      h.textContent = label;
      bodyEl.appendChild(h);
    };

    const addRow = ({ title, sub, btnText, disabled, onClick }) => {
      const row = document.createElement('div');
      row.className = 'card-row';
      row.innerHTML = `<div class="card-info"><div class="card-title">${title}</div><div class="card-sub">${sub}</div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'action-btn';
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
    return;
  }

  if (openSheet === 'quests') {
    const readyQ = engine.getClaimableQuestCount();
    const readyC = engine.crateOrders.filter((c) => engine.canFulfillCrate(c.id)).length;
    titleEl.textContent = '🎯 Cozy Quests, Wok & Crates';
    renderSubTabs(
      [
        { id: 'quests', label: `🎯 Quests${readyQ ? ` (${readyQ})` : ''}` },
        { id: 'wok', label: engine.wokCooldown <= 0 ? '🍳 Wok Toss ✨' : '🍳 Wok Toss' },
        { id: 'crates', label: `🚚 Crates${readyC ? ` (${readyC})` : ''}` },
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
    return;
  }

  if (openSheet === 'album') {
    titleEl.textContent = '📖 Sticker Album, Recipes & Hats';
    renderSubTabs(
      [
        { id: 'cats', label: '🐱 Cat Friends' },
        { id: 'recipes', label: '🍲 Recipes' },
        { id: 'hats', label: '👒 Hats' },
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
      sub.textContent = `Friends Served: ${metCount}/${CAT_BREEDS.length} • Serving a cat's Favorite Dish gives +35% Honey-Paw Tips!`;
      bodyEl.appendChild(sub);

      for (const breed of CAT_BREEDS) {
        const visits = engine.catVisits[breed.id] || 0;
        const claimed = engine.claimedCatMilestones[breed.id];
        const canClaim = visits >= breed.milestoneVisits && !claimed;
        const fav = RECIPES[breed.favRecipe];

        const row = document.createElement('div');
        row.className = 'card-row';
        row.appendChild(
          createPortraitCanvas((ctx) => {
            drawCat(ctx, { x: 22, y: 27, breedId: breed.id, scale: 0.92, happy: visits > 0 });
          })
        );

        const info = document.createElement('div');
        info.className = 'card-info';
        info.innerHTML = `
          <div class="card-title">${breed.name} <span style="font-weight:600;font-size:11.5px;color:#7e5a4d">• ${breed.title}</span></div>
          <div class="card-sub">${breed.bio}</div>
          <div class="card-sub"><strong>💕 Loves:</strong> ${fav.emoji} ${fav.name} • <strong>Served:</strong> ${visits}x</div>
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
          <div class="card-sub">🌱 Uses ${crop.emoji} ${crop.shortName} • Fresh Price: <strong>🐾 ${formatNumber(curPrice)}</strong> • Cooked: ${served}/${nextGoal}</div>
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
    return;
  }

  if (openSheet === 'guide') {
    titleEl.textContent = '📖 Cozy Guide & Bistro Stats';
    const box = document.createElement('div');
    box.className = 'guide-box';
    box.innerHTML = `
      <p><strong>🌱 1. Sprout Meadow &amp; Golden Compost:</strong> Tap or swipe across soil beds (swipe locks your action!). Tap the <strong>✨ Compost Sack</strong> to grow 2x Golden Super-Crops, or tap the <strong>Tree Stump</strong> to cycle seeds!</p>
      <p><strong>🍳 2. Farm-to-Table &amp; Tap-to-Sizzle:</strong> Fresh Meadow crops grant <strong>+50% Farm-Fresh Value</strong>. Tap any busy cooking counter 3x for a <strong>+125% Golden Dish</strong>!</p>
      <p><strong>🍯 3. Honey-Paw Tip Jar &amp; Lucky Balloon:</strong> Collect tips from the Bistro's <strong>Tip Jar</strong> (plus offline earnings!) and pop floating <strong>🎈 Gift Balloons</strong> for free Star Gems!</p>
      <p><strong>🔥 4. Wok Mini-Game &amp; Sticker Album:</strong> Play <strong>🍳 Wok Toss</strong> anytime, complete <strong>🎯 Cozy Quests</strong>, and earn <strong>3★ Recipe Mastery</strong> &amp; <strong>Cat Friend Gems</strong> in your Album!</p>
      <p><strong>Stats:</strong> 🍽️ ${engine.totalDishesServed} dishes • 🥕 ${engine.totalCropsHarvested} crops • ✨ ${engine.goldenDishesCooked} golden dishes • 🎯 ${engine.questsCompleted} quests</p>
    `;
    bodyEl.appendChild(box);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'action-btn gem';
    resetBtn.textContent = 'Start Fresh Save';
    resetBtn.addEventListener('click', () => {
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
      if (cdEl && Math.ceil(engine.wokCooldown) <= 1) {
        // Re-render sheet once cooldown expires
      }
    }
  }

  hudAccum += dt;
  if (hudAccum >= 0.2) {
    hudAccum = 0;
    updateHud();
    if (openSheet === 'quests' && questSubTab === 'wok' && document.getElementById('wok-cooldown-label') && engine.wokCooldown <= 0) {
      renderSheet();
    }
  }

  saveAccum += dt;
  if (saveAccum >= 5) {
    saveAccum = 0;
    saveGame();
  }

  requestAnimationFrame(frame);
}

syncAmbianceButton();
renderSeedRow();
updateHud();

if (engine.pendingWelcomeBack) {
  const wb = engine.pendingWelcomeBack;
  showToast(`🐾 Welcome back! Kitties earned +${formatNumber(wb.coinsEarned)} Coins while you rested!`, 4200);
  engine.pendingWelcomeBack = null;
}

requestAnimationFrame(frame);

// Expose for clean debugging & automated browser inspection
window.__whiskerSprout = { engine, renderer, audio, switchScene, openDrawer, closeDrawer };
