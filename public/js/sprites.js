import { CAT_BREEDS } from './data.js';

export const INK = '#6B4842';

const _spriteCache = new Map();

export function drawCachedSprite(ctx, key, x, y, w, h, anchorX, anchorY, drawFn) {
  if (typeof document === 'undefined') {
    ctx.save();
    ctx.translate(x, y);
    drawFn(ctx);
    ctx.restore();
    return;
  }
  let entry = _spriteCache.get(key);
  if (!entry) {
    const scale = 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const sctx = c.getContext('2d');
    sctx.scale(scale, scale);
    sctx.translate(anchorX, anchorY);
    drawFn(sctx);
    entry = { canvas: c, w, h, anchorX, anchorY };
    _spriteCache.set(key, entry);
  }
  ctx.drawImage(entry.canvas, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawShadow(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.fillStyle = 'rgba(121, 83, 77, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHat(ctx, hatId, x, y, scale = 1) {
  if (!hatId || hatId === 'none') return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (hatId === 'straw') {
    // Sunny yellow straw hat (inspired by Sprout Meadow!)
    ctx.fillStyle = '#FBE27E';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7D25C';
    ctx.beginPath();
    ctx.arc(0, 1, 9.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F07A6E';
    ctx.fillRect(-8.5, -1.5, 17, 3.2);
    ctx.strokeRect(-8.5, -1.5, 17, 3.2);
  } else if (hatId === 'toque') {
    // Puffy white chef hat
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, -8, 6.5, 0, Math.PI * 2);
    ctx.arc(0, -11, 7.5, 0, Math.PI * 2);
    ctx.arc(6, -8, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, -9, -5, 18, 8, 3);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'frog') {
    ctx.fillStyle = '#92D37A';
    ctx.beginPath();
    ctx.arc(0, 1, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Frog eyes
    [-6, 6].forEach((ex) => {
      ctx.fillStyle = '#92D37A';
      ctx.beginPath();
      ctx.arc(ex, -9, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, -9, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex, -9, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (hatId === 'bee') {
    ctx.fillStyle = '#FFD95A';
    ctx.beginPath();
    ctx.arc(0, 1, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-9, -4); ctx.lineTo(9, -4);
    ctx.moveTo(-6, -8); ctx.lineTo(6, -8);
    ctx.stroke();
    // Little bee antennae
    ctx.lineWidth = 2;
    [-4, 4].forEach((ax) => {
      ctx.beginPath();
      ctx.moveTo(ax, -10);
      ctx.lineTo(ax * 1.4, -16);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ax * 1.4, -16, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (hatId === 'berry') {
    ctx.fillStyle = '#F36D8E';
    ctx.beginPath();
    ctx.ellipse(0, -2, 13, 8, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little seeds
    ctx.fillStyle = '#FFE8B6';
    [[-5, -2], [0, -4], [5, -1], [-2, 1], [3, 2]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 1, 0, Math.PI * 2);
      ctx.fill();
    });
    // Leaf stem
    ctx.fillStyle = '#7DC360';
    ctx.beginPath();
    ctx.ellipse(2, -10, 5, 2.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'lion') {
    ctx.fillStyle = '#D67C3E';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11, Math.sin(a) * 6 - 3, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hatId === 'crown') {
    ctx.fillStyle = '#FFD449';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(-11, -9);
    ctx.lineTo(-4, -4);
    ctx.lineTo(0, -12);
    ctx.lineTo(4, -4);
    ctx.lineTo(11, -9);
    ctx.lineTo(10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.arc(0, -3, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCat(ctx, {
  x,
  y,
  breedId = 'calico',
  scale = 1,
  time = 0,
  bounce = 0,
  apronColor = null,
  hatId = null,
  happy = false,
  isWalking = false,
  isEating = false,
  isCooking = false,
  facing = 'front',
  carryingRecipeId = null,
  carryingGolden = false,
  entitySeed = null,
}) {
  const breed = CAT_BREEDS.find((b) => b.id === breedId) || CAT_BREEDS[0];
  // Stable per-entity animation seed (fixes walking blink/ear-twitch jitter when x changes)
  const seed = entitySeed !== null && Number.isFinite(entitySeed)
    ? entitySeed * 0.37
    : breed.id.charCodeAt(0) * 0.43 + breed.id.length * 1.7;
  const isBack = facing === 'back';
  const flipX = facing === 'left' ? -1 : 1;
  const walkBob = isWalking
    ? Math.abs(Math.sin(time * 10.5)) * 3.8
    : isCooking
      ? Math.abs(Math.sin(time * 9.0 + seed)) * 2.4
      : Math.sin(time * 2.8 + seed) * 1.0;
  const walkTilt = isWalking
    ? Math.sin(time * 10.5) * 0.07
    : isCooking
      ? Math.sin(time * 9.0 + seed) * 0.045
      : Math.sin(time * 1.9 + seed) * 0.015;
  const breath = Math.sin(time * 2.8 + seed) * 0.025;
  const bounceWave = bounce > 0 ? Math.sin(bounce * Math.PI) : 0;
  const bounceLift = bounceWave * 10;
  const scaleX = scale * flipX * (1 - bounceWave * 0.13 + breath * 0.6);
  const scaleY = scale * (1 + bounceWave * 0.15 - breath);

  ctx.save();
  drawShadow(ctx, x, y + 14 * scale, (16 - bounceWave * 2.5) * scale, (5.5 - bounceWave * 0.8) * scale);
  ctx.translate(x, y - walkBob - bounceLift);
  ctx.rotate(walkTilt);
  ctx.scale(scaleX, scaleY);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const tailWag = Math.sin(time * 5.2 + seed) * 4.5;

  // Tail behind body when facing front/left/right
  if (!isBack) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.quadraticCurveTo(21, 5 + tailWag * 0.5, 20, -4 + tailWag);
    ctx.stroke();
    ctx.strokeStyle = breed.ear;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.quadraticCurveTo(21, 5 + tailWag * 0.5, 20, -4 + tailWag);
    ctx.stroke();
  }

  // VIP Lion Mane behind head (King Leo)
  if (breed.id === 'lion_vip') {
    ctx.fillStyle = '#D98043';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 15, Math.sin(a) * 14 - 3, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Cute ears with occasional natural twitch!
  const twitchPhase = (time + seed * 1.9) % 5.8;
  const rightEarTwitch = twitchPhase < 0.22 ? Math.sin((twitchPhase / 0.22) * Math.PI) * 2.4 : 0;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  // Left ear
  ctx.fillStyle = breed.ear;
  ctx.beginPath();
  ctx.moveTo(-13, -8);
  ctx.lineTo(-14, -20);
  ctx.lineTo(-4, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right ear
  ctx.fillStyle = breed.id === 'calico' ? breed.body : breed.ear;
  ctx.beginPath();
  ctx.moveTo(13, -8);
  ctx.lineTo(14 + rightEarTwitch, -20 + rightEarTwitch * 0.4);
  ctx.lineTo(4, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chubby bean body + head (classic adorable chibi cat silhouette matching References 1 & 2)
  ctx.fillStyle = breed.body;
  ctx.beginPath();
  ctx.moveTo(-15, 2);
  ctx.bezierCurveTo(-17, -14, -10, -17, 0, -17);
  ctx.bezierCurveTo(10, -17, 17, -14, 15, 2);
  ctx.bezierCurveTo(16, 12, 11, 15, 0, 15);
  ctx.bezierCurveTo(-11, 15, -16, 12, -15, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Breed markings (including stripes for tabby, gray_striped, brown_tabby!)
  if (breed.id === 'calico') {
    ctx.fillStyle = breed.ear;
    ctx.beginPath();
    ctx.arc(-9, -9, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = breed.patch;
    ctx.beginPath();
    ctx.arc(9, 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (breed.id === 'tabby' || breed.striped) {
    ctx.strokeStyle = breed.patch;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (isBack) {
      // Cute horizontal back stripes like References 1 & 2!
      ctx.moveTo(-10, -6); ctx.lineTo(-2, -4);
      ctx.moveTo(-11, 0); ctx.lineTo(-1, 2);
      ctx.moveTo(-9, 6); ctx.lineTo(0, 7);
      ctx.moveTo(4, -5); ctx.lineTo(11, -7);
      ctx.moveTo(3, 1); ctx.lineTo(11, 0);
    } else {
      ctx.moveTo(-4, -15); ctx.lineTo(-4, -11);
      ctx.moveTo(0, -16); ctx.lineTo(0, -10);
      ctx.moveTo(4, -15); ctx.lineTo(4, -11);
      ctx.moveTo(-14, -2); ctx.lineTo(-10, -1);
      ctx.moveTo(14, -2); ctx.lineTo(10, -1);
    }
    ctx.stroke();
  } else if (!isBack && (breed.id === 'tuxedo' || breed.id === 'chef_truffle')) {
    ctx.fillStyle = breed.belly;
    ctx.beginPath();
    ctx.ellipse(0, 7, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (breed.id === 'chef_truffle') {
      ctx.fillStyle = '#F4C65D';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.lineTo(-5, -0.5); ctx.lineTo(-5, 4.5); ctx.closePath();
      ctx.moveTo(0, 2); ctx.lineTo(5, -0.5); ctx.lineTo(5, 4.5); ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (breed.id === 'sakura') {
    ctx.fillStyle = '#FF90B3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-9, -13, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF39E';
    ctx.beginPath();
    ctx.arc(-9, -13, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Apron for chefs / waiters (soft pastel green or coral matching References 1 & 2!)
  if (apronColor) {
    ctx.fillStyle = apronColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    roundRectPath(ctx, -12, 3, 24, 11, 5);
    ctx.fill();
    ctx.stroke();
    if (!isBack) {
      ctx.fillStyle = '#F4C65D';
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.lineTo(-5, -1); ctx.lineTo(-5, 5); ctx.closePath();
      ctx.moveTo(0, 2); ctx.lineTo(5, -1); ctx.lineTo(5, 5); ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Little paws with alternating walk step animation!
  const leftStep = isWalking ? Math.sin(time * 10.5) * 2.2 : 0;
  const rightStep = isWalking ? -Math.sin(time * 10.5) * 2.2 : 0;
  ctx.fillStyle = breed.belly;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(-7, 13 + leftStep, 3.5, 0, Math.PI * 2);
  ctx.arc(7, 13 + rightStep, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isBack) {
    // Back-facing curled fluffy tail resting over back (iconic Cat Snack Bar detail!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(-2, 11);
    ctx.quadraticCurveTo(-11 + tailWag * 0.45, 5, -7 + tailWag * 0.65, -3);
    ctx.stroke();
    ctx.strokeStyle = breed.ear;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-2, 11);
    ctx.quadraticCurveTo(-11 + tailWag * 0.45, 5, -7 + tailWag * 0.65, -3);
    ctx.stroke();
  } else {
    // Rosy cheeks
    ctx.fillStyle = breed.cheek;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(-9, -1, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -1, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Eyes (with blinking, happy arcs, eating yum-eyes, & specular sparkles!)
    const isBlinking = !happy && !isEating && time > 0 && ((time + seed) % 4.3) < 0.13;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 2.0;
    if (happy || isEating) {
      ctx.beginPath();
      ctx.arc(-6, -5, 2.7, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -5, 2.7, Math.PI, 0);
      ctx.stroke();
    } else if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(-8.5, -5); ctx.lineTo(-3.5, -5);
      ctx.moveTo(3.5, -5); ctx.lineTo(8.5, -5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-6, -5, 2.2, 0, Math.PI * 2);
      ctx.arc(6, -5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-6.7, -5.8, 0.8, 0, Math.PI * 2);
      ctx.arc(5.3, -5.8, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
    }

    // "w" kitty mouth (or happy munching mouth while eating!)
    if (isEating && Math.sin(time * 12) > 0) {
      ctx.fillStyle = '#F28A8A';
      ctx.beginPath();
      ctx.arc(0, 0.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-3.2, -1.2);
      ctx.quadraticCurveTo(-1.6, 1.2, 0, -0.8);
      ctx.quadraticCurveTo(1.6, 1.2, 3.2, -1.2);
      ctx.stroke();
    }
  }

  // Optional hat
  if (hatId && hatId !== 'none') {
    drawHat(ctx, hatId, 0, -18, 0.92);
  }

  // Carrying dish on tray (just like References 1 & 2!)
  if (carryingRecipeId) {
    ctx.save();
    // Un-flip dish icon so it doesn't look mirrored when walking left
    if (flipX < 0) ctx.scale(-1, 1);
    const trayY = isBack ? -20 : -18;
    if (carryingGolden) {
      ctx.fillStyle = 'rgba(244, 198, 93, 0.45)';
      ctx.beginPath();
      ctx.arc(0, trayY - 6, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFF9EE';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, trayY, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawDishIcon(ctx, carryingRecipeId, 0, trayY - 6, 0.85, carryingGolden);
    ctx.restore();
  }

  ctx.restore();
}

// Adorable Sentient Veggie Sprout Buddies from Image 3!
export function drawSproutBuddy(ctx, { x, y, type = 'pip', time = 0, bounce = 0, hatId = null }) {
  const phase = type === 'pip' ? 0 : 2.1;
  const bob = Math.abs(Math.sin(time * 4.5 + phase)) * 2.8;
  const bounceWave = bounce > 0 ? Math.sin(bounce * Math.PI) : 0;
  const jump = bounceWave * 13;
  const sx = 1 - bounceWave * 0.14 + Math.sin(time * 3.2 + phase) * 0.025;
  const sy = 1 + bounceWave * 0.16 - Math.sin(time * 3.2 + phase) * 0.025;

  ctx.save();
  drawShadow(ctx, x, y + 12, 14 - bounceWave * 2, 5 - bounceWave * 0.8);
  ctx.translate(x, y - bob - jump);
  ctx.scale(sx, sy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Little round radish/turnip body
  ctx.fillStyle = type === 'pip' ? '#FFF8EE' : '#FFFDF7';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13.5, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little stubby feet
  ctx.fillStyle = '#F7E7D5';
  ctx.beginPath();
  ctx.arc(-5, 11.5, 3, 0, Math.PI * 2);
  ctx.arc(5, 11.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheeks
  ctx.fillStyle = '#F8A99B';
  ctx.beginPath();
  ctx.ellipse(-7.5, 4, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5, 4, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny adorable dot eyes
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-4.2, 2, 1.9, 0, Math.PI * 2);
  ctx.arc(4.2, 2, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Head topper: Straw Hat for Pip, Cute Sprout Leaf for Mochi!
  if (hatId && hatId !== 'none') {
    drawHat(ctx, hatId, 0, -10, 0.92);
  } else if (type === 'pip') {
    drawHat(ctx, 'straw', 0, -10, 0.95);
  } else {
    // Leafy radish sprout crown
    ctx.fillStyle = '#89C561';
    ctx.beginPath();
    ctx.ellipse(-6, -12, 6.5, 3.6, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(5, -13, 7, 3.8, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawCropSprite(ctx, cropId, x, y, progress, time = 0, bounce = 0, isGolden = false) {
  const bScale = 1 + (bounce > 0 ? Math.sin(bounce * Math.PI) * 0.22 : 0);
  const readyPulse = progress >= 1 ? 1 + Math.sin(time * 5 + x * 0.1) * 0.06 : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(bScale * readyPulse, bScale * readyPulse);

  if (isGolden) {
    ctx.fillStyle = `rgba(255, 218, 74, ${0.32 + Math.sin(time * 5 + x) * 0.12})`;
    ctx.beginPath();
    ctx.arc(0, -1, 16, 0, Math.PI * 2);
    ctx.fill();
    drawStarSparkle(ctx, -12, -13, 3.8, '#FFE46B');
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Stage 1: Tiny two-leaf sprout (matching Image 3!)
  if (progress < 0.42) {
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -1);
    ctx.stroke();
    ctx.fillStyle = '#9AD268';
    ctx.beginPath();
    ctx.ellipse(-5, -3, 5.2, 3, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(5, -3, 5.2, 3, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Stage 2: Bigger leafy bush
  if (progress < 0.88) {
    ctx.fillStyle = '#84C25B';
    ctx.beginPath();
    ctx.ellipse(-7, -2, 6.5, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(7, -2, 6.5, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A3D672';
    ctx.beginPath();
    ctx.ellipse(0, -7, 5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Stage 3: Ready-to-harvest plump crop!
  if (cropId === 'carrot') {
    // Leafy top
    ctx.fillStyle = '#85C45B';
    ctx.beginPath();
    ctx.ellipse(-5, -10, 4.5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5, -10, 4.5, 3, 0.5, 0, Math.PI * 2);
    ctx.ellipse(0, -12, 3.8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Plump orange carrot
    ctx.fillStyle = '#F3934B';
    roundRectPath(ctx, -9, -7, 18, 16, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#D97432';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -1); ctx.lineTo(1, -1);
    ctx.moveTo(0, 4); ctx.lineTo(5, 4);
    ctx.stroke();
  } else if (cropId === 'tomato') {
    // Vine & 3 plump red tomatoes (matching Image 3!)
    ctx.strokeStyle = '#6EA54E';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 8); ctx.quadraticCurveTo(-2, -4, 1, -12);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    [[-6, 3], [6, 2], [0, -7]].forEach(([tx, ty]) => {
      ctx.fillStyle = '#ED6C67';
      ctx.beginPath();
      ctx.arc(tx, ty, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE0DC';
      ctx.beginPath();
      ctx.arc(tx - 2, ty - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cropId === 'wheat') {
    ctx.fillStyle = '#F5CF6A';
    [-6, 0, 6].forEach((wx, idx) => {
      const h = idx === 1 ? -13 : -9;
      ctx.beginPath();
      ctx.ellipse(wx, h + 6, 4, 8, (idx - 1) * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (cropId === 'potato') {
    // Cozy warm brown spud mound (matching Image 3!)
    ctx.fillStyle = '#E0BE8E';
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 7.5, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B78C5D';
    ctx.beginPath();
    ctx.arc(-4, -1, 1.2, 0, Math.PI * 2);
    ctx.arc(4, -2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'berry') {
    ctx.fillStyle = '#F36D8E';
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-11, 4, -11, -7, 0, -7);
    ctx.bezierCurveTo(11, -7, 11, 4, 0, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#82C35D';
    ctx.beginPath();
    ctx.ellipse(-4, -8, 4.5, 2.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(4, -8, 4.5, 2.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF3C4';
    [[-3, -1], [3, -1], [0, 3]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cropId === 'mushroom') {
    ctx.fillStyle = '#F6EAD8';
    roundRectPath(ctx, -5, -1, 10, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9876B';
    ctx.beginPath();
    ctx.arc(0, -2, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF6E8';
    ctx.beginPath();
    ctx.arc(-4, -6, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ready sparkle star!
  if (progress >= 1) {
    const sy = -17 + Math.sin(time * 6 + x) * 2;
    drawStarSparkle(ctx, 11, sy, 4.5, '#FFE46B');
  }

  ctx.restore();
}

export function drawDishIcon(ctx, recipeId, x, y, scale = 1, isGolden = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isGolden) {
    ctx.fillStyle = 'rgba(255, 214, 70, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  if (recipeId === 'carrot_juice') {
    // Tall glass with orange carrot juice & straw (matching Image 2!)
    ctx.fillStyle = '#FFF9EE';
    roundRectPath(ctx, -6.5, -8, 13, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FBA34A';
    roundRectPath(ctx, -5, -3, 10, 10, 2);
    ctx.fill();
    // Straw
    ctx.strokeStyle = '#EE6E67';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(2, -5); ctx.lineTo(4, -12); ctx.lineTo(8, -11);
    ctx.stroke();
  } else if (recipeId === 'tomato_salad') {
    ctx.fillStyle = '#FFF7EE';
    ctx.beginPath();
    ctx.arc(0, 2, 10, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#89CA67';
    ctx.beginPath();
    ctx.arc(-4, -1, 5, 0, Math.PI * 2);
    ctx.arc(4, -1, 5, 0, Math.PI * 2);
    ctx.arc(0, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF6C66';
    ctx.beginPath();
    ctx.arc(-3, -3, 2.5, 0, Math.PI * 2);
    ctx.arc(4, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (recipeId === 'garden_bagel') {
    // Cute sliced bagel (matching Image 2!)
    ctx.fillStyle = '#EAB779';
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF6E8';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (recipeId === 'sprout_sandwich') {
    // Triangle club sandwich (matching Image 2!)
    ctx.fillStyle = '#F6DFAF';
    ctx.beginPath();
    ctx.moveTo(-10, 6); ctx.lineTo(0, -9); ctx.lineTo(10, 6); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#79BC57';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, 2); ctx.lineTo(7, 2);
    ctx.stroke();
    ctx.strokeStyle = '#EC6963';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-5, -1); ctx.lineTo(5, -1);
    ctx.stroke();
  } else if (recipeId === 'tomato_pasta') {
    ctx.fillStyle = '#FFF9EE';
    ctx.beginPath();
    ctx.ellipse(0, 3, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8CF6D';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EB6A5E';
    ctx.beginPath();
    ctx.arc(0, -2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (recipeId === 'potato_soup') {
    ctx.fillStyle = '#E08E6D';
    ctx.beginPath();
    ctx.arc(0, 1, 10, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF1C1';
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78BC5B';
    ctx.beginPath();
    ctx.arc(0, 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (recipeId === 'berry_cake') {
    // Layered berry cake (matching Image 1!)
    ctx.fillStyle = '#FFF6EA';
    roundRectPath(ctx, -9, -5, 18, 13, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F48CA8';
    roundRectPath(ctx, -9, -5, 18, 5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ED5B79';
    ctx.beginPath();
    ctx.arc(0, -8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (recipeId === 'shroom_burger') {
    // Tall deluxe burger (matching Image 2 glowing burger!)
    ctx.fillStyle = '#EEA758';
    roundRectPath(ctx, -10, 3, 20, 5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9C5C44';
    roundRectPath(ctx, -10.5, -1, 21, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#82C35D';
    roundRectPath(ctx, -11, -3.5, 22, 3, 2);
    ctx.fill();
    ctx.fillStyle = '#F2AF5E';
    ctx.beginPath();
    ctx.arc(0, -3, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (recipeId === 'berry_milkshake') {
    // Tall creamy milkshake glass with whipped top, cherry & straw (exact match to References 1 & 2!)
    // Straw
    ctx.strokeStyle = '#E56D78';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(-5, -13);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    // Tall tulip glass
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.moveTo(-6.5, -5);
    ctx.lineTo(6.5, -5);
    ctx.lineTo(4.2, 7.5);
    ctx.lineTo(-4.2, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pastel strawberry cream swirl inside
    ctx.fillStyle = '#F5C4C8';
    ctx.beginPath();
    ctx.moveTo(-5.2, -2);
    ctx.lineTo(5.2, -2);
    ctx.lineTo(3.6, 6.2);
    ctx.lineTo(-3.6, 6.2);
    ctx.closePath();
    ctx.fill();
    // Pedestal base
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.ellipse(0, 9.5, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Whipped cream puff
    ctx.fillStyle = '#FFF9EE';
    ctx.beginPath();
    ctx.arc(0, -5.5, 5.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright ruby cherry on top
    ctx.fillStyle = '#E8535B';
    ctx.beginPath();
    ctx.arc(1, -9.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (recipeId === 'catpuccino') {
    // Cozy cream coffee mug with kitty-ear latte foam art!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    // Handle
    ctx.beginPath();
    ctx.arc(8, 1, 3.8, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    // Mug body
    ctx.fillStyle = '#FFF3DF';
    roundRectPath(ctx, -8.5, -5, 16, 14, 5);
    ctx.fill();
    ctx.stroke();
    // Coffee surface + cat foam
    ctx.fillStyle = '#B87C58';
    ctx.beginPath();
    ctx.ellipse(-0.5, -4.5, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(-0.5, -5.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Tiny latte art cat ears
    ctx.beginPath();
    ctx.moveTo(-3.5, -7); ctx.lineTo(-4, -10.5); ctx.lineTo(-1, -8.2);
    ctx.moveTo(2.5, -7); ctx.lineTo(3, -10.5); ctx.lineTo(0, -8.2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawSpeechBubble(ctx, x, y, recipeId, qty = 1, isHighlighted = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = isHighlighted ? '#E58A2E' : INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#FFFDF9';

  // Bubble body
  roundRectPath(ctx, -19, -20, 38, 34, 12);
  ctx.fill();
  ctx.stroke();

  // Bubble pointer tail
  ctx.beginPath();
  ctx.moveTo(-5, 14);
  ctx.lineTo(0, 20);
  ctx.lineTo(5, 14);
  ctx.fill();
  ctx.stroke();

  // Erase inner stroke where tail meets bubble
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(-5, 11, 10, 4);

  // Dish icon inside
  drawDishIcon(ctx, recipeId, 0, -3, 0.96, false);

  // Cute green quantity badge (just like Images 1 & 2!)
  ctx.fillStyle = '#68B978';
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(14, 9, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 10px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(qty), 14, 9.5);

  ctx.restore();
}

export function drawPieTimer(ctx, x, y, progress, isGolden = false) {
  const clamped = Math.max(0, Math.min(1, progress));
  ctx.save();
  ctx.translate(x, y);

  // Subtle shadow behind hovering pie timer
  ctx.fillStyle = 'rgba(107, 72, 66, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 2, 12.2, 0, Math.PI * 2);
  ctx.fill();

  // Outer warm dark-brown ring + cream rim
  ctx.fillStyle = '#4B3944';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pie-chart golden sweep clockwise from 12 o'clock
  if (clamped > 0.005) {
    ctx.fillStyle = isGolden ? '#FFE65C' : '#F9D34E';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 9.8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamped);
    ctx.closePath();
    ctx.fill();

    // Crisp divider spokes
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -9.8);
    ctx.moveTo(0, 0);
    const endA = -Math.PI / 2 + Math.PI * 2 * clamped;
    ctx.lineTo(Math.cos(endA) * 9.8, Math.sin(endA) * 9.8);
    ctx.stroke();
  }

  // Glossy rim highlight
  ctx.strokeStyle = 'rgba(255, 250, 236, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 10.6, -Math.PI * 0.85, -Math.PI * 0.2);
  ctx.stroke();

  if (isGolden) {
    drawStarSparkle(ctx, 12, -10, 4.8, '#FFE46B');
  }
  ctx.restore();
}

export function drawStarSparkle(ctx, x, y, size, color = '#FFE46B') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.38;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawPastelTree(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawShadow(ctx, 0, 26, 22, 7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  // Trunk
  ctx.fillStyle = '#B78366';
  roundRectPath(ctx, -7, 2, 14, 24, 5);
  ctx.fill();
  ctx.stroke();
  // Fluffy sage-green canopy
  ctx.fillStyle = '#89B872';
  ctx.beginPath();
  ctx.arc(-15, -6, 15, 0, Math.PI * 2);
  ctx.arc(15, -6, 15, 0, Math.PI * 2);
  ctx.arc(0, -18, 19, 0, Math.PI * 2);
  ctx.arc(0, -2, 16, 0, Math.PI * 2);
  ctx.fill();
  // Soft outline around canopy silhouette
  ctx.beginPath();
  ctx.arc(-15, -6, 15, Math.PI * 0.4, Math.PI * 1.4);
  ctx.arc(0, -18, 19, Math.PI * 1.1, Math.PI * 1.9);
  ctx.arc(15, -6, 15, Math.PI * 1.6, Math.PI * 0.6);
  ctx.stroke();
  // Soft highlight puffs
  ctx.fillStyle = '#A4CE87';
  ctx.beginPath();
  ctx.arc(-6, -18, 7, 0, Math.PI * 2);
  ctx.arc(7, -11, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGardenShed(ctx, x, y) {
  drawCachedSprite(ctx, 'garden_shed_v4', x, y, 108, 104, 54, 58, (sctx) => {
    drawShadow(sctx, 0, 27, 32, 8);
    sctx.strokeStyle = INK;
    sctx.lineWidth = 2.4;
    sctx.lineJoin = 'round';
    sctx.lineCap = 'round';

    // Little wooden feet
    sctx.fillStyle = '#B88964';
    roundRectPath(sctx, -20, 20, 10, 6, 3);
    sctx.fill();
    sctx.stroke();
    roundRectPath(sctx, 10, 20, 10, 6, 3);
    sctx.fill();
    sctx.stroke();

    // Shed body
    sctx.fillStyle = '#C9A17E';
    roundRectPath(sctx, -25, -14, 50, 38, 6);
    sctx.fill();
    sctx.stroke();

    // Inner open cupboard alcove
    sctx.fillStyle = '#A67C5E';
    roundRectPath(sctx, -18, -4, 34, 24, 4);
    sctx.fill();
    sctx.stroke();

    // Silver trowel
    sctx.fillStyle = '#9EB0B8';
    roundRectPath(sctx, -14, 7, 8, 10, 3);
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = '#F2D28B';
    sctx.fillRect(-11.5, -1, 3, 9);
    sctx.strokeRect(-11.5, -1, 3, 9);

    // Stacked white watering pot / twine roll
    sctx.fillStyle = '#FFF8EE';
    roundRectPath(sctx, -2, 5, 13, 12, 3);
    sctx.fill();
    sctx.stroke();
    sctx.strokeStyle = 'rgba(121,83,77,0.35)';
    sctx.beginPath();
    sctx.moveTo(-1, 10); sctx.lineTo(10, 10);
    sctx.stroke();
    sctx.strokeStyle = INK;

    // Swung-open cupboard door on right with hanging yellow gardening gloves (Reference 3!)
    sctx.fillStyle = '#C39471';
    roundRectPath(sctx, 16, -6, 12, 27, 3);
    sctx.fill();
    sctx.stroke();
    // Hanging yellow gloves
    sctx.fillStyle = '#F7DC6F';
    sctx.beginPath();
    sctx.arc(22, 5, 4.8, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    sctx.beginPath();
    sctx.arc(20, 9, 2.2, 0, Math.PI * 2);
    sctx.arc(24, 9, 2.2, 0, Math.PI * 2);
    sctx.fill();

    // Slanted wooden roof
    sctx.fillStyle = '#B88964';
    sctx.beginPath();
    sctx.moveTo(-30, -12);
    sctx.lineTo(0, -34);
    sctx.lineTo(30, -12);
    sctx.closePath();
    sctx.fill();
    sctx.stroke();
    // Little roof knob
    sctx.fillStyle = '#E0BC99';
    sctx.beginPath();
    sctx.arc(0, -19, 2.6, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();

    // Climbing leafy vines on both sides (Reference 3!)
    sctx.fillStyle = '#89C45E';
    [[-24, -4], [-20, -14], [-26, 4], [17, -12], [22, -16]].forEach(([vx, vy]) => {
      sctx.beginPath();
      sctx.arc(vx, vy, 5.2, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    });
  });
}

export function drawBambooWell(ctx, x, y, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, 0, 14, 24, 7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  // Stone basin (matching Image 3!)
  ctx.fillStyle = '#9FA7AD';
  ctx.beginPath();
  ctx.ellipse(0, 6, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sparkling spring water
  ctx.fillStyle = '#B8E5F2';
  ctx.beginPath();
  ctx.ellipse(0, 4, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Animated water ripple
  const r = 4 + ((time * 8) % 9);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 4, r, r * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Bamboo spout
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#CCA27B';
  ctx.save();
  ctx.translate(-14, -8);
  ctx.rotate(0.45);
  roundRectPath(ctx, -10, -4, 20, 8, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawHarvestBasket(ctx, x, y, count = 0) {
  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, 0, 14, 24, 7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  // Woven bowl
  ctx.fillStyle = '#F2E0C4';
  ctx.beginPath();
  ctx.arc(0, 2, 22, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute peeking veggies inside!
  if (count > 0) {
    // Smiling carrot
    ctx.fillStyle = '#F2934B';
    ctx.beginPath();
    ctx.ellipse(-7, -3, 7, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-9, -4, 1.3, 0, Math.PI * 2);
    ctx.arc(-5, -4, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Smiling radish
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(7, -1, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#87C45E';
    ctx.beginPath();
    ctx.ellipse(7, -11, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(4.5, -1, 1.3, 0, Math.PI * 2);
    ctx.arc(9.5, -1, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front basket rim
  ctx.fillStyle = '#E8CEAA';
  roundRectPath(ctx, -23, 0, 46, 8, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawTipJar(ctx, x, y, coins = 0, cap = 100, time = 0, bounce = 0) {
  const fillRatio = Math.min(1, Math.max(0, coins / Math.max(1, cap)));
  const bScale = 1 + (bounce > 0 ? Math.sin(bounce * Math.PI) * 0.18 : 0);

  ctx.save();
  drawShadow(ctx, x, y + 18, 22, 6);
  ctx.translate(x, y);
  ctx.scale(bScale, bScale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.lineJoin = 'round';

  // Cozy wooden pedestal table
  ctx.fillStyle = '#DFAD85';
  roundRectPath(ctx, -20, 4, 40, 14, 5);
  ctx.fill();
  ctx.stroke();

  // Glass honey-paw jar body
  ctx.fillStyle = 'rgba(255, 252, 244, 0.88)';
  roundRectPath(ctx, -13, -18, 26, 24, 8);
  ctx.fill();

  // Golden coin pile inside jar
  if (coins >= 1) {
    const h = Math.max(5, Math.round(18 * fillRatio));
    ctx.fillStyle = '#FFD24C';
    roundRectPath(ctx, -10.5, 4 - h, 21, h, 5);
    ctx.fill();
  }

  // Jar outline & cork lid
  roundRectPath(ctx, -13, -18, 26, 24, 8);
  ctx.stroke();
  ctx.fillStyle = '#D99B66';
  roundRectPath(ctx, -9, -22, 18, 5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Cute pink paw sticker on glass
  ctx.fillStyle = '#F48CA8';
  ctx.beginPath();
  ctx.arc(0, -5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Twinkle star when coins ready to collect!
  if (coins >= 10) {
    const sy = -26 + Math.sin(time * 5.5) * 2;
    drawStarSparkle(ctx, 13, sy, 4.5, '#FFE46B');
  }

  ctx.restore();
}

export function drawLuckyBalloon(ctx, x, y, time = 0) {
  const bob = Math.sin(time * 3.2) * 5;
  const sway = Math.sin(time * 2.1) * 0.06;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(sway);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.lineJoin = 'round';

  // Strings to gift box
  ctx.beginPath();
  ctx.moveTo(-7, 6); ctx.lineTo(-5, 17);
  ctx.moveTo(7, 6); ctx.lineTo(5, 17);
  ctx.stroke();

  // Cute ribbon-wrapped mystery gift box
  ctx.fillStyle = '#FFF7E8';
  roundRectPath(ctx, -9, 16, 18, 15, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FF7597';
  ctx.fillRect(-2, 16, 4, 15);
  ctx.fillRect(-9, 22, 18, 3.5);
  roundRectPath(ctx, -9, 16, 18, 15, 4);
  ctx.stroke();

  // Chubby pastel hot-air paw balloon
  ctx.fillStyle = '#FFB5C8';
  ctx.beginPath();
  ctx.arc(0, -8, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream stripe highlight & cute cat ears on balloon!
  ctx.fillStyle = '#FFF5D6';
  ctx.beginPath();
  ctx.ellipse(0, -8, 7, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little paw print emblem
  ctx.fillStyle = '#F07A6E';
  ctx.beginPath();
  ctx.arc(0, -7, 3.2, 0, Math.PI * 2);
  ctx.arc(-3.5, -11.5, 1.5, 0, Math.PI * 2);
  ctx.arc(0, -12.5, 1.5, 0, Math.PI * 2);
  ctx.arc(3.5, -11.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  drawStarSparkle(ctx, 16, -18, 4.5, '#FFE46B');
  ctx.restore();
}

export function drawBistroSignboard(ctx, x, y, time = 0) {
  // Original lighted pastel signboard inspired by References 1 & 2 (right of archway!)
  drawCachedSprite(ctx, 'bistro_signboard_v4', x, y, 88, 124, 44, 62, (sctx) => {
    drawShadow(sctx, 0, 44, 34, 8);
    sctx.strokeStyle = INK;
    sctx.lineWidth = 2.4;
    sctx.lineJoin = 'round';
    sctx.lineCap = 'round';

    // Standing frame base & metal cap
    sctx.fillStyle = '#D8B394';
    roundRectPath(sctx, -32, -46, 64, 88, 8);
    sctx.fill();
    sctx.stroke();

    // Warm cream & butter-yellow illuminated poster backdrop
    const grad = sctx.createLinearGradient(0, -40, 0, 36);
    grad.addColorStop(0, '#FFF6CC');
    grad.addColorStop(0.58, '#FFE9A8');
    grad.addColorStop(1, '#F5C4C8');
    sctx.fillStyle = grad;
    roundRectPath(sctx, -28, -42, 56, 80, 6);
    sctx.fill();
    sctx.stroke();

    // Cute orange tabby mascot peeking over a mint scarf
    sctx.fillStyle = '#F3B36C';
    sctx.beginPath();
    sctx.moveTo(-18, -10);
    sctx.lineTo(-20, -28);
    sctx.lineTo(-7, -20);
    sctx.lineTo(7, -20);
    sctx.lineTo(20, -28);
    sctx.lineTo(18, -10);
    sctx.arc(0, -6, 19, 0, Math.PI, false);
    sctx.closePath();
    sctx.fill();
    sctx.stroke();

    // Forehead stripes
    sctx.strokeStyle = '#C97B40';
    sctx.lineWidth = 2.1;
    sctx.beginPath();
    sctx.moveTo(-4, -20); sctx.lineTo(-4, -15);
    sctx.moveTo(0, -21); sctx.lineTo(0, -14);
    sctx.moveTo(4, -20); sctx.lineTo(4, -15);
    sctx.stroke();

    // Mint scarf around mascot
    sctx.strokeStyle = INK;
    sctx.fillStyle = '#A9D4B1';
    sctx.beginPath();
    sctx.ellipse(0, 6, 18, 7, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();

    // Happy mascot face
    sctx.fillStyle = INK;
    sctx.beginPath();
    sctx.arc(-6.5, -10, 2, 0, Math.PI * 2);
    sctx.arc(6.5, -10, 2, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = '#F5A6A6';
    sctx.beginPath();
    sctx.ellipse(-11, -7, 3, 1.8, 0, 0, Math.PI * 2);
    sctx.ellipse(11, -7, 3, 1.8, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.strokeStyle = INK;
    sctx.lineWidth = 1.8;
    sctx.beginPath();
    sctx.moveTo(-3, -7);
    sctx.quadraticCurveTo(0, -4, 3, -7);
    sctx.stroke();

    // Cream plaque banner: "WHISKER BISTRO"
    sctx.fillStyle = '#FFF3DF';
    roundRectPath(sctx, -25, 11, 50, 23, 6);
    sctx.fill();
    sctx.stroke();

    sctx.fillStyle = '#D46B7A';
    sctx.font = '900 8.5px ui-rounded, Fredoka, Nunito, sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('WHISKER', 0, 19);
    sctx.fillStyle = INK;
    sctx.font = '900 7.5px ui-rounded, Fredoka, Nunito, sans-serif';
    sctx.fillText('BISTRO', 0, 28);
  });

  // Gentle live sparkle beside signboard
  if (Math.sin(time * 3.2) > 0.25) {
    drawStarSparkle(ctx, x - 24, y - 34, 3.6, '#FFF3B0');
  }
}

export function drawPottedBistroPlant(ctx, x, y, scale = 1) {
  const key = `potted_plant_v4_${scale.toFixed(2)}`;
  drawCachedSprite(ctx, key, x, y, 76 * scale, 96 * scale, 38 * scale, 56 * scale, (sctx) => {
    sctx.scale(scale, scale);
    drawShadow(sctx, 0, 26, 20, 6.5);
    sctx.strokeStyle = INK;
    sctx.lineWidth = 2.4;
    sctx.lineJoin = 'round';

    // Warm terracotta pot
    sctx.fillStyle = '#B97862';
    sctx.beginPath();
    sctx.moveTo(-14, 10);
    sctx.lineTo(14, 10);
    sctx.lineTo(10, 25);
    sctx.lineTo(-10, 25);
    sctx.closePath();
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = '#C98A73';
    roundRectPath(sctx, -16, 6, 32, 6, 3);
    sctx.fill();
    sctx.stroke();

    // Soft leafy sage bush (matching References 1 & 2!)
    sctx.fillStyle = '#89B87B';
    const puffs = [
      [-11, -3, 12],
      [11, -3, 12],
      [-7, -14, 11],
      [8, -14, 11],
      [0, -22, 12],
      [0, -5, 13],
    ];
    for (const [px, py, pr] of puffs) {
      sctx.beginPath();
      sctx.arc(px, py, pr, 0, Math.PI * 2);
      sctx.fill();
    }
    // Outer cozy hand-drawn silhouette strokes
    sctx.beginPath();
    sctx.arc(-11, -3, 12, Math.PI * 0.45, Math.PI * 1.45);
    sctx.arc(-7, -14, 11, Math.PI * 0.9, Math.PI * 1.6);
    sctx.arc(0, -22, 12, Math.PI * 1.15, Math.PI * 1.85);
    sctx.arc(8, -14, 11, Math.PI * 1.4, Math.PI * 2.1);
    sctx.arc(11, -3, 12, Math.PI * 1.65, Math.PI * 0.55);
    sctx.stroke();

    // Soft mint highlights
    sctx.fillStyle = '#A9D4B1';
    sctx.beginPath();
    sctx.arc(-4, -18, 5, 0, Math.PI * 2);
    sctx.arc(6, -9, 4.2, 0, Math.PI * 2);
    sctx.fill();
  });
}

export function drawCatHeadPlanter(ctx, x, y) {
  // Exact charming Reference 3 top-left white ceramic cat pot with leafy succulent!
  drawCachedSprite(ctx, 'cat_head_planter_v4', x, y, 64, 84, 32, 52, (sctx) => {
    drawShadow(sctx, 0, 16, 17, 5.5);
    sctx.strokeStyle = INK;
    sctx.lineWidth = 2.3;
    sctx.lineJoin = 'round';
    sctx.lineCap = 'round';

    // Ceramic white cat head pot
    sctx.fillStyle = '#FFFDF8';
    sctx.beginPath();
    sctx.moveTo(-14, -4);
    sctx.lineTo(-15, -16);
    sctx.lineTo(-5, -11);
    sctx.lineTo(5, -11);
    sctx.lineTo(15, -16);
    sctx.lineTo(14, -4);
    sctx.arc(0, 2, 16, 0, Math.PI, false);
    sctx.closePath();
    sctx.fill();
    sctx.stroke();

    // Cute eyes + rosy cheeks
    sctx.fillStyle = INK;
    sctx.beginPath();
    sctx.arc(-6, 4, 1.8, 0, Math.PI * 2);
    sctx.arc(6, 4, 1.8, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = '#F3B39D';
    sctx.beginPath();
    sctx.ellipse(-10, 7, 3.2, 2.2, 0, 0, Math.PI * 2);
    sctx.ellipse(10, 7, 3.2, 2.2, 0, 0, Math.PI * 2);
    sctx.fill();

    // Leafy succulent plant sprouting out of top
    sctx.fillStyle = '#8BC48A';
    const leaves = [
      [-6, -15, 6.5, 4, -0.4],
      [6, -16, 6.5, 4, 0.4],
      [-5, -24, 6, 3.8, -0.35],
      [5, -25, 6, 3.8, 0.35],
      [0, -33, 5.5, 4, 0],
    ];
    for (const [lx, ly, rx, ry, rot] of leaves) {
      sctx.beginPath();
      sctx.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
  });
}

export function drawStackedProduceCrates(ctx, x, y, ready = true, cooldown = 0) {
  // Exact Reference 3 top-left stacked wooden crates with gingham cloth & oranges (serves as Compost/Stockpile!)
  drawCachedSprite(ctx, 'produce_crates_v4', x, y, 92, 92, 46, 48, (sctx) => {
    drawShadow(sctx, 0, 26, 28, 7.5);
    sctx.strokeStyle = INK;
    sctx.lineWidth = 2.3;
    sctx.lineJoin = 'round';

    // Bottom wooden crate
    sctx.fillStyle = '#E8D0A7';
    roundRectPath(sctx, -26, 2, 48, 22, 4);
    sctx.fill();
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(-26, 13); sctx.lineTo(22, 13);
    sctx.stroke();

    // Top slightly rotated wooden crate
    sctx.save();
    sctx.translate(-2, -10);
    sctx.rotate(-0.08);
    sctx.fillStyle = '#F2DCB4';
    roundRectPath(sctx, -24, -12, 48, 24, 4);
    sctx.fill();
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(-24, 0); sctx.lineTo(24, 0);
    sctx.stroke();

    // Draped pastel peach-and-cream gingham cloth over top crate
    sctx.fillStyle = '#FFF3DF';
    roundRectPath(sctx, -14, -14, 24, 20, 4);
    sctx.fill();
    sctx.fillStyle = '#F3B39D';
    sctx.fillRect(-14, -10, 24, 5);
    sctx.fillRect(-6, -14, 6, 20);
    sctx.fillRect(4, -14, 5, 20);
    roundRectPath(sctx, -14, -14, 24, 20, 4);
    sctx.stroke();
    sctx.restore();

    // Little leafy citrus fruits at crate base (Reference 3!)
    sctx.fillStyle = '#89B872';
    sctx.beginPath();
    sctx.ellipse(-6, 23, 6, 3, -0.3, 0, Math.PI * 2);
    sctx.ellipse(16, 22, 6, 3, 0.3, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = '#F4C65D';
    sctx.beginPath();
    sctx.arc(3, 25, 6, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = '#F3A85A';
    sctx.beginPath();
    sctx.arc(13, 22, 5.5, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
  });

  // Live Compost ready sparkle or cooldown badge
  ctx.save();
  ctx.translate(x, y);
  if (ready) {
    drawStarSparkle(ctx, 20, -22, 4.5, '#F4C65D');
  } else if (cooldown > 0) {
    ctx.fillStyle = 'rgba(255, 243, 223, 0.94)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, -17, -34, 34, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '800 9px ui-rounded, Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.ceil(cooldown)}s`, 0, -26);
  }
  ctx.restore();
}

export function drawClover(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#86B664';
  const offsets = [
    [-5.5, -5.5],
    [5.5, -5.5],
    [-5.5, 5.5],
    [5.5, 5.5],
  ];
  for (const [cx, cy] of offsets) {
    ctx.beginPath();
    ctx.arc(cx, cy, 5.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6D9B4F';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(2, 13, 5, 16);
  ctx.stroke();
  ctx.restore();
}

export function drawUpgradeArrowBadge(ctx, x, y, time = 0, isUnlock = false) {
  const bob = Math.sin(time * 5.2) * 2.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = isUnlock ? '#F4C65D' : '#E85C54';
  ctx.strokeStyle = '#FFFDF8';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp upward arrow (exact Reference 1 coral circle + white arrow!)
  ctx.strokeStyle = isUnlock ? INK : '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 4.5);
  ctx.lineTo(0, -4.5);
  ctx.moveTo(-4, -0.5);
  ctx.lineTo(0, -4.5);
  ctx.lineTo(4, -0.5);
  ctx.stroke();
  ctx.restore();
}


// ==================== NEW KITCHEN, COUNTER & DELIVERY SPRITES (v5) ====================

export function drawPosRegister(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, 0, 15, 22, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Sky-blue register base body (matches reference left counter POS)
  ctx.fillStyle = '#4B8CC9';
  roundRectPath(ctx, -20, -4, 40, 22, 5);
  ctx.fill();
  ctx.stroke();

  // Lighter blue top bevel & drawer seam
  ctx.fillStyle = '#6FAEE3';
  roundRectPath(ctx, -18, -3, 36, 12, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-18, 12);
  ctx.lineTo(18, 12);
  ctx.stroke();

  // Keypad buttons grid
  ctx.fillStyle = '#3C5978';
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillRect(-13 + col * 7, 1 + row * 4.5, 5, 3);
    }
  }

  // Stand & bright cream POS screen
  ctx.fillStyle = '#4B8CC9';
  roundRectPath(ctx, -14, -22, 28, 20, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFDF7';
  roundRectPath(ctx, -11, -19, 22, 14, 2.5);
  ctx.fill();
  ctx.stroke();

  // Cute mint/gold screen lines
  ctx.fillStyle = '#8CC886';
  ctx.fillRect(-8, -16, 11, 2.5);
  ctx.fillStyle = '#F4C65D';
  ctx.fillRect(-8, -11.5, 16, 2.5);

  ctx.restore();
}

export function drawOrderPhone(ctx, x, y, time = 0, isRinging = false) {
  const jiggle = isRinging ? Math.sin(time * 36) * 0.14 : 0;
  const lift = isRinging ? Math.abs(Math.sin(time * 24)) * 3 : 0;
  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, 0, 14, 18, 5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Coral-red desk phone base (matches reference right counter phone!)
  ctx.fillStyle = '#ED6A62';
  roundRectPath(ctx, -14, -8, 28, 24, 5);
  ctx.fill();
  ctx.stroke();

  // Keypad dots
  ctx.fillStyle = '#FFF5E4';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(-1 + c * 4.8, -1 + r * 4.6, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Handset resting on left cradle (bounces when ringing!)
  ctx.save();
  ctx.translate(-9, 2 - lift);
  ctx.rotate(jiggle);
  ctx.fillStyle = '#E0574F';
  roundRectPath(ctx, -5, -13, 9, 24, 4.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Ringing wave arcs when a scooter delivery arrives
  if (isRinging) {
    ctx.strokeStyle = '#F4C65D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-14, -14, 7, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-14, -14, 12, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawDeliveryScooter(ctx, {
  x,
  y,
  breedId = 'tabby',
  scooterColor = '#E55B54',
  helmetColor = '#5B9BD5',
  facing = 'right',
  time = 0,
  bounce = 0,
  isMoving = false,
}) {
  const flip = facing === 'left' ? -1 : 1;
  const rumble = isMoving ? Math.sin(time * 24) * 1.4 : Math.sin(time * 4) * 0.6;
  const bLift = bounce > 0 ? Math.sin(bounce * Math.PI) * 6 : 0;

  ctx.save();
  drawShadow(ctx, x, y + 16, 26, 7);
  ctx.translate(x, y - bLift + rumble);
  ctx.scale(flip, 1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Rear & front wheels
  ctx.fillStyle = '#534346';
  ctx.beginPath();
  ctx.arc(-14, 12, 7.5, 0, Math.PI * 2);
  ctx.arc(16, 12, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFF5E4';
  ctx.beginPath();
  ctx.arc(-14, 12, 3.2, 0, Math.PI * 2);
  ctx.arc(16, 12, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Warm delivery box on back rack
  ctx.fillStyle = '#FFF5E4';
  roundRectPath(ctx, -25, -8, 16, 14, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = scooterColor;
  ctx.fillRect(-24, -4, 14, 4);

  // Scooter chassis & front shield
  ctx.fillStyle = scooterColor;
  ctx.beginPath();
  ctx.moveTo(-18, 10);
  ctx.lineTo(-10, 1);
  ctx.lineTo(6, 2);
  ctx.lineTo(13, -10);
  ctx.lineTo(20, -8);
  ctx.lineTo(18, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute headlight
  ctx.fillStyle = '#FFE885';
  ctx.beginPath();
  ctx.arc(19, -5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rider kitty seated on scooter
  const breed = CAT_BREEDS.find((b) => b.id === breedId) || CAT_BREEDS[0];
  ctx.fillStyle = breed.body;
  ctx.beginPath();
  ctx.arc(-1, -9, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute pastel helmet with visor
  ctx.fillStyle = helmetColor;
  ctx.beginPath();
  ctx.arc(-1, -11, 10.5, Math.PI * 0.95, Math.PI * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.ellipse(3, -14, 3.5, 1.8, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Rider kitty face
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(4, -8, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = breed.cheek;
  ctx.beginPath();
  ctx.ellipse(2, -5.5, 2.2, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawBoostMascot(ctx, x, y, boostPercent = 100, isHappyHour = false, time = 0) {
  const bob = Math.sin(time * 3.4) * 2.2;
  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, -10, 22, 24, 7);
  drawShadow(ctx, 26, 24, 18, 5.5);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Vertical pastel bistro menu banner stand on the right (matching reference!)
  ctx.fillStyle = '#5B9BD5';
  roundRectPath(ctx, 12, -30, 28, 52, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8EC5EC';
  roundRectPath(ctx, 15, -27, 22, 34, 3);
  ctx.fill();
  // Mini dish drawings on banner
  drawDishIcon(ctx, 'berry_milkshake', 22, -16, 0.52, false);
  drawDishIcon(ctx, 'garden_bagel', 30, -6, 0.52, false);
  drawDishIcon(ctx, 'carrot_juice', 22, 4, 0.52, false);
  // Sunny bottom accent on banner
  ctx.fillStyle = '#F7D25C';
  roundRectPath(ctx, 15, 10, 22, 9, 2);
  ctx.fill();

  // Adorable Veggie-Burger Cat Mascot on the left!
  ctx.save();
  ctx.translate(-12, bob);
  // Bottom toasted bun
  ctx.fillStyle = '#EEA758';
  roundRectPath(ctx, -19, 8, 38, 11, 5);
  ctx.fill();
  ctx.stroke();
  // Crisp green sprout lettuce
  ctx.fillStyle = '#84C35C';
  roundRectPath(ctx, -21, 3, 42, 6.5, 3.2);
  ctx.fill();
  ctx.stroke();
  // Savory shroom patty
  ctx.fillStyle = '#9C5C44';
  roundRectPath(ctx, -19, -2, 38, 6.5, 3);
  ctx.fill();
  ctx.stroke();
  // Peeking cat mascot inside burger!
  ctx.fillStyle = '#FFF5E4';
  roundRectPath(ctx, -13, -10, 26, 12, 5);
  ctx.fill();
  ctx.stroke();
  // Tiny kitty eyes + coral bow tie
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-5, -5.5, 1.7, 0, Math.PI * 2);
  ctx.arc(5, -5.5, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ED6A62';
  ctx.beginPath();
  ctx.moveTo(0, -1.5); ctx.lineTo(-4.5, -4); ctx.lineTo(-4.5, 1); ctx.closePath();
  ctx.moveTo(0, -1.5); ctx.lineTo(4.5, -4); ctx.lineTo(4.5, 1); ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Top dome sesame bun
  ctx.fillStyle = '#F2AF5E';
  ctx.beginPath();
  ctx.arc(0, -9, 19, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cute mini chef beret on bun top
  ctx.fillStyle = '#ED6A62';
  ctx.beginPath();
  ctx.ellipse(0, -28, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // High-contrast outlined coin + live boost percentage badge (e.g. "+150%", "+250%")
  const badgeText = `+${boostPercent}%`;
  const pillY = 26;
  ctx.save();
  if (isHappyHour) {
    ctx.fillStyle = 'rgba(255, 224, 92, 0.42)';
    roundRectPath(ctx, -36, pillY - 12, 72, 24, 12);
    ctx.fill();
  }
  // Golden coin badge
  ctx.fillStyle = '#F9D34E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-24, pillY, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D99326';
  ctx.beginPath();
  ctx.arc(-24, pillY, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Outlined bold boost typography
  ctx.font = '900 13.5px ui-rounded, Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = INK;
  ctx.strokeText(badgeText, -12, pillY + 0.5);
  ctx.fillStyle = isHappyHour ? '#FFE869' : '#FFF4B8';
  ctx.fillText(badgeText, -12, pillY + 0.5);
  ctx.restore();

  ctx.restore();
}

export function drawSteamPuff(ctx, x, y, progress = 0) {
  const t = Math.max(0, Math.min(1, progress));
  const r = 4.5 + t * 5.5;
  const py = y - t * 22;
  const px = x + Math.sin(t * Math.PI * 2) * 3;
  ctx.save();
  ctx.globalAlpha = Math.max(0, (1 - t) * 0.88);
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = 'rgba(107, 72, 66, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(px - r * 0.45, py, r * 0.68, 0, Math.PI * 2);
  ctx.arc(px + r * 0.45, py, r * 0.68, 0, Math.PI * 2);
  ctx.arc(px, py - r * 0.32, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawCoinFloatBadge(ctx, x, y, text, showCoin = true) {
  ctx.save();
  ctx.font = '900 12.5px ui-rounded, Fredoka, Nunito, sans-serif';
  ctx.textAlign = showCoin ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  const metrics = ctx.measureText(text);
  const textW = metrics.width;
  const startX = showCoin ? x - textW * 0.5 + 4 : x;

  if (showCoin) {
    const cx = startX - 10;
    ctx.fillStyle = '#F9D34E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, y, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E09C28';
    ctx.beginPath();
    ctx.arc(cx, y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thick warm dark-brown outline + crisp warm-white fill for max readability!
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, startX, y);
  ctx.fillStyle = '#FFFDF7';
  ctx.fillText(text, startX, y);
  ctx.restore();
}
