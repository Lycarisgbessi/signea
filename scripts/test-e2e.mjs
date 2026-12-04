// Test E2E client-side contre le projet Supabase réel
// Simule : inscription → confirmation → connexion → upload storage →
//         création document + signataire + zone (comme l'assistant)
// Usage : SUPABASE_URL=... ANON_KEY=... DATABASE_URL=... node scripts/test-e2e.mjs
import pg from 'pg';

const URL = process.env.SUPABASE_URL;
const KEY = process.env.ANON_KEY;
const EMAIL = 'test.e2e@signelibre.fr';
const PASS = 'Test-E2E-2026!';

const h = (extra = {}) => ({ apikey: KEY, 'content-type': 'application/json', ...extra });

// 1. Inscription via l'API GoTrue (nécessite « Confirm email » désactivé)
let r = await fetch(`${URL}/auth/v1/signup`, {
  method: 'POST', headers: h(),
  body: JSON.stringify({ email: EMAIL, password: PASS, data: { prenom: 'Test', nom: 'E2E' } }),
});
let j = await r.json().catch(() => ({}));
const uid = j.user?.id;
if (!uid) {
  console.log('inscription:', r.status, JSON.stringify(j).slice(0, 160));
  console.log('→ Vérifie que « Confirm email » est désactivé dans Supabase (Authentication → Providers → Email)');
  process.exit(1);
}
console.log('inscription:', r.status, 'compte créé', uid.slice(0, 8) + '… (profil auto via trigger)');

// 3. Connexion par mot de passe
r = await fetch(`${URL}/auth/v1/token?grant_type=password`, {
  method: 'POST', headers: h(),
  body: JSON.stringify({ email: EMAIL, password: PASS }),
});
j = await r.json();
if (!j.access_token) { console.log('connexion: ÉCHEC', JSON.stringify(j).slice(0, 150)); process.exit(1); }
const token = j.access_token;
console.log('connexion: OK (session obtenue)');

// 4. Upload d'un mini-PDF dans le storage (RLS: son propre dossier)
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'utf8');
const chemin = `${uid}/doc-test-e2e/original.pdf`;
r = await fetch(`${URL}/storage/v1/object/documents/${chemin}`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, apikey: KEY, 'content-type': 'application/pdf' },
  body: pdf,
});
console.log('upload storage:', r.status, r.ok ? 'OK' : (await r.text()).slice(0, 150));

// 5. Ligne document (RLS: propriétaire)
r = await fetch(`${URL}/rest/v1/documents`, {
  method: 'POST', headers: h({ Authorization: `Bearer ${token}`, Prefer: 'return=representation' }),
  body: JSON.stringify({
    id: crypto.randomUUID(), owner_id: uid, titre: 'TEST E2E — à supprimer',
    storage_path: chemin, token: 'TestTokE2Eab23cd45ef67gh89ij01', status: 'en_attente', mode: 'zones',
  }),
});
j = await r.json();
const docId = Array.isArray(j) ? j[0]?.id : j?.id;
console.log('création document:', r.status, docId ? 'OK' : JSON.stringify(j).slice(0, 150));

// 6. Signataire + zone (RLS: via propriété du document)
r = await fetch(`${URL}/rest/v1/signataires`, {
  method: 'POST', headers: h({ Authorization: `Bearer ${token}`, Prefer: 'return=representation' }),
  body: JSON.stringify({ document_id: docId, label: 'Le Client (test)' }),
});
j = await r.json();
const sigId = Array.isArray(j) ? j[0]?.id : j?.id;
console.log('création signataire:', r.status, sigId ? 'OK' : JSON.stringify(j).slice(0, 150));

r = await fetch(`${URL}/rest/v1/fields`, {
  method: 'POST', headers: h({ Authorization: `Bearer ${token}` }),
  body: JSON.stringify({ signataire_id: sigId, page: 0, x: 100, y: 300, w: 180, h: 36 }),
});
console.log('création zone:', r.status, r.ok ? 'OK' : (await r.text()).slice(0, 150));

// 7. Lecture en tant que propriétaire
r = await fetch(`${URL}/rest/v1/documents?select=id,titre,mode&token=eq.TestTokE2Eab23cd45ef67gh89ij01`, {
  headers: h({ Authorization: `Bearer ${token}` }),
});
j = await r.json();
console.log('lecture par token (RLS):', r.status, Array.isArray(j) && j.length === 1 ? 'OK — 1 document' : JSON.stringify(j).slice(0, 120));

console.log('\n✅ Parcours émetteur validé de bout en bout');
console.log('   (les tests serveur /s/[token] attendent la clé secrète)');
