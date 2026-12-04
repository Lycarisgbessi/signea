'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase-browser';

function Statut({ status, signataires }) {
  const faits = (signataires || []).filter((s) => s.completed_at).length;
  const total = (signataires || []).length;
  const texte =
    status === 'complet' ? 'Signé' : status === 'partiel' ? `${faits}/${total} signature${total > 1 ? 's' : ''}` : 'En attente';
  return <span className={`statut ${status}`}>{texte}</span>;
}

export default function Tableau() {
  const [session, setSession] = useState(null);
  const [docs, setDocs] = useState(null);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => {
      if (!data.session) {
        window.location.href = '/connexion';
        return;
      }
      setSession(data.session);
      setPret(true);
    });
  }, []);

  useEffect(() => {
    if (!session) return;
    charger();
    // actualisation automatique : les signatures arrivent ici en direct
    const id = setInterval(charger, 15000);
    return () => clearInterval(id);
  }, [session]);

  async function charger() {
    const { data, error } = await supabase()
      .from('documents')
      .select('id,titre,token,status,created_at,signataires(id,label,completed_at)')
      .order('created_at', { ascending: false });
    if (error) console.error(error);
    setDocs(data || []);
  }

  if (!pret) return <p className="hint">Chargement…</p>;

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '14px 0' }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--accent)' }}>Mes documents</h1>
        <Link className="btn btn-gold" href="/tableau/nouveau">+ Nouveau document</Link>
      </div>

      {docs === null ? (
        <p className="hint">Chargement…</p>
      ) : docs.length === 0 ? (
        <div className="card">
          <h2>Aucun document pour l'instant</h2>
          <p className="hint">
            Clique sur « Nouveau document », importe un PDF, marque les zones de signature
            et partage le lien généré.
          </p>
        </div>
      ) : (
        <div className="card">
          <table className="doclist">
            <thead>
              <tr>
                <th>Document</th>
                <th>Signatures</th>
                <th>Créé le</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id}>
                  <td>{d.titre}</td>
                  <td><Statut status={d.status} signataires={d.signataires} /></td>
                  <td className="hint">{new Date(d.created_at).toLocaleDateString('fr-FR')}</td>
                  <td><Link href={`/tableau/${d.id}`}>Ouvrir →</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
