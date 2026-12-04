# ✒️ Signéa — plateforme de signature en ligne (gratuite)

Plateforme publique : chacun crée un compte, importe un PDF, indique les
emplacements de signature (ou laisse la détection automatique le faire), obtient
un lien à partager. Les signataires signent depuis leur téléphone ou PC, et
**le PDF signé apparaît directement dans le tableau de bord de l'émetteur** —
sans e-mail ni WhatsApp.

**Architecture 100 % gratuite** : Next.js (Vercel) + Supabase (base, fichiers,
comptes) + Brevo (1 notification facultative par document). Moteur de
signature : pdf.js + pdf-lib, dans le navigateur du signataire.

---

## 1 · Supabase (base de données + fichiers + comptes)

1. Crée un projet sur [supabase.com](https://supabase.com) (plan gratuit, sans carte).
2. **SQL Editor → New query** : colle tout le contenu de `supabase/schema.sql`
   puis **Run**. (Tables + sécurité + bucket « documents » créés automatiquement.)
3. **Project Settings → API** : note les 3 valeurs
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` (secret) → `SUPABASE_SERVICE_ROLE_KEY`
4. **Authentication → Providers → Email** : pour démarrer sans friction,
   désactive « Confirm email ». (Quand tu ajouteras un SMTP plus tard,
   tu pourras la réactiver.)

## 2 · Brevo (facultatif — 1 notification par document complété)

L'application fonctionne **sans aucune configuration e-mail** : les PDF signés
sont stockés dans ton espace et se mettent à jour en direct dans ton tableau
de bord (actualisation automatique toutes les 12 s).

Si tu veux en plus être prévenu quand un document est **complet** (e-mail sans
pièce jointe, 1 seul par document) :

1. Crée un compte sur [brevo.com](https://www.brevo.com).
2. **Expéditeurs** : ajoute et vérifie l'adresse d'expédition
   (ex : `no-reply@ton-domaine.com`) — simple clic dans l'e-mail reçu.
3. **SMTP & API → Clés API** : génère une clé → `BREVO_API_KEY`.
4. `MAIL_FROM` = l'adresse d'expédition vérifiée.

## 3 · Mise en ligne sur Vercel

1. Pousse ce dossier sur un dépôt GitHub.
2. [vercel.com](https://vercel.com) → **Add New Project** → importe le dépôt.
3. **Environment Variables** : ajoute les 6 variables du fichier
   `.env.local.example` (URL, 2 clés Supabase, BREVO_API_KEY, MAIL_FROM,
   `APP_URL=https://ton-domaine.com`).
4. **Deploy**. 🎉
5. **Settings → Domains** : branche ton nom de domaine (suivre les DNS
   indiqués par Vercel).

### Développement local (facultatif)

```bash
npm install
cp .env.local.example .env.local   # puis remplir les valeurs
npm run dev                        # http://localhost:3000
```

---

## Fonctionnement

| Étape | Qui | Où |
|---|---|---|
| Inscription (prénom, nom, téléphone, entreprise) | Émetteur | `/inscription` |
| Import PDF + choix du mode de zones | Émetteur | `/tableau/nouveau` |
| Lien de signature `…/s/<token>` | Émetteur → partage | `/tableau/<id>` |
| Lecture, choix du signataire, signature, validation | Signataire | `/s/<token>` |
| PDF final visible et téléchargeable dans le tableau de bord de l'émetteur (mise à jour en direct) | Système | — |
| Copie immédiate téléchargée automatiquement chez le signataire | Système | — |

**Trois modes de zones de signature** (choisis à l'étape 2) :

| Mode | Effort de l'émetteur |
|---|---|
| 🔎 **Détection automatique** | Le système repère « Signature », « Visa », « Fait à » et les lignes pointillées dans la couche texte du PDF, pré-place les zones et propose les noms des signataires d'après les en-têtes. Il ne reste qu'à vérifier. (Non applicable aux PDF scannés en image.) |
| 🖱️ **Placement au clic** | Un clic = une zone posée. Clic sur une zone = changer de signataire, double-clic = supprimer. |
| ✨ **Mode libre** | Zéro préparation : chaque signataire clique lui-même l'endroit où il signe, depuis le lien. |

**Multi-signataires libres** : le lien est partagé à tout le monde ; chaque
personne choisit son nom (ex : « Le Client », « Le Prestataire ») et signe ses
zones dans n'importe quel ordre. Un signataire ne peut signer qu'une fois ;
l'émetteur voit l'avancement en direct et télécharge le PDF final depuis son
interface.

## Sécurité

- Les documents ne sont accessibles que par le propriétaire et les liens à
  token aléatoire (24 caractères).
- Clés : `NEXT_PUBLIC_*` (publiques, protégées par la RLS) vs
  `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement — jamais dans le navigateur).
- RLS Supabase : chacun ne voit que ses lignes/fichiers (voir `supabase/schema.sql`).
- La signature reste une image apposée dans le PDF (valeur probante
  contractuelle, pas cryptographique) — la page « Confidentialité » le mentionne.

## Limites du plan gratuit (à connaître)

- Supabase : 500 Mo de base de données (méta-données seulement — de quoi tenir
  des années) / 1 Go de fichiers / bande passante 5+5 Go/mois / mise en veille
  après ~1 semaine d'inactivité (2-3 s de réveil).
- Vercel Hobby : usage non-commercial selon leurs conditions — Cloudflare
  Pages est l'alternative si besoin.

## 🛡️ Anti-saturation : comment le stockage ne déborde jamais

Le seul consommateur réel de l'espace est le **stockage de fichiers (1 Go)** :
un document consomme ~450 Ko (original ~200 Ko + version signée ~250 Ko),
soit environ **2 200 documents** en capacité brute.

Trois mécanismes garantissent zéro saturation :

1. **Purge automatique programmée** — `vercel.json` déclenche chaque nuit à
   03 h UTC la route `/api/cron/nettoyage`, qui supprime les documents de plus
   de `RETENTION_JOURS` jours (défaut 180, configurable) : fichiers + données.
2. **Suppression manuelle** — chaque émetteur peut supprimer ses documents
   (bouton 🗑, fichiers inclus) à tout moment.
3. **Base de données légère par conception** — les lignes ne contiennent que
   des méta-données (quelques Ko) : les 500 Mo suffisent pour des millions de
   lignes, même si les fichiers tournent avec la purge.

**Capacité en régime permanent** : avec une rétention de 180 jours, la
plateforme absorbe ~**12 documents/jour, indéfiniment, gratuitement**.
À 90 jours de rétention : ~24 documents/jour. Ajuster `RETENTION_JOURS`
à la croissance réelle ; le jour où c'est trop juste, un plan payant
(Supabase Pro 25 $/mois, 100 Go) ne devient utile qu'à plusieurs milliers
d'utilisateurs actifs — autrement dit pas avant d'avoir les moyens de le payer.

**Pourquoi Supabase plutôt que Neon ?** Neon (1 Go de base, 100 h de calcul)
est excellent pour du Postgres pur, mais il n'offre **ni stockage de fichiers,
ni authentification** : il faudrait ajouter Vercel Blob pour les PDF et un
service tiers pour les comptes — trois consoles, trois limites gratuites
à surveiller. Supabase regroupe base + fichiers + comptes dans un seul
plan gratuit : une seule console, une seule facture (0 $).

## Idées phase 2

- Vérification du téléphone par OTP SMS (Termii/Twilio) pour les émetteurs
- Zones de saisie de texte et cases à cocher (pas seulement signature)
- Rappel automatique aux signataires en attente (cron Vercel + Brevo)
- Logo et couleur personnalisés sur la page de signature
- Statistiques de la plateforme (tableau de bord admin)
