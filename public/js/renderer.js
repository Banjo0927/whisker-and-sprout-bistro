import { STATIONS, CROPS, formatNumber } from './data.js';
import {
  WORLD_W,
  WORLD_H,
  TIP_JAR_POS,
  COMPOST_POS,
  WELL_POS,
  BASKET_POS,
  STUMP_POS,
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
} from './sprites.js';

export const CANVAS_FONT = "'ui-rounded', 'SF Pro Rounded', 'Fredoka', 'Nunito', system-ui, sans-serif";

export class GameRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.resize();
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

    const scaleX = width / WORLD_W;
    const scaleY = height / WORLD_H;
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (width - WORLD_W * this.scale) / 2;
    this.offsetY = (height - WORLD_H * this.scale) / 2;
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
      // 2. Cooking stations (generous thumb hitboxes!)
      for (const st of eng.stations) {
        const lay = STATION_LAYOUT[st.slot];
        if (Math.abs(wx - lay.x) <= lay.w * 0.56 && Math.abs(wy - (lay.y - 6)) <= 48) {
          return { kind: 'station', stationId: st.id };
        }
      }
      // 3. Customers & their floating dish speech bubbles (fixed full bubble + body hitbox!)
      for (let i = eng.customers.length - 1; i >= 0; i--) {
        const c = eng.customers[i];
        const hitBody = Math.hypot(wx - c.x, wy - c.y) <= 28;
        const hitBubble =
          (c.state === 'waiting' || c.state === 'cooking') &&
          Math.abs(wx - c.x) <= 25 &&
          Math.abs(wy - (c.y - 42)) <= 26;
        if (hitBody || hitBubble) {
          return { kind: 'customer', customerId: c.id };
        }
      }
      // 4. Locked tables hint
      for (let i = eng.tablesUnlocked; i < TABLE_LAYOUT.length; i++) {
        const tbl = TABLE_LAYOUT[i];
        if (Math.abs(wx - tbl.x) <= 44 && Math.abs(wy - tbl.y) <= 28) {
          return { kind: 'locked_table', tableIdx: i };
        }
      }
      return null;
    }

    // Sprout Meadow hit testing
    if (eng.weather && Math.hypot(wx - eng.weather.x, wy - eng.weather.y) <= 44) {
      return { kind: 'weather' };
    }

    // Organic Compost Sack (top-left prop!)
    if (Math.hypot(wx - COMPOST_POS.x, wy - (COMPOST_POS.y + 4)) <= 34) {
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
      if (Math.abs(wx - bed.x) <= 58 && Math.abs(wy - bed.y) <= 40) {
        return { kind: 'locked_bed', bedIdx: b };
      }
    }

    return null;
  }

  render() {
    const ctx = this.ctx;
    const eng = this.engine;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Fill outer matte matching active scene
    ctx.fillStyle = eng.activeScene === 'bistro' ? '#F3D5C8' : '#CEDE97';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Transform into logical 420x680 portrait world
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    const minX = -Math.ceil(this.offsetX / this.scale) - 10;
    const maxX = WORLD_W + Math.ceil(this.offsetX / this.scale) + 10;
    const spanW = maxX - minX;

    if (eng.activeScene === 'bistro') {
      this._renderBistro(ctx, minX, maxX, spanW);
    } else {
      this._renderMeadow(ctx, minX, maxX, spanW);
    }

    // Cozy Day / Sunset / Starry-Night Ambiance Overlay + Fairy Lights / Fireflies!
    this._renderAmbiance(ctx, minX, maxX, spanW);

    // Subtle Seasonal Drifting Accents (petals / sun motes / maple leaves / snowflakes)
    this._renderSeasonalParticles(ctx);

    // Lucky Paw Gift Balloon floats above ambiance tint so it pops visually!
    if (eng.balloon) {
      drawLuckyBalloon(ctx, eng.balloon.x, eng.balloon.y, eng.time);
    }

    // Cozy Flow Combo Pill (top-right of canvas when active!)
    if (eng.comboCount >= 2) {
      this._renderCozyFlowBadge(ctx);
    }

    this._renderEffects(ctx);
    ctx.restore();
  }

  _renderSeasonalParticles(ctx) {
    const eng = this.engine;
    const season = eng.getCurrentSeason();
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const driftX = ((i * 77 + eng.time * (10 + (i % 3) * 4)) % (WORLD_W + 40)) - 20;
      const driftY = ((i * 113 + eng.time * (14 + (i % 2) * 5)) % (WORLD_H - 120)) + 20;
      const sway = Math.sin(eng.time * 2 + i * 1.3) * 8;
      const x = driftX + sway;
      const y = driftY;
      ctx.globalAlpha = 0.55;
      if (season.id === 'spring') {
        ctx.fillStyle = '#FFB7D5';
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
    const bx = WORLD_W - 64;
    const by = 28;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 247, 207, 0.96)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, bx - 52, by - 14, 104, 28, 14);
    ctx.fill();
    ctx.stroke();

    // Gentle decay fill bar at bottom of pill
    ctx.fillStyle = 'rgba(255, 166, 94, 0.35)';
    roundRectPath(ctx, bx - 44, by + 7, 88 * pct, 4, 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.font = `800 11px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🔥 x${mult} Flow`, bx, by - 1);
    ctx.restore();
  }

  // ==================== AMBIANCE (SUNSET & STARRY LANTERNS) ====================

  _renderAmbiance(ctx, minX, maxX, spanW) {
    const eng = this.engine;
    if (eng.ambiance === 'day') {
      // Soft diagonal warm morning sunbeams
      ctx.save();
      const sway = Math.sin(eng.time * 0.45) * 12;
      const grad = ctx.createLinearGradient(40 + sway, 0, 260 + sway, 460);
      grad.addColorStop(0, 'rgba(255, 249, 214, 0.16)');
      grad.addColorStop(1, 'rgba(255, 249, 214, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(20 + sway, -20);
      ctx.lineTo(150 + sway, -20);
      ctx.lineTo(295 + sway, 480);
      ctx.lineTo(145 + sway, 480);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    if (eng.ambiance === 'sunset') {
      // Warm Golden-Hour Peach/Amber Tint
      ctx.fillStyle = 'rgba(255, 166, 94, 0.14)';
      ctx.fillRect(minX, -30, spanW, WORLD_H + 60);
    } else if (eng.ambiance === 'night') {
      // Cozy Starlight Twilight Tint
      ctx.fillStyle = 'rgba(46, 52, 98, 0.24)';
      ctx.fillRect(minX, -30, spanW, WORLD_H + 60);
    }

    // Warm String Lanterns in Bistro or Twinkling Fireflies in Meadow!
    if (eng.activeScene === 'bistro') {
      const lanternXs = [32, 82, 132, 288, 338, 388];
      for (const lx of lanternXs) {
        const pulse = 0.85 + Math.sin(eng.time * 3 + lx) * 0.15;
        const grad = ctx.createRadialGradient(lx, 124, 2, lx, 124, 26 * pulse);
        grad.addColorStop(0, 'rgba(255, 236, 153, 0.72)');
        grad.addColorStop(1, 'rgba(255, 210, 100, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, 124, 26 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFF4B8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(lx, 124, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Magical Meadow Fireflies
      for (let i = 0; i < 9; i++) {
        const fx = 40 + ((i * 89 + Math.sin(eng.time * 0.9 + i * 1.7) * 28) % 340);
        const fy = 120 + ((i * 67 + Math.cos(eng.time * 1.1 + i * 2.1) * 22) % 390);
        const glow = 0.55 + Math.sin(eng.time * 4 + i * 1.9) * 0.45;
        ctx.fillStyle = `rgba(255, 244, 140, ${0.45 * glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 252, 200, ${0.95 * glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // ==================== WHISKER BISTRO ====================

  _renderBistro(ctx, minX, maxX, spanW) {
    const eng = this.engine;

    // 1. Top Cozy Lawn & Rosy Walkway
    ctx.fillStyle = '#C9DC90';
    ctx.fillRect(minX, -20, spanW, 154);

    ctx.strokeStyle = '#B2C876';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    [[34, 42], [95, 76], [330, 52], [380, 88], [130, 32]].forEach(([gx, gy]) => {
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 5);
      ctx.moveTo(gx + 5, gy); ctx.lineTo(gx + 6, gy - 5);
      ctx.stroke();
    });

    ctx.fillStyle = '#F5AA99';
    ctx.fillRect(166, -20, 88, 160);
    ctx.fillStyle = '#FAD0C4';
    [[192, 32], [222, 66], [198, 98], [218, 122]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 12, 6, 0.1, 0, Math.PI * 2);
      ctx.fill();
    });

    drawPastelTree(ctx, 48, 76, 1.05);
    drawPastelTree(ctx, 372, 76, 1.05);

    // 2. Warm Pastel Peach Tile Bistro Floor
    ctx.fillStyle = '#F5D8CC';
    ctx.fillRect(minX, 134, spanW, WORLD_H - 114);

    ctx.strokeStyle = 'rgba(214, 165, 148, 0.35)';
    ctx.lineWidth = 1.2;
    const startTileX = Math.floor(minX / 35) * 35;
    for (let x = startTileX; x <= maxX; x += 35) {
      ctx.beginPath(); ctx.moveTo(x, 134); ctx.lineTo(x, WORLD_H + 20); ctx.stroke();
    }
    for (let y = 134; y <= WORLD_H + 20; y += 35) {
      ctx.beginPath(); ctx.moveTo(minX, y); ctx.lineTo(maxX, y); ctx.stroke();
    }

    if (eng.boostTimer > 0) {
      ctx.fillStyle = `rgba(255, 224, 102, ${0.09 + Math.sin(eng.time * 5) * 0.04})`;
      ctx.fillRect(minX, 134, spanW, WORLD_H - 114);
    }

    // 3. Bistro Wall, Archway & Pastel Bunting Flags
    ctx.fillStyle = '#E8B7A6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(minX, 118, 162 - minX, 24);
    ctx.strokeRect(minX, 118, 162 - minX, 24);
    ctx.fillRect(258, 118, maxX - 258, 24);
    ctx.strokeRect(258, 118, maxX - 258, 24);

    const flagColors = ['#F7B2C4', '#FFF2A6', '#B5E2FA', '#C7E8A5'];
    for (let i = 0; i < 4; i++) {
      const lx = 16 + i * 34;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(lx, 120); ctx.lineTo(lx + 14, 136); ctx.lineTo(lx + 28, 120);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const rx = 270 + i * 34;
      ctx.fillStyle = flagColors[(i + 2) % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(rx, 120); ctx.lineTo(rx + 14, 136); ctx.lineTo(rx + 28, 120);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Wooden Archway & Welcome Mat
    ctx.fillStyle = '#89BEA0';
    roundRectPath(ctx, 178, 138, 64, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#6D9E83';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#CC926F';
    roundRectPath(ctx, 158, 92, 12, 50, 4);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 250, 92, 12, 50, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(210, 102, 48, Math.PI, 0);
    ctx.lineWidth = 11;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#CC926F';
    ctx.stroke();

    // Potted bushes flanking entrance
    [136, 284].forEach((px) => {
      ctx.fillStyle = '#B8725A';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, px - 13, 140, 26, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#88B970';
      ctx.beginPath();
      ctx.arc(px - 6, 134, 10, 0, Math.PI * 2);
      ctx.arc(px + 6, 134, 10, 0, Math.PI * 2);
      ctx.arc(px, 127, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 3b. Visible Bistro Decor: Peach Gingham Rug, Warm Fairy Lights, Lo-Fi Vinyl Corner!
    if (eng.unlockedDecor.includes('woven_rug')) {
      this._drawBistroRug(ctx, 210, 336);
    }
    if (eng.unlockedDecor.includes('fairy_lights')) {
      this._drawFairyLights(ctx, eng.time);
    }
    if (eng.unlockedDecor.includes('vinyl_player')) {
      this._drawVinylPlayer(ctx, 44, 174, eng.time);
    }

    // 3c. Honey-Paw Tip Jar Pedestal (top-right inside Bistro!)
    const tipAmt = Math.floor(eng.tipJarCoins);
    drawTipJar(ctx, TIP_JAR_POS.x, TIP_JAR_POS.y, tipAmt, eng.getTipJarCap(), eng.time, eng.tipJarBounce);
    this._drawPropLabel(
      ctx,
      TIP_JAR_POS.x,
      TIP_JAR_POS.y + 28,
      tipAmt > 0 ? `🍯 +${formatNumber(tipAmt)}` : '🍯 Tips'
    );

    // 4. Dining Tables & Stools
    for (let i = 0; i < TABLE_LAYOUT.length; i++) {
      const tbl = TABLE_LAYOUT[i];
      const unlocked = i < eng.tablesUnlocked;
      if (unlocked) {
        this._drawDiningTable(ctx, tbl);
      } else if (i === eng.tablesUnlocked) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(92, 61, 52, 0.38)';
        ctx.fillStyle = 'rgba(255, 249, 238, 0.42)';
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, tbl.x - 36, tbl.y - 22, 72, 44, 12);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#7A5649';
        ctx.font = `700 11px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('🪑 + Table', tbl.x, tbl.y + 4);
        ctx.restore();
      }
    }

    // 5. Render Customers & Waiters sorted by Y for natural depth!
    const actors = [];
    for (const c of eng.customers) actors.push({ y: c.y, kind: 'customer', data: c });
    for (const w of eng.waiters) actors.push({ y: w.y, kind: 'waiter', data: w });
    actors.sort((a, b) => a.y - b.y);

    for (const a of actors) {
      if (a.kind === 'customer') {
        const c = a.data;
        drawCat(ctx, {
          x: c.x,
          y: c.y,
          breedId: c.breedId,
          scale: c.isVip ? 1.08 : 0.96,
          time: eng.time,
          bounce: c.bounce,
          happy: c.state === 'eating',
          isWalking: c.state === 'walking_in' || c.state === 'leaving',
        });
        if (c.state === 'eating') {
          const tbl = TABLE_LAYOUT[c.tableIdx];
          const plateX = c.seatSide === 'left' ? tbl.x - 14 : tbl.x + 14;
          drawDishIcon(ctx, c.recipeId, plateX, tbl.y - 6, 0.85, c.servedGolden);
        }
      } else {
        const w = a.data;
        drawCat(ctx, {
          x: w.x,
          y: w.y,
          breedId: w.breedId,
          scale: 0.92,
          time: eng.time,
          apronColor: '#E8695E',
          hatId: eng.equippedHat,
          isWalking: w.state !== 'idle',
          carryingRecipeId: w.carryingRecipeId,
          carryingGolden: w.carryingGolden,
        });
      }
    }

    // Customer speech bubbles (+ tiny pink heart if Favorite Dish, + golden crown timer if VIP Special Craving!)
    for (const c of eng.customers) {
      if (c.state === 'waiting' || c.state === 'cooking') {
        const wave = Math.sin(eng.time * 3.5 + c.patienceWave) * 2;
        const by = c.y - 42 + wave;
        drawSpeechBubble(ctx, c.x, by, c.recipeId, c.qty, c.state === 'waiting');
        if (c.isFavoriteOrder) {
          ctx.save();
          ctx.font = `700 10px ${CANVAS_FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('💕', c.x - 15, by - 15);
          ctx.restore();
        }
        if (c.isVip && c.vipCravingTimer > 0 && c.vipCravingMax > 0) {
          const ratio = c.vipCravingTimer / c.vipCravingMax;
          ctx.save();
          ctx.fillStyle = '#FFF7CE';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(c.x + 17, by - 17, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.strokeStyle = '#F2A922';
          ctx.lineWidth = 3;
          ctx.arc(c.x + 17, by - 17, 7.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();

          ctx.font = `700 9px ${CANVAS_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('👑', c.x + 17, by - 16.5);
          ctx.restore();
        }
      }
    }

    // 6. Kitchen Divider & Open Cooking Stations
    ctx.fillStyle = '#E8C5B5';
    ctx.fillRect(minX, 514, spanW, WORLD_H - 494);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(minX, 514); ctx.lineTo(maxX, 514);
    ctx.stroke();

    // Visible Bistro Decor: Sunlit Monstera Corner plants flanking the kitchen!
    if (eng.unlockedDecor.includes('potted_monstera')) {
      this._drawPottedMonstera(ctx, 22, 496, eng.time);
      this._drawPottedMonstera(ctx, 398, 496, eng.time + 1.4);
    }

    for (const st of eng.stations) {
      this._drawCookingStation(ctx, st);
    }

    if (eng.tutorialStep === 0) {
      const busySt = eng.stations.find((s) => s.activeOrderId);
      if (busySt) {
        const lay = STATION_LAYOUT[busySt.slot];
        this._drawTapHint(ctx, lay.x, lay.y - 64, 'Tap to Sizzle! ✨');
      }
    }
  }

  _drawBistroRug(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#FCE8D5';
    ctx.strokeStyle = '#D99E76';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -68, -42, 136, 84, 18);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(240, 126, 116, 0.25)';
    ctx.lineWidth = 5;
    roundRectPath(ctx, -58, -32, 116, 64, 12);
    ctx.stroke();

    ctx.fillStyle = 'rgba(240, 126, 116, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 2, 7, 0, Math.PI * 2);
    ctx.arc(-9, -6, 3.5, 0, Math.PI * 2);
    ctx.arc(0, -10, 3.5, 0, Math.PI * 2);
    ctx.arc(9, -6, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawFairyLights(ctx, time) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(156, 108);
    ctx.quadraticCurveTo(210, 124, 264, 108);
    ctx.stroke();
    const pts = [
      [168, 112], [186, 116], [210, 118], [234, 116], [252, 112],
    ];
    pts.forEach(([lx, ly], i) => {
      const pulse = 0.75 + Math.sin(time * 4 + i * 1.1) * 0.25;
      ctx.fillStyle = `rgba(255, 232, 130, ${0.42 * pulse})`;
      ctx.beginPath();
      ctx.arc(lx, ly + 2, 10 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF5B8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(lx, ly + 2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  _drawPottedMonstera(ctx, x, y, time) {
    const sway = Math.sin(time * 2.2) * 1.5;
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 14, 14, 4);
    ctx.fillStyle = '#C97B5A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRectPath(ctx, -10, 0, 20, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6FB566';
    [
      [-7 + sway, -8, -0.4],
      [7 + sway, -7, 0.4],
      [sway, -14, 0],
    ].forEach(([lx, ly, rot]) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  _drawVinylPlayer(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 15, 18, 5);
    ctx.fillStyle = '#E5B289';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -17, -6, 34, 21, 6);
    ctx.fill();
    ctx.stroke();

    // Spinning vinyl record
    ctx.fillStyle = '#4B3E44';
    ctx.beginPath();
    ctx.arc(-2, 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF99C8';
    ctx.beginPath();
    ctx.arc(-2, 4, 3, 0, Math.PI * 2);
    ctx.fill();

    // Floating musical note
    const noteY = -14 - ((time * 12) % 14);
    const noteAlpha = 1 - ((time * 12) % 14) / 14;
    ctx.globalAlpha = noteAlpha;
    ctx.fillStyle = '#FF6B9D';
    ctx.font = `800 11px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('♪', 10 + Math.sin(time * 3) * 3, noteY);
    ctx.restore();
  }

  _drawDiningTable(ctx, tbl) {
    ctx.save();
    tbl.seats.forEach((s) => {
      const sx = tbl.x + s.dx;
      const sy = tbl.y + s.dy + 10;
      ctx.fillStyle = '#D99E76';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, sx - 11, sy - 8, 22, 16, 4);
      ctx.fill();
      ctx.stroke();
    });

    drawShadow(ctx, tbl.x, tbl.y + 18, 36, 10);
    ctx.fillStyle = '#F6DFC4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, tbl.x - 32, tbl.y - 20, 64, 38, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DCAC84';
    roundRectPath(ctx, tbl.x - 30, tbl.y + 12, 60, 7, 3);
    ctx.fill();
    ctx.stroke();

    const clothColor = tbl.cloth === 'pink' ? '#F6B2C3' : '#A9D6EE';
    ctx.fillStyle = '#FFFDF9';
    roundRectPath(ctx, tbl.x - 16, tbl.y - 12, 32, 22, 4);
    ctx.fill();
    ctx.strokeStyle = clothColor;
    ctx.lineWidth = 1.5;
    for (let gx = -10; gx <= 10; gx += 6) {
      ctx.beginPath(); ctx.moveTo(tbl.x + gx, tbl.y - 11); ctx.lineTo(tbl.x + gx, tbl.y + 9); ctx.stroke();
    }
    for (let gy = -7; gy <= 5; gy += 6) {
      ctx.beginPath(); ctx.moveTo(tbl.x - 15, tbl.y + gy); ctx.lineTo(tbl.x + 15, tbl.y + gy); ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, tbl.x - 16, tbl.y - 12, 32, 22, 4);
    ctx.stroke();

    ctx.restore();
  }

  _drawCookingStation(ctx, st) {
    const eng = this.engine;
    const lay = STATION_LAYOUT[st.slot];
    const def = STATIONS[st.slot];

    ctx.save();

    if (!st.unlocked) {
      ctx.fillStyle = 'rgba(255, 248, 236, 0.65)';
      ctx.strokeStyle = 'rgba(92, 61, 52, 0.55)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, lay.x - lay.w / 2, lay.y - 12, lay.w, lay.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#6E4C40';
      ctx.font = `700 11px ${CANVAS_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('🔒 ' + def.shortName, lay.x, lay.y + 18);
      ctx.font = `700 10px ${CANVAS_FONT}`;
      ctx.fillStyle = '#C97B2B';
      ctx.fillText(`🪙 ${def.unlockCost}`, lay.x, lay.y + 34);
      ctx.restore();
      return;
    }

    drawCat(ctx, {
      x: lay.x,
      y: lay.y - 16,
      breedId: st.chefBreed,
      scale: 0.94,
      time: eng.time,
      bounce: st.chefBounce,
      apronColor: '#E8695E',
      hatId: eng.equippedHat,
      happy: Boolean(st.activeOrderId),
    });

    drawShadow(ctx, lay.x, lay.y + 52, lay.w * 0.48, 6);
    ctx.fillStyle = '#DFAD85';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, lay.x - lay.w / 2, lay.y - 2, lay.w, 54, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.isGolden ? '#FFF6C8' : '#FFF4E4';
    roundRectPath(ctx, lay.x - lay.w / 2 + 3, lay.y, lay.w - 6, 26, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = def.color;
    roundRectPath(ctx, lay.x - lay.w / 2 + 8, lay.y + 32, lay.w - 16, 14, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = `700 9.5px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${def.shortName} Lv.${st.level}`, lay.x, lay.y + 39.5);

    const previewRecipe = st.activeOrderId
      ? (eng.customers.find((c) => c.id === st.activeOrderId)?.recipeId || def.recipes[0])
      : def.recipes[0];
    drawDishIcon(ctx, previewRecipe, lay.x, lay.y + 13, 0.9, st.isGolden);

    // Animated rising kitchen steam & golden sizzle halo while cooking!
    if (st.activeOrderId) {
      for (let i = 0; i < 2; i++) {
        const phase = (eng.time * 1.4 + i * 0.5 + st.slot * 0.3) % 1;
        const sx = lay.x + (i === 0 ? -9 : 9) + Math.sin(phase * Math.PI * 2) * 3;
        const sy = lay.y + 2 - phase * 18;
        ctx.save();
        ctx.globalAlpha = (1 - phase) * 0.55;
        ctx.fillStyle = st.isGolden ? '#FFE066' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2 + phase * 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawPieTimer(ctx, lay.x, lay.y - 48, st.cookProgress, st.isGolden);

      if (st.isFarmFresh) {
        ctx.fillStyle = '#7DC360';
        ctx.strokeStyle = '#FFFDF9';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(lay.x + 26, lay.y - 36, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 9px ${CANVAS_FONT}`;
        ctx.fillText('🌱', lay.x + 26, lay.y - 35.5);
      }
    }

    if (eng.coins >= eng.getStationUpgradeCost(st.id)) {
      ctx.fillStyle = '#EE5B53';
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(lay.x + lay.w / 2 - 4, lay.y - 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 10px ${CANVAS_FONT}`;
      ctx.fillText('↑', lay.x + lay.w / 2 - 4, lay.y - 1.5);
    }

    ctx.restore();
  }

  // ==================== SPROUT MEADOW ====================

  _renderMeadow(ctx, minX, maxX, spanW) {
    const eng = this.engine;

    // 1. Warm Sage Pastel Meadow Lawn
    ctx.fillStyle = '#D2DF99';
    ctx.fillRect(minX, -20, spanW, WORLD_H + 40);

    ctx.strokeStyle = '#BAC97E';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    [[42, 128], [156, 118], [292, 146], [374, 212], [32, 366], [386, 392], [180, 488], [268, 540]].forEach(([gx, gy]) => {
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 5);
      ctx.moveTo(gx + 6, gy); ctx.lineTo(gx + 7, gy - 5);
      ctx.stroke();
    });
    [[72, 198], [344, 186], [28, 434], [392, 544]].forEach(([fx, fy]) => {
      ctx.fillStyle = '#FFF9EE';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7CA5C';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });

    if (eng.weatherBonusTimer > 0) {
      ctx.fillStyle = `rgba(173, 232, 244, ${0.14 + Math.sin(eng.time * 4) * 0.05})`;
      ctx.fillRect(minX, -20, spanW, WORLD_H + 40);
    }

    // 2. Top Wooden Picket Fence & Cozy Garden Shed
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#D9B694';
    ctx.fillRect(minX, 62, spanW, 8);
    ctx.strokeRect(minX - 4, 62, spanW + 8, 8);
    const startPost = Math.floor(minX / 48) * 48 + 22;
    for (let x = startPost; x < maxX; x += 48) {
      roundRectPath(ctx, x - 7, 46, 14, 34, 4);
      ctx.fill();
      ctx.stroke();
    }

    drawGardenShed(ctx, 356, 86);

    // Visible Meadow Decor: Blossom Meadow Arch & Froggy Birdbath!
    if (eng.unlockedDecor.includes('flower_arch')) {
      this._drawFlowerArch(ctx, 210, 74, eng.time);
    }
    if (eng.unlockedDecor.includes('garden_fountain')) {
      this._drawGardenFountain(ctx, 356, 162, eng.time);
    }

    // Interactive Organic Compost Sack & Shovel prop (top-left, inspired by Image 3!)
    ctx.save();
    ctx.translate(COMPOST_POS.x, COMPOST_POS.y);
    drawShadow(ctx, 0, 15, 20, 6);
    ctx.fillStyle = '#F0DEC5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -17, -9, 34, 24, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8F6245';
    ctx.beginPath();
    ctx.ellipse(0, -9, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#89C561';
    ctx.beginPath();
    ctx.arc(0, 4, 4.2, 0, Math.PI * 2);
    ctx.fill();
    if (eng.compostCooldown <= 0) {
      drawStarSparkle(ctx, 16, -13 + Math.sin(eng.time * 5) * 2, 4.5, '#FFE46B');
    }
    ctx.restore();
    this._drawPropLabel(
      ctx,
      COMPOST_POS.x,
      COMPOST_POS.y + 27,
      eng.compostCooldown <= 0 ? '✨ Compost' : `⏳ ${Math.ceil(eng.compostCooldown)}s`
    );

    // 3. Soil Beds (6 cozy 2x2 beds matching Image 3!)
    for (let b = 0; b < BED_LAYOUT.length; b++) {
      const bed = BED_LAYOUT[b];
      const unlocked = b < eng.bedsUnlocked;

      ctx.save();
      if (!unlocked) {
        ctx.setLineDash([6, 5]);
        ctx.fillStyle = 'rgba(214, 184, 154, 0.36)';
        ctx.strokeStyle = 'rgba(92, 61, 52, 0.42)';
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, bed.x - 56, bed.y - 38, 112, 76, 14);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#6E4C40';
        ctx.font = `700 11px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('🌱 New Soil Bed', bed.x, bed.y - 2);
        const cost = eng.getNextBedCost();
        if (b === eng.bedsUnlocked && cost !== null) {
          ctx.fillStyle = '#C97B2B';
          ctx.fillText(`🪙 ${cost}`, bed.x, bed.y + 15);
        }
        ctx.restore();
        continue;
      }

      ctx.fillStyle = '#D7BA9B';
      roundRectPath(ctx, bed.x - 56, bed.y - 38, 112, 76, 14);
      ctx.fill();
      ctx.strokeStyle = '#C7A686';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.strokeStyle = '#C19E7C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bed.x - 46, bed.y); ctx.lineTo(bed.x + 46, bed.y);
      ctx.moveTo(bed.x, bed.y - 28); ctx.lineTo(bed.x, bed.y + 28);
      ctx.stroke();

      for (let s = 0; s < 4; s++) {
        const plot = eng.plots[b * 4 + s];
        const px = bed.x + PLOT_OFFSETS[s].dx;
        const py = bed.y + PLOT_OFFSETS[s].dy;

        if (plot.watered && plot.cropId) {
          ctx.fillStyle = 'rgba(148, 102, 68, 0.34)';
          roundRectPath(ctx, px - 22, py - 14, 44, 28, 8);
          ctx.fill();
        }

        if (plot.cropId) {
          drawCropSprite(ctx, plot.cropId, px, py - 2, plot.progress, eng.time, plot.bounce, Boolean(plot.golden));
          if (plot.progress < 1) {
            ctx.fillStyle = 'rgba(92, 61, 52, 0.25)';
            roundRectPath(ctx, px - 14, py + 10, 28, 4, 2);
            ctx.fill();
            ctx.fillStyle = plot.golden ? '#FFD24C' : plot.watered ? '#68C5EA' : '#9AD268';
            roundRectPath(ctx, px - 14, py + 10, Math.max(4, 28 * plot.progress), 4, 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = 'rgba(130, 96, 68, 0.28)';
          ctx.beginPath();
          ctx.arc(px, py + 2, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // 4. Sprout Helpers toddling around the meadow!
    const buddies = [];
    if (eng.helpers.pip.level > 0) buddies.push({ id: 'pip', data: eng.helpers.pip });
    if (eng.helpers.mochi_sprout.level > 0) buddies.push({ id: 'mochi_sprout', data: eng.helpers.mochi_sprout });
    buddies.sort((a, b) => a.data.y - b.data.y);
    for (const b of buddies) {
      drawSproutBuddy(ctx, {
        x: b.data.x,
        y: b.data.y,
        type: b.id,
        time: eng.time,
        bounce: b.data.bounce,
        hatId: b.id === 'pip' ? eng.equippedHat : 'none',
      });
    }

    // 5. Bottom Interactive Cozy Garden Props
    drawBambooWell(ctx, WELL_POS.x, WELL_POS.y, eng.time);
    this._drawPropLabel(ctx, WELL_POS.x, WELL_POS.y + 28, '💧 Water All');

    const totalPantry = Object.values(eng.pantry).reduce((a, b) => a + b, 0);
    drawHarvestBasket(ctx, BASKET_POS.x, BASKET_POS.y, totalPantry);
    const ripe = eng.getReadyCropCount();
    this._drawPropLabel(ctx, BASKET_POS.x, BASKET_POS.y + 28, ripe > 0 ? `🧺 Pick (${ripe})` : '🧺 Basket');

    // Interactive Seed Cycler Tree Stump
    ctx.save();
    ctx.translate(STUMP_POS.x, STUMP_POS.y);
    drawShadow(ctx, 0, 14, 26, 7);
    ctx.fillStyle = '#B88D6B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -24, -4, 48, 20, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2E5CF';
    ctx.beginPath();
    ctx.ellipse(0, -4, 23, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF9EE';
    ctx.beginPath();
    ctx.arc(0, -8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#89C561';
    ctx.beginPath();
    ctx.ellipse(-6, -20, 5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(6, -22, 5, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    this._drawPropLabel(ctx, STUMP_POS.x, STUMP_POS.y + 28, `${CROPS[eng.selectedSeed].emoji} ${CROPS[eng.selectedSeed].shortName}`);

    // 6. Floating Magical Weather Cloud / Sunbeam
    if (eng.weather) {
      this._drawWeather(ctx, eng.weather, eng.time);
    }

    if (eng.tutorialStep === 1 && ripe > 0) {
      const ripePlot = eng.plots.find((p) => p.bedIdx < eng.bedsUnlocked && p.cropId && p.progress >= 1);
      if (ripePlot) {
        const pos = eng.getPlotWorldPos(ripePlot);
        this._drawTapHint(ctx, pos.x, pos.y - 34, 'Tap to Harvest! 🥕');
      }
    }
  }

  _drawFlowerArch(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 6, 44, Math.PI, 0);
    ctx.lineWidth = 10;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#7FB96A';
    ctx.stroke();

    const blooms = [
      [-36, -12, '#FFB7D5'],
      [-20, -32, '#FFF2A6'],
      [0, -38, '#FFB7D5'],
      [20, -32, '#FFD1A6'],
      [36, -12, '#FFB7D5'],
    ];
    blooms.forEach(([bx, by, col], i) => {
      const pulse = 1 + Math.sin(time * 3 + i) * 0.1;
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  _drawGardenFountain(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    drawShadow(ctx, 0, 16, 20, 6);
    ctx.fillStyle = '#E8DFD5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -7, 0, 14, 15, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8ED8F8';
    ctx.beginPath();
    ctx.ellipse(0, -1, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated sparkling water drops
    const drop = (time * 2.2) % 1;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5, -4 - Math.sin(drop * Math.PI) * 8, 2.2, 0, Math.PI * 2);
    ctx.arc(5, -4 - Math.sin(((drop + 0.5) % 1) * Math.PI) * 8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawPropLabel(ctx, x, y, text) {
    ctx.save();
    ctx.font = `700 10.5px ${CANVAS_FONT}`;
    const w = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(255, 249, 238, 0.94)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRectPath(ctx, x - w / 2, y - 10, w, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  _drawTapHint(ctx, x, y, text) {
    const bob = Math.sin(this.engine.time * 6) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.font = `700 11.5px ${CANVAS_FONT}`;
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = '#FFF6C8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -w / 2, -13, w, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -0.5);
    ctx.restore();
  }

  _drawWeather(ctx, weather, time) {
    const bob = Math.sin(time * 3.5) * 4;
    ctx.save();
    ctx.translate(weather.x, weather.y + bob);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;

    if (weather.type === 'rain') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-14, 0, 12, 0, Math.PI * 2);
      ctx.arc(0, -7, 15, 0, Math.PI * 2);
      ctx.arc(14, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#75C9EE';
      [-10, 0, 10].forEach((dx, i) => {
        const dy = 14 + ((time * 28 + i * 7) % 14);
        ctx.beginPath();
        ctx.arc(dx, dy, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = time * 1.4 + (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.lineTo(Math.cos(a) * 25, Math.sin(a) * 25);
        ctx.stroke();
      }
    }

    ctx.font = `800 9.5px ${CANVAS_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.fillText('TAP 2x!', 0, 34);
    ctx.restore();
  }

  // ==================== PARTICLES & FLOATING TEXT ====================

  _renderEffects(ctx) {
    const eng = this.engine;
    for (const fx of eng.effects) {
      if (fx.scene !== eng.activeScene) continue;
      const t = fx.age / fx.duration;
      const alpha = Math.max(0, 1 - Math.pow(t, 1.8));
      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.kind === 'coin_float' || fx.kind === 'harvest_pop') {
        const y = fx.y - t * 34;
        ctx.font = `800 14px ${CANVAS_FONT}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = INK;
        ctx.strokeText(fx.text, fx.x, y);
        ctx.fillStyle = fx.kind === 'harvest_pop' ? '#FFFCE6' : '#FFE054';
        ctx.fillText(fx.text, fx.x, y);
      } else if (fx.kind === 'heart') {
        const y = fx.y - t * 28;
        const s = 0.7 + Math.sin(t * Math.PI) * 0.4;
        ctx.translate(fx.x, y);
        ctx.scale(s, s);
        ctx.fillStyle = '#FF7597';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-9, -1, -9, -9, 0, -4);
        ctx.bezierCurveTo(9, -9, 9, -1, 0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (fx.kind === 'water_splash') {
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI + (i / 4) * Math.PI;
          const dist = t * 22;
          ctx.fillStyle = '#75CEEE';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(fx.x + Math.cos(a) * dist, fx.y + Math.sin(a) * dist + t * t * 14, 3.2 * (1 - t * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (fx.kind === 'sparkle') {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + t * 2;
          const dist = 6 + t * 20;
          drawStarSparkle(ctx, fx.x + Math.cos(a) * dist, fx.y + Math.sin(a) * dist, 5 * (1 - t * 0.4), fx.color || '#FFE46B');
        }
      } else if (fx.kind === 'tap_ring') {
        const radius = 8 + t * 28;
        ctx.strokeStyle = fx.color || '#FFF7CE';
        ctx.lineWidth = Math.max(1, 3.2 * (1 - t));
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === 'coin_arc') {
        const cx = fx.x + (fx.vx || 0) * fx.age;
        const cy = fx.y + (fx.vy || -70) * fx.age + 190 * fx.age * fx.age;
        const spin = Math.abs(Math.cos(fx.age * 14));
        ctx.translate(cx, cy);
        ctx.scale(Math.max(0.35, spin), 1);
        ctx.fillStyle = '#FFD44C';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFF6C8';
        ctx.beginPath();
        ctx.arc(-1.5, -1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
