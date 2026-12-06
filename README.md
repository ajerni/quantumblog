# Quantum Weekly

A public Saturday brief on quantum computing for people who know software and do not know linear algebra. Stories link to a small concept map.

Public site: `https://quantum.wineagent.ch` once `PUBLIC_HOST` is set to that name.

## Setup

```bash
cp .env.example .env
# fill the blank keys
npm install
npm run db:apply
npm run bucket
npm run dev
```

`npm run db:apply` runs [supabase/migrations/001_init.sql](supabase/migrations/001_init.sql) against `https://supabase.wineagent.ch` using the service role. That creates the tables, the row level security, and the concept cards. Running it again refreshes the card text.

`npm run bucket` creates the private MinIO bucket `quantumblog` at `https://s3.wineagent.ch`. Leave `S3_REGION=us-east-1`. MinIO ignores the region, and the S3 client still requires one.

Keys already used by the wineagent VPS:

| `.env` name | Copy from |
|---|---|
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `SUPABASE_KEY` in `triggerdev/hostinger/wineagent/.env` |
| `SUPABASE_SERVICE_ROLE_KEY` | the same name in that file |
| `S3_ACCESS_KEY` | `MINIO_ROOT_USER` in `hostinger/containers/minio/.env` |
| `S3_SECRET_KEY` | `MINIO_ROOT_PASSWORD` in that file |
| `INGEST_SECRET` | any long random string you invent (`openssl rand -hex 32`) |

Create an editor in Supabase Authentication (**Authentication → Users**), then in the SQL editor:

```sql
insert into public.editors (user_id) values ('YOUR-USER-UUID');
```

The table is **Table Editor → public → editors**. Sign in at `/review`. The page shows the user id if the row is missing.

## Saturday job

`npm run saturday` runs the draft locally: three Exa searches, dedupe, an OpenRouter brief, closed-set concept tags, a draft issue, and `raw/YYYY-MM-DD.json` in MinIO.

The queries, domain list, prompt, and rubric are in `editorial/`. New concept cards are not created by the job. A missing idea is filed as a private suggestion on `/review`.

Import [n8n/saturday-issue.json](n8n/saturday-issue.json) at `https://n8n.wineagent.ch/`. The workflow timezone is Europe/Zurich and the schedule is 07:00 every Saturday. Set the HTTP node URL to `https://quantum.wineagent.ch/api/ingest` and the `x-ingest-secret` header to the same `INGEST_SECRET` as in `.env`.

A published issue is left alone if the job runs again. A draft for the same week is replaced.

## Deploy

The site container runs on the wineagent VPS, on the `alnetwork` Docker network, behind Traefik. Supabase, MinIO, and n8n stay where they already are.

1. Add a DNS A record for `quantum.wineagent.ch` to the same address as `n8n.wineagent.ch`.
2. Clone this repo on the VPS. `node_modules` is not needed. The image installs dependencies while it builds.
3. Copy your local `.env` next to `docker-compose.yml`. It is not in git. Set `PUBLIC_HOST=quantum.wineagent.ch` with no `https://`.
4. Build and start:

```bash
docker compose up -d --build
```

Traefik serves `https://quantum.wineagent.ch` and requests a certificate for that name.

## Update on the VPS

Code changes, including page copy, are compiled into the image by `npm run build`. Pulling the repo does not change the running site until you rebuild.

On your machine:

```bash
git add -A
git commit -m "Describe the change."
git push
```

On the VPS, in the project directory:

```bash
git pull
docker compose up -d --build
```

`git pull` leaves the server `.env` in place. Rebuild when the change is in the app, the Dockerfile, or `package-lock.json`. A change that is only in Supabase or n8n does not need a new image.
