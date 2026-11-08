# UniMada

UniMada est une plateforme SaaS **multitenant** pour les universités malgaches. Elle couvre les concours d'entrée et les inscriptions, le paiement Mobile Money via **Papi**, une vitrine publique pour chaque université, les emails via **Brevo**, et l'export des listes en Excel ou CSV.

- Backend : Express + TypeScript, Drizzle ORM, PostgreSQL 16 avec Row-Level Security (`server/`).
- Frontend : React + Vite + Tailwind (`client/`), généré avec Claude Code (`docs/PROMPT_FRONTEND_CLAUDE_CODE.md`).
- Documentation : `docs/` (analyse, conception, API, diagrammes).

## Installation sous Windows + WSL (Ubuntu) avec Docker

Prérequis : **Docker Desktop lancé** sous Windows, avec l'intégration WSL activée pour Ubuntu (*Settings → Resources → WSL Integration*). Node.js 20+ et pnpm doivent être installés dans WSL.

```bash
# 1. PostgreSQL 17 dans Docker (port 5433 ; le 5432 reste à l'hôtel)
docker compose up -d
docker compose ps                  # « healthy »
# init.sql crée le rôle « unimada » (NON superutilisateur, pour que la RLS s'applique) et les bases unimada et unimada_test

# 2. Dépendances et configuration
pnpm install
cp .env.example server/.env        # DATABASE_URL=postgresql://unimada:unimada@localhost:5433/unimada

# 3. Tables + politiques RLS, puis données de démo
pnpm db:migrate
pnpm db:seed

# 4. Lancer
pnpm faux-papi                     # simulateur Papi :4010 (PAPI_BASE_URL=http://localhost:4010, PAPI_API_KEY=dev)
pnpm dev                           # API :4000 + client :5173
bash server/scripts/test-parcours.sh   # test de bout en bout (sudo apt install jq)
```

Console SQL : `docker compose exec postgres psql -U unimada -d unimada`. ⚠️ `docker compose down -v` efface aussi les données.

## Paiement réel avec Papi

1. Dans `server/.env`, mettre `PAPI_BASE_URL=https://app.papi.mg`, `PAPI_API_KEY=<ta clé>` et `PAPI_MODE_TEST=true`.
2. Papi doit pouvoir joindre l'API pour envoyer ses notifications. Lancer `cloudflared tunnel --url http://localhost:4000`, puis mettre l'URL obtenue dans `PUBLIC_URL`.
3. En sandbox, le numéro MVola de test `0341230001` réussit, `0341230002` échoue (solde insuffisant).
