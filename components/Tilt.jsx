'use client';

import { useRef } from 'react';

// Inclinaison 3D suivant la souris (max 7°) — retour élastique au repos
export default function Tilt({ children, max = 7, className = '', style }) {
  const ref = useRef(null);

  function move(e) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transition = 'transform .12s ease-out';
    el.style.transform =
      `perspective(1100px) rotateY(${(px * max * 2).toFixed(2)}deg) rotateX(${(-py * max * 2).toFixed(2)}deg)`;
  }
  function leave() {
    const el = ref.current;
    if (!el) return;
    el.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1)';
    el.style.transform = 'perspective(1100px) rotateY(0) rotateX(0)';
  }

  return (
    <div ref={ref} className={className} style={style} onMouseMove={move} onMouseLeave={leave}>
      {children}
    </div>
  );
}
