// Export and sharing helpers. Everything runs in the browser. Nothing is sent to our server.

export type ClientPayload = { title: string; questions: string[] };

const MAX_QUESTIONS = 12;
const MAX_QUESTION_LENGTH = 200;

/** Turns the ranked questions text ("1. ...") into a plain list. */
export function questionsFromText(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*\d+\.\s*/, "").trim())
    .filter((q) => q.length > 0)
    .slice(0, MAX_QUESTIONS)
    .map((q) => q.slice(0, MAX_QUESTION_LENGTH));
}

function toUrlSafe(text: string): string {
  return encodeURIComponent(
    btoa(encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))))
  );
}

function fromUrlSafe(encoded: string): string {
  const b64 = decodeURIComponent(encoded);
  return decodeURIComponent(
    atob(b64)
      .split("")
      .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
      .join("")
  );
}

export function encodeClientPayload(payload: ClientPayload): string {
  return toUrlSafe(JSON.stringify(payload));
}

/** Returns null if the link is damaged or was not made by BriefReady. */
export function decodeClientPayload(encoded: string): ClientPayload | null {
  try {
    const data = JSON.parse(fromUrlSafe(encoded));
    if (!data || typeof data.title !== "string" || !Array.isArray(data.questions)) return null;
    const questions = data.questions
      .filter((q: unknown): q is string => typeof q === "string")
      .slice(0, MAX_QUESTIONS);
    return { title: data.title.slice(0, 120), questions };
  } catch {
    return null;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function briefHtml(title: string, text: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4;margin:24px;color:#111}
h1{font-size:18pt;margin:0 0 12px}pre{white-space:pre-wrap;font-family:inherit;margin:0}</style></head>
<body><h1>${escapeHtml(title)}</h1><pre>${escapeHtml(text)}</pre></body></html>`;
}

function downloadBlob(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** A Word-readable file. Word opens this HTML form of a document directly. */
export function downloadWord(title: string, text: string) {
  downloadBlob("briefready-brief.doc", briefHtml(title, text), "application/msword");
}

/** Opens the brief in a print view, where the user can choose "Save as PDF". Returns false if the browser blocked it. */
export function printBrief(title: string, text: string): boolean {
  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.open();
  win.document.write(briefHtml(title, text));
  win.document.close();
  win.focus();
  win.print();
  return true;
}

export function clientLink(payload: ClientPayload): string {
  return `${window.location.origin}${window.location.pathname}#client=${encodeClientPayload(payload)}`;
}
