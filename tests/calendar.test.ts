import assert from "node:assert/strict";
import test from "node:test";
import { daysUntil, deriveDeadlines, reminderOffsets } from "../src/lib/compliance/calendar.ts";
import { renderEmail } from "../src/lib/email/templates.ts";
import { scanDocument } from "../src/lib/documents/scan.ts";
import { canTransitionFiling } from "../src/lib/status.ts";
import { privacyDueAt } from "../src/lib/privacy.ts";
import { roleFor, canDeletePersonalData } from "../src/lib/roles.ts";

test("derives the next annual return from the incorporation anniversary", () => {
  const items = deriveDeadlines("2024-03-15", new Set(), new Date("2026-12-27T00:00:00.000Z"));
  const annual = items.find((item) => item.kind === "annual_return");
  assert.equal(annual?.dueOn.startsWith("2027-"), true);
  assert.deepEqual(reminderOffsets(), [30, 14, 7, 1]);
  assert.equal(daysUntil("2027-01-26", new Date("2026-12-27T00:00:00.000Z")), 30);
});

test("renders transactional templates without claiming automatic filing", () => {
  const reminder = renderEmail({ kind: "deadline_reminder", title: "CIPC annual return", dueOn: "2027-04-20", daysBefore: 7 });
  assert.match(reminder.text, /does not file it automatically/);
  const receipt = renderEmail({ kind: "receipt", reference: "abc", amountLabel: "R749.00" });
  assert.match(receipt.subject, /receipt/);
});

test("stub scanner flags the EICAR marker and filing transitions stay ordered", async () => {
  const infected = await scanDocument({ filename: "eicar.pdf" });
  assert.equal(infected.status, "infected");
  const clean = await scanDocument({ filename: "id.pdf" });
  assert.equal(clean.status, "clean");
  assert.equal(canTransitionFiling("ready", "in_progress"), true);
  assert.equal(canTransitionFiling("ready", "accepted"), false);
});

test("privacy requests are due in 30 days and only admins delete personal data", () => {
  assert.equal(privacyDueAt(new Date("2026-12-01T00:00:00.000Z")).slice(0, 10), "2026-12-31");
  assert.equal(canDeletePersonalData("operator"), false);
  assert.equal(canDeletePersonalData("admin"), true);
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    assert.equal(roleFor({
      verified: true,
      simulated: true,
      sub: "user:dev",
      email: "dev@example.com",
      name: "Dev",
      kind: "person",
      stage: "production",
      appVisibility: "private",
    }), "admin");
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
  process.env.NODE_ENV = "production";
  try {
    assert.equal(roleFor({
      verified: true,
      simulated: true,
      sub: "user:dev",
      email: "dev@example.com",
      name: "Dev",
      kind: "person",
      stage: "production",
      appVisibility: "private",
    }), "customer");
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});
