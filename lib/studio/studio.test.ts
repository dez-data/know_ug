import { describe, it, expect, vi } from "vitest";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { atomicWrite, assertSlug, readAllowed, studioPath } from "./files";
import { importPayload } from "./import";
import { canPromote, takeDown, promoteSection } from "./promote";
import { studioAccessEnabled, sameOriginPost } from "./access";
import { mkdtempSync as mk2 } from "node:fs";
import { readChecks, resetChangedChecks, setCheck } from "./checks";
import { pushBranch } from "./git";
import { isVerifier, canReview } from "./roles";

describe("Studio files", () => {
  it("rejects traversal and bad slugs", () => {
    const root = mkdtempSync(join(tmpdir(), "studio-"));
    expect(() => studioPath(root, "../secret")).toThrow();
    expect(() => studioPath(root, "public/file")).toThrow();
    expect(() => assertSlug("../bad")).toThrow();
  });
  it("atomically writes and creates a timestamped backup", () => {
    const root = mkdtempSync(join(tmpdir(), "studio-"));
    mkdirSync(join(root, "content"), { recursive: true });
    writeFileSync(join(root, "content", "a.json"), "{}");
    atomicWrite(root, "content/a.json", "{\"ok\":true}");
    expect(readAllowed(root, "content/a.json")).toBe("{\"ok\":true}");
    expect(readFileSync(join(root, ".studio", "backups", readdirBackup(root)), "utf8")).toBe("{}");
  });
});

import { readdirSync } from "node:fs";
function readdirBackup(root: string) { return readdirSync(join(root, ".studio", "backups"))[0]; }

describe("Studio import", () => {
  it("strips live fields, never imports verified content and removes utm parameters", () => {
    const text = JSON.stringify({ schemaVersion: 1, guides: [{ slug:"test-guide", kind:"process", title:"Test", agency:"A", category:"C", summary:"S", readMinutes:2, sections:{bring:{}}, status:"verified", lastVerified:"2026-01-01", verifiedBy:"owner", draft:{ collectedOn:"2026-01-01", sections:{ bring:{items:["A"],sources:[{label:"S",url:"https://example.com/a?utm_source=x&keep=1",type:"secondary",accessed:"2026-01-01"}],conflicts:[],notes:""}, fees:{items:[],sources:[],conflicts:[],notes:""}, where:{items:[],sources:[],conflicts:[],notes:""}, time:{items:[],sources:[],conflicts:[],notes:""}, rejection:{items:[],sources:[],conflicts:[],notes:""} } } }] });
    const result = importPayload(text);
    expect(result.ok).toBe(true);
    expect(result.warnings.some((w) => w.includes("status"))).toBe(true);
    const guide = (result.guides as Array<{ draft: { sections: Record<string, { sources: Array<{url:string}> }> } }>)[0];
    expect(guide).not.toHaveProperty("sections");
    expect(guide).not.toHaveProperty("status");
    expect(guide.draft.sections.bring.sources[0].url).not.toContain("utm_");
  });
  it("rejects oversized and invalid imports", () => {
    expect(importPayload("{}", 1).ok).toBe(false);
    expect(importPayload("{}").ok).toBe(false);
  });
});

describe("Studio promotion", () => {
  const draft = { items:["Item"], sources:[{type:"official",url:"https://www.go.ug/source"}] };
  it("requires checks, official source, verifier and date", () => {
    expect(canPromote(draft, [], "other", ["owner"], ["go.ug"])).toContain("Every draft item must be checked.");
    expect(canPromote(draft, ["Item"], "owner", ["owner"], ["go.ug"]).length).toBe(0);
  });
  it("promotes live only on explicit call and takedown needs reason", () => {
    const promoted = promoteSection(draft, "owner", "2026-01-01", "2026-04-01");
    expect(promoted.live.status).toBe("verified");
    expect(promoted.draft.items).toEqual([]);
    expect(() => takeDown(["Item"], "")).toThrow();
  });
  it("resets item checks when text changes", () => {
    const root = mk2(join(tmpdir(), "studio-check-"));
    mkdirSync(join(root, ".studio"), { recursive: true });
    setCheck(root, "bring:Old", "Old", true);
    resetChangedChecks(root, "bring", ["Old"], ["New"]);
    expect(readChecks(root)["bring:Old"]).toBeUndefined();
  });
});

describe("Studio access", () => {
  it("gates enabled, environment and host", () => {
    expect(studioAccessEnabled("example.com")).toBe(false);
    expect(sameOriginPost("https://example.com", "example.com", "POST")).toBe(false);
    expect(sameOriginPost("http://localhost:3000", "localhost:3000", "POST")).toBe(true);
    vi.stubEnv("STUDIO_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "production");
    expect(studioAccessEnabled("localhost")).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe("Studio git safety", () => {
  it("never pushes main and rejects malformed branches", () => {
    expect(() => pushBranch(".", "main")).toThrow();
    expect(() => pushBranch(".", "content/../bad-2026-01-01")).toThrow();
  });
});

describe("Studio roles", () => {
  it("restricts verification and language review", () => {
    expect(isVerifier("other", ["owner"])).toBe(false);
    expect(isVerifier("owner", ["owner"])).toBe(true);
    expect(canReview("speaker", "lug", { lug:["speaker"], ach:["other"] })).toBe(true);
    expect(canReview("speaker", "ach", { lug:["speaker"], ach:["other"] })).toBe(false);
  });
});
