import { loadRuntimeSecrets } from "./lib/runtime-secrets";
import { startTelemetry } from "./lib/otel";

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  await loadRuntimeSecrets();
  if (process.env.OTEL_ENABLED !== "1") return;
  await startTelemetry();
}
