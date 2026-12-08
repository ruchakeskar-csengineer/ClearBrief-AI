import { useState } from "react";
import { fetchReviews, postReply } from "./api";
import type { StoredReview } from "./api";
import { downloadText } from "./download";

/** Team-only page at /#reviews. The server checks the token, and the token is not saved. */
export default function ReviewsAdmin() {
  const [token, setToken] = useState("");
  const [reviews, setReviews] = useState<StoredReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const r = await fetchReviews(token);
      setReviews(r.reviews);
    } catch (e) {
      setReviews(null);
      setError(e instanceof Error ? e.message : "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    if (!reviews) return;
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const head = ["received_at", "name", "role", "rating", "worked", "confused", "other", "team_reply"];
    const rows = reviews.map((r) => [r.received_at, r.name, r.role, r.rating, r.worked, r.confused, r.other, r.team_reply ?? ""].map(esc).join(","));
    downloadText("briefready-reviews.csv", [head.join(","), ...rows].join("\n"));
  }

  return (
    <div className="page">
      <main className="wrap admin">
        <p className="jump"><a href="#">← Back to the site</a></p>
        <section className="card">
          <div className="card-head">
            <h2>All reviews</h2>
            {reviews && <span className="muted small">{reviews.length} review{reviews.length === 1 ? "" : "s"}</span>}
          </div>
          <p className="card-desc">Enter the team's review token. It is not saved, so enter it again each visit.</p>
          <form className="row" onSubmit={(e) => { e.preventDefault(); load(); }}>
            <input
              type="password"
              aria-label="Review token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Review token"
              className="token-input"
            />
            <button type="submit" className="primary" disabled={loading || !token}>
              {loading ? "Loading…" : "Show reviews"}
            </button>
            {reviews && <button type="button" onClick={exportCsv}>Download CSV</button>}
          </form>
          {error && <p className="error" role="alert">{error}</p>}
          {reviews && reviews.length === 0 && <p className="muted">No reviews yet.</p>}
          {reviews && reviews.length > 0 && (
            <div className="table-wrap">
              <table className="reviews">
                <thead>
                  <tr><th>When (UTC)</th><th>Name</th><th>Role</th><th>Rating</th><th>Worked</th><th>Confused</th><th>Ideas</th><th>Team reply</th></tr>
                </thead>
                <tbody>
                  {reviews.map((r, i) => (
                    <tr key={i}>
                      <td>{r.received_at.replace("T", " ").slice(0, 16)}</td>
                      <td>{r.name || "—"}</td>
                      <td>{r.role || "—"}</td>
                      <td>{r.rating}</td>
                      <td>{r.worked || "—"}</td>
                      <td>{r.confused || "—"}</td>
                      <td>{r.other || "—"}</td>
                      <td>{r.team_reply || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {reviews && reviews.length > 0 && (
            <div className="reply-list">
              <h3>Reply to a review</h3>
              <p className="muted small">Replies appear under the review on the site, so the reviewer can see them. Saving a reply never deletes a review.</p>
              {reviews.map((r) => (
                <article className="reply-item" key={r.received_at}>
                  <p className="small"><b>{r.name || "Anonymous"}</b> ({r.rating}/5): {r.worked || r.confused || r.other || "No comment"}</p>
                  <ReplyBox review={r} token={token} onSaved={load} />
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function ReplyBox({ review, token, onSaved }: { review: StoredReview; token: string; onSaved: () => void }) {
  const [text, setText] = useState(review.team_reply ?? "");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    setNote(null);
    try {
      await postReply(token, review.received_at, text.trim());
      setNote("Reply saved. It now shows under this review on the site.");
      onSaved();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "The reply could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="reply-box">
      <label className="small muted" htmlFor={`reply-${review.received_at}`}>Reply shown on the site</label>
      <textarea
        id={`reply-${review.received_at}`}
        rows={2}
        maxLength={1000}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="row">
        <button type="button" onClick={send} disabled={busy || !text.trim() || !token}>
          {busy ? "Saving…" : "Save reply"}
        </button>
        {note && <span className="small muted" role="status">{note}</span>}
      </div>
    </div>
  );
}
