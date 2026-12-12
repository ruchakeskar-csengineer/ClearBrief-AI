// Saved briefs are kept only in this browser (localStorage). Nothing is sent to the server.
// Every read and write is wrapped, so the app still works if storage is blocked or full.

export type SavedBrief = {
  id: string;
  savedAt: string;
  title: string;
  text: string;
};

const LIST_KEY = "briefready-saved-briefs";
const CONSENT_KEY = "briefready-save-consent";

export function hasSaveConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === "yes";
  } catch {
    return false;
  }
}

export function giveSaveConsent(): void {
  try {
    localStorage.setItem(CONSENT_KEY, "yes");
  } catch {
    // Storage is blocked. The brief can still be copied or downloaded.
  }
}

export function loadSavedBriefs(): SavedBrief[] {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeSavedBriefs(list: SavedBrief[]): boolean {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** Returns the new list, or null if this browser would not store it. */
export function addSavedBrief(title: string, text: string): SavedBrief[] | null {
  const item: SavedBrief = {
    id: String(Date.now()),
    savedAt: new Date().toISOString(),
    title: title.trim().slice(0, 80) || "Untitled brief",
    text,
  };
  const next = [item, ...loadSavedBriefs()];
  return writeSavedBriefs(next) ? next : null;
}

export function deleteSavedBrief(id: string): SavedBrief[] {
  const next = loadSavedBriefs().filter((b) => b.id !== id);
  writeSavedBriefs(next);
  return next;
}
