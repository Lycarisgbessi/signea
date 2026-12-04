'use client';

import { useEffect, useRef, useState } from 'react';
import SignaturePad from '@/components/SignaturePad';
import { couleurSignataire, pointsVersPct } from '@/lib/coords';

const LARG_ZONE = 180;  // points PDF — taille standard d'une zone en mode libre
const HAUT_ZONE = 36;

export default function SignClient({ token, meta }) {
  const libre = meta.mode === 'libre';

  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [pageDims, setPageDims] = useState([]);   // [page] = {w, h} en points (scale 1)
  const [rendu, setRendu] = useState(false);
  const [occupe, setOccupe] = useState(false);

  // état local des signataires (mis à jour après signature)
  const [signataires, setSignataires] = useState(meta.signataires);
  const restants = signataires.filter((s) => !s.completedAt);

  // formulaire de signature
  const [choisi, setChoisi] = useState(null);     // id du signataire qui signe
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [spot, setSpot] = useState(null);         // mode libre : {page, xPct, yPct}
  const [methode, setMethode] = useState('dessin'); // dessin | image
  const [importPng, setImportPng] = useState(null); // dataURL détourée
  const [importEnCours, setImportEnCours] = useState(false);
  const padRef = useRef(null);
  const pristineRef = useRef(null);               // octets PDF intacts pour pdf-lib

  const complet = signataires.every((s) => s.completedAt);

  // Chargement du PDF (dimensions pour le positionnement des zones)
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const r = await fetch(`/api/sign/${token}/pdf`);
        if (!r.ok) throw new Error('document introuvable');
        const buf = new Uint8Array(await r.arrayBuffer());
        pristineRef.current = buf;

        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: buf.slice() }).promise;
        const dims = [];
        for (let i = 0; i < doc.numPages; i++) {
          const vp = await (await doc.getPage(i + 1)).getViewport({ scale: 1 });
          dims[i] = { w: vp.width, h: vp.height };
        }
        if (!annule) setPageDims(dims);
      } catch (ex) {
        if (!annule) setErr('Impossible d\u2019afficher le document : ' + (ex.message || ex));
      }
      if (!annule) setRendu(true);
    })();
    return () => { annule = true; };
  }, [token]);

  // Rendu visuel des pages
  useEffect(() => {
    if (pageDims.length === 0) return;
    let annule = false;
    (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: pristineRef.current.slice() }).promise;
      for (let i = 0; i < doc.numPages; i++) {
        const wrap = document.getElementById(`pageWrap-${i}`);
        if (!wrap) continue;
        const page = await doc.getPage(i + 1);
        const cible = Math.min(760, wrap.clientWidth || 760);
        const vp = page.getViewport({ scale: cible / pageDims[i].w });
        const canvas = wrap.querySelector('canvas');
        canvas.width = vp.width; canvas.height = vp.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      }
      if (!annule) setRendu(true);
    })();
    return () => { annule = true; };
  }, [pageDims]);

  function u8VersB64(u8) {
    const morceaux = [];
    for (let i = 0; i < u8.length; i += 0x8000)
      morceaux.push(String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + 0x8000, u8.length))));
    return btoa(morceaux.join(''));
  }

  // Rend le fond blanc transparent (signature/cachet photo ou scan)
  async function detourer(dataUrl) {
    const img = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = dataUrl;
    });
    const ech = Math.min(1, 1000 / (img.width || 1));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * ech));
    c.height = Math.max(1, Math.round(img.height * ech));
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const px = data.data;
    let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      let a = Math.min(255, (255 - Math.min(r, g, b)) * 1.35);
      if (a < 12) a = 0; else if (a > 220) a = 255;
      px[i + 3] = a;
      if (a > 0) {
        const x = (i / 4) % c.width, y = Math.floor(i / 4 / c.width);
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    ctx.putImageData(data, 0, 0);
    if (maxX < 0) return c.toDataURL('image/png');
    const c2 = document.createElement('canvas');
    c2.width = maxX - minX + 1; c2.height = maxY - minY + 1;
    c2.getContext('2d').drawImage(c, minX, minY, c2.width, c2.height, 0, 0, c2.width, c2.height);
    return c2.toDataURL('image/png');
  }

  async function importerImage(e) {
    const fichier = e.target.files[0];
    if (!fichier) return;
    setErr('');
    setImportEnCours(true);
    try {
      const lecture = new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = rej;
        fr.readAsDataURL(fichier);
      });
      setImportPng(await detourer(await lecture));
    } catch (ex) {
      setErr('Import impossible : ' + (ex.message || ex));
    }
    setImportEnCours(false);
    e.target.value = '';
  }

  // Mode libre : le signataire clique l'endroit de sa signature
  function cliquerPage(e, page) {
    if (!libre || !choisi || occupe) return;
    const r = e.currentTarget.getBoundingClientRect();
    const xPct = Math.min(Math.max(0, (e.clientX - r.left) / r.width), 1);
    const yPct = Math.min(Math.max(0, (e.clientY - r.top) / r.height), 1);
    setSpot({ page, xPct, yPct });
    setErr('');
  }

  // Rectangle (points PDF) de la zone libre choisie
  function rectLibre() {
    if (!spot || !pageDims[spot.page]) return null;
    const d = pageDims[spot.page];
    const w = Math.min(LARG_ZONE, d.w - 12), h = Math.min(HAUT_ZONE, d.h - 12);
    return {
      page: spot.page,
      x: Math.min(Math.max(6, spot.xPct * d.w - w / 2), d.w - w - 6),
      y: Math.min(Math.max(6, (1 - spot.yPct) * d.h - h / 2), d.h - h - 6),
      w, h,
    };
  }

  async function signer() {
    setErr('');
    const sig = signataires.find((s) => s.id === choisi);
    if (!sig) { setErr('Choisis qui tu es dans la liste des signataires.'); return; }
    if (!nom.trim()) { setErr('Indique ton nom et prénom.'); return; }
    if (libre && !spot) { setErr('Clique sur le document à l\u2019endroit où tu dois signer.'); return; }
    if (!libre && sig.fields.length === 0) { setErr('Aucune zone n\u2019est associée à ton nom.'); return; }
    const imageDessinee = padRef.current && padRef.current.hasInk() ? padRef.current.png() : null;
    if (methode === 'image' && !importPng) {
      setErr('Importe ton image de signature (ou passe en mode dessin).');
      return;
    }
    if (methode === 'dessin' && !imageDessinee) {
      setErr('Veuillez d\u2019abord signer dans le cadre.');
      return;
    }
    setOccupe(true);
    setMsg('Préparation du PDF signé…');
    try {
      const PNGDataURI = methode === 'image' ? importPng : imageDessinee;
      const PDFDocument = (await import('pdf-lib')).PDFDocument;
      const pdfDoc = await PDFDocument.load(pristineRef.current.slice());
      const img = await pdfDoc.embedPng(PNGDataURI);

      const emplacements = libre
        ? [rectLibre()]
        : sig.fields;
      for (const f of emplacements) {
        const page = pdfDoc.getPage(f.page);
        const echelle = Math.min(f.w / img.width, f.h / img.height);
        const w = img.width * echelle, h = img.height * echelle;
        page.drawImage(img, {
          x: f.x + (f.w - w) / 2,
          y: f.y + (f.h - h) / 2,
          width: w, height: h,
        });
      }

      const out = await pdfDoc.save();
      setMsg('Transmission…');

      const r = await fetch(`/api/sign/${token}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          signataireId: sig.id,
          nom: nom.trim(),
          email: email.trim() || null,
          b64: u8VersB64(out),
        }),
      });
      const rep = await r.json();
      if (!r.ok || !rep.ok) throw new Error(rep.error || 'transmission refusée');

      // copie de secours : téléchargement immédiat chez le signataire
      const blob = new Blob([out], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (meta.titre || 'document') + '_signe.pdf';
      a.click();
      URL.revokeObjectURL(url);

      setSignataires((liste) =>
        liste.map((s) => (s.id === sig.id ? { ...s, completedAt: new Date().toISOString() } : s))
      );
      setChoisi(null);
      setSpot(null);
      setMsg('✅ Signature enregistrée ! Ta copie du PDF signé se télécharge automatiquement.'
        + ' L\u2019émetteur la voit immédiatement dans son tableau de bord.');
    } catch (ex) {
      setErr('Erreur : ' + (ex.message || ex));
      setMsg('');
    }
    setOccupe(false);
  }

  function zonesDe(sig) {
    return sig.fields.map((f) => ({
      ...f,
      pct: pointsVersPct(f, pageDims[f.page]?.w || 1, pageDims[f.page]?.h || 1),
    }));
  }

  const libreR = libre && spot ? (f => (f ? { ...pointsVersPct(f, pageDims[f.page].w, pageDims[f.page].h), page: f.page } : null))(rectLibre()) : null;

  return (
    <>
      <div className="card" style={{ textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '1.3rem', color: 'var(--accent)' }}>{meta.titre}</h1>
        <p className="hint">
          {complet
            ? 'Toutes les signatures sont apposées. Merci !'
            : restants.length === signataires.length
              ? libre
                ? 'Lis le document, choisis ton nom, clique à l\u2019endroit de ta signature, puis signe.'
                : 'Lis le document, choisis ton nom et signe la zone prévue.'
              : `${signataires.length - restants.length} signature(s) sur ${signataires.length} déjà apposée(s).`}
        </p>
      </div>

      {!complet && rendu && (
        <div className="card">
          <h3>1 · Qui signe ?</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {signataires.map((s, i) => (
              <span
                key={s.id}
                className={`chip ${s.completedAt ? 'done' : choisi === s.id ? 'active' : ''}`}
                style={{ borderColor: couleurSignataire(i) }}
                onClick={() => !s.completedAt && setChoisi(s.id)}
              >
                <b style={{ color: s.completedAt ? undefined : couleurSignataire(i) }}>●</b> {s.label}
              </span>
            ))}
          </div>

          {choisi && (
            <>
              <h3 style={{ marginTop: 14 }}>2 · Ton identité</h3>
              <div className="row">
                <div>
                  <label>Nom et prénom *</label>
                  <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex : Amara Camara" />
                </div>
                <div>
                  <label>E-mail (facultatif, conservé en archive)</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>

              <h3 style={{ marginTop: 14 }}>3 · Ta signature</h3>
              {libre && (
                <p className="hint" style={{ margin: '4px 0 8px' }}>
                  {spot
                    ? '📍 Emplacement choisi (tu peux recliquer ailleurs pour le déplacer). Signe maintenant.'
                    : '👆 Clique d\u2019abord sur le document, à l\u2019endroit où tu dois signer.'}
                </p>
              )}
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <span className={`chip ${methode === 'dessin' ? 'active' : ''}`}
                  onClick={() => setMethode('dessin')}>✍️ Dessiner</span>
                <span className={`chip ${methode === 'image' ? 'active' : ''}`}
                  onClick={() => setMethode('image')}>🖼️ Importer une image</span>
              </div>

              {methode === 'dessin' ? (
                <SignaturePad ref={padRef} />
              ) : (
                <div className="card" style={{ margin: 0 }}>
                  <label style={{ marginTop: 0 }}>Image de signature et/ou cachet (PNG ou JPG)</label>
                  <input type="file" accept="image/png,image/jpeg" onChange={importerImage} />
                  <p className="hint" style={{ marginTop: 8 }}>
                    Photo ou scan de ta signature sur papier blanc — le fond blanc sera
                    automatiquement rendu transparent, et l'image sera posée exactement
                    {libre ? ' à l\u2019endroit que tu auras cliqué.' : ' dans ta zone de signature.'}
                  </p>
                  {importEnCours && <p className="hint">Traitement de l'image…</p>}
                  {importPng && (
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 8 }}>
                      <span className="hint">Aperçu :</span>
                      <img src={importPng} alt="aperçu signature"
                        style={{ maxHeight: 70, maxWidth: 220, objectFit: 'contain',
                                background: 'repeating-conic-gradient(#eee 0% 25%, #fff 0% 50%) 50% / 12px 12px',
                                border: '1px solid var(--line)', borderRadius: 6 }} />
                      <button type="button" className="btn btn-ghost btn-small"
                        onClick={() => setImportPng(null)}>
                        Retirer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <div className="err" style={{ display: err ? 'block' : 'none' }}>{err}</div>
          {msg && <div className="ok-msg">{msg}</div>}
          {choisi && (!libre || spot) && (
            <p style={{ marginTop: 12 }}>
              <button className="btn btn-gold" onClick={signer} disabled={occupe}>
                {occupe ? 'Traitement…' : 'Signer et valider'}
              </button>
            </p>
          )}
        </div>
      )}

      <div className="pages">
        {pageDims.map((d, i) => (
          <div key={i}>
            <span className="pagenum">Page {i + 1} / {pageDims.length}</span>
            <div
              className="pageWrap"
              id={`pageWrap-${i}`}
              style={libre && choisi ? { cursor: 'copy' } : undefined}
            >
              <canvas />
              <div className="overlay" onClick={(e) => cliquerPage(e, i)}>
                {!libre && signataires.map((s, idx) =>
                  zonesDe(s).filter((z) => z.page === i).map((z, j) => (
                    <div
                      key={s.id + '-' + j}
                      className={`zone ${s.completedAt ? 'signed' : ''}`}
                      style={{
                        left: `${z.pct.xPct * 100}%`, top: `${z.pct.yPct * 100}%`,
                        width: `${z.pct.wPct * 100}%`, height: `${z.pct.hPct * 100}%`,
                        borderColor: couleurSignataire(idx),
                        background: s.completedAt ? 'transparent' : couleurSignataire(idx) + '14',
                        cursor: 'default',
                      }}
                    >
                      {!s.completedAt && <span>{s.label}</span>}
                    </div>
                  ))
                )}
                {libreR && libreR.page === i && (
                  <div
                    className="zone"
                    style={{
                      left: `${libreR.xPct * 100}%`, top: `${libreR.yPct * 100}%`,
                      width: `${libreR.wPct * 100}%`, height: `${libreR.hPct * 100}%`,
                      borderColor: couleurSignataire(signataires.findIndex((s) => s.id === choisi)),
                      background: couleurSignataire(signataires.findIndex((s) => s.id === choisi)) + '22',
                    }}
                  >
                    <span>Ta signature ici</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {!rendu && <p className="hint">Chargement du document…</p>}
    </>
  );
}
