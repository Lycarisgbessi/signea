import './globals.css';
import { Playfair_Display, Inter } from 'next/font/google';
import Header from '@/components/Header';
import { SITE } from '@/lib/config';

const display = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--font-display',
});
const sans = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata = {
  title: `${SITE.nom} — ${SITE.slogan}`,
  description:
    'Créez un compte, importez votre contrat : Signéa détecte les zones de signature et génère votre lien. Les signataires signent en ligne et chacun reçoit sa copie.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${display.variable} ${sans.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <footer className="footer">
          <div className="brandline">{SITE.nom}</div>
          <div className="baseline">Signature électronique premium</div>
          <div>
            <a href="/confidentialite">Protection des données</a>
          </div>
          <div className="eind">
            Conçu par <b>{SITE.auteur}</b>
          </div>
          <div className="fine">
            Fait avec exigence à Conakry · © {new Date().getFullYear()} {SITE.auteur} — Tous droits réservés
          </div>
        </footer>
      </body>
    </html>
  );
}
