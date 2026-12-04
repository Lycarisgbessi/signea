# ✒️ Signéa — Cahier de charges design v3 « Signature Cinéma »

> Refonte totale de la direction artistique. Objectif : sortir du minimalisme sage,
> créer un effet **waouh immédiat** tout en gardant l'élégance noir & or de la maison.

## 1 · Concept

**« Le cinéma au service du contrat. »**
Le visiteur ouvre la page comme un générique de film : noir profond, poussière d'or
en suspension, lumière qui respire, titre révélé mot à mot. Puis la page s'illumine :
sections claires, gradients vivants, maquettes flottantes en 3D. Le contraste
noir → lumière raconte l'histoire : *du papier au signé*.

## 2 · Palette

| Rôle | Couleur |
|---|---|
| Noir cinématique | `#0a0908` / `#14120d` (héros, CTA) |
| Blancs chauds | `#ffffff`, `#fbfaf5`, `#f4f0e6` (corps de page) |
| Or lumière | `#f5d76b` |
| Or classique | `#d4af37` |
| Or profond | `#8a6d1f` → `#6f5517` |
| Encres | `#111009`, `#403c31`, `#8f8a7b` |

Règle d'or : l'or est une **lumière**, pas un aplat. Toujours en gradients,
halos, particules, reflets — jamais en remplissage plein.

## 3 · Typographie

- **Space Grotesk** (affiche) : titres d'impact, chiffres, étiquettes capitales espacées
- **Playfair Display** (serif de caractère) : mots-clés en italique, manifeste, paraphe
- **Inter** (texte courant, interface)

Hiérarchie : H1 4,4 rem / sur-titres capitales espacées 0,32 em / corps 1 rem lh 1,75.

## 4 · Effets spéciaux (signature visuelle)

1. **Champ de particules d'or** (canvas) : ~80 poussières dérivantes scintillantes
   dans le héros noir, sensibles au devicePixelRatio, mises en pause hors écran.
2. **Titre révélé mot à mot** : chaque mot monte avec un délai propre (stagger 90 ms).
3. **Halo respirant** : spotlight radial doré qui pulse derrière le titre.
4. **Paraphe cinématique** : le SVG se trace au chargement (2,6 s, easing expo).
5. **Mesh gradient vivant** : sections claires aux gradients radiaux qui dérivent lentement.
6. **Maquettes flottantes 3D** : document + téléphone en CSS pur, inclinaison
   suivant la souris (tilt), paraphe doré qui se trace à l'intérieur du téléphone.
7. **Bandeau défilant or** : fond or plein, texte noir, vitesse lente.
8. **Barre de progression de lecture** dorée, en haut de l'écran.
9. **Boutons** : capitales espacées, reflet balafré, halo pulsant sur l'or.
10. **Révélations au défilement** en cascade (IntersectionObserver).

## 5 · UX

- En-tête **adaptatif** : transparent sur le héros noir → verre blanc au défilement
- Zones de pulsation pour guider l'œil du signataire ; figées une fois signées
- Focus visible doré, cibles tactiles ≥ 40 px, `prefers-reduced-motion` respecté
  (canvas coupé, animations neutralisées, contenu toujours accessible)
- États vides, erreurs et confirmations stylés dans le même langage

## 6 · Performance

- Particules : ≤ 80, `requestAnimationFrame`, arrêt si onglet caché
- Canvas uniquement sur le héros ; aucun asset externe (art 100 % CSS/SVG/canvas)
- Animations en `transform`/`opacity` uniquement (compositing GPU)

## 7 · Couverture

Accueil (refonte complète) · en-tête & pied de page · cartes d'inscription/connexion ·
tableau de bord et pages document (rafraîchis par le design system) · page de
signature publique (zones dorées pulsantes) · courriels Brevo (nom Signéa).
