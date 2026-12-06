import { useEffect, useMemo, useState } from "react";
import { reviewRequest } from "./api";
import type { ReviewResult } from "./types";

/** Named samples, so judges can pick one and see a different result each time. */
const SAMPLES = [
  {
    label: "Vague website",
    text: "Make me a modern website, ASAP, with all features. We need 5 pages. Content is provided by us.",
  },
  {
    label: "Clear portfolio",
    text: "Build a 3-page portfolio site. Deadline is 15 Dec 2026. We will send the photos. Done when the client approves it.",
  },
  {
    label: "Friendly blog request",
    text: "Hi! Hope you're well. Need a blog website, 6 pages. We will send all the text and images by 1 Feb 2027. Finished when approved.",
  },
];

const STEPS = [
  { title: "Paste", text: "Drop in the client message exactly as it was sent." },
  { title: "Review", text: "Every point is sorted into Confirmed, Unclear or Missing." },
  { title: "Edit", text: "Fill the gaps. Unknowns stay marked “To be confirmed”." },
  { title: "Send", text: "Copy the brief, checklist or client questions in one click." },
];

const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The original request, with:
 * - the active quote (from a clicked item) highlighted
 * - vague words underlined
 */
function Highlighted({ text, terms, quote }: { text: string; terms: string[]; quote: string | null }) {
  const pieces: { value: string; isQuote: boolean }[] = [];
  const m = quote ? text.match(new RegExp(escapeRe(quote), "i")) : null;
  if (m && m.index !== undefined) {
    pieces.push({ value: text.slice(0, m.index), isQuote: false });
    pieces.push({ value: m[0], isQuote: true });
    pieces.push({ value: text.slice(m.index + m[0].length), isQuote: false });
  } else {
    pieces.push({ value: text, isQuote: false });
  }

  const vaguePattern = terms.length ? new RegExp(`\\b(${terms.map(escapeRe).join("|")})\\b`, "gi") : null;
  let key = 0;
  return (
    <>
      {pieces.map((p) => {
        if (p.isQuote) return <mark key={key++} className="quote">{p.value}</mark>;
        if (!vaguePattern) return <span key={key++}>{p.value}</span>;
        return p.value.split(vaguePattern).map((piece) =>
          terms.some((t) => t.toLowerCase() === piece.toLowerCase()) ? (
            <mark key={key++} className="vague" title="Vague word: needs a clear meaning">{piece}</mark>
          ) : (
            <span key={key++}>{piece}</span>
          )
        );
      })}
    </>
  );
}

