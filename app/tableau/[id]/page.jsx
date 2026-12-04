'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase-browser';

export default function DocumentDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [doc, setDoc] = useState(null);
  const [lien, setLien] = useState('');
  const [copie, setCopie] = useState(false);

  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => {
      if (!data.session) { window.location.href = '/connexion'; return; }
      charger();
    });
    // actualisation automatique toutes les 12 s : les signatures apparaissent en direct
    const tick = setInterval(() => { charger(); }, 12000);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function charger() {
    const { data, error } = await supabase()
      .from('documents')
      .select(`id,titre,token,status,storage_path,created_at,
               signataires(id,label,completed_at,
                 signatures(signer_name,signer_email,storage_path,created_at),
                 fields(page,x,y,w,h))`)
      .eq('id', id)
      .single();
    if (error || !data) { setDoc(null); return; }
    setDoc(data);
    setLien(`${window.location.origin}/s/${data.token}`);
  }

  async function telecharger(chemin, nom) {
    const { data } = await supabase().storage.from('documents').createSignedUrl(chemin, 600);
    if (data?.signedUrl) {
      const a = document.createElement('a');
      a.href = data.signedUrl; a.download = nom; a.target = '_blank'; a.click();
    }
  }

  async function supprimer() {
    if (!confirm('Supprimer définitivement ce document et ses fichiers ?')) return;
    // fichiers du storage (meilleur effort)
    const prefixe = doc.storage_path.split('/').slice(0, 2).join('/');
    const { data: listed } = await supabase().storage.from('documents').list(prefixe);
    if (listed?.length) {
      await supabase().storage.from('documents').remove(
        listed.map((f) => `${prefixe}/${f.name}`)
      );
    }
    await supabase().from('documents').delete().eq('id', id);
    router.push('/tableau');
  }

  if (doc === null) return <p className="hint">Chargement…</p>;

  const dernier = (sigs) => {
    const toutes = sigs.flatMap((s) => s.signatures || []);
    return toutes.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0] || null;
  };
  const derniereSign = dernier(doc.signataires || []);

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--accent)' }}>{doc.titre}</h1>
        <span className={`statut ${doc.status}`}>
          {doc.status === 'complet' ? 'Signé' : doc.status === 'partiel' ? 'En cours' : 'En attente'}
        </span>
      </div>

      <div className="card">
        <h2>Lien de signature à partager</h2>
        <div className="linkbox">
          <code>{lien}</code>
          <button className="btn btn-small" onClick={() => { navigator.clipboard.writeText(lien); setCopie(true); setTimeout(() => setCopie(false), 1500); }}>
            {copie ? '✓ Copié' : 'Copier'}
          </button>
          <a className="btn btn-small btn-ghost" href={lien} target="_blank" rel="noopener">Ouvrir</a>
          <button className="btn btn-small btn-ghost" onClick={charger}>🔄 Actualiser</button>
        </div>
        <p className="hint">
          Envoie ce lien à chaque signataire (WhatsApp, e-mail…). Chacun choisit son nom
          et signe ses zones. Les signatures <b>apparaissent ici automatiquement</b>
          {' '}(actualisation toutes les 12 secondes) et tu télécharges le PDF signé ci-dessous.
        </p>
      </div>

      <div className="card">
        <h2>Signataires <span className="hint">(mise à jour en direct)</span></h2>
        {(doc.signataires || []).map((s) => (
          <p key={s.id} style={{ margin: '6px 0' }}>
            <b>{s.label}</b>{' '}
            {s.completed_at ? (
              <span className="statut complet">
                ✓ signé par {s.signatures?.[0]?.signer_name || '—'} le{' '}
                {new Date(s.completed_at).toLocaleString('fr-FR')}
              </span>
            ) : (
              <span className="statut en_attente">en attente</span>
            )}
          </p>
        ))}
      </div>

      <div className="card">
        <h2>Fichiers</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-ghost btn-small"
            onClick={() => telecharger(doc.storage_path, doc.titre + '.pdf')}>
            ⬇ PDF original
          </button>
          {derniereSign && (
            <button className="btn btn-gold btn-small"
              onClick={() => telecharger(derniereSign.storage_path, doc.titre + '_signe.pdf')}>
              ⬇ PDF signé (dernier état)
            </button>
          )}
        </div>
        <p className="hint" style={{ marginTop: 10 }}>
          Le PDF signé se met à jour ici à chaque signature — pas besoin d'attendre
          un e-mail ni un envoi WhatsApp.
        </p>
      </div>

      <p>
        <button className="btn btn-ghost btn-small" onClick={supprimer}>🗑 Supprimer ce document</button>
      </p>
    </div>
  );
}
