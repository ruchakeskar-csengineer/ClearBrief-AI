import io

import pytest
from docx import Document

from app.files import FileError, extract_text


def test_plain_text_file_is_read_with_clean_line_endings():
    text = extract_text("brief.txt", b"Build a site.\r\nDeadline is 1 Jan 2027.")
    assert text == "Build a site.\nDeadline is 1 Jan 2027."


def test_word_file_text_is_read():
    doc = Document()
    doc.add_paragraph("We need 3 pages.")
    buf = io.BytesIO()
    doc.save(buf)
    assert "We need 3 pages." in extract_text("brief.docx", buf.getvalue())


def test_unsupported_file_type_is_rejected():
    with pytest.raises(FileError):
        extract_text("photo.png", b"not text")


def test_empty_file_is_rejected():
    with pytest.raises(FileError):
        extract_text("empty.txt", b"   \n  ")


def test_oversized_file_is_rejected():
    with pytest.raises(FileError):
        extract_text("big.txt", b"a" * (5 * 1024 * 1024 + 1))
