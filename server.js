/* Tilchi serveri — tashqi paketlarsiz. Ishga tushirish:  node server.js  →  http://localhost:3000
   Vazifasi: saytni berish + haqiqiy foydalanuvchilar ro‘yxatini (reyting, obunalar) saqlash.
   Avatar ovozi (ixtiyoriy, odamdek o‘zbek ovozi): AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=eastus [AZURE_VOICE=uz-UZ-MadinaNeural] node server.js
   (Yandex ham bor: YANDEX_API_KEY=... [YANDEX_VOICE] [YANDEX_LANG])
   Xabarlar (chat): faqat o‘zi obuna bo‘lgan foydalanuvchiga yozish mumkin; bloklash bor. Ma’lumot chats.json da saqlanadi. */
const http = require("http"), https = require("https"), fs = require("fs"), path = require("path"), net = require("net"), tls = require("tls"), crypto = require("crypto");
const PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, "users.json"), CDB = path.join(__dirname, "chats.json"), DDB = path.join(__dirname, "duels.json");
const KEY = process.env.YANDEX_API_KEY || "";
const AZ_KEY = process.env.AZURE_SPEECH_KEY || "", AZ_REGION = process.env.AZURE_SPEECH_REGION || "", AZ_VOICE = process.env.AZURE_VOICE || "uz-UZ-MadinaNeural";
const AZ_URL = process.env.AZURE_TTS_URL || ("https://" + AZ_REGION + ".tts.speech.microsoft.com/cognitiveservices/v1");
const TTS_ON = !!((AZ_KEY && AZ_REGION) || KEY), DAILY = Number(process.env.TTS_DAILY_CHARS) || 200000;
const VOICE = process.env.YANDEX_VOICE || "alice", TLANG = process.env.YANDEX_LANG || "ru-RU";
const FILES = { "/": "tilchi.html", "/tilchi.html": "tilchi.html", "/manifest.json": "manifest.json", "/sw.js": "sw.js", "/icon-192.png": "icon-192.png" };
const MIME = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".png": "image/png" };

