---
name: UniMada Design System
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#444651'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#757682'
  outline-variant: '#c5c5d3'
  surface-tint: '#4059aa'
  primary: '#00236f'
  on-primary: '#ffffff'
  primary-container: '#1e3a8a'
  on-primary-container: '#90a8ff'
  inverse-primary: '#b6c4ff'
  secondary: '#006d30'
  on-secondary: '#ffffff'
  secondary-container: '#92f5a4'
  on-secondary-container: '#007233'
  tertiary: '#4a1d00'
  on-tertiary: '#ffffff'
  tertiary-container: '#6c2e00'
  on-tertiary-container: '#ff8e49'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#b6c4ff'
  on-primary-fixed: '#00164e'
  on-primary-fixed-variant: '#264191'
  secondary-fixed: '#95f8a7'
  secondary-fixed-dim: '#79db8d'
  on-secondary-fixed: '#00210a'
  on-secondary-fixed-variant: '#005323'
  tertiary-fixed: '#ffdbca'
  tertiary-fixed-dim: '#ffb68e'
  on-tertiary-fixed: '#331200'
  on-tertiary-fixed-variant: '#763300'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 36px
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

Ce système de design incarne la rigueur académique, la clarté administrative et la robustesse technologique indispensables à l'enseignement supérieur malgache. Conçu prioritairement pour des contextes mobiles sous réseaux 2.5G/3G et écrans Android d'entrée de gamme, il privilégie l'immédiateté de l'information, l'économie de données et la lisibilité en plein soleil.

L'esthétique repose sur un minimalisme institutionnel fonctionnel :
- **Intégrité et Confiance :** Rendu institutionnel inspiré des référentiels universitaires officiels, sans artifices visuels, dégradés superflus ni textures lourdes.
- **Légèreté & Performance :** Utilisation stricte de formes vectorielles CSS pures, de surfaces unies et d'icônes monochromes optimisées pour réduire la bande passante.
- **Ergonomie Tactile Éprouvée :** Cibles tactiles strictes de 44px minimum, protégeant l'utilisateur contre les erreurs de manipulation sur écrans étroits ou tactiles peu sensibles.

## Colors

La palette de couleurs garantit une accessibilité visuelle sans compromis (conformité WCAG AA/AAA) et un statut sémantique immédiat pour les opérations administratives et financières universitaires.

- **Bleu Institutionnel (Primaire `#1E3A8A`) :** Évoque l'autorité de l'État et de l'université. Utilisé pour les en-têtes d'application, la navigation principale, et les boutons d'action prioritaires. Accompagné du fond d'accentuation douce `primary-light` (`#EEF4FF`) pour les sélections et états actifs.
- **Vert Validation / Admis / Payé (Succès `#15803D`) :** Utilisé pour confirmer les inscriptions, la validation d'UE (Unités d'Enseignement) et les reçus de paiement complets. Fond associé : `#DCFCE7`.
- **Ambre Vigilance / En attente (Alerte `#B45309`) :** Signale les dossiers incomplets, les paiements en cours de compensation bancaire ou les examens en attente de délibération. Fond associé : `#FEF3C7`.
- **Rouge Sanction / Rejeté / Échec (Danger `#B91C1C`) :** Utilisé pour les échecs de paiement, rejets de bourses ou dates limites dépassées. Fond associé : `#FEE2E2`.
- **Neutres & Fond :** Le fond général de l'interface utilise `slate-50` (`#F8FAFC`) pour adoucir le contraste sur écran sans décharger la batterie. Les surfaces de contenu utilisent le blanc pur (`#FFFFFF`) ceinturé par une bordure fine `slate-200` (`#E2E8F0`). Le texte principal est calibré en `slate-900` (`#0F172A`) et les textes secondaires/légendes en `slate-600` (`#475569`).
- **Badges Paiement Mobile Money :** Couleurs de marque identitaires dédiées exclusivement aux pastilles textuelles de paiement :
  - *MVola :* Texte `#000000`, fond `#FFCC00`
  - *Orange Money :* Texte `#FFFFFF`, fond `#FF7900`
  - *Airtel Money :* Texte `#FFFFFF`, fond `#ED1C24`

## Typography

La typographie s'appuie intégralement sur **Inter**, choisie pour sa neutralité, ses formes ouvertes et sa lisibilité optimale sur les dalles LCD basse définition. 

- **Taille de base :** Fixée à 16px (`body-lg`) pour la lecture courante afin de garantir un confort total sans zoom manuel sur petits appareils.
- **Règles d'échelle :** Les tailles supérieures à 24px sont strictement réservées aux récapitulatifs majeurs (solde financier, mention de diplôme) et restreintes à 30px maximum (`display`) sur écran mobile pour éviter tout saut de ligne disgracieux en français.
- **Chiffres et Données :** L'usage des chiffres tabulaires (`tnum` en CSS) est systématique pour les montants en Ariary (MGA), les notes d'examens (/20) et les identifiants étudiants.

## Layout & Spacing

Le dimensionnement suit une grille rigide basée sur un pas de 4px/8px, pensée pour un environnement compact et optimisé :

