// Must be bound to the sheet (created via the sheet's Extensions → Apps Script), so no sheet ID lives in code.
// Setup: open the sheet → Extensions → Apps Script → paste this file → Save.
// Run `selfTest` once from the editor (grants permissions + checks the guards).
// Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone) → copy the /exec URL
// into SCRIPT_URL in App.jsx. After editing this file: Deploy → Manage deployments → Edit → New version.
const FIELDS = ["submittedAt", "fullName", "email", "phone", "location", "skills", "instagram", "otherSocial", "portfolio", "experience", "niches", "workLink1", "workLink2", "workLink3", "bio"];
const HEADERS = FIELDS.concat(["linkCheck"]);

const MAX_BODY = 10000; // bytes; a real application is ~1–2 KB
const MAX_LEN = { fullName: 100, email: 254, phone: 30, location: 120, instagram: 60, otherSocial: 500, portfolio: 500, workLink1: 500, workLink2: 500, workLink3: 500, bio: 600 };
const SKILLS = ["UGC Creation", "Reels/Shorts Editing", "YouTube Long-Form", "Scriptwriting", "Graphic/Carousel Design", "Photography", "Voiceover"];
const NICHES = ["Tech", "Beauty", "Finance", "Lifestyle", "Fitness", "Gaming", "EdTech"];
const EXPERIENCE = ["", "Beginner / Rising", "1–3 Years", "3+ Years Pro"];
const PER_EMAIL_PER_HOUR = 3;
const GLOBAL_PER_10_MIN = 60;

// Only these hosts are ever fetched by the link check, so the endpoint can't be used to make Google
// request arbitrary URLs on an attacker's behalf (SSRF / traffic-relay abuse).
const CHECKABLE_HOSTS = ["instagram.com", "youtube.com", "youtu.be", "drive.google.com", "docs.google.com", "behance.net", "dribbble.com", "linkedin.com", "x.com", "twitter.com", "vimeo.com", "notion.site", "canva.com"];

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > MAX_BODY) return reply_(false, "bad_request");
    let data;
    try { data = JSON.parse(raw); } catch (err) { return reply_(false, "bad_json"); }
    if (!data || typeof data !== "object" || Array.isArray(data)) return reply_(false, "bad_request");

    // Honeypot: real users never see or fill this field; bots that fill every input do.
    if (data.website) return reply_(true, "ok");

    const clean = validate_(data);
    if (typeof clean === "string") return reply_(false, clean);

    if (!withinRateLimit_(clean.email)) return reply_(false, "rate_limited");

    // Link fetches are slow, so they run before taking the sheet lock.
    const linkCheck = ["workLink1", "workLink2", "workLink3", "portfolio"]
      .filter((k) => clean[k])
      .map((k) => k + ": " + checkLink_(clean[k]))
      .join(" | ");

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) return reply_(false, "busy");
    try {
      const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
      if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
      sheet.appendRow(FIELDS.map((h) => safe_(clean[h])).concat([safe_(linkCheck)]));
    } finally {
      lock.releaseLock();
    }
    return reply_(true, "ok");
  } catch (err) {
    console.error(err);
    return reply_(false, "server_error"); // never echo internals to the caller
  }
}

// Server-side copy of the form rules: the browser's checks can be skipped by anyone posting directly.
// Returns a cleaned object, or an error code string.
function validate_(d) {
  const str = (k) => (typeof d[k] === "string" ? d[k].trim() : "");
  const c = {};
  for (const k in MAX_LEN) {
    c[k] = str(k);
    if (c[k].length > MAX_LEN[k]) return "too_long_" + k;
  }
  if (!c.fullName || !c.location || !c.instagram) return "missing_field";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return "bad_email";
  if (c.phone.replace(/\D/g, "").length < 7) return "bad_phone";
  if (!/^@?[A-Za-z0-9._]{1,30}$/.test(c.instagram)) return "bad_instagram";
  c.instagram = "@" + c.instagram.replace(/^@/, "");

  for (const k of ["portfolio", "workLink1"]) if (!isUrl_(c[k])) return "bad_" + k;
  for (const k of ["otherSocial", "workLink2", "workLink3"]) if (c[k] && !isUrl_(c[k])) return "bad_" + k;

  c.skills = pickList_(d.skills, SKILLS);
  if (!c.skills.length) return "missing_skills";
  c.niches = pickList_(d.niches, NICHES);
  c.experience = EXPERIENCE.indexOf(d.experience) >= 0 ? d.experience : "";
  c.submittedAt = new Date().toISOString(); // server time; the client's clock is not trusted
  return c;
}

