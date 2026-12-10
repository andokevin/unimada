# Maîtriser UniMada — dossier de préparation à l'entretien

> Document de révision. Chaque affirmation cite sa preuve sous la forme `chemin/fichier:ligne`.
> Quand une chose n'existe pas dans le dépôt, c'est écrit : **« Non trouvé dans le code »**.
> Vérifications faites le 26/11/2026 sur le commit `4035c41` (branche `main`).

---

## 1. Fiche d'identité

### Le problème, en 3 phrases

1. Dans les universités malgaches, le candidat se déplace pour déposer son dossier, puis pour payer à la banque ou à la caisse. La scolarité ressaisit tout dans Excel. Résultat : des files d'attente, des dossiers perdus et des reçus falsifiables (`docs/01-analyse-besoins.md:11-17`).
2. UniMada est une plateforme **SaaS multitenant** : une seule application sert plusieurs universités, et chacune a sa vitrine, ses concours, ses candidats et ses paiements, isolés des autres (`README.md:3`).
3. Elle s'adresse aux **candidats et étudiants** (candidature, pièces, paiement Mobile Money, documents vérifiables) et au **personnel des universités** (scolarité, communication, administration) (`server/src/lib/securite.ts:5`).

> **SaaS** (*Software as a Service*) : un logiciel loué en ligne, pas installé chez le client. Analogie : Netflix plutôt qu'un DVD.
> **Multitenant** : une seule installation sert plusieurs clients (les *tenants*, ici les universités). Analogie : un immeuble avec plusieurs appartements fermés à clé.

### Stack exacte (versions lues dans les `package.json`)

| Couche | Outil | Version | Preuve |
|---|---|---|---|
| Gestionnaire de paquets | pnpm (monorepo) | 9.15.0 | `package.json:13`, `pnpm-workspace.yaml` |
| Runtime | Node.js | 20+ demandé ; v24.22.0 installé sur la machine | `README.md:11` ; commande `node -v` |
| Langage | TypeScript | 5.6.3 | `server/package.json:40`, `client/package.json:28` |
| Serveur HTTP | Express | 4.21.1 | `server/package.json:21` |
| ORM | drizzle-orm / drizzle-kit | 0.36.4 / 0.28.1 | `server/package.json:19,38` |
| Pilote PostgreSQL | pg | 8.13.1 | `server/package.json:26` |
| Base de données | PostgreSQL | 17 (image `postgres:17-alpine`) | `docker-compose.yml:4` |
| Validation | zod | 3.23.8 | `server/package.json:28` |
| Auth | jsonwebtoken / bcryptjs | 9.0.2 / 2.4.3 | `server/package.json:24,16` |
| Sécurité HTTP | helmet / cors / express-rate-limit | 8.0.0 / 2.8.5 / 7.4.1 | `server/package.json:23,17,22` |
| Upload / images | multer / sharp | 1.4.5-lts.1 / 0.33.5 | `server/package.json:25,27` |
| Export Excel | exceljs | 4.4.0 | `server/package.json:20` |
| Front | React / react-dom / react-router-dom | 18.3.1 / 18.3.1 / 6.28.0 | `client/package.json:17-19` |
| Données côté front | @tanstack/react-query | 5.59.20 | `client/package.json:15` |
| QR code | qrcode.react | 4.1.0 | `client/package.json:16` |
| Build front / CSS | Vite / Tailwind CSS | 5.4.11 / 3.4.15 | `client/package.json:29,27` |
| Services externes | Papi.mg (paiement), Brevo (emails) | API HTTP via `fetch` | `server/src/lib/papi.ts:29`, `server/src/lib/brevo.ts:13` |

**Absents de la stack** : Redis, file de tâches (BullMQ…), WebSocket, LLM, base vectorielle. Recherche `redis|bullmq|websocket|socket.io|openai|anthropic|llm|embedding|pgvector|mcp` dans `server/src`, `client/src`, `package.json` et `docs/*.md` : **aucun résultat**.

---

## 2. Architecture

### Arborescence commentée

```
unimada/
├── package.json              # Monorepo pnpm : scripts dev / build / db:migrate / db:seed / faux-papi
├── docker-compose.yml        # PostgreSQL 17 seul, port hôte 5434 (docker-compose.yml:14)
├── docker/postgres/init.sql  # Crée le rôle « unimada » NON superutilisateur + bases unimada et unimada_test
├── .env.example              # Variables : DATABASE_URL, JWT_SECRET, PAPI_*, BREVO_*
├── server/                   # API Express + TypeScript
│   ├── drizzle.config.ts     # Config des migrations (schéma → dossier drizzle/)
│   ├── drizzle/              # 6 migrations SQL : 0000_init … 0005_rls_journal_consultation
│   │   ├── 0001_rls_multitenant.sql     # ★ Politiques Row-Level Security
│   ├── scripts/
│   │   ├── faux-papi.ts      # Simulateur de Papi (port 4010) : succès / échec / mauvais montant
│   │   └── test-parcours.sh  # Test de bout en bout (curl + jq)
│   └── src/
│       ├── index.ts          # Démarre le serveur (app.listen)
│       ├── app.ts            # Middlewares globaux + montage des 10 routeurs
│       ├── config/env.ts     # Variables d'environnement validées par Zod au démarrage
│       ├── db/
│       │   ├── schema.ts     # 16 tables + 21 enums (Drizzle)
│       │   ├── index.ts      # ★ Pool pg, Proxy « db », AsyncLocalStorage, dansTenant()
│       │   └── seed.ts       # Données de démo : 2 universités (ENI, IST), comptes, concours
│       ├── middlewares/
│       │   ├── auth.ts       # authentifier (JWT), autoriser (RBAC), universiteDe
│       │   ├── tenant.ts     # ★ tenantDuJeton, tenantDuSlug, tenantSysteme
│       │   └── erreurs.ts    # Gestionnaire d'erreurs central + asyncH
│       ├── lib/
│       │   ├── securite.ts   # JWT, SHA-256, comparaison à temps constant, codes de vérification
│       │   ├── papi.ts       # Client Papi (création de lien, lecture de notification)
│       │   ├── brevo.ts      # Envoi d'emails (simulé si pas de clé)
│       │   ├── images.ts     # Upload d'images publiques → WebP (sharp)
│       │   ├── export.ts     # XLSX (exceljs) et CSV
│       │   └── erreurs.ts    # AppError + 401/403/404/409/422
│       └── modules/          # Un dossier par domaine : controller (HTTP) + service (règles)
│           ├── auth/         # UC01 connexion
│           ├── public/       # UC06 vitrine, UC07 candidature, UC13 vérification, UC19 question, annuaire
│           ├── administration/ # UC02 universités, UC03 paramétrage, UC04 personnel
│           ├── concours/     # UC05 concours, UC10 décisions / notes / résultats
│           ├── paiement/     # ★ UC08 payer, UC09 webhook Papi
│           ├── pieces/       # UC21 dépôt de pièces + contrôle par la scolarité
│           ├── espace/       # UC11 inscription, UC12 dossier
│           ├── gestion/      # UC14 tableau de bord, UC15 listes/exports, UC22 fiche personne
│           └── communication/ # UC16 publications, UC17 emails groupés, UC18 FAQ, UC20 réponses
├── client/                   # React + Vite + Tailwind
│   ├── vite.config.ts        # Proxy /api → localhost:4000
│   └── src/
│       ├── App.tsx           # Routes, pages chargées à la demande (lazy)
│       ├── api/              # client.ts (fetch + jeton) et un fichier de requêtes par domaine
│       ├── contexte/Auth.tsx # Session utilisateur côté front
│       ├── composants/       # UI réutilisable (RouteProtegee, DepotPieces, BoutonPayer…)
│       └── pages/            # public/, espace/, admin/
└── docs/                     # Analyse (27 règles RG), conception 2TUP, API.md, diagrammes UML (PlantUML)
```

Taille mesurée avec `wc -l` : **2 737 lignes** TypeScript côté serveur (`server/src`) et **7 267 lignes** TS/TSX côté client (`client/src`).

### Diagramme des composants

```mermaid
flowchart LR
  U[Navigateur<br/>React 18 + Vite] -->|1. /api/* via proxy Vite| API[API Express<br/>app.ts]
  API --> MW[Middlewares<br/>helmet, cors, authentifier,<br/>autoriser, tenant*]
  MW --> CTRL[Contrôleurs<br/>validation Zod]
  CTRL --> SVC[Services métier]
  SVC -->|2. SQL via Proxy db<br/>+ AsyncLocalStorage| PG[(PostgreSQL 17<br/>+ Row-Level Security)]
  SVC -->|3. POST payment-links| PAPI[Papi.mg<br/>Mobile Money]
  U -->|4. redirection vers la page de paiement| PAPI
  PAPI -->|5. webhook POST /api/paiements/notification| API
  PAPI -->|6. redirection successUrl| U
  SVC -->|7. POST /v3/smtp/email| BREVO[Brevo<br/>emails]
  SVC -->|8. écriture fichiers| FS[(Disque<br/>uploads/&lt;universiteId&gt;/)]
```

Explication de chaque flèche :

1. **Navigateur → API.** En développement, Vite relaie `/api` vers le port 4000 (`client/vite.config.ts:9`). Le jeton JWT part dans l'en-tête `Authorization` (`client/src/api/client.ts:27-30`).
2. **Services → PostgreSQL.** Les services appellent un objet `db` qui renvoie la connexion du tenant de la requête en cours (`server/src/db/index.ts:21-27`). La RLS filtre ensuite chaque ligne (`server/drizzle/0001_rls_multitenant.sql:22-24`).
3. **Services → Papi.** Création d'un lien de paiement par `fetch` avec un délai maximal de 20 s (`server/src/lib/papi.ts:29-45`).
4. **Navigateur → Papi.** Le front redirige le candidat vers l'URL renvoyée par l'API (`docs/API.md:34`).
5. **Papi → API (webhook).** Papi notifie le résultat sur une route publique, authentifiée par deux secrets (`server/src/modules/paiement/paiement.controller.ts:12-15`).
6. **Papi → Navigateur.** Retour sur `/paiement/retour`. Cette redirection **ne prouve rien** (`server/src/modules/paiement/paiement.service.ts:80`).
7. **Services → Brevo.** Les emails partent « sans attendre » après l'opération métier (`server/src/lib/brevo.ts:33`).
8. **Services → disque.** Pièces dans `uploads/<universiteId>/`, images publiques dans `uploads/<universiteId>/public/` (`server/src/modules/pieces/pieces.service.ts:57`, `server/src/lib/images.ts:27`).

