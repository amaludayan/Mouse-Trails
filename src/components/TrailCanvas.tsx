import { useEffect, useRef } from 'react';
import { BackgroundMode, TrailConfig } from '../types/trail';
import { hslToRgb, lerpColor, rgba } from '../data/presets';

interface TrailPoint {
  x: number;
  y: number;
  age: number;
  life: number;
  hue: number;
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rgb: { r: number; g: number; b: number };
  shape: 'dot' | 'ring' | 'spark';
  grow?: number;
}

interface ClickRipple {
  x: number;
  y: number;
  age: number;
  life: number;
  maxRadius: number;
  rgb: { r: number; g: number; b: number };
}

interface TrailCanvasProps {
  config: TrailConfig;
  enabled: boolean;
  backgroundMode: BackgroundMode;
  clearSignal: number;
  onUserInteract?: () => void;
}

const MAX_PARTICLES = 420;
const MAX_RIPPLES = 16;

export function TrailCanvas({
  config,
  enabled,
  backgroundMode,
  clearSignal,
  onUserInteract,
}: TrailCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<TrailConfig>(config);
  const enabledRef = useRef<boolean>(enabled);
  const bgRef = useRef<BackgroundMode>(backgroundMode);
  const onInteractRef = useRef(onUserInteract);

  // Mutable animation state
  const stateRef = useRef({
    points: [] as TrailPoint[],
    particles: [] as Particle[],
    ripples: [] as ClickRipple[],
    targetX: 0,
    targetY: 0,
    smoothX: 0,
    smoothY: 0,
    lastEmitX: 0,
    lastEmitY: 0,
    hasPointer: false,
    userMoved: false,
    demoTime: 0,
    hue: 190,
    lastTimestamp: 0,
    dotAccum: 0,
    lastClickTime: 0,
    cursorVisible: false,
  });

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      stateRef.current.cursorVisible = false;
    }
  }, [enabled]);

  useEffect(() => {
    bgRef.current = backgroundMode;
  }, [backgroundMode]);

  useEffect(() => {
    onInteractRef.current = onUserInteract;
  }, [onUserInteract]);

  useEffect(() => {
    const s = stateRef.current;
    s.points = [];
    s.particles = [];
    s.ripples = [];
  }, [clearSignal]);

  // Apply cursor hiding when custom cursor tip mode is used and trail is enabled
  useEffect(() => {
    if (enabled && config.cursorTip !== 'system') {
      document.body.style.cursor = 'none';
    } else {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [enabled, config.cursorTip]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const pickColor = (cfg: TrailConfig, t: number, hue: number) => {
      if (cfg.rainbowMode) {
        return hslToRgb(hue, bgRef.current === 'light' ? 0.92 : 0.9, bgRef.current === 'light' ? 0.44 : 0.62);
      }
      return lerpColor(cfg.primaryColor, cfg.secondaryColor, t);
    };

    const spawnParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      cfg: TrailConfig,
      hue: number,
      shape: Particle['shape'],
      sizeScale = 1,
      lifeScale = 1,
      grow = 0
    ) => {
      const s = stateRef.current;
      if (s.particles.length >= MAX_PARTICLES) {
        s.particles.shift();
      }
      const mix = Math.random();
      s.particles.push({
        x,
        y,
        vx,
        vy,
        age: 0,
        life: cfg.fadeMs * (0.72 + Math.random() * 0.55) * lifeScale,
        size: Math.max(0.7, cfg.size * sizeScale * (0.65 + Math.random() * 0.6)),
        rgb: pickColor(cfg, mix, hue + (Math.random() - 0.5) * 28),
        shape,
        grow,
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      const s = stateRef.current;
      const firstMove = !s.userMoved;
      s.userMoved = true;
      s.targetX = e.clientX;
      s.targetY = e.clientY;
      s.cursorVisible = true;
      if (!s.hasPointer || firstMove) {
        s.smoothX = e.clientX;
        s.smoothY = e.clientY;
        s.lastEmitX = e.clientX;
        s.lastEmitY = e.clientY;
        s.hasPointer = true;
        if (firstMove) {
          s.points = [];
          onInteractRef.current?.();
        }
      }
    };

    const handlePointerLeave = () => {
      stateRef.current.cursorVisible = false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const cfg = configRef.current;
      if (!enabledRef.current || !cfg.clickBurst) return;
      const s = stateRef.current;
      const now = performance.now();
      if (now - s.lastClickTime < 65) return;
      s.lastClickTime = now;

      const x = e.clientX;
      const y = e.clientY;
      const rgb = pickColor(cfg, 0.25, s.hue);

      if (s.ripples.length >= MAX_RIPPLES) s.ripples.shift();
      s.ripples.push({
        x,
        y,
        age: 0,
        life: Math.max(260, cfg.fadeMs * 0.9),
        maxRadius: 20 + cfg.size * 6,
        rgb,
      });

      const sparkCount = Math.min(14, Math.max(5, Math.round(6 + cfg.density * 2)));
      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.45;
        const speed = 0.06 + Math.random() * 0.14 * (0.65 + cfg.spread * 0.55);
        spawnParticle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          cfg,
          s.hue + i * 8,
          cfg.style === 'prism' ? 'ring' : 'spark',
          0.72,
          0.85,
          cfg.style === 'prism' ? 0.02 : 0
        );
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    let rafId = 0;
    const render = (timestamp: number) => {
      const s = stateRef.current;
      const cfg = configRef.current;
      const isEnabled = enabledRef.current;
      const isLight = bgRef.current === 'light';

      if (!s.lastTimestamp) s.lastTimestamp = timestamp;
      const dt = Math.min(48, Math.max(4, timestamp - s.lastTimestamp));
      s.lastTimestamp = timestamp;

      // Advance rainbow hue smoothly
      s.hue = (s.hue + dt * 0.095) % 360;

      // Idle gentle figure-8 preview before user moves cursor so the studio shows the trail immediately
      if (!s.userMoved && isEnabled) {
        s.demoTime += dt * 0.00145;
        const stageCenterX = width > 1024 ? (width - 320) * 0.5 : width * 0.5;
        const stageCenterY = height * 0.48;
        const rx = Math.min(210, width * 0.22);
        const ry = Math.min(92, height * 0.14);
        const tx = stageCenterX + Math.sin(s.demoTime) * rx;
        const ty = stageCenterY + Math.sin(s.demoTime * 2) * ry;
        if (!s.hasPointer) {
          s.smoothX = tx;
          s.smoothY = ty;
          s.lastEmitX = tx;
          s.lastEmitY = ty;
          s.hasPointer = true;
        }
        s.targetX = tx;
        s.targetY = ty;
      }

      // Smooth cursor interpolation (frame-rate independent lerp)
      if (s.hasPointer) {
        const lerpRate = 1 - Math.pow(1 - cfg.smoothing, dt / 16.67);
        const prevX = s.smoothX;
        const prevY = s.smoothY;
        s.smoothX += (s.targetX - s.smoothX) * lerpRate;
        s.smoothY += (s.targetY - s.smoothY) * lerpRate;

        const dx = s.smoothX - prevX;
        const dy = s.smoothY - prevY;
        const dist = Math.hypot(dx, dy);
        const speed = dist / (dt / 16.67);

        if (isEnabled && dist > 0.35) {
          const pointLife = cfg.fadeMs * (0.65 + (cfg.trailLength / 40) * 0.55);
          s.points.push({
            x: s.smoothX,
            y: s.smoothY,
            age: 0,
            life: pointLife,
            hue: s.hue,
            speed: Math.min(2.6, speed / 14),
          });

          // Trim strictly to configured trailLength for a crisp compact trail
          while (s.points.length > cfg.trailLength) {
            s.points.shift();
          }

          // Particle emission based on style & density
          const emitDist = Math.hypot(s.smoothX - s.lastEmitX, s.smoothY - s.lastEmitY);
          const steps = Math.min(5, Math.floor((emitDist / 6) * Math.max(0.2, cfg.density * 0.55)));

          if (cfg.style === 'dots') {
            s.dotAccum += emitDist;
            const spacing = Math.max(7, cfg.size * 3.8 - cfg.density * 0.6);
            if (s.dotAccum >= spacing) {
              s.dotAccum = 0;
              spawnParticle(
                s.smoothX,
                s.smoothY,
                (Math.random() - 0.5) * 0.015 * cfg.spread,
                (Math.random() - 0.5) * 0.015 * cfg.spread,
                cfg,
                s.hue,
                'dot',
                0.95,
                0.9
              );
              s.lastEmitX = s.smoothX;
              s.lastEmitY = s.smoothY;
            }
          } else if (cfg.style === 'prism') {
            s.dotAccum += emitDist;
            const spacing = Math.max(12, 26 - cfg.density * 3);
            if (s.dotAccum >= spacing) {
              s.dotAccum = 0;
              spawnParticle(
                s.smoothX,
                s.smoothY,
                (Math.random() - 0.5) * 0.01 * cfg.spread,
                (Math.random() - 0.5) * 0.01 * cfg.spread,
                cfg,
                s.hue,
                'ring',
                1.25,
                1.0,
                0.032
              );
              s.lastEmitX = s.smoothX;
              s.lastEmitY = s.smoothY;
            }
          } else if (steps > 0 && cfg.density > 0) {
            for (let i = 0; i < steps; i++) {
              const frac = (i + 1) / (steps + 1);
              const px = s.lastEmitX + (s.smoothX - s.lastEmitX) * frac;
              const py = s.lastEmitY + (s.smoothY - s.lastEmitY) * frac;
              const spreadMag = (cfg.style === 'firefly' ? 0.048 : 0.032) * cfg.spread;
              const angle = Math.random() * Math.PI * 2;
              const drift = Math.random() * spreadMag;
              const lift = cfg.style === 'firefly' ? -0.018 * cfg.spread : 0;

              if (cfg.style === 'firefly') {
                spawnParticle(
                  px + (Math.random() - 0.5) * 6 * cfg.spread,
                  py + (Math.random() - 0.5) * 6 * cfg.spread,
                  Math.cos(angle) * drift,
                  Math.sin(angle) * drift + lift,
                  cfg,
                  s.hue,
                  'dot',
                  0.78,
                  1.15
                );
              } else if (cfg.style === 'comet') {
                spawnParticle(
                  px + (Math.random() - 0.5) * 2.5,
                  py + (Math.random() - 0.5) * 2.5,
                  Math.cos(angle) * drift * 0.6 - dx * 0.008,
                  Math.sin(angle) * drift * 0.6 - dy * 0.008,
                  cfg,
                  s.hue,
                  'dot',
                  0.52,
                  0.7
                );
              } else {
                // ribbon & plasma micro sparks
                if (Math.random() < 0.72) {
                  spawnParticle(
                    px + (Math.random() - 0.5) * 3.5,
                    py + (Math.random() - 0.5) * 3.5,
                    Math.cos(angle) * drift - dx * 0.01,
                    Math.sin(angle) * drift - dy * 0.01,
                    cfg,
                    s.hue,
                    'spark',
                    cfg.style === 'plasma' ? 0.62 : 0.5,
                    cfg.style === 'plasma' ? 0.88 : 0.72
                  );
                }
              }
            }
            s.lastEmitX = s.smoothX;
            s.lastEmitY = s.smoothY;
          }
        }
      }

      // Age & prune points
      for (let i = s.points.length - 1; i >= 0; i--) {
        const pt = s.points[i];
        pt.age += dt;
        if (pt.age >= pt.life) {
          s.points.splice(i, 1);
        }
      }

      // Age & update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          s.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const drag = Math.pow(0.955, dt / 16.67);
        p.vx *= drag;
        p.vy *= drag;
        if (p.grow) {
          p.size += p.grow * dt;
        }
      }

      // Age & prune click ripples
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        s.ripples[i].age += dt;
        if (s.ripples[i].age >= s.ripples[i].life) {
          s.ripples.splice(i, 1);
        }
      }

      // Clear canvas
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Draw ribbon / comet / plasma spline path
      if (
        (cfg.style === 'ribbon' || cfg.style === 'comet' || cfg.style === 'plasma') &&
        s.points.length >= 2
      ) {
        const len = s.points.length;

        const drawSplinePass = (
          widthMult: number,
          alphaMult: number,
          blurMult: number,
          whiteCore: boolean,
          offsetAmp = 0,
          phase = 0
        ) => {
          ctx.shadowBlur = blurMult > 0 ? cfg.glow * blurMult : 0;
          for (let i = 1; i < len; i++) {
            const p0 = s.points[i - 1];
            const p1 = s.points[i];
            const t = i / (len - 1); // 0 = tail, 1 = head
            const lifeFade = Math.max(0, 1 - p1.age / p1.life);
            const alpha = Math.pow(t, cfg.style === 'comet' ? 1.45 : 1.15) * lifeFade * alphaMult;
            if (alpha <= 0.01) continue;

            const velScale = cfg.velocityReactive ? 0.78 + Math.min(0.9, p1.speed * 0.45) : 1;
            const lw = Math.max(
              0.5,
              cfg.size * widthMult * Math.pow(t, 0.85) * velScale * (whiteCore ? 0.48 : 1)
            );

            const rgb = pickColor(cfg, 1 - t, p1.hue);
            if (whiteCore) {
              ctx.strokeStyle = isLight ? rgba(rgb, alpha * 0.95) : rgba({ r: 255, g: 255, b: 255 }, alpha * 0.88);
            } else {
              ctx.strokeStyle = rgba(rgb, alpha);
            }
            ctx.shadowColor = blurMult > 0 ? rgba(rgb, isLight ? 0.55 : 0.95) : 'transparent';
            ctx.lineWidth = lw;

            let ox0 = 0;
            let oy0 = 0;
            let ox1 = 0;
            let oy1 = 0;
            if (offsetAmp > 0) {
              const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
              const env = Math.sin(t * Math.PI);
              const w0 = Math.sin(timestamp * 0.012 + (i - 1) * 0.75 + phase) * offsetAmp * env;
              const w1 = Math.sin(timestamp * 0.012 + i * 0.75 + phase) * offsetAmp * env;
              ox0 = Math.cos(angle) * w0;
              oy0 = Math.sin(angle) * w0;
              ox1 = Math.cos(angle) * w1;
              oy1 = Math.sin(angle) * w1;
            }

            ctx.beginPath();
            ctx.moveTo(p0.x + ox0, p0.y + oy0);
            ctx.lineTo(p1.x + ox1, p1.y + oy1);
            ctx.stroke();
          }
        };

        if (cfg.style === 'plasma') {
          drawSplinePass(1.85, isLight ? 0.25 : 0.32, 1.35, false, 4.5, 0);
          drawSplinePass(1.15, isLight ? 0.68 : 0.78, 0.9, false, -4.5, Math.PI);
          drawSplinePass(0.9, isLight ? 0.75 : 0.9, 0.25, true, 0, 0);
        } else if (cfg.style === 'comet') {
          drawSplinePass(2.2, isLight ? 0.22 : 0.32, 1.4, false);
          drawSplinePass(1.0, isLight ? 0.85 : 0.95, 0.45, true);
          // Focused glowing head
          const head = s.points[len - 1];
          const headFade = Math.max(0, 1 - head.age / head.life);
          const headRgb = pickColor(cfg, 0, head.hue);
          const r = cfg.size * 1.45;
          ctx.shadowBlur = cfg.glow * 1.3;
          ctx.shadowColor = rgba(headRgb, 0.95);
          ctx.fillStyle = isLight ? rgba(headRgb, headFade) : rgba({ r: 255, g: 255, b: 255 }, headFade);
          ctx.beginPath();
          ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ribbon: crisp outer neon glow + razor-sharp bright inner filament
          drawSplinePass(2.05, isLight ? 0.24 : 0.35, 1.3, false);
          drawSplinePass(1.05, isLight ? 0.82 : 0.9, 0.6, false);
          drawSplinePass(0.85, isLight ? 0.7 : 0.92, 0.15, true);
        }
      }

      // Subtle guide echo for prism mode so the trail feels cohesive
      if (cfg.style === 'prism' && s.points.length >= 2 && cfg.size >= 1.5) {
        ctx.shadowBlur = cfg.glow * 0.6;
        for (let i = 1; i < s.points.length; i++) {
          const p0 = s.points[i - 1];
          const p1 = s.points[i];
          const t = i / (s.points.length - 1);
          const lifeFade = Math.max(0, 1 - p1.age / p1.life);
          const rgb = pickColor(cfg, 1 - t, p1.hue);
          ctx.strokeStyle = rgba(rgb, t * lifeFade * (isLight ? 0.25 : 0.28));
          ctx.shadowColor = rgba(rgb, 0.5);
          ctx.lineWidth = Math.max(0.8, cfg.size * 0.45 * t);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Draw particles
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        const progress = p.age / p.life;
        const alpha = Math.pow(1 - progress, 1.35);
        if (alpha <= 0.01) continue;

        ctx.shadowBlur = cfg.glow * (p.shape === 'ring' ? 0.65 : 0.85);
        ctx.shadowColor = rgba(p.rgb, isLight ? alpha * 0.5 : alpha);

        if (p.shape === 'ring') {
          ctx.strokeStyle = rgba(p.rgb, alpha * (isLight ? 0.75 : 0.85));
          ctx.lineWidth = Math.max(0.8, 1.6 * (1 - progress * 0.6));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const twinkle =
            cfg.style === 'firefly' ? 0.72 + 0.28 * Math.sin(timestamp * 0.02 + i * 2.1) : 1;
          const r = Math.max(0.5, p.size * (1 - progress * 0.55));
          ctx.fillStyle = rgba(p.rgb, alpha * twinkle);
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();

          if (!isLight && p.shape === 'dot' && r > 1.3) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = rgba({ r: 255, g: 255, b: 255 }, alpha * 0.65 * twinkle);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw click ripples
      for (let i = 0; i < s.ripples.length; i++) {
        const rp = s.ripples[i];
        const progress = rp.age / rp.life;
        const eased = 1 - Math.pow(1 - progress, 3);
        const alpha = (1 - progress) * (isLight ? 0.75 : 0.82);
        const radius = Math.max(1, rp.maxRadius * eased);

        ctx.shadowBlur = cfg.glow * 0.8;
        ctx.shadowColor = rgba(rp.rgb, alpha * 0.75);
        ctx.strokeStyle = rgba(rp.rgb, alpha);
        ctx.lineWidth = Math.max(0.75, 2.2 * (1 - progress));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw custom minimal cursor tip (only when trail enabled and user opted out of OS arrow)
      if (isEnabled && cfg.cursorTip !== 'system' && s.cursorVisible && s.userMoved) {
        const tipRgb = pickColor(cfg, 0, s.hue);
        ctx.shadowBlur = cfg.glow * 0.9;
        ctx.shadowColor = rgba(tipRgb, 0.9);

        if (cfg.cursorTip === 'dot') {
          ctx.fillStyle = isLight ? rgba(tipRgb, 0.95) : '#FFFFFF';
          ctx.beginPath();
          ctx.arc(s.targetX, s.targetY, Math.max(3.5, cfg.size * 1.1), 0, Math.PI * 2);
          ctx.fill();
        } else if (cfg.cursorTip === 'ring') {
          ctx.strokeStyle = isLight ? rgba(tipRgb, 0.95) : '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(s.targetX, s.targetY, Math.max(7, cfg.size * 2.2), 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = rgba(tipRgb, 1);
          ctx.beginPath();
          ctx.arc(s.targetX, s.targetY, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none select-none"
    />
  );
}
