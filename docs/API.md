# API UniMada — référence pour le front-end

Base : `/api` (en dev, le proxy Vite envoie `/api` vers `http://localhost:4000`).
Authentification : en-tête `Authorization: Bearer <jeton>`. Le jeton est renvoyé par la connexion ou par le dépôt d'une candidature.
Erreurs : statut HTTP + JSON `{ code, message }`. Il faut afficher `message` à l'utilisateur.
Montants : entiers en Ariary. Dates : `AAAA-MM-JJ`.
Rôles : `SUPER_ADMIN`, `ADMIN_UNIV`, `SCOLARITE`, `COMMUNICATION`, `CANDIDAT`, `ETUDIANT`. `ADMIN_UNIV` a aussi tous les droits de `SCOLARITE` et de `COMMUNICATION`.

## Public (sans connexion)
| Méthode | Route | Rôle |
|---|---|---|
| GET | `/public/universites?q&type&statut&page` | Annuaire (page d'accueil) des universités ACTIVES, 6 par page. `q` : nom, sigle ou mention (sans tenir compte des accents) ; `type` : `PUBLIQUE \| PRIVEE` ; `statut=ouverts` : seulement celles qui ont un concours ouvert. → `{ universites[{ slug, sigle, nom, type, adresse, logoUrl, presentation, concoursOuverts, fraisMin, prochaineCloture, mentions[] }], total, page, pages, parPage, indicateurs{ universites, publiques, privees, concoursOuverts }, mentions[] }` |
| GET | `/public/u/:slug` | Vitrine : `{ universite (avec historique, anneeFondation, adresse, siteWeb), formations[] (mention, mentionDescription, parcours, description), concours[], publications[], faq[] }` |
| GET | `/public/u/:slug/concours/:id` | Détail d'un concours, avec `inscriptionsOuvertes: boolean` |
| GET | `/public/u/:slug/parcours/:id` | Page parcours : `description, debouches, conditionsAdmission, mention, mentionDescription, concours[]` |
| GET | `/public/u/:slug/publications/:id` | Une publication publique (les résultats de concours sont du texte multi-lignes) |
| POST | `/public/u/:slug/concours/:id/candidatures` | `{ nom, prenom, dateNaissance, email, telephone (034xxxxxxx), motDePasse (≥ 8), serieBac, anneeBac }` → `{ candidature, jeton, utilisateur }` |
| POST | `/public/u/:slug/questions` | `{ nom, email, sujet, message (≥ 10) }` ; limité à 5 par heure (429) |
| GET | `/public/verifier/:code` | `{ type, numero, emisLe, nom, prenom, universite, sigle }` ou 404 |

## Authentification
| POST | `/auth/connexion` | `{ email, motDePasse }` → `{ jeton, utilisateur }` |
|---|---|---|
| GET | `/auth/moi` | `{ utilisateur, universite }` |

## Espace candidat / étudiant (CANDIDAT, ETUDIANT)
| GET | `/moi/dossier` | `{ utilisateur, universite, candidatures[], inscriptions[], paiements[], documents[], pieces[], publications[] }` |
|---|---|---|
| GET | `/moi/documents/:id` | Document détaillé (reçu ou certificat) pour la page imprimable avec QR code |
| POST | `/moi/inscriptions` | Fiche d'inscription `{ candidatureId, sexe (M\|F), lieuNaissance, nationalite, nomPere?, nomMere?, etablissementOrigine, adresse, contactUrgence }` → inscription |
| GET | `/moi/inscriptions/:id/fiche` | Données de la fiche d'inscription imprimable (à signer) |
| POST | `/moi/pieces` | **multipart/form-data** : `fichier` (PDF/JPG/PNG ≤ 5 Mo), `type`, et `candidatureId` OU `inscriptionId`. Types candidature : ACTE_NAISSANCE, CIN, RELEVE_NOTES_BAC, DIPLOME_BAC ; inscription : PHOTO_IDENTITE, FICHE_INSCRIPTION_SIGNEE. Remplace la pièce du même type. |
| GET | `/moi/pieces` · `/moi/pieces/:id/fichier` | Mes pièces (statut DEPOSEE / VALIDEE / REFUSEE + motifRefus) · le fichier |
| POST | `/paiements` | `{ candidatureId }` ou `{ inscriptionId }` → `{ paiementId, url }`. **Rediriger** vers `url` (page Papi). |
| POST | `/paiements/:id/retour` | À appeler UNE fois en arrivant sur `/paiement/retour?paiement=<id>` |
| GET | `/paiements/:id` | `{ statut: EN_ATTENTE \| REUSSI \| ECHOUE \| ANOMALIE, recuId, ... }`. À interroger toutes les 2 s, 60 s au plus. |

## Scolarité (SCOLARITE)
| GET/POST | `/concours` | Liste / création `{ titre, description, parcoursId, niveau (L1 \| L3 \| M1), anneeUniversitaire (2026-2027), nbPlaces, dateOuverture, dateCloture, dateEpreuve, fraisConcours, fraisInscription }` |
|---|---|---|
| GET/PUT | `/concours/:id` | Détail / modification (brouillon seulement) |
| POST | `/concours/:id/publier` · `/concours/:id/cloturer` | Changement de statut |
| GET | `/concours/:id/candidatures?statut=` | Candidatures avec nom, email, note, rang |
| GET | `/pieces/candidatures/:cid` | `{ pieces[], manquantes[] }` d'une candidature |
| GET | `/pieces/:id/fichier` · POST `/pieces/:id/decision` `{ statut: VALIDEE \| REFUSEE, motif? }` | Voir / contrôler une pièce |
| POST | `/concours/candidatures/:cid/decision` | `{ decision: VALIDEE \| REJETEE, motif? }` — VALIDEE refusée (422) si le dossier est incomplet |
| PUT | `/concours/:id/notes` | `{ notes: [{ candidatureId, note (0–20) \| null }] }` → liste reclassée |
| POST | `/concours/:id/resultats` | Publie les résultats → `{ admis, listeAttente }` |
| GET | `/gestion/tableau-de-bord` | Indicateurs + `parConcours[]` |
| GET | `/gestion/paiements?statut&objet&du&au` | `{ lignes[], totalEncaisse }` |
| POST | `/gestion/paiements/:id/rembourse` | ANOMALIE → REMBOURSE |
| GET | `/gestion/listes/candidats?concoursId&statut&q` · `/gestion/listes/etudiants?parcoursId&niveau&annee&q` | Listes |
| GET | `/gestion/listes/(candidats\|etudiants)/export?format=xlsx\|csv&…filtres` | Fichier à télécharger (fetch → blob, avec le jeton) |
| GET | `/admin/structure` | `{ universite, mentions[{ parcours[] }] }` (sert aux listes déroulantes) |

## Communication (COMMUNICATION ; les campagnes sont aussi ouvertes à SCOLARITE)
| GET/POST | `/communication/publications` | `{ titre, contenu, imageUrl?, type (ACTUALITE \| EVENEMENT \| ANNONCE), audience (PUBLIC \| ETUDIANTS \| CANDIDATS), parcoursId?, niveau?, concoursId? }` |
|---|---|---|
| POST | `/communication/publications/:id/publier` `{ epinglee }` · `/depublier` ; DELETE `/communication/publications/:id` | |
| GET/POST | `/communication/faq` ; PATCH/DELETE `/communication/faq/:id` | `{ question, reponse, ordre, publiee }` |
| GET | `/communication/questions?statut=` | Questions des visiteurs |
| POST | `/communication/questions/:id/reponse` `{ reponse }` · `/archiver` · `/faq` | |
| GET | `/communication/campagnes` | Historique des emails groupés |
| POST | `/communication/campagnes/compter` | `{ cible (ETUDIANTS \| CANDIDATS_CONCOURS \| ADMIS_CONCOURS), concoursId?, parcoursId?, niveau? }` → `{ nombre }` |
| POST | `/communication/campagnes` | Même cible + `{ objet, message }` |

## Administration
| GET/POST | `/admin/universites` (SUPER_ADMIN) | Création : `{ nom, sigle, slug, type, emailContact?, admin: { nom, prenom, email } }` → `{ universite, motDePasseProvisoire }` |
|---|---|---|
| PATCH | `/admin/universites/:id/statut` `{ statut: ACTIVE \| SUSPENDUE }` | |
| PATCH | `/admin/universite` (ADMIN_UNIV) | `{ nom?, presentation?, historique?, anneeFondation?, adresse?, siteWeb?, emailContact?, telephoneContact?, logoUrl? }` |
| POST | `/admin/mentions` `{ code, nom, description? }` · `/admin/parcours` `{ mentionId, code, nom, description?, debouches?, conditionsAdmission? }` ; PATCH `/admin/mentions/:id`, `/admin/parcours/:id` (mêmes champs) ; DELETE `/admin/parcours/:id` | |
| GET/POST | `/admin/personnel` `{ nom, prenom, email, role: SCOLARITE \| COMMUNICATION }` ; PATCH `/admin/personnel/:id` `{ actif }` | |

Comptes de démonstration (`pnpm db:seed`), avec le mot de passe `Unimada2026!` : `superadmin@unimada.mg`, `admin@eni.mg`, `scolarite@eni.mg`, `com@eni.mg` (et les mêmes comptes en `@ist.mg`). Vitrines : `/u/eni` et `/u/ist`.