let users = {};
try { users = JSON.parse(fs.readFileSync(DB, "utf8")); } catch (e) {}
let chats = {};
try { chats = JSON.parse(fs.readFileSync(CDB, "utf8")); } catch (e) {}
let duels = [];
try { duels = JSON.parse(fs.readFileSync(DDB, "utf8")); } catch (e) {}
try { duels = JSON.parse(fs.https://tilchi-platform.vercel.app/#akbar-3r8q
let dirtyD = false;
const byUser = new Map(); // un -> Set(thread keys)
const tkey = (a, b) => (a < b ? a + "\u0001" + b : b + "\u0001" + a);
function idx(k) { for (const u of k.split("\u0001")) { if (!byUser.has(u)) byUser.set(u, new Set()); byUser.get(u).add(k); } }
Object.keys(chats).forEach(idx);
let dirty = false, dirtyC = false;
setInterval(() => {
  if (dirty) { dirty = false; fs.writeFile(DB, JSON.stringify(users), () => {}); }
  if (dirtyC) { dirtyC = false; fs.writeFile(CDB, JSON.stringify(chats), () => {}); }
  if (dirtyD) { dirtyD = false; fs.writeFile(DDB, JSON.stringify(duels), () => {}); }
}, 5000);
process.on("SIGINT", () => { try { fs.writeFileSync(DB, JSON.stringify(users)); fs.writeFileSync(CDB, JSON.stringify(chats)); fs.writeFileSync(DDB, JSON.stringify(duels)); } catch (e) {} process.exit(); });

const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, "").slice(0, n);
const num = (v) => { v = Number(v); return isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 1e9) : 0; };
function cleanAv(a) {
  const o = {}; if (!a || typeof a !== "object") return o;
  for (const k of ["skin", "shirt", "hc", "hatc"]) if (typeof a[k] === "string" && /^#[0-9a-f]{3,8}$/i.test(a[k])) o[k] = a[k];
  for (const k of ["eyes", "mouth", "hair", "glasses", "hat"]) if (typeof a[k] === "number" && a[k] >= 0 && a[k] < 50) o[k] = a[k];
  if (typeof a.g === "number" && a.g >= 0 && a.g < 8) o.g = a.g;
  if (typeof a.ph === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]{20,16000}$/.test(a.ph)) o.ph = a.ph;
  return o;
}
const hits = new Map();
function limited(ip, max) {
  const m = Math.floor(Date.now() / 60000), h = hits.get(ip);
  if (!h || h.m !== m) { hits.set(ip, { m, c: 1 }); if (hits.size > 5000) hits.clear(); return false; }
  return ++h.c > max;
}
const cache = new Map(), ttsDay = { d: "", n: 0 };
const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
function audio(res, buf) { res.writeHead(200, { "Content-Type": "audio/mpeg", "Content-Length": buf.length, "Cache-Control": "public, max-age=86400", ...CORS }); res.end(buf); }
function relay(up, res, text) {
  if (up.statusCode !== 200) { up.resume(); return send(res, 502, "{}"); }
  const ch = []; up.on("data", (c) => ch.push(c));
  up.on("end", () => { const buf = Buffer.concat(ch); if (cache.size >= 300) cache.delete(cache.keys().next().value); cache.set(text, buf); audio(res, buf); });
  up.on("error", () => send(res, 502, "{}"));
}
const nz2 = (t) => String(t).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
function pub() {
  return Object.values(users).sort((a, b) => b.xp - a.xp).slice(0, 500)
    .map(({ tk, bl, rd, ...u }) => u);
}
const ytCache = new Map();
const CORS = { "Access-Control-Allow-Origin": process.env.ALLOW_ORIGIN || "*" };
function send(res, code, body, type) { res.writeHead(code, { "Content-Type": type || "application/json", "Cache-Control": "no-store", ...CORS }); res.end(body); }
function readBody(req, res, cb) {
  let b = ""; req.on("data", (c) => { b += c; if (b.length > 40000) req.destroy(); });
  req.on("end", () => { let d; try { d = JSON.parse(b); } catch (e) { return send(res, 400, '{"error":"json"}'); } cb(d); });
}
const auth = (d) => { const u = users[str(d.un, 40).trim()]; return u && u.tk === str(d.tk, 80) ? u : null; };
const follows = (a, b) => (a.fe || []).includes(b.un);
const blocked = (by, x) => (by.bl || []).includes(x.un);
const typing = new Map(), REACT = ["❤️", "👍", "😂", "😮", "😢", "🙏"];
function chat(act, me, d, res) {
  if (limited("c:" + me.un, 240)) return send(res, 429, '{"error":"limit"}');
  if (act === "send") {
    const to = users[str(d.to, 40).trim()], text = str(d.x, 500).trim();
    if (!to || !text || to.un === me.un) return send(res, 400, '{"error":"data"}');
    if (!follows(me, to)) return send(res, 403, '{"error":"notfollow"}');
    if (blocked(to, me) || blocked(me, to)) return send(res, 403, '{"error":"blocked"}');
    if (limited("m:" + me.un, 30)) return send(res, 429, '{"error":"limit"}');
    const k = tkey(me.un, to.un), arr = chats[k] || (chats[k] = [], idx(k), chats[k]);
    const ts = Math.max(Date.now(), arr.length ? arr[arr.length - 1].ts + 1 : 0);
    const m = { id: ts.toString(36) + Math.random().toString(36).slice(2, 6), f: me.un, x: text, ts };
    const o = d.rp ? arr.find((x) => x.id === str(d.rp, 24) && !x.d) : null;
    if (o) m.rp = { id: o.id, f: o.f, x: o.x.slice(0, 60) };
    arr.push(m); if (arr.length > 500) arr.splice(0, arr.length - 500); dirtyC = true;
    return send(res, 200, JSON.stringify({ ok: 1, msg: m }));
  }
  if (act === "list") {
    const peer = users[str(d.peer, 40).trim()];
    if (!peer) return send(res, 404, '{"error":"nouser"}');
    const arr = chats[tkey(me.un, peer.un)] || [], after = num(d.after);
    me.rd = me.rd || {}; me.rd[peer.un] = Date.now(); dirty = true;
    return send(res, 200, JSON.stringify({ msgs: after ? arr.filter((m) => m.ts > after || (m.mt || 0) > after) : arr.slice(-100),
      can: follows(me, peer) && !blocked(me, peer) && !blocked(peer, me), seen: peer.seen,
      pr: (peer.rd || {})[me.un] || 0, typing: Date.now() - (typing.get(peer.un + ">" + me.un) || 0) < 4500 }));
  }
  if (act === "typing") {
    const peer = users[str(d.peer, 40).trim()];
    if (!peer) return send(res, 404, '{"error":"nouser"}');
    if (typing.size > 5000) typing.clear();
    typing.set(me.un + ">" + peer.un, Date.now());
    return send(res, 200, '{"ok":1}');
  }
  if (act === "react" || act === "del") {
    const peer = users[str(d.peer, 40).trim()];
    if (!peer) return send(res, 404, '{"error":"nouser"}');
    const arr = chats[tkey(me.un, peer.un)] || [], m = arr.find((x) => x.id === str(d.id, 24));
    if (!m) return send(res, 404, '{"error":"nomsg"}');
    if (blocked(peer, me) || blocked(me, peer)) return send(res, 403, '{"error":"blocked"}');
    if (act === "react") {
      const em = str(d.e, 8);
      if (m.d || (em && !REACT.includes(em))) return send(res, 400, '{"error":"data"}');
      m.r = m.r || {}; if (em) m.r[me.un] = em; else delete m.r[me.un];
    } else {
      if (m.f !== me.un) return send(res, 403, '{"error":"own"}');
      m.d = 1; m.x = ""; delete m.rp; delete m.r;
    }
    m.mt = Math.max(Date.now(), arr.reduce((t, x) => Math.max(t, x.ts, x.mt || 0), 0) + 1);
    dirtyC = true;
    return send(res, 200, JSON.stringify({ ok: 1, msg: m }));
  }
  if (act === "inbox") {
    const rd = me.rd || {}, out = []; let tot = 0;
    for (const k of byUser.get(me.un) || []) {
      const arr = chats[k]; if (!arr || !arr.length) continue;
      const [a, b] = k.split("\u0001"), peer = a === me.un ? b : a, pu = users[peer];
      if (!pu || blocked(me, pu)) continue;
      const un = arr.filter((m) => m.f === peer && m.ts > (rd[peer] || 0)).length; tot += un;
      out.push({ peer, name: pu.name, av: pu.av, seen: pu.seen, last: arr[arr.length - 1], unread: un });
    }
    out.sort((x, y) => y.last.ts - x.last.ts);
    return send(res, 200, JSON.stringify({ threads: out.slice(0, 100), unread: tot }));
  }
  send(res, 404, "{}");
}

