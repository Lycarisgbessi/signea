import { SITE } from '@/lib/config';

export const metadata = { title: `Confidentialité — ${SITE.nom}` };

export default function Confidentialite() {
  return (
    <div className="container">
    <div className="card" style={{ maxWidth: 720, margin: '30px auto' }}>
      <h2>Protection de tes données</h2>
      <p>
        {SITE.nom} collecte uniquement les informations nécessaires au fonctionnement du
        service&nbsp;: prénom, nom, e-mail (identifiant), numéro de téléphone et entreprise
        (facultatifs), ainsi que les documents que tu importes toi-même.
      </p>
      <h3>Ce que nous faisons de tes données</h3>
      <p>
        Elles servent à créer ton compte, générer tes liens de signature et t'envoyer
        les PDF signés. Elles ne sont <b>jamais vendues</b> ni transmises à des tiers
        à des fins commerciales.
      </p>
      <h3>Tes documents</h3>
      <p>
        Les PDF que tu importes sont accessibles uniquement via ton compte et le lien
        de signature que tu partages. Tu peux supprimer un document à tout moment
        depuis ton tableau de bord.
      </p>
      <h3>Les signataires</h3>
      <p>
        Un signataire n'a pas besoin de compte&nbsp;: il ne fournit que ce qu'il choisit
        de renseigner (nom et éventuel e-mail pour recevoir sa copie). Le nom tracé dans
        le cadre de signature reste sous son contrôle.
      </p>
      <h3>Suppression</h3>
      <p>
        Pour supprimer ton compte et l'ensemble de tes données, écris-nous à{' '}
        {SITE.emailContact} — traitement sous 72&nbsp;heures.
      </p>
      <p className="hint">
        La valeur juridique d'une signature électronique dessinée dépend de l'accord
        entre les parties. Pour les actes exigeant une signature certifiée, recours à
        un prestataire qualifié.
      </p>
    </div>
    </div>
  );
}
