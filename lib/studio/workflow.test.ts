import { describe, expect, it } from "vitest";
import { editStep, workflowState } from "./workflow";

describe("Studio guide workflow", () => {
  it("derives edit and publish states", () => {
    expect(editStep(0, 0, 0)).toBe("Not started");
    expect(editStep(3, 3, 0)).toBe("All draft items checked");
    expect(editStep(3, 1, 0)).toBe("Draft in progress");
    expect(editStep(0, 0, 5)).toBe("Verified");
    expect(workflowState({ draftItemCount: 0, checkedCount: 0, verifiedSections: 0, translations: {}, reviewCount: 0, checksLast: null, changed: true, publishedState: null }).publish).toBe("Changed and not published");
  });
});
