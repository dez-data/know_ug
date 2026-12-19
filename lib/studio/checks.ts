import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

type CheckStore = Record<string, { text: string; checked: boolean }>;

export function checksPath(root: string): string { return join(root, ".studio", "checks.json"); }

export function readChecks(root: string): CheckStore {
  const path = checksPath(root);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
}

export function setCheck(root: string, key: string, text: string, checked: boolean): void {
  const path = checksPath(root);
  mkdirSync(join(root, ".studio"), { recursive: true });
  const store = readChecks(root);
  store[key] = { text, checked };
  writeFileSync(path, JSON.stringify(store, null, 2));
}

export function checkedKeys(root: string, section: string, items: string[]): string[] {
  const store = readChecks(root);
  return items.filter((item) => store[`${section}:${item}`]?.text === item && store[`${section}:${item}`]?.checked).map((item) => item);
}

export function resetChangedChecks(root: string, section: string, oldItems: string[], newItems: string[]): void {
  const store = readChecks(root);
  for (const old of oldItems) {
    if (!newItems.includes(old)) delete store[`${section}:${old}`];
  }
  for (const item of newItems) {
    if (store[`${section}:${item}`]?.text !== item) delete store[`${section}:${item}`];
  }
  mkdirSync(join(root, ".studio"), { recursive: true });
  writeFileSync(checksPath(root), JSON.stringify(store, null, 2));
}
