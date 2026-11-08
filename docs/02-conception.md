# UniMada — Conception (étape 3)

Tous les diagrammes sont dans `diagrammes/` en **PNG**, prêts à insérer dans le mémoire. Leurs sources **PlantUML** (`.puml`) permettent de les régénérer. Le diagramme de cas d'utilisation et celui des classes ont aussi un **XMI** à importer dans Visual Paradigm (*Project → Import → XMI*).

## Correspondance avec le canevas ENI (UML)

| Canevas | Fichier(s) |
|---|---|
| 5.4.1 Diagramme des cas d'utilisation | `01-cas-utilisation.png` (+ `.drawio`, `.xmi`) |
| 5.4.4 DSS pour chaque cas | `02-sequences-systeme/DSS-UC01.png` … `DSS-UC21.png` |
| 5.6 Modélisation du domaine | `05-modele-du-domaine.png` |
| 6.1 Architecture système | `07-architecture.png` |
| 6.2 Séquence de conception pour chaque cas | `03-conception-par-cas/SEQ-UC01.png` … `SEQ-UC21.png` |
| 6.3 Classes de conception pour chaque cas | `03-conception-par-cas/CLS-UC01.png` … `CLS-UC21.png` |
| 6.4 Classes de conception global | `06-classes-conception-globale.png` (+ `.xmi`) |
| 6.5 Diagramme de paquetage | `08-paquetages.png` |
| 6.6 Diagramme de déploiement | `09-deploiement.png` |

## 5.1 Méthode : 2TUP (Two Tracks Unified Process)

2TUP sépare le travail en deux branches, réunies ensuite par la conception :

- **Branche fonctionnelle** : capture des besoins fonctionnels et analyse. Elle produit les cas d'utilisation, les descriptions textuelles, les DSS et le modèle du domaine.
- **Branche technique** : capture des besoins techniques et conception générique. Elle produit l'architecture n-tiers, le **multitenant**, la pile technique et le déploiement.
- **Conception préliminaire puis détaillée** : séquences de conception, classes de conception et paquetages.

Puis viennent le codage, les tests et la recette.

**Pourquoi 2TUP :**

- Le projet dépend de contraintes techniques fortes, à traiter en parallèle des besoins : multitenant, paiement Papi avec webhook, emails, faible connexion.
- La démarche est itérative : le MVP du mémoire est le premier incrément.
- Elle est pilotée par les cas d'utilisation et centrée sur l'architecture, ce qui correspond au canevas UML de l'ENI.

## 5.5 Spécification des besoins techniques

| Besoin | Choix |
|---|---|
| Front-end | React 18 + TypeScript (Vite), React Router, Tailwind CSS, interface adaptée au mobile |
| Back-end | Node.js 22, Express 4 + TypeScript, validation Zod |
| Base de données | PostgreSQL 17 (conteneur Docker en développement), ORM **Drizzle** (schéma en TypeScript, migrations SQL, transactions), pilote `pg` |
| Authentification | JWT (24 h), mots de passe hachés bcrypt, contrôle par rôle (RBAC) |
| Multitenant | base et schéma partagés, colonne `universite_id` sur chaque table. Le tenant vient **du jeton** (back-office) ou du **slug** (vitrine), jamais d'un paramètre libre. Il y a **deux niveaux d'isolation** : le filtre applicatif et la **Row-Level Security PostgreSQL** (`ENABLE` + `FORCE`, rôle applicatif non superutilisateur, `app.universite_id` fixé par requête grâce à `AsyncLocalStorage`). |
| Paiement | Papi.mg, API `payment-links` (en-tête `Token`), webhook vérifié par jeton secret haché et `notificationToken` |
| Emails | Brevo, API transactionnelle `POST /v3/smtp/email` (en-tête `api-key`), plan gratuit de 300 emails par jour |
| Fichiers déposés | Multer (multipart), PDF / JPG / PNG ≤ 5 Mo, rangés dans `uploads/<universiteId>/` (un dossier par université) |
| Exports | ExcelJS (`.xlsx`) ; CSV en UTF-8 avec BOM et séparateur `;` |
| Documents vérifiables | code de vérification aléatoire, QR code (bibliothèque `qrcode`) vers `/verifier/:code` |
| Sécurité | HTTPS, Helmet, CORS limité au front, limiteur de requêtes (connexion, questions des visiteurs), secrets dans `.env` |
| Environnement | Windows + **WSL 2 (Ubuntu)** : Node.js 20+ et pnpm dans WSL ; PostgreSQL 17 dans **Docker Desktop** (docker-compose, port 5433, rôle applicatif non superutilisateur) ; VS Code (extension WSL) |
| Outils | VS Code, Git/GitHub (issues, PR), Claude Code (front-end), Visual Paradigm, Thunder Client / curl, Docker (déploiement) |

## 6.1 Architecture

L'architecture est **n-tiers** sur trois niveaux, et chaque cas d'utilisation est découpé selon le modèle **BCE** (Boundary, Control, Entity) :

- **Boundary** : les pages React (vitrine, espace candidat, back-office).
- **Control** : les contrôleurs Express, qui reçoivent la requête HTTP, valident et autorisent, puis les **services**, qui portent les règles de gestion et les transactions. Les clients `PapiClient` et `BrevoClient` relèvent aussi de cette couche.
- **Entity** : le schéma Drizzle (`db/schema.ts`) et la base PostgreSQL.

Chaque requête passe par une chaîne fixe :

`authentifier` (JWT) → `autoriser(rôles)` → **`tenantDuJeton`** ou **`tenantDuSlug`** → contrôleur → service

Le middleware de tenant prend une connexion PostgreSQL dédiée à la requête et y fixe `app.universite_id`. Toutes les requêtes SQL de la suite du traitement, transactions comprises, passent par cette connexion grâce à `AsyncLocalStorage`. La connexion est remise à zéro avant d'être rendue au pool.

Le service filtre **en plus** par l'`universiteId` du jeton. Une erreur de programmation à un niveau est donc rattrapée par l'autre.
