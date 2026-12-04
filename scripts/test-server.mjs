// Test E2E serveur : simule le cycle complet d'une signature via les routes
// de l'application, en local, contre le projet Supabase réel.
//   1. création d'un document avec le vrai PDF SOGIP + zone réelle
//   2. GET /s/<token>/pdf        → le PDF original est diffusé
//   3. POST /s/<token>           → PDF signé (pdf-lib + vraie signature PNG)
//   4. vérifications base + storage
//   5. GET /api/cron/nettoyage   → purge (attendu : 0 suppression)
import { readFileSync } from 'node:fs';

const URL = process.env.SUPABASE_URL;
const PUB = process.env.ANON_KEY;
const SECRET = process.env.SERVICE_KEY;
const CRON = process.env.CRON_SECRET || 'cron-sg-7Kd93mQ2xW8pL5nT';
const BASE = `http://localhost:${process.env.APP_PORT || 3800}`;

const EMAIL = 'test.e2e@signelibre.fr';
const PASS = 'Test-E2E-2026!';
const TOKEN_DOC = 'E2Ereel7aKb2mXw9Qp4Tz8Vc5Nb';

// session du compte test
let r = await fetch(`${URL}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: { apikey: PUB, 'content-type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, password: PASS }),
});
const sess = await r.json();
if (!sess.access_token) { console.log('connexion ÉCHEC', JSON.stringify(sess).slice(0, 120)); process.exit(1); }
const uid = sess.user.id;
const bearer = { Authorization: `Bearer ${sess.access_token}`, apikey: PUB };
console.log('1 · session émetteur OK');

// nettoyage d'un éventuel run précédent (service key)
const svc = { Authorization: `Bearer ${SECRET}`, apikey: SECRET, 'content-type': 'application/json' };
r = await fetch(`${URL}/rest/v1/documents?select=id,storage_path&token=eq.${TOKEN_DOC}`, { headers: svc });
const ancien = (await r.json())[0];
if (ancien) {
  const dossier = ancien.storage_path.split('/').slice(0, 2).join('/');
  const listed = await (await fetch(`${URL}/storage/v1/object/list/documents`, {
    method: 'POST', headers: svc, body: JSON.stringify({ prefix: dossier }),
  })).json();
  if (listed.length) {
    await fetch(`${URL}/storage/v1/object/documents`, {
      method: 'DELETE', headers: svc,
      body: JSON.stringify({ prefixes: listed.map((f) => `${dossier}/${f.name}`) }),
    });
  }
  await fetch(`${URL}/rest/v1/documents?id=eq.${ancien.id}`, { method: 'DELETE', headers: svc });
  console.log('0 · nettoyage du run précédent : OK');
}

// document avec le vrai PDF + vraie coordonnée client (page 7 du contrat)
const pdfBytes = readFileSync('C:\\Users\\GBESSI\\Downloads\\sign\\Autorisation_transfert_SOGIP_GROUP_complete.pdf');
const docId = crypto.randomUUID();
const chemin = `${uid}/${docId}/original.pdf`;
r = await fetch(`${URL}/storage/v1/object/documents/${chemin}`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${sess.access_token}`, apikey: PUB, 'content-type': 'application/pdf', 'x-upsert': 'true' },
  body: pdfBytes,
});
console.log('2 · upload PDF réel :', r.status, r.ok ? 'OK' : (await r.text()).slice(0, 120));

r = await fetch(`${URL}/rest/v1/documents`, {
  method: 'POST',
  headers: { ...bearer, 'content-type': 'application/json', Prefer: 'return=representation' },
  body: JSON.stringify({
    id: docId, owner_id: uid, titre: 'TEST SERVEUR — contrat SOGIP',
    storage_path: chemin, token: TOKEN_DOC, status: 'en_attente', mode: 'zones',
  }),
});
const doc = (await r.json())[0];
console.log('3 · document créé   :', r.status, doc?.id ? 'OK' : '?');

r = await fetch(`${URL}/rest/v1/signataires`, {
  method: 'POST',
  headers: { ...bearer, 'content-type': 'application/json', Prefer: 'return=representation' },
  body: JSON.stringify({ document_id: docId, label: 'Le Client (test serveur)' }),
});
const sig = (await r.json())[0];
r = await fetch(`${URL}/rest/v1/fields`, {
  method: 'POST',
  headers: { ...bearer, 'content-type': 'application/json' },
  body: JSON.stringify({ signataire_id: sig.id, page: 6, x: 62, y: 278.99, w: 235.64, h: 34 }),
});
console.log('4 · signataire+zone : OK');

// ── via les ROUTES DE L'APPLICATION ──
r = await fetch(`${BASE}/api/sign/${TOKEN_DOC}/pdf`);
const octets = Buffer.from(await r.arrayBuffer());
console.log('5 · GET /s/<token>/pdf :', r.status, r.headers.get('content-type'), octets.length, 'octets');

// signature : pdf-lib + la vraie signature détourée (comme le ferait le navigateur)
const { PDFDocument } = await import('pdf-lib');
const pdfDoc = await PDFDocument.load(octets);
const img = await pdfDoc.embedPng(readFileSync('C:\\Users\\GBESSI\\Downloads\\sign_build\\signature_clean.png'));
const page = pdfDoc.getPage(6);
const echelle = Math.min(235.64 / img.width, 34 / img.height);
const w = img.width * echelle, h = img.height * echelle;
page.drawImage(img, { x: 62 + (235.64 - w) / 2, y: 278.99 + 5 + (34 - h) / 2, width: w, height: h });
const signe = await pdfDoc.save();
console.log('6 · signature simulée (pdf-lib + vraie signature) : OK');

r = await fetch(`${BASE}/api/sign/${TOKEN_DOC}`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    signataireId: sig.id, nom: 'Amara Camara (test)', email: null,
    b64: Buffer.from(signe).toString('base64'),
  }),
});
const rep = await r.json();
console.log('7 · POST /s/<token> :', r.status, JSON.stringify(rep));

// vérifications
r = await fetch(`${URL}/rest/v1/documents?select=status&id=eq.${docId}`, {
  headers: { Authorization: `Bearer ${SECRET}`, apikey: SECRET },
});
const statut = (await r.json())[0]?.status;
console.log('8 · statut document :', statut);

r = await fetch(`${URL}/storage/v1/object/list/documents`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${SECRET}`, apikey: SECRET, 'content-type': 'application/json' },
  body: JSON.stringify({ prefix: `${uid}/${docId}` }),
});
const fichiers = (await r.json()).map((f) => f.name);
console.log('9 · fichiers storage :', fichiers.join(', '));

r = await fetch(`${URL}/rest/v1/signatures?select=signer_name,signer_email&signataire_id=eq.${sig.id}`, {
  headers: { Authorization: `Bearer ${SECRET}`, apikey: SECRET },
});
console.log('10 · enregistrement signature :', JSON.stringify(await r.json()));

r = await fetch(`${BASE}/api/cron/nettoyage`, { headers: { Authorization: `Bearer ${CRON}` } });
console.log('11 · purge nocturne :', r.status, JSON.stringify(await r.json()));

// erreur attendue : mauvais token
r = await fetch(`${BASE}/s/token-inexistant-xyz`);
console.log('12 · mauvais token  :', r.status, (await r.text()).includes('Lien invalide') ? 'message poli OK' : '?');
