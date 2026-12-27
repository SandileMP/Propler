import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

async function migrated(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations")).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}

test("migrations apply and audit rows cannot be updated", async () => {
  const db = await migrated();
  await db.query(
    "insert into audit_events (id, actor_sub, action, detail) values ('11111111-1111-1111-1111-111111111111', 'tester', 'probe', 'before')",
  );
  await assert.rejects(() => db.query("update audit_events set detail = 'changed'"));
  await db.close();
});

test("reminder sends are idempotent for the same deadline offset", async () => {
  const db = await migrated();
  await db.query("insert into customers (id, owner_sub, stage, email) values ('22222222-2222-2222-2222-222222222222', 'owner', 'production', 'sample@example.com')");
  await db.query("insert into companies (id, customer_id, legal_name, status, incorporated_on) values ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Sample', 'registered', '2024-03-15')");
  const insert = `insert into reminder_sends (id, company_id, kind, due_on, offset_days)
    values ($1, '33333333-3333-3333-3333-333333333333', 'annual_return', '2027-04-20', 7)
    on conflict (company_id, kind, due_on, offset_days) do nothing
    returning id`;
  const first = await db.query(insert, ["44444444-4444-4444-4444-444444444444"]);
  const second = await db.query(insert, ["55555555-5555-5555-5555-555555555555"]);
  assert.equal(first.rows.length, 1);
  assert.equal(second.rows.length, 0);
  await db.close();
});
