import { serviceClient } from '@/lib/supabase-server';
import { sendMail, estEmailValide } from '@/lib/mail';

export const dynamic = 'force-dynamic';

const TAILLE_MAX = 20 * 1024 * 1024; // 20 Mo

// POST /api/sign/[token] — réception du PDF signé par un signataire
// body JSON : { signataireId, nom, email?, b64 }
export async function POST(request, { params }) {
  try {
    return await traiter(request, params);
  } catch (ex) {
    console.error('sign route:', ex);
    return Response.json({ ok: false, error: 'erreur serveur' }, { status: 500 });
  }
}

async function traiter(request, params) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'corps invalide' }, { status: 400 });
  }

  const { signataireId, nom, email, b64 } = body || {};
  if (!signataireId || !nom || !b64) {
    return Response.json({ ok: false, error: 'paramètres manquants' }, { status: 400 });
  }
  if (b64.length > TAILLE_MAX) {
    return Response.json({ ok: false, error: 'fichier trop volumineux' }, { status: 413 });
  }

  const db = serviceClient();

  // 1. Document via le token
  const { data: doc } = await db
    .from('documents')
    .select('id,owner_id,titre,token,status')
    .eq('token', params.token)
    .single();
  if (!doc) return Response.json({ ok: false, error: 'lien invalide' }, { status: 404 });

  // 2. Le signataire appartient bien à ce document et n'a pas déjà signé
  const { data: sig } = await db
    .from('signataires')
    .select('id,label,completed_at')
    .eq('id', signataireId)
    .eq('document_id', doc.id)
    .single();
  if (!sig) return Response.json({ ok: false, error: 'signataire invalide' }, { status: 400 });
  if (sig.completed_at) {
    return Response.json({ ok: false, error: 'déjà signé (rafraîchis la page)' }, { status: 409 });
  }

  // 3. Enregistrement du PDF signé
  const octets = Buffer.from(b64, 'base64');
  const chemin = `${doc.owner_id}/${doc.id}/signe_${Date.now()}.pdf`;
  const { error: errUp } = await db.storage
    .from('documents')
    .upload(chemin, octets, { contentType: 'application/pdf', upsert: false });
  if (errUp) {
    console.error('upload signé:', errUp);
    return Response.json({ ok: false, error: 'enregistrement impossible' }, { status: 500 });
  }

  const { error: errSig } = await db.from('signatures').insert({
    signataire_id: sig.id,
    signer_name: String(nom).slice(0, 120),
    signer_email: estEmailValide(email) ? email : null,
    storage_path: chemin,
  });
  const { error: errCompl } = await db
    .from('signataires')
    .update({ completed_at: new Date().toISOString() })
    .eq('id', sig.id);
  if (errSig || errCompl) console.error('signature/completion:', errSig, errCompl);

  // 4. Statut du document
  const { data: tous } = await db
    .from('signataires')
    .select('id,completed_at')
    .eq('document_id', doc.id);
  const restants = (tous || []).filter((s) => !s.completed_at).length;
  const nouveauStatut = restants === 0 ? 'complet' : restants === (tous || []).length ? 'en_attente' : 'partiel';
  await db.from('documents').update({ status: nouveauStatut }).eq('id', doc.id);

  // 5. Notification unique — uniquement à la complétion du document,
  //    sans pièce jointe (le PDF est téléchargeable depuis le tableau de bord).
  //    Sans configuration Brevo : aucun e-mail, tout reste dans l'interface.
  if (restants === 0) {
    const { data: profil } = await db
      .from('profiles')
      .select('email,prenom,nom')
      .eq('id', doc.owner_id)
      .single();

    const appUrl = (process.env.APP_URL || '').replace(/\/$/, '');
    await sendMail({
      to: profil?.email,
      subject: `✅ Document signé complet — ${doc.titre}`,
      text:
        `Bonjour ${profil ? profil.prenom || profil.nom : ''},\n\n` +
        `Toutes les signatures de « ${doc.titre} » sont apposées.\n` +
        `Dernier signataire : ${sig.label} — ${nom}\n\n` +
        `Télécharge le PDF signé depuis ton tableau de bord :\n` +
        `${appUrl || ''}/tableau/${doc.id}`,
    });
  }

  return Response.json({
    ok: true,
    status: nouveauStatut,
    restants,
  });
}
