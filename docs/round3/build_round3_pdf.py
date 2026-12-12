from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, ListFlowable, ListItem, PageBreak

OUT = "/home/claude/outputs/BriefReady_Round3_Submission.pdf"
ss = getSampleStyleSheet()
H1 = ParagraphStyle("H1", parent=ss["Title"], fontSize=22, leading=26, textColor=colors.HexColor("#3b0a5e"), spaceAfter=6)
H2 = ParagraphStyle("H2", parent=ss["Heading2"], fontSize=13, leading=16, textColor=colors.HexColor("#9d2a7a"), spaceBefore=8, spaceAfter=4)
H3 = ParagraphStyle("H3", parent=ss["Heading3"], fontSize=11, leading=14, textColor=colors.HexColor("#2a2a2a"), spaceBefore=6, spaceAfter=3)
B = ParagraphStyle("B", parent=ss["BodyText"], fontSize=9.4, leading=12.6, spaceAfter=3)
SMALL = ParagraphStyle("S", parent=B, fontSize=8.5, leading=11, textColor=colors.HexColor("#555555"))
PH = ParagraphStyle("PH", parent=B, textColor=colors.HexColor("#b00020"))

def p(t, st=B): return Paragraph(t, st)
def bullets(items, st=B):
    return ListFlowable([ListItem(p(i, st), leftIndent=12) for i in items], bulletType="bullet", start="•", leftIndent=12)
def table(rows, widths):
    t = Table([[p(c, SMALL if r else B) for c in row] for r, row in enumerate(rows)], colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1e6fb")),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#c9b6e4")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
    ]))
    return t


story = []
story += [p("BriefReady", H1),
          p("<b>Round 3 submission: The Build</b><br/>CodeCrafters India 2026 · Final round", B),
          Spacer(1, 6)]

story += [p("1. Links", H2),
          table([["What", "Link"],
                 ["Working project (no sign-in)", "https://clear-brief-ai.vercel.app/"],
                 ["Source code (public)", "https://github.com/ruchakeskar-csengineer/ClearBrief-AI"],
                 ["Backend health check (open a few minutes before judging)", "https://clearbrief-api.onrender.com/health"]],
                [70 * mm, 100 * mm]),
          Spacer(1, 3),
          p("<b>Try it in 60 seconds:</b> open the working project, click <i>Try an example</i>, then <i>Review request</i>. Click any item to see its exact quote. Then save the brief, download it as Word, or copy a client link and open it in a private window to answer the questions.")]

story += [p("2. The three Round 3 improvements", H2),
          table([["Promised improvement", "Status"],
                 ["1. Keep, reopen and delete a brief; consent before saving; keep track of a client's requirements over time",
                  "Done. Consent is asked before anything is saved. Saved briefs can be reopened and deleted, and are kept in the browser of the person who saves them. They are not synced across devices."],
                 ["2. Export as PDF or Word; shareable client link where the client answers the questions",
                  "Done. Download as Word (.doc); Print or save as PDF; Copy client link. The client answers in the browser and copies the answers back to the team. Nothing is stored on the server."],
                 ["3. Missing-decision questions for payment, hosting, admin and other common decisions; verify the AI path with a live key on at least 50 requests",
                  "Partly done. Payment, hosting and admin questions are added when the request mentions the topic and does not settle it (tested: 52 automated tests, 25 of 25 eval requests). <b>The live AI-key check on 50 or more requests is not yet done</b>; it needs a live key from the team."]],
                [75 * mm, 95 * mm]),
          ]

story += [p("3. Completed features", H2),
          bullets([
            "One request, or several inputs (client email, WhatsApp chat, call notes, team notes), each with a type label.",
            "File upload (.txt, .md, .csv, .eml, .json, .pdf, .docx; up to 5 MB) and whole-document input (up to 30,000 characters).",
            "Three columns: Confirmed, Unclear and Missing. Each point shows its exact quote from the original and the input it came from. A quote that cannot be found word for word is removed.",
            "Vague-word detection with an explanation for each word, and missing-decision questions for deadline, scope, content owner, definition of done, and (when the request mentions them) payment, hosting and admin.",
            "Editable brief, a checklist built from confirmed items only, and ranked client questions. Copy, download (.txt, Word) and print-to-PDF options.",
            "Saved briefs in this browser, with consent, reopen and delete.",
            "Client link: the client answers the questions in the browser and copies the answers back.",
            "Try an example, a How it works page (/#how), team replies under reviews, and three themes.",
            "Works on phone and laptop widths; the Confirmed, Unclear and Missing sections switch as tabs on narrow screens.",
            "Optional AI extraction, used only when a key is set, with the same quote check.",
          ])]

story += [p("4. Architecture and implementation summary", H2),
          p("A React and TypeScript single-page frontend (Vite) calls a FastAPI backend in Python. The backend has four parts: <b>files.py</b> reads text from uploaded files; <b>extractor.py</b> splits the text into items (rules by default, or an AI model if a key is set); <b>checker.py</b> runs the quote check, vague-word detection, missing-decision checks, checklist and questions; <b>models.py</b> defines the data the API returns. Reviews are kept in a Google Sheet through a small Apps Script web app. The frontend adds three modules for Round 3: <b>savedBriefs.ts</b> (consent and saved briefs in the browser), <b>exportBrief.ts</b> (Word, print view and client-link encoding) and <b>ClientPage.tsx</b> (the page a client opens). No database is used. A client link carries its questions inside the link, so the server stores nothing for it."),
          bullets([
            "<b>Rules first, AI optional.</b> The product works without an API key, and its results are repeatable.",
            "<b>Quote check on every item.</b> Whatever extractor runs, each quote must match the original.",
            "<b>Missing decisions are checked, not guessed.</b> A decision the text does not mention is listed as missing.",
          ])]