**Pas de cache ni de file de tâches** : Non trouvé dans le code.

### Chaîne fixe d'une requête protégée

`authentifier` (JWT) → `autoriser(rôles)` → `tenantDuJeton` / `tenantDuSlug` / `tenantSysteme` → contrôleur (Zod) → service → `db` (connexion du tenant) → `gererErreurs` en cas d'erreur.
Preuves : `docs/02-conception.md:63`, `server/src/modules/espace/espace.controller.ts:10`, `server/src/app.ts:36`.

---

## 3. Fonctionnalités

76 endpoints HTTP : 75 dans les modules et `GET /api/sante` (`server/src/app.ts:23`). Décompte par module : administration 15, communication 18, concours 10, public 9, gestion 7, pièces 6, espace 4, paiement 4, auth 2.

Format des erreurs, commun à tout : `{ "code": "...", "message": "..." }` (`server/src/middlewares/erreurs.ts:6-18`). Codes : 400 `VALIDATION` (Zod), 401 `NON_AUTORISE`, 403 `INTERDIT`, 404 `INTROUVABLE`, 409 `CONFLIT`, 422 `REGLE_METIER`, 500 `ERREUR_INTERNE` (`server/src/lib/erreurs.ts:8-12`).

### F1. Connexion (UC01)

- **Pour l'utilisateur** : se connecter avec email + mot de passe et recevoir un jeton valable 24 h.
- **Endpoints** : `POST /api/auth/connexion` et `GET /api/auth/moi`.
  - Entrée : `{ "email": "scolarite@eni.mg", "motDePasse": "Unimada2026!" }`
  - Sortie : `{ "jeton": "eyJhbGci...", "utilisateur": { "id": "…", "role": "SCOLARITE", "universiteId": "…", "email": "…" } }` (le hash du mot de passe est retiré : `server/src/modules/auth/auth.service.ts:8-11`).
- **Chemin dans le code** :
  1. Limiteur : 5 échecs par 15 min et par IP (`server/src/modules/auth/auth.controller.ts:12-15`).
  2. `tenantSysteme` : l'email est cherché dans toutes les universités (`auth.controller.ts:20`).
  3. Zod valide le corps (`auth.controller.ts:17,21`).
  4. `connecter()` lit l'utilisateur et compare avec bcrypt (`auth.service.ts:14-16`).
  5. Contrôles : compte actif (`:19`), université non suspendue (`:20-23`).
  6. `ouvrirSession()` signe le JWT `{ id, role, universiteId }` (`auth.service.ts:27-30`, `server/src/lib/securite.ts:8`).
