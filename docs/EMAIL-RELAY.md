# Real emails through your own Gmail, at no cost

Render's free service may not use the email ports, so WSM Pro cannot talk to Gmail directly. This small script runs in a Google account of yours and sends each email for it.

- Limit: Google allows about 100 recipients a day for a free account
- The script can only send email and keep one encrypted note for the staging site. It cannot read your mailbox
- Every request must carry the right signature and be less than 5 minutes old. The same message is never sent twice. Links may lead only to the addresses in SITES

## Steps

1. In https://script.google.com, open the project. Delete what is there, paste the script below and press Save
2. Project Settings, **Script Properties of this same project**, Add script property. Property: WSM_HMAC_SECRET. Value: a random text of 40 or more letters and numbers. Each project has its own properties, so a secret saved in another project does not count
3. Deploy, New deployment, type "Web app". Execute as: Me. Who has access: Anyone. Press Deploy and allow it to send email. For a later change: Deploy, Manage deployments, the pencil, New version, so that the address stays the same
4. In Render, Environment: WSM_HMAC_SECRET with the same text, and MAIL_RELAY_URL with the address that ends in /exec. Never send the secret to anybody

MAIL_RELAY_SECRET is the older name of WSM_HMAC_SECRET and still works.

For another website, add its address to SITES, without https://.

To stop it: Deploy, Manage deployments, Archive.

## The script

```javascript
// WSM PRO email script, version 5. It sends emails that carry the right signature, and keeps one encrypted note for the staging site. It cannot read the mailbox.
// Script property: WSM_HMAC_SECRET, the same value as in Render.
var SITES = ["wsm-pro-staging.onrender.com"]; // Links in emails may lead only to these addresses.
var TYPES = ["verification", "password_reset", "invitation", "notice", "test"];
var SENDER = "WSM PRO";

function doPost(e) {
  var answer = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  var no = function (error) { return answer({ ok: false, error: error }); };
  try {
    if (!e || !e.postData || !e.postData.contents) return no("missing_request");
    var secret = PropertiesService.getScriptProperties().getProperty("WSM_HMAC_SECRET");
    if (!secret || secret.length < 32) return no("server_configuration");
    var q = JSON.parse(e.postData.contents);
    if (!q.body || !q.sign) return no("invalid_request");
    var want = Utilities.computeHmacSha256Signature(q.body, secret, Utilities.Charset.UTF_8)
      .map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
    if (!same(String(q.sign), want)) return no("bad_signature");
    var m = JSON.parse(q.body);
    if (!m.at || Math.abs(Date.now() - Number(m.at)) > 300000) return no("expired_request");
    if (!/^[a-zA-Z0-9_-]{12,100}$/.test(String(m.id))) return no("invalid_message_id");
    if (m.type === "keep" || m.type === "kept") return answer(note(m));
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(String(m.to))) return no("invalid_email");
    if (TYPES.indexOf(m.type) < 0) return no("invalid_email_type");
    if (!m.subject || !m.text) return no("missing_email_content");
    // Google's script service has no URL command, so links are read from the text itself.
    var links = (String(m.text) + " " + String(m.html || "")).match(/[a-z][a-z0-9+.-]*:\/\/[^\s"'<>]*/gi) || [];
    for (var i = 0; i < links.length; i++) {
      var site = /^https:\/\/([a-z0-9.-]+)(?:[\/?#]|$)/i.exec(links[i]);
      if (!site || SITES.indexOf(site[1].toLowerCase()) < 0) return no("unapproved_link");
    }
    if ((m.type === "verification" || m.type === "password_reset") && !links.length) return no("invalid_link");
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var cache = CacheService.getScriptCache(), key = "sent-" + m.id;
      if (cache.get(key)) return answer({ ok: true, repeated: true });
      if (MailApp.getRemainingDailyQuota() < 1) return no("daily_limit");
      var mail = { to: String(m.to), subject: String(m.subject).slice(0, 200), body: String(m.text).slice(0, 20000), name: SENDER }; // No other reply address: a second Gmail address here is a known sign of spam.
      if (m.html) mail.htmlBody = String(m.html).slice(0, 30000);
      if (m.html && m.logo) mail.inlineImages = { wsmlogo: Utilities.newBlob(Utilities.base64Decode(String(m.logo).slice(0, 80000)), "image/png", "wsm-pro.png") };
      MailApp.sendEmail(mail);
      cache.put(key, "1", 21600);
      return answer({ ok: true });
    } finally { lock.releaseLock(); }
  } catch (x) { return no("delivery_failed"); }
}

// One note, encrypted by the staging site before it comes here. It is cut into pieces, because Google allows 9 KB for each.
function note(m) {
  var box = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var n = Number(box.getProperty("note-count") || 0), i;
    if (m.type === "kept") { var t = ""; for (i = 0; i < n; i++) t += box.getProperty("note-" + i) || ""; return { ok: true, data: t }; }
    var data = String(m.data || ""); if (!/^[A-Za-z0-9+\/=]{20,340000}$/.test(data)) return { ok: false, error: "invalid_note" };
    var parts = data.match(/.{1,8500}/g), all = { "note-count": String(parts.length) };
    for (i = 0; i < parts.length; i++) all["note-" + i] = parts[i];
    box.setProperties(all);
    for (i = parts.length; i < n; i++) box.deleteProperty("note-" + i);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function same(a, b) {
  if (a.length !== b.length) return false;
  for (var i = 0, d = 0; i < b.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
```

