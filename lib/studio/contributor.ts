import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export type PullRequestFile = { filename: string };

export type PullRequestFileGroup = {
  scope: "guide" | "setting";
  slug?: string;
  files: string[];
};

export function groupPullRequestFiles(files: readonly PullRequestFile[]): PullRequestFileGroup[] {
  const groups = new Map<string, PullRequestFileGroup>();
  for (const file of files) {
    if (!file.filename.startsWith("content/")) continue;
    const guide = /^content\/guides\/([^/]+)\.json$/.exec(file.filename);
    const translation = /^content\/translations\/[^/]+\/guides\/([^/]+)\.json$/.exec(file.filename);
    const slug = guide?.[1] ?? translation?.[1];
    if (slug) {
      const key = `guide:${slug}`;
      const group = groups.get(key) ?? { scope: "guide", slug, files: [] };
      group.files.push(file.filename);
      groups.set(key, group);
    } else {
      const group = groups.get("setting") ?? { scope: "setting", files: [] };
      group.files.push(file.filename);
      groups.set("setting", group);
    }
  }
  return [...groups.values()].sort((a, b) => {
    if (a.scope !== b.scope) return a.scope === "guide" ? -1 : 1;
    return (a.slug ?? "").localeCompare(b.slug ?? "");
  });
}

export type ContributorCheckResult = {
  name: string;
  passed: boolean;
  output: string;
};

function git(root: string, args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

export function runContributorChecks(options: {
  root: string;
  prRef: string;
  baseRef?: string;
  author: string;
}): { results: ContributorCheckResult[]; worktreeRemoved: boolean } {
  const worktreeParent = mkdtempSync(join(tmpdir(), "know-uganda-pr-"));
  const worktree = join(worktreeParent, "worktree");
  let worktreeRemoved = false;
  let results: ContributorCheckResult[] = [];
  try {
    git(options.root, ["worktree", "add", "--detach", worktree, options.prRef]);
    const checks = [
      { name: "Guides", script: "validate:guides", args: [] },
      { name: "Translations", script: "validate:translations", args: [] },
      { name: "Permissions", script: "verify:permissions", args: ["--base", options.baseRef ?? "origin/main", "--author", options.author] },
    ];
    results = checks.map((check) => {
      try {
        const output = execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["run", check.script, "--", ...check.args], {
          cwd: worktree,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        });
        return { name: check.name, passed: true, output: output.trim() };
      } catch (error) {
        const typed = error as { stdout?: Buffer | string; stderr?: Buffer | string; message?: string };
        const stdout = typeof typed.stdout === "string" ? typed.stdout : typed.stdout?.toString() ?? "";
        const stderr = typeof typed.stderr === "string" ? typed.stderr : typed.stderr?.toString() ?? "";
        return { name: check.name, passed: false, output: `${stdout}${stderr}`.trim() || typed.message || "Check failed." };
      }
    });
  } catch (error) {
    results = [{ name: "Worktree", passed: false, output: error instanceof Error ? error.message : "Could not prepare pull request worktree." }];
  } finally {
    try {
      git(options.root, ["worktree", "remove", "--force", worktree]);
      worktreeRemoved = true;
    } catch {}
    rmSync(worktreeParent, { recursive: true, force: true });
  }
  return { results, worktreeRemoved };
}
