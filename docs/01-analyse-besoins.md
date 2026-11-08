# UniMada — Analyse des besoins (étape 1)

> **Thème :** Conception et réalisation d'une plateforme SaaS multitenant de gestion des concours d'entrée, des inscriptions et de la communication des universités, avec paiement Mobile Money (Papi).
> **Méthode :** 2TUP (UML), canevas ENI « UML ».
> **Source :** cahier des charges UniMada du 21/10/2026. Ce mémoire réalise le **premier incrément du MVP** : le module M2 (Inscriptions et scolarité), centré sur le concours d'entrée, l'inscription et leur paiement. Il s'appuie sur une partie réduite de M1 (structure académique) et de M7 (vitrine publique). Les modules M3 à M12 sont présentés comme perspectives.

---

## 1. Formulation du problème (→ mémoire 3.1)

Dans les universités malgaches, le concours d'entrée et l'inscription se font encore beaucoup sur papier :

- Le candidat se déplace pour déposer son dossier, puis pour payer ses frais à la banque ou à la caisse.
- Il revient ensuite à l'université pour consulter les résultats affichés.
- Le service scolarité ressaisit les dossiers dans Excel et pointe les reçus de paiement à la main.

Il en résulte des files d'attente, des pertes de dossiers, des reçus falsifiables et aucun suivi en temps réel des encaissements.

**UniMada** est une plateforme SaaS où chaque université (*tenant*) dispose de son espace isolé. Le parcours complet se fait en ligne :

1. Le candidat consulte la vitrine de l'université.
2. Il s'inscrit à un concours et **paie les frais de concours par Mobile Money** (MVola, Orange Money, Airtel Money) via la passerelle **Papi**.
3. Le service scolarité traite les candidatures et publie les résultats.
4. Le candidat admis fait son **inscription administrative** et **paie ses frais d'inscription** en ligne.
5. Il reçoit son **numéro matricule**, un **reçu** et un **certificat de scolarité vérifiables par QR code**.

L'université dispose aussi d'un **site vitrine** et d'outils de communication :

- elle publie des actualités, des annonces ciblées et les **résultats des concours** ;
- elle tient une **FAQ** et répond aux **questions des visiteurs** ;
- elle **envoie des emails groupés** aux candidats et aux étudiants ;
- elle consulte et **exporte en Excel ou CSV** ses listes de candidats et d'étudiants ;
- elle suit son activité sur un **tableau de bord**.

Le paiement n'est jamais validé sur la simple parole du navigateur : il est confirmé par la **notification de retour de Papi** (webhook). Les emails (confirmation, résultats, reçus) passent par **Brevo**.

## 2. Fonctionnalités du MVP (→ mémoire 3.2)