- **Erreurs** : 401 `IDENTIFIANTS` (même message si l'email ou le mot de passe est faux, `auth.service.ts:15-18`) ; 403 compte désactivé ; 403 université suspendue ; 429 `TROP_DE_TENTATIVES`.

### F2. Annuaire des universités (page d'accueil)

- **Pour l'utilisateur** : chercher une université par nom, sigle ou mention, sans tenir compte des accents.
- **Endpoint** : `GET /api/public/universites?q=genie&type=PUBLIQUE&statut=ouverts&page=1`
  - Sortie : `{ "universites": [{ "slug": "eni", "sigle": "ENI", "concoursOuverts": 2, "fraisMin": 20000, "mentions": ["Informatique", …] }], "total": 1, "page": 1, "pages": 1, "parPage": 6, "indicateurs": {…}, "mentions": [...] }`
- **Chemin** : `server/src/modules/public/public.controller.ts:16-22` → `annuaire()` (`server/src/modules/public/public.service.ts:30-75`). Les agrégats sont calculés en SQL (`:36-43`). Le filtre texte et la pagination se font en mémoire (`:55-64`). La normalisation retire les accents (`:23`).
- **Erreurs** : 400 si `type` est invalide (vérifié par le test E2E : « type invalide → VALIDATION »).

### F3. Vitrine publique d'une université (UC06)

- **Pour l'utilisateur** : voir la présentation, les formations, les concours ouverts, les publications et la FAQ d'une université.
- **Endpoints** : `GET /api/public/u/:slug`, `…/concours/:id`, `…/parcours/:id`, `…/publications/:id`, et `GET /api/public/images/:universiteId/:fichier`.
- **Chemin** :
  1. `tenantDuSlug` transforme le slug en université et vérifie qu'elle est ACTIVE (`server/src/middlewares/tenant.ts:34-44`).
  2. Toutes les requêtes suivantes s'exécutent dans le contexte RLS de cette université (`tenant.ts:40`).
  3. `vitrine()` lit les formations, les concours OUVERT, les publications PUBLIEE + PUBLIC (épinglées d'abord) et la FAQ publiée (`public.service.ts:78-102`).
- **Erreurs** : 404 université introuvable ou suspendue (`tenant.ts:38`) ; 404 concours en BROUILLON (`public.service.ts:108`).

### F4. Dépôt de candidature (UC07) ★

- **Pour l'utilisateur** : s'inscrire à un concours. Le compte candidat est créé au passage, et la personne est connectée tout de suite.
- **Endpoint** : `POST /api/public/u/:slug/concours/:id/candidatures`
  - Entrée : `{ "nom": "Rabe", "prenom": "Test", "dateNaissance": "2007-01-01", "email": "a@test.mg", "telephone": "0341230001", "motDePasse": "motdepasse1", "serieBac": "C", "anneeBac": 2026 }`
  - Sortie (201) : `{ "candidature": { "id": "…", "numeroDossier": "ENI-2026-000001-FAD1", "statut": "EN_ATTENTE_PAIEMENT" }, "jeton": "…", "utilisateur": {…} }`
- **Chemin** :
  1. Zod : téléphone malgache `0(32|33|34|37|38)` + 7 chiffres, mot de passe ≥ 8 (`public.controller.ts:50-55`).
  2. Le concours doit être OUVERT et la date du jour comprise entre l'ouverture et la clôture (`public.service.ts:128-132`).
  3. Transaction (`:136`) : si l'email existe, il doit s'agir d'un candidat/étudiant de la même université avec le bon mot de passe (`:139-142`). Sinon, le compte est créé (`:144-147`).
  4. Numéro de dossier `SIGLE-ANNÉE-000123-XXXX` calculé par `count(*)` (`:150-152`).
  5. Insertion de la candidature (`:153-155`), puis email sans attendre (`:158-163`).
  6. Ouverture de session (`:164`).
- **Erreurs** : 404 concours ; 422 inscriptions fermées ; 409 `COMPTE_EXISTANT` ; 409 doublon (même concours ou email déjà pris) grâce à l'index unique `(concours, candidat)` (`server/src/db/schema.ts:116`, `public.service.ts:166`).

```mermaid
sequenceDiagram
  actor C as Candidat
  participant F as Front React
  participant A as API (public.controller)
  participant T as tenantDuSlug
  participant S as public.service
  participant DB as PostgreSQL (RLS)
  participant B as Brevo
  C->>F: remplit le formulaire
  F->>A: POST /api/public/u/eni/concours/:id/candidatures
  A->>T: slug "eni"
  T->>DB: contexte SYSTEME : SELECT universite WHERE slug
  T->>DB: nouvelle connexion, set_config(app.universite_id = ENI)
  A->>A: Zod (téléphone, mot de passe…)
  A->>S: deposerCandidature()
  S->>DB: concours OUVERT et dans les dates ?
  S->>DB: BEGIN
  S->>DB: utilisateur existe ? sinon INSERT (bcrypt)
  S->>DB: count(candidatures) → n° de dossier
  S->>DB: INSERT candidature
  S->>DB: COMMIT
  S--)B: email « Candidature enregistrée » (sans attendre)
  S-->>F: 201 { candidature, jeton, utilisateur }
  F->>F: stocke le jeton → espace candidat
```

### F5. Pièces justificatives (UC21) et contrôle (UC10)

- **Pour l'utilisateur** : le candidat dépose CIN, acte de naissance, relevé et diplôme du bac. L'étudiant dépose sa photo et sa fiche signée. La scolarité valide ou refuse chaque pièce.
- **Endpoints** : `POST /api/moi/pieces` (multipart : `fichier`, `type`, `candidatureId` OU `inscriptionId`), `GET /api/moi/pieces`, `GET /api/moi/pieces/:id/fichier` ; scolarité : `GET /api/pieces/candidatures/:cid` → `{ pieces: [...], manquantes: [] }`, `GET /api/pieces/:id/fichier`, `POST /api/pieces/:id/decision` `{ "statut": "REFUSEE", "motif": "Illisible" }`.
- **Chemin** :
  1. Multer écrit dans le dossier temporaire, 5 Mo et 1 fichier maximum (`server/src/modules/pieces/pieces.controller.ts:12`).
  2. Zod impose candidature **ou** inscription, pas les deux (`pieces.controller.ts:22-25`).
  3. `deposer()` vérifie le type MIME (`pieces.service.ts:53`), le propriétaire et l'état du dossier (`:34-49`).
  4. Le fichier est déplacé dans `uploads/<universiteId>/<uuid>.<ext>` (`:57-60`). En cas d'erreur `EXDEV` (sous WSL), il est copié puis supprimé (`:23-31`).
  5. L'ancienne pièce du même type est supprimée en base et sur disque (`:63-64`).
  6. Le chemin disque n'est jamais renvoyé au client (`sansChemin`, `:76-79`).
- **Règle RG26** : `verifierDossierComplet()` bloque la validation d'une candidature et le paiement d'une inscription tant qu'il manque une pièce ou qu'une pièce est refusée (`pieces.service.ts:113-119`).
- **Erreurs** : 413 `FICHIER_TROP_GROS` (`pieces.controller.ts:28`), 400 `FICHIER_MANQUANT`, 422 format refusé, 422 dossier déjà examiné, 422 motif de refus obligatoire (`pieces.service.ts:105`), 404 pièce d'un autre utilisateur ou d'une autre université (`:88-93`).

### F6. Paiement Mobile Money (UC08) et webhook Papi (UC09) ★★

- **Pour l'utilisateur** : payer les frais de concours ou d'inscription par MVola, Orange Money, Airtel Money ou carte (`server/src/db/schema.ts:18`), puis recevoir un reçu vérifiable.
- **Endpoints** :
  - `POST /api/paiements` `{ "candidatureId": "…" }` ou `{ "inscriptionId": "…" }` → 201 `{ "paiementId": "…", "url": "https://…/payer/…", "montant": 20000 }` (`paiement.service.ts:85`).
  - `POST /api/paiements/:id/retour` → 204.
  - `GET /api/paiements/:id` → `{ "statut": "REUSSI", "objet": "FRAIS_CONCOURS", "montant": 20000, "methode": "MVOLA", "recuId": "…" }` (`paiement.service.ts:105-106`).
  - `POST /api/paiements/notification?paiement=<id>&jeton=<secret>` (appelé par Papi) → `{ "recu": true }`.
- **Chemin, côté demande** (`server/src/modules/paiement/paiement.service.ts`) :
  1. `chargerCible()` relit l'objet en base et **calcule le montant côté serveur** (`:21-40`, RG12). Pour une inscription, il vérifie d'abord les pièces (`:37`).
  2. Minimum de 300 Ar imposé par Papi (`:44`, `server/src/lib/papi.ts:8`).
  3. Anti double clic (RG16) : un lien EN_ATTENTE de moins de 30 s, jamais visité et de même montant est renvoyé tel quel. Sinon il est marqué ECHOUE « remplacé » (`:47-55`).
  4. Génère un jeton secret aléatoire et n'en stocke que l'empreinte SHA-256 (`:58`, `:63`).
  5. INSERT du paiement. Deux demandes simultanées se heurtent à l'index unique partiel → 409 `PAIEMENT_EN_COURS` (`:60-69`, `schema.ts:162-163`).
  6. Appel à Papi **hors transaction** (`:74-82`). La `notificationUrl` contient l'id du paiement et le jeton (`:79`).
  7. Enregistre l'URL et l'empreinte du `notificationToken` renvoyé par Papi (`:83-84`).
  8. Si Papi échoue : paiement ECHOUE et erreur 502 (`:86-90`, `papi.ts:46-55`).
- **Chemin, côté webhook** :
  1. Route publique en contexte SYSTEME (`paiement.controller.ts:12`).
  2. Vérifie le jeton de l'URL par comparaison à temps constant. Même réponse 401 si le paiement est inconnu ou si le jeton est faux (`paiement.service.ts:114-122`).
  3. Schéma de notification **permissif** : un 400 ferait perdre un vrai paiement (`papi.ts:59-73`).
  4. Deuxième secret : le `notificationToken` (`:129-132`). Puis cohérence de la référence (`:133`).
  5. Statut Papi traduit en succès, échec, attente ou inconnu (`papi.ts:77-83`). Échec → ECHOUE si le paiement était encore EN_ATTENTE (`:137-141`).
  6. Succès : déjà traité → on ne fait rien (`:143`). Montant ou devise faux → ANOMALIE (`:144-145`, RG13/RG15).
  7. `encaisser()` : **transaction avec mise à jour conditionnelle** `WHERE statut = depuis`. Zéro ligne modifiée = déjà encaissé (`:160-166`, RG14).
  8. `appliquerPaiement()` : candidature → PAYEE, ou inscription → VALIDEE + matricule + rôle ETUDIANT + certificat. Dans tous les cas, émission d'un REÇU avec code de vérification (`:179-212`, `:215-229`).
  9. Objet déjà payé → ANOMALIE « paiement en trop » (`:168-172`). Email de confirmation hors transaction (`:175`).
- **Côté front** : retour signalé une seule fois, puis lecture du statut toutes les 2 s pendant 60 s maximum (`client/src/api/paiements.ts:5-6`, `client/src/pages/public/PageRetourPaiement.tsx:33-39`).
- **Erreurs** : 404 objet introuvable, 422 déjà payé, 422 dossier incomplet, 422 montant < 300, 409 `PAIEMENT_EN_COURS`, 502 `PAPI_INJOIGNABLE` / `PAPI_ERREUR` / `PAPI_REPONSE_INVALIDE`, 401 notification non authentifiée.

```mermaid
sequenceDiagram
  actor C as Candidat
  participant F as Front React
  participant A as API Express
  participant DB as PostgreSQL (RLS)
  participant P as Papi.mg
  participant B as Brevo
  C->>F: clic « Payer »
  F->>A: POST /api/paiements { candidatureId }
  A->>DB: chargerCible() — montant lu en base (RG12)
  A->>DB: lien EN_ATTENTE < 30 s non visité ? (RG16)
  A->>DB: INSERT paiement EN_ATTENTE (jetonHash = SHA-256)
  A->>P: POST /dashboard/api/payment-links (notificationUrl?paiement&jeton)
  P-->>A: { paymentLink, notificationToken }
  A->>DB: UPDATE urlPaiement, notificationTokenHash
  A-->>F: 201 { paiementId, url, montant }
  F->>P: redirection vers la page Papi
  C->>P: valide sur son téléphone (MVola…)
  P->>A: POST /api/paiements/notification?paiement&jeton
  A->>DB: contexte SYSTEME, lecture du paiement
  A->>A: jeton OK ? notificationToken OK ? montant + devise MGA OK ?
  A->>DB: BEGIN ; UPDATE paiement SET REUSSI WHERE statut = EN_ATTENTE
  A->>DB: UPDATE candidature → PAYEE ; INSERT document RECU
  A->>DB: COMMIT
  A-->>P: 200 { recu: true }
  A--)B: email « Paiement reçu » (sans attendre)
  P-->>F: redirection successUrl /paiement/retour
  F->>A: POST /api/paiements/:id/retour (une seule fois)
  loop toutes les 2 s, 60 s maximum
    F->>A: GET /api/paiements/:id
    A-->>F: { statut, recuId }
  end
```

> L'ordre réel entre la notification et la redirection n'est pas garanti. C'est la raison du *polling* : le front attend la vérité du serveur.

### F7. Gestion des concours (UC05)

- **Pour l'utilisateur** : la scolarité crée un concours en brouillon, le modifie, le publie, puis le clôt.
- **Endpoints** : `GET/POST /api/concours`, `GET/PUT /api/concours/:id`, `POST /api/concours/:id/publier`, `POST /api/concours/:id/cloturer`.
  - Entrée : `{ "titre": "Concours L1", "parcoursId": "…", "niveau": "L1", "anneeUniversitaire": "2026-2027", "nbPlaces": 3, "dateOuverture": "2026-12-01", "dateCloture": "2026-12-20", "dateEpreuve": "2027-01-05", "fraisConcours": 20000, "fraisInscription": 150000 }`
- **Chemin** : Zod (`server/src/modules/concours/concours.controller.ts:15-21`) → `verifier()` : ouverture < clôture < épreuve et frais ≥ 300 (`concours.service.ts:17-23`) → le parcours doit appartenir à l'université (`:49`) → INSERT en BROUILLON (`:50`). Machine à états : BROUILLON → OUVERT → CLOS (`:63-70`).
- **Erreurs** : 422 dates incohérentes, 422 frais trop bas, 422 modification hors brouillon (`:56`), 404 parcours d'une autre université.
- **Particularité** : la liste est aussi ouverte au rôle COMMUNICATION, pour cibler des campagnes (`concours.controller.ts:11-12`).

### F8. Traitement des candidatures, notes, classement et résultats (UC10) ★

- **Pour l'utilisateur** : la scolarité valide ou rejette les dossiers payés, saisit les notes, obtient un classement automatique et publie les résultats.
- **Endpoints** : `GET /api/concours/:id/candidatures?statut=`, `POST /api/concours/candidatures/:cid/decision` `{ "decision": "REJETEE", "motif": "Pièce illisible" }`, `PUT /api/concours/:id/notes` `{ "notes": [{ "candidatureId": "…", "note": 15 }] }`, `POST /api/concours/:id/resultats` → `{ "admis": 3, "listeAttente": 0 }`.
- **Chemin** :
  1. `decider()` : seules les candidatures payées sont étudiées (RG08), le motif est obligatoire pour un rejet, et la validation exige un dossier complet (`concours.service.ts:96-107`).
  2. `saisirNotes()` : une transaction met à jour les notes des candidatures validées (`:110-121`).
  3. `classer()` : tri par note décroissante. Sous 10/20 → NON_ADMIS. Sinon ADMIS dans la limite des places, puis LISTE_ATTENTE (`:123-141`, règle `:136`).
  4. `publierResultats()` : refuse s'il reste un candidat validé sans note (`:146-148`). En transaction : concours → RESULTATS_PUBLIES et publication PUBLIC épinglée **sans les notes** (RG22, `:153`, `:160-166`). Puis un email par candidat (`:174-181`).
- **Erreurs** : 422 résultats déjà publiés, 422 candidature non payée, 422 motif manquant, 422 dossier incomplet, 422 candidats sans note.

```mermaid
sequenceDiagram
  actor S as Scolarité
  participant A as API (concours.controller)
  participant SV as concours.service
  participant PS as pieces.service
  participant DB as PostgreSQL (RLS)
  participant B as Brevo
  S->>A: POST /concours/candidatures/:cid/decision { VALIDEE }
  A->>SV: decider()
  SV->>DB: candidature + concours (même université)
  SV->>PS: verifierDossierComplet() (RG26)
  PS-->>SV: OK ou 422 « pièce manquante »
  SV->>DB: UPDATE statut = VALIDEE
  S->>A: PUT /concours/:id/notes { notes[] }
  A->>SV: saisirNotes()
  SV->>DB: TX : UPDATE note pour chaque candidature
  SV->>SV: classer() : tri décroissant, seuil 10/20, nbPlaces
  SV->>DB: TX : UPDATE rang + ADMIS / LISTE_ATTENTE / NON_ADMIS
  SV-->>S: liste reclassée
  S->>A: POST /concours/:id/resultats
  A->>SV: publierResultats()
  SV->>DB: validés sans note ? → 422
  SV->>DB: TX : concours RESULTATS_PUBLIES + INSERT publication (sans notes)
  SV--)B: un email par candidat (sans attendre)
  SV-->>S: { admis, listeAttente }
```

### F9. Inscription administrative et matricule (UC11)

- **Pour l'utilisateur** : un admis remplit sa fiche, l'imprime, la signe, la dépose avec sa photo, puis paie. Il devient alors ETUDIANT avec un matricule.
- **Endpoints** : `POST /api/moi/inscriptions` (fiche), `GET /api/moi/inscriptions/:id/fiche` (données imprimables), puis `POST /api/moi/pieces` et `POST /api/paiements { inscriptionId }`.
- **Chemin** : `creerInscription()` exige ADMIS + résultats publiés (RG10, `server/src/modules/espace/espace.service.ts:22`). S'il existe déjà une inscription, elle est reprise (`:24`). Le matricule est attribué **au paiement**, dans `validerInscription()`, sous verrou consultatif (`paiement.service.ts:215-229`, verrou `:221`). Format `ANNÉE-PARCOURS-0001` (`:224`), puis rôle ETUDIANT (`:227`). Index unique `(universite, matricule)` (`schema.ts:138`).
- **Erreurs** : 404 candidature d'un autre ; 422 non admis ; 422 paiement refusé si pièces manquantes (vérifié par l'E2E : « RG26 paiement inscription sans pièces → REGLE_METIER »).

### F10. Espace candidat / étudiant (UC12)

- **Pour l'utilisateur** : voir sur une seule page ses candidatures, inscriptions, paiements, documents, pièces et les annonces qui le ciblent.
- **Endpoints** : `GET /api/moi/dossier`, `GET /api/moi/documents/:id`.
- **Chemin** : `dossier()` agrège 6 requêtes, toutes filtrées par `session.id` (`espace.service.ts:34-57`). `publicationsPour()` construit un `OR` d'audiences : PUBLIC, CANDIDATS d'un concours où la personne a postulé, ETUDIANTS de son parcours et de son niveau (`:60-77`).
- **Erreurs** : 404 document d'un autre titulaire (`:84-85`).

### F11. Documents vérifiables par QR code (UC13)

- **Pour l'utilisateur** : un employeur scanne le QR code d'un reçu ou d'un certificat et voit s'il est authentique.
- **Endpoint** : `GET /api/public/verifier/:code` → `{ "type": "CERTIFICAT_SCOLARITE", "numero": "CS-2026-IG-0001", "nom": "CANDIDAT1", "prenom": "Test", "universite": "…", "sigle": "ENI" }`.
- **Chemin** : le code fait 10 caractères tirés d'un alphabet sans 0/O ni 1/I (`server/src/lib/securite.ts:21-24`) et il est unique (`schema.ts:172`). La recherche se fait en contexte SYSTEME (`public.controller.ts:13`, `public.service.ts:172-182`). Le QR est dessiné côté front (`client/src/pages/espace/PageDocument.tsx:78-81`).
- **Erreurs** : 404 « il n'a pas été émis par UniMada ».

### F12. Tableau de bord, paiements et remboursement (UC14)

- **Endpoints** : `GET /api/gestion/tableau-de-bord`, `GET /api/gestion/paiements?statut&objet&du&au`, `POST /api/gestion/paiements/:id/rembourse`.
- **Chemin** : agrégats SQL avec `count(*) filter (where …)` (`server/src/modules/gestion/gestion.service.ts:13-17`), total encaissé limité aux paiements REUSSI (`:18-19`). Liste plafonnée à 500 lignes (`:49`). Un remboursement n'est possible que depuis ANOMALIE (`:55-60`).
- **Erreurs** : 422 « Seul un paiement en anomalie peut être marqué remboursé ».
- **Remarque** : le remboursement est un **marquage manuel**. Aucun appel de remboursement à Papi : Non trouvé dans le code.

### F13. Listes et exports Excel/CSV (UC15)

- **Endpoints** : `GET /api/gestion/listes/candidats`, `…/etudiants`, `GET /api/gestion/listes/(candidats|etudiants)/export?format=xlsx|csv&…`.
- **Chemin** : filtres et recherche `ilike` (`gestion.service.ts:79-115`). L'export est **journalisé** dans `journal_export` (`:124`). XLSX avec en-tête figé (`server/src/lib/export.ts:6-16`). CSV en UTF-8 avec BOM et séparateur `;` pour Excel en français (`export.ts:19-27`).
- **Erreurs** : 400 si la liste ou le format sont invalides (`gestion.controller.ts:38-39`).

### F14. Fiche complète d'une personne, avec journal des consultations (UC22)

- **Endpoint** : `GET /api/gestion/personnes/:utilisateurId`.
- **Chemin** : même 404 si l'id est invalide, si la personne est inconnue, si elle appartient à une autre université ou si ce n'est pas un candidat/étudiant (`gestion.controller.ts:29-31`, `server/src/modules/gestion/personnes.service.ts:16-20`). 5 requêtes en parallèle avec `Promise.all` (`:22`). Chaque consultation est **journalisée** (`:55`).

### F15. Publications ciblées et photos (UC16)

- **Endpoints** : `GET/POST /api/communication/publications`, `POST …/:id/publier` `{ epinglee }`, `POST …/:id/depublier`, `DELETE …/:id`, `POST/DELETE …/:id/image`.
- **Chemin** : une audience CANDIDATS exige un concours (`server/src/modules/communication/communication.service.ts:33`). La cible doit appartenir à l'université (`:20-26`). Les images sont décodées par sharp, redimensionnées à 1200 px et converties en WebP qualité 80 (`server/src/lib/images.ts:47-67`).
- **Erreurs** : 413 image > 3 Mo, 422 « Ce fichier n'est pas une image lisible » (`images.ts:60-62`).

### F16. Emails groupés (UC17)

- **Endpoints** : `POST /api/communication/campagnes/compter` → `{ "nombre": 12 }`, `POST /api/communication/campagnes`, `GET /api/communication/campagnes`.
- **Chemin** : `destinataires()` sélectionne les comptes actifs et dédoublonne par email (`communication.service.ts:144-160`). Envoi par lots de 50 avec `Promise.all`, **dans la requête HTTP** (`:174-182`). Compteurs envoyés/échecs enregistrés (`:183-185`).
- **Erreurs** : 422 aucun destinataire, 422 concours non choisi.

### F17. FAQ (UC18) et questions des visiteurs (UC19, UC20)

- **Endpoints** : `POST /api/public/u/:slug/questions` (5 par heure et par IP, `public.controller.ts:60-63`), `GET/POST/PATCH/DELETE /api/communication/faq…`, `POST /api/communication/questions/:id/reponse | archiver | faq`.
- **Chemin** : la réponse est une **écriture conditionnelle** `WHERE statut = 'NOUVELLE'`, donc elle n'est envoyée qu'une fois (`communication.service.ts:114-119`). Une question répondue peut être transformée en entrée de FAQ (`:135-139`).
- **Erreurs** : 429 `TROP_DE_QUESTIONS`, 422 « déjà traitée », 422 « Répondez d'abord ».

### F18. Administration de la plateforme (UC02, UC03, UC04)

- **Endpoints** : `GET/POST /api/admin/universites`, `PATCH /api/admin/universites/:id/statut` (SUPER_ADMIN) ; `PATCH /api/admin/universite`, mentions, parcours, personnel (ADMIN_UNIV) ; `GET /api/admin/structure`.
- **Chemin** : `creerUniversite()` crée en une transaction l'université et son ADMIN_UNIV avec un mot de passe provisoire aléatoire (`server/src/modules/administration/administration.service.ts:29-53`). Suspendre une université coupe sa vitrine et les connexions (`tenant.ts:38`, `auth.service.ts:22`).
- **Limite importante** : côté front, les écrans `parametres`, `personnel` et `universites` affichent une page « à venir » (`client/src/App.tsx:68-70`). Ces fonctions ne sont donc utilisables **que par l'API**.

---

## 4. Modèle de données

16 tables, 21 types énumérés (`server/src/db/schema.ts:8-30`). Toutes les clés primaires sont des UUID générés par la base (`schema.ts:32`).

| Table | Champs importants | Rôle | RLS |
|---|---|---|---|
| `universite` | `slug` unique, `type`, `statut` ACTIVE/SUSPENDUE | Registre des tenants (`schema.ts:35-51`) | **Non** (voulu) |
| `utilisateur` | `email` unique global, `role`, `universite_id` (null pour SUPER_ADMIN), `actif` | Comptes (`:53-65`) | Oui |
| `mention` | `(universite_id, code)` unique | Domaine de formation (`:67-73`) | Oui |
| `parcours` | `(mention_id, code)` unique, `image_url` | Formation précise (`:75-84`) | Oui, via `mention` |
| `concours` | dates, `nb_places`, frais, `statut` | Concours d'entrée (`:86-102`) | Oui |
| `candidature` | `numero_dossier` unique, `note`, `rang`, `statut`, `(concours, candidat)` unique | Dossier d'un candidat (`:104-116`) | Oui, via `concours` |
| `inscription` | `candidature_id` unique, `matricule` unique par université | Inscription administrative (`:118-138`) | Oui |
| `paiement` | `montant`, `statut`, `jeton_hash`, `notification_token_hash`, `reference_externe` unique, 2 index uniques partiels | Transaction Mobile Money (`:140-164`) | Oui |
| `document` | `type` RECU/CERTIFICAT, `code_verification` unique | Documents vérifiables (`:166-176`) | Oui |
| `publication` | `audience`, `concours_id`/`parcours_id`/`niveau` (ciblage), `epinglee`, `statut` | Actualités (`:178-194`) | Oui |
| `faq` | `ordre`, `publiee` | FAQ de la vitrine (`:196-203`) | Oui |
| `question_visiteur` | `statut`, `reponse`, `repondant_id` | Questions publiques (`:205-217`) | Oui |
| `campagne_email` | `cible`, compteurs envoyés/échecs | Historique des emails groupés (`:219-234`) | Oui |
| `journal_export` | `filtres` (jsonb), `nb_lignes` | Traçabilité des exports (`:236-245`) | Oui |
| `piece_justificative` | `type`, `chemin`, `statut`, `motif_refus` | Fichiers des dossiers (`:248-262`) | Oui (`0002_pieces_et_infos.sql:58-63`) |
| `journal_consultation` | `utilisateur_id` (qui consulte), `personne_id` (qui est consulté) | Traçabilité RGPD-like (`:265-271`) | Oui (`0005_…sql:1-6`) |

État vérifié directement dans PostgreSQL (`pg_class.relrowsecurity` / `relforcerowsecurity`) : **15 tables avec RLS active et forcée**, `universite` sans RLS.

```mermaid
erDiagram
  universite ||--o{ utilisateur : "rattache"
  universite ||--o{ mention : "propose"
  mention ||--o{ parcours : "contient"
  universite ||--o{ concours : "organise"
  parcours ||--o{ concours : "porte sur"
  concours ||--o{ candidature : "reçoit"
  utilisateur ||--o{ candidature : "candidat"
  candidature ||--o| inscription : "au plus une"
  utilisateur ||--o{ inscription : "etudiant"
  parcours ||--o{ inscription : "dans"
  universite ||--o{ paiement : "encaisse"
  utilisateur ||--o{ paiement : "paye"
  candidature ||--o{ paiement : "frais concours"
  inscription ||--o{ paiement : "frais inscription"
  paiement ||--o{ document : "recu"
  inscription ||--o{ document : "certificat"
  utilisateur ||--o{ document : "titulaire"
  universite ||--o{ publication : "publie"
  utilisateur ||--o{ publication : "auteur"
  concours ||--o{ publication : "cible"
  parcours ||--o{ publication : "cible"
  universite ||--o{ faq : "a"
  universite ||--o{ question_visiteur : "recoit"
  universite ||--o{ campagne_email : "envoie"
  universite ||--o{ journal_export : "trace"
  utilisateur ||--o{ piece_justificative : "proprietaire"
  candidature ||--o{ piece_justificative : "dossier"
  inscription ||--o{ piece_justificative : "dossier"
  utilisateur ||--o{ journal_consultation : "consulte ou est consulte"
  universite ||--o{ journal_consultation : "trace"
```

---

## 5. Zoom sur les notions techniques

### 5.0 Ce qui n'est PAS dans ce projet

| Notion | Statut |
|---|---|
| RAG, chunking, embeddings, BM25, RRF, budget de tokens | Non trouvé dans le code |
| Serveur MCP et outils | Non trouvé dans le code |
| Appel à un LLM, text-to-SQL, garde SQL, autocorrection | Non trouvé dans le code |
| ETL, modèle en étoile | Non trouvé dans le code |
| WebSocket (le front fait du *polling*) | Non trouvé dans le code |
| Cache Redis, BullMQ / file de tâches | Non trouvé dans le code |
| CSP personnalisée | Non trouvé dans le code (seulement `helmet()` par défaut, `server/src/app.ts:19`) |
| Sac à dos, Pareto, tri topologique | Non trouvé dans le code |

**À retenir pour un poste « IA, RAG & MCP »** : ce projet ne prouve pas de compétence IA. Il prouve des bases back-end solides, que l'on retrouve ensuite dans un système RAG ou MCP : isolation multitenant, sécurité des intégrations externes, idempotence, transactions et validation des entrées. Voir 5.15.

---

### 5.1 Multitenant en base partagée

**Définition.** Toutes les universités partagent les mêmes tables. Chaque ligne porte un `universite_id`. Analogie : un classeur commun où chaque feuille porte le nom de son propriétaire.

**Ici.** Le tenant ne vient **jamais** du client. Il vient du **jeton** pour le back-office et l'espace candidat, du **slug** pour la vitrine, ou du contexte **SYSTEME** pour quelques cas transverses (`server/src/middlewares/tenant.ts:26-49`).

```ts
// server/src/middlewares/auth.ts:36-40
export function universiteDe(req: Request): string {
  const u = req.session?.universiteId;          // lu dans le JWT signé, pas dans le body
  if (!u) throw Interdit("Aucune université associée à ce compte"); // pas d'université → 403
  return u;                                     // utilisé ensuite par chaque service (niveau 1)
}
```

**Pourquoi.** C'est le modèle le plus simple à opérer pour quelques dizaines d'universités : une base, un schéma, des migrations uniques (`server/src/modules/public/public.service.ts:27-28` évoque « quelques dizaines »).
**Alternatives.** Un schéma PostgreSQL par université (isolation plus forte, migrations multipliées), ou une base par université (isolation maximale, coût élevé).
**Limites.** Un bug de filtre peut faire fuir des données. C'est pourquoi il existe un second niveau : la RLS.

### 5.2 Row-Level Security (RLS) PostgreSQL ★

**Définition.** La base elle-même filtre les lignes visibles selon une règle (une *politique*). Analogie : un videur à la porte de chaque table, qui vérifie le badge de l'université.

**Ici.** Deux fonctions lisent une variable de session, puis une boucle pose la même politique sur 11 tables (`server/drizzle/0001_rls_multitenant.sql`) :

```sql
-- 0001_rls_multitenant.sql:8-9 : lit la variable de session, '' devient NULL
CREATE OR REPLACE FUNCTION app_universite() RETURNS uuid
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.universite_id', true), '')::uuid $$;
-- 0001_rls_multitenant.sql:20-24, appliqué à chaque table de la liste
ALTER TABLE %I ENABLE ROW LEVEL SECURITY;       -- active la RLS
ALTER TABLE %I FORCE ROW LEVEL SECURITY;        -- l'applique AUSSI au propriétaire de la table
CREATE POLICY isolation_universite ON %I
  USING      (app_systeme() OR universite_id = app_universite())  -- filtre en lecture / modification / suppression
  WITH CHECK (app_systeme() OR universite_id = app_universite()); -- refuse d'écrire pour une autre université
```

- `parcours` et `candidature` n'ont pas de `universite_id`. Leur politique remonte via une sous-requête `EXISTS` sur `mention` / `concours` (`0001_rls_multitenant.sql:30-39`).
- Le rôle applicatif est **non superutilisateur**, sinon la RLS serait ignorée (`docker/postgres/init.sql:3`).
- Sans contexte, `app_universite()` vaut NULL, donc aucune ligne ne passe. C'est un comportement **fail closed** (« fermé par défaut »).

**Vérifié en SQL** sur `unimada_test`, avec le rôle `unimada` (`rolsuper = f`) :

| Contexte | `select count(*) from concours` |
|---|---|
| Aucun | **0** |
| `app.universite_id = ENI` | 2 |
| `app.universite_id = IST` | **0** |
| `app.systeme = on` | 2 |
| IST insère un concours avec l'id de l'ENI | `ERROR: new row violates row-level security policy for table "concours"` |

**Pourquoi.** C'est de la **défense en profondeur** : si un développeur oublie un `where universiteId`, la base rattrape l'erreur (`docs/02-conception.md:67`).
**Alternatives.** Filtre applicatif seul (fragile) ; schéma par tenant.
**Limites.**
- Le contexte SYSTEME contourne la RLS. Il est réservé à la connexion, au webhook, à la vérification d'un document, à l'annuaire et au SUPER_ADMIN (`server/src/db/index.ts:29-31`, `tenant.ts:29`). Chaque usage doit donc être relu avec soin.
- Les sous-requêtes `EXISTS` ont un coût sur de gros volumes.
- La table `universite` n'est pas protégée. Elle ne contient que des données de vitrine.

### 5.3 Contexte par requête : AsyncLocalStorage + Proxy ★

**Définition.** `AsyncLocalStorage` est une boîte que Node.js transporte automatiquement à travers tous les `await` d'une même requête. Analogie : un badge épinglé sur le dossier qui suit le dossier de bureau en bureau.

```ts
// server/src/db/index.ts:21-27
export const db: Db = new Proxy({} as Db, {          // « db » n'est pas une vraie connexion…
  get(_cible, prop) {
    const courant = contexte.getStore() ?? racine;   // …il prend la connexion du tenant en cours
    const v = Reflect.get(courant, prop);            // (ou « racine » sans contexte → RLS ne laisse rien)
    return typeof v === "function" ? v.bind(courant) : v; // garde le bon « this »
  },
});
// server/src/db/index.ts:33-45
export async function dansTenant<T>(tenant: Tenant, fn: () => Promise<T>) {
  const client = await pool.connect();               // UNE connexion dédiée à la requête
  try {
    await client.query("select set_config('app.universite_id', $1, false), set_config('app.systeme', $2, false)", [...]); // paramètres liés : pas d'injection
    return await contexte.run(drizzle(client, { schema }), fn); // tout le code de fn() utilise ce client
  } finally {
    await client.query("reset app.universite_id; reset app.systeme"); // nettoie avant de rendre au pool
    client.release();
  }
}
```

Le middleware garde la connexion jusqu'à la fin de la réponse (`tenant.ts:17-23` : `res.once("finish")`).

**Pourquoi.** Les services écrivent `db.select(...)` sans passer le tenant partout, et même les transactions utilisent la bonne connexion.
**Alternatives.** Passer `tx` en paramètre partout ; `SET LOCAL` dans une transaction par requête.
**Limites.** Une connexion est tenue pendant **toute** la requête, y compris pendant l'appel à Papi (jusqu'à 20 s, `papi.ts:44`) ou l'envoi d'une campagne. Le pool est limité à 20 (`db/index.ts:13`). La concurrence est donc bornée à environ 20 requêtes en même temps.

