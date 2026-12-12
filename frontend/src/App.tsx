import { useEffect, useMemo, useState } from "react";
import type { MouseEvent } from "react";
import { API_URL, extractFile, fetchPublicReviews, reviewRequest, submitFeedback } from "./api";
import type { FeedbackInput, StoredReview } from "./api";
import { downloadText } from "./download";
import { clientLink, downloadWord, printBrief, questionsFromText } from "./exportBrief";
import ClientPage from "./ClientPage";
import { addSavedBrief, deleteSavedBrief, giveSaveConsent, hasSaveConsent, loadSavedBriefs } from "./savedBriefs";
import type { SavedBrief } from "./savedBriefs";
import Character from "./Character";
import ReviewsAdmin from "./ReviewsAdmin";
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

/** The kinds of input a user can add. They are for the user's own organisation only. */
const SOURCE_TYPES = ["Client message", "Email", "WhatsApp chat", "Call notes", "Team notes", "Other"];

/** The looks a visitor can pick. Neon is the default. */
const THEMES = [
  { id: "neon", label: "Neon retro" },
  { id: "pastel", label: "Dreamy pastel" },
  { id: "cottage", label: "Cottagecore" },
] as const;
type ThemeId = (typeof THEMES)[number]["id"];

const THEME_KEY = "briefready-theme";

/** Reads the saved theme. Private browsing can block storage, so any failure falls back to neon. */
function readTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "pastel" || saved === "cottage") return saved;
  } catch {
    /* storage unavailable */
  }
  return "neon";
}

/** Long enough for a whole document, but still under the server's limit. */
const MAX_CHARACTERS = 30000;

const FILE_TYPES = ".txt,.md,.csv,.eml,.json,.pdf,.docx";

type Source = { id: number; label: string; text: string; fileName?: string };

const STEPS = [
  {
    title: "Paste",
    text: "Copy the client's message exactly as they wrote it, including any greeting or extra detail. Do not tidy it up first.",
  },
  {
    title: "Review",
    text: "BriefReady sorts every point into Confirmed, Unclear or Missing, and shows the exact words each point came from.",
  },
  {
    title: "Edit",
    text: "Fill the gaps in the brief. Anything still unknown stays marked “To be confirmed”, so nothing is guessed.",
  },
  {
    title: "Share",
    text: "Copy, download or email the brief, checklist or client questions. BriefReady never sends anything for you.",
  },
];

const FEATURES = [
  {
    title: "Quote-checked",
    text: "Every confirmed point must match words that are really in the request. If a quote cannot be found, the point is removed, so nothing is invented.",
  },
  {
    title: "Vague-word detector",
    text: "Words such as “modern”, “quick”, “ASAP” and “all features” mean different things to different people. They are underlined so you can ask about them.",
  },
  {
    title: "Missing decisions",
    text: "Every project needs a deadline, a clear scope, an owner for the content, and a definition of “finished”. BriefReady checks for all four.",
  },
  {
    title: "Editable brief",
    text: "The result is a brief you can change before you use it. Copy it, download it as a .txt or Word file, print it as a PDF, or paste it into an email. You can also save it on this device, or copy a link for the client to answer the questions.",
  },
];

const COLUMN_INFO = {
  confirmed: "Clearly stated in the request. Click an item to see the exact quote it came from.",
  unclear: "Mentioned, but too vague to build on. Each one needs a clear answer from the client.",
  missing: "Key decisions that the request does not mention at all. Ask the client about these first.",
};

const CATEGORY_LABELS: Record<string, string> = {
  deliverable: "Deliverable",
  feature: "Feature",
  constraint: "Constraint",
  date: "Deadline or date",
  responsibility: "Responsibility",
  other: "Point",
};

