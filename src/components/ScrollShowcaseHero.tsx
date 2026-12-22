import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ArrowDown, Maximize2, Minimize2, RotateCcw, ShoppingBag } from 'lucide-react';
import { SCROLL_CHAPTERS, ScrollChapter } from '../data/nalaCatalog';
import {
  buildValeaBottleRig,
  createValeaStudioPMREM,
  detectSoftwareWebGL,
} from '../studio/valeaBottleBuilder';

interface ScrollShowcaseHeroProps {
  onAddChapterToBag: (chapter: ScrollChapter) => void;
  showcaseOverrides?: Record<string, {
    wordLeft?: string;
    wordRight?: string;
    arabic?: string;
    cardTitle?: string;
    cardSubtitle?: string;
    cardDescription?: string;
    sizeLabel?: string;
    priceLabel?: string;
    notes?: string[];
  }>;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / Math.max(0.0001, e1 - e0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function ScrollShowcaseHero({
  onAddChapterToBag,
  showcaseOverrides,
}: ScrollShowcaseHeroProps) {
  const chapters = SCROLL_CHAPTERS.map((ch) => {
    const ov = showcaseOverrides?.[ch.id];
    return ov ? { ...ch, ...ov } : ch;
  });
  const chaptersRef = useRef(chapters);
  chaptersRef.current = chapters;
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const backdropRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheenRef = useRef<HTMLDivElement>(null);

  const [percent, setPercent] = useState(0);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [hasManualSpin, setHasManualSpin] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const zoomRef = useRef(false);
  zoomRef.current = isZoomed;

  const motionRef = useRef({
    targetScroll: 0,
    smoothScroll: 0,
    targetMouseX: 0,
    targetMouseY: 0,
    smoothMouseX: 0,
    smoothMouseY: 0,
    targetManualSpin: 0,
    smoothManualSpin: 0,
    isDragging: false,
    lastDragX: 0,
    inView: true,
    lastPct: -1,
    lastChapter: -1,
  });

  // Scroll + pointer listener loop (decoupled cleanly from React re-renders)
  useEffect(() => {
    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      motionRef.current.targetScroll = clamp01(-rect.top / scrollable);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const st = motionRef.current;
      if (st.isDragging) {
        const dx = e.clientX - st.lastDragX;
        st.targetManualSpin += dx * 0.011;
        st.lastDragX = e.clientX;
        return;
      }
      if (e.pointerType !== 'mouse') return;
      st.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      st.targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handlePointerUp = () => {
      motionRef.current.isDragging = false;
    };

    const handlePointerLeave = () => {
      motionRef.current.isDragging = false;
      motionRef.current.targetMouseX = 0;
      motionRef.current.targetMouseY = 0;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    document.addEventListener('mouseleave', handlePointerLeave);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          motionRef.current.inView = entries[0].isIntersecting;
        }
      },
      { threshold: 0.01 },
    );
    if (sectionRef.current) observer.observe(sectionRef.current);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  // Live Three.js photorealistic VALÈA 3D WebGL stage
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL(renderer);
    const initW = host.clientWidth || window.innerWidth;
    const initH = host.clientHeight || window.innerHeight;

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    if (!isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D NALA VALÈA perfume bottle');
    host.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, initW / initH, 0.1, 50);
    const getBaseCamZ = (w: number) => (w < 640 ? 12.2 : w < 1024 ? 10.6 : 9.8);
    camera.position.set(0, 0.05, getBaseCamZ(initW));

    // Studio softbox reflections via PMREMGenerator
    const envTarget = createValeaStudioPMREM(renderer);
    scene.environment = envTarget.texture;

    // Sculpted photography studio lighting rig
    const hemiLight = new THREE.HemisphereLight('#f4f6fc', '#2a2216', 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff6e2', 2.65);
    keyLight.position.set(-4.6, 5.2, 6.4);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#d8e6ff', 1.85);
    rimLight.position.set(5.4, 2.8, -4.6);
    scene.add(rimLight);

    const warmBackLight = new THREE.PointLight('#f5d896', 2.4, 20);
    warmBackLight.position.set(0.4, -0.4, -4.8);
    scene.add(warmBackLight);

    const fillLight = new THREE.PointLight('#eef4ff', 1.15, 22);
    fillLight.position.set(4.5, -1.2, 5.8);
    scene.add(fillLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const leftSoftbox = new THREE.RectAreaLight('#fffaf0', 4.8, 2.1, 7.2);
      leftSoftbox.position.set(-4.4, 0.7, 4.2);
      leftSoftbox.lookAt(0, 0, 0);
      scene.add(leftSoftbox);

      const rightSoftbox = new THREE.RectAreaLight('#dce8ff', 3.6, 1.8, 7.2);
      rightSoftbox.position.set(4.6, 0.5, 3.8);
      rightSoftbox.lookAt(0, 0, 0);
      scene.add(rightSoftbox);
    }

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const rig = buildValeaBottleRig(maxAnisotropy, isSoftwareGl);
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const baseCapY = rig.capGroup.position.y;
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let smoothZoom = 1.0;

    const afterSoftwareDraw = (cb: FrameRequestCallback) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        rafId = requestAnimationFrame(cb);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          rafId = requestAnimationFrame(cb);
        }
      };
      poll();
    };

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = motionRef.current;
      const elapsed = now * 0.001;

