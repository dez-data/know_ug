import { afterEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discardChange, listChanges } from "./changes";

const roots: string[] = [];

function git(root: string, args: string[]) {
  execFileSync("git", args, { cwd: root, stdio: "ignore" });
}

function fixture() {
  const base = mkdtempSync(join(tmpdir(), "studio-changes-"));
  roots.push(base);
  const bare = join(base, "origin.git");
  const seed = join(base, "seed");
  execFileSync("git", ["init", "--bare", bare], { stdio: "ignore" });
  execFileSync("git", ["--git-dir", bare, "symbolic-ref", "HEAD", "refs/heads/main"], { stdio: "ignore" });
  execFileSync("git", ["init", "-b", "main", seed], { stdio: "ignore" });
  git(seed, ["config", "user.email", "test@example.invalid"]);
  git(seed, ["config", "user.name", "Test"]);
  mkdirSync(join(seed, "content/guides"), { recursive: true });
  writeFileSync(join(seed, "content/guides/example.json"), JSON.stringify({ slug: "example", title: "Example", sections: {}, draft: { sections: {} } }));
  git(seed, ["add", "."]);
  git(seed, ["commit", "-m", "fixture"]);
  git(seed, ["remote", "add", "origin", bare]);
  git(seed, ["push", "-u", "origin", "main"]);
  const work = join(base, "work");
  execFileSync("git", ["clone", bare, work], { stdio: "ignore" });
  git(work, ["config", "user.email", "test@example.invalid"]);
  git(work, ["config", "user.name", "Test"]);
  return work;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("Studio change detection", () => {
  it("detects edited, new and discarded guides using a local bare origin", () => {
    const root = fixture();
    writeFileSync(join(root, "content/guides/example.json"), JSON.stringify({ slug: "example", title: "Edited", sections: {}, draft: { sections: {} } }));
    writeFileSync(join(root, "content/guides/new-guide.json"), JSON.stringify({ slug: "new-guide", title: "New", sections: {}, draft: { sections: {} } }));
    const changes = listChanges(root);
    expect(changes.find((change) => change.id === "guide:example")?.kind).toBe("Edited");
    expect(changes.find((change) => change.id === "guide:new-guide")?.kind).toBe("New");
    discardChange(root, "guide:new-guide");
    expect(listChanges(root).some((change) => change.id === "guide:new-guide")).toBe(false);
  }, 30_000);

  it("restores an edited tracked guide and deletes an untracked new guide", () => {
    const root = fixture();
    const guide = join(root, "content/guides/example.json");
    writeFileSync(guide, JSON.stringify({ slug: "example", title: "Discard me", sections: {}, draft: { sections: {} } }));
    discardChange(root, "guide:example");
    expect(JSON.parse(readFileSync(guide, "utf8")).title).toBe("Example");

    const newGuide = join(root, "content/guides/untracked-new.json");
    writeFileSync(newGuide, JSON.stringify({ slug: "untracked-new", title: "New" }));
    discardChange(root, "guide:untracked-new");
    expect(existsSync(newGuide)).toBe(false);
  }, 30_000);
});
