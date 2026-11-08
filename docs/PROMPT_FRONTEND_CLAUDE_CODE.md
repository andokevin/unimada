# Prompt à donner à Claude Code pour le front-end UniMada

Ouvre le dossier `unimada` dans VS Code (WSL), lance Claude Code à la racine et colle le prompt ci-dessous **en une seule fois**. Claude Code travaille issue par issue (F1 → F8) et s'arrête après chacune pour que tu vérifies.

```
Tu es développeur front-end senior. Le BACKEND de ce monorepo est TERMINÉ et testé (dossier server/) : n'y touche pas,
sauf bug bloquant que tu m'expliques avant de corriger. Ta mission : créer le FRONT-END dans client/.

Lis d'abord, dans cet ordre :
1. docs/API.md (toutes les routes, corps et réponses — c'est ton contrat)
2. docs/01-analyse-besoins.md (cas d'utilisation UC01–UC21, règles de gestion RG01–RG27)
3. docs/02-conception.md (pile technique, architecture)
4. docs/design/ : maquettes exportées de Stitch (fichiers .zip : décompresse-les dans docs/design/<nom>/ avec
   `cd docs/design && for f in *.zip; do unzip -o "$f" -d "${f%.zip}"; done`). Reproduis FIDÈLEMENT leur design
   (couleurs, typographie, espacements, composants) mais réécris-les en composants React propres et réutilisables :
   ne copie pas le HTML tel quel. S'il manque une maquette pour un écran, applique le même système de design.

Pile imposée : Vite + React 18 + TypeScript strict + React Router 6 + Tailwind CSS 3 + TanStack Query 5,
lib qrcode.react pour les QR codes. Pas d'autre bibliothèque d'interface. Langue : français.
Contraintes Madagascar : pages LÉGÈRES, mobile d'abord (smartphone Android d'entrée de gamme, 3G), pas d'images lourdes,
formulaires simples, gros boutons. Couleurs : celles des maquettes Stitch (primaire #1E3A8A).

Architecture du client :
- src/api/client.ts : fetch vers /api, ajoute le jeton (localStorage "unimada.jeton"), lève une erreur avec le message
  JSON du serveur ; helper telecharger(url) pour les exports (fetch → blob → lien de téléchargement).
- src/contexte/Auth.tsx : utilisateur courant (GET /api/auth/moi), connexion, déconnexion.
- src/composants/ : Bouton, Champ, Select, Carte, Tableau, Badge de statut, Alerte, Chargement, MiseEnPageBackOffice
  (menu selon le rôle ; ADMIN_UNIV voit tous les menus scolarité + communication + paramètres).
- src/pages/public/, src/pages/espace/, src/pages/admin/ (un fichier par page).
- vite.config.ts : proxy /api → http://localhost:4000.

Travaille en ISSUES, une par une. Pour chacune : crée une branche, code, vérifie `pnpm --filter ./client build`
sans erreur, fais un commit clair (~200 lignes max par commit), puis RÉSUME ce que tu as fait et ATTENDS mon « ok ».

F1 — Socle : Vite/React/Tailwind/Router/Query, client API, contexte d'authentification, composants de base,
     PageConnexion (/connexion) avec redirection selon le rôle, routes protégées par rôle.
F2 — Vitrine publique /u/:slug (UC06) : en-tête université, formations, concours ouverts (dates, places, frais),
     publications (épinglées d'abord), page publication /u/:slug/publications/:id (texte multi-lignes conservé),
     FAQ en accordéon, formulaire « Poser une question » (UC19). Page /verifier/:code et /verifier (saisie du code) (UC13).
     La vitrine affiche aussi l'HISTORIQUE de l'université (année de fondation, adresse, site web) et, pour chaque
     mention (filière), sa description et ses parcours ; page parcours /u/:slug/parcours/:id (description, débouchés,
     conditions d'admission, concours ouverts).
     Page d'accueil / : liste simple des universités de démo (liens /u/eni, /u/ist).
F3 — Candidature (UC07 + UC21) : /u/:slug/concours/:id (détail + formulaire si inscriptionsOuvertes). Après dépôt :
     enregistrer le jeton reçu, afficher le n° de dossier, puis l'étape « Pièces justificatives » : composant
     DepotPieces réutilisable (une ligne par pièce attendue : acte de naissance, CIN, relevé de notes du bac, diplôme ou
     attestation du bac ; bouton choisir/remplacer le fichier, PDF/JPG/PNG ≤ 5 Mo vérifié AVANT envoi, upload en
     multipart vers POST /api/moi/pieces avec barre de progression, statut DEPOSEE/VALIDEE/REFUSEE + motif),
     puis le bouton « Payer avec Mobile Money ».
F4 — Paiement (UC08) : composant BoutonPayer({candidatureId} | {inscriptionId}) → POST /api/paiements → window.location = url.
     Page /paiement/retour?paiement=id : POST /retour une seule fois, puis GET toutes les 2 s (60 s max) ;
     REUSSI → succès + lien vers le reçu ; ECHOUE → message + « Réessayer » ; délai dépassé → « confirmation en cours,
     vous recevrez un email ». Ne JAMAIS considérer la redirection comme une preuve de paiement.
F5 — Espace candidat/étudiant /espace (UC11, UC12) : candidatures (statut, résultat), bouton Payer si EN_ATTENTE_PAIEMENT,
     bouton « Finaliser mon inscription » si ADMIS et résultats publiés → FICHE D'INSCRIPTION (sexe, lieu de naissance,
     nationalité, nom du père, nom de la mère, établissement d'origine, adresse, personne à contacter) →
     POST /api/moi/inscriptions → page imprimable de la fiche (/espace/inscriptions/:id/fiche, A4, zone de signature)
     → DepotPieces pour PHOTO_IDENTITE et FICHE_INSCRIPTION_SIGNEE → BoutonPayer inscription (désactivé tant que
     les 2 pièces manquent). Section « Mes pièces » (statuts et motifs de refus, possibilité de remplacer).
     Matricule, paiements, documents, publications ciblées.
     Page imprimable /espace/documents/:id : reçu ou certificat de scolarité, QR code vers {origin}/verifier/{code},
     bouton Imprimer (CSS @media print propre).
F6 — Back-office scolarité : Tableau de bord (UC14 : cartes indicateurs + tableau par concours), Concours (UC05 :
     liste, formulaire, publier, clôturer), Candidatures d'un concours (UC10 : filtres, panneau « Pièces » par candidat (GET /api/pieces/candidatures/:cid,
     aperçu du fichier via /api/pieces/:id/fichier en blob, valider / refuser chaque pièce avec motif, pièces manquantes
     en rouge), valider/rejeter le dossier avec motif,
     saisie des notes en tableau, bouton « Publier les résultats » avec confirmation), Listes Candidats / Étudiants
     (UC15 : filtres, recherche, boutons Exporter Excel / CSV), Paiements (UC14 : filtres, total, anomalies en rouge,
     « marquer remboursé »).
F7 — Back-office communication : Publications (UC16 : formulaire avec audience et cible dynamique, publier/épingler,
     dépublier, supprimer), FAQ (UC18), Questions des visiteurs (UC20 : répondre, archiver, ajouter à la FAQ),
     Emails groupés (UC17 : cible → nombre de destinataires → objet/message → envoi ; historique avec compteurs).
F8 — Administration : Paramètres université (présentation, historique, année de fondation, adresse, site web,
     contact) + mentions/filières (description) + parcours (description, débouchés, conditions d'admission)
     + personnel (UC03, UC04) pour ADMIN_UNIV ;
     Universités (UC02 : créer avec admin, afficher le mot de passe provisoire, suspendre/réactiver) pour SUPER_ADMIN.
     Finitions : états vides, chargement, erreurs, responsive. Vérifie tout le parcours avec le faux Papi
     (voir README) et liste-moi les pages à capturer pour le mémoire.
```

## Lancer le projet pendant que Claude Code travaille (WSL)

```bash
# Terminal 1 : base de données (une seule fois)
sudo service postgresql start
# Terminal 2 : faux Papi
pnpm faux-papi
# Terminal 3 : API + client
pnpm dev
```