- **Philosophie Mobile-First :** Disposition en colonne unique (`fluid-grid`), occupant 100% de la largeur disponible entre les marges latérales de `1rem` (16px).
- **Densité Optimisée :** Les espacements verticaux entre conteneurs de formulaire et cartes de cours sont calés sur `space-md` (16px) pour éviter un défilement vertical excessif tout en garantissant des zones tactiles aérées.
- **Adaptabilité (Tablette / Bureau) :**
  - **Mobile (< 640px) :** Marges extérieures de 16px (`1rem`), gouttière de 16px. Formulaires et tableaux présentés sous forme de cartes empilées.
  - **Tablette / Bureau (>= 640px) :** Centrage dans un conteneur maximal de 768px pour les flux d'inscription, ou passage à une grille 12 colonnes avec marges extérieures de 24px (`space-lg`) pour les interfaces d'administration universitaire.

## Elevation & Depth

Le système élimine tout recours aux ombres diffuses complexes ou aux effets de flou d'arrière-plan (backdrop-filter), prohibés en raison du coût de rendu graphique sur les puces mobiles d'entrée de gamme.

- **Contours Structurels Nets (Ghost Borders) :** Les cartes et conteneurs d'informations utilisent une bordure continue de 1px en `#E2E8F0` pour se détacher du fond de page `#F8FAFC`.
- **Ombre Unique Ultra-Légère :** Une micro-ombre unique (`0 1px 2px rgba(15, 23, 42, 0.05)`) est appliquée aux cartes d'action et éléments flottants, offrant juste assez de détachement sans consommer de ressources GPU.
- **Plans Modaux et Tiroirs (Drawers) :** Un fond uni semi-transparent neutre (`rgba(15, 23, 42, 0.60)`) isole les fenêtres de confirmation (validation de paiement ou soumission finale de dossier).

## Shapes

La géométrie générale est équilibrée, rassurante et contemporaine, évitant à la fois les coins anguleux austères et les rondeurs excessives qui réduisent l'espace utile :

- **Cartes et Conteneurs :** Utilisation de `rounded-lg` (8px ou `0.5rem`) pour une intégration nette et stable dans le flux vertical.
- **Boutons et Champs de Saisie :** Rayon de courbure uniforme de 8px assurant une cohérence visuelle parfaite entre les formulaires et les déclencheurs.
- **Badges et Pastilles d'État :** Rayon complet dit "Pill" (`9999px`) pour différencier immédiatement les métadonnées et statuts informatifs des éléments interactifs cliquables.

## Components

Tous les composants respectent impérativement l'exigence d'une hauteur interactive minimale de **44px** et sont rédigés exclusivement en langue française.

### Boutons
- **Bouton Principal (Action majeure) :** Fond `#1E3A8A`, texte `#FFFFFF`, hauteur 44px (ou 48px en bas de formulaire mobile), bordure nulle, `rounded-lg`. Exemple : *"Valider l'inscription"*, *"Payer via Mobile Money"*.
- **Bouton Secondaire :** Fond `#FFFFFF`, bordure 1px `#E2E8F0`, texte `#0F172A`. Exemple : *"Télécharger le reçu"*, *"Précédent"*.
- **Bouton Danger :** Fond `#FEE2E2`, texte `#B91C1C`, bordure 1px `#B91C1C`. Exemple : *"Annuler la demande"*.

### Champs de Saisie (Inputs)
- Hauteur stricte de 44px, fond blanc `#FFFFFF`, bordure 1px `#E2E8F0`, texte `slate-900` 16px (pour éviter le zoom automatique sur iOS/Android).
- Libellé positionné systématiquement au-dessus du champ en `label-md` (`#475569`). Texte indicatif (placeholder) en `slate-400`.
- État actif / focus : bordure 2px `#1E3A8A` sans halo diffus lourd.

### Cartes (Cards)
- Fond blanc `#FFFFFF`, contour 1px `#E2E8F0`, rayon `rounded-lg` (8px), padding intérieur de 16px (`space-md`). Utilisées pour lister les matières, les semestres, les tranches de scolarité ou les notifications du secrétariat.

### Pastilles de Statut (Badges)
Format compact, police `label-md`, bordure de 1px intégrée :
- **Admis / Validé / Payé :** Fond `#DCFCE7`, texte `#15803D`, bordure `#BBF7D0`.
- **En attente de traitement :** Fond `#FEF3C7`, texte `#B45309`, bordure `#FDE68A`.
- **Rejeté / Échec / Impayé :** Fond `#FEE2E2`, texte `#B91C1C`, bordure `#FECACA`.

### Badges Mobile Money
Composants spécialisés textuels compacts pour l'identification des canaux de paiement locaux :
- **MVola :** Fond jaune or `#FFCC00`, texte noir `#000000`, police `label-sm` en gras, rayon 4px, padding 4px 8px.
- **Orange Money :** Fond orange vif `#FF7900`, texte blanc `#FFFFFF`, police `label-sm` en gras, rayon 4px, padding 4px 8px.
- **Airtel Money :** Fond rouge vif `#ED1C24`, texte blanc `#FFFFFF`, police `label-sm` en gras, rayon 4px, padding 4px 8px.

### Listes Administratives
- Éléments séparés par un filet fin de 1px `#E2E8F0`. 
- Structure clé/valeur pour les relevés de notes et reçus financiers (ex. *Intitulé UE* aligné à gauche, *Note ou Crédit* aligné à droite avec chiffres tabulaires).