const VAGUE_LABEL_WORDS = new Set(["modern", "simple", "quick", "quickly", "asap", "user-friendly", "nice", "good", "all features"]);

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
  const [theme, setTheme] = useState<ThemeId>(readTheme);
  // "/#reviews" is the team's reviews page (token-protected); "/#how" is the How it works page.
  const [route, setRoute] = useState(() => window.location.hash);
  useEffect(() => {
    const onHash = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const onReviews = route === "#reviews";
  const onHow = route === "#how";

  // Wakes the free-hosting server as soon as the page opens, so the first review is faster.
  useEffect(() => {
    fetch(`${API_URL}/health`).catch(() => {});
  }, []);

  // Applies the theme to the whole page and remembers it for next time.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage unavailable: the theme still applies for this visit */
    }
  }, [theme]);

  const [sources, setSources] = useState<Source[]>([{ id: 1, label: "Client message", text: "" }]);
  const [nextId, setNextId] = useState(2);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [activeSample, setActiveSample] = useState<number | null>(null);
  // On phones, one section is shown at a time. Choose it with the tabs above the columns.
  const [phoneSection, setPhoneSection] = useState<"confirmed" | "unclear" | "missing">("confirmed");
  const [exampleNote, setExampleNote] = useState<string | null>(null);
  // Saved briefs live only in this browser. Consent is asked before the first save.
  const [savedBriefs, setSavedBriefs] = useState<SavedBrief[]>(() => loadSavedBriefs());
  const [askConsent, setAskConsent] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<number | null>(null);
  // The inputs as they were when the last review ran, so each point can show its source.
  const [reviewSources, setReviewSources] = useState<Source[]>([]);

  // Editable brief: starts from the result, then the user can change it.
  const [summary, setSummary] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [openText, setOpenText] = useState("");
  const [checklistText, setChecklistText] = useState("");
  const [questionsText, setQuestionsText] = useState("");

  /** All the inputs joined into one text, so the same checks run on everything. */
  const combined = useMemo(
    () => sources.map((s) => s.text.trim()).filter(Boolean).join("\n\n"),
    [sources]
  );
  const filledCount = sources.filter((s) => s.text.trim()).length;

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
    if (!combined.trim()) {
      setError("Please paste a project request first.");
      return;
    }
    if (combined.length > MAX_CHARACTERS) {
      setError(`All inputs together are ${combined.length} characters. The limit is ${MAX_CHARACTERS}. Shorten one of them.`);
      return;
    }
    setLoading(true);
    setError(null);
    setActiveQuote(null);
    try {
      const r = await reviewRequest(combined);
      setResult(r);
      setReviewSources(sources.filter((s) => s.text.trim()));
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
    setSources([{ id: 1, label: "Client message", text: SAMPLES[index].text }]);
    setNextId(2);
    setActiveSample(index);
    setError(null);
  }

  function doSaveBrief() {
    const title = summary.split("\n").find((l) => l.trim()) ?? "Untitled brief";
    const next = addSavedBrief(title, briefText);
    if (next) {
      setSavedBriefs(next);
      setSaveNote("Brief saved on this device.");
    } else {
      setSaveNote("Could not save. This browser may be blocking storage. You can still copy or download the brief.");
    }
  }

  function saveBrief() {
    if (!hasSaveConsent()) {
      setAskConsent(true);
      return;
    }
    doSaveBrief();
  }

  function agreeAndSave() {
    giveSaveConsent();
    setAskConsent(false);
    doSaveBrief();
  }

  // Loads the first example only. The user then presses Review, so they see each step.
  function tryExample() {
    pickSample(0);
    setExampleNote("Example loaded. Now press “Review request”.");
  }

  function updateSource(id: number, patch: Partial<Source>) {
    setSources((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function addSource() {
    setSources((list) => [...list, { id: nextId, label: "Team notes", text: "" }]);
    setNextId((n) => n + 1);
  }

  function removeSource(id: number) {
    setSources((list) =>
      list.length > 1 ? list.filter((s) => s.id !== id) : list.map((s) => (s.id === id ? { ...s, text: "" } : s))
    );
  }

  /** Reads a file into one input box. Text from several files is added one after another. */
  async function handleFile(id: number, file: File) {
    setUploadingId(id);
    setError(null);
    try {
      const r = await extractFile(file);
      setSources((list) =>
        list.map((s) =>
          s.id === id
            ? { ...s, text: s.text.trim() ? `${s.text.trim()}\n\n${r.text}` : r.text, fileName: r.filename }
            : s
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "The file could not be read. Please try again.");
    } finally {
      setUploadingId(null);
    }
  }

  /** The label of the input that a point's quote came from, if any. */
  function sourceFor(quote: string | null): string | null {
    if (!quote) return null;
    const q = quote.toLowerCase();
    return reviewSources.find((s) => s.text.toLowerCase().includes(q))?.label ?? null;
  }

  /** A readable label for a point, such as "Deadline" or "Vague word", instead of the internal category. */
  function labelFor(i: { category: string; status: string; quote: string | null }): string {
    if (i.status === "unclear" && i.quote && VAGUE_LABEL_WORDS.has(i.quote.toLowerCase())) return "Vague word";
    return CATEGORY_LABELS[i.category] ?? "Point";
  }

  function toggleQuote(quote: string | null) {
    if (!quote) return;
    setActiveQuote((current) => (current === quote ? null : quote));
  }

  function copy(text: string, label: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(label);
  }

  /** Makes the hero tilt in 3D toward the mouse pointer. */
  function tilt(e: MouseEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
  }

  function untilt(e: MouseEvent<HTMLElement>) {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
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

  const mailtoHref =
    `mailto:?subject=${encodeURIComponent("Questions about our project")}` +
    `&body=${encodeURIComponent(
      `Hi,\n\nBefore we start, could you help us answer these questions?\n\n${questionsText}\n\nThank you.`
    )}`;

  if (onReviews) return <ReviewsAdmin />;
  if (onHow) return <HowPage />;
  if (route.startsWith("#client=")) return <ClientPage encoded={route.slice("#client=".length)} />;

  return (
    <div className="page">
      <div className="bg" aria-hidden="true">
        <div className="grid-floor" />
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <nav className="theme-bar wrap" aria-label="Choose a look">
        <span className="muted small">Pick a vibe:</span>
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`theme-btn ${theme === t.id ? "theme-on" : ""}`}
            aria-pressed={theme === t.id}
            onClick={() => setTheme(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <header className="hero" onMouseMove={tilt} onMouseLeave={untilt}>
        <div className="wrap hero-grid">
          <div className="hero-inner">
            <p className="eyebrow">CodeCrafters India 2026</p>
            <h1>BriefReady</h1>
            <p className="lede">
              Vague client requests cause late projects and angry invoices. Paste the request here and
              BriefReady turns it into a checked, editable brief. Every confirmed point shows the exact
              words it came from, so you always know what the client really said.
            </p>
            <div className="hero-badges">
              <span>No sign-in needed</span>
              <span>Works without an API key</span>
              <span>You approve every brief</span>
            </div>
          </div>
          <div className="blob-stage">
            <Character />
          </div>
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

        <section className="features" aria-label="What BriefReady checks">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature">
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </section>

        <p className="jump"><a href="#start">Start here ↓</a> · <a href="#how">How it works</a> · <a href="#what-people-say">What people say</a> · <a href="#review">Leave a review ↓</a></p>

        <section className="card input-card" id="start" aria-labelledby="start-title">
          <div className="card-head">
            <h2 id="start-title">Paste the project request</h2>
            <span className="muted small">
              {combined.length} / {MAX_CHARACTERS} characters · {filledCount} input{filledCount === 1 ? "" : "s"}
            </span>
          </div>
          <p className="card-desc">
            Add as many inputs as you like: the client's email, a WhatsApp chat, your call notes, or your
            team's own notes. BriefReady checks all of them together, and every point must still match exact
            words from one of them.
          </p>

          {sources.map((s, i) => (
            <div className="source" key={s.id}>
              <div className="source-head">
                <select
                  aria-label={`Type of input ${i + 1}`}
                  value={s.label}
                  onChange={(e) => updateSource(s.id, { label: e.target.value })}
                >
                  {SOURCE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <button type="button" className="ghost" onClick={() => removeSource(s.id)}>
                  {sources.length > 1 ? "Remove" : "Clear"}
                </button>
              </div>
              <textarea
                rows={i === 0 ? 6 : 4}
                value={s.text}
                onChange={(e) => updateSource(s.id, { text: e.target.value })}
                placeholder={
                  i === 0
                    ? "Paste the client message here…"
                    : "Paste more context here, for example a WhatsApp chat or your call notes…"
                }
                aria-label={`Input ${i + 1}: ${s.label}`}
              />
              <div className="source-tools">
                <label className="ghost file-btn">
                  {uploadingId === s.id ? "Reading file…" : "Upload file"}
                  <input
                    type="file"
                    accept={FILE_TYPES}
                    disabled={uploadingId !== null}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFile(s.id, file);
                      e.target.value = "";
                    }}
                  />
                </label>
                <span className="muted small">
                  {s.fileName ? `Loaded: ${s.fileName}` : "Accepts .txt, .md, .csv, .eml, .json, .pdf, .docx (5 MB max)"}
                </span>
              </div>
            </div>
          ))}

          <div className="row">
            <button type="button" className="ghost" onClick={addSource}>+ Add another input</button>
          </div>

          <div className="row">
            <button type="button" className="ghost" onClick={tryExample}>Try an example</button>
            {exampleNote && <span className="muted small" role="status">{exampleNote}</span>}
          </div>
          <div className="samples">
            <span className="muted small">Or pick a sample:</span>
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
          {loading && (
            <p className="muted small">
              Reviewing your inputs. If the server has been idle, the first review can take up to about a minute on the free hosting plan.
            </p>
          )}
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        {result && (
          <>
            <section className="summary" aria-label="Summary">
              <div className="stat stat-confirmed"><b>{confirmed.length}</b><span>Confirmed</span></div>
              <div className="stat stat-unclear"><b>{unclear.length}</b><span>Unclear</span></div>
              <div className="stat stat-missing"><b>{result.open_decisions.length}</b><span>Missing</span></div>
              <div className="stat-note muted small">
                {result.extraction_source === "llm" ? "Extracted with an AI model" : "Extracted with rules (no API key)"}
                {result.dropped_items > 0 && ` · ${result.dropped_items} item(s) removed: quote not found in the original`}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <h2>Original request</h2>
                <span className="muted small">Click a Confirmed or Unclear item to see its words here</span>
              </div>
              <p className="card-desc">
                This is the exact text from your inputs, combined. The highlighted words show where each point
                came from, and the dotted yellow words are the ones that need a clearer meaning.
              </p>
              <p className="original">
                <Highlighted text={result.original} terms={vagueList} quote={activeQuote} />
              </p>
              <p className="legend small muted">
                <mark className="vague">vague word</mark> <mark className="quote">selected quote</mark>
              </p>
            </section>

            <nav className="col-tabs" aria-label="Choose a section to show">
              {(["confirmed", "unclear", "missing"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`chip ${phoneSection === k ? "chip-on" : ""}`}
                  aria-pressed={phoneSection === k}
                  onClick={() => setPhoneSection(k)}
                >
                  {k === "confirmed" ? "Confirmed" : k === "unclear" ? "Unclear" : "Missing"}
                </button>
              ))}
            </nav>

            <section className={`columns show-${phoneSection}`}>
              <div className="col confirmed">
                <h3><span className="dot" />Confirmed <span className="count">{confirmed.length}</span></h3>
                <p className="col-desc">{COLUMN_INFO.confirmed}</p>
                {confirmed.length === 0 && <p className="muted col-empty">Nothing is clearly stated yet.</p>}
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
                    <span className="tag">{labelFor(i)}</span>
                    {sourceFor(i.quote) && <span className="tag from">Source: {sourceFor(i.quote)}</span>}
                  </button>
                ))}
              </div>

              <div className="col unclear">
                <h3><span className="dot" />Unclear <span className="count">{unclear.length}</span></h3>
                <p className="col-desc">{COLUMN_INFO.unclear}</p>
                {unclear.length === 0 && <p className="muted col-empty">No unclear wording found.</p>}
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
                    <span className="tag">{labelFor(i)}</span>
                    {sourceFor(i.quote) && <span className="tag from">Source: {sourceFor(i.quote)}</span>}
                  </button>
                ))}
              </div>

              <div className="col missing">
                <h3><span className="dot" />Missing <span className="count">{result.open_decisions.length}</span></h3>
                <p className="col-desc">{COLUMN_INFO.missing}</p>
                {result.open_decisions.length === 0 && (
                  <p className="muted col-empty">All key decisions are covered.</p>
                )}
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
              <p className="card-desc">
                This is ready to share with your team. Change any line you want, then copy or download it.
                Nothing is sent to the client automatically.
              </p>
              <EditableField label="Original request" value={summary} onChange={setSummary} />
              <EditableField label="Confirmed requirements" value={deliverables} onChange={setDeliverables} />
              <EditableField label="Still to be confirmed" value={openText} onChange={setOpenText} />
              <EditableField label="Checklist (confirmed items only)" value={checklistText} onChange={setChecklistText} />
              <EditableField label="Questions for the client (ranked)" value={questionsText} onChange={setQuestionsText} />
              <div className="row copy-row">
                <button className="primary" onClick={() => copy(briefText, "Full brief")}>Copy full brief</button>
                <button onClick={() => downloadText("briefready-brief.txt", briefText)}>Download brief (.txt)</button>
                <button onClick={() => copy(checklistText, "Checklist")}>Copy checklist</button>
                <button onClick={() => downloadText("briefready-checklist.txt", checklistText)}>Download checklist (.txt)</button>
                <button onClick={() => copy(questionsText, "Questions")}>Copy questions</button>
                <button onClick={saveBrief}>Save brief on this device</button>
                <button onClick={() => downloadWord("BriefReady brief", briefText)}>Download as Word (.doc)</button>
                <button
                  onClick={() => {
                    if (!printBrief("BriefReady brief", briefText)) {
                      setSaveNote("Your browser blocked the print window. Allow pop-ups for this site, then try again.");
                    }
                  }}
                >
                  Print or save as PDF
                </button>
                <button
                  onClick={async () => {
                    const link = clientLink({ title: "BriefReady brief", questions: questionsFromText(questionsText) });
                    try {
                      await navigator.clipboard.writeText(link);
                      setSaveNote("Client link copied. Send it to the client. They answer the questions and send the answers back to you.");
                    } catch {
                      setSaveNote("Could not copy the link automatically. Long links can also be cut off by some apps, so check it before sending.");
                    }
                  }}
                >
                  Copy client link
                </button>
                <a className="ghost link-button" href={mailtoHref}>Email questions to client</a>
              </div>
              {askConsent && (
                <div className="consent-box" role="dialog" aria-label="Save this brief">
                  <p>
                    <b>Save this brief in this browser?</b> It stays on this device only, and nothing is sent to our
                    server. You can view, download or delete it at any time under Saved briefs.
                  </p>
                  <div className="row">
                    <button className="primary" onClick={agreeAndSave}>Yes, save it</button>
                    <button onClick={() => setAskConsent(false)}>Cancel</button>
                  </div>
                </div>
              )}
              {saveNote && <p className="muted small" role="status">{saveNote}</p>}
            </section>
          </>
        )}

        {!result && !loading && (
          <p className="empty muted">
            Your results will appear here: confirmed points with their exact quotes, unclear wording,
            missing decisions, and a brief you can edit and copy.
          </p>
        )}
      </main>

      {copied && <div className="toast" role="status">{copied} copied</div>}

      <section className="card saved-briefs" aria-labelledby="saved-title">
        <div className="card-head">
          <h2 id="saved-title">Saved briefs</h2>
          <span className="muted small">Kept in this browser only.</span>
        </div>
        {savedBriefs.length === 0 && <p className="muted">No saved briefs yet. Save one from the editable brief above.</p>}
        {savedBriefs.map((b) => (
          <article className="saved-item" key={b.id}>
            <div className="row">
              <b>{b.title}</b>
              <span className="muted small">{new Date(b.savedAt).toLocaleString()}</span>
            </div>
            <div className="row copy-row">
              <button onClick={() => setViewingId(viewingId === b.id ? null : b.id)}>
                {viewingId === b.id ? "Hide" : "View"}
              </button>
              <button onClick={() => downloadText(`briefready-saved-${b.id}.txt`, b.text)}>Download (.txt)</button>
              <button
                onClick={() => {
                  setSavedBriefs(deleteSavedBrief(b.id));
                  if (viewingId === b.id) setViewingId(null);
                }}
              >
                Delete
              </button>
            </div>
            {viewingId === b.id && <pre className="saved-text">{b.text}</pre>}
          </article>
        ))}
      </section>

      <section className="card how-teaser" aria-label="About BriefReady">
        <p>
          <b>New here?</b> <a href="#how">Read How it works</a> for a plain-language guide, the technical
          side, and why it helps.
        </p>
      </section>

      <ReviewWall />

      <section className="card review-card" id="review" aria-labelledby="review-title">
        <div className="card-head">
          <h2 id="review-title">Spill the tea ☕ rate BriefReady</h2>
          <span className="muted small">2 min, no cap</span>
        </div>
        <p className="card-desc">
          Tried BriefReady? Drop your honest take. What slapped, what's giving confusing, what should we fix? It goes straight to the team, no filter needed.
        </p>
        <ReviewForm />
      </section>

      <footer className="footer">
        <div className="wrap">
          <span>BriefReady never sends anything to clients. You review every brief before you send it.</span>
          <span>Built during CodeCrafters India 2026</span>
        </div>
      </footer>
    </div>
  );
}

