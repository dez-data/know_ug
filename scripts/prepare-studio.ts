import { cpSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const studioSource = join(root, "studio-src");

rmSync(join(root, "app", "studio"), { recursive: true, force: true });
rmSync(join(root, "app", "api", "studio"), { recursive: true, force: true });
mkdirSync(join(root, "app"), { recursive: true });
cpSync(join(studioSource, "studio"), join(root, "app", "studio"), { recursive: true });
cpSync(join(studioSource, "api", "studio"), join(root, "app", "api", "studio"), { recursive: true });