### 5.4 JWT (JSON Web Token)

**Définition.** Un jeton signé qui contient l'identité. Le serveur vérifie la signature sans consulter la base. Analogie : un bracelet de festival infalsifiable.

```ts
// server/src/lib/securite.ts:6-9
export type Session = { id: string; role: Role; universiteId: string | null }; // contenu du jeton
export const signerJeton = (s: Session) => jwt.sign(s, env.JWT_SECRET, { expiresIn: "24h" }); // signé, 24 h
export const lireJeton = (jeton: string) => jwt.verify(jeton, env.JWT_SECRET) as Session;   // lève une erreur si falsifié ou expiré
```

Le secret doit faire au moins 16 caractères, sinon le serveur refuse de démarrer (`server/src/config/env.ts:8`).
**Limites.** Pas de révocation. Un compte désactivé ou une université suspendue garde un jeton valide jusqu'à 24 h, car `authentifier` ne relit pas la base (`server/src/middlewares/auth.ts:15-25`). Le jeton est stocké dans `localStorage`, lisible en cas de faille XSS (`client/src/api/client.ts:7-10`). Refresh token : Non trouvé dans le code.

### 5.5 RBAC avec héritage

**Définition.** *Role-Based Access Control* : les droits dépendent du rôle. Analogie : les clés d'un hôtel (femme de chambre, gérant, client).

