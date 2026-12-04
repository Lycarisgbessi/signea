// Palette de couleurs pour distinguer les signataires d'un document
export const COULEURS = ['#1e6fd9', '#c0392b', '#7d3c98', '#e67e22', '#16a085', '#8d7325'];

export function couleurSignataire(i) {
  return COULEURS[i % COULEURS.length];
}

// Convertit une zone (en % de la page affichée) en points PDF (origine bas-gauche)
export function pctVersPoints(zone, pageW, pageH) {
  return {
    page: zone.page,
    x: zone.xPct * pageW,
    y: (1 - zone.yPct - zone.hPct) * pageH,
    w: zone.wPct * pageW,
    h: zone.hPct * pageH,
  };
}

// Inverse : points PDF → % pour l'affichage superposé
export function pointsVersPct(field, pageW, pageH) {
  return {
    xPct: field.x / pageW,
    yPct: 1 - (field.y + field.h) / pageH,
    wPct: field.w / pageW,
    hPct: field.h / pageH,
  };
}

export function nouveauToken() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}
