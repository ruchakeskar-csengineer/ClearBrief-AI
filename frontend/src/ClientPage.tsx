import { useState } from "react";
import { decodeClientPayload } from "./exportBrief";

/** The page a client sees at #client=... . Answers stay in the browser; the client copies them back to the team. */
export default function ClientPage({ encoded }: { encoded: string }) {
  const payload = decodeClientPayload(encoded);
  const [answers, setAnswers] = useState<string[]>(() => (payload ? payload.questions.map(() => "") : []));
  const [note, setNote] = useState<string | null>(null);

  if (!payload || payload.questions.length === 0) {
    return (
      <div className="page">
        <main className="wrap admin">
          <section className="card">
            <h2>This link could not be opened</h2>
            <p>Ask the project team to send the link again.</p>
            <p><a href="#">Back to BriefReady</a></p>
          </section>
        </main>
      </div>
    );
  }

  async function copyAnswers() {
    const body = payload!.questions
      .map((q, i) => `${i + 1}. ${q}\nAnswer: ${answers[i].trim() || "(no answer)"}`)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(`Answers for: ${payload!.title}\n\n${body}`);
      setNote("Answers copied. Paste them into an email or message to the project team.");
    } catch {
      setNote("Could not copy automatically. Select the answers and copy them yourself.");
    }
  }

  return (
    <div className="page">
      <main className="wrap admin">
        <p className="jump"><a href="#">← Back to BriefReady</a></p>
        <section className="card">
          <h2>Questions from the project team</h2>
          <p className="muted">{payload.title}</p>
          <p>Please answer each question. Your answers stay in this page until you copy them. Then send them back to the team.</p>
          {payload.questions.map((q, i) => (
            <div className="client-q" key={i}>
              <label htmlFor={`client-q-${i}`}><b>{i + 1}. {q}</b></label>
              <textarea
                id={`client-q-${i}`}
                rows={2}
                maxLength={1000}
                value={answers[i]}
                onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))}
              />
            </div>
          ))}
          <div className="row copy-row">
            <button className="primary" onClick={copyAnswers}>Copy my answers</button>
          </div>
          {note && <p className="muted small" role="status">{note}</p>}
        </section>
      </main>
    </div>
  );
}
