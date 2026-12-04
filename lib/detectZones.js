// Détection automatique des zones de signature dans un PDF
// (couche texte uniquement — les PDF scannés en image ne sont pas détectables
// sans OCR payant ; l'utilisateur place alors les zones au clic).

const MOTS_CLES = /(signature|visa\b|fait\s+à|nom\s+et\s+pr[ée]nom|pour\s+et\s+au\s+nom|sign[ée]\s*(?:par|le)?|date\s+et\s+signature)/i;
const LIGNE_POINTILLEE = /^[._\-–—•·~\s]{6,}$/;
const MAX_PROPOSITIONS = 12;

export async function detecterZones(bytes) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;

  const dims = [];
  const propositions = [];

  for (let p = 0; p < doc.numPages && propositions.length < MAX_PROPOSITIONS; p++) {
    const page = await doc.getPage(p + 1);
    const vp = page.getViewport({ scale: 1 });
    const W = vp.width, H = vp.height;
    dims[p] = { w: W, h: H };

    const tc = await page.getTextContent();
    const lignes = tc.items
      .filter((it) => it.str && it.str.trim())
      .map((it) => ({
        s: it.str.trim(),
        x: it.transform[4],           // points PDF, origine bas-gauche
        y: it.transform[5],           // baseline du texte
        w: it.width || 0,
      }));

    for (const l of lignes) {
      if (propositions.length >= MAX_PROPOSITIONS) break;
      const estLigne = LIGNE_POINTILLEE.test(l.s) && l.w > 40;
      const estMot = !estLigne && MOTS_CLES.test(l.s) && l.s.length < 60;
      if (!estLigne && !estMot) continue;

      const w = estLigne ? Math.min(200, l.w + 30) : 180;
      const h = 36;
      const cx = l.x + l.w / 2;
      const yBas = estLigne ? l.y - 2 : l.y - 4;   // la zone se pose sur la ligne / sous le texte
      const x = Math.min(Math.max(6, cx - w / 2), W - w - 6);
      const y = Math.min(Math.max(6, yBas), H - h - 6);

      // anti-doublon : même page, même hauteur, x qui se chevauchent
      const doublon = propositions.some(
        (z) => z.page === p &&
          Math.abs(z.y - y) < 26 &&
          Math.abs((z.x + z.w / 2) - (x + w / 2)) < Math.max(z.w, w) / 2
      );
      if (doublon) continue;

      // en-tête au-dessus (≤ 55 pt) → nom de signataire proposé
      const tete = lignes
        .filter((t) => t.y > l.y && t.y < l.y + 55 && t.s.length >= 3 && t.s.length <= 42 && !LIGNE_POINTILLEE.test(t.s))
        .sort((a, b) => a.y - b.y)[0];

      propositions.push({ page: p, x, y, w, h, label: tete ? tete.s.replace(/\s+/g, ' ').trim().slice(0, 30) : null });
    }
  }

  return { dims, propositions };
}
