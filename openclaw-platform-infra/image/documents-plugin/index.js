// Turns an HTML file in the agent's workspace into a PDF or Word document.
// Exists so that agents without a shell can produce files.
import { execFile } from "node:child_process";
import { copyFile, mkdir, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { promisify } from "node:util";
import { defineToolPlugin } from "openclaw/plugin-sdk/tool-plugin";

const run = promisify(execFile);
const UPLOADS = "/tmp/openclaw/uploads"; // The only folder the browser tool may upload from.
const INBOUND = "/home/node/.openclaw/media/inbound"; // Files sent in Telegram.
const DECISIONS = "/home/node/.openclaw/shared/DECISIONS.md";
const MAX_HTML = 5 * 1024 * 1024;

const parameters = {
  type: "object",
  additionalProperties: false,
  required: ["source", "output"],
  properties: {
    source: { type: "string", description: "Workspace path of a complete HTML file, for example cv/acme.html." },
    output: { type: "string", description: "Workspace path to write, ending in .pdf or .docx, for example cv/acme.pdf." },
  },
};

const description =
  "Convert an HTML file in your workspace to a PDF (A4) or Word document. Put all styling in the HTML; " +
  "scripts and remote or local file links are ignored, so embed images as data: URLs. Word output keeps " +
  "headings, lists and tables but not images or page layout. Returns the page count, the text a recruiter's system " +
  "would read, page preview images to look at, and uploadPath, which is the path to give the browser upload action.";

async function inWorkspace(root, file) {
  const base = await realpath(root);
  const target = path.resolve(base, file);
  const inside = (p) => p === base || p.startsWith(base + path.sep);
  if (!inside(target)) throw new Error("Path must stay inside your workspace.");
  // Resolve links in the part of the path that exists.
  let probe = target;
  for (;;) {
    try {
      if (!inside(await realpath(probe))) throw new Error("Path must stay inside your workspace.");
      return target;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      probe = path.dirname(probe);
    }
  }
}

function playwright() {
  for (const from of ["/app/package.json", process.argv[1]]) {
    try {
      return createRequire(from)("playwright-core");
    } catch {}
  }
  throw new Error("playwright-core is not available.");
}

async function htmlToPdf(html, output) {
  const { chromium } = playwright();
  const browser = await chromium.launch({
    executablePath: process.env.DOCUMENTS_CHROMIUM || chromium.executablePath(),
    args: ["--no-sandbox"],
    timeout: 60_000,
  });
  try {
    // The HTML may contain text from the web: no scripts, no network, no local files.
    const context = await browser.newContext({ javaScriptEnabled: false, offline: true });
    await context.route("**/*", (route) =>
      route.request().url().startsWith("data:") ? route.continue() : route.abort(),
    );
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: "load", timeout: 30_000 });
    await page.pdf({
      path: output,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "15mm", bottom: "15mm", left: "15mm", right: "15mm" },
    });
  } finally {
    await browser.close();
  }
}

const readParameters = {
  type: "object",
  additionalProperties: false,
  required: ["path"],
  properties: { path: { type: "string", description: "Workspace path of a .pdf or .docx file." } },
};
const readDescription =
  "Read the text of a saved PDF or Word file in your workspace. The personal assistant may also give the " +
  "full path of a file the owner sent it earlier (under media/inbound).";

async function extract(workspace, agentId, file) {
  const root = agentId === "assistant" && path.resolve(workspace, file).startsWith(`${INBOUND}/`) ? INBOUND : workspace;
  const from = await inWorkspace(root, file);
  const kind = path.extname(from).toLowerCase();
  const limits = { timeout: 60_000, maxBuffer: 20 * 1024 * 1024 };
  let text;
  if (kind === ".pdf") text = (await run("pdftotext", ["-layout", from, "-"], limits)).stdout;
  else if (kind === ".docx") text = (await run("pandoc", ["--sandbox", "-f", "docx", "-t", "plain", from], limits)).stdout;
  else throw new Error("Only .pdf and .docx files can be read.");
  if (!text.trim()) throw new Error("No text found. It may be a scan.");
  return { text: text.slice(0, 40_000), truncated: text.length > 40_000 };
}

