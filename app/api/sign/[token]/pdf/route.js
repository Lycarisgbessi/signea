import { serviceClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

// GET /api/sign/[token]/pdf — diffuse le PDF original aux signataires du lien
export async function GET(request, { params }) {
  try {
    const db = serviceClient();
    const { data: doc } = await db
      .from('documents')
      .select('id,titre,storage_path')
      .eq('token', params.token)
      .single();

    if (!doc) return new Response('Document introuvable', { status: 404 });

    const { data: fichier, error } = await db.storage
      .from('documents')
      .download(doc.storage_path);
    if (error || !fichier) return new Response('Fichier introuvable', { status: 404 });

    const octets = Buffer.from(await fichier.arrayBuffer());
    const nom = (doc.titre || 'document').replace(/[^\w\-À-ÿ ]+/g, '').trim() || 'document';
    return new Response(octets, {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="${encodeURIComponent(nom)}.pdf"`,
        'cache-control': 'no-store',
      },
    });
  } catch (ex) {
    console.error('pdf route:', ex);
    return new Response('Erreur serveur', { status: 500 });
  }
}
