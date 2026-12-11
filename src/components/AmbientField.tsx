import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  tw: number;
  twSpeed: number;
  par: number;
};

type Streak = {
  x: number;
  y: number;
  angle: number;
  length: number;
  speed: number;
  life: number;
  maxLife: number;
  color: string;
};

type DustPoint = { x: number; y: number; vx: number; vy: number };

const STREAK_COLORS = ["101,224,255", "246,198,107", "141,124,255", "126,224,184"];
const SECTION_IDS = ["home", "about", "skills", "projects", "experience", "contact"];

// Aurora base colors + atmospheric tint per section (home, about, skills, projects, experience, contact)
const RIBBON_BASE = ["101,224,255", "141,124,255", "246,198,107"];
const ZONE_TINTS: [number, number, number][] = [
  [101, 224, 255],
  [141, 124, 255],
  [126, 224, 184],
  [101, 224, 255],
  [246, 198, 107],
  [246, 160, 120],
];

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function parseRgb(value: string): [number, number, number] {
  const parts = value.split(",").map(Number);
  return [parts[0], parts[1], parts[2]];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  amp: number,
  freq: number,
  phase: number,
  rgb: [number, number, number],
  alpha: number,
  thickness: number,
) {
  const color = `${rgb[0]},${rgb[1]},${rgb[2]}`;
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  gradient.addColorStop(0, `rgba(${color}, 0)`);
  gradient.addColorStop(0.5, `rgba(${color}, ${alpha})`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = gradient;

  const steps = 40;
  const yAt = (x: number) =>
    baseY +
    Math.sin(x * freq + phase) * amp +
    Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.35;

  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * width;
    if (i === 0) ctx.moveTo(x, yAt(x));
    else ctx.lineTo(x, yAt(x));
  }
  for (let i = steps; i >= 0; i -= 1) {
    const x = (i / steps) * width;
    ctx.lineTo(x, yAt(x) + thickness * (0.5 + 0.5 * Math.sin(x * freq * 0.6 + phase * 0.8)));
  }
  ctx.closePath();
  ctx.fill();
}

