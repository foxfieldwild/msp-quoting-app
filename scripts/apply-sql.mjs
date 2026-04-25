#!/usr/bin/env node
// One-off script to apply a SQL file to the linked Supabase project via the
// Management API. Used when direct Postgres connection is not available.
//
// Usage: node scripts/apply-sql.mjs <path-to-sql-file>
// Requires env vars: SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF
//
// This is NOT part of the runtime app — it's a scaffolding helper.

import { readFileSync } from "node:fs";
import { argv, env, exit } from "node:process";

const file = argv[2];
if (!file) {
  console.error("Usage: node scripts/apply-sql.mjs <path-to-sql-file>");
  exit(1);
}
const token = env.SUPABASE_ACCESS_TOKEN;
const ref = env.SUPABASE_PROJECT_REF;
if (!token || !ref) {
  console.error("Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF env vars");
  exit(1);
}

const sql = readFileSync(file, "utf8");
const res = await fetch(
  `https://api.supabase.com/v1/projects/${ref}/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  },
);

const text = await res.text();
if (!res.ok) {
  console.error(`HTTP ${res.status} ${res.statusText}`);
  console.error(text);
  exit(1);
}
console.log(`OK (${res.status})`);
// Only log a compact preview of the response
try {
  const parsed = JSON.parse(text);
  const rows = Array.isArray(parsed) ? parsed.length : "n/a";
  console.log(`rows: ${rows}`);
} catch {
  console.log(text.slice(0, 500));
}
