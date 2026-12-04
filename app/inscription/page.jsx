'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase-browser';

export default function Inscription() {
  const router = useRouter();
  const [form, setForm] = useState({
    prenom: '', nom: '', telephone: '', entreprise: '', email: '', password: '',
  });
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [occupe, setOccupe] = useState(false);

  function maj(k) {
    return (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  }

  async function soumettre(e) {
    e.preventDefault();
    setErr('');
    if (!form.prenom || !form.nom || !form.email || form.password.length < 6) {
      setErr('Remplis le prénom, le nom, l\u2019e-mail, et un mot de passe d\u2019au moins 6 caractères.');
      return;
    }
    setOccupe(true);
    try {
      const { data, error } = await supabase().auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: { data: { prenom: form.prenom.trim(), nom: form.nom.trim() } },
      });
      if (error) throw error;

      if (data.session && data.user) {
        // Confirmation d'e-mail désactivée : profil immédiat (upsert : le
        // déclencheur SQL a peut-être déjà créé la ligne)
        await supabase().from('profiles').upsert({
          id: data.user.id,
          prenom: form.prenom.trim(),
          nom: form.nom.trim(),
          telephone: form.telephone.trim() || null,
          entreprise: form.entreprise.trim() || null,
        });
        router.push('/tableau');
        router.refresh();
      } else {
        // Confirmation d'e-mail activée : demander de confirmer
        setErr('');
        setInfo('Compte créé ! Consulte ta boîte e-mail pour confirmer, puis connecte-toi.');
        setTimeout(() => router.push('/connexion'), 2600);
      }
    } catch (ex) {
      setErr(ex.message || 'Erreur lors de la création du compte.');
    }
    setOccupe(false);
  }

  return (
    <div className="container">
    <div className="card ornate" style={{ maxWidth: 560, margin: '30px auto' }}>
      <h2>Créer un compte gratuit</h2>
      <p className="hint">Aucune carte bancaire. Ton e-mail sert d'identifiant.</p>
      <form onSubmit={soumettre}>
        <div className="row">
          <div>
            <label>Prénom *</label>
            <input value={form.prenom} onChange={maj('prenom')} required />
          </div>
          <div>
            <label>Nom *</label>
            <input value={form.nom} onChange={maj('nom')} required />
          </div>
        </div>
        <div className="row">
          <div>
            <label>Téléphone (WhatsApp)</label>
            <input value={form.telephone} onChange={maj('telephone')} placeholder="+224 6XX XX XX XX" />
          </div>
          <div>
            <label>Entreprise</label>
            <input value={form.entreprise} onChange={maj('entreprise')} />
          </div>
        </div>
        <label>E-mail *</label>
        <input type="email" value={form.email} onChange={maj('email')} required />
        <label>Mot de passe (6 caractères min.) *</label>
        <input type="password" value={form.password} onChange={maj('password')} required minLength={6} />
        <div className="err" style={{ display: err ? 'block' : 'none' }}>{err}</div>
        <div className="ok-msg" style={{ display: info ? 'block' : 'none' }}>{info}</div>
        <p style={{ marginTop: 16 }}>
          <button className="btn btn-gold" disabled={occupe}>
            {occupe ? 'Création…' : 'Créer mon compte'}
          </button>
        </p>
        <p className="hint">
          Déjà un compte ? <a href="/connexion">Se connecter</a> ·{' '}
          <a href="/confidentialite">Protection de tes données</a>
        </p>
      </form>
      </div>
    </div>
  );
}
