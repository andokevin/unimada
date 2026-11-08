# UniMada

UniMada est une plateforme SaaS **multitenant** pour les universités malgaches. Elle couvre les concours d'entrée et les inscriptions, le paiement Mobile Money via **Papi**, une vitrine publique pour chaque université, les emails via **Brevo**, et l'export des listes en Excel ou CSV.

- Backend : Express + TypeScript, Drizzle ORM, PostgreSQL 16 avec Row-Level Security (`server/`).
- Frontend : React + Vite + Tailwind (`client/`), généré avec Claude Code (`docs/PROMPT_FRONTEND_CLAUDE_CODE.md`).
- Documentation : `docs/` (analyse, conception, API, diagrammes).

## Installation sous Windows + WSL (Ubuntu)

```bash
# 1. PostgreSQL dans WSL
sudo service postgresql start
sudo -u postgres psql -c "CREATE ROLE unimada LOGIN PASSWORD 'unimada';"   # rôle NON superutilisateur (RLS)
sudo -u postgres psql -c "CREATE DATABASE unimada OWNER unimada;"

# 2. Dépendances et configuration
pnpm install
cp .env.example server/.env        # puis adapter si besoin

# 3. Base de données : tables + politiques RLS, puis données de démo
pnpm db:migrate
pnpm db:seed

# 4. Lancer (3 terminaux)
pnpm faux-papi                     # simulateur Papi sur :4010 (mettre PAPI_BASE_URL=http://localhost:4010 et PAPI_API_KEY=dev)
pnpm dev                           # API :4000 + client :5173
bash server/scripts/test-parcours.sh   # test de bout en bout de l'API (nécessite jq)
```

Comptes de démonstration (mot de passe `Unimada2026!`) : `superadmin@unimada.mg`, `admin@eni.mg`, `scolarite@eni.mg`, `com@eni.mg`, et les mêmes en `@ist.mg`.

## Paiement réel avec Papi

1. Dans `server/.env`, mettre `PAPI_BASE_URL=https://app.papi.mg`, `PAPI_API_KEY=<ta clé>` et `PAPI_MODE_TEST=true`.
2. Papi doit pouvoir joindre l'API pour envoyer ses notifications. Lancer `cloudflared tunnel --url http://localhost:4000`, puis mettre l'URL obtenue dans `PUBLIC_URL`.
3. En sandbox, le numéro MVola de test `0341230001` réussit, `0341230002` échoue (solde insuffisant).
