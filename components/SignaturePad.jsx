'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

// Cadre de signature (dessin au doigt / souris).
// API exposée au parent via ref : clear(), hasInk(), png() -> dataURL
const SignaturePad = forwardRef(function SignaturePad(props, ref) {
  const canvasRef = useRef(null);
  const apiRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let drawing = false, last = null, ink = false, bbox = null;

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * canvas.width / r.width,
               y: (e.clientY - r.top) * canvas.height / r.height };
    };
    const style = () => {
      ctx.lineWidth = Math.max(2.2, canvas.width / 160);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1e3fa0';
    };
    const mark = (p) => {
      if (!bbox) bbox = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      else {
        bbox.x0 = Math.min(bbox.x0, p.x); bbox.y0 = Math.min(bbox.y0, p.y);
        bbox.x1 = Math.max(bbox.x1, p.x); bbox.y1 = Math.max(bbox.y1, p.y);
      }
    };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(300, Math.round(r.width * dpr));
      const h = Math.max(110, Math.round(r.height * dpr));
      const keep = ink ? canvas.toDataURL() : null;
      canvas.width = w; canvas.height = h;
      style(); ctx.clearRect(0, 0, w, h);
      if (keep) {
        const im = new Image();
        im.onload = () => ctx.drawImage(im, 0, 0, w, h);
        im.src = keep;
      }
    };

    const down = (e) => {
      e.preventDefault(); drawing = true;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      style(); last = pos(e); mark(last); ink = true;
      ctx.beginPath();
      ctx.arc(last.x, last.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    };
    const move = (e) => {
      if (!drawing) return;
      const p = pos(e); mark(p);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    };
    const up = () => { drawing = false; };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
      canvas.addEventListener(ev, up)
    );
    window.addEventListener('resize', resize);
    resize();

    apiRef.current = {
      clear: () => { ink = false; bbox = null; style(); ctx.clearRect(0, 0, canvas.width, canvas.height); },
      hasInk: () => ink,
      png: () => {
        const pad = 14, w = canvas.width, h = canvas.height;
        const x0 = Math.max(0, Math.floor(bbox.x0 - pad)), y0 = Math.max(0, Math.floor(bbox.y0 - pad));
        const x1 = Math.min(w, Math.ceil(bbox.x1 + pad)), y1 = Math.min(h, Math.ceil(bbox.y1 + pad));
        const cw = x1 - x0, ch = y1 - y0;
        const t = document.createElement('canvas');
        t.width = cw; t.height = ch;
        t.getContext('2d').drawImage(canvas, x0, y0, cw, ch, 0, 0, cw, ch);
        return t.toDataURL('image/png');
      },
    };

    return () => window.removeEventListener('resize', resize);
  }, []);

  useImperativeHandle(ref, () => ({
    clear: () => apiRef.current && apiRef.current.clear(),
    hasInk: () => apiRef.current ? apiRef.current.hasInk() : false,
    png: () => apiRef.current ? apiRef.current.png() : null,
  }));

  return (
    <div className="padbox">
      <canvas ref={canvasRef} aria-label="Zone de signature" />
      <div className="padbtns">
        <button type="button" onClick={() => apiRef.current && apiRef.current.clear()}>
          Effacer
        </button>
        <span className="hint">Signe ici avec le doigt ou la souris</span>
      </div>
    </div>
  );
});

export default SignaturePad;
