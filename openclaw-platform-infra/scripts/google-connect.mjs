#!/usr/bin/env node
// Connect the owner's Google account, read-only. Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET
// (a "Desktop app" client) in the environment.
//   google-connect.mjs start <state-file>                    prints the sign-in link
//   google-connect.mjs finish <state-file> <pasted address>  prints the refresh token: pipe it, never show it
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const [command, stateFile, pasted] = process.argv.slice(2);
const { GOOGLE_CLIENT_ID: client_id, GOOGLE_CLIENT_SECRET: client_secret } = process.env;
const redirect_uri = "http://localhost";
const scopes = ["gmail.readonly", "calendar.readonly"].map((s) => `https://www.googleapis.com/auth/${s}`);

if (command === "start") {
  const verifier = randomBytes(48).toString("base64url");
  const state = randomBytes(16).toString("base64url");
  writeFileSync(stateFile, JSON.stringify({ verifier, state }), { mode: 0o600 });
  console.log(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id, redirect_uri, response_type: "code", scope: scopes.join(" "), access_type: "offline", prompt: "consent",
    state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
  })}`);
} else {
  const { verifier, state } = JSON.parse(readFileSync(stateFile, "utf8"));
  const answer = new URL(pasted).searchParams;
  if (answer.get("state") !== state) throw new Error("This address belongs to a different sign-in link.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code", code: answer.get("code"), client_id, client_secret, redirect_uri, code_verifier: verifier,
    }),
  });
  const body = await response.json();
  if (!response.ok || !body.refresh_token) throw new Error(`Google refused: ${body.error ?? "no refresh token"}`);
  const granted = body.scope.split(" ");
  if (!scopes.every((s) => granted.includes(s))) throw new Error("Both boxes (Gmail and Calendar) must be ticked.");
  if (granted.length !== scopes.length) throw new Error("Google granted more than was asked for.");
  rmSync(stateFile);
  process.stdout.write(body.refresh_token);
}
