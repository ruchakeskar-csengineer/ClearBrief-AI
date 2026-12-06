import type { ReviewResult } from "./types";

export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export async function reviewRequest(text: string): Promise<ReviewResult> {
  const res = await fetch(`${API_URL}/review`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `The server returned an error (${res.status}).`);
  }
  return res.json();
}
