import { STATIONS, CROPS, RECIPES, PALETTE, formatNumber } from './data.js';
import {
  WORLD_W,
  WORLD_H,
  BISTRO_WORLD_H,
  MEADOW_WORLD_H,
  ARCHWAY_POS,
  SIGNBOARD_POS,
  TERRACE_BOUNDS,
  BOOST_MASCOT_POS,
  TIP_JAR_POS,
  SERVICE_COUNTER_BOUNDS,
  COUNTER_PROPS,
  WALKUP_SLOTS,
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
  drawPosRegister,
  drawOrderPhone,
  drawDeliveryScooter,
  drawBoostMascot,
  drawSteamPuff,
  drawCoinFloatBadge,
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
    this._lastBubbles = []; // Exact de-overlapped bubble hitboxes (fixes Audit Bug #11)

    // Per-scene smooth vertical camera pan & zoom state
    this.camera = {
      bistro: { y: 340, targetY: 340, zoom: 1.0, targetZoom: 1.0 },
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

    const fitWidthScale = width / WORLD_W;
    const fitHeightScale = height / WORLD_H;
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
      // Frame the bustling Service Counter, Walk-Up Queue & U-Shaped Kitchen immediately on launch!
      const visibleH = this.cssH / Math.max(0.1, this.baseScale * cam.targetZoom);
      cam.targetY = Math.max(0, BISTRO_WORLD_H - visibleH - 4);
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

  _getStationBadgePos(st, lay) {
    if (lay.zone === 'left_prep') {
      return { x: lay.x + lay.w * 0.44, y: lay.y - lay.h * 0.42 };
    }
    if (lay.zone === 'right_dispenser') {
      return { x: lay.x - lay.w * 0.42, y: lay.y - lay.h * 0.42 };
    }
    return { x: lay.x + lay.w * 0.36, y: lay.y - lay.h * 0.48 };
  }

  hitTest(wx, wy) {
    const eng = this.engine;

    // 0. Lucky Paw Gift Balloon (clickable in BOTH scenes!)
    if (eng.balloon && Math.hypot(wx - eng.balloon.x, wy - (eng.balloon.y + 4)) <= 36) {
      return { kind: 'balloon' };
    }

    if (eng.activeScene === 'bistro') {
      // 1. Honey-Paw Tip Jar & POS Cash Register (both collect tips!)
      if (Math.hypot(wx - TIP_JAR_POS.x, wy - TIP_JAR_POS.y) <= 30) {
        return { kind: 'tip_jar' };
      }
      if (Math.hypot(wx - COUNTER_PROPS.pos.x, wy - COUNTER_PROPS.pos.y) <= 26) {
        return { kind: 'pos_register' };
      }
      if (Math.hypot(wx - COUNTER_PROPS.phone.x, wy - COUNTER_PROPS.phone.y) <= 24) {
        return { kind: 'order_phone' };
      }

      // 2. Cozy Boost Mascot (+XXX% indicator)
      if (Math.abs(wx - BOOST_MASCOT_POS.x) <= 44 && Math.abs(wy - BOOST_MASCOT_POS.y) <= 34) {
        return { kind: 'boost_mascot' };
      }

      // 3. Station Upgrade Arrow badges
      for (const st of eng.stations) {
        const lay = STATION_LAYOUT[st.slot];
        const cost = eng.getStationUpgradeCost(st.id);
        const canAfford = cost !== null && eng.coins >= cost;
        if (canAfford) {
          const bp = this._getStationBadgePos(st, lay);
          if (Math.hypot(wx - bp.x, wy - bp.y) <= 18) {
            return { kind: 'station_upgrade', stationId: st.id };
          }
        }
      }

      // 4. U-Shaped Kitchen Stations
      for (const st of eng.stations) {
        const lay = STATION_LAYOUT[st.slot];
        if (Math.abs(wx - lay.x) <= lay.w * 0.56 && Math.abs(wy - lay.y) <= lay.h * 0.56) {
          return { kind: 'station', stationId: st.id };
        }
      }

      // 5. Rendered de-overlapped customer order speech bubbles (fixes Audit Bug #11)
      for (let i = this._lastBubbles.length - 1; i >= 0; i--) {
        const b = this._lastBubbles[i];
        if (Math.abs(wx - b.x) <= 23 && Math.abs(wy - b.y) <= 22) {
          return { kind: 'customer', customerId: b.customerId };
        }
      }

      // 6. Customers (walk-up, tables, terrace, and delivery scooters)
      for (let i = eng.customers.length - 1; i >= 0; i--) {
        const c = eng.customers[i];
        const hitRadius = c.customerKind === 'delivery' ? 30 : 25;
        if (Math.hypot(wx - c.x, wy - c.y) <= hitRadius) {
          return { kind: 'customer', customerId: c.id };
        }
      }

      // 7. Outdoor Wooden Terrace unlock plaque
      if (!eng.terraceUnlocked) {
        const tx = TERRACE_BOUNDS.x + TERRACE_BOUNDS.w / 2;
        const ty = TERRACE_BOUNDS.y + TERRACE_BOUNDS.h / 2;
        if (Math.abs(wx - tx) <= 84 && Math.abs(wy - ty) <= 58) {
          return { kind: 'locked_terrace' };
        }
      }

      // 8. Locked indoor tables hint
      for (let i = eng.tablesUnlocked; i < INDOOR_TABLE_COUNT; i++) {
        const tbl = TABLE_LAYOUT[i];
        if (Math.abs(wx - tbl.x) <= 46 && Math.abs(wy - tbl.y) <= 26) {
          return { kind: 'locked_table', tableIdx: i };
        }
      }

      return null;
    }

    // Sprout Meadow hit testing
    if (eng.weather && Math.hypot(wx - eng.weather.x, wy - eng.weather.y) <= 44) {
      return { kind: 'weather' };
    }
    if (Math.hypot(wx - COMPOST_POS.x, wy - COMPOST_POS.y) <= 36) {
      return { kind: 'compost' };
    }
    if (Math.hypot(wx - WELL_POS.x, wy - WELL_POS.y) <= 34) {
      return { kind: 'well' };
    }
    if (Math.hypot(wx - BASKET_POS.x, wy - BASKET_POS.y) <= 34) {
      return { kind: 'basket' };
    }
    if (Math.hypot(wx - STUMP_POS.x, wy - STUMP_POS.y) <= 34) {
      return { kind: 'stump' };
    }
    for (const hid of ['pip', 'mochi_sprout']) {
      const h = eng.helpers[hid];
      if (h.level > 0 && Math.hypot(wx - h.x, wy - h.y) <= 24) {
        return { kind: 'buddy', helperId: hid };
      }
    }
    for (const p of eng.plots) {
      if (p.bedIdx >= eng.bedsUnlocked) continue;
      const pos = eng.getPlotWorldPos(p);
      if (Math.abs(wx - pos.x) <= 27 && Math.abs(wy - pos.y) <= 21) {
        return { kind: 'plot', plotId: p.id };
      }
    }
    for (let b = eng.bedsUnlocked; b < BED_LAYOUT.length; b++) {
      const bed = BED_LAYOUT[b];
      if (Math.abs(wx - bed.x) <= 58 && Math.abs(wy - bed.y) <= 38) {
        return { kind: 'locked_bed', bedIdx: b };
      }
    }

    return null;
  }

  render(dt = 1 / 60) {
    const ctx = this.ctx;
    const eng = this.engine;
    const cam = this.camera[eng.activeScene];

    // Frame-rate-independent smooth camera interpolation (fixes Audit Bug #9)
    const safeDt = Math.min(0.1, Math.max(0.001, Number(dt) || 1 / 60));
    const easeY = 1 - Math.exp(-14 * safeDt);
    const easeZ = 1 - Math.exp(-12 * safeDt);
    cam.y += (cam.targetY - cam.y) * easeY;
    cam.zoom += (cam.targetZoom - cam.zoom) * easeZ;
    this._syncTransform();

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Distinct scene outer matte color (fixes Audit Bug #16)
    ctx.fillStyle = eng.activeScene === 'bistro' ? PALETTE.cream : PALETTE.grass;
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
      this._lastBubbles = [];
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

    // World-space visual effects (outlined coin floats, arcs, sparkles, hearts, steam puffs, harvest/water pops)
    this._renderEffects(ctx);
    ctx.restore();

    // Screen-space Cozy Flow Combo Pill anchored cleanly at bottom-right (never collides with top toast!)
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
    // Anchored bottom-right cleanly above dock, zero overlap with top toast or floating HUD rails!
    const bx = this.cssW - 64;
    const by = this.cssH - 22;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 245, 228, 0.96)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, bx - 52, by - 14, 104, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 198, 93, 0.55)';
    roundRectPath(ctx, bx - 44, by + 7, 88 * pct, 4, 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.font = `900 11px ${CANVAS_FONT}`;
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
      grad.addColorStop(0, 'rgba(32, 36, 74, 0.40)');
      grad.addColorStop(0.5, 'rgba(42, 46, 86, 0.28)');
      grad.addColorStop(1, 'rgba(38, 34, 68, 0.30)');
      ctx.fillStyle = grad;
      ctx.fillRect(minX, 0, spanW, worldH);
    }

    const lanternY = eng.activeScene === 'bistro' ? 286 : 44;
    ctx.strokeStyle = 'rgba(107, 72, 66, 0.55)';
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
        const fy = 120 + Math.sin(eng.time * 1.4 + i * 1.7) * 28 + (i % 5) * 150;
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(eng.time * 2.4 + i * 1.3));
        ctx.fillStyle = `rgba(255, 242, 138, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // ==================== SCENE 1: 3-ZONE COZY BISTRO + U-SHAPED KITCHEN ====================

  _drawCheckeredCreamFloor(ctx, minX, maxX, topY, bottomY) {
    // Cozy warm-cream diamond/checkered tile floor matching the reference image!
    ctx.fillStyle = PALETTE.creamTileA;
    ctx.fillRect(minX, topY, maxX - minX, bottomY - topY);

    const tile = 28;
    ctx.fillStyle = PALETTE.creamTileB;
    const startCol = Math.floor(minX / tile);
    const endCol = Math.ceil(maxX / tile);
    const startRow = Math.floor(topY / tile);
    const endRow = Math.ceil(bottomY / tile);

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const cx = col * tile + tile * 0.5;
        const cy = row * tile + tile * 0.5;
        if (cy + tile * 0.5 < topY || cy - tile * 0.5 > bottomY) continue;
        if ((row + col) % 2 === 0) {
          // Soft rounded diamond motif inside alternating tiles
          ctx.beginPath();
          ctx.moveTo(cx, cy - tile * 0.44);
          ctx.lineTo(cx + tile * 0.44, cy);
          ctx.lineTo(cx, cy + tile * 0.44);
          ctx.lineTo(cx - tile * 0.44, cy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  _renderBistro(ctx, minX, maxX, spanW) {
    const eng = this.engine;

    // --- LAYER 1: TOP DELIVERY ROAD, OUTDOOR LAWN, PAW PATH & WARM CHECKERED FLOOR ---
    // Top lawn strip (y = 0..42)
    ctx.fillStyle = '#BFE09A';
    ctx.fillRect(minX, 0, spanW, 42);

    // Sidewalk curb + periwinkle-blue paved Delivery Scooter Lane (y = 42..112, matching reference!)
    ctx.fillStyle = '#E8DFD3';
    ctx.fillRect(minX, 34, spanW, 12);
    ctx.fillStyle = PALETTE.roadBlue;
    ctx.fillRect(minX, 46, spanW, 66);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(minX, 46); ctx.lineTo(maxX, 46);
    ctx.moveTo(minX, 112); ctx.lineTo(maxX, 112);
    ctx.stroke();

    // Subtle road lane dashes
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.52)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(minX, 79);
    ctx.lineTo(maxX, 79);
    ctx.stroke();
    ctx.restore();

    // 4 cute curb bollards along top sidewalk (reference touch!)
    for (const bx of [92, 194, 296, 392]) {
      ctx.save();
      drawShadow(ctx, bx, 45, 9, 3);
      ctx.fillStyle = '#B7ABA3';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      roundRectPath(ctx, bx - 6, 12, 12, 32, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE79A';
      ctx.fillRect(bx - 4.5, 16, 9, 5);
      ctx.restore();
    }

    // Outdoor lawn below delivery curb (y = 112..314)
    ctx.fillStyle = '#D6E4A4';
    ctx.fillRect(minX, 112, spanW, 202);
    this._drawGrassTufts(ctx, [
      [212, 148], [344, 198], [392, 232], [218, 250], [334, 142],
    ]);

    // Peach-pink outdoor entrance path to archway
    const pathLeft = ARCHWAY_POS.x - 42;
    const pathW = 84;
    ctx.fillStyle = '#F5B9AE';
    ctx.fillRect(pathLeft, 112, pathW, 224);
    ctx.fillStyle = '#F9CFC6';
    ctx.fillRect(pathLeft + 6, 112, pathW - 12, 224);
    this._drawPathPawPrint(ctx, ARCHWAY_POS.x - 4, 152, 0.9);
    this._drawPathPawPrint(ctx, ARCHWAY_POS.x + 6, 224, 0.95);
    this._drawPathPawPrint(ctx, ARCHWAY_POS.x - 4, 286, 1.02);

    // Warm cream checkered tile floor across BOTH Front-of-House AND U-Shaped Kitchen (y = 314..1040)!
    this._drawCheckeredCreamFloor(ctx, minX, maxX, 314, BISTRO_WORLD_H);

    // --- LAYER 2: OUTDOOR WOODEN TERRACE, STOREFRONT WALL & WELCOME MAT ---
    this._drawOutdoorTerrace(ctx);
    this._drawBoundaryWallAndRailing(ctx, minX, maxX, spanW);

    // Mint welcome mat inside archway
    ctx.fillStyle = '#A9D4B1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, ARCHWAY_POS.x - 36, 336, 72, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Walk-up counter queue floor mats (subtle visual cues for the 3 front-of-house queue spots)
    for (const ws of WALKUP_SLOTS) {
      ctx.save();
      ctx.fillStyle = 'rgba(245, 196, 200, 0.35)';
      ctx.strokeStyle = 'rgba(107, 72, 66, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(ws.x, ws.y + 12, 18, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Visible Decor: Peach Gingham Rug in center indoor hall
    if (eng.unlockedDecor.includes('woven_rug')) {
      ctx.save();
      ctx.fillStyle = '#FFF3DF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, 154, 444, 112, 58, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(243, 179, 157, 0.42)';
      for (let rx = 162; rx < 260; rx += 16) ctx.fillRect(rx, 448, 8, 50);
      for (let ry = 452; ry < 496; ry += 16) ctx.fillRect(158, ry, 104, 7);
      roundRectPath(ctx, 154, 444, 112, 58, 12);
      ctx.stroke();
      ctx.restore();
    }

    // Visible Decor: Warm Fairy Lights draped across indoor top wall
    if (eng.unlockedDecor.includes('fairy_lights')) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(14, 336);
      ctx.quadraticCurveTo(118, 350, 226, 336);
      ctx.stroke();
      [34, 72, 114, 156, 198].forEach((fx, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#FFE47A' : '#F5C4C8';
        ctx.beginPath();
        ctx.arc(fx, 340 + (i === 2 ? 5 : 2), 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }

    // --- LAYER 3: COZY BOOST MASCOT (+XXX%), SIGNBOARD, TIP JAR & DECOR ---
    drawBoostMascot(
      ctx,
      BOOST_MASCOT_POS.x,
      BOOST_MASCOT_POS.y,
      eng.getActiveBoostPercent(),
      eng.boostTimer > 0,
      eng.time
    );
    drawBistroSignboard(ctx, SIGNBOARD_POS.x, SIGNBOARD_POS.y, eng.time);
    drawTipJar(ctx, TIP_JAR_POS.x, TIP_JAR_POS.y, eng.tipJarCoins, eng.getTipJarCap(), eng.time, eng.tipJarBounce);

    if (eng.tipJarCoins >= 5) {
      ctx.save();
      ctx.fillStyle = '#FFF5E4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      roundRectPath(ctx, TIP_JAR_POS.x - 26, TIP_JAR_POS.y - 38, 52, 17, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `900 9.5px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🍯 ${formatNumber(eng.tipJarCoins)}`, TIP_JAR_POS.x, TIP_JAR_POS.y - 29.5);
      ctx.restore();
    }

    if (eng.unlockedDecor.includes('potted_monstera')) {
      drawPottedBistroPlant(ctx, 26, 390, 0.72);
    }
    if (eng.unlockedDecor.includes('vinyl_player')) {
      ctx.save();
      ctx.translate(390, 468);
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

    // Archway back pillars
    this._drawArchwayBack(ctx);

    // --- LAYER 4: Y-SORTED FRONT-OF-HOUSE & OUTDOOR ENTITIES ---
    const fohDrawables = [];

    // Outdoor fluffy trees
    const outdoorTrees = [
      { x: 356, y: 144, scale: 0.96 },
      { x: 396, y: 232, scale: 0.88 },
    ];
    for (const tr of outdoorTrees) {
      fohDrawables.push({
        y: tr.y + 22,
        draw: () => drawPastelTree(ctx, tr.x, tr.y, tr.scale),
      });
    }

    // Potted plants flanking the dining hall edges above the Service Counter
    fohDrawables.push({ y: 638, draw: () => drawPottedBistroPlant(ctx, 32, 616, 0.84) });
    fohDrawables.push({ y: 638, draw: () => drawPottedBistroPlant(ctx, 388, 616, 0.84) });

    // Tables (6 indoor + 2 outdoor terrace)
    for (let idx = 0; idx < TABLE_LAYOUT.length; idx++) {
      const tbl = TABLE_LAYOUT[idx];
      if (tbl.isTerrace) {
        if (!eng.terraceUnlocked) continue;
        fohDrawables.push({ y: tbl.y, draw: () => this._drawDiningTable(ctx, tbl, true, idx) });
      } else {
        const unlocked = idx < eng.tablesUnlocked;
        fohDrawables.push({ y: tbl.y, draw: () => this._drawDiningTable(ctx, tbl, unlocked, idx) });
      }
    }

    // Customers (dining tables, walk-up counter queue, AND delivery scooter riders!)
    for (const c of eng.customers) {
      fohDrawables.push({
        y: c.y + 4,
        draw: () => {
          const isMoving = c.state === 'walking_in' || c.state === 'leaving';
          if (c.customerKind === 'delivery') {
            drawDeliveryScooter(ctx, {
              x: c.x,
              y: c.y,
              breedId: c.breedId,
              scooterColor: c.scooterColor,
              helmetColor: c.helmetColor,
              facing: c.facing || 'right',
              time: eng.time,
              bounce: c.bounce,
              isMoving,
            });
            return;
          }
          drawCat(ctx, {
            x: c.x,
            y: c.y,
            breedId: c.breedId,
            scale: 0.9,
            time: eng.time,
            bounce: c.bounce,
            happy: c.state === 'eating',
            isEating: c.state === 'eating',
            isWalking: isMoving,
            facing: c.facing || 'front',
            entitySeed: c.entitySeed,
          });
          if (c.state === 'eating' && c.customerKind === 'table') {
            const dishY = c.seatSide === 'bottom' ? c.y - 22 : c.y + 18;
            drawDishIcon(ctx, c.recipeId, c.x, dishY, 0.72, c.servedGolden);
          }
        },
      });
    }

    // Front-of-House Waiters (wearing warm pastel aprons & player's equipped hat!)
    for (const w of eng.waiters) {
      fohDrawables.push({
        y: w.y + 5,
        draw: () => {
          drawCat(ctx, {
            x: w.x,
            y: w.y,
            breedId: w.breedId,
            scale: 0.9,
            time: eng.time,
            bounce: w.bounce,
            apronColor: '#8FB96B',
            hatId: eng.equippedHat,
            isWalking: w.state !== 'idle',
            facing: w.facing || 'front',
            carryingRecipeId: w.carryingRecipeId,
            carryingGolden: w.carryingGolden,
            entitySeed: w.entitySeed,
          });
        },
      });
    }

    fohDrawables.sort((a, b) => a.y - b.y);
    for (const item of fohDrawables) item.draw();

    // Archway foreground top beam
    this._drawArchwayTop(ctx);

    // --- LAYER 5: HORIZONTAL SERVICE COUNTER (POS, PHONE & 5 PLATED SERVE SLOTS) ---
    this._drawHorizontalServiceCounter(ctx, minX, maxX, spanW);

    // --- LAYER 6: BOTTOM U-SHAPED KITCHEN (STATIONS + Y-SORTED KITCHEN CHEFS) ---
    this._drawUShapedKitchen(ctx);

    // --- LAYER 7: FLOATING GAMEPLAY INDICATORS (BUBBLES, RADIAL PIE TIMERS, UPGRADE ARROWS) ---
    this._drawCustomerOrderBubbles(ctx);
    this._drawKitchenTimersAndBadges(ctx);
  }

  _drawHorizontalServiceCounter(ctx, minX, maxX, spanW) {
    const eng = this.engine;
    const { y, h } = SERVICE_COUNTER_BOUNDS;
    ctx.save();

    // Grounded drop shadow under counter onto kitchen floor
    ctx.fillStyle = 'rgba(107, 72, 66, 0.16)';
    ctx.fillRect(minX, y + h, spanW, 8);

    // Crisp cream countertop (y .. y+36) + sky-blue lower trim (y+36 .. y+50), matching reference!
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(minX, y, spanW, 36);
    ctx.fillStyle = PALETTE.skyBlue;
    ctx.fillRect(minX, y + 36, spanW, h - 36);
    ctx.fillStyle = PALETTE.skyBlueLight;
    ctx.fillRect(minX, y + 36, spanW, 5);

    // Warm dark-brown borders
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(minX, y); ctx.lineTo(maxX, y);
    ctx.moveTo(minX, y + 36); ctx.lineTo(maxX, y + 36);
    ctx.moveTo(minX, y + h); ctx.lineTo(maxX, y + h);
    ctx.stroke();

    // 5 clearly defined Counter Serve Slots + plated items waiting for Waiters
    for (const slot of eng.counterSlots) {
      // Soft coaster ring on countertop
      ctx.fillStyle = 'rgba(244, 198, 93, 0.16)';
      ctx.strokeStyle = 'rgba(107, 72, 66, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(slot.x, slot.y, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (slot.item) {
        // White serving plate & completed food/drink item!
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(slot.x, slot.y + 1, 15, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawDishIcon(ctx, slot.item.recipeId, slot.x, slot.y - 3, 0.9, slot.item.isGolden);
      }
    }

    // Left prop: Sky-blue POS cash register
    drawPosRegister(ctx, COUNTER_PROPS.pos.x, COUNTER_PROPS.pos.y);

    // Right prop: Coral-red order/delivery phone
    drawOrderPhone(ctx, COUNTER_PROPS.phone.x, COUNTER_PROPS.phone.y, eng.time, eng.phoneRingTimer > 0);

    ctx.restore();
  }

  _drawUShapedKitchen(ctx) {
    const eng = this.engine;
    const kitchenDrawables = [];

    // 1. Left Wing: Stacked Prep & Warming Stations (juicer + sandwich)
    for (const stId of ['juicer', 'sandwich']) {
      const st = eng.stations.find((s) => s.id === stId);
      const lay = STATION_LAYOUT[st.slot];
      kitchenDrawables.push({
        y: lay.y + 10,
        draw: () => this._drawLeftPrepStation(ctx, st, lay),
      });
    }

    // 2. Right Wing: Drink & Packaging Dispenser Station (drink_bar)
    {
      const st = eng.stations.find((s) => s.id === 'drink_bar');
      const lay = STATION_LAYOUT[st.slot];
      kitchenDrawables.push({
        y: lay.y + 24,
        draw: () => this._drawRightDispenserStation(ctx, st, lay),
      });
    }

    // 3. Center-Bottom: Dual Coral-Red Cooking Appliances (skillet + hearth)
    kitchenDrawables.push({
      y: 976,
      draw: () => this._drawCenterDualOvenIsland(ctx),
    });

    // 4. Kitchen Chefs (Y-sorted cleanly among the U-shaped kitchen stations!)
    for (const chef of eng.chefs) {
      kitchenDrawables.push({
        y: chef.y + 6,
        draw: () => {
          const isMoving = chef.state === 'to_station' || chef.state === 'to_counter' || chef.state === 'returning';
          drawCat(ctx, {
            x: chef.x,
            y: chef.y,
            breedId: chef.breedId,
            scale: 0.94,
            time: eng.time,
            bounce: chef.bounce,
            apronColor: '#6AA7D9', // Cozy sky-blue kitchen chef apron matching reference!
            hatId: eng.equippedHat === 'none' ? 'toque' : eng.equippedHat,
            happy: chef.cookIsGolden || chef.carryingGolden,
            isCooking: chef.state === 'cooking',
            isWalking: isMoving,
            facing: chef.facing || 'front',
            carryingRecipeId: chef.carryingRecipeId,
            carryingGolden: chef.carryingGolden,
            entitySeed: chef.entitySeed,
          });
        },
      });
    }

    kitchenDrawables.sort((a, b) => a.y - b.y);
    for (const item of kitchenDrawables) item.draw();
  }

  _drawLeftPrepStation(ctx, st, lay) {
    const eng = this.engine;
    const def = STATIONS[st.slot];
    const { x, y, w, h } = lay;
    ctx.save();
    drawShadow(ctx, x, y + h / 2 + 4, w * 0.52, 7);

    if (st.upgradeGlow > 0) {
      ctx.fillStyle = `rgba(244, 198, 93, ${(st.upgradeGlow * 0.48).toFixed(2)})`;
      roundRectPath(ctx, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 12);
      ctx.fill();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';

    // Cabinet base with sky-blue trim (matches reference left wing!)
    ctx.fillStyle = st.unlocked ? '#FFFDF8' : '#E7DCD1';
    roundRectPath(ctx, x - w / 2, y - h / 2, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Sky-blue bottom plinth
    ctx.fillStyle = st.unlocked ? PALETTE.skyBlue : '#A7B8C8';
    roundRectPath(ctx, x - w / 2 + 1, y + h / 2 - 12, w - 2, 11, 5);
    ctx.fill();
    ctx.stroke();

    if (st.unlocked) {
      // Top warming/prep cover lid
      ctx.fillStyle = '#F7EFE4';
      roundRectPath(ctx, x - w / 2 + 6, y - h / 2 + 5, w - 12, 20, 4);
      ctx.fill();
      ctx.stroke();

      // Visible food display tray window below lid!
      ctx.fillStyle = '#FFF5E4';
      roundRectPath(ctx, x - w / 2 + 8, y - 6, w - 16, 28, 5);
      ctx.fill();
      ctx.stroke();
      const displayRecipe = st.activeRecipeId || def.recipes[0];
      drawDishIcon(ctx, displayRecipe, x, y + 8, 0.9, st.isGolden);

      // Station level pill
      ctx.fillStyle = '#FFF5E4';
      roundRectPath(ctx, x - 29, y + h / 2 - 11, 58, 15, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `900 8.2px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${def.shortName} ${st.level}`, x, y + h / 2 - 3.5);
    } else {
      const cost = eng.getStationUpgradeCost(st.id);
      ctx.fillStyle = INK;
      ctx.font = `900 9px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.shortName, x, y - 8);
      ctx.fillStyle = eng.coins >= cost ? '#4E9A5A' : '#8C6C62';
      ctx.font = `900 9.5px ${CANVAS_FONT}`;
      ctx.fillText(`🪙 ${formatNumber(cost)}`, x, y + 8);
    }

    ctx.restore();
  }

  _drawCenterDualOvenIsland(ctx) {
    const eng = this.engine;
    const skillet = eng.stations.find((s) => s.id === 'skillet');
    const hearth = eng.stations.find((s) => s.id === 'hearth');
    const layL = STATION_LAYOUT[skillet.slot];
    const layR = STATION_LAYOUT[hearth.slot];

    const leftEdge = layL.x - layL.w / 2 - 8;
    const rightEdge = layR.x + layR.w / 2 + 8;
    const islandW = rightEdge - leftEdge;
    const islandY = 930;
    const islandH = 74;

    ctx.save();
    drawShadow(ctx, (leftEdge + rightEdge) * 0.5, islandY + islandH + 5, islandW * 0.5, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';

    // Shared cream & sky-blue trimmed cooking counter island (exact reference center-bottom look!)
    ctx.fillStyle = '#FFFDF8';
    roundRectPath(ctx, leftEdge, islandY, islandW, islandH, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.skyBlue;
    roundRectPath(ctx, leftEdge + 1, islandY + islandH - 13, islandW - 2, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Draw each of the dual coral-red cooking appliances (Skillet left, Hearth right)
    const pairs = [
      { st: skillet, lay: layL, def: STATIONS[skillet.slot], traySide: -1 },
      { st: hearth, lay: layR, def: STATIONS[hearth.slot], traySide: 1 },
    ];

    for (const { st, lay, def, traySide } of pairs) {
      const cx = lay.x;
      const cy = lay.y;

      if (st.upgradeGlow > 0) {
        ctx.fillStyle = `rgba(244, 198, 93, ${(st.upgradeGlow * 0.45).toFixed(2)})`;
        roundRectPath(ctx, cx - 44, cy - 36, 88, 70, 10);
        ctx.fill();
      }

      if (st.unlocked) {
        // Adjacent plated food display tray
        const trayX = cx + traySide * 26;
        ctx.fillStyle = '#FFF5E4';
        roundRectPath(ctx, trayX - 14, cy - 22, 28, 30, 5);
        ctx.fill();
        ctx.stroke();
        drawDishIcon(ctx, st.activeRecipeId || def.recipes[0], trayX, cy - 7, 0.82, st.isGolden);

        // Coral-red oven / grill appliance body (matches reference dual coral ovens!)
        const ovenX = cx - traySide * 13;
        ctx.fillStyle = PALETTE.coralOven;
        roundRectPath(ctx, ovenX - 24, cy - 26, 48, 42, 6);
        ctx.fill();
        ctx.stroke();

        // Top lid bevel + handle bar
        ctx.fillStyle = '#F5857D';
        roundRectPath(ctx, ovenX - 20, cy - 22, 40, 22, 4);
        ctx.fill();
        ctx.fillStyle = PALETTE.coralOvenDark;
        roundRectPath(ctx, ovenX - 12, cy - 30, 24, 5, 2.5);
        ctx.fill();
        ctx.stroke();

        // Control knobs on oven front
        ctx.fillStyle = '#FFF5E4';
        ctx.beginPath();
        ctx.arc(ovenX - 10, cy + 8, 2.6, 0, Math.PI * 2);
        ctx.arc(ovenX + 10, cy + 8, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Level pill on sky-blue trim
        ctx.fillStyle = '#FFF5E4';
        roundRectPath(ctx, cx - 32, cy + 20, 64, 15, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = `900 8.2px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${def.shortName} ${st.level}`, cx, cy + 27.5);
      } else {
        // Locked coral-tinted stove silhouette with unlock price
        const cost = eng.getStationUpgradeCost(st.id);
        ctx.fillStyle = 'rgba(237, 106, 98, 0.22)';
        ctx.setLineDash([4, 3]);
        roundRectPath(ctx, cx - 38, cy - 26, 76, 48, 8);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = INK;
        ctx.font = `900 9px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(def.shortName, cx, cy - 8);
        ctx.fillStyle = eng.coins >= cost ? '#4E9A5A' : '#8C6C62';
        ctx.font = `900 9.5px ${CANVAS_FONT}`;
        ctx.fillText(`🪙 ${formatNumber(cost)}`, cx, cy + 8);
      }
    }

    ctx.restore();
  }

  _drawRightDispenserStation(ctx, st, lay) {
    const eng = this.engine;
    const def = STATIONS[st.slot];
    const { x, y, w, h } = lay;
    ctx.save();
    drawShadow(ctx, x, y + h / 2 + 4, w * 0.52, 7);

    if (st.upgradeGlow > 0) {
      ctx.fillStyle = `rgba(244, 198, 93, ${(st.upgradeGlow * 0.48).toFixed(2)})`;
      roundRectPath(ctx, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 12);
      ctx.fill();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';

    // Tall dispenser counter base (matches reference right wing!)
    ctx.fillStyle = st.unlocked ? '#FFFDF8' : '#E7DCD1';
    roundRectPath(ctx, x - w / 2, y - h / 2, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Sky-blue bottom plinth
    ctx.fillStyle = st.unlocked ? PALETTE.skyBlue : '#A7B8C8';
    roundRectPath(ctx, x - w / 2 + 1, y + h / 2 - 13, w - 2, 12, 5);
    ctx.fill();
    ctx.stroke();

    if (st.unlocked) {
      // Stacked cream-yellow drink/takeout packaging boxes at upper half (reference right wing!)
      for (let i = 0; i < 2; i++) {
        const by = y - h / 2 + 10 + i * 38;
        ctx.fillStyle = '#FBE7A2';
        roundRectPath(ctx, x - 22, by, 44, 30, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFF5CC';
        ctx.fillRect(x - 19, by + 3, 38, 10);
        // Cute packaging tape stripe
        ctx.fillStyle = '#E0AE5B';
        ctx.fillRect(x - 10, by + 16, 20, 4);
      }

      // Lower drink dispenser panel with vibrant drink icon
      ctx.fillStyle = '#FFF5E4';
      roundRectPath(ctx, x - 24, y + 18, 48, 36, 6);
      ctx.fill();
      ctx.stroke();
      drawDishIcon(ctx, st.activeRecipeId || 'berry_milkshake', x, y + 36, 0.96, st.isGolden);

      // Level pill + "2x Slots" badge
      ctx.fillStyle = '#FFF5E4';
      roundRectPath(ctx, x - 31, y + h / 2 - 12, 62, 15, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `900 8.2px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Shake ${st.level}`, x, y + h / 2 - 4.5);
    } else {
      const cost = eng.getStationUpgradeCost(st.id);
      ctx.fillStyle = INK;
      ctx.font = `900 9px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🥤 Shake', x, y - 16);
      ctx.fillText('Dispenser', x, y - 3);
      ctx.fillStyle = eng.coins >= cost ? '#4E9A5A' : '#8C6C62';
      ctx.font = `900 10px ${CANVAS_FONT}`;
      ctx.fillText(`🪙 ${formatNumber(cost)}`, x, y + 16);
    }

    ctx.restore();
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
    ctx.fillStyle = 'rgba(255, 245, 228, 0.44)';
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

    ctx.fillStyle = eng.terraceUnlocked ? '#BC8669' : '#C9A18B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(107, 72, 66, 0.25)';
    ctx.lineWidth = 1.4;
    for (let px = x + 16; px < x + w - 4; px += 16) {
      ctx.beginPath();
      ctx.moveTo(px, y + 3);
      ctx.lineTo(px, y + h - 3);
      ctx.stroke();
    }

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

    if (!eng.terraceUnlocked) {
      const cost = eng.getTerraceUnlockCost();
      const canAfford = cost !== null && eng.coins >= cost;
      const cx = x + w / 2;
      const cy = y + h / 2 + 6;
      ctx.fillStyle = 'rgba(255, 245, 228, 0.95)';
      ctx.strokeStyle = canAfford ? '#E85C54' : INK;
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, cx - 72, cy - 28, 144, 56, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = `900 11px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🌿 Outdoor Terrace', cx, cy - 10);

      ctx.fillStyle = canAfford ? '#4E9A5A' : '#8C6C62';
      ctx.font = `900 11px ${CANVAS_FONT}`;
      ctx.fillText(`Expand · 🪙 ${formatNumber(cost)}`, cx, cy + 10);

      if (canAfford) {
        drawUpgradeArrowBadge(ctx, cx + 66, cy - 24, eng.time, true);
      }
    }

    ctx.restore();
  }

  _drawBoundaryWallAndRailing(ctx, minX, maxX) {
    const gapL = ARCHWAY_POS.x - 42;
    const gapR = ARCHWAY_POS.x + 42;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;

    const drawWallSpan = (wx, ww) => {
      if (ww <= 0) return;
      // Pastel storefront window glass panes (inspired by reference glass partition!)
      ctx.fillStyle = 'rgba(232, 243, 252, 0.65)';
      ctx.fillRect(wx, 276, ww, 28);
      ctx.strokeRect(wx, 276, ww, 28);
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 3.2;
      for (let px = wx + 22; px < wx + ww - 8; px += 46) {
        ctx.beginPath();
        ctx.moveTo(px, 278);
        ctx.lineTo(px, 302);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      for (let px = wx + 22; px < wx + ww - 8; px += 46) {
        ctx.strokeRect(px - 2, 276, 4, 28);
      }

      // Lower warm cream-sandstone wall
      ctx.fillStyle = '#D9B193';
      ctx.fillRect(wx, 304, ww, 24);
      ctx.strokeRect(wx, 304, ww, 24);
    };

    drawWallSpan(minX, gapL - minX);
    drawWallSpan(gapR, maxX - gapR);
    ctx.restore();
  }

  _drawArchwayBack(ctx) {
    const ax = ARCHWAY_POS.x;
    ctx.save();
    ctx.fillStyle = '#C38D70';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, ax - 48, 286, 12, 50, 4);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, ax + 36, 286, 12, 50, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawArchwayTop(ctx) {
    const ax = ARCHWAY_POS.x;
    ctx.save();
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

    ctx.strokeStyle = '#DFAD8F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ax, 292, 44, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  _drawDiningTable(ctx, tbl, unlocked, idx) {
    const eng = this.engine;
    ctx.save();
    ctx.translate(tbl.x, tbl.y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    const w = tbl.w || 88;
    const h = tbl.h || 34;

    if (!unlocked) {
      const isNext = idx === eng.tablesUnlocked;
      const cost = isNext ? eng.getNextTableCost() : null;
      ctx.fillStyle = 'rgba(255, 245, 228, 0.56)';
      ctx.setLineDash([5, 4]);
      roundRectPath(ctx, -w / 2, -h / 2, w, h, 9);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      if (isNext && cost !== null) {
        ctx.fillStyle = INK;
        ctx.font = `900 9px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🪑 🪙 ${formatNumber(cost)}`, 0, 0);
      }
      ctx.restore();
      return;
    }

    drawShadow(ctx, 0, h / 2 + 5, w * 0.5, 6);

    for (const seat of tbl.seats) {
      ctx.fillStyle = '#B87C64';
      roundRectPath(ctx, seat.dx - 10, seat.dy - 5, 20, 11, 4);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#B88366';
    roundRectPath(ctx, -w / 2 + 3, -h / 2 + 4, w - 6, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tbl.isTerrace ? '#E2BD96' : '#F4D9B6';
    roundRectPath(ctx, -w / 2, -h / 2, w, h - 3, 6);
    ctx.fill();
    ctx.stroke();

    if (!tbl.isTerrace) {
      const matPositions = w >= 84 ? [-w * 0.24, w * 0.24] : [0];
      for (const mx of matPositions) {
        const mw = 24;
        const mh = 18;
        ctx.save();
        ctx.translate(mx - mw / 2, -mh / 2 - 1);
        ctx.fillStyle = '#FFFDF9';
        roundRectPath(ctx, 0, 0, mw, mh, 3);
        ctx.fill();
        ctx.fillStyle = 'rgba(245, 166, 186, 0.58)';
        for (let gx = 4; gx < mw; gx += 8) ctx.fillRect(gx, 0, 4, mh);
        for (let gy = 4; gy < mh; gy += 8) ctx.fillRect(0, gy, mw, 4);
        ctx.strokeStyle = 'rgba(107, 72, 66, 0.45)';
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, 0, 0, mw, mh, 3);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  _drawCustomerOrderBubbles(ctx) {
    const eng = this.engine;
    const bubbles = [];
    for (const c of eng.customers) {
      if (c.state !== 'waiting' && c.state !== 'cooking') continue;
      const qty = Math.max(1, c.remainingQty ?? c.qty ?? 1);
      const bx =
        c.customerKind === 'delivery'
          ? c.x
          : c.customerKind === 'walkup'
            ? c.x
            : c.x + (c.seatSide === 'bottom' ? 14 : 16);
      const by =
        (c.customerKind === 'delivery' ? c.y - 44 : c.y - 38) + Math.sin(eng.time * 3 + c.patienceWave) * 1.8;
      bubbles.push({
        customer: c,
        customerId: c.id,
        x: bx,
        y: by,
        qty,
      });
    }

    // De-overlap pass so adjacent speech bubbles stay crisp & readable
    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const a = bubbles[i];
        const b = bubbles[j];
        if (Math.abs(a.y - b.y) < 30 && Math.abs(a.x - b.x) < 40) {
          const push = (40 - Math.abs(a.x - b.x)) * 0.5;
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

    // Store exact rendered bubble coordinates for hitTest() (fixes Audit Bug #11)
    this._lastBubbles = bubbles.map((b) => ({ customerId: b.customerId, x: b.x, y: b.y }));

    for (const b of bubbles) {
      const c = b.customer;
      const highlight = c.isVip || (eng.tutorialStep === 0 && c.state === 'waiting');
      drawSpeechBubble(ctx, b.x, b.y, c.recipeId, b.qty, highlight);

      if (c.isVip && c.vipCravingTimer > 0) {
        const pct = Math.max(0, Math.min(1, c.vipCravingTimer / Math.max(1, c.vipCravingMax)));
        ctx.save();
        ctx.fillStyle = '#FFF5E4';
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

  _drawKitchenTimersAndBadges(ctx) {
    const eng = this.engine;

    // 1. Hovering Radial Pie-Chart Timers directly above every actively cooking Kitchen Chef!
    for (const chef of eng.chefs) {
      if (chef.state === 'cooking') {
        const timerX = chef.x;
        const timerY = chef.y - 36;
        drawPieTimer(ctx, timerX, timerY, chef.cookProgress, chef.cookIsGolden);

        // Sizzle tap pips above timer
        const st = eng.stations.find((s) => s.id === chef.stationId);
        const cookSlot = st?.cookSlots[chef.cookSlotIdx];
        if (cookSlot && cookSlot.sizzleTaps > 0 && !cookSlot.isGolden) {
          ctx.save();
          ctx.fillStyle = '#F4C65D';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          for (let p = 0; p < cookSlot.sizzleTaps; p++) {
            ctx.beginPath();
            ctx.arc(timerX - 8 + p * 8, timerY - 16, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // 2. Station Shortage Badges (checks ALL unlocked recipes per station — fixes Audit Bug #6) & Upgrade Arrows
    for (const st of eng.stations) {
      const lay = STATION_LAYOUT[st.slot];
      const stats = eng.getStationStats(st.id);
      const canAfford = stats?.canAfford;

      if (st.unlocked && stats && stats.shortageCropIds.length > 0) {
        const cropId = stats.shortageCropIds[0];
        const sx = lay.zone === 'right_dispenser' ? lay.x - 26 : lay.x - 24;
        const sy = lay.y - lay.h * 0.42;
        ctx.save();
        ctx.fillStyle = 'rgba(255, 245, 228, 0.96)';
        ctx.strokeStyle = '#E08B55';
        ctx.lineWidth = 1.8;
        roundRectPath(ctx, sx - 13, sy - 9, 26, 18, 9);
        ctx.fill();
        ctx.stroke();
        ctx.font = `700 10px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(CROPS[cropId]?.emoji || '🌱', sx, sy + 0.5);
        ctx.restore();
      }

      if (canAfford) {
        const bp = this._getStationBadgePos(st, lay);
        drawUpgradeArrowBadge(ctx, bp.x, bp.y, eng.time, !st.unlocked);
      }
    }
  }

  // ==================== SCENE 2: SPROUT MEADOW FARM ====================

  _renderMeadow(ctx, minX, maxX, spanW) {
    const eng = this.engine;

    ctx.fillStyle = '#D6E4A4';
    ctx.fillRect(minX, 0, spanW, MEADOW_WORLD_H);

    this._drawGrassTufts(ctx, [
      [212, 26], [208, 122], [116, 390], [220, 490], [92, 540], [344, 548],
      [210, 668], [74, 718], [346, 720], [164, 214], [276, 214],
    ]);

    drawClover(ctx, 198, 456, 1.05);
    drawClover(ctx, 326, 546, 1.0);
    drawClover(ctx, 98, 536, 0.82);

    this._drawMeadowTopFence(ctx, minX, maxX);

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

    drawCatHeadPlanter(ctx, PLANTER_POS.x, PLANTER_POS.y);
    drawStackedProduceCrates(ctx, COMPOST_POS.x, COMPOST_POS.y, eng.compostCooldown <= 0, eng.compostCooldown);
    drawGardenShed(ctx, SHED_POS.x, SHED_POS.y);

    for (let bedIdx = 0; bedIdx < BED_LAYOUT.length; bedIdx++) {
      const bed = BED_LAYOUT[bedIdx];
      const unlocked = bedIdx < eng.bedsUnlocked;
      this._drawSoilBed(ctx, bed, bedIdx, unlocked);
    }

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
    drawBambooWell(ctx, WELL_POS.x, WELL_POS.y, eng.time);

    const farmEntities = [];
    for (const p of eng.plots) {
      if (p.bedIdx >= eng.bedsUnlocked || !p.cropId) continue;
      const pos = eng.getPlotWorldPos(p);
      farmEntities.push({
        y: pos.y,
        draw: () => {
          drawCropSprite(ctx, p.cropId, pos.x, pos.y, p.progress, eng.time, p.bounce, p.golden);
          if (p.progress < 1) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 245, 228, 0.88)';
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
      ctx.fillStyle = '#C9A284';
      ctx.fillRect(fx1, 28, fx2 - fx1, 6);
      ctx.strokeRect(fx1, 28, fx2 - fx1, 6);
      ctx.fillRect(fx1, 44, fx2 - fx1, 6);
      ctx.strokeRect(fx1, 44, fx2 - fx1, 6);
      for (let px = fx1 + 6; px <= fx2 - 14; px += 38) {
        ctx.fillStyle = '#D5B092';
        roundRectPath(ctx, px, 16, 14, 42, 4);
        ctx.fill();
        ctx.stroke();
      }
    };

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
      ctx.strokeStyle = isNext && cost !== null && eng.coins >= cost ? '#E85C54' : 'rgba(107, 72, 66, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      roundRectPath(ctx, -56, -34, 112, 68, 12);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      if (isNext && cost !== null) {
        ctx.fillStyle = '#FFF5E4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        roundRectPath(ctx, -53, -13, 106, 26, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = eng.coins >= cost ? '#4E9A5A' : INK;
        ctx.font = `900 9.5px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🌱 Bed · 🪙 ${formatNumber(cost)}`, 0, 0);
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = 'rgba(208, 176, 150, 0.55)';
    roundRectPath(ctx, -60, -37, 120, 74, 14);
    ctx.fill();

    ctx.fillStyle = '#D2B198';
    roundRectPath(ctx, -56, -33, 112, 66, 10);
    ctx.fill();

    ctx.strokeStyle = '#BD987E';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, 0); ctx.lineTo(48, 0);
    ctx.moveTo(0, -27); ctx.lineTo(0, 27);
    ctx.stroke();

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

    ctx.fillStyle = '#B88D70';
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.lineTo(-29, 14);
    ctx.quadraticCurveTo(0, 22, 29, 14);
    ctx.lineTo(25, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7E7CE';
    ctx.beginPath();
    ctx.ellipse(0, -1, 25, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(107, 72, 66, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -1, 17, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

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

    ctx.fillStyle = '#FFF5E4';
    roundRectPath(ctx, -28, 17, 56, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `900 8.5px ${CANVAS_FONT}`;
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
    ctx.font = `900 10px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(w.type === 'rain' ? '🌧️ 2x!' : '☀️ 2x!', 0, 1);
    ctx.restore();
  }

  // ==================== EFFECTS LAYER (ALL KINDS RENDERED!) ====================

  _renderEffects(ctx) {
    const eng = this.engine;
    for (const fx of eng.effects) {
      if (fx.scene !== eng.activeScene) continue;
      const t = Math.min(1, fx.age / Math.max(0.01, fx.duration));
      const alpha = 1 - t * t;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);

      if (fx.kind === 'coin_float') {
        const y = fx.y - t * 30;
        drawCoinFloatBadge(ctx, fx.x, y, fx.text, Boolean(fx.showCoinBadge));
      } else if (fx.kind === 'harvest_pop') {
        // Bug fix #1: Render harvest_pop effects with crisp outlined typography!
        const y = fx.y - t * 28;
        ctx.font = `900 12px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = INK;
        ctx.lineJoin = 'round';
        ctx.strokeText(fx.text, fx.x, y);
        ctx.fillStyle = '#FFF6C8';
        ctx.fillText(fx.text, fx.x, y);
      } else if (fx.kind === 'coin_arc') {
        const x = fx.x + fx.vx * t * 0.85;
        const y = fx.y + fx.vy * t + 95 * t * t;
        ctx.fillStyle = '#F9D34E';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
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
      } else if (fx.kind === 'water' || fx.kind === 'water_splash') {
        // Bug fix #1: Render water_splash droplets with crisp sheen!
        ctx.fillStyle = '#7FD0E8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + 0.35;
          const dx = Math.cos(a) * (4 + t * 16);
          const dy = Math.sin(a) * (3 + t * 11) - Math.sin(t * Math.PI) * 6;
          ctx.beginPath();
          ctx.arc(fx.x + dx, fx.y + dy, 3.0 * (1 - t * 0.3), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (fx.kind === 'steam_puff') {
        drawSteamPuff(ctx, fx.x, fx.y, t);
      }

      ctx.restore();
    }
  }
}
