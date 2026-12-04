import Link from 'next/link';
import Reveal from '@/components/Reveal';
import { SITE } from '@/lib/config';

// Paraphe doré qui se trace — cinématique
function Flourish() {
  return (
    <svg className="flourish" viewBox="0 0 430 96" fill="none" aria-hidden="true">
      <path
        d="M14 68 C 46 12, 84 80, 122 54 S 188 16, 224 56 S 286 90, 324 50 S 376 24, 406 54"
        stroke="url(#fl)"
        strokeWidth="3.2"
        strokeLinecap="round"
        pathLength="1"
      />
      <path
        d="M330 72 C 348 72, 366 68, 384 68"
        stroke="#c9a94b"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="1 7"
        pathLength="1"
        opacity=".85"
      />
      <circle cx="406" cy="54" r="3.2" fill="url(#fl)" />
      <defs>
        <linearGradient id="fl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7c611a" />
          <stop offset=".45" stopColor="#d9b954" />
          <stop offset="1" stopColor="#7c611a" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Ticker() {
  const sequence = (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <span key={i}>
          Signéa <i>✦</i> Signature électronique premium <i>✦</i> Conçu par EINSOF DIGIT <i>✦</i>
        </span>
      ))}
    </>
  );
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {sequence}
        {sequence}
      </div>
    </div>
  );
}

const ETAPES = [
  ['I', 'Créez votre compte', 'Prénom, nom, entreprise, téléphone. Aucune carte bancaire — aucun frais, jamais.'],
  ['II', 'Importez votre contrat', 'Signéa détecte les zones de signature à votre place. Vous relisez, vous validez.'],
  ['III', 'Partagez, signez, recevez', 'Un lien unique. Chaque signataire signe et obtient sa copie ; vous suivez tout en direct.'],
];

const FEATURES = [
  ['✦', 'Détection automatique des zones', 'Les mentions « Signature », « Visa », les lignes pointillées : repérées pour vous, en un instant.'],
  ['✦', 'Multi-signataires libres', 'Chacun sa zone, dans n\u2019importe quel ordre — sans compte pour les signataires.'],
  ['✦', 'Dessin ou image importée', 'Au doigt, à la souris, ou importez votre signature et votre cachet : fond transparent automatique.'],
  ['✦', 'Suivi en direct', 'Le PDF signé paraît dans votre tableau de bord à l\u2019instant même. Sans e-mail, sans WhatsApp.'],
  ['✦', 'Téléphone comme salon', 'Aucune installation : un simple lien, une belle page, une signature. Partout.'],
  ['✦', 'Gratuit à vie', 'Aucune limite de documents ni de signatures. Votre seul investissement : votre nom de domaine.'],
];

export default function Accueil() {
  return (
    <>
      <section className="hero">
        <span className="eyebrow">Signature électronique · Maison {SITE.auteur}</span>
        <h1>
          Signer est un art.<br />
          Nous en avons fait un <span className="gold-italic">outil</span>.
        </h1>
        <p className="sub">
          Importez votre contrat, partagez un lien, et laissez chaque partie signer
          avec l'allure d'un document officiel — du téléphone comme de l'ordinateur.
          Le PDF final vous attend, prêt, dans votre espace.
        </p>
        <div className="hero-cta">
          <Link className="btn btn-gold" href="/inscription">Créer un compte gratuit</Link>
          <a className="btn btn-ghost" href="#fonctionnement">Découvrir le fonctionnement</a>
        </div>
        <Flourish />
        <p className="madeby" style={{ marginTop: 24 }}>
          <span>Une plateforme conçue par <b>EINSOF&nbsp;DIGIT</b></span>
        </p>
      </section>

      <Ticker />

      <div className="section-head">
        <span className="eyebrow">Le fonctionnement</span>
        <h2>Trois gestes, et c'est signé.</h2>
        <p>Sans formation, sans installation, sans engagement.</p>
      </div>

      <div id="fonctionnement" className="steps3">
        {ETAPES.map(([num, titre, texte], i) => (
          <Reveal key={num} delay={i * 140}>
            <div className="card ornate">
              <span className="roman">{num}</span>
              <h3>{titre}</h3>
              <p className="hint" style={{ margin: 0, lineHeight: 1.7 }}>{texte}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <section className="manifesto">
          <span className="dia">✦ ✦ ✦</span>
          <blockquote>
            Un contrat signé en ligne peut être simple, rapide —
            <em> et d'une élégance rare.</em>
          </blockquote>
          <span className="sig">La conviction {SITE.nom}</span>
        </section>
      </Reveal>

      <div className="section-head">
        <span className="eyebrow">Haute facture</span>
        <h2>Pensé dans les moindres détails.</h2>
      </div>

      <div className="features">
        {FEATURES.map(([ico, titre, texte], i) => (
          <Reveal key={titre} delay={(i % 3) * 100}>
            <div className="card feat">
              <span className="ico">{ico}</span>
              <div>
                <h3>{titre}</h3>
                <p className="hint">{texte}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="cta-band">
          <h2>Prêt à donner du poids à vos signatures ?</h2>
          <p>Vos contrats méritent l'allure d'un document officiel.</p>
          <Link className="btn btn-gold" href="/inscription">Créer mon compte gratuit</Link>
          <p className="hint">Gratuit à vie · Sans carte bancaire · Conçu par EINSOF DIGIT</p>
        </div>
      </Reveal>
    </>
  );
}
