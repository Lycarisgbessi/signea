import { serviceClient } from '@/lib/supabase-server';
import SignClient from '@/components/SignClient';
import { SITE } from '@/lib/config';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  return { title: `Signature — ${SITE.nom}` };
}

export default async function PageSignature({ params }) {
  const { token } = params;
  let doc = null;
  try {
    const db = serviceClient();
    const res = await db
      .from('documents')
      .select('id,titre,created_at,mode,signataires(id,label,completed_at,fields(page,x,y,w,h))')
      .eq('token', token)
      .single();
    doc = res.data;
  } catch (ex) {
    console.error('page signature:', ex);
  }

  if (!doc) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center' }}>
        <h2>Lien invalide ou document supprimé</h2>
        <p className="hint">Demande un nouveau lien à l'expéditeur du document.</p>
      </div>
    );
  }

  const meta = {
    titre: doc.titre,
    mode: doc.mode === 'libre' ? 'libre' : 'zones',
    signataires: (doc.signataires || []).map((s) => ({
      id: s.id,
      label: s.label,
      completedAt: s.completed_at,
      fields: (s.fields || []).map((f) => ({
        page: f.page, x: f.x, y: f.y, w: f.w, h: f.h,
      })),
    })),
  };

  return (
    <div className="container">
      <SignClient token={token} meta={meta} />
    </div>
  );
}
