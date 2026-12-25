import { STATIONS, CROPS, RECIPES, formatNumber } from './data.js';
import {
  WORLD_W,
  WORLD_H,
  BISTRO_WORLD_H,
  MEADOW_WORLD_H,
  ARCHWAY_POS,
  SIGNBOARD_POS,
  TERRACE_BOUNDS,
  TIP_JAR_POS,
  COMPOST_POS,
  SHED_POS,
  PLANTER_POS,
  WELL_POS,
  BASKET_POS,
  STUMP_POS,
  INDOOR_TABLE_COUNT,
  TABLE_LAYOUT,
  STATION_LAYOUT,
  BED_LAYOUT,
  PLOT_OFFSETS,
} from './engine.js';
import {
  INK,
  roundRectPath,
  drawShadow,
  drawCat,
  drawSproutBuddy,
  drawCropSprite,
  drawDishIcon,
  drawSpeechBubble,
  drawPieTimer,
  drawStarSparkle,
  drawPastelTree,
  drawGardenShed,
  drawBambooWell,
  drawHarvestBasket,
  drawTipJar,
  drawLuckyBalloon,
  drawBistroSignboard,
  drawPottedBistroPlant,
  drawCatHeadPlanter,
  drawStackedProduceCrates,
  drawClover,
  drawUpgradeArrowBadge,
} from './sprites.js';

export const CANVAS_FONT = "'ui-rounded', 'SF Pro Rounded', 'Fredoka', 'Nunito', system-ui, sans-serif";

