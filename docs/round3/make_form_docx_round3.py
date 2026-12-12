from docx import Document
from docx.shared import Pt

doc = Document()
doc.styles["Normal"].font.name = "Calibri"
doc.styles["Normal"].font.size = Pt(11)
doc.add_heading("BriefReady: Round 3 form answers", level=0)
doc.add_paragraph("Copy each block into the matching field.")

def field(title, value, note=None):
    doc.add_heading(title, level=2)
    for line in value.split("\n"):
        doc.add_paragraph(line)
    if note:
        p = doc.add_paragraph()
        r = p.add_run(note)
        r.italic = True

def bullets(title, lines, note=None):
    doc.add_heading(title, level=2)
    for line in lines:
        doc.add_paragraph(line, style="List Bullet")
    if note:
        p = doc.add_paragraph()
        r = p.add_run(note)
        r.italic = True

field("Hackathon name", "CodeCrafters India")
field("Team Name", "purnashishhacks1608")
field("Team Leader: Full Name", "Purnashish Atroliya")
field("Team Leader: Email Address", "[to fill in]")
field("Team Member Names", "Purnashish Atroliya\nRucha Keskar\nMinakshee Yadav\nSneha Chaturvedi")
field("Link to the functioning project", "https://clear-brief-ai.vercel.app/")
field("Source-code repository", "https://github.com/ruchakeskar-csengineer/ClearBrief-AI")
field("Google Drive link to your updated project PDF", "[to fill in]")

bullets("The list of features you completed", [
 "Save a brief on this device, with consent first; reopen and delete saved briefs (Round 3)",
 "Download the brief as a Word-readable .doc file, or open a print view and save it as PDF (Round 3)",
 "Copy a client link: the client opens it, answers the questions and copies the answers back to the team (Round 3)",
 "Missing-decision questions for payment, hosting and admin, added when the request mentions the topic and does not settle it (Round 3)",
 "Paste one request, or add several inputs (client email, WhatsApp chat, call notes, team notes), each with a type label",
 "Upload a file (.txt, .md, .csv, .eml, .json, .pdf, .docx, up to 5 MB) into any input",
 "Paste a whole document of up to 30,000 characters, with a live counter",
 "Split each sentence into requirement pieces; each piece is labelled Confirmed",
 "Each vague word (such as \"modern\", \"ASAP\" or \"quick\") is its own Unclear item, with an explanation",
 "Four missing-decision checks: deadline, scope, content owner and definition of done",
 "Every Confirmed and Unclear point shows its exact quote from the original and the input it came from",
 "Quotes are checked word for word; any point whose quote is not found is removed",
 "Three columns (Confirmed, Unclear, Missing) with the original text and vague words highlighted",
 "Editable brief, with unknowns marked \"To be confirmed\"",
 "Checklist built only from Confirmed items",
 "Ranked client questions, with each vague word asked about once",
 "Copy the full brief, checklist or questions; download the brief as a .txt file",
 "Email the client questions with one click",
 "Three named samples to try",
 "Try an example button, to load a sample request in one click",
 "Download the checklist as a .txt file",
 "A separate How it works page (/#how), explaining the product step by step for beginners and for technical readers",
 "Review form on the site: rating, role and comments, kept in a Google Sheet",
 "Team replies: the team replies to each review, and the reply shows under the review on the site",
 "Three themes (Neon retro, Dreamy pastel, Cottagecore), remembered on the device",
 "Works at phone and laptop widths",
])

field("Technology and implementation details",
"""Frontend: React 18 and TypeScript, built with Vite, deployed on Vercel. Backend: Python 3.11 with FastAPI, Pydantic and Uvicorn, deployed on Render. Files are read with pypdf (PDF) and python-docx (Word). Tests use pytest (52 automated tests) and a 25-request evaluation set with expected results. Reviews are kept in a Google Sheet through a Google Apps Script web app. A review is saved only once the sheet confirms it.

Architecture: the browser calls the endpoints below. POST /review takes the text and returns the checked brief. POST /extract-file turns an uploaded file into text. POST /feedback saves a review. GET /public-reviews shows reviews and team replies on the site. POST /reviews/reply saves a team reply to one review, behind a private team token. GET /health and GET / show the server status. The backend has four parts: files.py reads uploads; extractor.py splits the request into requirement pieces using rules by default, or an AI model (Anthropic Claude API) when a key is set; checker.py runs the quote check, vague-word and missing-decision checks, checklist and questions; models.py defines the response shapes.

Main decisions: rules first, so the product works without an API key and gives the same result each time. Every item from any extractor must have a quote that appears word for word in the original, or it is removed. Missing decisions are reported, never guessed. Several inputs are joined into one text, so the same checks run on all of them. The page warms up the free backend on load, and uploads are read only up to the 5 MB limit.

Harder parts: splitting sentences into requirement pieces so one vague word does not mark a whole sentence as unclear; the quote check that works whichever extractor runs; and reading text from PDF and Word files safely.""")