```ts
// server/src/middlewares/auth.ts:28-32
export const autoriser = (...roles: Role[]) => (req, _res, next) => {
  const r = req.session?.role;
  if (!r) return next(NonAutorise());                                   // pas connecté → 401
  const ok = roles.includes(r)                                          // rôle listé
    || (r === "ADMIN_UNIV" && roles.some((x) => x === "SCOLARITE" || x === "COMMUNICATION")); // héritage
  next(ok ? undefined : Interdit());                                    // sinon 403
};
```

Le front protège aussi ses routes (`client/src/composants/RouteProtegee.tsx:11-18`), mais seule la vérification serveur fait foi.
**Limites.** Les rôles sont codés en dur. Pas de permissions fines par action.

### 5.6 Hachage et comparaison à temps constant

- Mots de passe : bcrypt, coût 10 (`server/src/modules/auth/auth.service.ts:41`). **bcrypt** est un hachage lent et salé, conçu contre les attaques par force brute.
- Jetons de paiement : seule l'empreinte **SHA-256** est stockée (RG19, `schema.ts:149-150`).

```ts
// server/src/lib/securite.ts:13-17
export const correspondAEmpreinte = (recu: string, empreinte: string) => {
  const a = Buffer.from(sha256(recu), "hex");   // hache la valeur reçue
  const b = Buffer.from(empreinte, "hex");      // empreinte stockée en base
  return a.length === b.length && timingSafeEqual(a, b); // durée identique quel que soit l'écart
};
```

