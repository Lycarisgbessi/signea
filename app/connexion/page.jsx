'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase-browser';

export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [occupe, setOccupe] = useState(false);

  async function soumettre(e) {
    e.preventDefault();
    setErr('');
    setOccupe(true);
    try {
      const { error } = await supabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      router.push('/tableau');
      router.refresh();
    } catch (ex) {
      setErr('E-mail ou mot de passe incorrect.');
    }
    setOccupe(false);
  }

  return (
    <div className="container">
    <div className="card ornate" style={{ maxWidth: 480, margin: '40px auto' }}>
      <h2>Connexion</h2>
      <form onSubmit={soumettre}>
        <label>E-mail</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label>Mot de passe</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <div className="err" style={{ display: err ? 'block' : 'none' }}>{err}</div>
        <p style={{ marginTop: 16 }}>
          <button className="btn" disabled={occupe}>{occupe ? 'Connexion…' : 'Se connecter'}</button>
        </p>
        <p className="hint">
          Pas encore de compte ? <a href="/inscription">Créer un compte gratuit</a>
        </p>
      </form>
      </div>
    </div>
  );
}
