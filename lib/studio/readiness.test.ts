import { describe, expect, it } from "vitest";
import { readinessDecision } from "@/lib/studio/readiness";

describe("language readiness rules", () => {
  const complete={total:2,reviewed:2,missing:0,stale:0};
  const incomplete={total:2,reviewed:1,missing:1,stale:0};
  it("allows complete language",()=>expect(readinessDecision(complete,["owner"],"owner").allowed).toBe(true));
  it("blocks incomplete language",()=>expect(readinessDecision(incomplete,["owner"],"owner").allowed).toBe(false));
  it("records override with reason",()=>expect(readinessDecision(incomplete,["owner"],"owner","Launch exception").overridden).toBe(true));
  it("refuses non-maintainer",()=>expect(readinessDecision(complete,["owner"],"other").allowed).toBe(false));
});
