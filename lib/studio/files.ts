import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function assertSlug(slug: string): void {
  if (!slugPattern.test(slug)) throw new Error("Invalid guide slug.");
}

export function studioPath(root: string, relative: string): string {
  const normalized = relative.replace(/\\/g, "/");
  if (
    normalized.startsWith("/") ||
    normalized.includes("../") ||
    (!normalized.startsWith("content/") && !normalized.startsWith(".studio/"))
  ) {
    throw new Error("Path is not allowlisted.");
  }
  const base = resolve(root);
  const target = resolve(root, normalized);
  if (target !== base && !target.startsWith(`${base}/`) && target !== resolve(base, normalized)) {
    throw new Error("Path escapes repository.");
  }
  return target;
}

export function readAllowed(root: string, relative: string): string {
  return readFileSync(studioPath(root, relative), "utf8");
}

export function atomicWrite(root: string, relative: string, content: string): void {
  const target = studioPath(root, relative);
  if (!target.startsWith(resolve(root, "content/")) && !target.startsWith(resolve(root, ".studio/"))) {
    throw new Error("Path is not allowlisted.");
  }
  mkdirSync(dirname(target), { recursive: true });
  if (existsSync(target) && relative.startsWith("content/")) {
    const backupDir = join(root, ".studio", "backups");
    mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    writeFileSync(join(backupDir, `${relative.replace(/\//g, "_")}.${stamp}.bak`), readFileSync(target));
  }
  const temp = `${target}.${process.pid}.tmp`;
  writeFileSync(temp, content, "utf8");
  renameSync(temp, target);
}