      if (prefersReduced) {
        st.smoothScroll = st.targetScroll;
        st.smoothMouseX = 0;
        st.smoothMouseY = 0;
        st.smoothManualSpin = st.targetManualSpin;
      } else {
        st.smoothScroll = THREE.MathUtils.damp(st.smoothScroll, st.targetScroll, 6.2, dt);
        st.smoothMouseX = THREE.MathUtils.damp(st.smoothMouseX, st.targetMouseX, 4.5, dt);
        st.smoothMouseY = THREE.MathUtils.damp(st.smoothMouseY, st.targetMouseY, 4.5, dt);
        st.smoothManualSpin = THREE.MathUtils.damp(st.smoothManualSpin, st.targetManualSpin, 7.5, dt);
      }

      smoothZoom = THREE.MathUtils.damp(smoothZoom, zoomRef.current ? 1.32 : 1.0, 5.5, dt);

      const p = st.smoothScroll;
      const count = chaptersRef.current.length;
      const scaled = p * (count - 1);

      // 1. Crossfade radial studio backdrop colors & light theme
      backdropRefs.current.forEach((el, idx) => {
        if (!el) return;
        const absDist = Math.abs(scaled - idx);
        const op = 1 - smoothstep(0.18, 0.92, absDist);
        el.style.opacity = op.toFixed(3);
      });

      // Soft studio softbox sheen behind bottle
      if (sheenRef.current) {
        const sx = (p * 90 + 5 + st.smoothMouseX * 14).toFixed(1);
        sheenRef.current.style.background = `radial-gradient(ellipse 36% 64% at ${sx}% 44%, rgba(255,250,234,0.14) 0%, transparent 72%)`;
      }

      // 2. Slide giant split display typography horizontally across 400vw
      if (trackRef.current) {
        const textShift = -p * (count - 1) * 100 - st.smoothMouseX * 0.7;
        trackRef.current.style.transform = `translate3d(${textShift.toFixed(3)}vw, ${(-st.smoothMouseY * 5).toFixed(1)}px, 0)`;
      }

      // 3. Choreograph the live 3D VALÈA bottle across the 4 scroll chapters!
      // Chapter 0 (0.00): Front hero 3/4 view (slight -0.22 rad angle showing heavy side glass wall)
      // Chapter 1 (0.33): Oak Cap Lift + closer tilt revealing brushed-chrome atomizer
      // Chapter 2 (0.67): Full 180° showcase spin revealing rear VALÈA label & curved dip tube
      // Chapter 3 (1.00): Climax 3/4 hero lock against pearl ivory with delicate atomizer mist cone
      const s01 = smoothstep(0.0, 0.34, p);
      const s12 = smoothstep(0.34, 0.67, p);
      const s23 = smoothstep(0.67, 1.0, p);

      const baseSpinY =
        lerp(-0.22, 0.42, s01) +
        lerp(0, Math.PI - 0.56, s12) +
        lerp(0, Math.PI + 0.36, s23);

      const tiltX =
        lerp(0.03, -0.14, s01) +
        lerp(0, 0.24, s12) +
        lerp(0, -0.11, s23);

      const tiltZ =
        lerp(0.0, 0.06, s01) +
        lerp(0, -0.09, s12) +
        lerp(0, 0.03, s23);

      // Gentle alive floating motion
      const floatY = prefersReduced ? 0 : Math.sin(elapsed * 1.45) * 0.075;

      // Oak wood cap lifts during Chapter 2 (Oak & Chrome reveal) and softly hovers during climax mist
      const capLiftChapter2 = Math.sin(smoothstep(0.16, 0.58, p) * Math.PI);
      const capLiftClimax = smoothstep(0.78, 0.96, p) * 0.52;
      const capLiftAmount = Math.max(capLiftChapter2 * 1.08, capLiftClimax);
      rig.capGroup.position.y = baseCapY + capLiftAmount;
      rig.capGroup.rotation.y = capLiftAmount * 0.25;

