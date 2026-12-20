import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const BASE = import.meta.env.BASE_URL;

export const VALEA_BODY_FRONT_URL = `${BASE}assets/valea/valea_body_front.png`;
export const VALEA_BODY_BACK_URL = `${BASE}assets/valea/valea_body_back.png`;
export const VALEA_BODY_SIDE_URL = `${BASE}assets/valea/valea_body_side.png`;
export const VALEA_BODY_TOP_URL = `${BASE}assets/valea/valea_body_top.png`;
export const VALEA_WOOD_URL = `${BASE}assets/valea/valea_wood_strip.png`;
export const VALEA_LABEL_FRONT_URL = `${BASE}assets/valea/valea_label_front.png`;

export interface ValeaBottleRig {
  root: THREE.Group;
  bottleGroup: THREE.Group;
  capGroup: THREE.Group;
  shadowMesh: THREE.Mesh;
  dustPoints: THREE.Points;
  mistPoints: THREE.Points;
  setLightSweep: (phase: number) => void;
  dispose: () => void;
}

/**
 * Software WebGL detector so headless/software preview contexts disable
 * expensive shadow maps, RectAreaLights, and MSAA cleanly.
 */
export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const info = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(info);
  } catch {
    return false;
  }
}

/**
 * High-contrast photographic studio softbox environment map via PMREMGenerator.
 * Gives razor-sharp vertical white/silver edge glints on crystal glass bevels and chrome.
 */
export function createValeaStudioPMREM(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const studioScene = new THREE.Scene();
  studioScene.background = new THREE.Color('#040812');

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const mats: THREE.Material[] = [];

  const addPanel = (
    color: string,
    intensity: number,
    pos: [number, number, number],
    scale: [number, number, number],
  ) => {
    const col = new THREE.Color(color).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    mats.push(mat);
    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.lookAt(0, 0, 0);
    studioScene.add(mesh);
  };

  // Dior-grade high-contrast razor softbox strips for diamond crystal sparkle
  addPanel('#ffffff', 20.0, [-6.6, 3.8, 6.2], [1.6, 22, 0.2]);
  addPanel('#ffffff', 24.0, [-9.4, 0.8, 1.5], [0.75, 24, 0.2]);
  addPanel('#f8fbff', 15.0, [-2.0, 6.2, 8.2], [3.6, 2.4, 0.2]);
  addPanel('#e4f0ff', 16.5, [8.8, 1.4, 3.2], [1.1, 22, 0.2]);
  addPanel('#fff0c8', 6.4, [-1.5, -7.8, 4.5], [14, 6, 0.2]);

  const target = pmrem.fromScene(studioScene, 0.012);
  boxGeo.dispose();
  mats.forEach((m) => m.dispose());
  pmrem.dispose();
  return target;
}

/**
 * Generates a soft grounded radial contact shadow beneath the bottle base.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.86)');
  grad.addColorStop(0.42, 'rgba(18, 15, 10, 0.44)');
  grad.addColorStop(0.75, 'rgba(4, 7, 14, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Computes tangent-space normal + roughness maps from a canvas using Sobel gradients.
 */
function buildSobelMaps(
  sourceCanvas: HTMLCanvasElement,
  strength: number,
  baseRoughness: number,
  roughRange: number,
  maxAnisotropy: number,
  repeatX = 1,
): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const srcCtx = sourceCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const luma = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    luma[i] =
      (srcData[i * 4] * 0.299 + srcData[i * 4 + 1] * 0.587 + srcData[i * 4 + 2] * 0.114) / 255;
  }

  const normCanvas = document.createElement('canvas');
  normCanvas.width = w;
  normCanvas.height = h;
  const nCtx = normCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(w, h);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h;
    const yp = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const dx =
        (luma[ym * w + xp] + 2 * luma[y * w + xp] + luma[yp * w + xp]) -
        (luma[ym * w + xm] + 2 * luma[y * w + xm] + luma[yp * w + xm]);
      const dy =
        (luma[yp * w + xm] + 2 * luma[yp * w + x] + luma[yp * w + xp]) -
        (luma[ym * w + xm] + 2 * luma[ym * w + x] + luma[ym * w + xp]);

      let nx = -dx * strength;
      let ny = -dy * strength;
      const nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len;
      ny /= len;
      const invZ = nz / len;

      const idx = (y * w + x) * 4;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((invZ * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;

      const lum = luma[y * w + x];
      const rough = Math.max(0.05, Math.min(0.98, baseRoughness + (0.5 - lum) * roughRange));
      const rv = Math.round(rough * 255);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, 1);
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, 1);
  roughnessMap.anisotropy = maxAnisotropy;

  return { normalMap, roughnessMap };
}

