import { log } from "./log";

/** Sends one process-start span over OTLP HTTP. The AWS task points this at the local ADOT collector. */
export async function startTelemetry(): Promise<void> {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();
  if (!endpoint) {
    log.warn("otel skipped", { reason: "OTEL_EXPORTER_OTLP_ENDPOINT is empty" });
    return;
  }
  const now = BigInt(Date.now()) * 1_000_000n;
  const body = {
    resourceSpans: [
      {
        resource: {
          attributes: [{ key: "service.name", value: { stringValue: process.env.OTEL_SERVICE_NAME?.trim() || "propler" } }],
        },
        scopeSpans: [
          {
            scope: { name: "propler" },
            spans: [
              {
                traceId: crypto.randomUUID().replace(/-/g, ""),
                spanId: crypto.randomUUID().replace(/-/g, "").slice(0, 16),
                name: "process.start",
                kind: 1,
                startTimeUnixNano: now.toString(),
                endTimeUnixNano: now.toString(),
              },
            ],
          },
        ],
      },
    ],
  };
  const response = await fetch(`${endpoint.replace(/\/$/, "")}/v1/traces`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) log.warn("otel export failed", { status: response.status });
  else log.info("otel started", { endpoint });
}
