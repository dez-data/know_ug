import { rmSync } from "node:fs";
import { join } from "node:path";

// Source-route removal is for CI/Vercel. Local builds use build-production.ts's
// temporary copy instead, and never remove generated/copied Studio routes here.
if (process.env.CI !== "true" && process.env.VERCEL !== "1") {
  process.exit(0);
}
const root = process.cwd();
rmSync(join(root, "app", "studio"), { recursive: true, force: true });
rmSync(join(root, "app", "api", "studio"), { recursive: true, force: true });
rmSync(join(root, ".next", "dev", "types"), { recursive: true, force: true });
