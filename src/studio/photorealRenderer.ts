import { BackdropPreset, COMMERCIAL_DURATION, NALA_ASSET_URLS } from './types';

export interface NalaCutoutAssets {
  full: HTMLImageElement;
  cap: HTMLImageElement;
  body: HTMLImageElement;
  labelMacro: HTMLImageElement;
  ready: boolean;
}

interface DropletSeed {
  angle: number;
  speed: number;
  size: number;
  phase: number;
  wobble: number;
  shade: number;
}

// Deterministic seeded particles so scrubbing backward/forward always matches identically!
function createDropletField(count: number, seedInit: number): DropletSeed[] {
  let s = seedInit;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => ({
    angle: (rand() - 0.5) * 1.15,
    speed: 0.28 + rand() * 0.95,
    size: 0.6 + rand() * 2.8,
    phase: rand(),
    wobble: (rand() - 0.5) * 0.16,
    shade: rand(),
  }));
}

const SPRAY_MIST_CLUSTERS = createDropletField(170, 31337);
const SPRAY_DROPLETS = createDropletField(150, 91823);
const MACRO_DROPLETS = createDropletField(210, 55711);

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / Math.max(0.0001, e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeOutBack = (x: number) => {
  const t = clamp01(x);
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export async function loadNalaAssets(): Promise<NalaCutoutAssets> {
  const [full, cap, body, labelMacro] = await Promise.all([
    loadImage(NALA_ASSET_URLS.full),
    loadImage(NALA_ASSET_URLS.cap),
    loadImage(NALA_ASSET_URLS.body),
    loadImage(NALA_ASSET_URLS.labelMacro),
  ]);
  return { full, cap, body, labelMacro, ready: true };
}

/**
 * Draws the exact high-contrast diagonal studio spotlight sweep from sf_0.jpg / sf_6.jpg.
 */
function drawDiagonalStudioSweep(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dark: string,
  mid: string,
  light: string,
  inverted = false,
  spotOffsetX = 0.72,
  spotOffsetY = 0.74,
) {
  ctx.save();
  const grad = inverted
    ? ctx.createLinearGradient(w * 0.92, h * 0.04, w * 0.08, h * 0.94)
    : ctx.createLinearGradient(w * 0.06, h * 0.06, w * 0.94, h * 0.94);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.52, mid);
  grad.addColorStop(1, light);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft studio parabolic spotlight glow matching real commercial cyclorama
  const rad = ctx.createRadialGradient(
    w * spotOffsetX,
    h * spotOffsetY,
    w * 0.04,
    w * spotOffsetX,
    h * spotOffsetY,
    Math.max(w, h) * 0.72,
  );
  rad.addColorStop(0, inverted ? 'rgba(255,255,255,0.62)' : 'rgba(255,250,242,0.42)');
  rad.addColorStop(0.45, inverted ? 'rgba(255,255,255,0.16)' : 'rgba(255,250,242,0.08)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // Subtle dark corner vignette for studio depth
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, inverted ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Draws a subtle animated studio softbox specular reflection gliding across the bottle.
 */
function drawGlassLightSweep(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  progress: number,
  strength = 0.28,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, bw, bh);
  ctx.clip();

  const sx = bx + lerp(-bw * 0.65, bw * 1.4, progress);
  const grad = ctx.createLinearGradient(sx - bw * 0.28, by, sx + bw * 0.28, by + bh * 0.35);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.46, `rgba(255,252,244,${strength})`);
  grad.addColorStop(0.55, `rgba(255,255,255,${strength * 1.25})`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, bw, bh);
  ctx.restore();
}

/**
 * Draws a photorealistic brushed-chrome luxury perfume atomizer collar & spray head
 * matching sf_2.jpg, sf_6.jpg, and sf_7.jpg — used seamlessly atop the real NALA glass body!
 */
function drawChromeAtomizer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  collarW: number,
  pressAmount = 0,
) {
  const collarH = collarW * 0.64;
  const stemW = collarW * 0.72;
  const stemH = collarW * 0.52;
  const pressOffset = pressAmount * collarW * 0.1;

  ctx.save();

  // Soft base reflection ring sitting flush on glass shoulder
  const baseRingGrad = ctx.createLinearGradient(cx - collarW * 0.5, baseY, cx + collarW * 0.5, baseY);
  baseRingGrad.addColorStop(0, '#0D0E12');
  baseRingGrad.addColorStop(0.24, '#7E838F');
  baseRingGrad.addColorStop(0.5, '#F5F7FA');
  baseRingGrad.addColorStop(0.76, '#505560');
  baseRingGrad.addColorStop(1, '#0C0D10');
  ctx.fillStyle = baseRingGrad;
  ctx.fillRect(cx - collarW * 0.53, baseY - collarH * 0.08, collarW * 1.06, collarH * 0.14);

  // Main stepped outer chrome collar cylinder (rich high-contrast metallic studio reflections!)
  const collarGrad = ctx.createLinearGradient(cx - collarW * 0.5, baseY, cx + collarW * 0.5, baseY);
  collarGrad.addColorStop(0.0, '#1A1C22');
  collarGrad.addColorStop(0.14, '#5B5F6B');
  collarGrad.addColorStop(0.27, '#0E0F13');
  collarGrad.addColorStop(0.45, '#F8F9FC');
  collarGrad.addColorStop(0.53, '#FFFFFF');
  collarGrad.addColorStop(0.61, '#B4B9C4');
  collarGrad.addColorStop(0.74, '#24272F');
  collarGrad.addColorStop(0.88, '#D8DCE3');
  collarGrad.addColorStop(1.0, '#16181D');

  const collarTopY = baseY - collarH;
  ctx.fillStyle = collarGrad;
  ctx.fillRect(cx - collarW * 0.5, collarTopY, collarW, collarH);

  // Machined crisp chamfer highlight on collar top rim
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillRect(cx - collarW * 0.49, collarTopY, collarW * 0.98, Math.max(1.5, collarW * 0.025));

  // Subtle gold hairline base accent tying in NALA cap rings
  ctx.fillStyle = 'rgba(223, 197, 139, 0.72)';
  ctx.fillRect(cx - collarW * 0.5, baseY - collarH * 0.06, collarW, Math.max(1.2, collarW * 0.02));

  // Scalloped bottom glass crimp reflections like sf_2.jpg / sf_7.jpg
  ctx.strokeStyle = 'rgba(225, 232, 245, 0.55)';
  ctx.lineWidth = Math.max(1, collarW * 0.018);
  ctx.beginPath();
  ctx.arc(cx - collarW * 0.25, baseY - collarH * 0.02, collarW * 0.22, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + collarW * 0.25, baseY - collarH * 0.02, collarW * 0.22, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Inner pressable spray actuator button
  const btnTopY = collarTopY - stemH + pressOffset;
  const btnGrad = ctx.createLinearGradient(cx - stemW * 0.5, btnTopY, cx + stemW * 0.5, btnTopY);
  btnGrad.addColorStop(0.0, '#1C1E24');
  btnGrad.addColorStop(0.18, '#8E939E');
  btnGrad.addColorStop(0.32, '#14151A');
  btnGrad.addColorStop(0.49, '#FFFFFF');
  btnGrad.addColorStop(0.62, '#CED2DA');
  btnGrad.addColorStop(0.78, '#2C3039');
  btnGrad.addColorStop(0.92, '#CFD4DD');
  btnGrad.addColorStop(1.0, '#191B21');
  ctx.fillStyle = btnGrad;
  ctx.fillRect(cx - stemW * 0.5, btnTopY, stemW, stemH - pressOffset + 1);

  // Top bevel ellipse highlight
  ctx.fillStyle = 'rgba(245, 247, 250, 0.9)';
  ctx.beginPath();
  ctx.ellipse(cx, btnTopY, stemW * 0.49, Math.max(2, stemW * 0.08), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 32, 38, 0.45)';
  ctx.lineWidth = Math.max(1, collarW * 0.014);
  ctx.stroke();

  // Tiny recessed dark spray orifice (facing left/up-front cleanly)
  const orificeX = cx - stemW * 0.34;
  const orificeY = btnTopY + stemH * 0.42;
  ctx.fillStyle = '#0D0E12';
  ctx.beginPath();
  ctx.ellipse(orificeX, orificeY, stemW * 0.075, stemW * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(0.8, collarW * 0.01);
  ctx.stroke();

  ctx.restore();

  return { orificeX, orificeY };
}

/**
 * Draws pressurized fine perfume mist plume & crisp dark/silver micro-droplets
 * against bright luminous pearl light — matching sf_6.jpg & sf_7.jpg!
 */
function drawAtomizedSpray(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  dirAngleRad: number,
  spreadDist: number,
  ageProgress: number,
  macroMode: boolean,
  preset: BackdropPreset,
) {
  if (ageProgress <= 0.01) return;
  const env = clamp01(ageProgress * 3.8) * (1 - smoothstep(0.75, 1.0, ageProgress));
  if (env <= 0.01) return;

  ctx.save();
  ctx.translate(originX, originY);
  ctx.rotate(dirAngleRad);

  // Soft volumetric pressurized cone mist
  const coneGrad = ctx.createRadialGradient(0, 0, spreadDist * 0.02, spreadDist * 0.42, 0, spreadDist * 0.72);
  coneGrad.addColorStop(0, preset.mistColorDark.replace(/[\d.]+\)$/, `${0.28 * env})`));
  coneGrad.addColorStop(0.35, preset.mistColorDark.replace(/[\d.]+\)$/, `${0.14 * env})`));
  coneGrad.addColorStop(0.7, preset.mistColorLight.replace(/[\d.]+\)$/, `${0.18 * env})`));
  coneGrad.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, -spreadDist * 0.03);
  ctx.lineTo(spreadDist * 0.92, -spreadDist * 0.42);
  ctx.lineTo(spreadDist * 0.92, spreadDist * 0.42);
  ctx.lineTo(0, spreadDist * 0.03);
  ctx.closePath();
  ctx.fill();

  // Crisp feathered mist cloud puffs
  for (let i = 0; i < SPRAY_MIST_CLUSTERS.length; i++) {
    const p = SPRAY_MIST_CLUSTERS[i];
    const t = clamp01((ageProgress * 1.45 - p.phase * 0.35) * (0.8 + p.speed * 0.4));
    if (t <= 0 || t >= 1) continue;
    const dist = easeOutCubic(t) * spreadDist * (0.4 + p.speed * 0.65);
    const y = Math.tan(p.angle * 0.56) * dist * 0.85 + p.wobble * dist;
    const r = (macroMode ? 1.8 : 1.1) * p.size * (0.6 + t * 2.2) * (spreadDist / 260);
    const alpha = Math.sin(t * Math.PI) * env * (p.shade > 0.42 ? 0.24 : 0.14);

    ctx.fillStyle = p.shade > 0.45
      ? preset.mistColorDark.replace(/[\d.]+\)$/, `${alpha})`)
      : preset.mistColorLight.replace(/[\d.]+\)$/, `${alpha * 1.15})`);
    ctx.beginPath();
    ctx.arc(dist, y, Math.max(0.8, r), 0, Math.PI * 2);
    ctx.fill();
  }

  // Sharp glistening micro-droplets (the key realism detail in sf_6.jpg & sf_7.jpg!)
  const dropList = macroMode ? MACRO_DROPLETS : SPRAY_DROPLETS;
  for (let i = 0; i < dropList.length; i++) {
    const p = dropList[i];
    const t = clamp01((ageProgress * 1.5 - p.phase * 0.42) * (0.75 + p.speed * 0.45));
    if (t <= 0 || t >= 1) continue;
    const dist = easeOutCubic(t) * spreadDist * (0.25 + p.speed * 0.88);
    const y = Math.tan(p.angle * 0.72) * dist * 0.92 + Math.pow(t, 2) * spreadDist * 0.08;
    const r = (macroMode ? 1.05 : 0.72) * p.size * (spreadDist / 310);
    const alpha = (1 - t * 0.72) * env * (macroMode ? 0.82 : 0.65);

    ctx.fillStyle = p.shade > 0.5
      ? `rgba(24, 26, 30, ${alpha})`
      : `rgba(255, 255, 255, ${Math.min(1, alpha * 1.2)})`;
    ctx.beginPath();
    ctx.arc(dist, y, Math.max(0.65, r), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws crisp editorial end-card lockup for Shot 8 (shared by live canvas & exported video!).
 */
export function drawEndCardOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha: number,
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);

  const scrim = ctx.createLinearGradient(0, h * 0.68, 0, h);
  scrim.addColorStop(0, 'rgba(5, 11, 24, 0)');
  scrim.addColorStop(1, 'rgba(5, 11, 24, 0.78)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * 0.68, w, h * 0.32);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5F0E6';
  ctx.font = `500 ${Math.round(Math.min(w, h) * 0.095)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText('NALA  |  نالا', w / 2, h * 0.835);

  ctx.fillStyle = '#DFC58B';
  ctx.font = `600 ${Math.round(Math.min(w, h) * 0.032)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('IGNEUS  ·  EAU DE MIST', w / 2, h * 0.882);

  ctx.fillStyle = 'rgba(245, 240, 230, 0.78)';
  ctx.font = `400 ${Math.round(Math.min(w, h) * 0.023)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('ELEGANCE IN EVERY SCENT', w / 2, h * 0.916);

  ctx.restore();
}

/**
 * Renders one exact frame of the photorealistic 12.833s NALA IGNEUS commercial
 * onto any target 2D canvas (preview OR high-res WebM export!).
 */
export function renderCommercialFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rawTime: number,
  assets: NalaCutoutAssets,
  preset: BackdropPreset,
  includeEndCard = false,
  transparentBg = false,
): { shotIndex: number; endCardAlpha: number } {
  const t = ((rawTime % COMMERCIAL_DURATION) + COMMERCIAL_DURATION) % COMMERCIAL_DURATION;
  ctx.save();
  if (transparentBg) {
    ctx.clearRect(0, 0, w, h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const unit = Math.min(w, h * 0.5625); // scales gracefully for both 9:16 and 16:9!
  const bottleAspect = assets.full.naturalHeight / Math.max(1, assets.full.naturalWidth);
  const heroH = Math.min(h * 0.54, unit * 1.15);
  const heroW = heroH / bottleAspect;

  let endCardAlpha = 0;

  // =========================================================================
  // SHOT 1 (0.000 - 1.733s): HERO ESTABLISH (exact sf_0.jpg composition)
  // =========================================================================
  if (t < 1.733) {
    const p = t / 1.733;
    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.darkColor, preset.midColor, preset.lightColor, false, 0.72, 0.72);
    }

    const scale = lerp(0.96, 1.01, smoothstep(0, 1, p));
    const floatY = Math.sin(p * Math.PI) * -heroH * 0.015;
    const dw = heroW * scale;
    const dh = heroH * scale;
    const bx = w / 2 - dw / 2;
    const by = h * 0.52 - dh / 2 + floatY;

    // Grounded soft ambient studio drop shadow behind bottle
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = unit * 0.09;
    ctx.shadowOffsetX = -unit * 0.025;
    ctx.shadowOffsetY = unit * 0.04;
    ctx.drawImage(assets.full, bx, by, dw, dh);
    ctx.restore();

    drawGlassLightSweep(ctx, bx, by, dw, dh, smoothstep(0.1, 0.9, p), 0.24);
    ctx.restore();
    return { shotIndex: 1, endCardAlpha: 0 };
  }

  // =========================================================================
  // SHOT 2 (1.733 - 2.733s): MACRO LABEL CLOSE-UP (exact sf_1.jpg intensity)
  // =========================================================================
  if (t < 2.733) {
    const p = (t - 1.733) / (2.733 - 1.733);
    const e = easeInOutCubic(p);

    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.midColor, preset.lightColor, preset.darkColor, false, 0.5, 0.48);
    }

    const zoomH = h * lerp(1.62, 1.84, e);
    const zoomW = zoomH / bottleAspect;

    ctx.save();
    ctx.translate(w * lerp(0.46, 0.51, e), h * lerp(0.43, 0.41, e));
    ctx.rotate(lerp(-0.11, -0.05, e));
    ctx.transform(1, lerp(0.08, 0.03, e), lerp(-0.04, 0, e), 1, 0, 0);

    // Subtle chromatic glass prism fringe offset (luxury macro lens feel from sf_1.jpg!)
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(assets.full, -zoomW / 2 - 4, -zoomH * 0.62, zoomW, zoomH);
    ctx.restore();

    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = unit * 0.1;
    ctx.drawImage(assets.full, -zoomW / 2, -zoomH * 0.62, zoomW, zoomH);

    drawGlassLightSweep(ctx, -zoomW / 2, -zoomH * 0.62, zoomW, zoomH, e, 0.34);
    ctx.restore();

    ctx.restore();
    return { shotIndex: 2, endCardAlpha: 0 };
  }

  // =========================================================================
  // SHOT 3 (2.733 - 4.000s): DARK MACRO CAP LIFT REVEAL (exact sf_2.jpg!)
  // =========================================================================
  if (t < 4.0) {
    const p = (t - 2.733) / (4.0 - 2.733);
    const lift = easeOutCubic(smoothstep(0.08, 0.88, p));

    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.macroDark, preset.macroDark, preset.macroEdge, false, 0.5, 0.58);
    }

    const macroScale = lerp(2.05, 2.22, p);
    const bodyW = heroW * macroScale;
    const bodyH = bodyW * (assets.body.naturalHeight / assets.body.naturalWidth);
    const capW = bodyW * (assets.cap.naturalWidth / assets.body.naturalWidth);
    const capH = capW * (assets.cap.naturalHeight / assets.cap.naturalWidth);

    const neckCenterX = w * 0.5;
    const bodyTopY = h * lerp(0.64, 0.6, p);

    ctx.save();
    // 1. Real NALA dark smoked glass body rising from bottom edge
    ctx.drawImage(assets.body, neckCenterX - bodyW / 2, bodyTopY, bodyW, bodyH);

    // 2. Crisp metallic chrome atomizer collar & spray head gleaming on the bottle neck
    drawChromeAtomizer(ctx, neckCenterX + bodyW * 0.012, bodyTopY + bodyH * 0.036, capW * 0.82, 0);

    // 3. Real glossy black cap lifting straight UP from the shoulder
    const capRestY = bodyTopY - capH + bodyH * 0.045;
    const capLiftOffset = lift * h * 0.25;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = unit * 0.08;
    ctx.shadowOffsetY = unit * 0.05;
    ctx.drawImage(assets.cap, neckCenterX - capW / 2, capRestY - capLiftOffset, capW, capH);
    ctx.restore();

    // Subtle specular glint along lifting cap's twin gold rings
    drawGlassLightSweep(
      ctx,
      neckCenterX - capW / 2,
      capRestY - capLiftOffset,
      capW,
      capH,
      smoothstep(0.05, 0.95, p),
      0.32,
    );
    ctx.restore();

    ctx.restore();
    return { shotIndex: 3, endCardAlpha: 0 };
  }

  // =========================================================================
  // SHOT 4 (4.000 - 5.250s): MID-AIR DIAGONAL TUMBLE (exact sf_4.jpg energy!)
  // =========================================================================
  if (t < 5.25) {
    const p = (t - 4.0) / (5.25 - 4.0);
    const e = easeOutCubic(p);

    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.midColor, preset.darkColor, preset.lightColor, true, 0.35, 0.42);
    }

    const scale = lerp(0.84, 0.96, e);
    const dw = heroW * scale;
    const dh = heroH * scale;
    const rot = lerp(-0.55, 0.28, easeInOutCubic(p));
    const cx = w * lerp(0.32, 0.52, e);
    const cy = h * lerp(0.76, 0.5, easeOutBack(p));

    // Directional speed blur trail during fast entry whip
    const blurAmt = (1 - smoothstep(0.0, 0.48, p)) * 7;
    if (blurAmt > 0.3) {
      for (let i = 4; i >= 1; i--) {
        ctx.save();
        ctx.globalAlpha = 0.08 * (5 - i) * (1 - p);
        ctx.translate(cx - i * blurAmt * 2.5, cy + i * blurAmt * 5.2);
        ctx.rotate(rot - i * 0.03);
        ctx.drawImage(assets.full, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.44)';
    ctx.shadowBlur = unit * 0.08;
    ctx.drawImage(assets.full, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();

    ctx.restore();
    return { shotIndex: 4, endCardAlpha: 0 };
  }

  // =========================================================================
  // SHOT 5 (5.250 - 7.833s): SCULPTURAL ECHO FAN TRAIL (exact sf_5.jpg!)
  // =========================================================================
  if (t < 7.833) {
    const localT = t - 5.25;
    const dur = 7.833 - 5.25;
    const p = localT / dur;

    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.lightColor, preset.midColor, preset.darkColor, true, 0.26, 0.34);
    }

    // Beat-driven sculptural fan-out (0.2s..1.45s), hold, crisp snap back (1.9s..2.4s)
    const fanOut = easeOutCubic(smoothstep(0.18, 1.15, localT));
    const snapBack = 1 - easeInOutCubic(smoothstep(1.82, 2.38, localT));
    const spread = fanOut * snapBack;

    // Subtle percussive tick pulse every ~0.18s matching soundtrack.m4a rhythm
    const tick = Math.floor(localT / 0.18) * 0.18;
    const pulse = Math.max(0, 1 - (localT - tick) * 7.0) * 0.035 * spread;

    const dw = heroW * (0.94 + pulse);
    const dh = heroH * (0.94 + pulse);
    const leadX = w * lerp(0.54, 0.45, spread);
    const leadY = h * lerp(0.52, 0.54, spread);

    // Draw 6 SOLID trailing copies rotating clockwise behind the lead bottle (exact sf_5.jpg fan!)
    const cloneCount = 6;
    for (let i = cloneCount; i >= 1; i--) {
      const rankDelay = smoothstep(0.14 + (i - 1) * 0.085, 0.65 + (i - 1) * 0.085, localT);
      const amt = rankDelay * snapBack;
      if (amt <= 0.01) continue;

      const ox = i * unit * 0.095 * amt;
      const oy = -i * unit * 0.04 * amt + i * i * unit * 0.008 * amt;
      const rot = i * 0.155 * amt;
      const scale = 1 - i * 0.026 * amt;

      ctx.save();
      ctx.globalAlpha = clamp01(1 - i * 0.09 * (1 - amt * 0.25));
      ctx.translate(leadX + ox, leadY + oy);
      ctx.rotate(rot);
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = unit * 0.045;
      ctx.drawImage(assets.full, (-dw * scale) / 2, (-dh * scale) / 2, dw * scale, dh * scale);
      ctx.restore();
    }

    // Crisp hero lead bottle dead-sharp in front!
    ctx.save();
    ctx.translate(leadX, leadY);
    ctx.rotate(lerp(0.28, 0.0, smoothstep(0, 0.3, p)));
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = unit * 0.07;
    ctx.drawImage(assets.full, -dw / 2, -dh / 2, dw, dh);
    drawGlassLightSweep(ctx, -dw / 2, -dh / 2, dw, dh, p, 0.22);
    ctx.restore();

    ctx.restore();
    return { shotIndex: 5, endCardAlpha: 0 };
  }

  // =========================================================================
  // SHOT 6 (7.833 - 9.467s): BRIGHT HIGH-KEY SPRAY BURST (exact sf_6.jpg!)
  // =========================================================================
  if (t < 9.467) {
    const localT = t - 7.833;
    const p = localT / (9.467 - 7.833);

    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.sprayDark, preset.sprayMid, preset.sprayLight, true, 0.22, 0.32);
    }

    const scale = lerp(1.06, 1.13, p);
    const bodyW = heroW * scale;
    const bodyH = bodyW * (assets.body.naturalHeight / assets.body.naturalWidth);
    const collarW = bodyW * 0.36;

    const tiltRad = lerp(-0.34, -0.44, easeOutCubic(p));
    const pressWave = smoothstep(0.06, 0.14, localT) * (1 - smoothstep(0.45, 0.68, localT));

    ctx.save();
    ctx.translate(w * 0.46, h * 0.62);
    ctx.rotate(tiltRad);

    // Real NALA IGNEUS uncapped smoked glass body
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = unit * 0.08;
    ctx.shadowOffsetX = unit * 0.03;
    ctx.shadowOffsetY = unit * 0.04;
    ctx.drawImage(assets.body, -bodyW / 2, -bodyH * 0.5, bodyW, bodyH);
    ctx.restore();

    // Crisp chrome atomizer seated directly onto the bottle's real neck collar
    const neckX = bodyW * 0.012;
    const nozzleBaseY = -bodyH * 0.5 + bodyH * 0.038;
    const { orificeX, orificeY } = drawChromeAtomizer(ctx, neckX, nozzleBaseY, collarW * 1.06, pressWave);

    // Dramatic upward fine mist plume emitted cleanly from the actuator head
    drawAtomizedSpray(
      ctx,
      neckX,
      orificeY - collarW * 0.22,
      -Math.PI / 2 + 0.12,
      h * 0.39,
      smoothstep(0.04, 1.0, p),
      false,
      preset,
    );

    void orificeX;

    ctx.restore();
    ctx.restore();
    return { shotIndex: 6, endCardAlpha: 0 };
  }

  // =========================================================================
  // SHOT 7 (9.467 - 10.800s): EXTREME MACRO ATOMIZER SPRAY (exact sf_7.jpg!)
  // =========================================================================
  if (t < 10.8) {
    const localT = t - 9.467;
    const p = localT / (10.8 - 9.467);

    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.sprayMid, preset.sprayLight, preset.sprayLight, true, 0.25, 0.25);
    }

    const macroScale = lerp(2.55, 2.38, p);
    const bodyW = heroW * macroScale;
    const bodyH = bodyW * (assets.body.naturalHeight / assets.body.naturalWidth);
    const collarW = bodyW * 0.38;

    ctx.save();
    ctx.translate(w * lerp(0.56, 0.5, p), h * lerp(0.56, 0.59, p));
    ctx.rotate(lerp(0.28, 0.18, p));

    // Real smoked glass bottle shoulders framing lower half of macro frame
    ctx.drawImage(assets.body, -bodyW / 2, -bodyH * 0.03, bodyW, bodyH);

    // Oversized gleaming metallic chrome atomizer head with crisp spray orifice
    const pressWave = smoothstep(0.02, 0.16, localT) * (1 - smoothstep(0.55, 0.9, localT));
    const { orificeX, orificeY } = drawChromeAtomizer(
      ctx,
      bodyW * 0.012,
      bodyH * 0.008,
      collarW * 1.12,
      pressWave,
    );

    // Fine sparkling macro droplets sweeping upward-left across luminous pearl sky (exact sf_7.jpg!)
    drawAtomizedSpray(
      ctx,
      orificeX,
      orificeY,
      -Math.PI + 0.36,
      Math.max(w, h) * 0.62,
      smoothstep(0.0, 1.0, p * 1.15),
      true,
      preset,
    );

    ctx.restore();
    ctx.restore();
    return { shotIndex: 7, endCardAlpha: 0 };
  }

  // =========================================================================
  // SHOT 8 (10.800 - 12.833s): CAP DROP LOCK & FINALE PACKSHOT
  // =========================================================================
  {
    const localT = t - 10.8;
    const p = localT / (COMMERCIAL_DURATION - 10.8);
    const upright = easeOutCubic(smoothstep(0.0, 0.45, p));
    const capDrop = 1 - easeOutCubic(smoothstep(0.08, 0.52, p));
    endCardAlpha = smoothstep(0.45, 0.78, p);

    if (!transparentBg) {
      drawDiagonalStudioSweep(ctx, w, h, preset.darkColor, preset.midColor, preset.lightColor, false, 0.72, 0.72);
    }

    const scale = lerp(1.04, 0.94, upright);
    const dw = heroW * scale;
    const dh = heroH * scale;
    const bodyW = dw * (assets.body.naturalWidth / assets.full.naturalWidth);
    const bodyH = bodyW * (assets.body.naturalHeight / assets.body.naturalWidth);
    const capW = dw * (assets.cap.naturalWidth / assets.full.naturalWidth);
    const capH = capW * (assets.cap.naturalHeight / assets.cap.naturalWidth);

    ctx.save();
    ctx.translate(w / 2, h * lerp(0.51, 0.465, upright));
    ctx.rotate(lerp(-0.14, 0, upright));

    // When cap is still dropping, align body bottom with full cutout (+dh/2) for zero jump!
    if (capDrop > 0.015) {
      const bodyTopY = dh * 0.5 - bodyH;
      ctx.drawImage(assets.body, -bodyW / 2, bodyTopY, bodyW, bodyH);
      drawChromeAtomizer(ctx, bodyW * 0.012, bodyTopY + bodyH * 0.036, capW * 0.82, 0);

      const capRestY = -dh * 0.5;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = unit * 0.07;
      ctx.drawImage(assets.cap, -capW / 2, capRestY - capDrop * h * 0.24, capW, capH);
      ctx.restore();
    } else {
      // Seamless locked hero packshot using full spotless cutout
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.52)';
      ctx.shadowBlur = unit * 0.095;
      ctx.shadowOffsetX = -unit * 0.025;
      ctx.shadowOffsetY = unit * 0.04;
      ctx.drawImage(assets.full, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      drawGlassLightSweep(ctx, -dw / 2, -dh / 2, dw, dh, smoothstep(0.45, 0.95, p), 0.22);
    }

    ctx.restore();

    if (includeEndCard) {
      drawEndCardOverlay(ctx, w, h, endCardAlpha);
    }

    ctx.restore();
    return { shotIndex: 8, endCardAlpha };
  }
}
