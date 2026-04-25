#!/usr/bin/env node
// Verify the initial schema is in place by counting rows in seeded tables.

import { env, exit } from "node:process";

const token = env.SUPABASE_ACCESS_TOKEN;
const ref = env.SUPABASE_PROJECT_REF;
if (!token || !ref) {
  console.error("Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF");
  exit(1);
}

const q = async (sql) => {
  const r = await fetch(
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
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
};

const tables = [
  "settings",
  "spec_templates",
  "clients",
  "purchases",
  "inventory_items",
  "quotes",
  "quote_line_items",
  "audit_log",
];

for (const t of tables) {
  const rows = await q(`select count(*)::int as n from ${t}`);
  console.log(`${t.padEnd(20)} ${rows[0].n}`);
}
const buckets = await q(`select id, public from storage.buckets order by id`);
console.log("buckets:", buckets);