## Checked with a real mailbox, 1 January 2027, staging 0.24.6

Registration email arrived and its link opened the account. Sign-in before that was refused. A second confirmation email arrived and the earlier link stopped working. The password email arrived, the new password works and the old one does not. A used link was refused. The script refused a request without a valid signature. Still open with a real mailbox: a link older than one hour.

## Checked on 2 January 2027, script version 4

Two independent Gmail inboxes, staging 0.26.0 to 0.26.3: registration, confirmation, new password, used link, link older than one hour. Each account is opened by its own link only. The logo shows in Gmail on a computer.

**Spam.** In the owner's own inbox the emails arrive in the Inbox, because the account writes to itself. In the second, independent inbox all of them went to Spam, also a plain greeting without a link. So this way of sending is good for tests, and not for customers.

What a private Gmail account cannot give: an own sender address, SPF, DKIM and DMARC for an own domain, a good reputation for many unknown recipients, reports about refused emails. Google also limits a free account to about 100 recipients a day. An own domain with an email service gives all of this. The program is ready for one: RESEND_API_KEY and MAIL_FROM for invitations and notices, and the SMTP settings in Supabase for registration and passwords.

## Script version 5, 2 January 2027, 17:45 (Dubai), staging 0.27.0

Changed: one short link, no hidden text, no second Gmail address for answers. Result in the independent inbox: Spam again, "similar to messages that were identified as spam in the past". The technical original of this email shows SPF PASS, DKIM PASS (gmail.com) and DMARC PASS, and no Reply-To. So the email itself is in order. What Gmail does not trust is a private account that sends such notices. Only an own domain changes that, see docs/EMAIL-DOMAIN.md.

Security of the script, seen on 2 January 2027: project owner olaoyeolanrewaju82@gmail.com, nobody else has access, general access Restricted. Web app: runs as the owner, access Anyone, because Render has no Google account. That is safe here: without the right signature, not older than five minutes, the script does nothing. The secret stands only in the Script Properties and in Render, not in the code. The script may only send emails (script.send_mail), only the five known kinds, and only links to the staging address. Advice: archive the second active deployment (version 1), which nobody uses: Deploy, Manage deployments, the second Untitled, the archive sign.

Repeated on 0.27.3 at 18:58: Inbox for the owner, Spam for the independent mailbox. Registration, confirmation, new password, old link and used link all work.
