export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.OTEL_ENABLED !== "1") return;
  const { startTelemetry } = await import("./lib/otel");
  await startTelemetry();
}
