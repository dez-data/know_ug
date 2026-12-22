import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { groupPullRequestFiles, runContributorChecks } from "./contributor";

function git(root: string, args: string[]) {
  execFileSync("git", args, { cwd: root, stdio: "ignore" });
}

describe("R4 contributor queue", () => {
  it("groups guide and setting files", () => {
    expect(groupPullRequestFiles([
      { filename: "content/guides/test.json" },
      { filename: "content/translations/lug/guides/test.json" },
      { filename: "content/VERIFIERS.json" },
    ])).toEqual([
      { scope: "guide", slug: "test", files: ["content/guides/test.json", "content/translations/lug/guides/test.json"] },
      { scope: "setting", files: ["content/VERIFIERS.json"] },
    ]);
  });

  it("runs checks in a temporary worktree, reports failure and removes it", () => {
    const fixture = mkdtempSync(join(tmpdir(), "know-uganda-pr-fixture-"));
    const bare = join(fixture, "origin.git");
    const work = join(fixture, "work");
    try {
      git(fixture, ["init", "--bare", bare]);
      git(fixture, ["init", "-b", "main", work]);
      git(work, ["config", "user.email", "fixture@example.invalid"]);
      git(work, ["config", "user.name", "Fixture"]);
      writeFileSync(join(work, "package.json"), JSON.stringify({
        name: "fixture",
        scripts: {
          "validate:guides": "node -e \"process.exit(1)\"",
          "validate:translations": "node -e \"process.exit(0)\"",
          "verify:permissions": "node -e \"process.exit(0)\"",
        },
      }));
      git(work, ["add", "."]);
      git(work, ["commit", "-m", "main"]);
      git(work, ["remote", "add", "origin", bare]);
      git(work, ["push", "-u", "origin", "main"]);
      git(work, ["checkout", "-b", "pr-fixture"]);
      writeFileSync(join(work, "fixture.txt"), "pr");
      git(work, ["add", "."]);
      git(work, ["commit", "-m", "pr"]);
      git(work, ["push", "origin", "HEAD:refs/heads/pr-fixture"]);
      git(work, ["fetch", "origin"]);
      git(work, ["checkout", "main"]);
      git(work, ["update-ref", "refs/fixture/pr", "refs/remotes/origin/pr-fixture"]);
      const checked = runContributorChecks({ root: work, prRef: "refs/fixture/pr", author: "fixture" });
      expect(checked.results.find((result) => result.name === "Guides")?.passed).toBe(false);
      expect(checked.worktreeRemoved).toBe(true);
      const worktrees = execFileSync("git", ["worktree", "list", "--porcelain"], { cwd: work, encoding: "utf8" });
      expect(worktrees).not.toContain("/worktree\n");
    } finally {
      rmSync(fixture, { recursive: true, force: true });
    }
  }, 15_000);
});
