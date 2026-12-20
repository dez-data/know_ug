export type StepState = "Not started" | "Draft in progress" | "All draft items checked" | "Verified" | "Not changed" | "Changed and not published" | "Pushed and waiting for merge" | "Live";

export type WorkflowState = {
  edit: StepState;
  translate: Record<string, { fresh: number; machine: number; edited: number; reviewed: number; missing: number; stale: number }>;
  reviewCount: number;
  checksLast: string | null;
  publish: StepState;
};

export function editStep(draftItemCount: number, checkedCount: number, verifiedSections: number): StepState {
  if (verifiedSections === 5) return "Verified";
  if (draftItemCount > 0 && checkedCount === draftItemCount) return "All draft items checked";
  if (draftItemCount > 0 || checkedCount > 0) return "Draft in progress";
  return "Not started";
}

export function workflowState(input: {
  draftItemCount: number;
  checkedCount: number;
  verifiedSections: number;
  translations: WorkflowState["translate"];
  reviewCount: number;
  checksLast: string | null;
  changed: boolean;
  publishedState: "pushed" | "live" | null;
}): WorkflowState {
  return {
    edit: editStep(input.draftItemCount, input.checkedCount, input.verifiedSections),
    translate: input.translations,
    reviewCount: input.reviewCount,
    checksLast: input.checksLast,
    publish: input.publishedState === "live" ? "Live" : input.publishedState === "pushed" ? "Pushed and waiting for merge" : input.changed ? "Changed and not published" : "Not changed",
  };
}
