import { describe, expect, it } from "vitest";
import { containsLikelyPersonalData } from "@/lib/crane/privacy";

describe("containsLikelyPersonalData", () => {
  it.each([
    "My number is 12345678",
    "My number is 1234 5678",
    "My number is 1234-5678",
    "NIN: CM123456789012",
    "Call me on +256 712 345 678",
    "Call me on 0712345678",
    "Email me at visitor@example.org",
  ])("detects personal data in %s", (message) => {
    expect(containsLikelyPersonalData(message)).toBe(true);
  });

  it.each([
    "How long is the office visit? About 4 min?",
    "I need 4 forms and 2 copies.",
    "Is this the right office?",
    "My number has seven digits: 123-4567",
    "Please explain the National ID process.",
  ])("allows ordinary non-sensitive text: %s", (message) => {
    expect(containsLikelyPersonalData(message)).toBe(false);
  });
});
