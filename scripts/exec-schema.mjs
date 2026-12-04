// Exécute supabase/schema.sql contre la base (usage unique, administration)
// DATABASE_URL via variable d'environnement
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sql = readFileSync(join(root, 'supabase', 'schema.sql'), 'utf8');

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  await client.query(sql);
  console.log('✅ Schéma exécuté');
} catch (err) {
  console.error('❌ Erreur SQL:', err.message);
  process.exitCode = 1;
}

// Vérifications
const tables = await client.query(
  `select table_name from information_schema.tables
   where table_schema='public' order by 1`
);
console.log('tables:', tables.rows.map((r) => r.table_name).join(', '));

const bucket = await client.query(`select id from storage.buckets where id='documents'`);
console.log('bucket documents:', bucket.rows.length ? 'OK' : 'ABSENT');

const policies = await client.query(
  `select count(*)::int as n from pg_policies where schemaname='public'`
);
console.log('policies RLS:', policies.rows[0].n);

const trig = await client.query(
  `select count(*)::int as n from information_schema.triggers where trigger_name='on_auth_user_created'`
);
console.log('trigger profil:', trig.rows[0].n ? 'OK' : 'ABSENT');

await client.end();