/** Explains the product in plain words, then the technical side, then why it helps. */
function HowItWorks() {
  return (
    <section className="card how-card" id="how-it-works" aria-labelledby="how-title">
      <div className="card-head">
        <h2 id="how-title">How it works</h2>
      </div>
      <p className="card-desc">
        BriefReady helps you start a project on facts, not guesses. Paste a client's message, and it tells you what they
        actually asked for, what is vague, and what nobody has decided yet.
      </p>

      <h3>Where to start and where to test</h3>
      <ol className="how-steps">
        <li>Click <b>Try an example</b> in the input section, or paste your own client message.</li>
        <li>Click <b>Review request</b>. The result appears below in three columns: Confirmed, Unclear and Missing.</li>
        <li>Edit the brief if you want, then copy or download it, with the checklist and the questions.</li>
        <li>Leave a review at the bottom of the page. The team can reply, and the reply shows under your review.</li>
      </ol>

      <h3>In 5 steps</h3>
      <ol className="how-steps">
        <li><b>Paste</b> a client's message, email or chat. You can also upload a file.</li>
        <li><b>Split:</b> the app breaks the message into small requirements, one per point.</li>
        <li><b>Label:</b> each point is <i>Confirmed</i> (the client said it), <i>Unclear</i> (vague words like "modern" or "ASAP"), or <i>Missing</i> (a decision nobody has made, such as the deadline or who provides the content).</li>
        <li><b>Check:</b> every point must quote the client's exact words. If the quote is not really in the message, the point is removed, so nothing is invented.</li>
        <li><b>Use:</b> you get an editable brief, a checklist of confirmed items only, and questions to send the client.</li>
      </ol>

      <h3>How it works behind the scenes</h3>
      <ul>
        <li>The website sends your text to a small server (a Python FastAPI backend, hosted on Render).</li>
        <li>The server splits the text with clear rules. No API key is needed, so the results are the same every time.</li>
        <li>Optionally, an AI model can do the splitting. The same word-for-word quote check still applies to its output.</li>
        <li>Reviews from this page are saved in a Google Sheet and shown here.</li>
      </ul>

      <h3>Why it helps</h3>
      <ul>
        <li>Work doesn't start on guesses, so there are fewer reworks and fewer arguments with clients.</li>
        <li>The questions to ask the client are ready, so you don't have to write them from scratch.</li>
        <li>It is honest: it never presents a guess as a fact, and it shows where every point came from.</li>
      </ul>
    </section>
  );
}

