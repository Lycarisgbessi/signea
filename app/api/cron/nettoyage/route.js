import { serviceClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

// GET /api/cron/nettoyage — appelé chaque nuit par Vercel Cron (vercel.json).
// Supprime les documents (fichiers + données) plus vieux que RETENTION_JOURS,
// pour que le stockage gratuit ne se sature jamais.
export async function GET(request) {
  try {
    const secret = process.env.CRON_SECRET;
    const auth = request.headers.get('authorization') || '';
    if (secret && auth !== `Bearer ${secret}`) {
      return Response.json({ ok: false, error: 'non autorisé' }, { status: 401 });
    }

    const jours = Math.max(7, Number(process.env.RETENTION_JOURS || 180));
    const limite = new Date(Date.now() - jours * 86400000).toISOString();
    const db = serviceClient();

    const { data: docs, error } = await db
      .from('documents')
      .select('id,owner_id,created_at')
      .lt('created_at', limite)
      .limit(500);
    if (error) throw error;
    if (!docs || docs.length === 0) {
      return Response.json({ ok: true, supprimes: 0, jours });
    }

    let supprimes = 0;
    for (const d of docs) {
      const dossier = `${d.owner_id}/${d.id}`;
      const { data: listed } = await db.storage.from('documents').list(dossier);
      if (listed && listed.length) {
        await db.storage.from('documents').remove(listed.map((f) => `${dossier}/${f.name}`));
      }
      // suppression de la ligne document → cascade sur signataires/zones/signatures
      const { error: errDel } = await db.from('documents').delete().eq('id', d.id);
      if (!errDel) supprimes++;
      else console.error('cron delete', d.id, errDel);
    }

    return Response.json({ ok: true, supprimes, jours, restes: (docs || []).length - supprimes });
  } catch (ex) {
    console.error('cron nettoyage:', ex);
    return Response.json({ ok: false, error: 'erreur serveur' }, { status: 500 });
  }
}