| # | Fonctionnalité | Pour qui |
|---|---|---|
| F1 | Authentification (email + mot de passe, JWT), rôles et isolation par université | Tous |
| F2 | Création, suspension et réactivation des universités clientes (tenants), avec leur premier administrateur | Super-admin |
| F3 | Paramétrage de l'université : informations, mentions, parcours | Administrateur université |
| F4 | Gestion des comptes du service scolarité | Administrateur université |
| F5 | Gestion des concours : parcours, niveau, année, places, dates, **frais de concours** et **frais d'inscription**, ouverture et clôture | Scolarité |
| F6 | **Vitrine publique** de l'université : présentation, formations, concours ouverts | Visiteur |
| F7 | **Inscription en ligne à un concours** : création du compte candidat, dossier (bac, contact), numéro de dossier | Candidat |
| F8 | **Paiement par Papi** (frais de concours, frais d'inscription) : création du lien, redirection vers la page Papi, **page de retour** qui suit le statut | Candidat / Étudiant / Papi |
| F9 | **Réception de la confirmation Papi** (webhook) : double vérification des jetons, contrôle du montant, mise à jour **une seule fois**, génération du reçu | Papi |
| F10 | Traitement des candidatures : validation ou rejet du dossier, saisie du résultat, **publication des résultats** | Scolarité |
| F11 | **Inscription administrative** du candidat admis, paiement, attribution du **matricule** et génération du **certificat de scolarité** | Candidat admis |
| F12 | Espace candidat / étudiant : candidatures, résultats, inscription, paiements, reçus et certificat imprimables | Candidat / Étudiant |
| F13 | **Vérification publique d'un document** par QR code ou par code | Visiteur |
| F14 | **Tableau de bord** (candidats, admis, inscrits, montants encaissés par concours) et suivi des encaissements : liste des paiements, filtres, totaux, anomalies | Scolarité / Administrateur université |
| F15 | **Emails automatiques Brevo** : inscription au concours, paiement reçu, résultats publiés, inscription validée. Un échec d'email ne bloque jamais l'opération | Système / Brevo |
| F16 | **Listes des candidats** par concours et **des étudiants** inscrits, avec recherche, filtres (concours, statut, parcours, niveau, année) et **export Excel (.xlsx) ou CSV** | Scolarité |
| F17 | **Publications de la vitrine** (actualités, événements, annonces) : brouillon puis publication, épinglage, image, **audience ciblée** (public, étudiants, candidats d'un concours, un parcours, un niveau) | Communication |
| F18 | **Publication publique des résultats d'un concours** : page de résultats (admis, liste d'attente) générée automatiquement sur la vitrine | Scolarité |
| F19 | **Emails groupés** : message à une cible (tous les étudiants, un parcours, un niveau, les candidats ou les admis d'un concours), envoyé via Brevo, avec historique et compteurs envoyés / échoués | Communication / Scolarité |
| F20 | **FAQ** de l'université : questions et réponses ordonnées, affichées sur la vitrine | Communication |
| F21 | **Questions des visiteurs** : formulaire de contact sur la vitrine ; l'université répond depuis la plateforme (réponse envoyée par email) et peut ajouter la question à la FAQ | Visiteur / Communication |

**Reporté (perspectives) :** notes LMD et délibérations (M3), cours (M4), TP (M5), messagerie (M6), examens en ligne, visio, encadrement, IA (M8 à M12), abonnements des universités, PWA hors ligne, SMS, langue malgache.

## 3. Les acteurs

| Acteur | Type | Rôle |
|---|---|---|
| **Visiteur** | Principal | Grand public, futur candidat, parent. Lit la vitrine, vérifie un document. Devient Candidat en s'inscrivant à un concours. |
| **Candidat** | Principal | S'inscrit à un concours, paie, consulte son résultat. S'il est admis, fait son inscription administrative. |
| **Étudiant** | Principal | Candidat dont l'inscription est validée. Consulte son dossier, ses reçus et son certificat. |
| **Agent de scolarité** | Principal | Gère les concours, traite les candidatures, publie les résultats, consulte et exporte les listes, suit les paiements. |
| **Chargé de communication** | Principal | Gère les publications de la vitrine, la FAQ, les réponses aux visiteurs et les emails groupés. |
| **Administrateur université** | Principal | Secrétaire général : paramètre l'université (mentions, parcours) et crée les comptes du personnel. |
| **Super-admin** | Principal | Équipe UniMada : crée et suspend les universités clientes. |
| **Papi** | Secondaire (système) | Passerelle Mobile Money : crée le lien de paiement et **notifie le résultat** (webhook). |
| **Brevo** | Secondaire (système) | Service d'emails transactionnels (plan gratuit, 300 emails par jour). |

**Généralisations :**
- Candidat et Étudiant héritent de Visiteur : un utilisateur connecté garde les droits publics.
- Administrateur université hérite d'Agent de scolarité et de Chargé de communication : il peut faire tout ce que font ces deux rôles.

## 4. Cas d'utilisation et leurs liens

| Code | Cas d'utilisation | Acteur(s) | Liens |
|---|---|---|---|
| UC01 | S'authentifier | Tous les utilisateurs inscrits | — |
| UC02 | Gérer les universités | Super-admin | «include» UC01 |
| UC03 | Paramétrer l'université | Administrateur université | «include» UC01 |
| UC04 | Gérer les comptes du personnel | Administrateur université | «include» UC01 |
| UC05 | Gérer les concours | Agent de scolarité | «include» UC01 |
| UC06 | Consulter la vitrine publique | Visiteur | — |
| UC07 | S'inscrire à un concours | Visiteur (devient Candidat), Brevo | «include» UC08 |
| UC08 | Payer des frais en ligne | Candidat, Étudiant, Papi | «extend» UC12 |
| UC09 | Recevoir la confirmation de paiement | Papi (déclencheur), Brevo | — |
| UC10 | Traiter les candidatures et publier les résultats | Agent de scolarité, Brevo | «include» UC01 |
| UC11 | S'inscrire administrativement | Candidat (admis), Brevo | «include» UC01, «include» UC08 |
| UC12 | Consulter son dossier et ses paiements | Candidat, Étudiant | «include» UC01 |
| UC13 | Vérifier un document | Visiteur | — |
| UC14 | Suivre le tableau de bord et les encaissements | Agent de scolarité | «include» UC01 |
| UC15 | Consulter et exporter les listes | Agent de scolarité | «include» UC01 |
| UC16 | Gérer les publications | Chargé de communication | «include» UC01 |
| UC17 | Envoyer un email groupé | Chargé de communication, Agent de scolarité, Brevo | «include» UC01 |
| UC18 | Gérer la FAQ | Chargé de communication | «include» UC01 |
| UC19 | Poser une question à l'université | Visiteur | — |
| UC20 | Répondre aux questions des visiteurs | Chargé de communication, Brevo | «include» UC01 ; UC18 «extend» UC20 |

Lecture des liens :
- **«include»** : le cas inclus s'exécute toujours. S'inscrire à un concours inclut le paiement des frais de concours.
- **«extend»** : le cas est optionnel.
  - UC08 étend UC12 : depuis son espace, l'utilisateur peut payer des frais restés en attente (reprise d'un paiement échoué).
  - UC18 étend UC20 : en répondant à une question, le chargé de communication peut l'ajouter à la FAQ.

## 5. Priorisation des cas d'utilisation (→ mémoire 5.4.3)

| Priorité | Cas | Justification |
|---|---|---|
| **Haute** | UC01, UC05, UC06, UC07, UC08, UC09, UC10, UC11 | Le flux de valeur : concours → paiement → résultat → inscription → paiement |
| **Moyenne** | UC12, UC13, UC14, UC15, UC16, UC17, UC19, UC20, UC03 | Suivi, preuve, pilotage et communication |
| **Basse** | UC02, UC04, UC18 | Administration (données initiales possibles par script) et contenu secondaire de la vitrine |

## 6. Descriptions textuelles (→ mémoire 5.4.2)

### UC01 — S'authentifier
- **Acteurs :** tous les utilisateurs inscrits.
- **Précondition :** l'utilisateur a un compte actif, et son université est active (sauf pour le Super-admin).
- **Scénario nominal :**
  1. L'utilisateur ouvre la page de connexion.
  2. Il saisit son email et son mot de passe.
  3. Le système vérifie les identifiants et le statut de l'université.
  4. Le système délivre un jeton JWT contenant l'identifiant de l'utilisateur, son rôle et son université.
  5. Le système redirige vers l'espace du rôle.
- **Alternatif :** 3a. Les identifiants sont incorrects : message « Email ou mot de passe incorrect ». Au bout de 5 échecs en 15 minutes, l'accès est bloqué temporairement.
- **Exception :** 3b. L'université est suspendue : accès refusé.
- **Postcondition :** l'utilisateur est connecté, limité à son université.

### UC02 — Gérer les universités
- **Acteur :** Super-admin
- **Scénario nominal :**
  1. Le Super-admin ouvre la liste des universités.
  2. Il crée une université : nom, sigle, identifiant court (*slug*), statut public ou privé, contact.
  3. Il saisit le premier administrateur de l'université (nom, email).
  4. Le système vérifie l'unicité du slug et de l'email.
  5. Le système crée l'université (statut ACTIVE) et le compte administrateur, puis envoie les accès par email (Brevo).
- **Variante :** suspendre ou réactiver une université.
- **Alternatif :** 4a. Le slug ou l'email existe déjà : erreur.

### UC03 — Paramétrer l'université
- **Acteur :** Administrateur université
- **Scénario nominal :**
  1. L'administrateur modifie les informations de l'université (présentation, contact, logo).
  2. Il ajoute ou modifie des mentions (code, nom).
  3. Il ajoute ou modifie des parcours dans une mention.
  4. Le système enregistre, en vérifiant l'unicité des codes dans l'université.
- **Alternatif :** 4a. Un parcours utilisé par un concours ne peut pas être supprimé.

### UC04 — Gérer les comptes du personnel
- **Acteur :** Administrateur université
- **Scénario nominal :**
  1. L'administrateur crée un compte (nom, prénom, email, rôle SCOLARITE ou COMMUNICATION).
  2. Le système génère un mot de passe provisoire et l'envoie par email.
- **Variante :** désactiver un compte.

### UC05 — Gérer les concours
- **Acteur :** Agent de scolarité
- **Scénario nominal (créer) :**
  1. L'agent clique sur « Nouveau concours ».
  2. Il saisit : titre, parcours, niveau d'entrée (L1, L3 ou M1), année universitaire, nombre de places, date d'ouverture, date de clôture, date de l'épreuve, frais de concours, frais d'inscription et description.
  3. Le système vérifie les dates (ouverture < clôture < épreuve) et les montants (≥ 300 Ar, minimum Papi).
  4. Le système enregistre le concours (statut BROUILLON).
  5. L'agent publie le concours : statut OUVERT, il est visible sur la vitrine.
- **Variantes :** modifier un concours BROUILLON, clôturer un concours (statut CLOS).
- **Alternatif :** 3a. Dates ou montants invalides : erreur.

### UC06 — Consulter la vitrine publique
- **Acteur :** Visiteur
- **Scénario nominal :**
  1. Le visiteur ouvre la page de l'université (`/u/<slug>`).
  2. Le système affiche :
     - la présentation et les mentions et parcours ;
     - les concours OUVERTS (dates, places, frais) ;
     - les publications d'audience PUBLIC (épinglées en premier) et les résultats de concours publiés ;
     - la FAQ et le formulaire « Poser une question ».
  3. Le visiteur ouvre le détail d'un concours et clique sur « S'inscrire », ou ouvre une publication, ou consulte une page de résultats.
- **Variante :** un utilisateur connecté (candidat, étudiant) voit en plus les publications qui le ciblent, par exemple « Étudiants L1 Informatique ».
- **Exception :** 1a. Université inconnue ou suspendue : page « introuvable ».

### UC07 — S'inscrire à un concours
- **Acteurs :** Visiteur (principal), Brevo (secondaire)
- **Précondition :** le concours est OUVERT et la date du jour est entre l'ouverture et la clôture.
- **Scénario nominal :**
  1. Le visiteur remplit le formulaire : nom, prénom, date de naissance, email, téléphone, mot de passe, série du bac, année du bac.
  2. Le système vérifie les données et l'absence de candidature déjà faite par cet email à ce concours.
  3. Le système crée le compte candidat (s'il n'existe pas) et la candidature, avec un numéro de dossier unique (statut EN_ATTENTE_PAIEMENT).
  4. Le système envoie l'email « Candidature enregistrée » (Brevo).
  5. Le système enchaîne sur le paiement des frais de concours (UC08).
- **Alternatifs :** 2a. Candidature déjà existante : le système propose de se connecter pour la reprendre. 2b. Concours clos : refus.
- **Postcondition :** la candidature existe. Elle ne sera étudiée qu'une fois payée.

### UC08 — Payer des frais en ligne
- **Acteurs :** Candidat ou Étudiant (principal), Papi (secondaire)
- **Précondition :** il existe une candidature ou une inscription EN_ATTENTE_PAIEMENT appartenant à l'utilisateur.
- **Scénario nominal :**
  1. L'utilisateur clique sur « Payer avec Mobile Money ».
  2. Le système **calcule le montant côté serveur** (frais du concours) : le navigateur n'envoie jamais de montant.
  3. Le système crée un Paiement (EN_ATTENTE) avec un jeton secret, dont il ne garde que l'empreinte SHA-256.
  4. Le système demande à Papi un lien de paiement (`POST /dashboard/api/payment-links`, en-tête `Token`), en dehors de toute transaction de base de données.
  5. Papi renvoie `paymentLink` et `notificationToken`. Le système enregistre le lien et l'empreinte du `notificationToken`.
  6. Le navigateur est redirigé vers la page Papi. L'utilisateur choisit son opérateur et valide.
  7. Papi renvoie le navigateur vers la **page de retour** UniMada.
  8. La page de retour signale le retour, puis **interroge le statut** du paiement toutes les 2 secondes, pendant 60 secondes au plus.
  9. Quand UC09 a confirmé le paiement, la page affiche « Paiement réussi » et le lien du reçu.
- **Alternatifs :**
  - 1a. Un lien en attente a été créé il y a moins de 30 secondes et n'a pas été visité : le même lien est renvoyé (double clic).
  - 1b. Le lien en attente est ancien ou a déjà été visité : il est marqué ECHOUE « Remplacé » et un nouveau lien est créé.
  - 8a. Le statut est ECHOUE : affichage « Paiement refusé » et bouton « Réessayer ».
  - 8b. Pas de confirmation après 60 secondes : affichage « En cours de confirmation, vous recevrez un email ».
- **Exception :** 4a. Papi est injoignable, ou ne répond pas dans les 20 secondes : paiement ECHOUE, message « Service de paiement indisponible, réessayez ».
- **Postcondition :** un paiement existe chez Papi. **La redirection n'est jamais une preuve de paiement.**

### UC09 — Recevoir la confirmation de paiement (retour Papi)
- **Acteurs :** Papi (déclencheur), Brevo
- **Scénario nominal :**
  1. Papi envoie `POST /api/paiements/notification?paiement=<id>&jeton=<secret>` avec le JSON du résultat.
  2. Le système vérifie le jeton de l'URL par comparaison à temps constant de son empreinte. Sinon, il répond 401.
  3. Le système vérifie le `notificationToken` et la référence marchande (= id du paiement).
  4. Si `paymentStatus` = SUCCESS, le système vérifie que le montant reçu est égal au montant demandé, en MGA.
  5. Dans **une seule transaction** :
     - passage du paiement EN_ATTENTE → REUSSI, en écriture conditionnelle (`count = 0` signifie déjà traité, rien n'est fait) ;
     - mise à jour de l'objet payé : candidature PAYEE, ou inscription VALIDEE avec attribution du matricule ;
     - génération du document (reçu, et certificat pour une inscription) avec un code de vérification.
  6. Le système envoie l'email de confirmation (Brevo).
  7. Le système répond 200 `{ recu: true }`.
- **Alternatifs :**
  - 4a. `FAILED` : le paiement passe à ECHOUE, rien n'est crédité.
  - 4b. `PENDING` ou statut inconnu : rien n'est fait (journalisé).
  - 4c. Le montant ne correspond pas : statut ANOMALIE (montant reçu et référence Papi conservés pour un remboursement).
  - 5a. Paiement reçu sur un lien « remplacé » alors que l'objet attend encore son paiement : il est accepté.
- **Postcondition :** l'objet payé change d'état **une seule fois**, même si Papi renvoie la notification plusieurs fois.

### UC10 — Traiter les candidatures et publier les résultats
- **Acteurs :** Agent de scolarité (principal), Brevo (secondaire)
- **Scénario nominal :**
  1. L'agent ouvre un concours. Le système liste les candidatures PAYEES.
  2. L'agent valide ou rejette chaque dossier, avec un motif en cas de rejet.
  3. Après l'épreuve, l'agent saisit la note de chaque candidat validé.
  4. Le système classe les candidats par note décroissante et propose : ADMIS jusqu'au nombre de places, puis LISTE_ATTENTE, puis NON_ADMIS sous la note minimale.
  5. L'agent ajuste si besoin, puis clique sur « Publier les résultats ».
  6. Le système passe le concours à RESULTATS_PUBLIES et envoie un email à chaque candidat (Brevo).
  7. Le système crée automatiquement une publication publique « Résultats — <concours> » sur la vitrine. Elle donne la liste des ADMIS puis la LISTE_ATTENTE, par ordre de mérite, avec le numéro de dossier, le nom et le prénom. Les notes ne sont pas affichées.
- **Alternatif :** 5a. Des candidats validés n'ont pas de note : la publication est refusée.
- **Postcondition :** les candidats voient leur résultat, et les admis peuvent s'inscrire.

### UC11 — S'inscrire administrativement
- **Acteurs :** Candidat admis (principal), Papi et Brevo (secondaires)
- **Précondition :** la candidature est ADMIS et les résultats sont publiés.
- **Scénario nominal :**
  1. Le candidat clique sur « Finaliser mon inscription ».
  2. Il complète son dossier : adresse, personne à contacter.
  3. Le système crée l'Inscription (EN_ATTENTE_PAIEMENT) pour le parcours, le niveau et l'année du concours.
  4. Le système enchaîne sur le paiement des frais d'inscription (UC08).
  5. Après confirmation (UC09) : l'inscription est VALIDEE, le **matricule** est attribué, le compte passe au rôle ÉTUDIANT et le certificat de scolarité est généré.
- **Alternatif :** 1a. Une inscription existe déjà pour cette candidature : reprise de cette inscription.
- **Postcondition :** l'étudiant est inscrit pour l'année et possède son certificat.

### UC12 — Consulter son dossier et ses paiements
- **Acteurs :** Candidat, Étudiant
- **Scénario nominal :**
  1. L'utilisateur ouvre son espace.
  2. Le système affiche ses candidatures (statut, résultat), son inscription (matricule, parcours) et ses paiements.
  3. L'utilisateur ouvre un reçu ou son certificat : page imprimable avec QR code.
- **Point d'extension :** payer des frais en attente (UC08).

### UC13 — Vérifier un document
- **Acteur :** Visiteur (par exemple un employeur)
- **Scénario nominal :**
  1. Le visiteur scanne le QR code, ou saisit le code de vérification sur `/verifier`.
  2. Le système affiche le type de document, l'université, le nom de l'étudiant, l'objet et la date d'émission, ainsi que la mention « Document authentique ».
- **Alternatif :** 2a. Code inconnu : « Document introuvable : il n'a pas été émis par UniMada ».

### UC14 — Suivre le tableau de bord et les encaissements
- **Acteur :** Agent de scolarité (ou Administrateur université)
- **Scénario nominal :**
  0. À la connexion, le système affiche le tableau de bord : nombre de concours ouverts, de candidatures (payées ou non), d'admis, d'étudiants inscrits pour l'année, de questions de visiteurs non traitées, le total encaissé et la répartition par concours.
  1. L'agent ouvre « Paiements ».
  2. Le système affiche les paiements de l'université : date, payeur, objet, montant, opérateur, statut, référence Papi.
  3. L'agent filtre par concours, objet, statut ou période. Le système affiche le total encaissé.
  4. Les paiements en ANOMALIE sont mis en évidence. L'agent peut les marquer « remboursé » (remboursement fait à la main chez Papi).

### UC15 — Consulter et exporter les listes
- **Acteur :** Agent de scolarité
- **Scénario nominal :**
  1. L'agent ouvre « Candidats » (par concours) ou « Étudiants » (par année).
  2. Le système affiche la liste, paginée, de l'université seulement :
     - **candidats** : n° de dossier, nom, prénom, email, téléphone, bac, statut, note, rang, paiement ;
     - **étudiants** : matricule, nom, prénom, email, téléphone, parcours, niveau, année, date d'inscription.
  3. L'agent recherche par nom, numéro ou matricule, et filtre (statut, parcours, niveau, année).
  4. L'agent clique sur « Exporter Excel » ou « Exporter CSV ».
  5. Le système génère le fichier **avec les filtres en cours** (`.xlsx` avec une ligne d'en-tête en gras ; `.csv` en UTF-8 avec BOM et séparateur `;`, pour Excel en français), puis le navigateur le télécharge.
- **Alternatif :** 5a. La liste est vide : le fichier ne contient que l'en-tête.
- **Postcondition :** l'export est journalisé (qui, quand, combien de lignes).

### UC16 — Gérer les publications
- **Acteur :** Chargé de communication
- **Scénario nominal :**
  1. Le chargé de communication clique sur « Nouvelle publication ».
  2. Il saisit le titre, le contenu, une image optionnelle (URL), le type (ACTUALITE, EVENEMENT, ANNONCE) et l'audience :
     - PUBLIC ;
     - ETUDIANTS, éventuellement limité à un parcours et/ou un niveau ;
     - CANDIDATS d'un concours.
  3. Il enregistre en brouillon, ou publie tout de suite. Il peut épingler la publication.
  4. Le système enregistre la publication. Une publication PUBLIEE apparaît sur la vitrine (PUBLIC) ou dans l'espace des personnes ciblées.
- **Variantes :** modifier, dépublier, supprimer une publication.
- **Alternatif :** 2a. Audience ETUDIANTS avec un parcours d'une autre université : refus.

### UC17 — Envoyer un email groupé
- **Acteurs :** Chargé de communication ou Agent de scolarité (principal), Brevo (secondaire)
- **Scénario nominal :**
  1. L'utilisateur ouvre « Emails groupés » puis « Nouvel envoi ».
  2. Il choisit la cible :
     - tous les étudiants de l'année, d'un parcours ou d'un niveau ;
     - les candidats ou les admis d'un concours.
  3. Le système affiche le **nombre de destinataires**.
  4. L'utilisateur saisit l'objet et le message, puis confirme.
  5. Le système crée la Campagne (statut EN_COURS) et envoie les emails via Brevo par lots de 50.
  6. Le système met à jour les compteurs (envoyés, échecs), puis passe la campagne à TERMINEE.
- **Alternatifs :** 3a. Aucun destinataire : envoi impossible. 5a. Le quota quotidien Brevo est dépassé : les emails restants sont en échec et la campagne est TERMINEE_AVEC_ERREURS.
- **Postcondition :** l'historique de l'envoi est consultable.

### UC18 — Gérer la FAQ
- **Acteur :** Chargé de communication
- **Scénario nominal :**
  1. Il ajoute une entrée (question, réponse, ordre d'affichage).
  2. Il la publie ou la masque. Les entrées publiées apparaissent sur la vitrine, dans l'ordre choisi.
- **Variantes :** modifier, réordonner, supprimer.

### UC19 — Poser une question à l'université
- **Acteur :** Visiteur
- **Scénario nominal :**
  1. Depuis la vitrine, le visiteur ouvre « Poser une question ».
  2. Il saisit son nom, son email, un sujet et son message.
  3. Le système vérifie les champs et la limite anti-abus (5 questions par heure et par adresse IP).
  4. Le système enregistre la question (statut NOUVELLE) et affiche « Votre question a été envoyée, la réponse vous sera envoyée par email ».
- **Alternatif :** 3a. Limite dépassée : message « Réessayez plus tard ».

### UC20 — Répondre aux questions des visiteurs
- **Acteurs :** Chargé de communication (principal), Brevo (secondaire)
- **Scénario nominal :**
  1. Il ouvre « Questions des visiteurs ». Les NOUVELLES apparaissent en premier.
  2. Il ouvre une question et rédige sa réponse.
  3. Le système enregistre la réponse (statut REPONDUE, date, auteur) et l'envoie au visiteur par email (Brevo).
- **Point d'extension :** « Ajouter à la FAQ » (UC18). La question et la réponse deviennent une entrée de FAQ, que l'on peut retoucher.
- **Variante :** archiver une question (spam, doublon).

## 7. Règles de gestion (→ mémoire 5.3)

- **RG01 (multitenant)** Chaque université est un *tenant* isolé, et chaque donnée métier lui appartient (`universiteId`). Un utilisateur ne voit et ne modifie que les données de son université. Seul le Super-admin a une vue transverse. L'université de la requête est déterminée par le serveur, jamais par une valeur envoyée par le navigateur :
  - par le **jeton** pour le back-office et l'espace candidat ;
  - par le **slug** de l'URL pour la vitrine.

  L'isolation est vérifiée deux fois : par l'application (filtre `universiteId` dans chaque requête) et par la base (Row-Level Security PostgreSQL). Voir §9.
- **RG02** Rôles : SUPER_ADMIN, ADMIN_UNIV, SCOLARITE, COMMUNICATION, CANDIDAT, ETUDIANT. L'email est unique sur toute la plateforme.
- **RG03** Le slug d'une université est unique. Une université SUSPENDUE n'a plus de vitrine, et ses utilisateurs ne peuvent plus se connecter.
- **RG04** Une mention a un code unique dans l'université, et un parcours a un code unique dans sa mention.
- **RG05** Un concours porte sur un parcours et un niveau d'entrée (L1, L3 ou M1) pour une année universitaire. Ses dates respectent ouverture < clôture < épreuve.
- **RG06** Les frais (concours et inscription) sont des entiers en Ariary, d'au moins 300 Ar (minimum imposé par Papi).
- **RG07** Un candidat ne peut déposer qu'une candidature par concours. Le numéro de dossier est unique (format `SIGLE-ANNÉE-000123`).
- **RG08** Une candidature n'est étudiée que si les frais de concours sont payés (statut PAYEE).
- **RG09** Le classement se fait par note décroissante. Sont ADMIS les candidats dans la limite des places, puis LISTE_ATTENTE. Sous 10/20, le candidat est NON_ADMIS.
- **RG10** Seul un candidat ADMIS, après publication des résultats, peut s'inscrire administrativement. Une candidature donne lieu à au plus une inscription.
- **RG11** Le matricule est attribué **à la confirmation du paiement** des frais d'inscription. Il est unique dans l'université (format `ANNÉE-PARCOURS-0001`).
- **RG12** Le montant d'un paiement est toujours calculé par le serveur, jamais reçu du navigateur.
- **RG13** Un paiement n'est REUSSI que sur notification de Papi vérifiée (jeton de l'URL + `notificationToken` + référence + montant + devise MGA). La page de retour ne prouve rien.
- **RG14** Idempotence : passage EN_ATTENTE → REUSSI par écriture conditionnelle, `referenceExterne` unique, et un seul paiement EN_ATTENTE par objet. Une notification rejouée ne crédite jamais deux fois.
- **RG15** Montant reçu différent du montant demandé, ou objet déjà payé : statut ANOMALIE, à rembourser à la main.
- **RG16** Un lien de paiement est réutilisé seulement s'il a moins de 30 secondes et n'a pas été visité. Sinon, il est remplacé.
- **RG17** Chaque paiement réussi produit un reçu numéroté. Chaque inscription validée produit un certificat de scolarité. Chaque document a un code de vérification unique et public.
- **RG18** Les emails (Brevo) sont envoyés après l'opération. Leur échec est journalisé mais ne l'annule pas.
- **RG19** Les secrets (jetons, `notificationToken`) ne sont stockés que sous forme d'empreinte SHA-256. Les mots de passe sont hachés avec bcrypt.
- **RG20** Un export (Excel ou CSV) ne contient que les données de l'université de l'utilisateur, avec les filtres affichés. Chaque export est journalisé.
- **RG21** Une publication a une audience. Une publication PUBLIC est visible par tous, sinon seulement par les utilisateurs ciblés de l'université. Seules les publications PUBLIEES sont visibles, épinglées d'abord, puis de la plus récente à la plus ancienne.
- **RG22** La page publique de résultats n'affiche jamais les notes, seulement le rang, le n° de dossier et le nom des ADMIS et de la LISTE_ATTENTE.
- **RG23** Un email groupé n'est envoyé qu'aux comptes actifs de l'université, à une seule adresse par personne (dédoublonnage), par lots, dans la limite du quota Brevo (300 par jour en plan gratuit).
- **RG24** Une question de visiteur est limitée à 5 par heure et par adresse IP. Sa réponse est envoyée par email une seule fois. Une question REPONDUE ne peut plus être modifiée.
- **RG25** Seules les entrées de FAQ publiées apparaissent sur la vitrine, triées par ordre croissant.

## 8. Dictionnaire des données (→ mémoire 5.2)

**Convention de nommage :** chaque attribut commence par le nom de sa table, au format camelCase. Par exemple, `concoursTitre` est le titre du concours ; la colonne SQL correspondante est `concours_titre`. Cette convention permet de trier le dictionnaire **par ordre alphabétique** tout en regroupant les attributs de chaque entité.

Les clés étrangères (`universiteId`, `concoursId`, `candidatId`…) ne figurent pas dans le dictionnaire. Elles portent le nom de la clé primaire qu'elles référencent, parfois précédé d'un rôle (`candidat`, `etudiant`, `auteur`, `titulaire`, `repondant`), et elles sont représentées par les associations du diagramme de classes.

| N° | Code | Désignation | Type | Taille / valeurs | Entité |
|---|---|---|---|---|---|
| 1 | campagneEmailCible | Cible des destinataires | Énumération | ETUDIANTS, CANDIDATS_CONCOURS, ADMIS_CONCOURS | CampagneEmail |
| 2 | campagneEmailEnvoyeeLe | Date d'envoi | Date-heure | — | CampagneEmail |
| 3 | campagneEmailId | Identifiant de l'email groupé | UUID | — | CampagneEmail |
| 4 | campagneEmailMessage | Message | Texte | 2000 | CampagneEmail |
| 5 | campagneEmailNbDestinataires | Nombre de destinataires | Entier | ≥ 0 | CampagneEmail |
| 6 | campagneEmailNbEchecs | Nombre d'échecs | Entier | ≥ 0 | CampagneEmail |
| 7 | campagneEmailNbEnvoyes | Nombre d'emails envoyés | Entier | ≥ 0 | CampagneEmail |
| 8 | campagneEmailNiveau | Niveau de l'email groupé | Énumération | L1, L2, L3, M1, M2 | CampagneEmail |
| 9 | campagneEmailObjet | Objet de l'email groupé | Texte | — | CampagneEmail |
| 10 | campagneEmailStatut | Statut de l'email groupé | Énumération | EN_COURS, TERMINEE, TERMINEE_AVEC_ERREURS | CampagneEmail |
| 11 | candidatureAnneeBac | Année du baccalauréat | Entier | 4 | Candidature |
| 12 | candidatureDeposeLe | Date de dépôt | Date-heure | — | Candidature |
| 13 | candidatureId | Identifiant de la candidature | UUID | — | Candidature |
| 14 | candidatureMotifRejet | Motif du rejet du dossier | Texte | 255 | Candidature |
| 15 | candidatureNote | Note à l'épreuve | Décimal | 0 à 20 | Candidature |
| 16 | candidatureNumeroDossier | Numéro de dossier | Texte | 30, unique | Candidature |
| 17 | candidatureRang | Rang au classement | Entier | — | Candidature |
| 18 | candidatureSerieBac | Série du baccalauréat | Texte | 10 | Candidature |
| 19 | candidatureStatut | Statut de la candidature | Énumération | EN_ATTENTE_PAIEMENT, PAYEE, VALIDEE, REJETEE, ADMIS, LISTE_ATTENTE, NON_ADMIS | Candidature |
| 20 | concoursAnneeUniversitaire | Année universitaire | Texte | 9 (2026-2027) | Concours |
| 21 | concoursCreeLe | Date de création de le concours | Date-heure | — | Concours |
| 22 | concoursDateCloture | Date de clôture des inscriptions | Date | — | Concours |
| 23 | concoursDateEpreuve | Date de l'épreuve | Date | — | Concours |
| 24 | concoursDateOuverture | Date d'ouverture des inscriptions | Date | — | Concours |
| 25 | concoursDescription | Description | Texte | texte long | Concours |
| 26 | concoursFraisConcours | Frais de concours (Ar) | Entier | ≥ 300 | Concours |
| 27 | concoursFraisInscription | Frais d'inscription (Ar) | Entier | ≥ 300 | Concours |
| 28 | concoursId | Identifiant de le concours | UUID | — | Concours |
| 29 | concoursNbPlaces | Nombre de places | Entier | > 0 | Concours |
| 30 | concoursNiveau | Niveau de le concours | Énumération | L1, L2, L3, M1, M2 | Concours |
| 31 | concoursStatut | Statut de le concours | Énumération | BROUILLON, OUVERT, CLOS, RESULTATS_PUBLIES | Concours |
| 32 | concoursTitre | Titre | Texte | 200 | Concours |
| 33 | documentCodeVerification | Code public de vérification (QR) | Texte | 10, unique | Document |
| 34 | documentEmisLe | Date d'émission | Date-heure | — | Document |
| 35 | documentId | Identifiant de le document | UUID | — | Document |
| 36 | documentNumero | Numéro du document | Texte | 30 | Document |
| 37 | documentType | Type de le document | Énumération | RECU, CERTIFICAT_SCOLARITE | Document |
| 38 | faqId | Identifiant de l'entrée de FAQ | UUID | — | Faq |
| 39 | faqOrdre | Ordre d'affichage | Entier | — | Faq |
| 40 | faqPubliee | Publiée sur la vitrine | Booléen | — | Faq |
| 41 | faqQuestion | Question | Texte | 255 | Faq |
| 42 | faqReponse | Réponse | Texte | texte long | Faq |
| 43 | inscriptionAdresse | Adresse | Texte | 255 | Inscription |
| 44 | inscriptionAnneeUniversitaire | Année universitaire | Texte | 9 (2026-2027) | Inscription |
| 45 | inscriptionContactUrgence | Personne à contacter | Texte | 255 | Inscription |
| 46 | inscriptionCreeLe | Date de création de l'inscription | Date-heure | — | Inscription |
| 47 | inscriptionId | Identifiant de l'inscription | UUID | — | Inscription |
| 48 | inscriptionMatricule | Numéro matricule | Texte | 30, unique par université | Inscription |
| 49 | inscriptionNiveau | Niveau de l'inscription | Énumération | L1, L2, L3, M1, M2 | Inscription |
| 50 | inscriptionStatut | Statut de l'inscription | Énumération | EN_ATTENTE_PAIEMENT, VALIDEE, ANNULEE | Inscription |
| 51 | inscriptionValideeLe | Date de validation | Date-heure | — | Inscription |
| 52 | journalExportCreeLe | Date de création de l'export | Date-heure | — | JournalExport |
| 53 | journalExportFiltres | Filtres appliqués | JSON | JSON | JournalExport |
| 54 | journalExportFormat | Format du fichier | Énumération | XLSX, CSV | JournalExport |
| 55 | journalExportId | Identifiant de l'export | UUID | — | JournalExport |
| 56 | journalExportListe | Liste exportée | Énumération | CANDIDATS, ETUDIANTS | JournalExport |
| 57 | journalExportNbLignes | Nombre de lignes exportées | Entier | ≥ 0 | JournalExport |
| 58 | mentionCode | Code de la mention | Texte | 20 | Mention |
| 59 | mentionId | Identifiant de la mention | UUID | — | Mention |
| 60 | mentionNom | Nom de la mention | Texte | 150 | Mention |
| 61 | paiementConfirmeLe | Date de confirmation | Date-heure | — | Paiement |
| 62 | paiementCreeLe | Date de création de le paiement | Date-heure | — | Paiement |
| 63 | paiementErreur | Motif d'échec ou d'anomalie | Texte | 255 | Paiement |
| 64 | paiementId | Identifiant de le paiement | UUID | — | Paiement |
| 65 | paiementJetonHash | Empreinte SHA-256 du jeton de notification | Texte | 64 | Paiement |
| 66 | paiementMethode | Opérateur de paiement | Énumération | MVOLA, ORANGE_MONEY, AIRTEL_MONEY, CARTE | Paiement |
| 67 | paiementMontant | Montant demandé (Ar) | Entier | ≥ 300 | Paiement |
| 68 | paiementMontantRecu | Montant notifié par Papi (Ar) | Entier | — | Paiement |
| 69 | paiementNotificationTokenHash | Empreinte SHA-256 du notificationToken Papi | Texte | 64 | Paiement |
| 70 | paiementObjet | Objet de le paiement | Énumération | FRAIS_CONCOURS, FRAIS_INSCRIPTION | Paiement |
| 71 | paiementReferenceExterne | Référence de la transaction chez Papi | Texte | 100, unique | Paiement |
| 72 | paiementStatut | Statut de le paiement | Énumération | EN_ATTENTE, REUSSI, ECHOUE, ANOMALIE, REMBOURSE | Paiement |
| 73 | paiementUrl | Lien de la page de paiement Papi | Texte | 500 | Paiement |
| 74 | paiementVisiteLe | Date du retour depuis Papi | Date-heure | — | Paiement |
| 75 | parcoursCode | Code de le parcours | Texte | 20 | Parcours |
| 76 | parcoursId | Identifiant de le parcours | UUID | — | Parcours |
| 77 | parcoursNom | Nom de le parcours | Texte | 150 | Parcours |
| 78 | publicationAudience | Audience | Énumération | PUBLIC, ETUDIANTS, CANDIDATS | Publication |
| 79 | publicationContenu | Contenu | Texte | texte long | Publication |
| 80 | publicationCreeLe | Date de création de la publication | Date-heure | — | Publication |
| 81 | publicationEpinglee | Épinglée | Booléen | — | Publication |
| 82 | publicationId | Identifiant de la publication | UUID | — | Publication |
| 83 | publicationImageUrl | Adresse de l'image | Texte | 500 | Publication |
| 84 | publicationNiveau | Niveau de la publication | Énumération | L1, L2, L3, M1, M2 | Publication |
| 85 | publicationPublieeLe | Date de publication | Date-heure | — | Publication |
| 86 | publicationStatut | Statut de la publication | Énumération | BROUILLON, PUBLIEE | Publication |
| 87 | publicationTitre | Titre | Texte | 200 | Publication |
| 88 | publicationType | Type de la publication | Énumération | ACTUALITE, EVENEMENT, ANNONCE, RESULTAT_CONCOURS | Publication |
| 89 | questionVisiteurEmail | Adresse email | Texte | 150, unique | QuestionVisiteur |
| 90 | questionVisiteurId | Identifiant de la question du visiteur | UUID | — | QuestionVisiteur |
| 91 | questionVisiteurMessage | Message | Texte | 2000 | QuestionVisiteur |
| 92 | questionVisiteurNom | Nom de la question du visiteur | Texte | 150 | QuestionVisiteur |
| 93 | questionVisiteurPoseeLe | Date de la question | Date-heure | — | QuestionVisiteur |
| 94 | questionVisiteurReponduLe | Date de la réponse | Date-heure | — | QuestionVisiteur |
| 95 | questionVisiteurReponse | Réponse | Texte | texte long | QuestionVisiteur |
| 96 | questionVisiteurStatut | Statut de la question du visiteur | Énumération | NOUVELLE, REPONDUE, ARCHIVEE | QuestionVisiteur |
| 97 | questionVisiteurSujet | Sujet | Texte | 150 | QuestionVisiteur |
| 98 | universiteCreeLe | Date de création de l'université | Date-heure | — | Universite |
| 99 | universiteEmailContact | Email de contact | Texte | 150 | Universite |
| 100 | universiteId | Identifiant de l'université | UUID | — | Universite |
| 101 | universiteLogoUrl | Adresse du logo | Texte | 500 | Universite |
| 102 | universiteNom | Nom de l'université | Texte | 150 | Universite |
| 103 | universitePresentation | Texte de présentation | Texte | texte long | Universite |
| 104 | universiteSigle | Sigle | Texte | 20 | Universite |
| 105 | universiteSlug | Identifiant d'URL de la vitrine | Texte | 50, unique | Universite |
| 106 | universiteStatut | Statut de l'université | Énumération | ACTIVE, SUSPENDUE | Universite |
| 107 | universiteTelephoneContact | Téléphone de contact | Texte | 20 | Universite |
| 108 | universiteType | Type de l'université | Énumération | PUBLIQUE, PRIVEE | Universite |
| 109 | utilisateurActif | Compte actif | Booléen | — | Utilisateur |
| 110 | utilisateurCreeLe | Date de création de l'utilisateur | Date-heure | — | Utilisateur |
| 111 | utilisateurDateNaissance | Date de naissance | Date | — | Utilisateur |
| 112 | utilisateurEmail | Adresse email | Texte | 150, unique | Utilisateur |
| 113 | utilisateurId | Identifiant de l'utilisateur | UUID | — | Utilisateur |
| 114 | utilisateurMotDePasseHash | Mot de passe haché (bcrypt) | Texte | 255 | Utilisateur |
| 115 | utilisateurNom | Nom de l'utilisateur | Texte | 150 | Utilisateur |
| 116 | utilisateurPrenom | Prénom | Texte | 100 | Utilisateur |
| 117 | utilisateurRole | Rôle | Énumération | SUPER_ADMIN, ADMIN_UNIV, SCOLARITE, COMMUNICATION, CANDIDAT, ETUDIANT | Utilisateur |
| 118 | utilisateurTelephone | Téléphone | Texte | 20 | Utilisateur |

## 9. Exigence de sécurité centrale : le multitenant (→ mémoire 3.2 et 5.5)

UniMada est un **SaaS multitenant** : une seule application et une seule base servent toutes les universités clientes. Chaque université est un **tenant**. Ce choix réduit les coûts (un seul serveur, une seule mise à jour pour tous). Il impose en contrepartie une exigence de sécurité absolue : **aucune université ne doit pouvoir lire ou modifier les données d'une autre**. Une fuite serait un risque légal (loi malgache n° 2014-038 sur les données personnelles) et commercial majeur.

| Élément | Choix |
|---|---|
| Modèle de données | Base et schéma **partagés**, colonne `universite_id` sur chaque table métier. Les tables enfants (parcours, candidature) sont rattachées par leur parent. |
| Registre des tenants | Table `universite` (slug unique, statut ACTIVE / SUSPENDUE). Une université suspendue n'a plus de vitrine et ses comptes ne peuvent plus se connecter (RG03). |
| Résolution du tenant | **Jeton JWT** (`universiteId`, signé par le serveur) pour les utilisateurs connectés ; **slug** de l'URL (`/u/eni`) pour la vitrine ; **contexte système**, seulement pour le super-admin, la connexion (recherche par email), le webhook Papi (authentifié par deux secrets) et la vérification d'un document (code secret). |
| Isolation, niveau 1 : application | Chaque service filtre explicitement par `universiteId`. Le contrôleur ne lit jamais l'université dans la requête du client. |
| Isolation, niveau 2 : base de données | **Row-Level Security PostgreSQL** (`ENABLE` + `FORCE`) sur les 13 tables métier. Pour chaque requête HTTP, le serveur ouvre une connexion dédiée et fixe `app.universite_id`. Les politiques ne laissent passer que les lignes de ce tenant. Sans contexte, la base ne renvoie **rien** (*fail closed*). L'application se connecte avec un rôle **non superutilisateur**, pour que la RLS ne puisse pas être contournée. |
| Isolation, niveau 3 : tests | Le script de test vérifie que la scolarité d'une université B voit 0 candidat et reçoit « introuvable » sur un concours de l'université A. |
| Rôles | RBAC par université (RG02). Un même email ne peut appartenir qu'à une université. |