      // Spray mist bursts subtly when atomizer is exposed in Chapter 2 & climax Chapter 4
      const mistMat = rig.mistPoints.material as THREE.PointsMaterial;
      const mistStrength = Math.max(
        smoothstep(0.28, 0.39, p) * (1 - smoothstep(0.45, 0.58, p)) * 0.55,
        smoothstep(0.84, 0.98, p) * 0.72,
      );
      mistMat.opacity = mistStrength * (0.78 + 0.22 * Math.sin(elapsed * 6.5));
      rig.mistPoints.scale.setScalar(0.92 + (1 + Math.sin(elapsed * 3.0)) * 0.09);

      // Apply full 3D orientation + mouse parallax + manual horizontal drag spin
      rig.bottleGroup.rotation.y = baseSpinY + st.smoothManualSpin + st.smoothMouseX * 0.16;
      rig.bottleGroup.rotation.x = tiltX + st.smoothMouseY * 0.08;
      rig.bottleGroup.rotation.z = tiltZ;
      rig.bottleGroup.position.y = floatY - capLiftAmount * 0.14;

      // Dior advertisement specular crystal sweep gliding smoothly across bevels & glass face
      const sweepPhase =
        Math.sin(elapsed * 0.85) * 0.42 + (p - 0.5) * 1.1 + st.smoothMouseX * 0.65;
      rig.setLightSweep(sweepPhase);

      // Orbit subtle golden dust motes around the flacon
      rig.dustPoints.rotation.y = elapsed * 0.07 + p * 1.2;

      // Grounded shadow subtly breathes with floating bottle height
      const shadowMat = rig.shadowMesh.material as THREE.MeshBasicMaterial;
      shadowMat.opacity = lerp(0.76, 0.42, p) - floatY * 0.4;
      rig.shadowMesh.scale.setScalar(1.0 + floatY * 0.4);

