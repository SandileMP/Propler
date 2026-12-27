/** Refuse cross-site state changes. Do not compare Origin with Host: the published host rewrites Host. */
export function csrfFailure(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;
  if (site) return new Response("Forbidden", { status: 403 });
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return new Response("Forbidden", { status: 403 });
  return null;
}
