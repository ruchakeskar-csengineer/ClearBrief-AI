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

export type StoredReview = FeedbackInput & { received_at: string; team_reply?: string };

/** Fetches every saved review. The secret token is checked by the server. */
export async function fetchReviews(token: string): Promise<{ count: number; reviews: StoredReview[] }> {
  const res = await fetch(`${API_URL}/feedback`, { headers: { "x-feedback-token": token } });
  if (!res.ok) {
    throw new Error(res.status === 404 ? "Wrong token, or the review list is not turned on yet." : `Could not load reviews (${res.status}).`);
  }
  return res.json();
}

/** Reviews shown on the website for everyone. */
export async function fetchPublicReviews(): Promise<StoredReview[]> {
  const res = await fetch(`${API_URL}/public-reviews`);
  if (!res.ok) throw new Error(`Could not load reviews (${res.status}).`);
  const body = await res.json();
  return body.reviews ?? [];
}

/** Team-only: adds a reply under a review. */
export async function postReply(token: string, receivedAt: string, reply: string): Promise<void> {
  const res = await fetch(`${API_URL}/reviews/reply`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-feedback-token": token },
    body: JSON.stringify({ received_at: receivedAt, reply }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === "string" ? body.detail : `The reply could not be saved (${res.status}).`);
  }
}