export class GameRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.scale = 1;
    this.baseScale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    // Per-scene smooth vertical camera pan & zoom state
    this.camera = {
      bistro: { y: 265, targetY: 265, zoom: 1.0, targetZoom: 1.0 },
      meadow: { y: 0, targetY: 0, zoom: 1.0, targetZoom: 1.0 },
    };
    this.resize();
  }

  _getWorldH(scene = this.engine.activeScene) {
    return scene === 'bistro' ? BISTRO_WORLD_H : MEADOW_WORLD_H;
  }

  _clampCamera(scene = this.engine.activeScene) {
    const cam = this.camera[scene] || this.camera.bistro;
    cam.targetZoom = Math.min(1.35, Math.max(0.88, cam.targetZoom));
    cam.zoom = Math.min(1.35, Math.max(0.88, cam.zoom));
    const worldH = this._getWorldH(scene);
    const effScale = this.baseScale * cam.zoom;
    const visibleWorldH = this.cssH / Math.max(0.1, effScale);
    const maxScroll = Math.max(0, worldH - visibleWorldH);
    cam.targetY = Math.min(maxScroll, Math.max(0, cam.targetY));
    cam.y = Math.min(maxScroll, Math.max(0, cam.y));
    return { cam, maxScroll, effScale, visibleWorldH };
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(280, Math.round(rect.width));
    const height = Math.max(260, Math.round(rect.height));
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.dpr = dpr;
    this.cssW = width;
    this.cssH = height;

    // Fit portrait world width cleanly while allowing vertical scrolling through tall scenes
    const fitWidthScale = width / WORLD_W;
    const fitHeightScale = height / WORLD_H;
    // On mobile portrait, fill the width cleanly; on wide desktop, frame comfortably without over-zooming
    this.baseScale = width / height > 0.72 ? Math.min(fitWidthScale, fitHeightScale * 1.04) : fitWidthScale;
    this._syncTransform();
  }

  _syncTransform() {
    const scene = this.engine.activeScene;
    const { cam, effScale, visibleWorldH } = this._clampCamera(scene);
    this.scale = effScale;
    this.offsetX = (this.cssW - WORLD_W * this.scale) / 2;
    const worldH = this._getWorldH(scene);
    if (visibleWorldH >= worldH) {
      this.offsetY = (this.cssH - worldH * this.scale) / 2;
    } else {
      this.offsetY = -cam.y * this.scale;
    }
  }

  panBy(deltaScreenY) {
    const scene = this.engine.activeScene;
    const cam = this.camera[scene];
    if (!cam) return;
    const worldDelta = deltaScreenY / Math.max(0.1, this.scale);
    cam.targetY -= worldDelta;
    cam.y = cam.targetY;
    this._syncTransform();
  }

  zoomBy(deltaFactor) {
    const scene = this.engine.activeScene;
    const cam = this.camera[scene];
    if (!cam) return;
    cam.targetZoom = Math.min(1.35, Math.max(0.88, cam.targetZoom + deltaFactor));
    this._clampCamera(scene);
  }

  scrollToWorldY(worldY) {
    const scene = this.engine.activeScene;
    const cam = this.camera[scene];
    if (!cam) return;
    const visibleH = this.cssH / Math.max(0.1, this.baseScale * cam.targetZoom);
    cam.targetY = worldY - visibleH * 0.5;
    this._clampCamera(scene);
  }

  focusOnScene(scene) {
    const cam = this.camera[scene];
    if (!cam) return;
    if (scene === 'bistro') {
      // Frame indoor dining hall + archway + bottom kitchen counter nicely (Reference 1!)
      const visibleH = this.cssH / Math.max(0.1, this.baseScale * cam.targetZoom);
      cam.targetY = Math.max(0, BISTRO_WORLD_H - visibleH - 6);
      cam.y = cam.targetY;
    } else {
      cam.targetY = 0;
      cam.y = 0;
    }
    this._syncTransform();
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  worldToScreen(wx, wy) {
    return {
      x: this.offsetX + wx * this.scale,
      y: this.offsetY + wy * this.scale,
    };
  }

  hitTest(wx, wy) {
    const eng = this.engine;

    // 0. Lucky Paw Gift Balloon (clickable in BOTH scenes!)
    if (eng.balloon && Math.hypot(wx - eng.balloon.x, wy - (eng.balloon.y + 4)) <= 36) {
      return { kind: 'balloon' };
    }

    if (eng.activeScene === 'bistro') {
      // 1. Honey-Paw Tip Jar
      if (Math.hypot(wx - TIP_JAR_POS.x, wy - TIP_JAR_POS.y) <= 32) {
        return { kind: 'tip_jar' };
      }

      // 2. Station Upgrade Arrow badges (dedicated popover trigger even while cooking!)
      for (const st of eng.stations) {
        const lay = STATION_LAYOUT[st.slot];
        const cost = eng.getStationUpgradeCost(st.id);
        const canAfford = cost !== null && eng.coins >= cost;
        if (canAfford) {
          const badgeX = lay.isTopBar ? lay.x + lay.w * 0.48 : lay.x + lay.w * 0.36;
          const badgeY = lay.isTopBar ? lay.y - 52 : lay.y - 36;
          if (Math.hypot(wx - badgeX, wy - badgeY) <= 18) {
            return { kind: 'station_upgrade', stationId: st.id };
          }
        }
      }

      // 3. Cooking stations (generous thumb hitboxes!)
      for (const st of eng.stations) {
        const lay = STATION_LAYOUT[st.slot];
        if (Math.abs(wx - lay.x) <= lay.w * 0.54 && Math.abs(wy - lay.y) <= lay.h * 0.62) {
          return { kind: 'station', stationId: st.id };
        }
      }

      // 4. Outdoor Wooden Terrace unlock plaque (when locked!)
      if (!eng.terraceUnlocked) {
        const tx = TERRACE_BOUNDS.x + TERRACE_BOUNDS.w / 2;
        const ty = TERRACE_BOUNDS.y + TERRACE_BOUNDS.h / 2;
        if (Math.abs(wx - tx) <= 84 && Math.abs(wy - ty) <= 58) {
          return { kind: 'locked_terrace' };
        }
      }

      // 5. Customers & their floating dish speech bubbles
      for (let i = eng.customers.length - 1; i >= 0; i--) {
        const c = eng.customers[i];
        const hitBody = Math.hypot(wx - c.x, wy - c.y) <= 26;
        const hitBubble =
          (c.state === 'waiting' || c.state === 'cooking') &&
          Math.abs(wx - c.x) <= 24 &&
          Math.abs(wy - (c.y - 40)) <= 24;
        if (hitBody || hitBubble) {
          return { kind: 'customer', customerId: c.id };
        }
      }

      // 6. Locked indoor tables hint
      for (let i = eng.tablesUnlocked; i < INDOOR_TABLE_COUNT; i++) {
        const tbl = TABLE_LAYOUT[i];
        if (Math.abs(wx - tbl.x) <= 48 && Math.abs(wy - tbl.y) <= 30) {
          return { kind: 'locked_table', tableIdx: i };
        }
      }

      return null;
    }

    // Sprout Meadow hit testing
    if (eng.weather && Math.hypot(wx - eng.weather.x, wy - eng.weather.y) <= 44) {
      return { kind: 'weather' };
    }

    // Stacked Produce Crates -> Organic Compost!
    if (Math.hypot(wx - COMPOST_POS.x, wy - COMPOST_POS.y) <= 36) {
      return { kind: 'compost' };
    }

    // Bamboo well -> waters all plots!
    if (Math.hypot(wx - WELL_POS.x, wy - WELL_POS.y) <= 34) {
      return { kind: 'well' };
    }

    // Harvest basket -> harvests all ripe!
    if (Math.hypot(wx - BASKET_POS.x, wy - BASKET_POS.y) <= 34) {
      return { kind: 'basket' };
    }

    // Seed Tree Stump -> cycles active seed!
    if (Math.hypot(wx - STUMP_POS.x, wy - STUMP_POS.y) <= 34) {
      return { kind: 'stump' };
    }

    // Sprout helpers
    for (const hid of ['pip', 'mochi_sprout']) {
      const h = eng.helpers[hid];
      if (h.level > 0 && Math.hypot(wx - h.x, wy - h.y) <= 24) {
        return { kind: 'buddy', helperId: hid };
      }
    }

    // Individual soil plots
    for (const p of eng.plots) {
      if (p.bedIdx >= eng.bedsUnlocked) continue;
      const pos = eng.getPlotWorldPos(p);
      if (Math.abs(wx - pos.x) <= 27 && Math.abs(wy - pos.y) <= 21) {
        return { kind: 'plot', plotId: p.id };
      }
    }

    // Locked soil bed tap
    for (let b = eng.bedsUnlocked; b < BED_LAYOUT.length; b++) {
      const bed = BED_LAYOUT[b];
      if (Math.abs(wx - bed.x) <= 58 && Math.abs(wy - bed.y) <= 38) {
        return { kind: 'locked_bed', bedIdx: b };
      }
    }

    return null;
  }

  render() {
    const ctx = this.ctx;
    const eng = this.engine;
    const cam = this.camera[eng.activeScene];

    // Smooth camera interpolation (spring ease)
    cam.y += (cam.targetY - cam.y) * 0.22;
    cam.zoom += (cam.targetZoom - cam.zoom) * 0.2;
    this._syncTransform();

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Fill outer matte matching active scene
    ctx.fillStyle = eng.activeScene === 'bistro' ? '#D6E4A4' : '#D6E4A4';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Transform into logical portrait world with smooth camera pan & zoom
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    const minX = -Math.ceil(this.offsetX / this.scale) - 16;
    const maxX = WORLD_W + Math.ceil(this.offsetX / this.scale) + 16;
    const spanW = maxX - minX;
    const worldH = this._getWorldH();

    if (eng.activeScene === 'bistro') {
      this._renderBistro(ctx, minX, maxX, spanW);
    } else {
      this._renderMeadow(ctx, minX, maxX, spanW);
    }

    // Cozy Day / Sunset / Starry-Night Ambiance Overlay + Fairy Lights / Fireflies!
    this._renderAmbiance(ctx, minX, maxX, spanW, worldH);

    // Subtle Seasonal Drifting Accents
    this._renderSeasonalParticles(ctx, worldH);

    // Lucky Paw Gift Balloon floats above ambiance tint so it pops visually!
    if (eng.balloon) {
      drawLuckyBalloon(ctx, eng.balloon.x, eng.balloon.y, eng.time);
    }

    // World-space visual effects (coin floats, arcs, sparkles, hearts)
    this._renderEffects(ctx);
    ctx.restore();

    // Screen-space Cozy Flow Combo Pill (stays anchored while world scrolls!)
    if (eng.comboCount >= 2) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._renderCozyFlowBadge(ctx);
      ctx.restore();
    }
  }

  _renderSeasonalParticles(ctx, worldH) {
    const eng = this.engine;
    const season = eng.getCurrentSeason();
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const driftX = ((i * 77 + eng.time * (10 + (i % 3) * 4)) % (WORLD_W + 40)) - 20;
      const driftY = ((i * 127 + eng.time * (14 + (i % 2) * 5)) % (worldH - 80)) + 20;
      const sway = Math.sin(eng.time * 2 + i * 1.3) * 8;
      const x = driftX + sway;
      const y = driftY;
      ctx.globalAlpha = 0.55;
      if (season.id === 'spring') {
        ctx.fillStyle = '#F5C4C8';
        ctx.beginPath();
        ctx.ellipse(x, y, 4.2, 2.4, eng.time + i, 0, Math.PI * 2);
        ctx.fill();
      } else if (season.id === 'summer') {
        ctx.fillStyle = '#FFF3A6';
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (season.id === 'autumn') {
        ctx.fillStyle = i % 2 === 0 ? '#E88542' : '#E6B24C';
        ctx.beginPath();
        ctx.ellipse(x, y, 4.5, 2.8, eng.time * 1.4 + i, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _renderCozyFlowBadge(ctx) {
    const eng = this.engine;
    const mult = eng.getComboMultiplier().toFixed(2);
    const pct = Math.max(0, Math.min(1, eng.comboTimer / 9.0));
    const bx = this.cssW - 114;
    const by = 64;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 243, 223, 0.96)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, bx - 50, by - 14, 100, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 198, 93, 0.5)';
    roundRectPath(ctx, bx - 42, by + 7, 84 * pct, 4, 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.font = `800 11px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🔥 x${mult} Flow`, bx, by - 1);
    ctx.restore();
  }

  // ==================== AMBIANCE (SUNSET & STARRY LANTERNS) ====================

  _renderAmbiance(ctx, minX, maxX, spanW, worldH) {
    const eng = this.engine;
    if (eng.ambiance === 'day') return;

    ctx.save();
    if (eng.ambiance === 'sunset') {
      const grad = ctx.createLinearGradient(0, 0, 0, worldH);
      grad.addColorStop(0, 'rgba(255, 146, 92, 0.22)');
      grad.addColorStop(0.55, 'rgba(246, 173, 122, 0.14)');
      grad.addColorStop(1, 'rgba(130, 74, 98, 0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(minX, 0, spanW, worldH);
    } else if (eng.ambiance === 'night') {
      const grad = ctx.createLinearGradient(0, 0, 0, worldH);
      grad.addColorStop(0, 'rgba(32, 36, 74, 0.42)');
      grad.addColorStop(0.5, 'rgba(42, 46, 86, 0.30)');
      grad.addColorStop(1, 'rgba(38, 34, 68, 0.34)');
      ctx.fillStyle = grad;
      ctx.fillRect(minX, 0, spanW, worldH);
    }

    // Glowing cozy lanterns along the archway/fence line
    const lanternY = eng.activeScene === 'bistro' ? 286 : 44;
    ctx.strokeStyle = 'rgba(121, 83, 77, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(20, lanternY);
    ctx.quadraticCurveTo(210, lanternY + 12, 400, lanternY);
    ctx.stroke();

    const bulbs = [54, 118, 182, 246, 310, 368];
    const bulbColors = ['#FFE27A', '#FFB5C8', '#FFD07F', '#FFF2A6'];
    bulbs.forEach((bx, idx) => {
      const by = lanternY + Math.sin((idx / (bulbs.length - 1)) * Math.PI) * 7;
      const pulse = 0.72 + Math.sin(eng.time * 3.2 + idx * 1.1) * 0.22;
      ctx.save();
      ctx.globalAlpha = (eng.ambiance === 'night' ? 0.55 : 0.35) * pulse;
      ctx.fillStyle = '#FFE47E';
      ctx.beginPath();
      ctx.arc(bx, by + 3, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = bulbColors[idx % bulbColors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by + 3, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    if (eng.ambiance === 'night') {
      for (let i = 0; i < 10; i++) {
        const fx = 34 + ((i * 59 + eng.time * (10 + (i % 3) * 4)) % (WORLD_W - 68));
        const fy = 120 + Math.sin(eng.time * 1.4 + i * 1.7) * 28 + (i % 5) * 140;
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(eng.time * 2.4 + i * 1.3));
        ctx.fillStyle = `rgba(255, 242, 138, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // ==================== SCENE 1: TALL COZY CAT BISTRO (REFERENCES 1 & 2) ====================

  _renderBistro(ctx, minX, maxX, spanW) {
    const eng = this.engine;

    // --- LAYER 1: OUTDOOR GRASS, PINK PAW PATH & INDOOR TILED DINING FLOOR ---
    // Outdoor grass zone (y = 0..314)
    ctx.fillStyle = '#D6E4A4';
    ctx.fillRect(minX, 0, spanW, 314);
    this._drawGrassTufts(ctx, [
      [34, 46], [178, 36], [202, 86], [354, 44], [386, 110],
      [212, 168], [344, 198], [392, 232], [218, 250],
    ]);

    // Wide peach-pink outdoor entrance path (matching References 1 & 2!)
    const pathLeft = ARCHWAY_POS.x - 42;
    const pathW = 84;
    ctx.fillStyle = '#F5B9AE';
    ctx.fillRect(pathLeft, 0, pathW, 336);
    // Soft pale-pink edges along path
    ctx.fillStyle = '#F9CFC6';
    ctx.fillRect(pathLeft + 6, 0, pathW - 12, 336);
    // Subtle decorative paw-print stepping stones down the pink path!
    this._drawPathPawPrint(ctx, ARCHWAY_POS.x - 4, 86, 0.9);
    this._drawPathPawPrint(ctx, ARCHWAY_POS.x + 8, 174, 0.95);
    this._drawPathPawPrint(ctx, ARCHWAY_POS.x - 4, 286, 1.05);

    // Indoor pastel-pink square tiled dining floor (y = 314..840)
    ctx.fillStyle = '#F2D8D5';
    ctx.fillRect(minX, 314, spanW, 534);

    // Crisp subtle square tile grid lines (exact Reference 1 floor aesthetic!)
    const tileSize = 26;
    ctx.strokeStyle = 'rgba(176, 132, 126, 0.16)';
    ctx.lineWidth = 1;
    const startX = Math.floor(minX / tileSize) * tileSize;
    for (let x = startX; x <= maxX; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 314);
      ctx.lineTo(x, 846);
      ctx.stroke();
    }
    for (let y = 314; y <= 846; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(minX, y);
      ctx.lineTo(maxX, y);
      ctx.stroke();
    }

    // Bottom kitchen wood floor (y = 844..980)
    ctx.fillStyle = '#C99679';
    ctx.fillRect(minX, 844, spanW, BISTRO_WORLD_H - 844);

    // --- LAYER 2: OUTDOOR WOODEN TERRACE, BRICK/RAIL BOUNDARY & WELCOME MAT ---
    this._drawOutdoorTerrace(ctx);

    // Horizontal brick/cream waist wall + dark-brown wooden picket railing separating outdoor & indoor
    this._drawBoundaryWallAndRailing(ctx, minX, maxX, spanW);

    // Mint welcome mat right inside the archway!
    ctx.fillStyle = '#A9D4B1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, ARCHWAY_POS.x - 36, 336, 72, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Visible Decor: Peach Gingham Rug in center indoor hall
    if (eng.unlockedDecor.includes('woven_rug')) {
      ctx.save();
      ctx.fillStyle = '#FFF3DF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, 152, 514, 116, 68, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(243, 179, 157, 0.42)';
      for (let rx = 160; rx < 262; rx += 16) ctx.fillRect(rx, 518, 8, 60);
      for (let ry = 522; ry < 576; ry += 16) ctx.fillRect(156, ry, 108, 7);
      roundRectPath(ctx, 152, 514, 116, 68, 12);
      ctx.stroke();
      ctx.restore();
    }

    // Visible Decor: Warm Fairy Lights draped across indoor top wall
    if (eng.unlockedDecor.includes('fairy_lights')) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(14, 340);
      ctx.quadraticCurveTo(118, 354, 226, 340);
      ctx.stroke();
      [34, 72, 114, 156, 198].forEach((fx, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#FFE47A' : '#F5C4C8';
        ctx.beginPath();
        ctx.arc(fx, 344 + (i === 2 ? 5 : 2), 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }

    // --- LAYER 3: TOP-LEFT MILKSHAKE & COFFEE BAR, SIGNBOARD, TIP JAR & DECOR ---
    this._drawDrinkDispenserBar(ctx);
    drawBistroSignboard(ctx, SIGNBOARD_POS.x, SIGNBOARD_POS.y, eng.time);
    drawTipJar(ctx, TIP_JAR_POS.x, TIP_JAR_POS.y, eng.tipJarCoins, eng.getTipJarCap(), eng.time, eng.tipJarBounce);

    // Tip jar badge
    if (eng.tipJarCoins >= 5) {
      ctx.save();
      ctx.fillStyle = '#FFF3DF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      roundRectPath(ctx, TIP_JAR_POS.x - 24, TIP_JAR_POS.y - 38, 48, 17, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `800 9.5px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🍯 ${formatNumber(eng.tipJarCoins)}`, TIP_JAR_POS.x, TIP_JAR_POS.y - 29.5);
      ctx.restore();
    }

    // Visible Decor: Sunlit Monstera Corner & Vinyl Player
    if (eng.unlockedDecor.includes('potted_monstera')) {
      drawPottedBistroPlant(ctx, 28, 424, 0.72);
    }
    if (eng.unlockedDecor.includes('vinyl_player')) {
      ctx.save();
      ctx.translate(388, 468);
      ctx.fillStyle = '#C38D70';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      roundRectPath(ctx, -16, -12, 32, 24, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#534346';
      ctx.beginPath();
      ctx.arc(-3, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5C4C8';
      ctx.beginPath();
      ctx.arc(-3, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Archway back pillars (so cats walk right through the archway!)
    this._drawArchwayBack(ctx);

    // --- LAYER 4: Y-SORTED RENDER PASS (TABLES, CATS, WAITERS, PLANTS, TREES) ---
    const drawables = [];

    // Outdoor fluffy trees (Reference 2!)
    const outdoorTrees = [
      { x: 64, y: 62, scale: 1.15 },
      { x: 356, y: 54, scale: 1.1 },
      { x: 382, y: 156, scale: 1.05 },
      { x: 406, y: 266, scale: 0.9 },
    ];
    for (const tr of outdoorTrees) {
      drawables.push({
        y: tr.y + 22,
        draw: () => drawPastelTree(ctx, tr.x, tr.y, tr.scale),
      });
    }

    // Potted trees flanking lower indoor hall (exact Reference 1 placement!) & terrace corner!
    drawables.push({ y: 738, draw: () => drawPottedBistroPlant(ctx, 48, 718, 1.0) });
    drawables.push({ y: 738, draw: () => drawPottedBistroPlant(ctx, 372, 718, 1.0) });
    drawables.push({ y: 158, draw: () => drawPottedBistroPlant(ctx, 96, 138, 0.78) });

    // Tables (6 indoor + 2 outdoor terrace when unlocked)
    for (let idx = 0; idx < TABLE_LAYOUT.length; idx++) {
      const tbl = TABLE_LAYOUT[idx];
      if (tbl.isTerrace) {
        if (!eng.terraceUnlocked) continue;
        drawables.push({
          y: tbl.y,
          draw: () => this._drawDiningTable(ctx, tbl, true, idx),
        });
      } else {
        const unlocked = idx < eng.tablesUnlocked;
        drawables.push({
          y: tbl.y,
          draw: () => this._drawDiningTable(ctx, tbl, unlocked, idx),
        });
      }
    }

    // Customers (Y-sorted cleanly with tables so top-seated cats are behind table, bottom-seated cats in front!)
    for (const c of eng.customers) {
      drawables.push({
        y: c.y + 4,
        draw: () => {
          const isMoving = c.state === 'walking_in' || c.state === 'leaving';
          drawCat(ctx, {
            x: c.x,
            y: c.y,
            breedId: c.breedId,
            scale: 0.92,
            time: eng.time,
            bounce: c.bounce,
            happy: c.state === 'eating',
            isEating: c.state === 'eating',
            isWalking: isMoving,
            facing: c.facing || 'front',
          });
          // Eating dish right on the table in front of the cat
          if (c.state === 'eating') {
            const dishY = c.seatSide === 'bottom' ? c.y - 24 : c.y + 20;
            drawDishIcon(ctx, c.recipeId, c.x, dishY, 0.72, c.servedGolden);
          }
        },
      });
    }

    // Waiter cats carrying trays!
    for (const w of eng.waiters) {
      drawables.push({
        y: w.y + 5,
        draw: () => {
          drawCat(ctx, {
            x: w.x,
            y: w.y,
            breedId: w.breedId,
            scale: 0.92,
            time: eng.time,
            bounce: w.bounce,
            apronColor: '#8FB96B', // Cozy sage-green apron inspired by References 1 & 2!
            hatId: eng.equippedHat,
            isWalking: w.state !== 'idle',
            facing: w.facing || 'front',
            carryingRecipeId: w.carryingRecipeId,
            carryingGolden: w.carryingGolden,
          });
        },
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    // Foreground wooden archway top beam (so cats walk UNDER the arch!)
    this._drawArchwayTop(ctx);

    // --- LAYER 5: BOTTOM KITCHEN SERVING COUNTER & CHEF CATS ---
    this._drawKitchenCounterLine(ctx, minX, maxX, spanW);

    // --- LAYER 6: FLOATING GAMEPLAY INDICATORS (BUBBLES, TIMERS, UPGRADE ARROWS) ---
    this._drawCustomerOrderBubbles(ctx);
    this._drawStationIndicators(ctx);
  }

  _drawGrassTufts(ctx, coords) {
    ctx.strokeStyle = '#B8C97F';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const [gx, gy] of coords) {
      ctx.beginPath();
      ctx.moveTo(gx - 5, gy); ctx.lineTo(gx - 3, gy - 5);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 2, gy - 6);
      ctx.moveTo(gx + 5, gy); ctx.lineTo(gx + 7, gy - 5);
      ctx.stroke();
    }
  }

  _drawPathPawPrint(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(255, 243, 223, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-9, -6], [-3, -10], [4, -10], [10, -6]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _drawOutdoorTerrace(ctx) {
    const eng = this.engine;
    const { x, y, w, h } = TERRACE_BOUNDS;
    ctx.save();

    // Warm vertical wooden deck planks (exact Reference 2 outdoor terrace!)
    ctx.fillStyle = eng.terraceUnlocked ? '#BC8669' : '#C9A18B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Plank seam lines
    ctx.strokeStyle = 'rgba(121, 83, 77, 0.25)';
    ctx.lineWidth = 1.4;
    for (let px = x + 16; px < x + w - 4; px += 16) {
      ctx.beginPath();
      ctx.moveTo(px, y + 3);
      ctx.lineTo(px, y + h - 3);
      ctx.stroke();
    }

    // Top wooden crisscross lattice fence along terrace top edge (Reference 2!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#B77760';
    ctx.fillRect(x, y - 4, w, 14);
    ctx.strokeRect(x, y - 4, w, 14);
    ctx.beginPath();
    for (let lx = x + 6; lx < x + w - 12; lx += 22) {
      ctx.moveTo(lx, y - 4);
      ctx.lineTo(lx + 14, y + 10);
      ctx.moveTo(lx + 14, y - 4);
      ctx.lineTo(lx, y + 10);
    }
    ctx.stroke();

    // Locked terrace invitation card when not yet unlocked
    if (!eng.terraceUnlocked) {
      const cost = eng.getTerraceUnlockCost();
      const canAfford = cost !== null && eng.coins >= cost;
      const cx = x + w / 2;
      const cy = y + h / 2 + 6;
      ctx.fillStyle = 'rgba(255, 243, 223, 0.94)';
      ctx.strokeStyle = canAfford ? '#E85C54' : INK;
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, cx - 72, cy - 28, 144, 56, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = `800 11px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🌿 Outdoor Terrace', cx, cy - 10);

      ctx.fillStyle = canAfford ? '#4E9A5A' : '#9C786E';
      ctx.font = `900 11px ${CANVAS_FONT}`;
      ctx.fillText(`Expand · 🪙 ${formatNumber(cost)}`, cx, cy + 10);

      if (canAfford) {
        drawUpgradeArrowBadge(ctx, cx + 66, cy - 24, eng.time, true);
      }
    }

    ctx.restore();
  }

  _drawBoundaryWallAndRailing(ctx, minX, maxX, spanW) {
    const gapL = ARCHWAY_POS.x - 42;
    const gapR = ARCHWAY_POS.x + 42;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    // Lower warm sandstone brick wall (left of archway & right of archway)
    const drawBrickWall = (wx, ww) => {
      if (ww <= 0) return;
      ctx.fillStyle = '#D9B193';
      ctx.fillRect(wx, 304, ww, 26);
      ctx.strokeStyle = 'rgba(121, 83, 77, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(wx, 317);
      ctx.lineTo(wx + ww, 317);
      for (let bx = wx + 18; bx < wx + ww; bx += 22) {
        ctx.moveTo(bx, 304);
        ctx.lineTo(bx, 317);
        ctx.moveTo(bx - 11, 317);
        ctx.lineTo(bx - 11, 330);
      }
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(wx, 304, ww, 26);

      // Dark-brown wooden picket railing above brick wall (Reference 1 & 2!)
      ctx.fillStyle = '#8F6A62';
      ctx.fillRect(wx, 276, ww, 6);
      ctx.strokeRect(wx, 276, ww, 6);
      ctx.fillRect(wx, 294, ww, 5);
      ctx.strokeRect(wx, 294, ww, 5);
      for (let px = wx + 10; px < wx + ww - 4; px += 18) {
        ctx.fillRect(px, 276, 5, 28);
        ctx.strokeRect(px, 276, 5, 28);
      }
    };

    drawBrickWall(minX, gapL - minX);
    drawBrickWall(gapR, maxX - gapR);
    ctx.restore();
  }

  _drawArchwayBack(ctx) {
    const ax = ARCHWAY_POS.x;
    ctx.save();
    ctx.fillStyle = '#C38D70';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    // Left & right standing wood posts
    roundRectPath(ctx, ax - 48, 286, 12, 52, 4);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, ax + 36, 286, 12, 52, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawArchwayTop(ctx) {
    const ax = ARCHWAY_POS.x;
    ctx.save();
    // Rounded wooden archway curve (matching References 1 & 2!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(ax, 292, 42, Math.PI, 0);
    ctx.stroke();

    ctx.strokeStyle = '#C99375';
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.arc(ax, 292, 42, Math.PI, 0);
    ctx.stroke();

    // Inner highlight on arch
    ctx.strokeStyle = '#DFAD8F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ax, 292, 44, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  _drawDrinkDispenserBar(ctx) {
    const eng = this.engine;
    const st = eng.stations.find((s) => s.id === 'drink_bar');
    const lay = STATION_LAYOUT[st.slot];
    const x = lay.x;
    const y = lay.y;
    const w = lay.w;
    const h = lay.h;

    ctx.save();
    drawShadow(ctx, x, y + h * 0.45, w * 0.52, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';

    // Golden upgrade glow pulse
    if (st.upgradeGlow > 0) {
      ctx.fillStyle = `rgba(244, 198, 93, ${(st.upgradeGlow * 0.45).toFixed(2)})`;
      roundRectPath(ctx, x - w / 2 - 8, y - h / 2 - 8, w + 16, h + 16, 14);
      ctx.fill();
    }

    // Warm wooden counter base
    ctx.fillStyle = st.unlocked ? '#C99273' : '#D2B5A5';
    roundRectPath(ctx, x - w / 2, y - h / 2 + 8, w, h - 8, 8);
    ctx.fill();
    ctx.stroke();

    // Counter front panel trim
    ctx.fillStyle = st.unlocked ? '#B57D5F' : '#BEA090';
    roundRectPath(ctx, x - w / 2 + 4, y + 6, w - 8, h / 2 - 10, 5);
    ctx.fill();

    if (st.unlocked) {
      // 3 Cream Espresso/Milkshake Dispenser Machines (exact Reference 1 & 2 top-left bar!)
      const machineXs = [x - 52, x - 2, x + 48];
      for (let i = 0; i < 3; i++) {
        const mx = machineXs[i];
        // Machine base
        ctx.fillStyle = '#79676D';
        roundRectPath(ctx, mx - 17, y - 6, 34, 18, 4);
        ctx.fill();
        ctx.stroke();
        // Cream dispenser top hood
        ctx.fillStyle = '#FFF5D9';
        roundRectPath(ctx, mx - 16, y - 28, 32, 24, 5);
        ctx.fill();
        ctx.stroke();
        // Little dispenser nozzle + glass under it
        ctx.fillStyle = '#E08E79';
        ctx.fillRect(mx - 4, y - 5, 8, 5);
        ctx.fillStyle = i === 1 && st.activeOrderId ? '#F5C4C8' : '#FFFDF8';
        roundRectPath(ctx, mx - 5, y + 1, 10, 9, 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cute hanging "HOT" milkshake sign on right end of bar (exact Reference 1 & 2 charm!)
      ctx.fillStyle = '#FFFDF8';
      roundRectPath(ctx, x + w / 2 - 22, y - 52, 34, 38, 6);
      ctx.fill();
      ctx.stroke();
      drawDishIcon(ctx, 'berry_milkshake', x + w / 2 - 5, y - 37, 0.78, false);
      ctx.fillStyle = '#E85C54';
      ctx.font = `900 8.5px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HOT', x + w / 2 - 5, y - 20);

      // Finished ready drink resting on counter waiting for waiter pickup
      if (st.readyOrder) {
        drawDishIcon(ctx, st.readyOrder.recipeId, x, y + 10, 0.9, st.readyOrder.isGolden);
      }

      // Station level pill
      ctx.fillStyle = '#FFF3DF';
      roundRectPath(ctx, x - 28, y + 15, 56, 15, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `800 8.5px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Shake Lv.${st.level}`, x, y + 22.5);
    } else {
      // Locked Milkshake Bar preview card
      const cost = eng.getStationUpgradeCost('drink_bar');
      ctx.fillStyle = 'rgba(255, 243, 223, 0.94)';
      roundRectPath(ctx, x - 74, y - 16, 148, 36, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `800 9.5px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🥤 Shake & Coffee Bar', x, y - 4);
      ctx.fillStyle = eng.coins >= cost ? '#4E9A5A' : '#9C786E';
      ctx.font = `900 10px ${CANVAS_FONT}`;
      ctx.fillText(`🪙 ${formatNumber(cost)}`, x, y + 10);
    }

    ctx.restore();
  }

  _drawDiningTable(ctx, tbl, unlocked, idx) {
    const eng = this.engine;
    ctx.save();
    ctx.translate(tbl.x, tbl.y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    const w = tbl.w || 96;
    const h = tbl.h || 40;

    if (!unlocked) {
      // Soft dashed outline for unlockable indoor table
      const isNext = idx === eng.tablesUnlocked;
      const cost = isNext ? eng.getNextTableCost() : null;
      ctx.fillStyle = 'rgba(255, 243, 223, 0.48)';
      ctx.setLineDash([5, 4]);
      roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      if (isNext && cost !== null) {
        ctx.fillStyle = INK;
        ctx.font = `800 9.5px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🪑 Table · 🪙 ${formatNumber(cost)}`, 0, 0);
      }
      ctx.restore();
      return;
    }

    drawShadow(ctx, 0, h / 2 + 5, w * 0.5, 7);

    // Cute wooden stools at each seat (matching References 1 & 2!)
    for (const seat of tbl.seats) {
      ctx.fillStyle = '#B87C64';
      roundRectPath(ctx, seat.dx - 11, seat.dy - 6, 22, 13, 4);
      ctx.fill();
      ctx.stroke();
    }

    // Table legs / underside shadow
    ctx.fillStyle = '#B88366';
    roundRectPath(ctx, -w / 2 + 3, -h / 2 + 5, w - 6, h, 6);
    ctx.fill();
    ctx.stroke();

    // Warm cream-oak tabletop
    ctx.fillStyle = tbl.isTerrace ? '#E2BD96' : '#F4D9B6';
    roundRectPath(ctx, -w / 2, -h / 2, w, h - 4, 6);
    ctx.fill();
    ctx.stroke();

    // Pink-and-white checkered gingham placemats (iconic Reference 1 detail!)
    if (!tbl.isTerrace) {
      const matPositions = w >= 92 ? [-w * 0.24, w * 0.24] : [0];
      for (const mx of matPositions) {
        const mw = 28;
        const mh = 22;
        ctx.save();
        ctx.translate(mx - mw / 2, -mh / 2 - 2);
        ctx.fillStyle = '#FFFDF9';
        roundRectPath(ctx, 0, 0, mw, mh, 3);
        ctx.fill();
        // Pink gingham stripes
        ctx.fillStyle = 'rgba(245, 166, 186, 0.58)';
        for (let gx = 4; gx < mw; gx += 8) ctx.fillRect(gx, 0, 4, mh);
        for (let gy = 4; gy < mh; gy += 8) ctx.fillRect(0, gy, mw, 4);
        ctx.strokeStyle = 'rgba(121, 83, 77, 0.45)';
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, 0, 0, mw, mh, 3);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  _drawKitchenCounterLine(ctx, minX, maxX, spanW) {
    const eng = this.engine;
    ctx.save();

    // Long continuous warm wooden kitchen counter across bottom (Reference 1!)
    ctx.fillStyle = '#C99273';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(minX, 836, spanW, 24);
    ctx.beginPath();
    ctx.moveTo(minX, 836); ctx.lineTo(maxX, 836);
    ctx.moveTo(minX, 860); ctx.lineTo(maxX, 860);
    ctx.stroke();

    // Soft highlight strip along top counter lip
    ctx.fillStyle = '#E6BC9A';
    ctx.fillRect(minX, 838, spanW, 6);

    // Draw the 4 bottom kitchen stations + Chef cats standing behind counter!
    for (let i = 0; i < 4; i++) {
      const st = eng.stations[i];
      const def = STATIONS[i];
      const lay = STATION_LAYOUT[i];
      const x = lay.x;
      const y = lay.y;

      ctx.save();
      if (st.upgradeGlow > 0) {
        ctx.fillStyle = `rgba(244, 198, 93, ${(st.upgradeGlow * 0.48).toFixed(2)})`;
        roundRectPath(ctx, x - 44, y - 48, 88, 94, 14);
        ctx.fill();
      }

      // Station mat / appliance zone behind counter
      ctx.fillStyle = st.unlocked ? '#FFF3DF' : 'rgba(255, 243, 223, 0.6)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, x - 40, y - 34, 80, 74, 12);
      ctx.fill();
      ctx.stroke();

      // Colored station accent strip
      ctx.fillStyle = st.unlocked ? def.color : '#D8C7BC';
      roundRectPath(ctx, x - 36, y - 30, 72, 16, 7);
      ctx.fill();

      if (st.unlocked) {
        // Chef kitty standing proudly at the station (Reference 1 bottom row!)
        drawCat(ctx, {
          x,
          y: y + 6,
          breedId: st.chefBreed,
          scale: 0.94,
          time: eng.time,
          bounce: st.chefBounce,
          apronColor: '#8FB96B',
          hatId: eng.equippedHat === 'none' ? 'toque' : eng.equippedHat,
          happy: Boolean(st.isGolden),
          isCooking: Boolean(st.activeOrderId),
          facing: 'front',
        });

        // Dish icon plaque on counter lip
        const displayRecipe = st.activeRecipeId || st.readyOrder?.recipeId || def.recipes[0];
        ctx.fillStyle = '#FFFDF8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        roundRectPath(ctx, x - 16, y - 46, 32, 28, 7);
        ctx.fill();
        ctx.stroke();
        drawDishIcon(ctx, displayRecipe, x, y - 32, 0.82, st.isGolden || st.readyOrder?.isGolden);

        // Station short name & level badge
        ctx.fillStyle = '#FFF3DF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        roundRectPath(ctx, x - 35, y + 26, 70, 16, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = `800 8.5px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${def.shortName} ${st.level}`, x, y + 34);
      } else {
        const cost = eng.getStationUpgradeCost(st.id);
        ctx.fillStyle = INK;
        ctx.font = `800 9.5px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(def.shortName, x, y - 4);
        ctx.fillStyle = eng.coins >= cost ? '#4E9A5A' : '#9C786E';
        ctx.font = `900 10px ${CANVAS_FONT}`;
        ctx.fillText(`🪙 ${formatNumber(cost)}`, x, y + 14);
      }

      ctx.restore();
    }

    ctx.restore();
  }

  _drawCustomerOrderBubbles(ctx) {
    const eng = this.engine;
    const bubbles = [];
    for (const c of eng.customers) {
      if (c.state !== 'waiting' && c.state !== 'cooking') continue;
      const qty = Math.max(1, c.remainingQty ?? c.qty ?? 1);
      bubbles.push({
        customer: c,
        x: c.x + (c.seatSide === 'bottom' ? 14 : 16),
        y: c.y - 38 + Math.sin(eng.time * 3 + c.patienceWave) * 1.8,
        qty,
      });
    }

    // Gentle de-overlap pass so neighboring speech bubbles stay crisp and readable!
    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const a = bubbles[i];
        const b = bubbles[j];
        if (Math.abs(a.y - b.y) < 30 && Math.abs(a.x - b.x) < 38) {
          const push = (38 - Math.abs(a.x - b.x)) * 0.5;
          if (a.x <= b.x) {
            a.x -= push;
            b.x += push;
          } else {
            a.x += push;
            b.x -= push;
          }
        }
      }
    }

    for (const b of bubbles) {
      const c = b.customer;
      const highlight = c.isVip || (eng.tutorialStep === 0 && c.state === 'waiting');
      drawSpeechBubble(ctx, b.x, b.y, c.recipeId, b.qty, highlight);

      // VIP Craving countdown mini-bar above bubble
      if (c.isVip && c.vipCravingTimer > 0) {
        const pct = Math.max(0, Math.min(1, c.vipCravingTimer / Math.max(1, c.vipCravingMax)));
        ctx.save();
        ctx.fillStyle = '#FFF3DF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        roundRectPath(ctx, b.x - 16, b.y - 29, 32, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#F4C65D';
        roundRectPath(ctx, b.x - 15, b.y - 28, 30 * pct, 4, 2);
        ctx.fill();
        roundRectPath(ctx, b.x - 16, b.y - 29, 32, 6, 3);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawStationIndicators(ctx) {
    const eng = this.engine;
    for (const st of eng.stations) {
      const lay = STATION_LAYOUT[st.slot];
      const def = STATIONS[st.slot];
      const cost = eng.getStationUpgradeCost(st.id);
      const canAfford = cost !== null && eng.coins >= cost;

      // Cooking progress pie timer (matching Reference 1 yellow pie clock!)
      if (st.unlocked && st.activeOrderId) {
        const timerX = lay.isTopBar ? lay.x - 36 : lay.x;
        const timerY = lay.isTopBar ? lay.y - 12 : lay.y - 54;
        drawPieTimer(ctx, timerX, timerY, st.cookProgress, st.isGolden);
        // Sizzle tap pips
        if (st.sizzleTaps > 0 && !st.isGolden) {
          ctx.save();
          ctx.fillStyle = '#F4C65D';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          for (let p = 0; p < st.sizzleTaps; p++) {
            ctx.beginPath();
            ctx.arc(timerX - 8 + p * 8, timerY - 15, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Gentle non-blocking farm ingredient shortage indicator
      if (st.unlocked) {
        const primaryRec = RECIPES[def.recipes[0]];
        if (primaryRec && eng.pantryShortages[primaryRec.cropId]) {
          const sx = lay.isTopBar ? lay.x - lay.w * 0.44 : lay.x - 30;
          const sy = lay.isTopBar ? lay.y - 26 : lay.y - 36;
          ctx.save();
          ctx.fillStyle = 'rgba(255, 243, 223, 0.95)';
          ctx.strokeStyle = '#E08B55';
          ctx.lineWidth = 1.8;
          roundRectPath(ctx, sx - 13, sy - 9, 26, 18, 9);
          ctx.fill();
          ctx.stroke();
          ctx.font = `700 10px ${CANVAS_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(CROPS[primaryRec.cropId]?.emoji || '🌱', sx, sy + 0.5);
          ctx.restore();
        }
      }

      // Coral-red circular Upgrade Arrow Badge when affordable (exact Reference 1 cue!)
      if (canAfford) {
        const badgeX = lay.isTopBar ? lay.x + lay.w * 0.48 : lay.x + lay.w * 0.36;
        const badgeY = lay.isTopBar ? lay.y - 52 : lay.y - 36;
        drawUpgradeArrowBadge(ctx, badgeX, badgeY, eng.time, !st.unlocked);
      }
    }
  }

  // ==================== SCENE 2: SPROUT MEADOW FARM (REFERENCE 3) ====================

  _renderMeadow(ctx, minX, maxX, spanW) {
    const eng = this.engine;

    // 1. Pastel olive-lime grass meadow (exact Reference 3 background #D6E4A4!)
    ctx.fillStyle = '#D6E4A4';
    ctx.fillRect(minX, 0, spanW, MEADOW_WORLD_H);

    // Subtle 3-stroke grass tufts scattered organically across meadow
    this._drawGrassTufts(ctx, [
      [212, 26], [208, 122], [116, 390], [220, 490], [92, 540], [344, 548],
      [210, 668], [74, 718], [346, 720], [164, 214], [276, 214],
    ]);

    // Cute pastel 4-leaf clovers between soil beds (exact Reference 3 accents!)
    drawClover(ctx, 198, 456, 1.05);
    drawClover(ctx, 326, 546, 1.0);
    drawClover(ctx, 98, 536, 0.82);

    // 2. Top wooden post-and-rail fence (exact Reference 3!)
    this._drawMeadowTopFence(ctx, minX, maxX);

    // Visible Decor: Froggy Birdbath & Blossom Meadow Arch
    if (eng.unlockedDecor.includes('flower_arch')) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#F5C4C8';
      ctx.beginPath();
      ctx.arc(210, 88, 36, Math.PI, 0);
      ctx.stroke();
      [178, 194, 210, 226, 242].forEach((fx, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#FFB5C8' : '#FFF3DF';
        ctx.beginPath();
        ctx.arc(fx, 56 + Math.abs(i - 2) * 8, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }
    if (eng.unlockedDecor.includes('garden_fountain')) {
      ctx.save();
      ctx.translate(210, 88);
      drawShadow(ctx, 0, 12, 20, 5);
      ctx.fillStyle = '#A9D4B1';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B8E5F2';
      ctx.beginPath();
      ctx.ellipse(0, 3, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Reference 3 Iconic Farm Props (exact composition!)
    // White cat-head ceramic planter top-left by fence
    drawCatHeadPlanter(ctx, PLANTER_POS.x, PLANTER_POS.y);

    // Stacked wooden produce crates (interactive Organic Compost!)
    drawStackedProduceCrates(ctx, COMPOST_POS.x, COMPOST_POS.y, eng.compostCooldown <= 0, eng.compostCooldown);

    // Open wooden garden shed with trowel, pot & hanging yellow gloves top-right
    drawGardenShed(ctx, SHED_POS.x, SHED_POS.y);

    // 4. All 9 Staggered 2x2 Soil Beds (exact 1-2-1-2-1-2 rhythm from Reference 3!)
    for (let bedIdx = 0; bedIdx < BED_LAYOUT.length; bedIdx++) {
      const bed = BED_LAYOUT[bedIdx];
      const unlocked = bedIdx < eng.bedsUnlocked;
      this._drawSoilBed(ctx, bed, bedIdx, unlocked);
    }

    // 5. Middle-Left Harvest Basket & Middle-Right Tree Stump with Sprout Pot (Reference 3!)
    const readyCount = eng.getReadyCropCount();
    drawHarvestBasket(ctx, BASKET_POS.x, BASKET_POS.y, readyCount);
    if (readyCount > 0) {
      ctx.save();
      ctx.fillStyle = '#E85C54';
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(BASKET_POS.x + 19, BASKET_POS.y - 12, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 9.5px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(readyCount), BASKET_POS.x + 19, BASKET_POS.y - 11.5);
      ctx.restore();
    }

    this._drawSeedStump(ctx, STUMP_POS.x, STUMP_POS.y);

    // Bottom Bamboo Watering Well (tap to water all!)
    drawBambooWell(ctx, WELL_POS.x, WELL_POS.y, eng.time);

    // 6. Y-Sorted Crops & Sprout Buddies
    const farmEntities = [];
    for (const p of eng.plots) {
      if (p.bedIdx >= eng.bedsUnlocked || !p.cropId) continue;
      const pos = eng.getPlotWorldPos(p);
      farmEntities.push({
        y: pos.y,
        draw: () => {
          drawCropSprite(ctx, p.cropId, pos.x, pos.y, p.progress, eng.time, p.bounce, p.golden);
          // Subtle growth progress mini-bar while growing
          if (p.progress < 1) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 243, 223, 0.86)';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.2;
            roundRectPath(ctx, pos.x - 14, pos.y + 11, 28, 5, 2.5);
            ctx.fill();
            ctx.fillStyle = p.watered ? '#6DC4D8' : '#89C45E';
            roundRectPath(ctx, pos.x - 13, pos.y + 12, 26 * p.progress, 3, 1.5);
            ctx.fill();
            roundRectPath(ctx, pos.x - 14, pos.y + 11, 28, 5, 2.5);
            ctx.stroke();
            ctx.restore();
          } else {
            drawStarSparkle(ctx, pos.x + 12, pos.y - 12, p.golden ? 5 : 3.6, p.golden ? '#F4C65D' : '#FFF49E');
          }
        },
      });
    }

    for (const hid of ['pip', 'mochi_sprout']) {
      const h = eng.helpers[hid];
      if (h.level <= 0) continue;
      farmEntities.push({
        y: h.y + 4,
        draw: () =>
          drawSproutBuddy(ctx, {
            x: h.x,
            y: h.y,
            type: hid,
            time: eng.time,
            bounce: h.bounce,
            hatId: hid === 'pip' ? eng.equippedHat : null,
          }),
      });
    }

    farmEntities.sort((a, b) => a.y - b.y);
    for (const ent of farmEntities) ent.draw();

    // 7. Drifting Weather Magic Cloud (Rain/Sun 2x growth bonus!)
    if (eng.weather) {
      this._drawWeatherCloud(ctx, eng.weather);
    }
  }

  _drawMeadowTopFence(ctx, minX, maxX) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    const drawFenceSpan = (fx1, fx2) => {
      // Horizontal rails
      ctx.fillStyle = '#C9A284';
      ctx.fillRect(fx1, 28, fx2 - fx1, 6);
      ctx.strokeRect(fx1, 28, fx2 - fx1, 6);
      ctx.fillRect(fx1, 44, fx2 - fx1, 6);
      ctx.strokeRect(fx1, 44, fx2 - fx1, 6);
      // Vertical posts
      for (let px = fx1 + 6; px <= fx2 - 14; px += 38) {
        ctx.fillStyle = '#D5B092';
        roundRectPath(ctx, px, 16, 14, 42, 4);
        ctx.fill();
        ctx.stroke();
      }
    };

    // Left fence span & right fence span with charming open meadow center gap (Reference 3!)
    drawFenceSpan(minX, 118);
    drawFenceSpan(296, maxX);
    ctx.restore();
  }

  _drawSoilBed(ctx, bed, bedIdx, unlocked) {
    const eng = this.engine;
    ctx.save();
    ctx.translate(bed.x, bed.y);

    if (!unlocked) {
      const isNext = bedIdx === eng.bedsUnlocked;
      const cost = isNext ? eng.getNextBedCost() : null;
      ctx.fillStyle = 'rgba(205, 178, 152, 0.45)';
      ctx.strokeStyle = isNext && cost !== null && eng.coins >= cost ? '#E85C54' : 'rgba(121, 83, 77, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      roundRectPath(ctx, -56, -34, 112, 68, 12);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      if (isNext && cost !== null) {
        ctx.fillStyle = '#FFF3DF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        roundRectPath(ctx, -53, -13, 106, 26, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = eng.coins >= cost ? '#4E9A5A' : INK;
        ctx.font = `800 9.5px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🌱 Bed · 🪙 ${formatNumber(cost)}`, 0, 0);
      }
      ctx.restore();
      return;
    }

    // Soft feathery pastel-tan soil rectangle (exact Reference 3 soil texture!)
    ctx.fillStyle = 'rgba(208, 176, 150, 0.55)';
    roundRectPath(ctx, -60, -37, 120, 74, 14);
    ctx.fill();

    ctx.fillStyle = '#D2B198';
    roundRectPath(ctx, -56, -33, 112, 66, 10);
    ctx.fill();

    // Subtle wooden/soil cross divider creating 4 cozy 2x2 slots
    ctx.strokeStyle = '#BD987E';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, 0); ctx.lineTo(48, 0);
    ctx.moveTo(0, -27); ctx.lineTo(0, 27);
    ctx.stroke();

    // Wet sheen on watered plots
    for (let slot = 0; slot < 4; slot++) {
      const plot = eng.plots[bedIdx * 4 + slot];
      const off = PLOT_OFFSETS[slot];
      if (plot?.watered) {
        ctx.fillStyle = 'rgba(130, 96, 78, 0.22)';
        ctx.beginPath();
        ctx.ellipse(off.dx, off.dy + 4, 18, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawSeedStump(ctx, x, y) {
    const eng = this.engine;
    const crop = CROPS[eng.selectedSeed] || CROPS.carrot;
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 17, 29, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';

    // Warm wide tree stump (matching Reference 3 middle-right stump!)
    ctx.fillStyle = '#B88D70';
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.lineTo(-29, 14);
    ctx.quadraticCurveTo(0, 22, 29, 14);
    ctx.lineTo(25, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream wood-ring top surface
    ctx.fillStyle = '#F7E7CE';
    ctx.beginPath();
    ctx.ellipse(0, -1, 25, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(121, 83, 77, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -1, 17, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Cute white pot with sprouting active seed indicator!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.ellipse(0, -2, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9D7557';
    ctx.beginPath();
    ctx.ellipse(0, -4, 7.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Baby sprout leaves rising out of pot
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(0, -4); ctx.lineTo(0, -17);
    ctx.stroke();
    ctx.fillStyle = '#8BC45E';
    ctx.beginPath();
    ctx.ellipse(-6, -18, 6, 3.2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(6, -19, 6, 3.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Active seed pill below stump
    ctx.fillStyle = '#FFF3DF';
    roundRectPath(ctx, -28, 17, 56, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `800 8.5px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${crop.emoji} ${crop.shortName}`, 0, 25);

    ctx.restore();
  }

  _drawWeatherCloud(ctx, w) {
    ctx.save();
    ctx.translate(w.x, w.y + Math.sin(this.engine.time * 3) * 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = w.type === 'rain' ? '#EBF6FC' : '#FFF7CE';
    ctx.beginPath();
    ctx.arc(-14, 0, 12, 0, Math.PI * 2);
    ctx.arc(0, -7, 15, 0, Math.PI * 2);
    ctx.arc(14, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `800 10px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(w.type === 'rain' ? '🌧️ 2x!' : '☀️ 2x!', 0, 1);
    ctx.restore();
  }

  // ==================== EFFECTS LAYER ====================

  _renderEffects(ctx) {
    const eng = this.engine;
    for (const fx of eng.effects) {
      if (fx.scene !== eng.activeScene) continue;
      const t = Math.min(1, fx.age / Math.max(0.01, fx.duration));
      const alpha = 1 - t * t;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);

      if (fx.kind === 'coin_float') {
        const y = fx.y - t * 32;
        ctx.font = `900 12.5px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = '#FFFDF8';
        ctx.strokeText(fx.text, fx.x, y);
        ctx.fillStyle = INK;
        ctx.fillText(fx.text, fx.x, y);
      } else if (fx.kind === 'coin_arc') {
        const x = fx.x + fx.vx * t * 0.85;
        const y = fx.y + fx.vy * t + 95 * t * t;
        ctx.fillStyle = '#F4C65D';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x, y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (fx.kind === 'sparkle') {
        const r = 6 + t * 14;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + t * 1.4;
          drawStarSparkle(ctx, fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r, 4.5 * (1 - t * 0.5), fx.color || '#F4C65D');
        }
      } else if (fx.kind === 'heart') {
        const y = fx.y - t * 24;
        ctx.fillStyle = '#F28599';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx.x, y + 4);
        ctx.bezierCurveTo(fx.x - 8, y - 3, fx.x - 7, y - 10, fx.x, y - 5);
        ctx.bezierCurveTo(fx.x + 7, y - 10, fx.x + 8, y - 3, fx.x, y + 4);
        ctx.fill();
        ctx.stroke();
      } else if (fx.kind === 'tap_ring') {
        ctx.strokeStyle = fx.color || '#F4C65D';
        ctx.lineWidth = 3 * (1 - t);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, 10 + t * 26, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === 'water') {
        ctx.fillStyle = '#7FD0E8';
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          ctx.beginPath();
          ctx.arc(fx.x + Math.cos(a) * (4 + t * 16), fx.y + Math.sin(a) * (4 + t * 12), 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }
}
