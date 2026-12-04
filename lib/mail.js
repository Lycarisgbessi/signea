// Envoi d'e-mails via l'API Brevo (plan gratuit : 300/jour).
// Sans BREVO_API_KEY, l'envoi est simplement ignoré (mode dégradé) :
// les PDF restent téléchargeables depuis le tableau de bord.

export async function sendMail({ to, subject, text, attachmentName, attachmentB64 }) {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from || !to) return { sent: false, reason: 'non configuré' };

  const body = {
    sender: { email: from, name: 'Signéa' },
    to: [{ email: to }],
    subject,
    textContent: text,
  };
  if (attachmentB64) {
    body.attachment = [{ name: attachmentName || 'document.pdf', content: attachmentB64 }];
  }

  try {
    const r = await fetch('https://api.brevo.com/api/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': key,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => '');
      console.error('Brevo:', r.status, detail.slice(0, 300));
      return { sent: false, reason: `HTTP ${r.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error('Brevo:', err);
    return { sent: false, reason: String(err) };
  }
}

export function estEmailValide(s) {
  return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}
