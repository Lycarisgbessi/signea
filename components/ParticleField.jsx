'use client';

import { useEffect, useRef } from 'react';

// Poussière d'or dérivante — canvas léger, pausé hors écran,
// désactivé si prefers-reduced-motion.
export default function ParticleField({ count = 80 }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    let raf = 0, visible = true, w = 0, h = 0, dpr = Math.min(2, window.devicePixelRatio || 1);

    const P = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(),
      r: Math.random() * 1.8 + 0.4,
      vx: (Math.random() - 0.5) * 0.00022,
      vy: -(Math.random() * 0.00035 + 0.00008),
      ph: Math.random() * Math.PI * 2,
      sp: Math.random() * 0.015 + 0.006,
    }));

    function resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of P) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
        const scintille = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.001 * p.sp + p.ph));
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245,215,107,${(0.25 + p.r / 4) * scintille})`;
        ctx.fill();
      }
    }
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);

    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [count]);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
