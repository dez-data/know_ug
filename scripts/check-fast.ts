import { spawnSync } from "node:child_process";

const npm = process.platform === "win32" ? "npm" : "npm";
const steps = [
  ["lint", ["run", "lint"]],
  ["typecheck", ["run", "typecheck"]],
  ["unit tests", ["test"]],
  ["validate:guides", ["run", "validate:guides"]],
  ["validate:translations", ["run", "validate:translations"]],
] as const;

let failed = false;
for (const [name, args] of steps) {
  console.log(`\n== ${name} ==`);
  const result = process.platform === "win32"
    ? spawnSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", npm, ...args], { cwd: process.cwd(), stdio: "inherit" })
    : spawnSync(npm, args, { cwd: process.cwd(), stdio: "inherit" });
  if (result.status !== 0) failed = true;
}
process.exitCode = failed ? 1 : 0;
