"use client";

export async function studioPost(action: string, data: Record<string, unknown> = {}) {
  let token = sessionStorage.getItem("studio-token");
  if (!token) {
    const session = await fetch("/api/studio/session", { method:"POST" });
    if (!session.ok) throw new Error("Studio session is unavailable.");
    token = session.headers.get("x-studio-token");
    if (token) sessionStorage.setItem("studio-token", token);
  }
  if (!token) throw new Error("Studio session token is unavailable.");
  const response = await fetch("/api/studio/workflow", {
    method:"POST",
    headers:{ "content-type":"application/json", "x-studio-token":token },
    body:JSON.stringify({ action, ...data }),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.reasons?.join(" ") ?? result.error ?? "Studio action failed.");
    if(typeof result.code==="string") Object.assign(error,{code:result.code});
    throw error;
  }
  return result as Record<string, unknown>;
}
