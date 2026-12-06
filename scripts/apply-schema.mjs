import { readFileSync } from "node:fs";
import path from "node:path";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env, then run npm run db:apply.");
  process.exit(1);
}

const query = readFileSync(path.join(process.cwd(), "supabase/migrations/001_init.sql"), "utf8");
const response = await fetch(`${url}/pg/query`, {
  method: "POST",
  headers: {
    apikey: key,
    authorization: `Bearer ${key}`,
    "content-type": "application/json",
  },
  body: JSON.stringify({ query }),
});

const text = await response.text();
if (!response.ok) {
  console.error(`Schema apply failed (${response.status}).`);
  console.error(text.slice(0, 2000));
  process.exit(1);
}

console.log("Schema applied.");
