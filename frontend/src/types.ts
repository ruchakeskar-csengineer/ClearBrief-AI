export type Status = "confirmed" | "unclear" | "missing";

export interface Item {
  category: string;
  status: "confirmed" | "unclear";
  text: string;
  quote: string | null;
}

export interface VagueTerm {
  term: string;
  note: string;
}

export interface ReviewResult {
  original: string;
  items: Item[];
  vague_terms: VagueTerm[];
  open_decisions: string[];
  checklist: string[];
  questions: string[];
  extraction_source: "llm" | "rules";
  dropped_items: number;
}
