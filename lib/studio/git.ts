import { execFileSync } from "node:child_process";

export type GitResult = { stdout: string };

function git(root: string, args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}

export function gitStatus(root: string): string {
  return git(root, ["status", "--short"]);
}

export function diffStat(root: string): string {
  return git(root, ["diff", "--stat", "--", "content"]);
}

export function outsideContentChanges(root: string): string[] {
  return gitStatus(root).split(/\r?\n/).filter(Boolean).map((line) => line.slice(3)).filter((path) => !path.startsWith("content/"));
}

export function createContentBranch(root: string, slug: string, date: string, takeDown = false): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid slug.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Invalid date.");
  const branch = `${takeDown ? "takedown" : "content"}/${slug}-${date}`;
  git(root, ["checkout", "-b", branch]);
  return branch;
}

export function commitContent(root: string, message: string, confirmOutside = false): void {
  const outside = outsideContentChanges(root);
  if (outside.length && !confirmOutside) throw new Error(`Changes outside content/: ${outside.join(", ")}`);
  git(root, ["add", "--", "content"]);
  git(root, ["commit", "-m", message]);
}

export function pushBranch(root: string, branch: string): void {
  if (!/^content\/[a-z0-9]+(?:-[a-z0-9]+)*-\d{4}-\d{2}-\d{2}$/.test(branch) &&
      !/^takedown\/[a-z0-9]+(?:-[a-z0-9]+)*-\d{4}-\d{2}-\d{2}$/.test(branch)) {
    throw new Error("Invalid branch.");
  }
  git(root, ["push", "-u", "origin", branch]);
}

export function logContent(root: string): string {
  return git(root, ["log", "--", "content"]);
}

export function revertOnBranch(root: string, commit: string, slug: string, date: string): string {
  if (!/^[0-9a-f]{7,40}$/i.test(commit)) throw new Error("Invalid commit.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid slug.");
  const branch = `takedown/${slug}-${date}`;
  git(root, ["checkout", "-b", branch]);
  git(root, ["revert", "--no-edit", commit]);
  return branch;
}

export function pullRequestUrl(root: string, branch: string): string | null {
  const remote = git(root, ["remote", "get-url", "origin"]).trim();
  if (/^(https?:\/\/)[^/@]+:[^/@]+@|\/\/[^/@]+:[^/@]+@/.test(remote)) return null;
  let repo: string | null = null;
  if (remote.startsWith("https://github.com/")) repo = remote.replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
  if (remote.startsWith("git@github.com:")) repo = remote.replace(/^git@github\.com:/, "").replace(/\.git$/, "");
  if (!repo) return null;
  return `https://github.com/${repo}/compare/main...${encodeURIComponent(branch)}?expand=1`;
}
