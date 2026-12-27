import { expect, test } from "@playwright/test";

test("public pages show the privacy notice and cookie banner", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Cookie consent" })).toBeVisible();
  await page.getByRole("button", { name: "Essential only" }).click();
  await expect(page.getByRole("dialog", { name: "Cookie consent" })).toHaveCount(0);
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy notice" })).toBeVisible();
  await expect(page.getByText("Personal data is never sold.")).toBeVisible();
});

test("signed-in tester can open billing, privacy requests and the back office", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "Essential only" }).click();
  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible();
  await page.goto("/app/billing");
  await expect(page.getByRole("heading", { name: "Billing" })).toBeVisible();
  await page.goto("/app/privacy-requests");
  await expect(page.getByRole("heading", { name: "Privacy requests" })).toBeVisible();
  await page.getByLabel("Detail").fill("Please send a copy of the sample account record.");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("access · received").first()).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Filing queue" })).toBeVisible();
  await page.goto("/admin/privacy");
  await expect(page.getByRole("heading", { name: "Privacy request queue" })).toBeVisible();
});

test("document download rejects a foreign id", async ({ request }) => {
  const response = await request.get("/api/documents/00000000-0000-0000-0000-000000000000");
  expect(response.status()).toBe(404);
});
