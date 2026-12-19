import { rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
rmSync(join(root, "app", "studio"), { recursive: true, force: true });
rmSync(join(root, "app", "api", "studio"), { recursive: true, force: true });
rmSync(join(root, ".next", "dev", "types"), { recursive: true, force: true });
