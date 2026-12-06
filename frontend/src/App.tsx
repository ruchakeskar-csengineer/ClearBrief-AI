import { useEffect, useMemo, useState } from "react";
import { reviewRequest } from "./api";
import { downloadText } from "./download";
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
  const vagueList = useMemo(() => result?.vague_terms.map((v) => v.term) ?? [],