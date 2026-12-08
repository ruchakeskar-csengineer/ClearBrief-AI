# Keep every review in a Google Sheet (one-time setup, about 5 minutes)

Each review is copied to a Google Sheet, so it is kept even when the server resets.

## 1. Create the sheet
1. Go to https://sheets.new and name the sheet **BriefReady reviews**.
2. Click **Extensions → Apps Script**.
3. Delete the code in the editor and paste this:

```javascript
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["received_at", "name", "role", "rating", "worked", "confused", "other"]);
  }
  const r = JSON.parse(e.postData.contents);
  sheet.appendRow([r.received_at, r.name, r.role, r.rating, r.worked, r.confused, r.other]);
  return ContentService.createTextOutput(JSON.stringify({ status: "saved" }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

4. Click **Deploy → New deployment**. Choose type **Web app**.
5. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy** and allow access.
6. Copy the **Web app URL**. Keep it private, since anyone with it can add rows.

## 2. Add it to Render (once)
In Render, open **clearbrief-api → Environment**, add:
- `REVIEW_SHEET_URL` = the Web app URL from step 6
- `FEEDBACK_TOKEN` = a private word, used to open the reviews page on the site

Save. Render redeploys in about a minute.

## 3. Check it
Leave a test review on the site. A new row should appear in the sheet within a few seconds.