// Keeps only known options, de-duplicated, so arbitrary text can't ride in through array fields.
function pickList_(v, allowed) {
  if (!Array.isArray(v)) return [];
  return allowed.filter((opt) => v.indexOf(opt) >= 0);
}

function isUrl_(v) {
  return /^https?:\/\/[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(:\d+)?(\/[^\s]*)?$/.test(v);
}

function hostAllowed_(url) {
  const m = String(url).match(/^https:\/\/([^\/:?#]+)/i);
  if (!m) return false;
  const host = m[1].toLowerCase();
  return CHECKABLE_HOSTS.some((h) => host === h || host.endsWith("." + h));
}

// Opens the link from Google's servers: "OK" if it loads. Private Drive files show HTTP 401/403.
function checkLink_(url) {
  if (!isUrl_(url)) return "INVALID";
  if (!hostAllowed_(url)) return "NOT CHECKED (unlisted site)";
  try {
    const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: false });
    const code = res.getResponseCode();
    if (code >= 300 && code < 400) {
      // Follow one redirect only if it stays on an allowed host (blocks redirect-based SSRF).
      const next = res.getHeaders()["Location"] || res.getHeaders()["location"];
      if (!next || !hostAllowed_(next)) return "REDIRECT (not followed)";
      const code2 = UrlFetchApp.fetch(next, { muteHttpExceptions: true, followRedirects: false }).getResponseCode();
      return code2 < 400 ? "OK" : "HTTP " + code2;
    }
    return code < 400 ? "OK" : "HTTP " + code;
  } catch (err) {
    return "UNREACHABLE";
  }
}

// Throttles repeat submissions per email and overall, so a script can't flood the sheet.
function withinRateLimit_(email) {
  const cache = CacheService.getScriptCache();
  const bump = (key, limit, seconds) => {
    const n = Number(cache.get(key) || 0) + 1;
    cache.put(key, String(n), seconds);
    return n <= limit;
  };
  return bump("g", GLOBAL_PER_10_MIN, 600) && bump("e:" + email.toLowerCase(), PER_EMAIL_PER_HOUR, 3600);
}

// Leading quote stops Sheets from evaluating user text as a formula (CSV/formula injection),
// including the tab/CR prefixes that also trigger it.
function safe_(v) {
  const s = Array.isArray(v) ? v.join(", ") : String(v == null ? "" : v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function reply_(ok, code) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, code: code })).setMimeType(ContentService.MimeType.JSON);
}

// Run once from the editor: grants permissions and checks the guards without touching the sheet.
function selfTest() {
  const good = { fullName: "A", email: "a@b.co", phone: "+91 98765 43210", location: "Delhi", instagram: "you.create", portfolio: "https://behance.net/x", workLink1: "https://youtu.be/x", skills: ["Scriptwriting", "<script>"], niches: ["Tech", "Hacking"] };
  const c = validate_(good);
  console.assert(typeof c === "object", "valid payload accepted");
  console.assert(c.skills.join() === "Scriptwriting" && c.niches.join() === "Tech", "unknown list options dropped");
  console.assert(validate_(Object.assign({}, good, { email: "nope" })) === "bad_email", "bad email rejected");
  console.assert(validate_(Object.assign({}, good, { workLink1: "javascript:alert(1)" })) === "bad_workLink1", "non-http link rejected");
  console.assert(validate_(Object.assign({}, good, { bio: "x".repeat(601) })) === "too_long_bio", "oversize rejected");
  console.assert(validate_(Object.assign({}, good, { skills: [] })) === "missing_skills", "skills required");
  console.assert(!hostAllowed_("https://169.254.169.254/latest") && !hostAllowed_("https://evil.com/instagram.com"), "SSRF hosts blocked");
  console.assert(hostAllowed_("https://www.instagram.com/reel/x"), "allowed host passes");
  console.assert(safe_("=HYPERLINK(\"x\")") === "'=HYPERLINK(\"x\")" && safe_("\t=1") === "'\t=1", "formula injection neutralised");
  console.assert(checkLink_("https://www.google.com") === "NOT CHECKED (unlisted site)", "unlisted site not fetched");
  console.log("selfTest done — any failed assertion is printed above");
}
