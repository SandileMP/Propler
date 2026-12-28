import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import test from "node:test";
import { getIdentity } from "../cursor/identity.js";

function restore(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

test("production identity ignores a missing or forged cursor header", async () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    DEV_FAKE_VIEWER: process.env.DEV_FAKE_VIEWER,
    CURSOR_APP_ID: process.env.CURSOR_APP_ID,
    VERCEL: process.env.VERCEL,
  };
  process.env.NODE_ENV = "production";
  delete process.env.DEV_FAKE_VIEWER;
  delete process.env.CURSOR_APP_ID;
  process.env.VERCEL = "1";
  try {
    const anonymous = await getIdentity({ headers: {} });
    assert.equal(anonymous.verified, false);
    const forged = await getIdentity({
      headers: {
        "x-cursor-identity": "forged.identity.token",
        "x-cursor-identity-v2": "forged.identity.token",
      },
    });
    assert.equal(forged.verified, false);
  } finally {
    restore("NODE_ENV", previous.NODE_ENV);
    restore("DEV_FAKE_VIEWER", previous.DEV_FAKE_VIEWER);
    restore("CURSOR_APP_ID", previous.CURSOR_APP_ID);
    restore("VERCEL", previous.VERCEL);
  }
});

test("the fake viewer stays off unless development and DEV_FAKE_VIEWER=1", async () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    DEV_FAKE_VIEWER: process.env.DEV_FAKE_VIEWER,
    CURSOR_APP_ID: process.env.CURSOR_APP_ID,
  };
  delete process.env.CURSOR_APP_ID;
  try {
    process.env.NODE_ENV = "development";
    delete process.env.DEV_FAKE_VIEWER;
    assert.equal((await getIdentity({ headers: {} })).verified, false);

    process.env.DEV_FAKE_VIEWER = "1";
    const local = await getIdentity({ headers: {} });
    assert.equal(local.verified, true);
    assert.equal(local.simulated, true);

    process.env.NODE_ENV = "production";
    process.env.DEV_FAKE_VIEWER = "1";
    assert.equal((await getIdentity({ headers: {} })).verified, false);
  } finally {
    restore("NODE_ENV", previous.NODE_ENV);
    restore("DEV_FAKE_VIEWER", previous.DEV_FAKE_VIEWER);
    restore("CURSOR_APP_ID", previous.CURSOR_APP_ID);
  }
});

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("no port"));
        return;
      }
      const port = address.port;
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });
}

function run(command: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: "inherit" });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} exited ${code}`));
    });
  });
}

async function waitFor(url: string): Promise<void> {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.status > 0) return;
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`server did not start: ${url}`);
}

test("production build keeps /admin and /api/admin closed without a session", { timeout: 300000 }, async () => {
  await run("npm", ["run", "build"], { ...process.env, NODE_ENV: "production" });
  const port = await freePort();
  const env = { ...process.env };
  env.NODE_ENV = "production";
  env.DYNAMODB_MEMORY = "1";
  env.ADMIN_EMAILS = "sandilephensulo@gmail.com";
  delete env.CURSOR_APP_ID;
  delete env.VERCEL;
  delete env.DEV_FAKE_VIEWER;
  delete env.ORIGIN_VERIFY_SECRET;
  const child: ChildProcess = spawn("npx", ["next", "start", "--port", String(port)], {
    env,
    stdio: "ignore",
  });
  try {
    const origin = `http://127.0.0.1:${port}`;
    await waitFor(`${origin}/login`);

    const admin = await fetch(`${origin}/admin`);
    const adminHtml = await admin.text();
    assert.equal(admin.status, 200);
    assert.match(adminHtml, /Sign in to continue/);
    assert.doesNotMatch(adminHtml, /dev@example.com/);

    const forgedAdmin = await fetch(`${origin}/admin`, {
      headers: {
        "x-cursor-identity": "forged.identity.token",
        "x-cursor-identity-v2": "forged.identity.token",
      },
    });
    const forgedHtml = await forgedAdmin.text();
    assert.equal(forgedAdmin.status, 200);
    assert.match(forgedHtml, /Sign in to continue/);

    const denied = await fetch(`${origin}/api/admin/kyc`, {
      method: "POST",
      headers: {
        origin,
        "sec-fetch-site": "same-origin",
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "person_id=missing&action=approve",
    });
    assert.equal(denied.status, 403);

    const forgedApi = await fetch(`${origin}/api/admin/kyc`, {
      method: "POST",
      headers: {
        origin,
        "sec-fetch-site": "same-origin",
        "content-type": "application/x-www-form-urlencoded",
        "x-cursor-identity": "forged.identity.token",
        "x-cursor-identity-v2": "forged.identity.token",
      },
      body: "person_id=missing&action=approve",
    });
    assert.equal(forgedApi.status, 403);
  } finally {
    child.kill("SIGTERM");
  }
});