/* Duel: ikki foydalanuvchi "Tezkor juftlar" balini solishtiradi. Faqat nickname bo‘yicha topilgan istalgan foydalanuvchiga chaqiruv yuborish mumkin. */
function duel(act, me, d, res) {
  if (limited("d:" + me.un, 120)) return send(res, 429, '{"error":"limit"}');
  if (act === "send") {
    const to = users[str(d.to, 40).trim()];
    if (!to || to.un === me.un) return send(res, 400, '{"error":"data"}');
    if (blocked(to, me) || blocked(me, to)) return send(res, 403, '{"error":"blocked"}');
    if (duels.filter((x) => x.a === me.un && x.b === to.un && x.sb == null).length >= 5) return send(res, 429, '{"error":"many"}');
    const x = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), a: me.un, b: to.un, sa: num(d.s), sb: null, lang: str(d.lang, 8), ts: Date.now() };
    duels.push(x); if (duels.length > 5000) duels.splice(0, duels.length - 5000); dirtyD = true;
    return send(res, 200, JSON.stringify({ ok: 1, duel: x }));
  }
  if (act === "list") {
    const out = duels.filter((x) => x.a === me.un || x.b === me.un).slice(-40).reverse().map((x) => ({ ...x, an: (users[x.a] || {}).name || x.a, bn: (users[x.b] || {}).name || x.b }));
    return send(res, 200, JSON.stringify({ duels: out }));
  }
  if (act === "play") {
    const x = duels.find((y) => y.id === str(d.id, 24));
    if (!x || x.b !== me.un || x.sb != null) return send(res, 400, '{"error":"data"}');
    x.sb = num(d.s); x.te = Date.now(); dirtyD = true;
    return send(res, 200, JSON.stringify({ ok: 1, duel: { ...x, an: (users[x.a] || {}).name || x.a, bn: me.name } }));
  }
  send(res, 404, "{}");
}

/* ===== Email tasdiqlash kodi (Gmail SMTP, tashqi paketsiz) =====
   Muhit o‘zgaruvchilari: SMTP_USER (Gmail manzil), SMTP_PASS (Gmail "App password", 16 belgi),
   ixtiyoriy: SMTP_HOST (smtp.gmail.com), SMTP_PORT (465), SMTP_SECURE (1=SSL, 0=oddiy/STARTTLS), SMTP_FROM */
