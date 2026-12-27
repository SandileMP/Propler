import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function GET() {
  const svg = await readFile(join(process.cwd(), "public/logo.svg"), "utf8");
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}
