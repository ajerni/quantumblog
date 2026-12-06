# Quantum Weekly

A public Saturday brief on quantum computing for people who know software and do not know linear algebra. Stories link to a small concept map.

## Setup

```bash
cp .env.example .env
# fill the blank keys
npm install
npm run db:apply
npm run bucket
npm run dev
```

`npm run db:apply` runs [supabase/migrations/001_init.sql](supabase/migrations/001_init.sql) against `https://supabase.wineagent.ch` using the service role. That creates the tables, the row level security, and the twelve concept cards.

`npm run bucket` creates the private MinIO bucket `quantumblog` at `https://s3.wineagent.ch`.

Create an editor in Supabase Authentication, then:

```sql
insert into public.editors (user_id) values ('YOUR-USER-UUID');
```

Sign in at `/review`. The page shows the user id if the row is missing.

## Saturday job

`npm run saturday` runs the draft locally: three Exa searches, dedupe, an OpenRouter brief, closed-set concept tags, a draft issue, and `raw/YYYY-MM-DD.json` in MinIO.

The queries, domain list, prompt, and rubric are in `editorial/`.

Import [n8n/saturday-issue.json](n8n/saturday-issue.json) at `https://n8n.wineagent.ch/`. The workflow timezone is Europe/Zurich and the schedule is 07:00 every Saturday. Set the HTTP node URL to `https://YOUR_PUBLIC_HOST/api/ingest` and the `x-ingest-secret` header to `INGEST_SECRET`.

A published issue is left alone if the job runs again. A draft for the same week is replaced.

## Deploy

`docker compose up -d --build` on the VPS, on the `alnetwork` Docker network, behind Traefik. Set `PUBLIC_HOST` in `.env` first. The app reads its environment when the container starts.
