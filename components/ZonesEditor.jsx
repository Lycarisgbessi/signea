'use client';

import { useEffect, useRef, useState } from 'react';
import { couleurSignataire } from '@/lib/coords';

// Éditeur de zones de signature — interaction simplifiée :
//   · clic sur une page vide      → pose une zone pour le signataire sélectionné
//   · clic sur une zone existante → passe la zone au signataire suivant
//   · double-clic sur une zone    → supprime la zone
//   · double-clic sur un signataire → le retire (et ses zones)
// Rendu en DEUX phases : (A) analyse du PDF → comptage des pages,
// (B) dessin des canvases une fois tous les cadres montés.
// fields : [{id, sigId, page, xPct, yPct, wPct, hPct}]  (% de chaque page)
export default function ZonesEditor({ bytes, signataires, setSignataires, fields, setFields }) {
  const wrapsRef = useRef([]);
  const [dims1, setDims1] = useState([]);   // dimensions d'origine (points) — 1 entrée par page
  const [err, setErr] = useState('');
  const [actif, setActif] = useState(0);

  // Phase A : analyse du PDF (nombre de pages + dimensions), sans dessin
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
        const origine = [];
        for (let i = 0; i < doc.numPages; i++) {
          const vp = await (await doc.getPage(i + 1)).getViewport({ scale: 1 });
          origine[i] = { w: vp.width, h: vp.height };
        }
        if (!annule) setDims1(origine);
      } catch (ex) {
        if (!annule) setErr('Impossible de lire ce PDF : ' + (ex.message || ex));
      }
    })();
    return () => { annule = true; };
  }, [bytes]);

  // Phase B : dessin — exécuté APRÈS que dims1 ait monté tous les cadres de pages
  useEffect(() => {
    if (dims1.length === 0) return;
    let annule = false;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
        for (let i = 0; i < doc.numPages; i++) {
          const wrap = wrapsRef.current[i];
          const canvas = wrap?.querySelector('canvas');
          if (!canvas) continue;
          const page = await doc.getPage(i + 1);
          const vp1 = page.getViewport({ scale: 1 });
          const largeurCible = Math.min(760, wrap.clientWidth || 760);
          const vp = page.getViewport({ scale: largeurCible / vp1.width });
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        }
      } catch (ex) {
        if (!annule) setErr('Rendu des pages impossible : ' + (ex.message || ex));
      }
    })();
    return () => { annule = true; };
  }, [dims1, bytes]);

  function ajouterSignataire() {
    const label = nouveauNom.trim();
    if (!label) return;
    setSignataires((s) => [...s, { id: crypto.randomUUID(), label }]);
    setNouveauNom('');
    setAjoutOuvert(false);
  }
  function supprimerSignataire(idx) {
    if (signataires.length <= 1) { alert('Il faut au moins un signataire.'); return; }
    const id = signataires[idx].id;
    setSignataires((s) => s.filter((_, i) => i !== idx));
    setFields((f) => f.filter((z) => z.sigId !== id));
    setActif(0);
  }

  // clic sur page vide : zone de taille standard (180 × 36 pt) centrée sur le clic
  function cliquerPage(e, page) {
    if (!dims1[page]) return;
    const r = e.currentTarget.getBoundingClientRect();
    const xpct = (e.clientX - r.left) / r.width;
    const ypct = (e.clientY - r.top) / r.height;
    const wPct = Math.min(0.95, 180 / dims1[page].w);
    const hPct = Math.min(0.95, 36 / dims1[page].h);
    const xPct = Math.min(Math.max(0, xpct - wPct / 2), 1 - wPct);
    const yPct = Math.min(Math.max(0, ypct - hPct / 2), 1 - hPct);
    setFields((f) => [...f, {
      id: crypto.randomUUID(),
      sigId: signataires[actif].id,
      page, xPct, yPct, wPct, hPct,
    }]);
  }

  // clic sur zone : attribuer au signataire suivant
  function cyclerZone(zone) {
    if (signataires.length <= 1) return;
    setFields((all) => all.map((z) => {
      if (z.id !== zone.id) return z;
      const idx = signataires.findIndex((s) => s.id === z.sigId);
      const suivant = signataires[(idx + 1) % signataires.length];
      return { ...z, sigId: suivant.id };
    }));
  }

  const zonesDe = (i) => fields.filter((f) => f.page === i);

  return (
    <div>
      <div className="card">
        <h3>Signataires et zones</h3>
        <p className="hint">
          Sélectionne un signataire puis <b>clic</b> sur le document pour poser sa zone.
          <br />
          <b>Clic</b> sur une zone existante = changer de signataire ·{' '}
          <b>double-clic</b> = supprimer · <b>double-clic</b> sur un signataire = le retirer.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
          {signataires.map((s, i) => {
            const nb = fields.filter((f) => f.sigId === s.id).length;
            return (
              <span
                key={s.id}
                className={`chip ${i === actif ? 'active' : ''}`}
                style={{ borderColor: couleurSignataire(i) }}
                onClick={() => setActif(i)}
                onDoubleClick={() => supprimerSignataire(i)}
                title="Clic : sélectionner · double-clic : supprimer"
              >
                <b style={{ color: i === actif ? '#fff' : couleurSignataire(i) }}>●</b> {s.label}
                <small className="hint" style={{ color: i === actif ? '#ddd' : undefined }}> ({nb})</small>
              </span>
            );
          })}
          {ajoutOuvert ? (
            <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              <input
                value={nouveauNom}
                onChange={(e) => setNouveauNom(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') ajouterSignataire();
                  if (e.key === 'Escape') { setAjoutOuvert(false); setNouveauNom(''); }
                }}
                placeholder={`Ex : Signataire ${signataires.length + 1}`}
                style={{ width: 210, padding: '7px 12px', fontSize: '.85rem' }}
                autoFocus
              />
              <button type="button" className="btn btn-small" onClick={ajouterSignataire}>Ajouter</button>
            </span>
          ) : (
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setAjoutOuvert(true)}>
              + Ajouter un signataire
            </button>
          )}
        </div>
        <div className="err" style={{ display: err ? 'block' : 'none' }}>{err}</div>
      </div>

      {dims1.length === 0 && !err && (
        <p className="hint" style={{ textAlign: 'center' }}>Chargement des pages…</p>
      )}

      <div className="pages">
        {dims1.map((dim, i) => (
          <div key={i}>
            <span className="pagenum">Page {i + 1} / {dims1.length}</span>
            <div className="pageWrap" ref={(el) => (wrapsRef.current[i] = el)}>
              <canvas />
              <div className="overlay" onClick={(e) => cliquerPage(e, i)}>
                {zonesDe(i).map((f) => {
                  const idx = signataires.findIndex((s) => s.id === f.sigId);
                  return (
                    <div
                      key={f.id}
                      className="zone"
                      style={{
                        left: `${f.xPct * 100}%`, top: `${f.yPct * 100}%`,
                        width: `${f.wPct * 100}%`, height: `${f.hPct * 100}%`,
                        borderColor: couleurSignataire(idx),
                        background: couleurSignataire(idx) + '18',
                      }}
                      title="Clic : changer de signataire · double-clic : supprimer"
                      onClick={(e) => { e.stopPropagation(); cyclerZone(f); }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setFields((all) => all.filter((z) => z.id !== f.id));
                      }}
                    >
                      <span>{signataires[idx]?.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
