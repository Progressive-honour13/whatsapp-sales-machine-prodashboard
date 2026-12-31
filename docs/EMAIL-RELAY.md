# Real emails through your own Gmail, at no cost

Render's free service may not use the email ports, so WSM Pro cannot talk to Gmail directly. This small script runs in a Google account of yours and sends each email for it. Use a separate Gmail account made for WSM Pro.

- Limit: Google allows about 100 recipients a day for a free account
- The script can only send email. It cannot read your mailbox
- Every request must carry the right signature. Without it nothing is sent

## Steps, about 10 minutes

1. Sign in to the WSM Pro Gmail account and open https://script.google.com. Press New project and call it "WSM Pro mail"
2. Delete what is there, paste the script below and press Save
3. Open Project Settings, Script Properties, Add script property. Name: SECRET. Value: a random text of 40 or more letters and numbers, made by a password manager. Save
4. Press Deploy, New deployment, type "Web app". Execute as: Me. Who has access: Anyone. Press Deploy and allow it to send email
5. Copy the address that ends in /exec
6. In Render, open the service, Environment. Add MAIL_RELAY_URL with the address and MAIL_RELAY_SECRET with the same random text. Type both yourself. Never send the secret to anybody

To stop it: Deploy, Manage deployments, Archive.

## The script

```javascript
function doPost(e) {
  var answer = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET') || '';
    var q = JSON.parse(e.postData.contents);
    var want = Utilities.computeHmacSha256Signature(q.body, secret, Utilities.Charset.UTF_8)
      .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
    var wrong = secret.length < 32 || String(q.sign).length !== want.length ? 1 : 0;
    for (var i = 0; i < want.length; i++) wrong |= want.charCodeAt(i) ^ String(q.sign).charCodeAt(i);
    if (wrong) return answer({ ok: false, error: 'bad_signature' });
    var m = JSON.parse(q.body);
    if (Math.abs(Date.now() - m.at) > 300000) return answer({ ok: false, error: 'too_old' });
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var cache = CacheService.getScriptCache(), key = 'sent-' + m.id;
      if (cache.get(key)) return answer({ ok: true, repeated: true });
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(m.to)) return answer({ ok: false, error: 'bad_address' });
      if (MailApp.getRemainingDailyQuota() < 1) return answer({ ok: false, error: 'daily_limit' });
      var o = { to: m.to, subject: String(m.subject).slice(0, 200), body: String(m.text), name: 'WSM Pro' };
      if (m.html) o.htmlBody = String(m.html);
      MailApp.sendEmail(o);
      cache.put(key, '1', 21600);
      return answer({ ok: true });
    } finally { lock.releaseLock(); }
  } catch (x) { return answer({ ok: false, error: 'failed' }); }
}
```
