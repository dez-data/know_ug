import { execFileSync, spawnSync } from "node:child_process";

const npm = "npm";
const startedAt = Date.now();

function gitConfig(name: string): string | undefined {
  try {
    return execFileSync("git", ["config", name], { encoding: "utf8" }).trim() || undefined;
  } catch {
    return undefined;
  }
}

const author = process.env.STUDIO_GITHUB_HANDLE?.trim() || gitConfig("user.name");
if (!author) {
  console.error("No STUDIO_GITHUB_HANDLE or git config user.name is available.");
  process.exit(1);
}

const steps: Array<{ name: string; args: string[] }> = [
  { name: "lint", args: ["run", "lint"] },
  { name: "typecheck", args: ["run", "typecheck"] },
  { name: "unit tests", args: ["test"] },
  { name: "validate:guides", args: ["run", "validate:guides"] },
  { name: "validate:translations", args: ["run", "validate:translations"] },
  { name: "verify:permissions", args: ["run", "verify:permissions", "--", "--base", "origin/main", "--author", author] },
  { name: "schema:check", args: ["run", "schema:check"] },
  { name: "build:kb", args: ["run", "build:kb"] },
  { name: "studio:e2e", args: ["run", "studio:e2e"] },
  { name: "verify:production", args: ["run", "verify:production"] },
];

type Result = { status: "PASS" | "FAIL" | "WARN"; firstError?: string };
const results: Record<string, Result> = {};

for (const step of steps) {
  const result = process.platform === "win32"
    ? spawnSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", npm, ...step.args], {
        cwd: process.cwd(),
        encoding: "utf8",
        maxBuffer: 20 * 1024 * 1024,
      })
    : spawnSync(npm, step.args, {
        cwd: process.cwd(),
        encoding: "utf8",
        maxBuffer: 20 * 1024 * 1024,
      });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  process.stdout.write(output);
  const warning = /\bwarning\b|sourceHash does not match|WARN/i.test(output);
  let firstError: string | undefined;
  if (result.status !== 0) {
    firstError = output
      .split(/\r?\n/)
      .find((line) => /\berror\b|failed|fatal\b|ERR!/i.test(line))
      ?.trim();
  }
  results[step.name] =
    result.status === 0 ? (warning ? { status: "WARN" } : { status: "PASS" }) :
    { status: "FAIL", firstError };
}

console.log("\ncheck:all summary");
console.log("| Step | Status | First error |");
console.log("|---|---|---|");
for (const step of steps) {
  const result = results[step.name];
  console.log(`| ${step.name} | ${result.status} | ${result.firstError?.replace(/\|/g, "\\|") ?? ""} |`);
}
console.log(`Total time: ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);

process.exitCode = Object.values(results).some((result) => result.status === "FAIL") ? 1 : 0;
