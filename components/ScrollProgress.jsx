'use client';

import { useEffect, useState } from 'react';

// Barre de progression de lecture dorée
export default function ScrollProgress() {
  const [pc, setPc] = useState(0);

  useEffect(() => {
    function maj() {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setPc(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    }
    maj();
    window.addEventListener('scroll', maj, { passive: true });
    window.addEventListener('resize', maj);
    return () => { window.removeEventListener('scroll', maj); window.removeEventListener('resize', maj); };
  }, []);

  return <div className="scroll-progress" style={{ width: `${pc}%` }} aria-hidden="true" />;
}
