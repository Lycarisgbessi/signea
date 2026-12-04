'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase-browser';
import { nouveauToken, pctVersPoints } from '@/lib/coords';
import { detecterZones } from '@/lib/detectZones';
import ZonesEditor from '@/components/ZonesEditor';

// étapes : 1 import · 2 mode · 3 zones (auto/manuel) · 4 récap libre · 5 réussi
export default function NouveauDocument() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [etape, setEtape] = useState(1);
  const [err, setErr] = useState('');
  const [occupe, setOccupe] = useState(false);

  // étape 1
  const [fichier, setFichier] = useState(null);   // File
  const [bytes, setBytes] = useState(null);       // Uint8Array pristine
  const [titre, setTitre] = useState('');
  const [nbPages, setNbPages] = useState(0);

  // étape 2 : mode de marquage
  const [mode, setMode] = useState('auto');       // auto | manuel | libre

  // étape 3/4
  const [signataires, setSignataires] = useState([{ id: crypto.randomUUID(), label: 'Le Client' }]);
  const [fields, setFields] = useState([]);
  const [detecte, setDetecte] = useState(null);   // nb de zones détectées automatiquement
  const [token, setToken] = useState(null);
  const [docId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => {
      if (!data.session) { window.location.href = '/connexion'; return; }
      setUser(data.session.user);
    });
  }, []);

  // ── Étape 1 : import + analyse du PDF ──
  async function analyser() {
    setErr('');
    if (!fichier) { setErr('Choisis d\u2019abord un fichier PDF.'); return; }
    setOccupe(true);
    try {
      const buf = new Uint8Array(await fichier.arrayBuffer());
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: buf.slice() }).promise;
      setBytes(buf);
      setNbPages(doc.numPages);
      if (!titre.trim()) setTitre(fichier.name.replace(/\.pdf$/i, ''));
      setEtape(2);
    } catch (ex) {
      setErr('Ce fichier n\u2019est pas un PDF lisible : ' + (ex.message || ex));
    }
    setOccupe(false);
  }

  // ── Étape 3 (mode auto) : détection automatique des zones ──
  async function lancerDetection() {
    setErr(''); setOccupe(true);
    try {
      const { dims, propositions } = await detecterZones(bytes);
      if (propositions.length === 0) {
        setDetecte(0);
        setErr('');
      } else {
        const labels = propositions.map((z) => (z.label && z.label.length >= 2 ? z.label : null));
        const uniques = [...new Set(labels.filter(Boolean))].slice(0, 5);
        const liste = uniques.length
          ? uniques.map((l) => ({ id: crypto.randomUUID(), label: l }))
          : [{ id: crypto.randomUUID(), label: 'Le Signataire' }];
        const parLabel = Object.fromEntries(liste.map((s) => [s.label, s.id]));
        const zones = propositions.map((z) => {
          const lab = z.label && parLabel[z.label] ? z.label : null;
          const d = dims[z.page];
          return {
            id: crypto.randomUUID(),
            sigId: lab ? parLabel[lab] : liste[0].id,
            page: z.page,
            xPct: z.x / d.w,
            yPct: 1 - (z.y + z.h) / d.h,
            wPct: z.w / d.w,
            hPct: z.h / d.h,
          };
        });
        setSignataires(liste);
        setFields(zones);
        setDetecte(zones.length);
      }
    } catch (ex) {
      setErr('Détection impossible : ' + (ex.message || ex));
    }
    setOccupe(false);
  }

  useEffect(() => {
    if (etape === 3 && mode === 'auto' && detecte === null) lancerDetection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etape]);

  // ── Étape 4 : enregistrement (storage + base) ──
  async function enregistrer() {
    setErr('');
    if (mode !== 'libre') {
      if (fields.length === 0) { setErr('Pose au moins une zone de signature avant d\u2019enregistrer.'); return; }
      const sansZones = signataires.filter((s) => !fields.some((f) => f.sigId === s.id));
      if (sansZones.length) {
        setErr('Chaque signataire doit avoir au moins une zone : ' + sansZones.map((s) => s.label).join(', '));
        return;
      }
    }
    setOccupe(true);
    try {
      const t = nouveauToken();
      const chemin = `${user.id}/${docId}/original.pdf`;

      const { error: errUp } = await supabase().storage
        .from('documents')
        .upload(chemin, fichier, { contentType: 'application/pdf', upsert: true });
      if (errUp) throw errUp;

      const { error: errDoc } = await supabase().from('documents').insert({
        id: docId,
        owner_id: user.id,
        titre: titre.trim() || 'Document',
        storage_path: chemin,
        token: t,
        status: 'en_attente',
        mode: mode === 'libre' ? 'libre' : 'zones',
      });
      if (errDoc) throw errDoc;

      if (mode !== 'libre') {
        const { data: sigs, error: errSigs } = await supabase()
          .from('signataires')
          .insert(signataires.map((s) => ({ id: s.id, document_id: docId, label: s.label })))
          .select('id');
        if (errSigs) throw errSigs;

        const dims1 = await dimsOrigine();
        const lignes = fields.map((f) => {
          const pt = pctVersPoints(f, dims1[f.page].w, dims1[f.page].h);
          return { signataire_id: f.sigId, page: f.page, x: pt.x, y: pt.y, w: pt.w, h: pt.h };
        });
        const { error: errFields } = await supabase().from('fields').insert(lignes);
        if (errFields) throw errFields;
      }

      setToken(t);
      setEtape(5);
    } catch (ex) {
      setErr('Erreur à l\u2019enregistrement : ' + (ex.message || ex));
    }
    setOccupe(false);
  }

  async function dimsOrigine() {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
    const out = [];
    for (let i = 0; i < doc.numPages; i++) {
      const vp = await (await doc.getPage(i + 1)).getViewport({ scale: 1 });
      out[i] = { w: vp.width, h: vp.height };
    }
    return out;
  }

  const lien = token && typeof window !== 'undefined' ? `${window.location.origin}/s/${token}` : '';

  if (!user) return <p className="hint">Chargement…</p>;

  return (
    <div className="container">
      <h1 style={{ color: 'var(--accent)', fontSize: '1.4rem' }}>Nouveau document</h1>

      {etape === 1 && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h2>1 · Importe ton PDF</h2>
          <label>Fichier PDF</label>
          <input type="file" accept="application/pdf"
            onChange={(e) => setFichier(e.target.files[0] || null)} />
          <label>Titre du document</label>
          <input value={titre} onChange={(e) => setTitre(e.target.value)}
            placeholder="Ex : Contrat de prestation — Société X" />
          <div className="err" style={{ display: err ? 'block' : 'none' }}>{err}</div>
          <p style={{ marginTop: 14 }}>
            <button className="btn" onClick={analyser} disabled={occupe}>
              {occupe ? 'Analyse…' : 'Analyser le PDF'}
            </button>
          </p>
        </div>
      )}

      {etape === 2 && (
        <div className="card" style={{ maxWidth: 640 }}>
          <h2>2 · Où placer les signatures ?</h2>
          <p className="hint">« {titre} » · {nbPages} page{nbPages > 1 ? 's' : ''}</p>
          {[
            ['auto', '🔎 Détection automatique (recommandé)',
              'Le système repère les mentions « Signature », « Visa », les lignes pointillées… et pré-place les zones. Tu les vérifies et ajustes en quelques clics.'],
            ['manuel', '🖱️ Je place les zones moi-même',
              'Un simple clic sur le document suffit pour poser une zone de signature à l\u2019endroit cliqué.'],
            ['libre', '✨ Laisser les signataires choisir',
              'Tu ne marques rien : chaque signataire clique lui-même l\u2019endroit où il signe, directement depuis le lien. Zéro préparation.'],
          ].map(([v, titreOpt, desc]) => (
            <label key={v} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '12px 0', cursor: 'pointer' }}>
              <input type="radio" name="mode" value={v} checked={mode === v}
                onChange={() => setMode(v)} style={{ width: 'auto', marginTop: 4 }} />
              <span>
                <b>{titreOpt}</b>
                <br /><span className="hint">{desc}</span>
              </span>
            </label>
          ))}
          <p style={{ marginTop: 16 }}>
            <button className="btn btn-gold" onClick={() => setEtape(mode === 'libre' ? 4 : 3)}>
              Continuer
            </button>
          </p>
        </div>
      )}

      {etape === 3 && (
        <>
          <div className="card">
            {occupe ? (
              <p className="hint">🔎 Détection des zones de signature en cours…</p>
            ) : mode === 'auto' && detecte === 0 ? (
              <p>
                🔍 Aucune zone détectée automatiquement (PDF scanné en image&nbsp;?).
                Pose les zones par <b>clic</b> ci-dessous — c'est très rapide.
              </p>
            ) : mode === 'auto' ? (
              <p>
                ✅ <b>{detecte} zone(s) détectée(s) automatiquement.</b> Vérifie-les ci-dessous&nbsp;:
                double-clic pour supprimer une zone mal placée, clic pour la réattribuer,
                clic sur le document pour en ajouter.
              </p>
            ) : (
              <p className="hint">Clique sur le document pour poser une zone à l'endroit choisi.</p>
            )}
          </div>
          <ZonesEditor
            bytes={bytes}
            signataires={signataires}
            setSignataires={setSignataires}
            fields={fields}
            setFields={setFields}
          />
          <div className="card">
            <div className="err" style={{ display: err ? 'block' : 'none' }}>{err}</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" onClick={() => { setEtape(2); setDetecte(null); }}>← Retour</button>
              <button className="btn btn-gold" onClick={enregistrer} disabled={occupe}>
                {occupe ? 'Enregistrement…' : 'Enregistrer et créer le lien'}
              </button>
            </div>
          </div>
        </>
      )}

      {etape === 4 && mode === 'libre' && (
        <div className="card" style={{ maxWidth: 640 }}>
          <h2>✨ Mode libre — zéro préparation</h2>
          <p className="hint">
            Rien à marquer : chaque signataire ouvrira le lien, choisira son nom
            et cliquera directement sur le document à l'endroit où il doit signer.
          </p>
          <div className="err" style={{ display: err ? 'block' : 'none' }}>{err}</div>
          <p style={{ marginTop: 14 }}>
            <button className="btn btn-gold" onClick={enregistrer} disabled={occupe}>
              {occupe ? 'Enregistrement…' : 'Créer le lien de signature'}
            </button>
          </p>
        </div>
      )}

      {etape === 5 && (
        <div className="card" style={{ maxWidth: 640, margin: '30px auto', textAlign: 'center' }}>
          <h2>✅ Document prêt à être signé</h2>
          <p>Partage ce lien avec chaque signataire (WhatsApp, e-mail…) :</p>
          <div className="linkbox">
            <code>{lien}</code>
            <button className="btn btn-small" onClick={() => navigator.clipboard.writeText(lien)}>
              Copier
            </button>
          </div>
          <p style={{ marginTop: 16 }}>
            <button className="btn" onClick={() => router.push(`/tableau/${docId}`)}>
              Voir le suivi du document →
            </button>
          </p>
          <p className="hint">
            Les signatures apparaîtront automatiquement ici — tu téléchargeras
            le PDF signé directement depuis ton tableau de bord.
          </p>
        </div>
      )}
    </div>
  );
}