export default function App() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [activeSample, setActiveSample] = useState<number | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  // Editable brief: starts from the result, then the user can change it.
  const [summary, setSummary] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [openText, setOpenText] = useState("");
  const [checklistText, setChecklistText] = useState("");
  const [questionsText, setQuestionsText] = useState("");

  const confirmed = useMemo(() => result?.items.filter((i) => i.status === "confirmed") ?? [], [result]);
  const unclear = useMemo(() => result?.items.filter((i) => i.status === "unclear") ?? [], [result]);
  const vagueList = useMemo(() => result?.vague_terms.map((v) => v.term) ?? [], [result]);

  // Hide the "Copied" message after a moment.
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  async function handleReview() {
    if (!input.trim()) {
      setError("Please paste a project request first.");
      return;
    }
    setLoading(true);
    setError(null);
    setActiveQuote(null);
    try {
      const r = await reviewRequest(input);
      setResult(r);
      setSummary(r.original);
      setDeliverables(r.items.filter((i) => i.status === "confirmed").map((i) => `- ${i.text}`).join("\n"));
      setOpenText(r.open_decisions.map((d) => `- To be confirmed: ${d}`).join("\n") || "None found.");
      setChecklistText(r.checklist.join("\n"));
      setQuestionsText(
        r.questions.map((q, i) => `${i + 1}. ${q}`).join("\n") || "No questions needed. Every key detail is covered."
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function pickSample(index: number) {
    setInput(SAMPLES[index].text);
    setActiveSample(index);
    setError(null);
  }

  function toggleQuote(quote: string | null) {
    if (!quote) return;
    setActiveQuote((current) => (current === quote ? null : quote));
  }

  function copy(text: string, label: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(label);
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
    <div className="page">
      <header className="hero">
        <div className="wrap">
          <p className="eyebrow">Team purnashishhacks1608 · CodeCrafters India 2026</p>
          <h1>ClearBrief AI</h1>
          <p className="lede">
            Paste a vague client request. Get a checked, editable brief, where every confirmed point
            shows the exact words it came from.
          </p>
        </div>
      </header>

      <main className="wrap">
        <ol className="steps" aria-label="How it works">
          {STEPS.map((s, i) => (
            <li key={s.title} className="step">
              <span className="step-num">{i + 1}</span>
              <div>
                <strong>{s.title}</strong>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <section className="card input-card">
          <div className="card-head">
            <h2>Paste the project request</h2>
            <span className="muted small">{input.length} / 8000 characters</span>
          </div>
          <textarea
            id="request"
            rows={6}
            value={input}
            maxLength={8000}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste the client message here…"
            aria-label="Project request"
          />
          <div className="samples">
            <span className="muted small">Try a sample:</span>
            {SAMPLES.map((s, i) => (
              <button
                key={s.label}
                type="button"
                className={`chip ${activeSample === i ? "chip-on" : ""}`}
                onClick={() => pickSample(i)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="row">
            <button className="primary" onClick={handleReview} disabled={loading}>
              {loading ? "Reviewing…" : "Review request"}
            </button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        {result && (
          <>
            <section className="summary" aria-label="Summary">
              <div className="stat stat-confirmed"><b>{confirmed.length}</b><span>Confirmed</span></div>
              <div className="stat stat-unclear"><b>{unclear.length}</b><span>Unclear</span></div>
              <div className="stat stat-missing"><b>{result.open_decisions.length}</b><span>Missing</span></div>
              <div className="stat-note muted small">
                {result.extraction_source === "llm" ? "Extracted with an AI model" : "Extracted with rules (no AI key)"}
                {result.dropped_items > 0 && ` · ${result.dropped_items} item(s) removed: quote not found in the original`}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <h2>Original request</h2>
                <span className="muted small">Click a Confirmed or Unclear item to see its words here</span>
              </div>
              <p className="original">
                <Highlighted text={result.original} terms={vagueList} quote={activeQuote} />
              </p>
              <p className="legend small muted">
                <mark className="vague">vague word</mark> <mark className="quote">selected quote</mark>
              </p>
            </section>

            <section className="columns">
              <div className="col confirmed">
                <h3><span className="dot" />Confirmed <span className="count">{confirmed.length}</span></h3>
                {confirmed.length === 0 && <p className="muted">Nothing is clearly stated yet.</p>}
                {confirmed.map((i, idx) => (
                  <button
                    type="button"
                    className={`item ${activeQuote === i.quote ? "active" : ""}`}
                    key={idx}
                    onClick={() => toggleQuote(i.quote)}
                    aria-pressed={activeQuote === i.quote}
                  >
                    <span className="item-text">{i.text}</span>
                    {i.quote && <blockquote>“{i.quote}”</blockquote>}
                    <span className="tag">{i.category}</span>
                  </button>
                ))}
              </div>
              <div className="col unclear">
                <h3><span className="dot" />Unclear <span className="count">{unclear.length}</span></h3>
                {unclear.length === 0 && <p className="muted">No unclear wording found.</p>}
                {unclear.map((i, idx) => (
                  <button
                    type="button"
                    className={`item ${activeQuote === i.quote ? "active" : ""}`}
                    key={idx}
                    onClick={() => toggleQuote(i.quote)}
                    aria-pressed={activeQuote === i.quote}
                  >
                    <span className="item-text">{i.text}</span>
                    {i.quote && <blockquote>“{i.quote}”</blockquote>}
                    <span className="tag">{i.category}</span>
                  </button>
                ))}
              </div>
              <div className="col missing">
                <h3><span className="dot" />Missing <span className="count">{result.open_decisions.length}</span></h3>
                {result.open_decisions.length === 0 && <p className="muted">All key decisions are covered.</p>}
                {result.open_decisions.map((d, idx) => (
                  <div className="item static" key={idx}>{d}</div>
                ))}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <h2>Editable brief</h2>
                <span className="muted small">Unknowns stay “To be confirmed”. Edit anything.</span>
              </div>
              <EditableField label="Original request" value={summary} onChange={setSummary} />
              <EditableField label="Confirmed requirements" value={deliverables} onChange={setDeliverables} />
              <EditableField label="Still to be confirmed" value={openText} onChange={setOpenText} />
              <EditableField label="Checklist (confirmed items only)" value={checklistText} onChange={setChecklistText} />
              <EditableField label="Questions for the client (ranked)" value={questionsText} onChange={setQuestionsText} />
              <div className="row copy-row">
                <button className="primary" onClick={() => copy(briefText, "Full brief")}>Copy full brief</button>
                <button onClick={() => copy(checklistText, "Checklist")}>Copy checklist</button>
                <button onClick={() => copy(questionsText, "Questions")}>Copy questions</button>
              </div>
            </section>
          </>
        )}

        {!result && !loading && (
          <p className="empty muted">
            Your results will appear here: confirmed points with their quotes, unclear wording, missing decisions, and a brief you can edit.
          </p>
        )}
      </main>

      {copied && <div className="toast" role="status">{copied} copied</div>}

      <footer className="footer">
        <div className="wrap">
          <span>ClearBrief AI never sends anything to clients. You review every brief before you send it.</span>
          <span className="muted">Built during CodeCrafters India 2026</span>
        </div>
      </footer>
    </div>
  );
}

function EditableField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea
        rows={Math.min(8, Math.max(2, value.split("\n").length))}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
