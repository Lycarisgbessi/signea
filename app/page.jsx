import Link from 'next/link';
import Reveal from '@/components/Reveal';
import { SITE } from '@/lib/config';

// Paraphe doré qui se trace au chargement
function Flourish() {
  return (
    <svg className="flourish" viewBox="0 0 430 90" fill="none" aria-hidden="true">
      <path
        d="M14 66 C 46 12, 84 78, 122 52 S 188 14, 224 54 S 286 88, 324 48 S 376 22, 406 52"
        stroke="url(#fl)"
        strokeWidth="3.4"
        strokeLinecap="round"
        pathLength="1"
      />
      <path
        d="M330 70 C 348 70, 366 66, 384 66"
        stroke="#c9a94b"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="1 7"
        pathLength="1"
        opacity=".8"
      />
      <circle cx="406" cy="52" r="3.4" fill="url(#fl)" />
      <defs>
        <linearGradient id="fl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a6d1f" />
          <stop offset=".45" stopColor="#d9b954" />
          <stop offset="1" stopColor="#8a6d1f" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const ETAPES = [
  ['Créez votre compte', 'Prénom, nom, entreprise, téléphone. Aucune carte bancaire, aucun frais — jamais.'],
  ['Importez votre contrat', 'Signéa détecte automatiquement les zones de signature. Vous n\u2019avez plus qu\u2019à valider.'],
  ['Partagez le lien', 'Chaque signataire signe en quelques secondes et télécharge sa copie. Vous suivez tout en direct.'],
];

const FEATURES = [
  ['✦', 'Détection automatique des zones', 'Les emplacements « Signature », « Visa », les lignes pointillées : repérés pour vous.'],
  ['✦', 'Multi-signataires libres', 'Chacun sa zone, dans n\u2019importe quel ordre, sans compte pour les signataires.'],
  ['✦', 'Dessin ou image importée', 'Au doigt, à la souris — ou importez votre signature et votre cachet, fond transparent automatique.'],
  ['✦', 'Suivi en direct', 'Le PDF signé apparaît dans votre tableau de bord dès la signature. Sans e-mail, sans WhatsApp.'],
  ['✦', 'Téléphone et ordinateur', 'Aucune installation : un simple lien suffit, sur n\u2019importe quel appareil.'],
  ['✦', 'Gratuit à vie', 'Le plan gratuit ne limite ni les documents, ni les signatures.'],
];

export default function Accueil() {
  return (
    <>
      <section className="hero">
        <span className="eyebrow">Signature électronique premium</span>
        <h1>
          La signature en ligne,<br />élevée au rang d'<span className="or">art</span>.
        </h1>
        <p className="sub">
          Importez votre contrat, partagez un lien, et laissez chaque partie signer
          avec élégance — du téléphone ou de l'ordinateur. Vous recevez le PDF final
          directement dans votre espace, sans attendre personne.
        </p>
        <div className="hero-cta">
          <Link className="btn btn-gold" href="/inscription">Créer un compte gratuit</Link>
          <a className="btn btn-ghost" href="#fonctionnement">Découvrir le fonctionnement</a>
        </div>
        <Flourish />
        <p className="madeby" style={{ marginTop: 22 }}>
          <span>Une plateforme conçue par <b>EINSOF&nbsp;DIGIT</b></span>
        </p>
      </section>

      <div id="fonctionnement" className="steps3">
        {ETAPES.map(([titre, texte], i) => (
          <Reveal key={titre} delay={i * 120}>
            <div className="card">
              <span className="num">{i + 1}</span>
              <h3>{titre}</h3>
              <p className="hint" style={{ margin: 0 }}>{texte}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="card" style={{ textAlign: 'center', padding: 'clamp(20px,4vw,32px)' }}>
          <h2>Pourquoi choisir {SITE.nom} ?</h2>
          <p className="hint" style={{ margin: '4px 0 0' }}>
            Le sérieux d'un notaire, la simplicité d'un message vocal.
          </p>
        </div>
      </Reveal>

      <div className="features">
        {FEATURES.map(([ico, titre, texte], i) => (
          <Reveal key={titre} delay={(i % 3) * 90}>
            <div className="card feat">
              <span className="ico" style={{ color: 'var(--gold-strong)' }}>{ico}</span>
              <div>
                <h3 style={{ margin: '2px 0 4px', fontSize: '.98rem' }}>{titre}</h3>
                <p className="hint">{texte}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="cta-band">
          <h2>Prêt à donner du poids à vos signatures ?</h2>
          <p style={{ color: '#cfc9ba', margin: 0 }}>
            Vos contrats, vos clients, vos signatures — avec l'allure d'un document officiel.
          </p>
          <Link className="btn btn-gold" href="/inscription">Créer mon compte gratuit</Link>
          <p className="hint">Gratuit à vie · Sans carte bancaire · Conçu par EINSOF DIGIT</p>
        </div>
      </Reveal>
    </>
  );
}