const SM = { host: process.env.SMTP_HOST || "smtp.gmail.com", port: +(process.env.SMTP_PORT || 465), secure: process.env.SMTP_SECURE !== "0", user: process.env.SMTP_USER || "", pass: (process.env.SMTP_PASS || "").replace(/\s+/g, ""), from: process.env.SMTP_FROM || "" };
const mailOn = () => !!(SM.user && SM.pass);
function smtpSend(to, subject, text) {
  return new Promise((resolve, reject) => {
    let sock, buf = "", step = 0, done = false, waiter = null;
    const fail = (e) => { if (done) return; done = true; try { sock.destroy(); } catch (x) {} reject(e instanceof Error ? e : new Error(String(e))); };
    const timer = setTimeout(() => fail("timeout"), 20000);
    const finish = () => { if (done) return; done = true; clearTimeout(timer); try { sock.end(); } catch (x) {} resolve(); };
    const b64 = (t) => Buffer.from(t, "utf8").toString("base64");
    const onData = (d) => {
      buf += d.toString("utf8");
      for (;;) {
        const m = buf.match(/^(?:\d{3}-.*\r\n)*(\d{3}) .*\r\n/);
        if (!m) break;
        const reply = buf.slice(0, m[0].length); buf = buf.slice(m[0].length);
        if (waiter) { const w = waiter; waiter = null; w(+m[1], reply); }
      }
    };
    const expect = () => new Promise((r) => { waiter = (c, t) => r([c, t]); });
    const cmd = async (line, ok) => { sock.write(line + "\r\n"); const [c, t] = await expect(); if (ok.indexOf(c) < 0) throw new Error("smtp " + c + " " + t.slice(0, 80)); return t; };
    const run = async () => {
      let [c] = await expect(); if (c !== 220) throw new Error("greeting " + c);
      await cmd("EHLO tilchi.local", [250]);
      if (!SM.secure && SM.port !== 25) {
        await cmd("STARTTLS", [220]);
        sock.removeListener("data", onData);
        const t2 = tls.connect({ socket: sock, servername: SM.host }); sock = t2; t2.on("data", onData); t2.on("error", fail);
        await new Promise((r) => t2.once("secureConnect", r));
        await cmd("EHLO tilchi.local", [250]);
      }
      await cmd("AUTH LOGIN", [334]); await cmd(b64(SM.user), [334]); await cmd(b64(SM.pass), [235]);
      const from = SM.from || SM.user;
      await cmd("MAIL FROM:<" + SM.user + ">", [250]); await cmd("RCPT TO:<" + to + ">", [250, 251]); await cmd("DATA", [354]);
      const body = ["From: Tilchi <" + from.replace(/[<>\r\n]/g, "") + ">", "To: <" + to + ">", "Subject: =?UTF-8?B?" + b64(subject) + "?=", "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", (b64(text).match(/.{1,76}/g) || []).join("\r\n")].join("\r\n");
      await cmd(body + "\r\n.", [250]);
      try { sock.write("QUIT\r\n"); } catch (x) {}
      finish();
    };
    const onConnect = () => { sock.on("data", onData); run().catch(fail); };
    sock = SM.secure ? tls.connect({ host: SM.host, port: SM.port, servername: SM.host }, onConnect) : net.connect({ host: SM.host, port: SM.port }, onConnect);
    sock.on("error", fail);
  });
}
const codes = new Map(), codeHits = new Map();
const hcode = (em, c) => crypto.createHash("sha256").update(em + ":" + c).digest("hex");
function codeApi(act, d, ip, res) {
  if (act === "status") return send(res, 200, JSON.stringify({ mail: mailOn() }));
  if (!mailOn()) return send(res, 503, '{"error":"mail_off"}');
  const em = str(d.email, 120).trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return send(res, 400, '{"error":"email"}');
  if (act === "send") {
    const now = Date.now(), h = codeHits.get(ip) || [], hh = h.filter((t) => now - t < 3600000);
    if (hh.length >= 12) return send(res, 429, '{"error":"limit"}');
    const old = codes.get(em);
    if (old && now - old.at < 45000) return send(res, 429, JSON.stringify({ error: "wait", s: Math.ceil((45000 - (now - old.at)) / 1000) }));
    if (old && old.n >= 5 && now - old.first < 3600000) return send(res, 429, '{"error":"limit"}');
    const code = String(crypto.randomInt(100000, 1000000));
    codes.set(em, { h: hcode(em, code), exp: now + 600000, tries: 0, at: now, n: (old && now - old.first < 3600000 ? old.n : 0) + 1, first: old && now - old.first < 3600000 ? old.first : now });
    if (codes.size > 5000) codes.clear();
    hh.push(now); codeHits.set(ip, hh); if (codeHits.size > 5000) codeHits.clear();
    const nm = str(d.name, 40).replace(/[<>\r\n]/g, "");
    return smtpSend(em, "Tilchi tasdiqlash kodi: " + code, (nm ? "Salom, " + nm + "!\n\n" : "Salom!\n\n") + "Tilchi uchun tasdiqlash kodingiz: " + code + "\n\nKod 10 daqiqa amal qiladi. Agar siz ro‘yxatdan o‘tmagan bo‘lsangiz, bu xatni e’tiborsiz qoldiring.")
      .then(() => send(res, 200, '{"ok":1}'))
      .catch((e) => { codes.delete(em); console.log("smtp xato:", e.message); send(res, 502, '{"error":"smtp"}'); });
  }
  if (act === "verify") {
    const c = codes.get(em), code = str(d.code, 10).replace(/\D/g, "");
    if (!c || Date.now() > c.exp) return send(res, 400, '{"error":"expired"}');
    if (++c.tries > 5) { codes.delete(em); return send(res, 429, '{"error":"tries"}'); }
    if (c.h !== hcode(em, code)) return send(res, 400, '{"error":"bad"}');
    codes.delete(em);
    return send(res, 200, '{"ok":1}');
  }
  send(res, 404, "{}");
}