bullets("What changed from your original proposal, and why", [
 "Round 1 planned three screens; Round 2 uses one page with the same three columns and the editable brief below them.",
 "Round 1 planned AI extraction as the main path; Round 2 uses rules by default, so the product works without an API key and gives repeatable results. The AI path is built and switches on with a key.",
 "Added since Round 1: several inputs, file upload, whole-document input, source labels, the email link for client questions, the review form, and the three themes.",
 "Round 1 planned 15 to 20 test requests; the product now has 25 test requests, 52 automated tests and 14 tester reviews.",
 "Round 3 adds saved briefs, Word and print export, a client link, and payment, hosting and admin questions.",
 "The product name is BriefReady, as in Round 1.",
])

bullets("What does NOT work yet", [
 "The AI extraction path is built, but it has not been tested with a live API key, so its accuracy is unknown.",
 "The app checks that quotes match word for word, but not that its reading of their meaning is right.",
 "Rule-based extraction works sentence by sentence and can miss unusual wording.",
 "Scanned PDFs have no readable text, so users have to paste the text instead.",
 "Saved briefs live only in the browser that saved them. They are not synced across devices, and clearing site data removes them.",
 "Reviews are kept in a Google Sheet. The server keeps only a temporary copy, which can reset.",
 "The free backend sleeps when idle, so the first review can take up to about a minute.",
 "No formal accessibility audit has been done yet.",
])

bullets("Product roadmap and future plan", [
 "Next: run the AI path with a live key on at least 50 requests and report quote accuracy (the open Round 3 promise).",
 "Next: test with real client requests and add them to the test set.",
 "Next: check that each quote matches the meaning of its point, not only its words.",
 "Future: semantic AI, to match requirements worded differently (for example \"fast\" and \"loads in 2 seconds\") by meaning, with each match still checked against the original text.",
 "Future: RAG (retrieval-augmented generation), to ask questions about an uploaded document, searching its text first so answers quote the right passage.",
 "Future: accounts and synced saved briefs, so a team can track a client's requirements across devices.",
 "Future: a formal accessibility audit and fixes.",
])

bullets("User testing", [
 "14 testers rated the app: 10 students, 2 developers, 1 freelancer and student, and 1 with no role given.",
 "Average rating: 4.6 out of 5. Testers liked the vague-word highlighting, the quote-checked brief and the clear layout.",
 "Requests from testers that we acted on: a How it works page with where-to-start steps, an example button, a checklist download, more vague words (\"premium\" and \"flexible\"), and team replies to reviews.",
 "Requests noted for Round 3: more interactive features, more customisation, faster loading, a dropdown or tabs for the three result columns (phones now have tabs), and more accurate results with an AI model.",
 "Still to do: test with real client requests (the target is at least 10).",
])

doc.add_heading("Your Three Improvements for Round 3", level=1)
field("Improvement 1: Save and reopen briefs",
"Users can keep a brief, come back to it later, and delete it at any time. The app asks for consent before saving anything. Teams can keep track of a client's requirements over time.",
"Done. Saved briefs are kept in the browser of the person who saves them, not on the server.")
field("Improvement 2: Export and share",
"Export the brief as a PDF or Word file, and create a shareable client link. The client opens the link, answers the questions, and sends the answers back to the team, so the brief is confirmed by the client, not guessed.",
"Done. Word (.doc), print to PDF, and the client link are in the product. Nothing is stored on the server for the client link.")
field("Improvement 3: Deeper requirement checks",
"Add missing-decision questions for payment, hosting, admin features and other common decisions, depending on the request. Verify the AI extraction path with a live key on at least 50 requests, and report quote accuracy against the rules.",
"Partly done. Payment, hosting and admin questions are built and tested offline (52 automated tests; 25 of 25 eval requests). The live AI-key check on at least 50 requests is NOT done yet.")

doc.add_heading("Final Confirmation (for the team to tick, not pre-ticked)", level=1)
for line in [
 "I opened every link above in a private window and all of them worked",
 "The source-code repository is PUBLIC",
 "The Drive link to the updated PDF is set to \"Anyone with the link\" as Viewer",
 "The features I listed are finished and working in the live product",
 "Only the team leader has submitted this form, once, for our whole team",
]:
    doc.add_paragraph("☐ " + line)
field("Declaration", "Only the team agrees this is true. The team ticks it, not this document.")

doc.save("/home/claude/outputs/BriefReady_Round3_Form_Answers.docx")
print("saved")
