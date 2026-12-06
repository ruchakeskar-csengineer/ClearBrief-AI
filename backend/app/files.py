"""Turns uploaded files into plain text. Supports .txt, .md, .csv, .eml, .json, .pdf and .docx."""
import io
from pathlib import Path

MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
TEXT_TYPES = {".txt", ".md", ".csv", ".eml", ".json"}
SUPPORTED = TEXT_TYPES | {".pdf", ".docx"}


class FileError(ValueError):
    """A file could not be read. The message is shown to the user as it is."""


def extract_text(filename: str, data: bytes) -> str:
    suffix = Path(filename or "").suffix.lower()
    if suffix not in SUPPORTED:
        raise FileError(f"This file type is not supported. Use one of: {', '.join(sorted(SUPPORTED))}.")
    if len(data) > MAX_FILE_BYTES:
        raise FileError("This file is larger than 5 MB. Upload a smaller file, or paste the text instead.")

    if suffix in TEXT_TYPES:
        text = data.decode("utf-8-sig", errors="replace")
    elif suffix == ".pdf":
        text = _pdf_text(data)
    else:
        text = _docx_text(data)

    text = text.replace("\r\n", "\n").strip()
    if not text:
        raise FileError("No readable text was found in this file. If it is a scanned PDF, paste the text instead.")
    return text


def _pdf_text(data: bytes) -> str:
    from pypdf import PdfReader

    try:
        reader = PdfReader(io.BytesIO(data))
        return "\n\n".join((page.extract_text() or "") for page in reader.pages)
    except Exception as exc:  # a damaged or protected PDF
        raise FileError("This PDF could not be read. Try pasting its text instead.") from exc


def _docx_text(data: bytes) -> str:
    from docx import Document

    try:
        doc = Document(io.BytesIO(data))
        parts = [p.text for p in doc.paragraphs]
        for table in doc.tables:
            for row in table.rows:
                parts.append(" | ".join(cell.text for cell in row.cells))
        return "\n".join(parts)
    except Exception as exc:
        raise FileError("This Word file could not be read. Try pasting its text instead.") from exc