/** The separate How it works page, opened at /#how. */
function HowPage() {
  return (
    <div className="page">
      <main className="wrap admin">
        <p className="jump"><a href="#">← Back to BriefReady</a> · <a href="#start">Start here</a></p>
        <HowItWorks />
      </main>
    </div>
  );
}

/** Shows what people have said. Refreshes every minute, so new reviews appear without reloading. */
function ReviewWall() {
  const [reviews, setReviews] = useState<StoredReview[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchPublicReviews()
        .then((r) => { if (alive) { setReviews(r); setFailed(false); } })
        .catch(() => { if (alive) setFailed(true); });
    load();
    const timer = setInterval(load, 60000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const average = reviews && reviews.length
    ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
    : null;

  return (
    <section className="card wall-card" id="what-people-say" aria-labelledby="wall-title">
      <div className="card-head">
        <h2 id="wall-title">What people say</h2>
        {average && <span className="muted small">{reviews?.length} review{reviews?.length === 1 ? "" : "s"} · average {average} / 5</span>}
      </div>
      {reviews === null && !failed && <p className="muted">Loading reviews…</p>}
      {failed && <p className="muted">Reviews are loading slowly. Try refreshing in a moment.</p>}
      {reviews && reviews.length === 0 && <p className="muted">No reviews yet. Be the first to leave one below.</p>}
      <div className="wall">
        {(reviews ?? []).map((r, i) => (
          <article className="wall-item" key={i}>
            <div className="wall-top">
              <strong>{r.name || "Anonymous"}</strong>
              {r.role && <span className="tag">{r.role}</span>}
              <span className="stars" aria-label={`${r.rating} out of 5`}>{"★".repeat(Number(r.rating) || 0)}{"☆".repeat(5 - (Number(r.rating) || 0))}</span>
            </div>
            {r.worked && <p><b>Worked:</b> {r.worked}</p>}
            {r.confused && <p><b>Confusing:</b> {r.confused}</p>}
            {r.other && <p><b>Ideas:</b> {r.other}</p>}
            {r.team_reply && <p className="team-reply"><b>Team reply:</b> {r.team_reply}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

const EMPTY_REVIEW: FeedbackInput = { name: "", role: "", rating: 0, worked: "", confused: "", other: "" };

/** Lets testers write their review directly on the site. */
function ReviewForm() {
  const [form, setForm] = useState<FeedbackInput>(EMPTY_REVIEW);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  function set<K extends keyof FeedbackInput>(key: K, value: FeedbackInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (form.rating < 1) {
      setMessage("Pick a rating from 1 to 5 first 🙏");
      return;
    }
    if (!form.worked.trim() && !form.confused.trim() && !form.other.trim()) {
      setMessage("Drop at least one thing in the boxes first 🙏");
      return;
    }
    setStatus("sending");
    setMessage(null);
    try {
      await submitFeedback(form);
      setStatus("done");
      setForm(EMPTY_REVIEW);
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "The review could not be saved. Please try again.");
    }
  }

  if (status === "done") {
    return (
      <div className="review-thanks" role="status">
        <h3>Ate that, thank you 🙌</h3>
        <p>Your review is saved. Real feedback is the whole vibe, so we appreciate you.</p>
        <button type="button" className="ghost" onClick={() => setStatus("idle")}>Drop another review</button>
      </div>
    );
  }

  return (
    <form className="review-form" onSubmit={send}>
      <div className="review-grid">
        <div className="field">
          <label htmlFor="rv-name">Your name (optional, or a vibe name)</label>
          <input id="rv-name" value={form.name} maxLength={80} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rv-role">What do you do? (student, dev, freelancer, designer…)</label>
          <input id="rv-role" value={form.role} maxLength={80} onChange={(e) => set("role", e.target.value)} />
        </div>
      </div>

      <fieldset className="rating">
        <legend>Rate the vibe (1 = mid, 5 = elite)</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={`rate ${form.rating === n ? "rate-on" : ""}`}>
            <input type="radio" name="rating" value={n} checked={form.rating === n} onChange={() => set("rating", n)} />
            {n}
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor="rv-worked">What slapped? 🔥</label>
        <textarea id="rv-worked" rows={3} maxLength={1000} value={form.worked} onChange={(e) => set("worked", e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="rv-confused">What was confusing or broke? 💀</label>
        <textarea id="rv-confused" rows={3} maxLength={1000} value={form.confused} onChange={(e) => set("confused", e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="rv-other">Ideas, bugs, or what you'd change ✨</label>
        <textarea id="rv-other" rows={3} maxLength={1000} value={form.other} onChange={(e) => set("other", e.target.value)} />
      </div>

      <div className="row">
        <button type="submit" className="primary" disabled={status === "sending"}>
          {status === "sending" ? "Sending it…" : "Send it 🚀"}
        </button>
      </div>
      {message && <p className="error" role="alert">{message}</p>}
      <p className="muted small">Keep it chill: no private or confidential info, please.</p>
    </form>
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