/**
 * Generates rich velvety deep NAVY BLUE cotton paper texture matching the real wrap band.
 */
function createMatteNavyPaperCanvas(w = 512, h = 320): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0E1F4F');
  g.addColorStop(0.5, '#0B183E');
  g.addColorStop(1, '#081230');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < w * h; i++) {
    const n = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const grain = Math.round((n - 0.5) * 10);
    d[i * 4] = Math.max(0, Math.min(255, d[i * 4] + grain * 0.6));
    d[i * 4 + 1] = Math.max(0, Math.min(255, d[i * 4 + 1] + grain * 0.8));
    d[i * 4 + 2] = Math.max(0, Math.min(255, d[i * 4 + 2] + grain * 1.1));
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Generates crisp rear label texture (`VALÈA · ESSENCE IN EVERY SCENT`) matching the front band.
 */
function createBackLabelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = createMatteNavyPaperCanvas(1024, 640);
  const ctx = c.getContext('2d')!;

  ctx.strokeStyle = 'rgba(223, 208, 178, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 48, 912, 544);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F2EFEA';
  ctx.font = '500 98px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('V A L È A', 512, 232);

  ctx.fillStyle = 'rgba(223, 197, 139, 0.9)';
  ctx.font = '500 21px "DM Sans", sans-serif';
  ctx.fillText('E S S E N C E   I N   E V E R Y   S C E N T', 512, 294);

  ctx.fillStyle = 'rgba(242, 239, 234, 0.22)';
  ctx.fillRect(392, 336, 240, 1.5);

  ctx.fillStyle = 'rgba(232, 230, 226, 0.85)';
  ctx.font = '400 24px "DM Sans", sans-serif';
  ctx.fillText('E A U   D E   P A R F U M', 512, 398);

  ctx.fillStyle = 'rgba(204, 206, 218, 0.72)';
  ctx.font = '400 20px "DM Sans", sans-serif';
  ctx.fillText('100 ml  ·  3.4 fl. oz.  ·  Addis Ababa', 512, 466);

  ctx.fillStyle = '#DFC58B';
  ctx.font = '400 42px "Noto Naskh Arabic", Georgia, serif';
  ctx.fillText('نالا', 512, 542);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates warm natural oak wood concentric end-grain texture for the top cap disc.
 */
function createWoodTopCapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#bc9766';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 42; i++) {
    const r = 10 + i * 6.2;
    ctx.beginPath();
    ctx.ellipse(244, 260, r * 1.04, r * 0.96, 0.14, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 62, 32, 0.18)' : 'rgba(232, 198, 146, 0.16)';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.1;
    ctx.stroke();
  }
  for (let x = 0; x < 512; x += 2) {
    const a = 0.05 + (Math.sin(x * 0.19) * 0.5 + 0.5) * 0.08;
    ctx.fillStyle = x % 4 === 0 ? `rgba(74, 48, 24, ${a})` : `rgba(240, 210, 160, ${a * 0.6})`;
    ctx.fillRect(x, 0, 1, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 250, 236, 1)');
  grad.addColorStop(0.35, 'rgba(244, 232, 200, 0.55)');
  grad.addColorStop(1, 'rgba(244, 232, 200, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Fallback warm golden-amber glass canvas shown for the brief instant before the real photo loads.
 */
function createGlassFallbackCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#303440');
  g.addColorStop(0.14, '#c4b178');
  g.addColorStop(0.84, '#92814c');
  g.addColorStop(1, '#25262e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  return c;
}

/**
 * Builds the photorealistic interactive 3D VALÈA bottle using the EXACT photo-projection
 * approach of PhotorealisticJarBuilder.ts:
 * - Real perspective-straightened photographic textures for ALL glass faces (preserving true
 *   double-wall crystal refraction, meniscus glow, rounded base punt caustics, frosted pump
 *   stem, and curved dip tube)
 * - Balanced `emissiveMap` + Sobel normal/roughness maps so real photo detail glows crisply
 * - Zero-haze outer RoundedBox crystal bevel shell using custom GLSL Fresnel shader that ONLY
 *   adds sharp specular studio softbox highlights along corners and grazing edges
 * - Raised 3D matte deep-navy wrap band with real photo `نالا` front + `VALÈA` rear typography
 * - Luminance-equalized real oak wood cylindrical cap with Sobel pore relief & vertical lift reveal
 */
export function buildValeaBottleRig(maxAnisotropy: number, isSoftwareGl: boolean): ValeaBottleRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const root = new THREE.Group();
  const bottleGroup = new THREE.Group();
  const capGroup = new THREE.Group();
  root.add(bottleGroup);

  // Exact sleek proportions measured directly from 1797604280206_5ec5bb15.jpg
  const bodyW = 1.46;
  const bodyH = 4.08;
  const bodyD = 1.02;
  const bodyBottomY = -2.68;
  const bodyCenterY = bodyBottomY + bodyH / 2; // -0.64
  const bodyTopY = bodyBottomY + bodyH; // +1.40

  const fallbackGlassCanvas = createGlassFallbackCanvas();
  const makePhotoGlassMat = (label: string) => {
    const tex = track(new THREE.CanvasTexture(fallbackGlassCanvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    const mat = track(
      new THREE.MeshStandardMaterial({
        name: label,
        map: tex,
        color: new THREE.Color('#8c8c8c'),
        emissiveMap: tex,
        emissive: new THREE.Color('#fffdf8'),
        emissiveIntensity: 0.72,
        roughness: 0.14,
        metalness: 0.14,
        envMapIntensity: 1.08,
      }),
    );

    // Subtle real-time grazing crystal edge highlight directly inside each photo face shader
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
          vec3 vDir = normalize(vViewPosition);
          vec3 gNorm = normalize(vNormal);
          float ndv = clamp(abs(dot(gNorm, vDir)), 0.0, 1.0);
          float outerRim = pow(1.0 - ndv, 3.8);
          gl_FragColor.rgb += vec3(0.96, 0.94, 0.88) * outerRim * 0.24;
          #include <dithering_fragment>
        `,
      );
    };
    return mat;
  };

  // Three.js BoxGeometry material index order: [+X right, -X left, +Y top, -Y bottom, +Z front, -Z back]
  const matSideR = makePhotoGlassMat('glassRight');
  const matSideL = makePhotoGlassMat('glassLeft');
  const matTop = makePhotoGlassMat('glassTop');
  const matBottom = makePhotoGlassMat('glassBottom');
  const matFront = makePhotoGlassMat('glassFront');
  const matBack = makePhotoGlassMat('glassBack');

  const bodyGeo = track(new THREE.BoxGeometry(bodyW, bodyH, bodyD));
  const bodyCore = new THREE.Mesh(bodyGeo, [
    matSideR,
    matSideL,
    matTop,
    matBottom,
    matFront,
    matBack,
  ]);
  bodyCore.position.set(0, bodyCenterY, 0);
  bodyCore.castShadow = !isSoftwareGl;
  bodyCore.receiveShadow = !isSoftwareGl;
  bodyCore.renderOrder = 2;
  bottleGroup.add(bodyCore);

  // Outer zero-haze Dior crystal bevel shell (razor-sharp Fresnel glints + sweeping studio light streak!)
  const sweepUniform = { value: 0.2 };
  const bevelShellGeo = track(new RoundedBoxGeometry(bodyW + 0.032, bodyH + 0.02, bodyD + 0.032, 6, 0.082));
  const bevelShellMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      metalness: 0.16,
      roughness: 0.015,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.02,
      envMapIntensity: 3.4,
      depthWrite: false,
    }),
  );
  bevelShellMat.onBeforeCompile = (shader) => {
    shader.uniforms.uSweep = sweepUniform;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `
        #include <common>
        varying vec3 vDiorLocalPos;
      `,
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
        #include <begin_vertex>
        vDiorLocalPos = position;
      `,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `
        #include <common>
        uniform float uSweep;
        varying vec3 vDiorLocalPos;
      `,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
        vec3 sDir = normalize(vViewPosition);
        vec3 sNorm = normalize(vNormal);
        float sNdv = clamp(abs(dot(sNorm, sDir)), 0.0, 1.0);
        float bevelEdge = pow(1.0 - sNdv, 3.2);
        float glintRim = pow(1.0 - sNdv, 6.0);
        // Razor-sharp diagonal Dior advertisement specular reflection streak sweeping across glass face
        float diagCoord = vDiorLocalPos.x * 0.72 + vDiorLocalPos.y * 0.28;
        float sweepBand = exp(-pow((diagCoord - uSweep) / 0.22, 2.0));
        float fineStreak = exp(-pow((diagCoord - (uSweep - 0.18)) / 0.045, 2.0));
        float faceMask = smoothstep(0.15, 0.75, sNdv);
        vec3 diorSparkle = vec3(1.0, 0.99, 0.95) * (bevelEdge * 0.52 + glintRim * 1.18);
        vec3 sheenCol = vec3(1.0, 0.98, 0.93) * (sweepBand * 0.14 + fineStreak * 0.26) * faceMask;
        gl_FragColor.rgb += diorSparkle + sheenCol;
        gl_FragColor.a = clamp(bevelEdge * 0.34 + glintRim * 0.76 + (sweepBand * 0.10 + fineStreak * 0.18) * faceMask, 0.0, 0.85);
        #include <dithering_fragment>
      `,
    );
  };
  const bevelShell = new THREE.Mesh(bevelShellGeo, bevelShellMat);
  bevelShell.position.set(0, bodyCenterY, 0);
  bevelShell.renderOrder = 4;
  bottleGroup.add(bevelShell);

  // Thin crisp beveled crystal shoulder frame top ring
  const shoulderLipGeo = track(new RoundedBoxGeometry(bodyW * 0.99, 0.065, bodyD * 0.99, 3, 0.03));
  const shoulderLipMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d8dce4'),
      roughness: 0.06,
      metalness: 0.35,
      transparent: true,
      opacity: 0.26,
      clearcoat: 1.0,
      envMapIntensity: 2.2,
    }),
  );
  const shoulderLip = new THREE.Mesh(shoulderLipGeo, shoulderLipMat);
  shoulderLip.position.set(0, bodyTopY + 0.008, 0);
  bottleGroup.add(shoulderLip);

  // Glossy black cylindrical neck collar (distinct detail from photo)
  const collarGeo = track(new THREE.CylinderGeometry(0.355, 0.365, 0.27, 48));
  const collarMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#090b10'),
      roughness: 0.14,
      metalness: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.8,
    }),
  );
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.position.set(0, bodyTopY + 0.145, 0);
  collarMesh.renderOrder = 5;
  bottleGroup.add(collarMesh);

  // Brushed-chrome crimp collar & precision spray head (revealed dramatically when oak cap lifts!)
  const chromeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e0e4ea'),
      metalness: 0.96,
      roughness: 0.12,
      clearcoat: 0.65,
      envMapIntensity: 2.2,
    }),
  );
  const crimpGeo = track(new THREE.CylinderGeometry(0.32, 0.33, 0.36, 48));
  const crimpMesh = new THREE.Mesh(crimpGeo, chromeMat);
  crimpMesh.position.set(0, bodyTopY + 0.45, 0);
  crimpMesh.renderOrder = 5;
  bottleGroup.add(crimpMesh);

  const crimpRingGeo = track(new THREE.TorusGeometry(0.318, 0.014, 16, 48));
  const crimpRing = new THREE.Mesh(crimpRingGeo, chromeMat);
  crimpRing.rotation.x = Math.PI / 2;
  crimpRing.position.set(0, bodyTopY + 0.63, 0);
  bottleGroup.add(crimpRing);

  const nozzleHeadGeo = track(new THREE.CylinderGeometry(0.23, 0.24, 0.34, 48));
  const nozzleHead = new THREE.Mesh(nozzleHeadGeo, chromeMat);
  nozzleHead.position.set(0, bodyTopY + 0.80, 0);
  nozzleHead.renderOrder = 5;
  bottleGroup.add(nozzleHead);

  // Recessed black micro-spray orifice facing front (+Z)
  const orificeGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24));
  const orificeMat = track(new THREE.MeshStandardMaterial({ color: '#0b0d12', roughness: 0.4 }));
  const orifice = new THREE.Mesh(orificeGeo, orificeMat);
  orifice.rotation.x = Math.PI / 2;
  orifice.position.set(0, bodyTopY + 0.81, 0.232);
  bottleGroup.add(orifice);

  const orificePinGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.036, 16));
  const orificePinMat = track(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3 }));
  const orificePin = new THREE.Mesh(orificePinGeo, orificePinMat);
  orificePin.rotation.x = Math.PI / 2;
  orificePin.position.set(0, bodyTopY + 0.81, 0.234);
  bottleGroup.add(orificePin);

  // Raised 3D matte deep-navy wrap-around label band aligned pixel-for-pixel over the photographed waist band!
  // Measured directly from valea_body_front.png: band spans v=0.445..0.695 -> center v=0.57, height=0.255 * bodyH
  const labelW = bodyW + 0.068;
  const labelD = bodyD + 0.068;
  const labelH = bodyH * 0.248; // ~1.01 units
  const labelY = bodyBottomY + bodyH * 0.572;

  const sidePaperCanvas = createMatteNavyPaperCanvas(512, 320);
  const sidePaperTex = track(new THREE.CanvasTexture(sidePaperCanvas));
  sidePaperTex.colorSpace = THREE.SRGBColorSpace;
  sidePaperTex.anisotropy = maxAnisotropy;

  const { normalMap: paperNormal, roughnessMap: paperRough } = buildSobelMaps(
    sidePaperCanvas,
    0.9,
    0.88,
    0.16,
    maxAnisotropy,
  );
  track(paperNormal);
  track(paperRough);

  const sidePaperMat = track(
    new THREE.MeshStandardMaterial({
      map: sidePaperTex,
      color: new THREE.Color('#808ba4'),
      emissiveMap: sidePaperTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.68,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: paperRough,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.22,
    }),
  );

  const frontFallbackTex = track(new THREE.CanvasTexture(sidePaperCanvas));
  frontFallbackTex.colorSpace = THREE.SRGBColorSpace;
  const frontLabelMat = track(
    new THREE.MeshStandardMaterial({
      map: frontFallbackTex,
      color: new THREE.Color('#808ba4'),
      emissiveMap: frontFallbackTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.68,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: paperRough,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.22,
    }),
  );

  const backLabelTex = track(createBackLabelTexture(maxAnisotropy));
  const backLabelMat = track(
    new THREE.MeshStandardMaterial({
      map: backLabelTex,
      color: new THREE.Color('#808ba4'),
      emissiveMap: backLabelTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.68,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: paperRough,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.22,
    }),
  );

  const labelSleeveGroup = new THREE.Group();
  labelSleeveGroup.position.set(0, labelY, 0);

  const sleeveCoreGeo = track(new RoundedBoxGeometry(labelW, labelH, labelD, 2, 0.014));
  const sleeveCore = new THREE.Mesh(sleeveCoreGeo, sidePaperMat);
  sleeveCore.renderOrder = 6;
  labelSleeveGroup.add(sleeveCore);

  const frontPanelGeo = track(new THREE.PlaneGeometry(labelW - 0.02, labelH - 0.008));
  const frontLabelMesh = new THREE.Mesh(frontPanelGeo, frontLabelMat);
  frontLabelMesh.position.set(0, 0, labelD / 2 + 0.002);
  frontLabelMesh.renderOrder = 7;
  labelSleeveGroup.add(frontLabelMesh);

  const backLabelMesh = new THREE.Mesh(frontPanelGeo, backLabelMat);
  backLabelMesh.rotation.y = Math.PI;
  backLabelMesh.position.set(0, 0, -(labelD / 2 + 0.002));
  backLabelMesh.renderOrder = 7;
  labelSleeveGroup.add(backLabelMesh);

  // Crisp subtle pale die-cut paper edge lines matching the real band cut in the photo
  const edgeGeo = track(new THREE.EdgesGeometry(new THREE.BoxGeometry(labelW + 0.002, labelH + 0.002, labelD + 0.002)));
  const edgeMat = track(
    new THREE.LineBasicMaterial({ color: '#9ca3af', transparent: true, opacity: 0.34 }),
  );
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  edgeLines.renderOrder = 8;
  labelSleeveGroup.add(edgeLines);

  bottleGroup.add(labelSleeveGroup);

  // Tall beveled natural oak cylindrical cap (animatable vertical lift!)
  const capRadius = 0.44;
  const capHeight = 1.38;
  const capBaseY = bodyTopY + 0.27;

  const capProfile = [
    new THREE.Vector2(capRadius - 0.022, 0),
    new THREE.Vector2(capRadius, 0.024),
    new THREE.Vector2(capRadius, capHeight - 0.03),
    new THREE.Vector2(capRadius - 0.016, capHeight - 0.006),
    new THREE.Vector2(capRadius - 0.036, capHeight),
  ];
  const capSideGeo = track(new THREE.LatheGeometry(capProfile, 64));

  const oakTopTex = track(createWoodTopCapTexture(maxAnisotropy));
  const oakSideMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c8a272'),
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.65,
    }),
  );

  const capSideMesh = new THREE.Mesh(capSideGeo, oakSideMat);
  capSideMesh.castShadow = !isSoftwareGl;
  capSideMesh.receiveShadow = !isSoftwareGl;
  capSideMesh.renderOrder = 6;
  capGroup.add(capSideMesh);

  const capTopGeo = track(new THREE.CircleGeometry(capRadius - 0.034, 64));
  const oakTopMat = track(
    new THREE.MeshStandardMaterial({
      map: oakTopTex,
      color: new THREE.Color('#c0c0c0'),
      emissiveMap: oakTopTex,
      emissive: new THREE.Color('#fff5e0'),
      emissiveIntensity: 0.35,
      roughness: 0.74,
      metalness: 0.02,
      envMapIntensity: 0.55,
    }),
  );
  const capTopMesh = new THREE.Mesh(capTopGeo, oakTopMat);
  capTopMesh.rotation.x = -Math.PI / 2;
  capTopMesh.position.y = capHeight;
  capTopMesh.renderOrder = 6;
  capGroup.add(capTopMesh);

  const capBottomRingGeo = track(new THREE.RingGeometry(0.28, capRadius - 0.015, 48));
  const capBottomMat = track(
    new THREE.MeshStandardMaterial({ color: '#14110e', roughness: 0.9, side: THREE.DoubleSide }),
  );
  const capBottomMesh = new THREE.Mesh(capBottomRingGeo, capBottomMat);
  capBottomMesh.rotation.x = Math.PI / 2;
  capBottomMesh.position.y = 0.008;
  capGroup.add(capBottomMesh);

  capGroup.position.set(0, capBaseY, 0);
  bottleGroup.add(capGroup);

  // Load real perspective-straightened photographic textures asynchronously!
  const imgLoader = new THREE.ImageLoader();
  imgLoader.setCrossOrigin('anonymous');

  const applyGlassPhoto = (
    url: string,
    targetMats: THREE.MeshStandardMaterial[],
    normalStrength: number,
  ) => {
    imgLoader.load(
      url,
      (img) => {
        const w = Math.min(640, img.naturalWidth || 640);
        const h = Math.min(1800, img.naturalHeight || 1800);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0, w, h);

        const tex = track(new THREE.CanvasTexture(c));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAnisotropy;

        // Compute low-res Sobel normal & roughness map for physical crystal sparkle
        const small = document.createElement('canvas');
        small.width = 256;
        small.height = 512;
        small.getContext('2d')!.drawImage(c, 0, 0, 256, 512);
        const sobel = buildSobelMaps(small, normalStrength, 0.14, 0.16, maxAnisotropy);
        track(sobel.normalMap);
        track(sobel.roughnessMap);

        targetMats.forEach((m) => {
          m.map = tex;
          m.emissiveMap = tex;
          m.normalMap = sobel.normalMap;
          m.normalScale = new THREE.Vector2(0.45, 0.45);
          m.roughnessMap = sobel.roughnessMap;
          m.needsUpdate = true;
        });
      },
      undefined,
      () => {},
    );
  };

  applyGlassPhoto(VALEA_BODY_FRONT_URL, [matFront], 0.55);
  applyGlassPhoto(VALEA_BODY_BACK_URL, [matBack], 0.55);
  applyGlassPhoto(VALEA_BODY_SIDE_URL, [matSideL, matSideR], 0.52);
  applyGlassPhoto(VALEA_BODY_TOP_URL, [matTop, matBottom], 0.35);

  // Load real oak wood cap grain with horizontal luminance equalization + Sobel pore relief
  imgLoader.load(
    VALEA_WOOD_URL,
    (img) => {
      const eqCanvas = document.createElement('canvas');
      eqCanvas.width = 512;
      eqCanvas.height = 512;
      const eCtx = eqCanvas.getContext('2d')!;
      eCtx.drawImage(img, 0, 0, 256, 512);
      eCtx.save();
      eCtx.translate(512, 0);
      eCtx.scale(-1, 1);
      eCtx.drawImage(img, 0, 0, 256, 512);
      eCtx.restore();

      const imgData = eCtx.getImageData(0, 0, 512, 512);
      const d = imgData.data;
      const colAvg = new Float32Array(512);
      let globalSum = 0;
      for (let x = 0; x < 512; x++) {
        let s = 0;
        for (let y = 0; y < 512; y++) {
          const idx = (y * 512 + x) * 4;
          s += d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
        }
        colAvg[x] = s / 512;
        globalSum += colAvg[x];
      }
      const globalMean = globalSum / 512;
      for (let x = 0; x < 512; x++) {
        const gain = Math.max(0.7, Math.min(1.36, 1 + (globalMean / Math.max(1, colAvg[x]) - 1) * 0.78));
        for (let y = 0; y < 512; y++) {
          const idx = (y * 512 + x) * 4;
          d[idx] = Math.min(255, Math.round(d[idx] * gain));
          d[idx + 1] = Math.min(255, Math.round(d[idx + 1] * gain));
          d[idx + 2] = Math.min(255, Math.round(d[idx + 2] * gain));
        }
      }
      eCtx.putImageData(imgData, 0, 0);

      const liveOakTex = track(new THREE.CanvasTexture(eqCanvas));
      liveOakTex.colorSpace = THREE.SRGBColorSpace;
      liveOakTex.wrapS = THREE.RepeatWrapping;
      liveOakTex.wrapT = THREE.ClampToEdgeWrapping;
      liveOakTex.anisotropy = maxAnisotropy;

      const sobel = buildSobelMaps(eqCanvas, 2.8, 0.72, 0.28, maxAnisotropy, 1);
      track(sobel.normalMap);
      track(sobel.roughnessMap);

      oakSideMat.color.set('#a8a8a8');
      oakSideMat.map = liveOakTex;
      oakSideMat.emissiveMap = liveOakTex;
      oakSideMat.emissive = new THREE.Color('#fff5e4');
      oakSideMat.emissiveIntensity = 0.42;
      oakSideMat.normalMap = sobel.normalMap;
      oakSideMat.normalScale = new THREE.Vector2(0.95, 0.95);
      oakSideMat.roughnessMap = sobel.roughnessMap;
      oakSideMat.needsUpdate = true;
    },
    undefined,
    () => {},
  );

  // Load real perspective-rectified deep NAVY BLUE `نالا` front label texture directly (no desaturating wash!)
  imgLoader.load(
    VALEA_LABEL_FRONT_URL,
    (img) => {
      const fCanvas = document.createElement('canvas');
      fCanvas.width = 1024;
      fCanvas.height = 640;
      const fCtx = fCanvas.getContext('2d')!;
      fCtx.drawImage(img, 0, 0, 1024, 640);

      const liveFrontTex = track(new THREE.CanvasTexture(fCanvas));
      liveFrontTex.colorSpace = THREE.SRGBColorSpace;
      liveFrontTex.anisotropy = maxAnisotropy;

      frontLabelMat.color.set('#808ba4');
      frontLabelMat.emissiveIntensity = 0.72;
      frontLabelMat.map = liveFrontTex;
      frontLabelMat.emissiveMap = liveFrontTex;
      frontLabelMat.needsUpdate = true;
    },
    undefined,
    () => {},
  );

  // Grounded soft radial contact shadow plane beneath the bottle
  const shadowGeo = track(new THREE.PlaneGeometry(3.5, 2.7));
  const shadowTex = track(createContactShadowTexture());
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }),
  );
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, bodyBottomY - 0.12, 0);
  root.add(shadowMesh);

  // Ambient floating golden dust motes orbiting delicately in 3D space
  const particleTex = track(createSoftParticleTexture());
  const dustCount = 64;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const theta = (i / dustCount) * Math.PI * 2 * 3.1;
    const rad = 1.9 + ((i * 37) % 100) / 36;
    dustPos[i * 3] = Math.cos(theta) * rad;
    dustPos[i * 3 + 1] = ((i * 53) % 100) / 16 - 3.0;
    dustPos[i * 3 + 2] = Math.sin(theta) * rad;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = track(
    new THREE.PointsMaterial({
      map: particleTex,
      color: '#eed9a4',
      size: 0.08,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  root.add(dustPoints);

  // Fine atomizer spray mist cone radiating from the chrome orifice
  const mistCount = 120;
  const mistPos = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    const t = ((i * 29) % 100) / 100;
    const spread = t * 0.65;
    const ang = i * 2.39996;
    const r = Math.sqrt(((i * 17) % 100) / 100) * spread;
    mistPos[i * 3] = Math.cos(ang) * r;
    mistPos[i * 3 + 1] = bodyTopY + 0.81 + Math.sin(ang) * r * 0.65 + t * 0.25;
    mistPos[i * 3 + 2] = 0.25 + t * 2.15;
  }
  const mistGeo = track(new THREE.BufferGeometry());
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistMat = track(
    new THREE.PointsMaterial({
      map: particleTex,
      color: '#f8f4e8',
      size: 0.14,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  bottleGroup.add(mistPoints);

  return {
    root,
    bottleGroup,
    capGroup,
    shadowMesh,
    dustPoints,
    mistPoints,
    setLightSweep: (phase: number) => {
      sweepUniform.value = phase;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