      // Camera distance responds cleanly to viewport width, chapter focus, and Inspect zoom button
      const baseZ = getBaseCamZ(host.clientWidth || window.innerWidth);
      const chapterZoomBoost = lerp(1.0, 0.88, Math.sin(smoothstep(0.18, 0.55, p) * Math.PI));
      const targetCamZ = (baseZ * chapterZoomBoost) / smoothZoom;
      const targetCamY = lerp(0.02, 0.28, capLiftChapter2 * 0.6) - st.smoothMouseY * 0.12;
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 5.5, dt);
      camera.lookAt(0, capLiftChapter2 * 0.16, 0);

      // Warm up light slightly on pearl ivory climax
      const pearlBlend = smoothstep(0.72, 1.0, p);
      hemiLight.intensity = lerp(0.92, 1.38, pearlBlend);
      keyLight.intensity = lerp(2.65, 2.95, pearlBlend);

      // 4. Throttle UI state updates
      const pct = Math.round(p * 100);
      const nearest = Math.min(count - 1, Math.round(scaled));
      if (pct !== st.lastPct) {
        st.lastPct = pct;
        setPercent(pct);
      }
      if (nearest !== st.lastChapter) {
        st.lastChapter = nearest;
        setActiveChapterIdx(nearest);
      }

      if (st.inView) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl && st.inView) {
        afterSoftwareDraw(animate);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      rig.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    motionRef.current.isDragging = true;
    motionRef.current.lastDragX = e.clientX;
    if (!hasManualSpin) setHasManualSpin(true);
  };

  const resetSpin = () => {
    motionRef.current.targetManualSpin = 0;
    setHasManualSpin(false);
  };

  const jumpToChapter = (chapterIndex: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const ratio = chapterIndex / (chaptersRef.current.length - 1);
    window.scrollTo({ top: el.offsetTop + ratio * scrollable, behavior: 'smooth' });
  };

  const chapter = chapters[activeChapterIdx];
  const isLight = Boolean(chapter.isLightBackdrop);

  return (
    <section
      id="showcase"
      ref={sectionRef}
      className="relative h-[400vh] w-full sm:h-[460vh]"
      aria-label="NALA VALÈA interactive 3D scroll showcase"
    >
      {/* Full-bleed sticky viewport stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#060A16]">
        {/* Layer 1: Crossfading studio backdrop gradients synced to chapters */}
        {SCROLL_CHAPTERS.map((ch, idx) => (
          <div
            key={ch.id}
            ref={(el) => {
              backdropRefs.current[idx] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: idx === 0 ? 1 : 0,
              background: `radial-gradient(ellipse 68% 66% at 50% 44%, ${ch.spotGlow} 0%, transparent 56%), radial-gradient(circle at 50% 42%, ${ch.bgCenter} 0%, ${ch.bgEdge} 86%)`,
            }}
          />
        ))}

        {/* Soft animated studio softbox sheen */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen"
        />

        {/* Layer 2: Giant horizontally scrolling split display typography BEHIND the live 3D bottle */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center overflow-hidden">
          <div
            ref={trackRef}
            className="flex h-full items-center will-change-transform"
            style={{ width: `${chaptersRef.current.length * 100}vw` }}
          >
            {SCROLL_CHAPTERS.map((ch) => (
              <div
                key={ch.id}
                className="relative flex h-full w-screen shrink-0 flex-col items-center justify-center px-4 sm:px-8"
              >
                <div className="grid w-full max-w-[1440px] grid-cols-12 items-center">
                  <div className="col-span-6 pr-[16vw] text-right sm:pr-[14vw] lg:pr-[12.5vw]">
                    <span
                      className="font-display block select-none whitespace-nowrap text-[clamp(2.2rem,7.8vw,7.4rem)] font-semibold leading-[0.88] tracking-[0.06em]"
                      style={{
                        color: ch.textColor,
                        opacity: ch.isLightBackdrop ? 0.92 : 0.88,
                        textShadow: ch.isLightBackdrop
                          ? '0 4px 28px rgba(255,255,255,0.45)'
                          : '0 8px 34px rgba(0,0,0,0.45)',
                      }}
                    >
                      {ch.wordLeft}
                    </span>
                  </div>
                  <div className="col-span-6 pl-[16vw] text-left sm:pl-[14vw] lg:pl-[12.5vw]">
                    <span
                      className="font-display block select-none whitespace-nowrap text-[clamp(2.2rem,7.8vw,7.4rem)] font-semibold leading-[0.88] tracking-[0.06em]"
                      style={{
                        color: ch.textColor,
                        opacity: ch.isLightBackdrop ? 0.92 : 0.88,
                        textShadow: ch.isLightBackdrop
                          ? '0 4px 28px rgba(255,255,255,0.45)'
                          : '0 8px 34px rgba(0,0,0,0.45)',
                      }}
                    >
                      {ch.wordRight}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Layer 3: Interactive Live Three.js 3D VALÈA Bottle Stage (drag horizontally to spin 360°) */}
        <div
          ref={canvasHostRef}
          onPointerDown={handlePointerDown}
          className="absolute inset-0 z-20 cursor-grab touch-pan-y active:cursor-grabbing"
          title="Drag left or right to rotate the 3D VALÈA bottle"
        />

        {/* Graceful fallback if WebGL is unavailable on device */}
        {webglFailed && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-8">
            <img
              src={chapter.imageUrl}
              alt="NALA VALÈA Eau de Parfum"
              className="max-h-[70vh] w-auto object-contain shadow-2xl"
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        {/* Subtle bottom edge scrim for crisp card legibility */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 h-44 transition-colors duration-300 ${
            isLight
              ? 'bg-gradient-to-t from-[#C7C2B9]/45 via-transparent to-transparent'
              : 'bg-gradient-to-t from-black/48 via-transparent to-transparent'
          }`}
        />

        {/* Layer 4: Floating Bottom-Left Product Info Card & Right Interactive 3D Controls */}
        <div className="absolute inset-x-4 bottom-6 z-30 flex flex-col gap-4 sm:inset-x-8 sm:bottom-8 md:flex-row md:items-end md:justify-between">
          <div
            className={`w-full max-w-[395px] border p-4 backdrop-blur-xl transition-colors duration-300 sm:p-5 ${
              isLight
                ? 'border-[#0B1324]/18 bg-[#F8F6F1]/84 text-[#0B1324]'
                : 'border-white/18 bg-[#070E20]/76 text-[#F5F0E6]'
            }`}
          >
            <div className="flex items-stretch gap-4">
              <div
                className={`flex w-[76px] shrink-0 flex-col justify-between border-r pr-3.5 text-[11px] tabular-nums ${
                  isLight ? 'border-[#0B1324]/15' : 'border-white/15'
                }`}
              >
                <div>
                  <p className={isLight ? 'text-[#0B1324]/55' : 'text-white/50'}>Volume</p>
                  <p className="mt-0.5 font-semibold">{chapter.sizeLabel}</p>
                </div>
                <div className="mt-3">
                  <p className={isLight ? 'text-[#0B1324]/55' : 'text-white/50'}>Stage</p>
                  <p className="mt-0.5 font-semibold">
                    0{chapter.index} / 0{chaptersRef.current.length}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-2xl font-medium leading-none tracking-[0.02em]">
                      {chapter.cardTitle}
                    </h2>
                    <span
                      className="font-arabic shrink-0 text-sm"
                      style={{ color: chapter.accentColor }}
                    >
                      {chapter.arabic}
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 line-clamp-2 text-xs leading-relaxed ${
                      isLight ? 'text-[#0B1324]/72' : 'text-slate-300'
                    }`}
                  >
                    {chapter.cardDescription}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onAddChapterToBag(chapter)}
                    className={`flex h-9 items-center gap-2 whitespace-nowrap px-3.5 text-[11px] font-semibold tracking-[0.08em] transition-colors ${
                      isLight
                        ? 'bg-[#0B1324] text-[#F5F0E6] hover:bg-[#1E2D52]'
                        : 'bg-[#F5F0E6] text-[#050B18] hover:bg-[#DFC58B]'
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>Add to Bag</span>
                  </button>
                  <span className="shrink-0 text-xs font-semibold tabular-nums">
                    {chapter.priceLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2.5">
            {/* Subtle interactive 3D controls row */}
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {hasManualSpin && (
                <button
                  type="button"
                  onClick={resetSpin}
                  className={`flex h-7 items-center gap-1.5 whitespace-nowrap border px-2.5 text-[11px] font-medium transition-colors ${
                    isLight
                      ? 'border-[#0B1324]/25 bg-white/55 text-[#0B1324] hover:bg-[#0B1324] hover:text-white'
                      : 'border-white/22 bg-black/30 text-[#F5F0E6] hover:border-[#DFC58B] hover:text-[#DFC58B]'
                  }`}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsZoomed((z) => !z)}
                className={`flex h-7 items-center gap-1.5 whitespace-nowrap border px-2.5 text-[11px] font-medium transition-colors ${
                  isZoomed
                    ? isLight
                      ? 'border-[#0B1324] bg-[#0B1324] text-[#F5F0E6]'
                      : 'border-[#DFC58B] bg-[#DFC58B] text-[#050B18]'
                    : isLight
                      ? 'border-[#0B1324]/25 bg-white/55 text-[#0B1324] hover:bg-[#0B1324] hover:text-white'
                      : 'border-white/22 bg-black/30 text-[#F5F0E6] hover:border-[#DFC58B] hover:text-[#DFC58B]'
                }`}
              >
                {isZoomed ? (
                  <Minimize2 className="h-3 w-3" />
                ) : (
                  <Maximize2 className="h-3 w-3" />
                )}
                <span>{isZoomed ? '1.0× View' : 'Inspect Glass'}</span>
              </button>
              {SCROLL_CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => jumpToChapter(idx)}
                  aria-label={`Jump to stage ${ch.index}: ${ch.cardTitle}`}
                  className={`h-7 border px-2 text-[11px] tabular-nums transition-colors ${
                    idx === activeChapterIdx
                      ? isLight
                        ? 'border-[#0B1324] bg-[#0B1324] font-semibold text-[#F5F0E6]'
                        : 'border-[#F5F0E6] bg-[#F5F0E6] font-semibold text-[#050B18]'
                      : isLight
                        ? 'border-[#0B1324]/25 bg-white/45 text-[#0B1324]/85 hover:border-[#0B1324]'
                        : 'border-white/22 bg-black/28 text-white/80 hover:border-white/60'
                  }`}
                >
                  0{ch.index}
                </button>
              ))}
            </div>

            <div
              className={`flex items-center gap-3 text-xs font-medium tabular-nums ${
                isLight ? 'text-[#0B1324]' : 'text-[#F5F0E6]'
              }`}
            >
              <span className="hidden text-[11px] tracking-[0.14em] opacity-65 sm:inline">
                Drag to rotate 360°
              </span>
              <div
                className={`relative h-[2px] w-28 overflow-hidden sm:w-36 ${
                  isLight ? 'bg-[#0B1324]/20' : 'bg-white/22'
                }`}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${percent}%`,
                    backgroundColor: isLight ? '#0B1324' : '#DFC58B',
                  }}
                />
              </div>
              <span className="w-10 text-right font-mono">{percent}%</span>
            </div>
          </div>
        </div>

        {/* Gentle scroll hint before scrolling */}
        {percent < 4 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-28 z-20 hidden justify-center sm:flex">
            <div className="flex items-center gap-2 text-[11px] tracking-[0.2em] text-white/75">
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
              <span>Scroll or drag to inspect</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
