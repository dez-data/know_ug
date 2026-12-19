export function isVerifier(handle: string, verifiers: readonly string[]): boolean {
  return Boolean(handle) && verifiers.includes(handle);
}

export function canReview(handle: string, language: string, reviewers: Record<string, readonly string[]>): boolean {
  return Boolean(handle) && (reviewers[language] ?? []).includes(handle);
}
