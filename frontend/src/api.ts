import type { ReviewResult } from "./types";

export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

/** Sends the combined text to the server and returns the checked brief. */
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

/** Uploads a file and gets back its text, so it can be reviewed like pasted text. */
export async function extractFile(file: File): Promise<{ text: string; filename: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/extract-file`, { method: "POST", body: form });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `The file could not be read (${res.status}).`);
  }
  return res.json();
}

export type FeedbackInput = {
  name: string;
  role: string;
  rating: number;
  worked: string;
  confused: string;
  other: string;
};

/** Saves one tester's review on the server. */
export async function submitFeedback(input: FeedbackInput): Promise<void> {
  const res = await fetch(`${API_URL}/feedback`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === "string" ? body.detail : `The review could not be saved (${res.status}).`);
  }
}