**Pourquoi le temps constant ?** Une comparaison classique s'arrête au premier caractère différent. En mesurant le temps de réponse, un attaquant pourrait deviner le secret caractère par caractère.

### 5.7 Webhook authentifié et idempotent ★

**Définition.** Un **webhook** est un appel HTTP qu'un service externe envoie à notre serveur quand un événement arrive. **Idempotent** veut dire : recevoir deux fois le même message produit le même résultat qu'une seule fois. Analogie : appuyer deux fois sur le bouton d'un ascenseur ne le fait pas venir deux fois.

Les protections, dans l'ordre :
1. Secret n°1 dans l'URL, haché en base (`paiement.service.ts:58,79,119`).
2. Secret n°2 : le `notificationToken` donné par Papi (`:129-132`).
3. Référence cohérente (`:133`). Montant et devise MGA vérifiés (`:144`).
4. Écriture conditionnelle dans une transaction :

```ts
// server/src/modules/paiement/paiement.service.ts:162-167
const maj = await tx.update(paiements).set({ statut: "REUSSI", /* … */ confirmeLe: new Date() })
  .where(and(eq(paiements.id, p.id), eq(paiements.statut, depuis))) // ne passe QUE si le statut n'a pas changé
  .returning({ id: paiements.id });
if (maj.length === 0) return null;    // 0 ligne → une autre notification a déjà encaissé : on s'arrête
return appliquerPaiement(tx, p);      // sinon : candidature PAYEE, reçu… dans la MÊME transaction
```

5. `reference_externe` est unique (`schema.ts:153`).
6. Schéma permissif : on préfère journaliser un message bizarre que perdre un vrai paiement (`papi.ts:59-60`).

**Alternatives.** Signature HMAC du corps, si le fournisseur la propose ; table d'événements déjà traités (*inbox*).
**Limites.** Pas de relance automatique de notre côté si Papi n'arrive pas à nous joindre. Pas de réconciliation planifiée avec l'API Papi : Non trouvé dans le code.

### 5.8 Index unique partiel

**Définition.** Une contrainte d'unicité qui ne s'applique qu'aux lignes vérifiant une condition.

```ts
// server/src/db/schema.ts:162-163
uniqueIndex("paiement_un_en_attente_candidature").on(t.candidatureId).where(sql`paiement_statut = 'EN_ATTENTE'`),
// → au plus UN paiement EN_ATTENTE par candidature ; les ECHOUE / REUSSI restent illimités
```

**Pourquoi.** Deux clics simultanés ne créent pas deux liens de paiement. C'est la base qui tranche la course, pas le code (`paiement.service.ts:65-67`).

### 5.9 Verrou consultatif (advisory lock) pour le matricule

**Définition.** Un verrou nommé, posé à la demande, qui n'est lié à aucune ligne précise. Analogie : un ticket « un seul à la fois au guichet de cette université ».

```ts
// server/src/modules/paiement/paiement.service.ts:221-224
await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${i.i.universiteId}))`); // verrou libéré au COMMIT
const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` })...;              // compte les matricules existants
const matricule = `${annee}-${i.code}-${String(n + 1).padStart(4, "0")}`;           // 2026-IG-0001
```

**Limite.** Le numéro de dossier de candidature utilise aussi `count(*)`, mais **sans verrou** (`public.service.ts:150-152`). Deux dépôts simultanés peuvent viser le même numéro. L'index unique empêche le doublon, mais l'utilisateur reçoit un 409 au message trompeur (`:166`).

### 5.10 Transactions

**Définition.** Un groupe d'écritures qui réussit en entier ou pas du tout. Analogie : un virement bancaire (débit + crédit).
**Ici.** Création université + admin (`administration.service.ts:32-41`) ; compte + candidature (`public.service.ts:136-157`) ; encaissement + documents (`paiement.service.ts:160-174`) ; résultats + publication (`concours.service.ts:160-166`).
**Bon réflexe visible** : l'appel réseau à Papi est **hors transaction** (`paiement.service.ts:74`), pour ne pas bloquer des verrous pendant plusieurs secondes.

### 5.11 Validation des entrées avec Zod

**Définition.** Zod décrit la forme attendue des données et rejette le reste. Analogie : un gabarit de découpe.
**Ici.** Sur chaque route (exemple : `public.controller.ts:50-55`), et sur la configuration au démarrage (`server/src/config/env.ts:5-20`). Une `ZodError` devient un 400 lisible (`server/src/middlewares/erreurs.ts:8-15`).

### 5.12 Limitation de débit (rate limiting)

`express-rate-limit` : connexion = 5 échecs / 15 min / IP (`auth.controller.ts:12-15`) ; questions = 5 / heure / IP (`public.controller.ts:60-63`). `trust proxy` pour lire la vraie IP derrière Nginx (`app.ts:18`).
**Limite.** Le dépôt de candidature (qui crée un compte) n'est pas limité. Le compteur est en mémoire, donc propre à chaque instance du serveur.

### 5.13 Upload sécurisé et images

- Pièces : liste blanche MIME + 5 Mo (`pieces.service.ts:16-17`), noms de fichiers remplacés par des UUID (`:59`), fichier temporaire toujours supprimé (`:71`).
- Images publiques : **sharp décode réellement** le fichier, donc un faux PNG est refusé (`images.ts:55-62`). La route publique n'accepte que des noms au format UUID, ce qui empêche la **traversée de répertoire** (accès à `../../`) (`images.ts:21-22`, `:77-82`).
- **Limite.** Pour les pièces, le type MIME est celui **déclaré par le navigateur** : il n'y a pas de vérification des octets magiques (`pieces.service.ts:53`).

### 5.14 Polling, chargement à la demande, exports

- **Polling** : interroger le serveur à intervalle régulier. Ici toutes les 2 s, pendant 60 s maximum (`client/src/api/paiements.ts:5-6`). Alternative : WebSocket ou SSE (Non trouvé dans le code).
- **Lazy loading** : chaque page est chargée à la demande, pour la 3G (`client/src/App.tsx:10-11`).
- **Exports** : CSV avec BOM UTF-8 pour qu'Excel lise les accents (`server/src/lib/export.ts:26`). **Limite** : pas de protection contre l'injection de formules CSV (une cellule qui commence par `=`) (`export.ts:20-23`).

### 5.15 Pont vers le poste RAG & MCP (propositions, **pas dans le code**)

Ces idées servent à répondre « comment ferais-tu ? ». Elles ne sont **pas** implémentées.

