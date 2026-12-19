export function studioAccessEnabled(host?: string): boolean {
  if (process.env.STUDIO_ENABLED !== "true" || process.env.NODE_ENV === "production") return false;
  const hostname = (host ?? "").split(":")[0].toLowerCase();
  return hostname === "localhost" || hostname === "127.0.0.1";
}

export function sameOriginPost(origin: string | null, host: string | null, method: string): boolean {
  if (method !== "POST" || !origin || !host) return false;
  try {
    const url = new URL(origin);
    return url.host === host && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  } catch { return false; }
}
