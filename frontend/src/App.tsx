import { useMemo, useState } from "react";
import { reviewRequest } from "./api";
import type { ReviewResult } from "./types";

const SAMPLE =
  "Make me a modern website, ASAP, with all features. We need 5 pages. Content is provided by us.";

/** Wrap vague words in the original text so they stand out. */
function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return <>{text}</>;
  const pattern = new RegExp(`\\b(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "gi");
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, i) =>
        terms.some((t) => t.toLowerCase() === part.toLowerCase()) ? (
          <mark key={i} className="vague" title="Vague word: needs a clear meaning">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function copy(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
}

export default function App() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable brief: starts from the result, then the user can change it.
  const [summary, setSummary] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [openText, setOpenText] = useState("");
  const [checklistText, setChecklistText] = useState("");
  const [questionsText, setQuestionsText] = useState("");

  const confirmed = useMemo(() => result?.items.filter((i) => i.status === "confirmed") ?? [], [result]);
  const unclear = useMemo(() => result?.items.filter((i) => i.status === "unclear") ?? [], [result]);
  const vagueList = useMemo(() => result?.vague_terms.map((v) => v.term) ?? [], [result]);

  async function handleReview() {
    if (!input.trim()) {
      setError("Please paste a project request first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const r = await reviewRequest(input);
      setResult(r);
      setSummary(r.original);
      setDeliverables(r.items.filter((i) => i.status === "confirmed").map((i) => `- ${i.text}`).join("\n"));
      setOpenText(r.open_decisions.map((d) => `- To be confirmed: ${d}`).join("\n") || "None found.");
      setChecklistText(r.checklist.join("\n"));
      setQuestionsText(r.questions.map((q, i) => `${i + 1}. ${q}`).join("\n"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const briefText = [
    "PROJECT BRIEF",
    "",
    "Original request:",
    summary,
    "",
    "Confirmed requirements:",
    deliverables,
    "",
    "Still to be confirmed:",
    openText,
    "",
    "Checklist:",
    checklistText,
    "",
    "Questions for the client:",
    questionsText,
  ].join("\n");

  return (
    <main className="wrap">
      <header>
        <h1>ClearBrief AI</h1>
        <p className="tagline">Paste a vague request. Get a checked, editable brief.</p>
      </header>

      <section className="card">
        <label htmlFor="request"><strong>1. Paste the project request</strong></label>
        <textarea
          id="request"
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste the client message here..."
        />
        <div className="row">
          <button className="primary" onClick={handleReview} disabled={loading}>
            {loading ? "Reviewing..." : "Review"}
          </button>
          <button onClick={() => setInput(SAMPLE)} type="button">Try a sample</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      {result && (
        <>
          <section className="card">
            <h2>2. Original request, with vague words highlighted</h2>
            <p className="original"><Highlighted text={result.original} terms={vagueList} /></p>
            <p className="muted">
              Extraction: {result.extraction_source === "llm" ? "AI model" : "rule-based (no AI key set)"}.
              {result.dropped_items > 0 && ` ${result.dropped_items} item(s) removed because their quote was not found in the original.`}
            </p>
          </section>

          <section className="columns">
            <div className="card col confirmed">
              <h3>Confirmed ({confirmed.length})</h3>
              {confirmed.length === 0 && <p className="muted">Nothing is clearly stated yet.</p>}
              {confirmed.map((i, idx) => (
                <div className="item" key={idx}>
                  <div>{i.text}</div>
                  {i.quote && <blockquote>&ldquo;{i.quote}&rdquo;</blockquote>}
                  <span className="tag">{i.category}</span>
                </div>
              ))}
            </div>
            <div className="card col unclear">
              <h3>Unclear ({unclear.length})</h3>
              {unclear.length === 0 && <p className="muted">No unclear wording found.</p>}
              {unclear.map((i, idx) => (
                <div className="item" key={idx}>
                  <div>{i.text}</div>
                  {i.quote && <blockquote>&ldquo;{i.quote}&rdquo;</blockquote>}
                  <span className="tag">{i.category}</span>
                </div>
              ))}
            </div>
            <div className="card col missing">
              <h3>Missing ({result.open_decisions.length})</h3>
              {result.open_decisions.length === 0 && <p className="muted">All key decisions are covered.</p>}
              {result.open_decisions.map((d, idx) => (
                <div className="item" key={idx}>{d}</div>
              ))}
            </div>
          </section>

          <section className="card">
            <h2>3. Editable brief</h2>
            <p className="muted">Unknowns stay marked as "To be confirmed". Edit anything you need.</p>
            <EditableField label="Original request" value={summary} onChange={setSummary} />
            <EditableField label="Confirmed requirements" value={deliverables} onChange={setDeliverables} />
            <EditableField label="Still to be confirmed" value={openText} onChange={setOpenText} />
            <EditableField label="Checklist (confirmed items only)" value={checklistText} onChange={setChecklistText} />
            <EditableField label="Questions for the client (ranked)" value={questionsText} onChange={setQuestionsText} />
            <div className="row">
              <button className="primary" onClick={() => copy(briefText)}>Copy full brief</button>
              <button onClick={() => copy(checklistText)}>Copy checklist</button>
              <button onClick={() => copy(questionsText)}>Copy questions</button>
            </div>
          </section>
        </>
      )}

      <footer className="muted">
        Every Confirmed item shows the exact words it came from. ClearBrief AI never sends anything to clients.
      </footer>
    </main>
  );
}

function EditableField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea rows={Math.min(8, Math.max(2, value.split("\n").length))} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