- **RAG multitenant** (*Retrieval-Augmented Generation* : on cherche des passages pertinents, puis on les donne au LLM pour qu'il réponde). Je découperais la FAQ, les publications et les fiches de parcours en morceaux (*chunks*). J'ajouterais une table `chunk(universite_id, contenu, embedding vector)` avec la **même politique RLS** que les autres tables. Grâce à `dansTenant()`, la recherche vectorielle d'un chatbot de vitrine ne pourrait jamais remonter les documents d'une autre université.
- **Serveur MCP** (*Model Context Protocol* : un protocole standard pour exposer des outils à un agent IA). Je réutiliserais les services existants comme outils : `lister_concours_ouverts(slug)` → `vitrine()`, `statut_paiement(id)` → `statut()`. Le tenant viendrait de l'authentification du client MCP, comme aujourd'hui du JWT.
- **Garde-fous** : les mêmes que pour Papi. Valider avec Zod les arguments générés par le LLM, ne jamais lui laisser choisir `universite_id`, et journaliser les appels (comme `journal_consultation`).

---

## 6. Vérification des affirmations du CV

| Affirmation | Statut | Preuve | Ce que je dois savoir dire | Ce qu'il manque pour être 100 % vrai |
|---|---|---|---|---|
| **SaaS multi-universités** | ⚠️ partiel | Multitenant : `server/src/db/index.ts:1-6`, `server/src/middlewares/tenant.ts:26-49` ; création d'une université + admin : `server/src/modules/administration/administration.service.ts:29-53` ; vitrine par slug ; annuaire : `public.service.ts:30-75` ; 2 universités au seed : `server/src/db/seed.ts:32,69` | « Une seule application, une seule base. Chaque université est un tenant isolé. Le SUPER_ADMIN crée une université et son administrateur en une transaction. » | 1) Écrans super-admin, paramètres et personnel absents côté front (`client/src/App.tsx:68-70`). 2) Aucun abonnement ni facturation des universités : Non trouvé dans le code. 3) Pas de déploiement de production : pas de Dockerfile applicatif, seulement PostgreSQL (`docker-compose.yml:2-4`). |
| **Row-Level Security (RLS)** | ✅ présent et vérifié | `server/drizzle/0001_rls_multitenant.sql:8-39`, `0002_pieces_et_infos.sql:58-63`, `0005_rls_journal_consultation.sql:1-6` ; rôle non superutilisateur `docker/postgres/init.sql:3` ; contexte par requête `server/src/db/index.ts:33-45` | « RLS ENABLE + FORCE sur 15 tables, avec un rôle non superutilisateur. Le tenant est fixé par `set_config` sur une connexion dédiée, transportée par AsyncLocalStorage. Sans contexte : 0 ligne. C'est de la défense en profondeur, en plus du filtre applicatif. » | Un test automatisé dédié à la RLS (aujourd'hui, seulement ma vérification SQL manuelle et une ligne de l'E2E, `server/scripts/test-parcours.sh:75`). |
| **Paiement Mobile Money** | ✅ présent (mode test) | Client Papi `server/src/lib/papi.ts:26-57` ; flux `server/src/modules/paiement/paiement.service.ts:42-229` ; méthodes MVOLA / ORANGE_MONEY / AIRTEL_MONEY `server/src/db/schema.ts:18` ; simulateur `server/scripts/faux-papi.ts` | « Intégration Papi.mg (agrégateur MVola, Orange, Airtel). Montant calculé côté serveur, webhook authentifié par 2 secrets, idempotence par écriture conditionnelle et index unique partiel, gestion des anomalies. » | Mode test par défaut (`server/src/config/env.ts:13`, `isTestMode` envoyé à Papi `papi.ts:42`). Pas de preuve d'un paiement réel en production. Remboursement seulement marqué à la main (`gestion.service.ts:55-60`). |

**Chiffres vérifiés** (pour ne pas se tromper à l'oral) :

| Chiffre | Valeur | Comment |
|---|---|---|
| Endpoints HTTP | **76** (75 + `/api/sante`) | comptage des `Router.get/post/put/patch/delete` |
| Tables | **16** | `server/src/db/schema.ts` |
| Tables sous RLS | **15** | requête `pg_class` sur la base de test |
| Migrations | **6** | `server/drizzle/meta/_journal.json` |
| Rôles | **6** | `server/src/lib/securite.ts:5` |
| Cas d'utilisation | **22** (UC01 à UC22 ; UC22 n'existe que dans le code) | `docs/01-analyse-besoins.md`, `server/src/modules/gestion/personnes.service.ts:1` |
| Règles de gestion | **27** (RG01 à RG27) | `docs/01-analyse-besoins.md:374-404` |
| Lignes de code | ~**2 737** serveur, ~**7 267** client | `wc -l` |
| Tests unitaires | **0** | aucun jest/vitest dans les `package.json` |
| Test E2E | **1 script, 18 vérifications** | `server/scripts/test-parcours.sh` |

---

## 7. Qualité et sécurité

### Tests : résultats exacts de l'exécution (26/11/2026)

| Vérification | Commande | Résultat |
|---|---|---|
| Types serveur | `pnpm --filter ./server typecheck` | **0 erreur** (exit 0) |
| Types client | `pnpm --filter ./client typecheck` | **0 erreur** (exit 0) |
| Bout en bout | `bash server/scripts/test-parcours.sh` (base `unimada_test`, faux Papi, API locale) | **18 lignes ✔ sur 18**, exit 0. 6 notifications Papi → HTTP 200. 13 emails simulés. Aucune erreur dans le journal de l'API. |
| RLS en SQL direct | `psql -U unimada` + `set_config` | Voir le tableau du §5.2 : isolation confirmée |

Sortie du script E2E (extraits) :
```
✔ UC08/09 paiement refusé → ECHOUE
✔ RG26 validation sans pièces → REGLE_METIER
✔ UC10 classement : 1:ADMIS 2:ADMIS 3:ADMIS 4:NON_ADMIS
✔ UC12 matricule 2026-IG-0001, documents : CERTIFICAT_SCOLARITE, RECU, RECU
✔ UC14 tableau de bord : {"candidatures":4,"admis":3,"etudiantsInscrits":1,"totalEncaisse":230000}
✔ MULTITENANT IST → candidats : 0, concours ENI : INTROUVABLE
```

⚠️ **Attention** : la fonction `ok()` affiche « ✔ » **sans rien comparer** (`server/scripts/test-parcours.sh:8`). Le script ne peut donc pas échouer sur une mauvaise valeur. J'ai vérifié les valeurs à la main : notes 15/12/8/17 et 3 places donnent 17, 15, 12 ADMIS et 8 NON_ADMIS ; total 4 × 20 000 + 150 000 = 230 000 Ar. Tout est cohérent.

**Ce qui est testé (par l'E2E)** : annuaire, vitrine, candidature, paiement réussi et refusé, blocage RG26, dépôt de pièces, validation, notes, classement, publication, inscription, matricule, documents, vérification, tableau de bord, exports, isolation entre deux universités.
**Ce qui ne l'est pas** : notification rejouée (idempotence), mauvais montant → ANOMALIE (le bouton existe dans `faux-papi.ts:26` mais n'est pas utilisé), double clic de paiement, jeton de webhook invalide, limiteurs de débit, communication (publications, FAQ, campagnes), administration (UC02 à UC04), fiche personne (UC22), front (aucun test), CI (Non trouvé dans le code).

### Sécurité

| Thème | Ce qui existe | Preuve |
|---|---|---|
| Authentification | JWT 24 h, bcrypt, message d'erreur identique, limiteur 5/15 min | `securite.ts:8`, `auth.service.ts:15-18,41`, `auth.controller.ts:12-15` |
| Autorisations | RBAC par route + héritage ADMIN_UNIV ; vérification du propriétaire dans les services (`session.id`) | `auth.ts:28-32`, `paiement.service.ts:25`, `espace.service.ts:19` |
| Validation | Zod sur les corps et requêtes ; env validé au démarrage ; JSON ≤ 1 Mo | `env.ts:5-20`, `app.ts:21` |
| Secrets | `.env` ignoré par git (`.gitignore`) ; jetons stockés en SHA-256 ; mots de passe provisoires aléatoires | `paiement.service.ts:58,63`, `administration.service.ts:30` |
| Isolation des données | Niveau 1 : filtre `universiteId` ; niveau 2 : RLS ; fichiers rangés par université ; 404 identique pour « inexistant » et « autre université » | `tenant.ts`, `0001_rls_multitenant.sql`, `personnes.service.ts:15-20` |
| En-têtes HTTP | `helmet()` par défaut, CORS limité à `FRONT_URL` | `app.ts:19-20` |
| Traçabilité | Journal des exports et des consultations de fiches | `gestion.service.ts:124`, `personnes.service.ts:55` |

### Les 5 principaux points faibles et leur correction

1. **Pas de vrais tests automatisés.** 0 test unitaire, un E2E sans assertion, pas de CI.
   → Vitest + supertest. PostgreSQL éphémère (Testcontainers). Tests ciblés : RLS (sans contexte = 0), webhook rejoué deux fois = un seul reçu, mauvais montant = ANOMALIE, jeton faux = 401. GitHub Actions sur chaque PR. Ajouter `test()` avec comparaison dans le script E2E.

2. **Session non révocable.** Un compte désactivé ou une université suspendue garde l'accès jusqu'à 24 h (`auth.ts:15-25`). Le jeton est dans `localStorage` (`client.ts:7`).
   → Relire `actif` et `statut` à chaque requête (avec un petit cache), ou un champ `versionJeton`. Jeton d'accès court (15 min) + refresh token en cookie `HttpOnly`, `Secure`, `SameSite`.

3. **Travail long dans la requête HTTP, sans file de tâches.** Une campagne envoie tous les emails pendant la requête (`communication.service.ts:174-182`). Le quota Brevo de 300 par jour (RG23) n'est pas contrôlé dans le code. Les emails « sans attendre » sont perdus si le processus s'arrête.
   → File de tâches (pg-boss, qui réutilise PostgreSQL, ou BullMQ + Redis) avec réessais. Patron *outbox* : écrire l'email à envoyer dans la même transaction que l'opération métier.

4. **Une connexion PostgreSQL tenue pendant toute la requête.** Pool de 20 (`db/index.ts:13`) ; appel à Papi jusqu'à 20 s pendant que la connexion reste prise (`papi.ts:44`).
   → Ne prendre la connexion que le temps des requêtes SQL : `SET LOCAL app.universite_id` dans une transaction courte. C'est aussi compatible avec PgBouncer en mode transaction. Ajouter `statement_timeout`.

5. **Courses et cas limites métier.**
   - Numéro de dossier par `count(*)` sans verrou (`public.service.ts:150-152`) → séquence par concours ou verrou consultatif, comme pour le matricule.
   - Ex aequo départagés au hasard (`concours.service.ts:129-137`) → règle explicite (même rang, ou critère secondaire).
   - Contenu utilisateur inséré sans échappement dans le HTML des emails (`communication.service.ts:123`) → fonction `echapperHtml()`.
   - Injection de formules CSV (`export.ts:20-23`) → préfixer d'une apostrophe les cellules qui commencent par `= + - @`.
   - MIME des pièces non vérifié par les octets (`pieces.service.ts:53`) → bibliothèque `file-type`.

**À corriger aussi dans la doc** : le README annonce le port 5433 (`README.md:14`) alors que Docker expose 5434 (`docker-compose.yml:14`, `.env.example:3`). Le README et `papi.ts` renvoient à `docs/PAPI_INTEGRATION_GUIDE.md`, qui n'est pas dans le dépôt.

---

## 8. Démo

### Installation et lancement (WSL Ubuntu + Docker Desktop)

```bash
cd ~/projets/unimada
docker compose up -d && docker compose ps          # PostgreSQL 17 « healthy » sur le port 5434
pnpm install
cp .env.example server/.env                         # si server/.env n'existe pas encore
# Pour la démo locale, dans server/.env :
#   PAPI_BASE_URL=http://localhost:4010
#   PAPI_API_KEY=dev
#   PUBLIC_URL=http://localhost:4000
#   JWT_SECRET=<au moins 16 caractères>
pnpm db:migrate                                     # tables + politiques RLS
pnpm db:seed                                        # ENI + IST, mot de passe des comptes : Unimada2026!
pnpm faux-papi                                      # terminal 1 : simulateur Papi sur :4010
pnpm dev                                            # terminal 2 : API :4000 + front :5173
bash server/scripts/test-parcours.sh                # optionnel : parcours complet (nécessite jq)
```

Démo **sans toucher la base de dev** (ce que j'ai fait pour ce document) : préfixer les commandes de `DATABASE_URL=postgresql://unimada:unimada@localhost:5434/unimada_test`.

### Script de démo : 5 minutes

| Temps | Quoi montrer | Quoi dire |
|---|---|---|
| 0:00–0:30 | `http://localhost:5173/` : l'annuaire, puis la recherche « genie » | « Une seule application sert plusieurs universités. La recherche ignore les accents. » |
| 0:30–1:15 | `/u/eni` → un concours → candidature | « Le candidat crée son compte et son dossier en une transaction. Il reçoit un numéro de dossier. » |
| 1:15–2:30 | Payer → page du faux Papi → « succès » → `/paiement/retour` | « Le montant est calculé par le serveur. La redirection ne prouve rien : seule la notification compte, et elle est authentifiée par deux secrets. L'encaissement est idempotent grâce à un UPDATE conditionnel. » |
| 2:30–3:00 | Refaire avec « Montant différent » → statut ANOMALIE | « Un montant incohérent ne valide jamais le dossier. La scolarité voit l'anomalie et rembourse. » |
| 3:00–3:45 | Back-office `scolarite@eni.mg` : contrôle des pièces, notes, classement, publication | « Classement automatique : seuil 10/20, nombre de places, liste d'attente. La page publique ne montre pas les notes. » |
| 3:45–4:30 | Terminal : `docker compose exec postgres psql -U unimada -d unimada` puis `select count(*) from concours;` → **0** ; `select set_config('app.universite_id','<id ENI>',false); select count(*) from concours;` → 2 | « Sans contexte, la base ne renvoie rien. C'est la RLS : une deuxième barrière si le code oublie un filtre. » |
| 4:30–5:00 | `/verifier/<code>` avec le QR du reçu | « Chaque document a un code public vérifiable. Pour finir : ce que j'améliorerais, c'est les tests automatisés et une file de tâches. » |

---

## 9. Entretien : 15 questions probables

### Questions classiques

1. **Pourquoi la RLS en plus du filtre dans le code ?**
   J'ai choisi la défense en profondeur. Chaque service filtre par `universiteId`, mais un oubli arrive vite. Avec la RLS en ENABLE + FORCE et un rôle non superutilisateur, la base refuse de renvoyer ou d'écrire les lignes d'une autre université. Sans contexte, elle ne renvoie rien du tout.

2. **Comment la base connaît-elle l'université de la requête ?**
   Un middleware prend une connexion dédiée et appelle `set_config('app.universite_id', …)` avec des paramètres liés. Puis il exécute la suite dans un `AsyncLocalStorage`. L'objet `db` est un Proxy qui renvoie toujours cette connexion. À la fin, je fais `reset` avant de rendre la connexion au pool, pour qu'aucun contexte ne fuie.

3. **D'où vient l'université ? Le client peut-il la falsifier ?**
   Non. Elle vient du JWT signé pour le back-office, du slug de l'URL pour la vitrine, ou d'un contexte SYSTEME explicite. Jamais d'un champ du body.

4. **Comment évitez-vous de créditer deux fois un paiement ?**
   Il y a trois verrous. Un index unique partiel : un seul paiement EN_ATTENTE par objet. Un UPDATE conditionnel `WHERE statut = 'EN_ATTENTE'` : si zéro ligne change, c'est déjà encaissé. Et `reference_externe` est unique. Tout se passe dans une transaction avec l'émission du reçu.

5. **Comment authentifiez-vous le webhook Papi ?**
   Avec deux secrets. Un jeton aléatoire que je mets dans la `notificationUrl` et dont je ne stocke que le SHA-256. Et le `notificationToken` que Papi me donne à la création du lien. Les deux sont comparés à temps constant. Je vérifie aussi la référence, le montant et la devise MGA.

6. **Pourquoi l'appel à Papi est-il hors transaction ?**
   Parce qu'il peut durer plusieurs secondes. Dans une transaction, il bloquerait des verrous et une connexion. J'insère d'abord le paiement, j'appelle Papi, puis je mets à jour. En cas d'échec, je passe le paiement en ECHOUE.

7. **Pourquoi Drizzle plutôt que Prisma ?**
   J'ai choisi Drizzle parce qu'il reste proche du SQL. Les migrations sont des fichiers SQL que je peux compléter à la main, ce qui m'a servi pour écrire les politiques RLS dans `0001_rls_multitenant.sql`. Et les transactions passent par le même client `pg`, ce qui marche avec mon contexte par requête.

8. **Comment est attribué le matricule sans doublon ?**
   Au moment de la confirmation du paiement, dans la transaction d'encaissement. Je prends un `pg_advisory_xact_lock` par université, je compte les matricules existants et je génère `ANNÉE-PARCOURS-0001`. Un index unique `(université, matricule)` sert de filet.

9. **Comment le front sait-il que le paiement est validé ?**
   Il interroge `GET /api/paiements/:id` toutes les 2 secondes pendant 60 secondes. J'ai choisi le polling parce qu'il est simple et robuste en 3G. Un WebSocket serait plus réactif, mais il ajoute de l'infrastructure pour un événement rare.

10. **Comment gérez-vous les fichiers déposés ?**
    Multer limite à 5 Mo. Je vérifie le type et le propriétaire, je renomme en UUID et je range dans `uploads/<universiteId>/`. Le chemin disque n'est jamais renvoyé. Pour les images publiques, sharp les décode réellement et les convertit en WebP 1200 px.

### Questions pièges

11. **« Ce projet n'a aucune IA. Pourquoi le présenter pour un poste RAG et MCP ? »**
    C'est vrai, il n'y a ni LLM ni RAG ici, et je ne le prétends pas. Ce projet prouve les fondations d'un back-end IA en production : isolation multitenant, intégration sécurisée d'un service externe, idempotence, validation stricte. Pour un RAG multitenant, je réutiliserais la même RLS sur une table de *chunks* avec pgvector. Un serveur MCP exposerait mes services existants comme outils, avec le tenant fixé par l'authentification, jamais par le modèle.

12. **« Et si on avait 100 fois plus d'universités et de candidats ? »**
    Trois choses casseraient d'abord. L'annuaire filtre et pagine en mémoire : je passerais en SQL avec un index trigramme. Une connexion est tenue pendant toute la requête avec un pool de 20 : j'utiliserais `SET LOCAL` dans des transactions courtes et PgBouncer. Les campagnes d'emails sont synchrones : je passerais par une file de tâches. Les sous-requêtes `EXISTS` des politiques RLS demanderaient aussi des index adaptés.

13. **« Un admin désactivé peut-il encore agir ? »**
    Oui, jusqu'à 24 h, et c'est une faiblesse que j'assume. Le JWT n'est pas révocable et le middleware ne relit pas le champ `actif`. Je corrigerais avec une vérification de l'état du compte à chaque requête (avec cache) ou une version de jeton, et un jeton d'accès court avec refresh token en cookie HttpOnly.

14. **« Votre contexte SYSTEME, ce n'est pas une porte dérobée ? »**
    C'est un contournement volontaire et limité : connexion, webhook, vérification d'un document, annuaire et super-admin. Chacun a une raison. On ne connaît pas l'université avant de trouver l'email, et Papi ne connaît que l'id du paiement. Le webhook compense par deux secrets. Le risque, c'est qu'un développeur l'utilise trop facilement. Je le rendrais plus visible avec une revue obligatoire et des tests.

15. **« Combien coûteraient les appels LLM si vous ajoutiez un chatbot sur les vitrines ? »**
    Aujourd'hui, zéro : il n'y a pas d'appel LLM. Si j'en ajoutais, je limiterais le coût avec un modèle léger pour la FAQ, un budget de tokens par réponse et des passages courts. J'ajouterais un cache des questions fréquentes par université, et le même rate limiting par IP que pour les questions (5 par heure). Je journaliserais les tokens consommés par tenant, pour pouvoir les refacturer dans le modèle SaaS.

---

## 10. Pitch

### 60 secondes

« UniMada est une plateforme SaaS pour les universités malgaches. Un candidat trouve une université, dépose sa candidature et ses pièces, puis paie ses frais en Mobile Money via Papi. Il reçoit ensuite un reçu vérifiable par QR code. La scolarité contrôle les dossiers, saisit les notes, publie un classement automatique, puis inscrit les admis avec un matricule.

Côté back-end, j'ai construit une API Express en TypeScript sur PostgreSQL 17, avec 76 endpoints et 16 tables. Le point central, c'est l'isolation : chaque université est un tenant, protégé deux fois, par le code et par la Row-Level Security de PostgreSQL. Le contexte est transporté par AsyncLocalStorage, et j'ai vérifié en SQL que, sans contexte, la base ne renvoie rien. Pour le paiement, le webhook est authentifié par deux secrets et l'encaissement est idempotent grâce à un UPDATE conditionnel et un index unique partiel.

Ce que j'améliorerais en premier : des tests automatisés avec CI et une file de tâches pour les emails. »

### 3 mots-clés à retenir

1. **Multitenant RLS** (défense en profondeur, fail closed)
2. **Webhook idempotent** (deux secrets, écriture conditionnelle)
3. **Mobile Money** (montant calculé côté serveur, anomalies gérées)
