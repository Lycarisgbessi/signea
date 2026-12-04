// Nettoyage des comptes/fichiers de test (service key)
const URL = process.env.SUPABASE_URL;
const SECRET = process.env.SERVICE_KEY;
const svc = { Authorization: `Bearer ${SECRET}`, apikey: SECRET, 'content-type': 'application/json' };

const users = await (await fetch(`${URL}/auth/v1/admin/users?per_page=50`, { headers: svc })).json();
const tests = users.users.filter((u) => u.email && u.email.includes('test.e2e'));

for (const u of tests) {
  const listed = await (await fetch(`${URL}/storage/v1/object/list/documents`, {
    method: 'POST', headers: svc, body: JSON.stringify({ prefix: u.id }),
  })).json();
  if (listed.length) {
    await fetch(`${URL}/storage/v1/object/documents`, {
      method: 'DELETE', headers: svc,
      body: JSON.stringify({ prefixes: listed.map((f) => `${u.id}/${f.name}`) }),
    });
  }
  console.log('storage nettoyé pour', u.email, `(${listed.length} fichiers)`);
  const d = await fetch(`${URL}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: svc });
  console.log('utilisateur', u.email, '→', d.status === 200 ? 'supprimé' : 'erreur ' + d.status);
}

const rest = await (await fetch(`${URL}/auth/v1/admin/users?per_page=50`, { headers: svc })).json();
console.log('utilisateurs restants :', rest.users.length);