story += [p("5. Testing details", H2),
          table([["Check", "Result"],
                 ["Automated tests (backend, pytest)", "52 pass: checks, file reading, API routes, saving reviews, team replies, and the new payment, hosting and admin checks"],
                 ["Evaluation set (25 requests, offline)", "Quote check 121 of 121 items; vague words 25 of 25; missing decisions 25 of 25"],
                 ["Client-link round trip (local test)", "Accents, symbols and emoji survive the round trip; a damaged link shows a friendly message instead of breaking the page"],
                 ["Frontend build and type check", "Passes (TypeScript and Vite build)"],
                 ["Live AI path on 50 or more requests", "<b>Not yet done.</b> Needs a live key from the team"],
                 ["Browser checks on phone and laptop", "Round 2 checks passed at 390 px and 1280 px. Round 3 screens to be checked in a browser before submission"]],
                [62 * mm, 108 * mm])]
story += [p("Honest caveat: the rules were tuned on the same 25 requests, so these numbers show the rules work on this set, not on new requests. Real client requests are the next test.", SMALL)]

story += [p("6. Changes from the Round 1 plan", H2),
          bullets([
            "<b>Screens:</b> Round 1 planned three screens. The product uses one page with the same three columns and the editable brief below them.",
            "<b>Extraction:</b> Round 1 planned AI as the main path. The product uses rules by default, so it works without a key. The AI path is built and switches on with a key; it is not yet tested with a live key.",
            "<b>Outputs:</b> Round 1 planned a checklist and questions. Round 3 adds saved briefs, Word and print export, and a client link.",
            "<b>Storage:</b> Round 1 planned a Drive-based workflow. Reviews are kept in a Google Sheet, and briefs are kept only in the browser that saves them.",
          ])]

story += [p("7. Product roadmap and future plan", H2),
          table([["When", "Next step", "Why"],
                 ["Before submission", "Run the AI path with a live key on at least 50 requests and report quote-check accuracy", "Closes the one open Round 3 promise"],
                 ["Next", "Test with real client requests and add them to the test set", "The current numbers come from requests the team wrote"],
                 ["Next", "Check that the meaning of each quote matches the point, not only its words", "Known limit: the check confirms the words, not the meaning"],
                 ["Future", "Semantic AI: match requirements that are worded differently (for example \"fast\" and \"loads in 2 seconds\") using meaning, not only word matching", "Not built in this round. Each match must still be checked against the original text"],
                 ["Future", "RAG (retrieval-augmented generation): ask questions about an uploaded document, searching its text first so answers quote the right passage", "Not built in this round. It needs careful quote checks on the retrieved text first"],
                 ["Future", "Accounts and synced saved briefs, so a team can track a client's requirements across devices", "Needs sign-in and a secure store; kept out of this round"],
                 ["Future", "Formal accessibility audit and fixes", "No audit has been done yet"]],
                [30 * mm, 90 * mm, 50 * mm]),
          ]

story += [p("8. Known limits", H2),
          bullets([
            "The rule-based extractor works sentence by sentence and can miss unusual wording.",
            "The quote check confirms words, not meaning.",
            "Scanned PDFs have no readable text, so the user is asked to paste the text.",
            "The AI path has not been tested with a live key.",
            "Saved briefs live only in the browser that saved them. Clearing site data removes them.",
            "Free hosting can sleep, so the first request can take up to about a minute.",
          ])]

story += [p("9. Team and contributions", H2),
          p("Each member confirms their own line for Round 3. Judges may ask any member to explain or demonstrate their part. <b>The lines below are carried over from Round 2 and have not yet been re-confirmed for Round 3.</b>"),
          table([["Member", "Role", "Contribution"],
                 ["Purnashish Atroliya", "Team Leader and Project Coordinator",
                  "Reviewed the BriefReady page and its sample output against the problem statement. Gave feedback on the concept, UI structure, multiple inputs, quote checking, vague-word detection and the editable brief; on requirement classification and atomic extraction; vague-word explanations; missing decisions; evidence of quotes versus meaning; UI and output wording; testing; and documentation."],
                 ["Rucha Keskar", "Backend and AI Developer",
                  "The review API and its routes; the review form and its saving; the theme picker; the speed changes; the rule-based extractor; the quote check; vague-word and missing-decision checks (including payment, hosting and admin); the checklist and questions; the AI extraction path; the test set and automated tests; the evaluation script; the saved-briefs, export and client-link features; the GitHub repository set-up."],
                 ["Minakshee Yadav", "Frontend Developer",
                  "Tested the deployed website on mobile and laptop devices; tested all three sample requests and an additional custom request; verified file upload for TXT, MD, DOCX and PDF; tested the Download Brief and Email Questions to Client features; reviewed the frontend UI/UX, readability and overall user experience; checked mobile responsiveness and keyboard accessibility; documented bugs, usability issues and suggestions."]],
                [36 * mm, 42 * mm, 92 * mm])]

def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#666666"))
    canvas.drawString(20 * mm, 10 * mm, "BriefReady · Round 3 submission")
    canvas.drawRightString(190 * mm, 10 * mm, f"Page {doc.page}")
    canvas.restoreState()

doc = SimpleDocTemplate(OUT, pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=18 * mm,
                        title="BriefReady: Round 3 Submission", author="BriefReady team")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print("built", OUT)
