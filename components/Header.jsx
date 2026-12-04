'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase-browser';
import { SITE } from '@/lib/config';

function Mark({ size = 31 }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="mk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5d76b" />
          <stop offset=".5" stopColor="#d4af37" />
          <stop offset="1" stopColor="#8a6d1f" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0a0908" />
      <rect x=".5" y=".5" width="63" height="63" rx="15.5" fill="none" stroke="rgba(245,215,107,.5)" />
      <path d="M10 44 C 18 20, 26 38, 33 30 S 44 20, 48 30 S 52 36, 55 30"
        stroke="url(#mk)" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <circle cx="55" cy="30" r="2.6" fill="url(#mk)" />
    </svg>
  );
}

export default function Header() {
  const pathname = usePathname();
  const [session, setSession] = useState(null);
  const [pret, setPret] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => {
      setSession(data.session);
      setPret(true);
    });
    const { data: sub } = supabase().auth.onAuthStateChange((_e, s) => setSession(s));
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { sub.subscription.unsubscribe(); window.removeEventListener('scroll', onScroll); };
  }, []);

  // transparent seulement sur l'accueil, tant qu'on n'a pas défilé (héros noir)
  const transparent = pathname === '/' && !scrolled;

  async function deconnexion() {
    await supabase().auth.signOut();
  }

  return (
    <header className={`topbar ${transparent ? '' : 'scrolled'}`}>
      <Link href="/" className="brand">
        <Mark />
        {SITE.nom}
      </Link>
      <nav>
        {pret && session ? (
          <>
            <Link href="/tableau">Mes documents</Link>
            <Link href="/tableau/nouveau" className="btn btn-gold btn-small">
              Nouveau document
            </Link>
            <button className="btn btn-ghost btn-small" onClick={deconnexion}>
              Déconnexion
            </button>
          </>
        ) : (
          <>
            <Link href="/connexion">Connexion</Link>
            <Link href="/inscription" className="btn btn-gold btn-small">
              Créer un compte
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
