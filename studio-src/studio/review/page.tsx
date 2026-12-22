import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ReviewQueueClient from "./ReviewQueueClient";
import { buildReviewQueue } from "@/lib/studio/review-queue";
import { listChanges } from "@/lib/studio/changes";
import { renderDiff } from "@/lib/studio/diff";
import { clearTranslationFileCache, getExistingEntry, loadTranslationTargets } from "@/scripts/translation-data";
import { groupPullRequestFiles, runContributorChecks } from "@/lib/studio/contributor";

type Pull = { number: number; title: string; head: { ref: string }; user: { login: string } | null; html_url: string };
function git(root: string, args: string[]): string { return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
function originRepo(): string | null {
  try {
    const remote = git(process.cwd(), ["config", "--get", "remote.origin.url"]).trim();
    const match = remote.match(/github\.com[:/]([^/]+)\/([^/.]+)(?:\.git)?$/);
    return match ? `${match[1]}/${match[2].replace(/\.git$/, "")}` : null;
  } catch { return null; }
}
function readJson<T>(path: string): T { return JSON.parse(readFileSync(path, "utf8")) as T; }

export default async function ReviewQueuePage() {
  const root = process.cwd();
  const handle = process.env.STUDIO_GITHUB_HANDLE ?? "";
  const verifiersConfig = readJson<{ verifiers: string[] } | string[]>(join(root, "content", "VERIFIERS.json"));
  const verifiers = Array.isArray(verifiersConfig) ? verifiersConfig : verifiersConfig.verifiers;
  const reviewers = readJson<Record<string, string[]>>(join(root, "content", "REVIEWERS.json"));
  const reviewerLanguages = Object.entries(reviewers).filter(([, handles]) => handles.includes(handle)).map(([language]) => language);
  const guides = readdirSync(join(root, "content", "guides")).filter((file) => file.endsWith(".json")).map((file) => {
    const guide = readJson<{ slug: string; title: string; draft?: { sections?: Record<string, { items?: string[] }> } }>(join(root, "content", "guides", file));
    return { slug: guide.slug, title: guide.title, draftSections: Object.fromEntries(Object.entries(guide.draft?.sections ?? {}).map(([section, draft]) => [section, { items: draft.items ?? [] }])) };
  });
  const entries: Record<string, Record<string, { text?: string; status?: string; sourceHash?: string }>> = {};
  for (const language of ["lug", "nyn", "ach"]) {
    clearTranslationFileCache();
    entries[language] = {};
    for (const target of loadTranslationTargets(language as "lug" | "nyn" | "ach")) {
      const entry = getExistingEntry(target);
      if (entry) entries[language][target.key] = entry;
    }
  }
  const targets = ["lug", "nyn", "ach"].flatMap((language) => loadTranslationTargets(language as "lug" | "nyn" | "ach"));
  const rows = buildReviewQueue({ handle, verifiers, reviewers, guides, targets, entries, changes: listChanges(root) });
  const repo = originRepo();
  const apiBase = (process.env.STUDIO_GITHUB_API_URL ?? "https://api.github.com").replace(/\/$/, "");
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (process.env.STUDIO_GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.STUDIO_GITHUB_TOKEN}`;
  let pulls: Pull[] = [];
  let pullError = "";
  if (repo) {
    try {
      const response = await fetch(`${apiBase}/repos/${repo}/pulls?state=open&per_page=20`, { headers, cache: "no-store" });
      if (!response.ok) throw new Error(`GitHub API ${response.status}`);
      pulls = await response.json() as Pull[];
    } catch (error) { pullError = error instanceof Error ? error.message : "Could not load pull requests."; }
  } else pullError = "Could not determine the GitHub repository from origin.";
  const pullRequests = [];
  for (const pull of pulls) {
    let files: Array<{ filename: string }> = [];
    try {
      const response = await fetch(`${apiBase}/repos/${repo}/pulls/${pull.number}/files?per_page=100`, { headers, cache: "no-store" });
      if (response.ok) files = await response.json() as Array<{ filename: string }>;
    } catch {}
    const contentFiles = files.filter((file) => file.filename.startsWith("content/"));
    if (!contentFiles.length) continue;
    const prRef = `refs/studio/pr-${pull.number}`;
    try { git(root, ["fetch", "origin", `refs/pull/${pull.number}/head:${prRef}`]); } catch {}
    const before: Record<string, string | null> = {};
    const after: Record<string, string | null> = {};
    for (const file of contentFiles) {
      try { before[file.filename] = git(root, ["show", `origin/main:${file.filename}`]); } catch { before[file.filename] = null; }
      try { after[file.filename] = git(root, ["show", `${prRef}:${file.filename}`]); } catch { after[file.filename] = null; }
    }
    const guideGroup = groupPullRequestFiles(contentFiles).find((group) => group.scope === "guide");
    const diff = guideGroup?.slug
      ? renderDiff(`guide:${guideGroup.slug}`, before, after)
      : [{ title: "Changed content files", lines: Object.keys(after).map((file) => `${file}: ${after[file] === null ? "deleted" : "changed"}`) }];
    let checks: Array<{ name: string; passed: boolean; output: string }> = [];
    try {
      git(root, ["rev-parse", "--verify", prRef]);
      checks = runContributorChecks({ root, prRef, author: pull.user?.login ?? "" }).results;
    } catch (error) { checks = [{ name: "Pull request ref", passed: false, output: error instanceof Error ? error.message : "The pull request ref is unavailable." }]; }
    const touched = contentFiles.map((file) => file.filename);
    const needsVerifier = verifiers.includes(handle) && touched.some((file) => /^content\/guides\//.test(file));
    const needsReviewer = Object.entries(reviewers).some(([, handles]) => handles.includes(handle) && touched.some((file) => file.startsWith("content/translations/")));
    pullRequests.push({ number: pull.number, title: pull.title, author: pull.user?.login ?? "unknown", branch: pull.head.ref, url: pull.html_url, needsMyReview: needsVerifier || needsReviewer, groups: groupPullRequestFiles(contentFiles), diff, checks });
  }
  return <ReviewQueueClient handle={handle} rows={rows} reviewerLanguages={reviewerLanguages} pullRequests={pullRequests} pullError={pullError} />;
}
