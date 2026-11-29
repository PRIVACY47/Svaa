import { useEffect, useRef } from 'react';
import type { Motion } from '../lib/store';

/**
 * Drifting, connected nodes behind the app. A 2D canvas, so it costs little.
 * Full motion animates at about 30fps; Calm and Off draw one still frame.
 */
export function Ambient({ level }: { level: Motion }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0, height = 0, frame = 0, last = 0;
    let colors: string[] = [];
    let nodes: { x: number; y: number; vx: number; vy: number; r: number; c: number; depth: number }[] = [];
    const mouse = { x: -999, y: -999 };

    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      colors = ['--a1', '--a2', '--a3', '--a4'].map((v) => style.getPropertyValue(v).trim());
    };
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 1.5);
      width = innerWidth;
      height = innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(70, Math.round((width * height) / 22000));
      nodes = Array.from({ length: count }, (_, i) => {
        const depth = 0.4 + Math.random() * 0.6;
        return { x: Math.random() * width, y: Math.random() * height, vx: (Math.random() - 0.5) * 0.35 * depth, vy: (Math.random() - 0.5) * 0.35 * depth, r: 1 + depth * 1.8, c: i % 4, depth };
      });
      draw();
    };
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 130) continue;
          ctx.globalAlpha = (1 - d / 130) * 0.22;
          ctx.strokeStyle = colors[a.c];
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        const near = Math.hypot(a.x - mouse.x, a.y - mouse.y) < 170;
        if (near) {
          ctx.globalAlpha = 0.4;
          ctx.strokeStyle = colors[a.c];
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        ctx.globalAlpha = near ? 0.9 : 0.25 + a.depth * 0.3;
        ctx.fillStyle = colors[a.c];
        ctx.beginPath(); ctx.arc(a.x, a.y, near ? a.r * 1.6 : a.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (time - last < 32 || document.hidden) return;
      last = time;
      for (const n of nodes) {
        n.x = (n.x + n.vx + width) % width;
        n.y = (n.y + n.vy + height) % height;
      }
      draw();
    };
    const move = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };

    readColors();
    resize();
    const theme = new MutationObserver(() => { readColors(); draw(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    addEventListener('resize', resize);
    if (level === 'full') {
      addEventListener('pointermove', move, { passive: true });
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      removeEventListener('resize', resize);
      removeEventListener('pointermove', move);
    };
  }, [level]);

  return <canvas ref={ref} className="ambient" aria-hidden="true" />;
}