export default function AmbientField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reduced = prefersReducedMotion();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles: Particle[] = [];
    let streaks: Streak[] = [];
    let dust: DustPoint[] = [];
    let sectionTops: number[] = [];
    let pointer = { x: -9999, y: -9999 };
    let streakTimer = 2400;
    let time = 0;
    let frame = 0;
    let last = performance.now();
    let zoneVal = 0;
    let lastScroll = window.scrollY;

    function measureSections() {
      sectionTops = SECTION_IDS.map((id) => document.getElementById(id)?.offsetTop ?? 0);
    }

    function seed() {
      const count = Math.min(110, Math.max(42, Math.round((width * height) / 16000)));
      particles = Array.from({ length: count }, () => {
        const layer = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.4 + layer * 1.5,
          vx: (Math.random() - 0.5) * 5,
          vy: (4 + Math.random() * 12) * (0.4 + layer),
          alpha: 0.2 + Math.random() * 0.6,
          tw: Math.random() * Math.PI * 2,
          twSpeed: 0.6 + Math.random() * 1.8,
          par: 0.3 + layer * 0.7,
        };
      });
      dust = Array.from({ length: 12 }, () => ({ x: -9999, y: -9999, vx: 0, vy: 0 }));
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      measureSections();
      lastScroll = window.scrollY;
      if (reduced) {
        pointer = { x: width * 0.7, y: height * 0.35 };
        render(0);
      }
    }

    function currentTint(): [number, number, number] {
      if (!sectionTops.length) return ZONE_TINTS[0];
      const probe = window.scrollY + height * 0.45;
      let index = 0;
      for (let i = 0; i < sectionTops.length; i += 1) {
        if (sectionTops[i] <= probe) index = i;
      }
      zoneVal += (index - zoneVal) * 0.05;
      const zi = Math.max(0, Math.min(ZONE_TINTS.length - 1, Math.floor(zoneVal)));
      const zNext = Math.min(ZONE_TINTS.length - 1, zi + 1);
      return mixRgb(ZONE_TINTS[zi], ZONE_TINTS[zNext], zoneVal - zi);
    }

    function render(dt: number) {
      time += dt;
      const c = ctx!;
      c.clearRect(0, 0, width, height);

      // Scroll-linked depth parallax
      const scrollY = window.scrollY;
      const scrollDelta = scrollY - lastScroll;
      lastScroll = scrollY;

      const tint = currentTint();
      c.save();
      c.globalCompositeOperation = "lighter";

      // Aurora ribbons, tinted by the section zone
      drawRibbon(c, width, height * 0.24, height * 0.07, 0.0016, time * 0.00018, mixRgb(parseRgb(RIBBON_BASE[0]), tint, 0.5), 0.12, 170);
      drawRibbon(c, width, height * 0.7, height * 0.09, 0.0012, -time * 0.00014 + 2, mixRgb(parseRgb(RIBBON_BASE[1]), tint, 0.5), 0.11, 210);
      drawRibbon(c, width, height * 0.48, height * 0.05, 0.0021, time * 0.0001 + 4, mixRgb(parseRgb(RIBBON_BASE[2]), tint, 0.45), 0.05, 120);

      // Pointer light
      const px = pointer.x;
      const py = pointer.y;
      if (px > -1000 && px < width + 1000) {
        const glow = c.createRadialGradient(px, py, 0, px, py, 430);
        glow.addColorStop(0, "rgba(101,224,255,0.13)");
        glow.addColorStop(0.4, "rgba(141,124,255,0.06)");
        glow.addColorStop(1, "rgba(101,224,255,0)");
        c.fillStyle = glow;
        c.fillRect(px - 430, py - 430, 860, 860);
      }

      // Constellation connections between near particles
      const linkCount = Math.min(44, particles.length);
      c.lineWidth = 0.6;
      for (let i = 0; i < linkCount; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < linkCount; j += 1) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 18225) {
            const dist = Math.sqrt(distSq);
            const strength = (1 - dist / 135) * 0.16;
            c.strokeStyle = `rgba(160, 226, 255, ${strength.toFixed(3)})`;
            c.beginPath();
            c.moveTo(a.x, a.y);
            c.lineTo(b.x, b.y);
            c.stroke();
          }
        }
      }

      // Starfield with depth layers
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt - scrollDelta * p.par * 0.055;
        if (p.y > height + 4) {
          p.y = -4;
          p.x = Math.random() * width;
        }
        if (p.y < -4) p.y = height + 4;
        if (p.x > width + 4) p.x = -4;
        if (p.x < -4) p.x = width + 4;
        p.tw += p.twSpeed * dt;

        let alpha = p.alpha * (0.55 + 0.45 * Math.sin(p.tw));
        let radius = p.r;
        const dx = p.x - px;
        const dy = p.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist < 280) {
          const force = 1 - dist / 280;
          p.x += (dx / (dist || 1)) * force * 26 * dt;
          p.y += (dy / (dist || 1)) * force * 26 * dt;
          alpha = Math.min(1, alpha + force * 0.5);
          radius = p.r + force * 1.3;
        }

        c.fillStyle = `rgba(220,236,255,${alpha.toFixed(3)})`;
        c.beginPath();
        c.arc(p.x, p.y, radius, 0, Math.PI * 2);
        c.fill();
      }

      // Pointer dust trail
      if (px > -1000) {
        dust.forEach((point, index) => {
          const target = index === 0 ? pointer : dust[index - 1];
          point.vx += (target.x - point.x) * 0.09;
          point.vy += (target.y - point.y) * 0.09;
          point.vx *= 0.84;
          point.vy *= 0.84;
          point.x += point.vx * dt * 60;
          point.y += point.vy * dt * 60;
          const fade = 1 - index / dust.length;
          c.fillStyle = `rgba(101,224,255,${(0.4 * fade).toFixed(3)})`;
          c.beginPath();
          c.arc(point.x, point.y, 1.6 * fade + 0.4, 0, Math.PI * 2);
          c.fill();
        });
      }

      // Light streaks
      if (!reduced) {
        streakTimer -= dt * 1000;
        if (streakTimer <= 0 && streaks.length < 4) {
          streakTimer = 2400 + Math.random() * 3600;
          const fromLeft = Math.random() > 0.5;
          streaks.push({
            x: fromLeft ? -220 : width + 220,
            y: Math.random() * height * 0.7,
            angle: (fromLeft ? 1 : -1) * (0.12 + Math.random() * 0.22),
            length: 140 + Math.random() * 200,
            speed: 950 + Math.random() * 750,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.3,
            color: STREAK_COLORS[Math.floor(Math.random() * STREAK_COLORS.length)],
          });
        }

        for (let i = streaks.length - 1; i >= 0; i -= 1) {
          const s = streaks[i];
          s.life += dt;
          s.x += Math.cos(s.angle) * s.speed * dt * (s.x < width / 2 ? 1 : -1);
          s.y += Math.sin(s.angle) * s.speed * dt * 0.35;
          const progress = s.life / s.maxLife;
          if (progress >= 1) {
            streaks.splice(i, 1);
            continue;
          }
          const fade = Math.sin(progress * Math.PI);
          const tailX = s.x - Math.cos(s.angle) * s.length;
          const tailY = s.y - Math.sin(s.angle) * s.length * 0.35;
          const gradient = c.createLinearGradient(s.x, s.y, tailX, tailY);
          gradient.addColorStop(0, `rgba(${s.color},${(0.85 * fade).toFixed(3)})`);
          gradient.addColorStop(1, `rgba(${s.color},0)`);
          c.strokeStyle = gradient;
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(s.x, s.y);
          c.lineTo(tailX, tailY);
          c.stroke();
        }
      }

      c.restore();
    }

    function loop(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      render(dt);
      frame = window.requestAnimationFrame(loop);
    }

    function onPointerMove(event: PointerEvent) {
      pointer = { x: event.clientX, y: event.clientY };
    }

    function onPointerLeave() {
      pointer = { x: -9999, y: -9999 };
    }

    function onResize() {
      resize();
      window.setTimeout(measureSections, 250);
    }

    resize();
    const refreshTimer = window.setTimeout(measureSections, 600);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    if (!reduced) {
      last = performance.now();
      frame = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(refreshTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true" />;
}
