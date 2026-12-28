import { build } from "@opennextjs/aws/build.js";

// OpenNext 3.10.4 parses boolean flags as undefined, so the CLI flag never enables
// unsupported Next.js versions. Next 15 left the support window on 2026-10-21.
await build(undefined, undefined, true);
