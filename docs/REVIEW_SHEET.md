# Show every review on the website (setup, about 5 minutes)

Reviews are saved in a Google Sheet. The website reads them from there, so they stay even when the server restarts, and new reviews show up on the live site within about a minute.

## Step 1: Make the Sheet and paste the code
1. Go to **https://sheets.new**. A new blank sheet opens.
2. Top menu: **Extensions → Apps Script**. A code editor opens.
3. Select all the text in the editor, delete it, and paste this:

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

function doGet(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const rows = sheet.getDataRange().getValues().slice(1).map(function (r) {
    return { received_at: String(r[0]), name: String(r[1]), role: String(r[2]),
             rating: Number(r[3]), worked: String(r[4]), confused: String(r[5]), other: String(r[6]) };
  });
  return ContentService.createTextOutput(JSON.stringify({ reviews: rows }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

4. Click the **Save** icon (or Ctrl+S).

## Step 2: Publish it
1. Click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set **Execute as** to **Me**.
4. Set **Who has access** to **Anyone**.
5. Click **Deploy**. Click **Authorize access**, choose your Google account, and click **Allow**.
6. Copy the **Web app URL** it shows (it starts with `https://script.google.com/`).

## Step 3: Tell Render
1. Open **dashboard.render.com → clearbrief-api → Environment**.
2. Add these two variables:
   - `REVIEW_SHEET_URL` = the Web app URL from Step 2
   - `FEEDBACK_TOKEN` = a private word only you know, for example `briefready2026`
3. Click **Save Changes**. Wait about a minute for Render to restart.

## Already did the earlier version of this?
Paste the new code in Step 1, then click **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**. The web app address stays the same, so Render does not need changing.

## Check it works
- Open https://clear-brief-ai.vercel.app/ and scroll to **What people say**. Reviews appear there.
- Leave a test review. It shows up on the site within about a minute.
