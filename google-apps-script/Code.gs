/**
 * Google Apps Script – Email sender for Combined Maths
 *
 * 1. Go to https://script.google.com -> New project -> paste this file.
 * 2. Change SECRET below (use the same value in server/.env -> APPS_SCRIPT_SECRET).
 * 3. Deploy -> New deployment -> type: Web app
 *      Execute as: Me
 *      Who has access: Anyone
 * 4. Authorize the permissions, copy the Web app URL into server/.env -> APPS_SCRIPT_URL
 *
 * (Free Gmail accounts can send ~100 emails/day, Workspace ~1500/day.)
 */
const SECRET = 'CHANGE_THIS_SECRET';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) return out({ ok: false, error: 'unauthorized' });
    if (!d.to || !d.subject || !d.html) return out({ ok: false, error: 'missing fields' });
    MailApp.sendEmail({
      to: d.to,
      subject: d.subject,
      htmlBody: d.html,
      name: d.senderName || 'Combined Maths',
    });
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function doGet() {
  return out({ ok: true, message: 'Combined Maths mail service is running' });
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
