import Link from 'next/link';
import Reveal from '@/components/Reveal';
import Tilt from '@/components/Tilt';
import ParticleField from '@/components/ParticleField';
import { SITE } from '@/lib/config';

// Paraphe cinématique tracé au chargement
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
      <circle cx="406" cy="54" r="3.2" fill="url(#fl)" />
      <defs>
        <linearGradient id="fl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f5d76b" />
          <stop offset=".5" stopColor="#d4af37" />
          <stop offset="1" stopColor="#8a6d1f" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Titre révélé mot à mot — les mots d'or en serif italique
const L1 = ['Signer', 'est', 'un'];
const L2 = ['Nous', 'en', 'avons', 'fait', 'un'];
function TitreAnime() {
  let i = 0;
  const delai = () => `${i++ * 90}ms`;
  return (
    <h1>
      {L1.map((m) => (
        <span key={'a' + m} className="w" style={{ animationDelay: delai() }}>{m}{' '}</span>
      ))}
      <span className="w gold-word" style={{ animationDelay: delai() }}>art.</span>
      <br />
      {L2.map((m) => (
        <span key={'b' + m} className="w" style={{ animationDelay: delai() }}>{m}{' '}</span>
      ))}
      <span className="w gold-word" style={{ animationDelay: delai() }}>outil.</span>
    </h1>
  );
}

// Maquettes CSS : contrat + téléphone qui signe — inclinables à la souris
function DemoScene() {
  return (
    <div className="demo-scene" aria-hidden="true">
      <Tilt className="mock mock-doc" max={5}>
        <div style={{ height: 10, width: '44%', borderRadius: 5, background: 'var(--grad-gold)' }} />
        <div className="mline" /><div className="mline" /><div className="mline w" />
        <div className="mline" /><div className="mline w" /><div className="mline g" />
        <div className="hr" />
        <div className="mline" style={{ width: '38%' }} /><div className="mline" />
        <div className="sigspot">
          <svg viewBox="0 0 160 40" fill="none" style={{ width: '70%' }}>
            <path d="M8 30 C 26 6, 42 34, 60 22 S 96 8, 118 26 S 136 32, 152 18"
              stroke="url(#mg)" strokeWidth="2.6" strokeLinecap="round" pathLength="1" />
            <defs><linearGradient id="mg" x1="0" x2="1">
              <stop offset="0" stopColor="#d4af37" /><stop offset="1" stopColor="#8a6d1f" />
            </linearGradient></defs>
          </svg>
        </div>
      </Tilt>
      <Tilt className="mock mock-phone" max={8}>
        <div className="notch" />
        <div className="pround g" style={{ width: '56%' }} />
        <div className="pround" style={{ width: '82%' }} />
        <div className="pround" style={{ width: '70%' }} />
        <div className="ppad">
          <svg viewBox="0 0 120 120" fill="none" preserveAspectRatio="none">
            <path
              d="M14 78 C 28 34, 46 84, 64 62 S 92 36, 106 68"
              stroke="url(#mp)" strokeWidth="3.4" strokeLinecap="round" pathLength="1" />
            <defs><linearGradient id="mp" x1="0" x2="1">
              <stop offset="0" stopColor="#f5d76b" /><stop offset="1" stopColor="#b8860b" />
            </linearGradient></defs>
          </svg>
        </div>
        <div className="pround" style={{ width: '46%', margin: '0 auto' }} />
      </Tilt>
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
  ['✦', 'Multi-signataires libres', 'Chacun sa zone, dans n’importe quel ordre — sans compte pour les signataires.'],
  ['✦', 'Dessin ou image importée', 'Au doigt, à la souris, ou importez votre signature et votre cachet : fond transparent automatique.'],
  ['✦', 'Suivi en direct', 'Le PDF signé paraît dans votre tableau de bord à l’instant même. Sans e-mail, sans WhatsApp.'],
  ['✦', 'Téléphone comme ordinateur', 'Aucune installation : un simple lien, une belle page, une signature. Partout.'],
  ['✦', 'Gratuit à vie', 'Aucune limite de documents ni de signatures. Votre seul investissement : votre nom de domaine.'],
];

export default function Accueil() {
  return (
    <>
      {/* HÉROS — pleine largeur */}
      <section className="hero">
        <ParticleField />
        <div className="spotlight" />
        <span className="eyebrow">Signature électronique · Maison {SITE.auteur}</span>
        <TitreAnime />
        <p className="sub">
          Importez votre contrat, partagez un lien, et laissez chaque partie signer
          avec l'allure d'un document officiel. Le PDF final vous attend, prêt,
          dans votre espace — sans e-mail, sans attente.
        </p>
        <div className="hero-cta">
          <Link className="btn btn-gold" href="/inscription">Créer un compte gratuit</Link>
          <a className="btn btn-ghost on-dark" href="#fonctionnement">Découvrir le fonctionnement</a>
        </div>
        <Flourish />
        <div className="stats">
          <div className="stat"><b>3 s</b><span>pour signer</span></div>
          <div className="stat"><b>0 F</b><span>à vie</span></div>
          <div className="stat"><b>∞</b><span>signatures</span></div>
        </div>
        <div className="scroll-hint">défiler</div>
      </section>

      {/* BANDEAU DÉFILANT */}
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {Array.from({ length: 2 }).map((_, half) =>
            Array.from({ length: 4 }).map((_, i) => (
              <span key={`${half}-${i}`}>
                Signéa <i>✦</i> Signature électronique premium <i>✦</i> Conçu par EINSOF DIGIT <i>✦</i>
              </span>
            ))
          )}
        </div>
      </div>

      {/* DÉMO VISUELLE — mesh pleine largeur */}
      <section className="mesh">
        <div className="mesh-inner">
          <div className="demo">
            <Reveal>
              <div className="demo-copy">
                <span className="eyebrow" style={{ animation: 'none' }}>L'expérience, en vrai</span>
                <h3 style={{ marginTop: 14, fontSize: 'clamp(1.35rem,3vw,1.85rem)' }}>
                  Une page de signature que vos clients n'oublieront pas.
                </h3>
                <p>
                  Fini les PDF tristes envoyés en pièce jointe. Chaque signataire ouvre un lien
                  élégant, lit le document, trace sa signature — ou importe son cachet —
                  et repart avec sa copie officielle.
                </p>
                <ul>
                  <li>Signature dessinée ou image importée, fond transparent automatique</li>
                  <li>Zones de signature pulsantes : impossible de se perdre</li>
                  <li>Copie téléchargée instantanément après validation</li>
                  <li>Vous voyez chaque signature arriver en direct</li>
                </ul>
              </div>
            </Reveal>
            <Reveal delay={150}>
              <DemoScene />
            </Reveal>
          </div>
        </div>
      </section>

      {/* FONCTIONNEMENT */}
      <div className="container">
        <div className="section-head" style={{ marginTop: 'clamp(34px,6vw,58px)' }}>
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
      </div>

      {/* MANIFESTE */}
      <div className="container">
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
      </div>

      {/* FONCTIONNALITÉS */}
      <div className="container">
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
      </div>

      {/* APPEL À L'ACTION */}
      <div className="container">
        <Reveal>
          <div className="cta-band">
            <h2>Prêt à donner du poids à vos signatures ?</h2>
            <p>Vos contrats méritent l'allure d'un document officiel.</p>
            <Link className="btn" href="/inscription">Créer mon compte gratuit</Link>
            <p className="hint">Gratuit à vie · Sans carte bancaire · Conçu par EINSOF DIGIT</p>
          </div>
        </Reveal>
      </div>
    </>
  );
}