http.createServer((req, res) => {
  const ip = req.socket.remoteAddress, url = new URL(req.url, "http://x");
  if (req.method === "OPTIONS") { res.writeHead(204, { ...CORS, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" }); return res.end(); }
  if (url.pathname.startsWith("/api/chat/") && req.method === "POST") {
    if (limited(ip, 900)) return send(res, 429, '{"error":"limit"}');
    return readBody(req, res, (d) => { const me = auth(d); if (!me) return send(res, 401, '{"error":"auth"}'); chat(url.pathname.slice(10), me, d, res); });
  }
  if (url.pathname === "/api/yt" && req.method === "GET") {
    const id = str(url.searchParams.get("id"), 60).trim();
    if (!/^(UC[\w-]{22}|(PL|UU)[\w-]{10,40})$/.test(id)) return send(res, 400, '{"items":[]}');
    const hit = ytCache.get(id);
    if (hit && Date.now() - hit.t < 6 * 36e5) return send(res, 200, JSON.stringify({ items: hit.items }));
    if (limited("y:" + ip, 120)) return send(res, 429, '{"items":[]}');
    const feed = "https://www.youtube.com/feeds/videos.xml?" + (id.startsWith("UC") ? "channel_id=" : "playlist_id=") + id;
    https.get(feed, { headers: { "User-Agent": "Mozilla/5.0 tilchi" }, timeout: 8000 }, (up) => {
      if (up.statusCode !== 200) { up.resume(); return send(res, 502, '{"items":[]}'); }
      let x = ""; up.setEncoding("utf8"); up.on("data", (c) => { if (x.length < 400000) x += c; });
      up.on("end", () => {
        const items = [], un = (t) => t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
        for (const m of x.split("<entry>").slice(1)) {
          const v = /<yt:videoId>([\w-]{11})<\/yt:videoId>/.exec(m), t = /<title>([\s\S]*?)<\/title>/.exec(m);
          if (v) items.push({ id: v[1], t: un(t ? t[1] : "").slice(0, 120) });
          if (items.length >= 15) break;
        }
        if (items.length) { if (ytCache.size > 400) ytCache.delete(ytCache.keys().next().value); ytCache.set(id, { t: Date.now(), items }); }
        send(res, 200, JSON.stringify({ items }));
      });
    }).on("error", () => send(res, 502, '{"items":[]}')).on("timeout", function () { this.destroy(); });
    return;
  }
  if (url.pathname.startsWith("/api/code/")) {
    const act = url.pathname.slice(10), cip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || ip;
    if (req.method === "GET" && act === "status") return codeApi("status", {}, cip, res);
    if (req.method === "POST") return readBody(req, res, (d) => codeApi(act, d, cip, res));
  }
  if (url.pathname.startsWith("/api/duel/") && req.method === "POST") {
    if (limited(ip, 600)) return send(res, 429, '{"error":"limit"}');
    return readBody(req, res, (d) => { const me = auth(d); if (!me) return send(res, 401, '{"error":"auth"}'); duel(url.pathname.slice(10), me, d, res); });
  }
  if (url.pathname === "/api/find" && req.method === "GET") {
    if (limited("f:" + ip, 300)) return send(res, 429, '{"error":"limit"}');
    const q = str(url.searchParams.get("q"), 40).trim().replace(/^@/, "").toLowerCase();
    if (nz2(q).length < 1) return send(res, 200, '{"users":[]}');
    const out = [];
    for (const u of Object.values(users)) {
      if (nz2(u.un).includes(nz2(q)) || nz2(u.name || "").includes(nz2(q))) {
        const { tk, bl, rd, ...pu } = u; out.push(pu); if (out.length >= 20) break;
      }
    }
    return send(res, 200, JSON.stringify({ users: out }));
  }
  if (url.pathname === "/api/sync" && req.method === "POST") {
    if (limited(ip, 40)) return send(res, 429, '{"error":"limit"}');
    let b = ""; req.on("data", (c) => { b += c; if (b.length > 40000) req.destroy(); });
    req.on("end", () => {
      let d; try { d = JSON.parse(b); } catch (e) { return send(res, 400, '{"error":"json"}'); }
      const un = str(d.un, 40).trim(), tk = str(d.tk, 80);
      if (!un || tk.length < 16) return send(res, 400, '{"error":"data"}');
      const old = users[un];
      if (old && old.tk !== tk) return send(res, 403, '{"error":"taken"}');
      if (!old && Object.keys(users).length >= 20000) return send(res, 503, '{"error":"full"}');
      users[un] = { un, tk, name: str(d.name, 40) || un, xp: num(d.xp), streak: num(d.streak), lang: str(d.lang, 8), lv: num(d.lv) || 1,
        av: cleanAv(d.av), fe: (Array.isArray(d.fe) ? d.fe : []).slice(0, 500).map((x) => str(x, 40)), reg: num(d.reg), seen: Date.now(),
        bl: (Array.isArray(d.bl) ? d.bl : []).slice(0, 200).map((x) => str(x, 40)), rd: old && old.rd ? old.rd : {} };
      dirty = true;
      send(res, 200, JSON.stringify({ users: pub(), tts: TTS_ON }));
    });
    return;
  }
  if (url.pathname === "/api/tts" && req.method === "GET") {
    const text = str(url.searchParams.get("text"), 300).trim();
    if (!TTS_ON || !text) return send(res, 404, "{}");
    if (cache.has(text)) return audio(res, cache.get(text));
    if (limited(ip, 30)) return send(res, 429, "{}");
    const day = new Date().toISOString().slice(0, 10);
    if (ttsDay.d !== day) { ttsDay.d = day; ttsDay.n = 0; }
    if ((ttsDay.n += text.length) > DAILY) return send(res, 429, "{}");
    let r;
    if (AZ_KEY && AZ_REGION) {
      const ssml = '<speak version="1.0" xml:lang="uz-UZ" xmlns="http://www.w3.org/2001/10/synthesis"><voice name="' + AZ_VOICE + '"><prosody rate="-4%">' + esc(text) + "</prosody></voice></speak>";
      r = (AZ_URL.startsWith("http:") ? http : https).request(AZ_URL, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": AZ_KEY, "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "tilchi", "Content-Length": Buffer.byteLength(ssml) } }, (up) => relay(up, res, text));
      r.on("error", () => send(res, 502, "{}")); r.end(ssml); return;
    }
    const body = new URLSearchParams({ text, lang: TLANG, voice: VOICE, format: "mp3" }).toString();
    r = https.request("https://tts.api.cloud.yandex.net/speech/v1/tts:synthesize", { method: "POST",
      headers: { Authorization: "Api-Key " + KEY, "Content-Type": "application/x-www-form-urlencoded", "Content-Length": Buffer.byteLength(body) } },
      (up) => relay(up, res, text));
    r.on("error", () => send(res, 502, "{}")); r.end(body); return;
  }
  const f = FILES[url.pathname];
  if (req.method === "GET" && f) {
    return fs.readFile(path.join(__dirname, f), (err, data) => err ? send(res, 404, "Topilmadi", "text/plain") : send(res, 200, data, MIME[path.extname(f)] || "application/octet-stream"));
  }
  send(res, 404, "Topilmadi", "text/plain");
}).listen(PORT, () => console.log("Tilchi: http://localhost:" + PORT));