async function convert(workspace, { source, output }) {
  const from = await inWorkspace(workspace, source);
  const to = await inWorkspace(workspace, output);
  const kind = path.extname(to).toLowerCase();
  if (![".pdf", ".docx"].includes(kind)) throw new Error("output must end in .pdf or .docx.");
  if ((await stat(from)).size > MAX_HTML) throw new Error("The HTML file is over 5 MB.");
  await mkdir(path.dirname(to), { recursive: true });
  await rm(to, { force: true });

  const result = { output: to };
  if (kind === ".pdf") {
    await htmlToPdf(await readFile(from, "utf8"), to);
    const info = await run("pdfinfo", [to]);
    result.pages = Number(/^Pages:\s+(\d+)/m.exec(info.stdout)?.[1]);
    result.text = (await run("pdftotext", ["-layout", to, "-"], { maxBuffer: 20 * 1024 * 1024 })).stdout.slice(0, 20_000);
    const prefix = `${to.slice(0, -4)}-preview`;
    await run("pdftoppm", ["-png", "-r", "70", "-l", "4", to, prefix], { timeout: 60_000 });
    result.previews = Array.from({ length: Math.min(result.pages, 4) }, (_, i) => `${prefix}-${i + 1}.png`);
  } else {
    // Debian's pandoc cannot write Word files in sandbox mode. Read the HTML sandboxed, then
    // drop images, the only thing the Word writer would fetch.
    const parsed = `${to}.json`;
    try {
      await run("pandoc", ["--sandbox", "-f", "html", "-t", "json", "-o", parsed, from], { timeout: 60_000 });
      const filter = path.join(import.meta.dirname, "no-images.lua");
      await run("pandoc", ["-f", "json", "-t", "docx", "--lua-filter", filter, "-o", to, parsed], { timeout: 60_000 });
    } finally {
      await rm(parsed, { force: true });
    }
    result.text = (await run("pandoc", ["--sandbox", "-f", "docx", "-t", "plain", to])).stdout.slice(0, 20_000);
  }
  await mkdir(UPLOADS, { recursive: true });
  result.uploadPath = path.join(UPLOADS, path.basename(to));
  await copyFile(to, result.uploadPath);
  return result;
}

export default defineToolPlugin({
  id: "documents",
  name: "Documents",
  description: "Create PDF and Word files from HTML.",
  tools: (tool) => [
    tool({
      name: "make_document",
      label: "Make document",
      description,
      parameters,
      workspaceAccess: "execute",
      factory({ toolContext }) {
        const workspace = toolContext.workspaceDir;
        if (!workspace) return null;
        return {
          name: "make_document",
          label: "Make document",
          description,
          parameters,
          async execute(_id, params) {
            const details = await convert(workspace, params);
            return { content: [{ type: "text", text: JSON.stringify(details, null, 2) }], details };
          },
        };
      },
    }),
    tool({
      name: "read_document",
      label: "Read document",
      description: readDescription,
      parameters: readParameters,
      workspaceAccess: "execute",
      factory({ toolContext }) {
        const { workspaceDir, agentId } = toolContext;
        if (!workspaceDir) return null;
        return {
          name: "read_document",
          label: "Read document",
          description: readDescription,
          parameters: readParameters,
          async execute(_id, params) {
            const details = await extract(workspaceDir, agentId, params.path);
            return { content: [{ type: "text", text: details.text }], details };
          },
        };
      },
    }),
    // Agents are confined to their own folders, so the shared decisions log needs its own door.
    tool({
      name: "read_decisions",
      label: "Read decisions",
      description: "Read DECISIONS.md, the Propler decisions log shared by the company agents.",
      parameters: { type: "object", additionalProperties: false, properties: {} },
      workspaceAccess: false,
      execute: () => readFile(DECISIONS, "utf8"),
    }),
    tool({
      name: "write_decisions",
      label: "Write decisions",
      description: "Replace DECISIONS.md with new full content. Read it first and keep everything still in force.",
      parameters: {
        type: "object",
        additionalProperties: false,
        required: ["content"],
        properties: { content: { type: "string", minLength: 1 } },
      },
      workspaceAccess: false,
      factory({ toolContext }) {
        if (toolContext.agentId !== "company-reg") return null;
        return {
          name: "write_decisions",
          label: "Write decisions",
          description: "Replace DECISIONS.md with new full content. Read it first and keep everything still in force.",
          parameters: {
            type: "object",
            additionalProperties: false,
            required: ["content"],
            properties: { content: { type: "string", minLength: 1 } },
          },
          async execute(_id, { content }) {
            await copyFile(DECISIONS, `${DECISIONS}.previous`);
            await writeFile(DECISIONS, content);
            return { content: [{ type: "text", text: "Saved. The old version is in DECISIONS.md.previous." }], details: {} };
          },
        };
      },
    }),
  ],
});
