// EC Revisions API on Cloudflare Workers + D1.
// Students: POST /api/signup, POST /api/login, POST /api/logout, GET /api/me, POST /api/ping,
//           GET|PUT /api/progress/:subject, POST /api/password, POST /api/delete-account.
//           GET /api/unlock/theory, POST /api/unlock, GET /api/theory (locked content), POST /api/feedback.
// Admin (the ADMIN_USERNAME account only): GET /api/admin/overview, GET /api/admin/user/:id,
//           POST /api/admin/reset-password, POST /api/admin/delete-user,
//           GET|POST /api/admin/codes, POST /api/admin/set-unlock, POST /api/admin/set-stats,
//           GET /api/admin/messages, GET /api/admin/messages/:id, POST /api/admin/messages, GET /api/admin/feedback, POST /api/admin/feedback-status.
// Everything else is one of the pages in ./public, bundled into this Worker below.

import indexHtml from '../public/index.html';
import siteCss from '../public/site.css';
import mathsHtml from '../public/maths/index.html';
import mathsJs from '../public/maths/app.js';
import scienceHtml from '../public/science/index.html';
import scienceJs from '../public/science/app.js';
import adminHtml from '../public/admin/index.html';
import feedbackHtml from '../public/feedback/index.html';
import notFoundHtml from '../public/404.html';
import helpJs from '../public/help.js';
import catalogJs from '../public/catalog.js';
import acctJs from '../public/acct.js';
import tabbarJs from '../public/tabbar.js';
import themeCss from '../public/theme.css';
import themeJs from '../public/theme.js';
import noticeJs from '../public/notice.js';
import privacyHtml from '../public/privacy/index.html';
import meHtml from '../public/me/index.html';
import teacherHtml from '../public/teacher/index.html';
import studyJs from '../public/study.js';
import timerJs from '../public/timer.js';
import msgJs from '../public/msg.js';
import chatHtml from '../public/chat/index.html';
import boardHtml from '../public/leaderboard/index.html';
import playHtml from '../public/play/index.html';
import challengeHtml from '../public/challenge/index.html';
import arcadeHtml from '../public/arcade/index.html';
import runnerJs from '../public/arcade/runner.js';
import threeJs from '../public/arcade/three.min.js';
import { handleArcade } from './arcade.js';
import newsHtml from '../public/news/index.html';
import manifestJson from '../public/manifest.webmanifest';
import swJs from '../public/sw.js';
import icon192 from '../public/icons/icon-192.png';
import icon512 from '../public/icons/icon-512.png';
import iconMask from '../public/icons/maskable-512.png';
import iconApple from '../public/icons/apple-touch-icon.png';
import iconFav from '../public/icons/favicon-32.png';
import englishHtml from '../public/english/index.html';
import { HUGO } from './english/hugo.js';
import playSciJs from '../public/play/sci.js';
import playMathsJs from '../public/play/maths.js';
import { checkText, checkName, checkPieces, checkWords, checkOwner } from './filter.js';
import { handleCommunity, handleCommunityAdmin, addPoints, logBlocked, FAKE_NOTE, leaderboard, SEASON_NAME } from './community.js';
import { TOPICS as MATHS_TOPICS } from './gen/maths-game.js';
import { TOPICS as SCI_TOPICS } from './gen/sci-game.js';
import { handleGames } from './games.js';
import { handleInsights, handleInsightsAdmin } from './insights.js';
import { handleNews, handleNewsAdmin, latestNewsId, autoNews, checkOnlineRecord } from './news.js';
import { rewardStatus, keepIds, canUse, lookView, lookIds, savedRewards, rewardPopup, streakInfo, GROUPS, DROP_UNLOCKS, rewardById } from './rewards.js';
import { dropSummary } from './drops.js';

const HTML = 'text/html; charset=utf-8';
const PAGES = {
  '/': [indexHtml, HTML], '/index.html': [indexHtml, HTML],
  '/site.css': [siteCss, 'text/css; charset=utf-8'],
  '/help.js': [helpJs, 'text/javascript; charset=utf-8'],
  '/catalog.js': [catalogJs, 'text/javascript; charset=utf-8'],
  '/acct.js': [acctJs, 'text/javascript; charset=utf-8'],
  '/tabbar.js': [tabbarJs, 'text/javascript; charset=utf-8'],
  '/theme.css': [themeCss, 'text/css; charset=utf-8'],
  '/theme.js': [themeJs, 'text/javascript; charset=utf-8'],
  '/msg.js': [msgJs, 'text/javascript; charset=utf-8'],
  '/notice.js': [noticeJs, 'text/javascript; charset=utf-8'],
  '/privacy/': [privacyHtml, HTML], '/privacy/index.html': [privacyHtml, HTML],
  '/me/': [meHtml, HTML], '/me/index.html': [meHtml, HTML],
  '/teacher/': [teacherHtml, HTML], '/teacher/index.html': [teacherHtml, HTML],
  '/study.js': [studyJs, 'text/javascript; charset=utf-8'],
  '/timer.js': [timerJs, 'text/javascript; charset=utf-8'],
  '/chat/': [chatHtml, HTML], '/chat/index.html': [chatHtml, HTML],
  '/leaderboard/': [boardHtml, HTML], '/leaderboard/index.html': [boardHtml, HTML],
  // 📲 install like an app: the app description, the offline helper and the icons
  '/manifest.webmanifest': [manifestJson, 'application/manifest+json; charset=utf-8'], '/sw.js': [swJs, 'text/javascript; charset=utf-8'],
  '/icons/icon-192.png': [icon192, 'image/png'], '/icons/icon-512.png': [icon512, 'image/png'], '/icons/maskable-512.png': [iconMask, 'image/png'], '/icons/apple-touch-icon.png': [iconApple, 'image/png'], '/apple-touch-icon.png': [iconApple, 'image/png'], '/favicon.ico': [iconFav, 'image/png'], '/icons/favicon-32.png': [iconFav, 'image/png'],
  '/news/': [newsHtml, HTML], '/news/index.html': [newsHtml, HTML],
  '/challenge/': [challengeHtml, HTML], '/challenge/index.html': [challengeHtml, HTML],
  '/arcade/': [arcadeHtml, HTML], '/arcade/index.html': [arcadeHtml, HTML],
  '/arcade/runner.js': [runnerJs, 'text/javascript; charset=utf-8'], '/arcade/three.min.js': [threeJs, 'text/javascript; charset=utf-8'],
  '/play/': [playHtml, HTML], '/play/index.html': [playHtml, HTML], '/play/sci.js': [playSciJs, 'text/javascript; charset=utf-8'], '/play/maths.js': [playMathsJs, 'text/javascript; charset=utf-8'],
  '/maths/': [mathsHtml, HTML], '/maths/index.html': [mathsHtml, HTML], '/maths/app.js': [mathsJs, 'text/javascript; charset=utf-8'],
  '/english/': [englishHtml, HTML], '/english/index.html': [englishHtml, HTML],
  '/science/': [scienceHtml, HTML], '/science/index.html': [scienceHtml, HTML], '/science/app.js': [scienceJs, 'text/javascript; charset=utf-8'],
  '/admin/': [adminHtml, HTML], '/admin/index.html': [adminHtml, HTML],
  '/feedback/': [feedbackHtml, HTML], '/feedback/index.html': [feedbackHtml, HTML]
};
// Browser protections on every page: no framing (clickjacking), no scripts or connections to other sites,
// HTTPS only, no camera/mic/location. Pages only ever talk to this site.
const CSP = ["default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'", "worker-src 'self'", "manifest-src 'self'"].join('; ');
const SECURITY_HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', 'content-security-policy': CSP,
  'strict-transport-security': 'max-age=31536000; includeSubDomains', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin' };
// Every shared script and style gets a fingerprint of its contents in its URL (theme.js?v=3f2a…), added to each
// page as it's served. Browsers keep these files (so moving between pages costs almost no requests), and the
// moment a file changes its URL changes too, so nobody is ever stuck with an old copy.
const fp = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const SHARED = ['/acct.js', '/theme.js', '/msg.js', '/help.js', '/catalog.js', '/tabbar.js', '/notice.js', '/study.js', '/timer.js', '/site.css', '/theme.css'];
const VER = Object.fromEntries(SHARED.map(f => [f, fp(PAGES[f][0])]));
// theme.js loads notice.js and study.js, so its own fingerprint must change when they change too.
// (Otherwise browsers keep an old theme.js for a week and it keeps loading the old study.js.)
VER['/theme.js'] = fp(PAGES['/theme.js'][0] + VER['/notice.js'] + VER['/study.js'] + VER['/timer.js']);
const SHARED_RE = /(["'])\/(acct|theme|msg|help|catalog|tabbar|notice|study)\.js(?:\?v=[^"']*)?\1|(["'])\/(site|theme)\.css(?:\?v=[^"']*)?\3/g;
const versioned = html => html.replace(SHARED_RE, (m, q1, js, q2, css) => js ? q1 + '/' + js + '.js?v=' + VER['/' + js + '.js'] + q1 : q2 + '/' + css + '.css?v=' + VER['/' + css + '.css'] + q2);
const BODY = {};
for (const [k, [body, type]] of Object.entries(PAGES)) BODY[k] = type === HTML ? versioned(body) : body;
// 🏂 the arcade game script gets a fingerprint too, so a new version reaches everyone straight away
for (const k of ['/arcade/', '/arcade/index.html']) BODY[k] = BODY[k].replace('/arcade/runner.js?v=1', '/arcade/runner.js?v=' + fp(runnerJs));
// theme.js loads notice.js and study.js itself: give it their fingerprints too
BODY['/theme.js'] = BODY['/theme.js'].replace("src + '?v=' + (document.documentElement.dataset.build || '1')", "src + '?v=' + ({ '/notice.js': '" + VER['/notice.js'] + "', '/study.js': '" + VER['/study.js'] + "', '/timer.js': '" + VER['/timer.js'] + "' })[src]");
function servePage(url) {
  // "Message Beau" is now the ✉️ Beau tab of the Chat page
  if (url.pathname === '/message' || url.pathname.startsWith('/message/')) { const q = new URLSearchParams(url.search); q.set('tab', 'beau'); return Response.redirect(url.origin + '/chat/?' + q, 302); }
  if (['/maths', '/science', '/english', '/admin', '/feedback', '/chat', '/privacy', '/me', '/teacher', '/leaderboard', '/play', '/challenge', '/news', '/arcade'].includes(url.pathname)) return Response.redirect(url.origin + url.pathname + '/' + url.search, 301);
  const page = PAGES[url.pathname];
  if (!page) return new Response(notFoundHtml, { status: 404, headers: { 'content-type': HTML, ...SECURITY_HEADERS } });
  const type = page[1];
  // Pages are checked every time. Fingerprinted files (?v=…) are kept for a week; anything else for 5 minutes.
  const cache = type === HTML ? 'no-cache' : url.searchParams.has('v') ? 'public, max-age=604800' : 'public, max-age=300';
  return new Response(BODY[url.pathname], { headers: { 'content-type': type, 'cache-control': cache, ...SECURITY_HEADERS } });
}

// Booklet unlock requests live in the Beau chat (Chat page, ✉️ Beau tab) as these special messages
const REQ_ASK = '[unlock-request]', REQ_YES = '[unlock-allowed]', REQ_NO = '[unlock-declined]';
async function lastUnlockNote(env, userId) {
  const r = await env.DB.prepare('SELECT body FROM messages WHERE user_id = ? AND ((body = ? AND from_admin = 0) OR (body IN (?, ?) AND from_admin = 1)) ORDER BY id DESC LIMIT 1').bind(userId, REQ_ASK, REQ_YES, REQ_NO).first();
  return r ? r.body : null;
}
// The live pop-up announcement, cached for a few seconds so every open page checking it stays cheap.
let noticeCache = { at: 0, v: null };
async function liveNotice(env, fresh) {
  const t = now(); if (!fresh && Date.now() - noticeCache.at < 4000) return noticeCache.v && noticeCache.v.ends > t ? noticeCache.v : null;
  let r = await env.DB.prepare('SELECT id, body, created_at, ends_at, remind, game FROM broadcasts WHERE ends_at > ? ORDER BY id DESC LIMIT 1').bind(t).first();
  if (r && r.game) { // 🎮 a shared game: the pop-up goes away once the game is over
    const g = await env.DB.prepare('SELECT status, ends_at FROM games WHERE code = ?').bind(r.game).first();
    if (!g || g.status === 'ended' || (g.status === 'live' && g.ends_at && g.ends_at <= t)) r = null;
    else if (g.status === 'live') { r = { ...r, body: r.body + ' ▶️ It’s already started, but you can still join late and play!' }; if (g.ends_at) r.ends_at = Math.min(r.ends_at, g.ends_at); } // the countdown shows the game's time left
  }
  noticeCache = { at: Date.now(), v: r ? { id: r.id, body: r.body, at: r.created_at, ends: r.ends_at, remind: !!r.remind, game: r.game || null } : null };
  return noticeCache.v;
}
// Study mode. The site-wide switch is cached for a few seconds (every request checks it).
// Study mode for everyone: Beau's switch, plus automatic on/off times on chosen days (Queensland time).
// Whichever happened last wins: an automatic time, or Beau flipping the switch.
let studyCache = { at: 0, s: null };
async function studySettings(env, fresh) {
  if (!fresh && studyCache.s && Date.now() - studyCache.at < 5000) return studyCache.s;
  const rows = (await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('study_all', 'study_all_at', 'study_sched')").all()).results;
  const m = Object.fromEntries(rows.map(r => [r.key, r.value])); let sched = null; try { sched = JSON.parse(m.study_sched || 'null'); } catch { sched = null; }
  studyCache = { at: Date.now(), s: { manual: m.study_all === '1', manualAt: +m.study_all_at || 0, sched } }; return studyCache.s;
}
const hmSecs = x => { const [hh, mm] = String(x || '').split(':').map(Number); return (hh || 0) * 3600 + (mm || 0) * 60; };
// every automatic on/off time from 8 days ago to 8 days ahead, oldest first
function schedTimes(sched, t) {
  if (!sched || !sched.enabled) return [];
  const days = new Set(sched.days || []), out = [], todayStart = Math.floor((t + QLD_OFFSET) / 86400) * 86400 - QLD_OFFSET;
  for (let i = -8; i <= 8; i++) {
    const start = todayStart + i * 86400, dow = new Date((start + QLD_OFFSET) * 1000).getUTCDay();
    if (!days.has(dow)) continue;
    out.push({ at: start + hmSecs(sched.on), on: true }, { at: start + hmSecs(sched.off), on: false });
  }
  return out.sort((x, y) => x.at - y.at);
}
async function siteStudy(env, fresh) {
  const s = await studySettings(env, fresh), t = now(), times = schedTimes(s.sched, t);
  const last = times.filter(x => x.at <= t).pop(), next = times.find(x => x.at > t) || null;
  const cur = last && last.at > s.manualAt ? { on: last.on, since: last.at, by: 'schedule' } : { on: s.manual, since: s.manualAt, by: 'switch' };
  return { ...cur, next, sched: s.sched };
}
const studyAll = async (env, fresh) => (await siteStudy(env, fresh)).on;
async function studyState(env, user) {
  // Beau and Top tier admins are never in study mode
  if (isAdmin(user, env) || user.role === 'top') return { study: false, requested: false, site: await studyAll(env) };
  const [u, S] = await Promise.all([env.DB.prepare('SELECT study_mode, study_free, study_free_at, study_req FROM users WHERE id = ?').bind(user.id).first(), siteStudy(env)]);
  const site = S.on, letOut = u && u.study_free && u.study_free_at >= S.since; // let out by Beau since study mode last turned on
  const study = !!u && (!!u.study_mode || (site && !letOut));
  const why = !u ? null : u.study_mode ? 'you' : site ? 'everyone' : null;
  // when it turns off by itself (the next automatic off time), so students can see "until 3:10 pm"
  const off = why === 'everyone' ? schedTimes(S.sched, now()).find(x => !x.on && x.at > now()) : null;
  return { study, requested: study && !!(u && u.study_req), site, why, until: study && off ? off.at : null };
}
// 🎯 focus mode (the student's own choice): on until a time, or until they turn it off
const focusOf = u => { const f = +u.focus_until || 0; return { on: f === -1 || f > now(), until: f > 0 ? f : null }; };
async function studyPayload(env, user) {
  const st = await studyState(env, user);
  let declined = false;
  if (st.study && !st.requested) { const n = await env.DB.prepare("SELECT created_at FROM messages WHERE user_id = ? AND from_admin = 1 AND body = '[study-declined]' ORDER BY id DESC LIMIT 1").bind(user.id).first(); declined = !!n && now() - n.created_at < 86400; }
  return { ...st, declined };
}
// the red numbers on the Chat button, in one go (friend requests, unread chats, unread messages from/to Beau)
async function liveChat(env, user) {
  const me = user.id, admin = isAdmin(user, env);
  const [req_, dm, beau, mu] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n FROM dm_threads WHERE status = 'pending' AND requested_by != ?1 AND (a = ?1 OR b = ?1)").bind(me),
    env.DB.prepare("SELECT COUNT(*) AS n FROM dm_messages m JOIN dm_threads t ON t.id = m.thread_id WHERE t.status = 'active' AND (t.a = ?1 OR t.b = ?1) AND m.user_id != ?1 AND m.hidden = 0 AND m.id > (CASE WHEN t.a = ?1 THEN t.a_read ELSE t.b_read END)").bind(me),
    admin ? env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE from_admin = 0 AND read_at IS NULL') : env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE user_id = ? AND from_admin = 1 AND read_at IS NULL').bind(me),
    env.DB.prepare('SELECT chat_muted FROM users WHERE id = ?').bind(me)
  ]);
  await env.DB.prepare('UPDATE users SET last_seen = ?1 WHERE id = ?2 AND (last_seen IS NULL OR last_seen < ?1 - 60)').bind(now(), me).run();
  // 💬 the newest unread message (for the "new message" pop-up): who it's from and where to open it
  let latest = null;
  if (!admin && (dm.results[0].n || beau.results[0].n)) {
    const [d1, b1] = await env.DB.batch([
      env.DB.prepare("SELECT m.id, m.thread_id AS thread, u.username AS name FROM dm_messages m JOIN dm_threads t ON t.id = m.thread_id JOIN users u ON u.id = m.user_id WHERE t.status = 'active' AND (t.a = ?1 OR t.b = ?1) AND m.user_id != ?1 AND m.hidden = 0 AND m.id > (CASE WHEN t.a = ?1 THEN t.a_read ELSE t.b_read END) ORDER BY m.id DESC LIMIT 1").bind(me),
      env.DB.prepare('SELECT id FROM messages WHERE user_id = ? AND from_admin = 1 AND read_at IS NULL ORDER BY id DESC LIMIT 1').bind(me)
    ]);
    const d = d1.results[0], b = b1.results[0];
    if (d || b) latest = { key: (d ? 'd' + d.id : '') + (b ? 'b' + b.id : ''), name: d ? d.name : null, thread: d ? d.thread : null, beau: !!b };
  }
  return { requests: req_.results[0].n, unreadDm: dm.results[0].n, beau: beau.results[0].n, admin, muted: !!(mu.results[0] || {}).chat_muted, latest };
}
// In study mode: no chatting with friends and no feedback form. Messaging Beau and looking at the leaderboard still work.
const STUDY_BLOCKED = p => p.startsWith('/api/chat/') || p === '/api/feedback'; // ⭐ Rate the site still works in study mode
// ---------- limits per device (IP address, only ever stored as a short hash) ----------
const ipOf = req => req.headers.get('cf-connecting-ip') || 'local';
const ipKey = async req => (await sha256('ec-ip:' + ipOf(req))).slice(0, 20);
// Returns true when this device has hit `max` in the last `secs` seconds. `count` = false only checks.
async function overLimit(env, key, max, secs, count = true) {
  const t = now();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM rate_hits WHERE k = ? AND at > ?').bind(key, t - secs).first();
  if (r.n >= max) return true;
  if (count) await env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind(key, t).run();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM rate_hits WHERE at < ?').bind(t - 2 * 86400).run();
  return false;
}
const hit = (env, key) => env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind(key, now()).run();
async function adminLog(env, req, ok) {
  await env.DB.prepare('INSERT INTO admin_log (at, ok, ip_hash, place, device) VALUES (?, ?, ?, ?, ?)')
    .bind(now(), ok ? 1 : 0, (await ipKey(req)).slice(0, 8), [req.cf && req.cf.city, req.cf && req.cf.country].filter(Boolean).join(', ') || null, deviceOf(req)).run();
}
// A quick flood guard per server instance: one device can't hammer the API with thousands of requests.
const flood = new Map();
function flooding(req) {
  const ip = ipOf(req), t = Date.now(), w = flood.get(ip);
  if (!w || t - w.start > 60000) { flood.set(ip, { start: t, n: 1 }); if (flood.size > 5000) flood.clear(); return false; }
  return ++w.n > 1500; // a whole class on one school network stays far below this
}
const SESSION_DAYS = 30, ADMIN_SESSION_DAYS = 7, LAPTOP_ACCOUNTS = 2;
// Today's (UTC day = from 10 am Queensland time) and this month's usage, from Cloudflare's analytics. Cached 2 minutes.
let cfCache = { at: 0, v: null };
async function cfUsage(env) {
  if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID) return { connected: false };
  if (Date.now() - cfCache.at < 120000 && cfCache.v) return cfCache.v;
  const d = new Date(), day = d.toISOString().slice(0, 10), month = day.slice(0, 8) + '01';
  const q = 'query($a:String!,$d:Date!,$m:Date!,$db:String!){viewer{accounts(filter:{accountTag:$a}){'
    + 'today:d1AnalyticsAdaptiveGroups(limit:5,filter:{date_geq:$d,databaseId:$db}){sum{readQueries writeQueries rowsRead rowsWritten}} '
    + 'month:d1AnalyticsAdaptiveGroups(limit:40,filter:{date_geq:$m,databaseId:$db}){sum{rowsRead rowsWritten}} '
    + 'wToday:workersInvocationsAdaptive(limit:20,filter:{date_geq:$d,scriptName:"ec-revisions"}){sum{requests errors}} '
    + 'wMonth:workersInvocationsAdaptive(limit:100,filter:{date_geq:$m,scriptName:"ec-revisions"}){sum{requests errors}}}}}';
  try {
    const res = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { authorization: 'Bearer ' + env.CF_API_TOKEN, 'content-type': 'application/json' },
      body: JSON.stringify({ query: q, variables: { a: env.CF_ACCOUNT_ID, d: day, m: month, db: env.D1_DATABASE_ID || '' } }) });
    const j = await res.json(); const a = j && j.data && j.data.viewer && j.data.viewer.accounts && j.data.viewer.accounts[0];
    if (!a) return { connected: false, error: (j && j.errors && j.errors[0] && j.errors[0].message) || 'Cloudflare didn’t answer' };
    const add = (list, k) => (list || []).reduce((s, x) => s + ((x.sum && x.sum[k]) || 0), 0);
    cfCache = { at: Date.now(), v: { connected: true, day, requests: add(a.wToday, 'requests'), errors: add(a.wToday, 'errors'), rowsRead: add(a.today, 'rowsRead'), rowsWritten: add(a.today, 'rowsWritten'),
      monthRequests: add(a.wMonth, 'requests'), monthRowsRead: add(a.month, 'rowsRead'), monthRowsWritten: add(a.month, 'rowsWritten') } };
    return cfCache.v;
  } catch (e) { return { connected: false, error: 'Couldn’t reach Cloudflare' }; }
}
const PBKDF2_ITERATIONS = 100000; // the maximum Workers allows
const SUBJECTS = new Set(['maths', 'science', 'english']);
const TOPIC_DAY_MAX = 25; // right answers per topic per day that earn leaderboard points
const MAX_PROGRESS_BYTES = 256 * 1024;
// Names: 2–30 characters, letters, numbers, spaces and ' . _ - (so real names like "Sam O'Neil" work).
const USERNAME_RE = /^[A-Za-z0-9][A-Za-z0-9 '._-]{1,29}$/;
// the browser's ID (see acct.js), or null
const deviceOf_ = req => { const v = req.headers.get('x-ec-device') || ''; return /^[0-9a-f]{32}$/.test(v) ? v : null; };
// remember that this account uses this browser (at most one write an hour per account and browser). Accounts made
// before this existed get their "made on" browser set the first time they're seen.
async function seenOn(env, userId, dev) {
  if (!dev) return; const t = now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO user_devices (user_id, device, first_seen, last_seen) VALUES (?1, ?2, ?3, ?3) ON CONFLICT(user_id, device) DO UPDATE SET last_seen = excluded.last_seen WHERE last_seen < ?3 - 3600').bind(userId, dev, t),
    env.DB.prepare('UPDATE users SET made_on = ? WHERE id = ? AND made_on IS NULL').bind(dev, userId)
  ]);
}
const cleanName = s => String(s || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
const QLD_OFFSET = 10 * 3600; // Queensland is UTC+10 all year
const dayKey = t => new Date((t + QLD_OFFSET) * 1000).toISOString().slice(0, 10);
const deviceOf = req => { const ua = req.headers.get('user-agent') || ''; return /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'phone' : 'computer'; };
// Dashboard access: 'owner' (Beau), 'top' (Top tier admin) or 'custom' (an admin with the permissions Beau ticked). Otherwise null.
const staffRole = (user, env) => !user ? null : isAdmin(user, env) ? 'owner' : user.role === 'top' || user.role === 'custom' ? user.role : null;
const ROLE_NAME = { owner: 'Owner', top: 'Top tier admin', custom: 'Admin' };
// 🛠️ everything Beau can let an admin do
const PERMS = {
  chats: '💬 See chats and reports', chatDelete: '🗑️ Delete messages and pause chatting', chatApprove: '✅ Approve chats, restore messages and unpause chatting',
  studyOn: '📚 Turn study mode on', studyOff: '📚 Turn study mode off', feedback: '📝 See and sort feedback', news: '📰 Post news', names: '✏️ Change people’s names',
  exams: '📅 Exam dates and 🖨️ class reports', ratings: '⭐ Site ratings and 🧩 problem questions', broadcast: '📣 Message everyone', people: '👥 See everyone and the stats (view only)'
};
const TOP_PERMS = ['chats', 'chatDelete', 'chatApprove', 'studyOn', 'studyOff', 'feedback', 'news', 'names']; // Top tier admin: exactly what it always was
const BASIC_PERMS = ['chats', 'chatDelete', 'studyOn', 'feedback', 'news']; // what an old Basic admin could do
const cleanPerms = list => [...new Set((Array.isArray(list) ? list : []).map(String).filter(p => PERMS[p]))];
function permSet(user, env) {
  const role = staffRole(user, env); if (!role) return new Set();
  if (role === 'owner') return new Set(Object.keys(PERMS));
  if (role === 'top') return new Set(TOP_PERMS);
  let list = []; try { list = JSON.parse(user.perms || '[]'); } catch { list = []; } return new Set(cleanPerms(list));
}
// ⚡ Neon Rush is archived: admins, plus anyone Beau lets in
const canArcade = (user, env) => !!user && (isAdmin(user, env) || !!staffRole(user, env) || !!user.arcadeOk);
const isAdmin = (user, env) => !!user && user.username.toLowerCase() === String(env.ADMIN_USERNAME || '').toLowerCase();

const enc = new TextEncoder();
const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const fromHex = hex => new Uint8Array(hex.match(/.{2}/g).map(h => parseInt(h, 16)));
const now = () => Math.floor(Date.now() / 1000);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin', ...headers } });
}
const err = (status, message) => json({ error: message }, status);

async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: PBKDF2_ITERATIONS }, key, 256);
  return toHex(bits);
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const sha256 = async s => toHex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const randomHex = n => toHex(crypto.getRandomValues(new Uint8Array(n)));

function getCookie(req, name) {
  const c = req.headers.get('cookie') || '';
  for (const part of c.split(';')) { const [k, ...v] = part.trim().split('='); if (k === name) return v.join('='); }
  return null;
}
// Several accounts can be logged in at once in one browser (like Google). Each one has its own
// "slot" cookie: sid, sid1 … sid4. Every page sends the slot its tab is using in the x-ec-acct header.
const MAX_SLOTS = 5;
const slotOf = req => { const n = parseInt(req.headers.get('x-ec-acct') || '0', 10); return n >= 0 && n < MAX_SLOTS ? n : 0; };
const sidName = slot => slot ? 'sid' + slot : 'sid';
function sessionCookie(token, url, maxAge, slot = 0) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${sidName(slot)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

async function startSession(env, userId, url, slot = 0, days = SESSION_DAYS) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), userId, now() + days * 86400).run();
  // Tidy up: drop this user's expired sessions.
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(userId, now()).run();
  return sessionCookie(token, url, days * 86400, slot);
}
async function currentUser(req, env, slot = slotOf(req)) {
  const token = getCookie(req, sidName(slot)); if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const row = await env.DB.prepare('SELECT u.id, u.username, u.prev_name, u.role, u.perms, u.tester, u.teacher, u.focus_until, u.look, u.rewards_new, u.news_seen, u.home_chips, u.year, u.arcade_ok, u.pw_reset, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?').bind(await sha256(token)).first();
  if (!row || row.expires_at < now()) return null;
  return { pwReset: !!row.pw_reset, id: row.id, username: row.username, prevName: row.prev_name || null, role: row.role || null, perms: row.perms || null, tester: !!row.tester, teacher: !!row.teacher, focus_until: row.focus_until || 0, look: row.look || null, rewardsNew: row.rewards_new || null, newsSeen: row.news_seen || 0, homeChips: row.home_chips || null, year: row.year === 8 || row.year === 9 ? row.year : null, arcadeOk: !!row.arcade_ok, tokenHash: await sha256(token) };
}
// 🎉 look for newly unlocked rewards (at most every 90 seconds per person): after saving answers and while studying.
// Same numbers as the profile, minus leaderboard ranks (those unlock when the profile or leaderboard is opened).
// The very first check for someone just records what they already have, without pop-ups.
async function checkRewards(env, user) {
  if (isAdmin(user, env)) return;
  const t = now(), me = user.id;
  const u = await env.DB.prepare('SELECT rewards, rewards_at, rewards_new, rolls, ch_done FROM users WHERE id = ?').bind(me).first();
  if (!u || t - (u.rewards_at || 0) < 90) return;
  const [days, prog, pts, fr] = await env.DB.batch([
    env.DB.prepare('SELECT day, SUM(seconds) AS s FROM daily WHERE user_id = ? GROUP BY day ORDER BY day DESC LIMIT 400').bind(me),
    env.DB.prepare("SELECT subject, data FROM progress WHERE user_id = ? AND subject IN ('maths', 'science')").bind(me),
    env.DB.prepare('SELECT SUM(correct) AS c, SUM(booklet) AS b, SUM(qpts) AS q FROM points_daily WHERE user_id = ?').bind(me),
    env.DB.prepare("SELECT COUNT(*) AS n FROM dm_threads WHERE status = 'active' AND (a = ?1 OR b = ?1)").bind(me)
  ]);
  const D = Object.fromEntries(days.results.map(r => [r.day, r.s || 0])), today = dayKey(t), back = n => dayKey(t - n * 86400);
  let streak = 0; for (let i = (D[today] || 0) >= 60 ? 0 : 1; i < 400 && (D[back(i)] || 0) >= 60; i++) streak++;
  const secs = days.results.reduce((a, r) => a + (r.s || 0), 0);
  const st = { answered: 0, correct: 0, booklet: 0, exams: [], tried: { maths: new Set(), science: new Set() }, by: {} };
  prog.results.forEach(r => { let d = {}; try { d = JSON.parse(r.data); } catch { d = {}; } const m = mathsStats(d); st.answered += m.answered; st.correct += m.correct; st.booklet += m.bookletDone; st.by[r.subject] = m.correct;
    (Array.isArray(d.exams) ? d.exams : []).forEach(e => st.exams.push(e)); Object.entries(d.tstats || {}).forEach(([id, x]) => { if (x && x.a > 0 && st.tried[r.subject]) st.tried[r.subject].add(id); }); });
  const P = pts.results[0] || {};
  const SI = streakInfo(D);
  const rs = { correct: P.c || 0, answered: st.answered, streak, best: Math.max(SI.best, streak), days: SI.days, rolls: u.rolls || 0, chDone: u.ch_done || 0, hours: secs / 3600, exams: st.exams,
    explorer: Math.max(st.tried.maths.size / MATHS_TOPICS.length, st.tried.science.size / SCI_TOPICS.length) >= 1, booklet: st.booklet, friends: fr.results[0].n,
    points: Math.floor(secs / 60) + (P.q || 0) + (P.b || 0), weekRank: 0, allRank: 0, mathsCorrect: st.by.maths || 0, sciCorrect: st.by.science || 0,
    tester: user.tester, teacher: user.teacher, role: !!staffRole(user, env), owner: false };
  const kept = savedRewards(u.rewards), keepNow = keepIds(rewardStatus(rs, kept)), fresh = keepNow.filter(id => !kept.has(id));
  if (!fresh.length) { await env.DB.prepare('UPDATE users SET rewards_at = ? WHERE id = ?').bind(t, me).run(); return false; }
  let pending = []; try { pending = JSON.parse(u.rewards_new || '[]') || []; } catch { pending = []; }
  const show = u.rewards == null ? pending : [...new Set([...pending, ...fresh])]; // first check ever: no pop-ups for what they already had
  await env.DB.prepare('UPDATE users SET rewards = ?, rewards_new = ?, rewards_at = ? WHERE id = ?').bind(JSON.stringify([...new Set([...kept, ...keepNow])]), show.length ? JSON.stringify(show) : null, t, me).run();
  return show.length > 0;
}
async function readJson(req) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) throw new Error('Expected JSON');
  const text = await req.text(); if (text.length > MAX_PROGRESS_BYTES + 1024) throw new Error('Too large');
  return JSON.parse(text);
}

async function handleApi(req, env, url) {
  const path = url.pathname, method = req.method;
  if (flooding(req)) return err(429, 'Too many requests. Slow down a little.');
  // Block cross-site writes: browsers always send Origin on POST/PUT.
  if (method !== 'GET') { const origin = req.headers.get('origin'); if (origin && origin !== url.origin) return err(403, 'Cross-site request blocked'); }

  if (path === '/api/signup' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    // new accounts per device: plenty for a class signing up on one school network, but stops mass sign-ups
    const ik = await ipKey(req);
    if (await overLimit(env, 'signup:' + ik, 200, 3600, false) || await overLimit(env, 'signupday:' + ik, 500, 86400, false)) return err(429, 'Lots of accounts have been made from here recently. Try again later.');
    const username = cleanName(body.username), password = String(body.password || '');
    if (!USERNAME_RE.test(username)) return err(400, 'Names are 2–30 characters: letters, numbers, spaces, apostrophes, dots, dashes or underscores.');
    const nameOk = checkName(username, env.ADMIN_USERNAME);
    if (!nameOk.ok) { await logBlocked(env, null, 'new account name', 'name', username); return err(400, nameOk.message); }
    if (password.length < 8) return err(400, 'Passwords need at least 8 characters.');
    if (password.length > 200) return err(400, 'That password is too long.');
    // two new accounts per browser (Beau can let a browser make more)
    const dev = deviceOf_(req);
    if (!dev) return err(400, 'Reload the page and try again.');
    const [made, allow] = await env.DB.batch([
      env.DB.prepare('SELECT username FROM users WHERE made_on = ? ORDER BY id').bind(dev),
      env.DB.prepare('SELECT extra FROM device_allow WHERE device = ?').bind(dev)
    ]);
    if (made.results.length >= LAPTOP_ACCOUNTS + ((allow.results[0] || {}).extra || 0)) return err(403, 'This laptop has already made ' + made.results.length + ' accounts (' + made.results.map(r => r.username).join(', ') + '). Log in to one of those instead. Forgot the password? Tap “Forgot your password?”. Need another account? Ask Beau.');
    const exists = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
    if (exists) return err(409, 'That name is already taken. If two people share a name, add a last initial or a number (e.g. Sam Smith 2).');
    const year = +body.year === 8 || +body.year === 9 ? +body.year : null; // 🎓 the year they picked on the sign-up form
    const salt = randomHex(16); const hash = await hashPassword(password, salt);
    const res = await env.DB.prepare('INSERT INTO users (username, pass_hash, salt, created_at, last_login, login_count, last_seen, made_on, year) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)').bind(username, hash, salt, now(), now(), now(), dev, year).run();
    await seenOn(env, res.meta.last_row_id, dev);
    await env.DB.batch([env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind('signup:' + ik, now()), env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind('signupday:' + ik, now())]);
    const cookie = await startSession(env, res.meta.last_row_id, url, slotOf(req));
    return json({ username }, 201, { 'set-cookie': cookie });
  }

  // 🔑 Forgot password. A laptop only lists accounts linked to it (made or logged in on it).
  // The laptop that MADE an account can reset it straight away; anywhere else, Beau accepts a request,
  // which logs the waiting browser in so they can set a new password in Settings.
  if (path.startsWith('/api/pw-help/') && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const dev = deviceOf_(req); if (!dev) return err(400, 'Reload the page and try again.');
    const ik = await ipKey(req);
    const safe = u => u && !isAdmin(u, env) && !staffRole(u, env) && !u.teacher; // Beau, helpers and teachers ask Beau directly
    if (path === '/api/pw-help/accounts') {
      if (await overLimit(env, 'pwlist:' + dev, 30, 3600)) return err(429, 'Too many tries. Wait a bit and try again.');
      const rows = (await env.DB.prepare('SELECT u.id, u.username, u.role, u.teacher, u.made_on, MAX(d.last_seen) AS seen FROM users u LEFT JOIN user_devices d ON d.user_id = u.id AND d.device = ?1 WHERE u.made_on = ?1 OR d.device = ?1 GROUP BY u.id ORDER BY (u.made_on = ?1) DESC, seen DESC LIMIT 12').bind(dev).all()).results;
      return json({ accounts: rows.filter(safe).map(r => ({ name: r.username, made: r.made_on === dev })) });
    }
    const name = cleanName(body.name);
    const u = await env.DB.prepare('SELECT id, username, role, teacher, made_on FROM users WHERE username = ?').bind(name).first();
    if (path === '/api/pw-help/self') {
      if (await overLimit(env, 'pwself:' + dev, 5, 86400)) return err(429, 'Too many resets on this laptop today. Ask Beau instead.');
      if (!safe(u) || u.made_on !== dev) return err(403, 'Only the laptop that made this account can reset it here. Send Beau a request instead.');
      const pw = String(body.password || ''); if (pw.length < 8 || pw.length > 200) return err(400, 'Passwords need at least 8 characters.');
      const salt = randomHex(16);
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ?, pw_reset = 0, failed_logins = 0, locked_until = 0, last_login = ?, login_count = login_count + 1, last_seen = ? WHERE id = ?').bind(await hashPassword(pw, salt), salt, now(), now(), u.id),
        env.DB.prepare("INSERT INTO pw_requests (user_id, device, linked, status, created_at, decided_at) VALUES (?, ?, 2, 'self', ?, ?)").bind(u.id, dev, now(), now())
      ]);
      await seenOn(env, u.id, dev);
      return json({ username: u.username }, 200, { 'set-cookie': await startSession(env, u.id, url, slotOf(req)) });
    }
    if (path === '/api/pw-help/request') {
      if (await overLimit(env, 'pwreq:' + ik, 60, 86400, false) || await overLimit(env, 'pwreqd:' + dev, 3, 86400, false)) return err(429, 'You’ve sent a few requests today. Wait for Beau to answer.');
      if (!u) return err(404, 'There’s no account called “' + name.slice(0, 30) + '”. Check the spelling (it’s the name you log in with).');
      if (!safe(u)) return err(403, 'Ask Beau directly to reset this account.');
      const msg = String(body.message || '').trim().slice(0, 200);
      if (msg.length < 3) return err(400, 'Write a short message so Beau knows it’s you.');
      const ok = checkText(msg); if (!ok.ok) return err(400, ok.message);
      const linked = u.made_on === dev ? 2 : (await env.DB.prepare('SELECT 1 FROM user_devices WHERE user_id = ? AND device = ?').bind(u.id, dev).first()) ? 1 : 0;
      const token = randomHex(32);
      await env.DB.prepare("UPDATE pw_requests SET status = 'gone', decided_at = ? WHERE user_id = ? AND device = ? AND status = 'new'").bind(now(), u.id, dev).run();
      const r = await env.DB.prepare("INSERT INTO pw_requests (token_hash, user_id, device, linked, message, status, created_at) VALUES (?, ?, ?, ?, ?, 'new', ?)").bind(await sha256(token), u.id, dev, linked, msg, now()).run();
      await env.DB.batch([env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind('pwreq:' + ik, now()), env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind('pwreqd:' + dev, now())]);
      return json({ id: r.meta.last_row_id, token, name: u.username });
    }
    if (path === '/api/pw-help/status') {
      const token = String(body.token || ''); if (!/^[0-9a-f]{64}$/.test(token)) return err(400, 'Bad request');
      const q = await env.DB.prepare('SELECT id, user_id, status, created_at FROM pw_requests WHERE id = ? AND token_hash = ?').bind(+body.id || 0, await sha256(token)).first();
      if (!q || q.status === 'gone' || q.status === 'used') return json({ status: 'gone' });
      if (q.status === 'new' && now() - q.created_at > 3 * 86400) return json({ status: 'old' });
      if (q.status !== 'ok') return json({ status: q.status });
      // accepted: log this browser in once; they must set a new password in Settings
      const done = await env.DB.prepare("UPDATE pw_requests SET status = 'used' WHERE id = ? AND status = 'ok'").bind(q.id).run();
      if (!done.meta.changes) return json({ status: 'gone' });
      const who = await env.DB.prepare('SELECT username FROM users WHERE id = ?').bind(q.user_id).first(); if (!who) return json({ status: 'gone' });
      await env.DB.prepare('UPDATE users SET pw_reset = 1, failed_logins = 0, locked_until = 0, last_login = ?, login_count = login_count + 1, last_seen = ? WHERE id = ?').bind(now(), now(), q.user_id).run();
      await seenOn(env, q.user_id, dev);
      return json({ status: 'ok', username: who.username }, 200, { 'set-cookie': await startSession(env, q.user_id, url, slotOf(req)) });
    }
    return err(404, 'Not found');
  }

  if (path === '/api/login' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const username = cleanName(body.username), password = String(body.password || '');
    const ik = await ipKey(req);
    // wrong passwords per internet address: a whole school on one Wi-Fi makes typos, but nobody can keep guessing
    // (each account also locks for 5 minutes after 8 wrong tries)
    if (await overLimit(env, 'loginfail:' + ik, 250, 900, false)) return err(429, 'Too many wrong tries from here. Wait 15 minutes and try again.');
    // their current name, or the name they had before Beau changed it
    const user = (await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first()) || (await env.DB.prepare('SELECT * FROM users WHERE prev_name = ? COLLATE NOCASE').bind(username).first());
    if (!user) { await hashPassword(password, randomHex(16)); await hit(env, 'loginfail:' + ik); return err(401, 'Wrong username or password.'); }
    const adminTry = isAdmin(user, env);
    // Beau's account: a device gets only 5 wrong tries an hour. (There's no account-wide lock, so nobody can lock Beau out.)
    if (adminTry && await overLimit(env, 'adminfail:' + ik, 5, 3600, false)) { await adminLog(env, req, false); return err(429, 'Too many wrong tries. Wait an hour and try again.'); }
    if (!adminTry && user.locked_until > now()) return err(429, 'Too many wrong tries. Wait a few minutes and try again.');
    const hash = await hashPassword(password, user.salt);
    if (!safeEqual(hash, user.pass_hash)) {
      await hit(env, 'loginfail:' + ik);
      if (adminTry) { await hit(env, 'adminfail:' + ik); await adminLog(env, req, false); return err(401, 'Wrong username or password.'); }
      const fails = user.failed_logins + 1;
      await env.DB.prepare('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?').bind(fails >= 8 ? 0 : fails, fails >= 8 ? now() + 300 : 0, user.id).run();
      return err(401, 'Wrong username or password.');
    }
    await env.DB.prepare('UPDATE users SET failed_logins = 0, locked_until = 0, last_login = ?, login_count = login_count + 1, last_seen = ? WHERE id = ?').bind(now(), now(), user.id).run();
    if (adminTry) await adminLog(env, req, true); else await seenOn(env, user.id, deviceOf_(req));
    return json({ username: user.username }, 200, { 'set-cookie': await startSession(env, user.id, url, slotOf(req), adminTry ? ADMIN_SESSION_DAYS : SESSION_DAYS) });
  }

  // "Message everyone": the pop-up announcement every open page checks for (no login needed).
  if (path === '/api/broadcast' && method === 'GET') return json({ now: now(), notice: await liveNotice(env) });
  if (path === '/api/accounts' && method === 'GET') {
    // which accounts are logged in in this browser, and in which slot
    const out = [];
    for (let s = 0; s < MAX_SLOTS; s++) { const u = await currentUser(req, env, s); if (u) out.push({ slot: s, username: u.username }); }
    return json({ accounts: out, max: MAX_SLOTS });
  }
  const user = await currentUser(req, env);
  // A tab says which person it thinks it is. If a different person is now logged in on its slot
  // (another tab logged out and in as someone else), refuse, so it can't save into the wrong account.
  let expect = null; try { expect = decodeURIComponent(req.headers.get('x-ec-who') || ''); } catch { expect = null; }
  if (user && expect && expect !== user.username && expect !== user.prevName && path !== '/api/me') return err(401, 'Not logged in'); // (the old name still counts after Beau renames someone)
  if (path === '/api/me' && method === 'GET') {
    if (!user) return err(401, 'Not logged in');
    if (!isAdmin(user, env)) await seenOn(env, user.id, deviceOf_(req));
    const rows = await env.DB.prepare('SELECT subject, updated_at FROM progress WHERE user_id = ?').bind(user.id).all();
    const staffish = isAdmin(user, env) || !!user.teacher;
    return json({ pwReset: user.pwReset, year: user.year, needYear: !user.year && !staffish, arcade: canArcade(user, env), username: user.username, prevName: user.prevName, admin: isAdmin(user, env), role: staffRole(user, env), perms: [...permSet(user, env)], tester: user.tester, teacher: user.teacher, homeChips: (() => { try { return user.homeChips ? JSON.parse(user.homeChips) : null; } catch { return null; } })(), subjects: Object.fromEntries((rows.results || []).map(r => [r.subject, r.updated_at])) });
  }
  // 🎓 pick (or change) your own school year
  if (path === '/api/me/year' && method === 'POST') {
    if (!user) return err(401, 'Not logged in');
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const y = +b.year; if (y !== 8 && y !== 9) return err(400, 'Pick Year 8 or Year 9.');
    await env.DB.prepare('UPDATE users SET year = ? WHERE id = ?').bind(y, user.id).run();
    return json({ ok: true, year: y });
  }
  if (path === '/api/logout' && method === 'POST') {
    if (user) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(user.tokenHash).run();
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', url, 0, slotOf(req)) });
  }
  // One background check for every open page, once a minute: the pop-up from Beau, study mode and the red numbers
  // on the Chat button. (It replaces three separate checks, so the site uses far fewer requests.)
  if (path === '/api/live' && method === 'GET') {
    const out = { now: now(), notice: await liveNotice(env), study: null, chat: null, me: null };
    if (user) {
      out.me = { name: user.username, admin: isAdmin(user, env), role: staffRole(user, env), tester: !!user.tester, teacher: !!user.teacher, year: user.year, arcade: canArcade(user, env), look: lookView(user.look) };
      out.study = await studyPayload(env, user);
      out.news = { latest: await latestNewsId(env), seen: user.newsSeen || 0 }; // 📰 red dot when there's news you haven't seen
      out.chat = await liveChat(env, user);
      if (out.study.study) { out.chat.requests = 0; out.chat.unreadDm = 0; } // in study mode only Beau's messages count
      out.focus = focusOf(user);
      if (user.rewardsNew) { try { out.rewards = JSON.parse(user.rewardsNew).map(rewardPopup).filter(Boolean); } catch { out.rewards = []; } }
      if (out.focus.on) { out.chat.requests = 0; out.chat.unreadDm = 0; out.chat.beau = 0; } // 🎯 focus mode: no red numbers at all
      // a "rate the site" reminder: people who've already sent a ⭐ rating don't get it any more
      if (out.notice && out.notice.remind) {
        const [done, mins] = await env.DB.batch([env.DB.prepare('SELECT 1 AS d FROM surveys WHERE user_id = ? LIMIT 1').bind(user.id), env.DB.prepare('SELECT SUM(seconds) AS s FROM daily WHERE user_id = ?').bind(user.id)]);
        // already rated: no more reminders. Under 10 minutes of study (can't rate yet): a normal pop-up, shown once.
        out.notice = done.results.length ? null : (mins.results[0].s || 0) >= 600 || isAdmin(user, env) ? { ...out.notice, rate: true } : out.notice;
      }
    }
    return json(out);
  }
  if (!user) return err(401, 'Not logged in');
  // 🎉 the reward pop-ups have been shown
  // 📈 answer log, your stats, My mistakes and the 🎯 daily challenge
  const insight = await handleInsights(req, env, url, user); if (insight) return insight;
  if (path.startsWith('/api/arcade/')) { if (!canArcade(user, env)) return err(403, 'Neon Rush is put away for now. Only people Beau lets in can play it.'); const ar = await handleArcade(req, env, url, user); if (ar) return ar; } // 🕹️ just for fun: never touches points or study time
  const nws = await handleNews(req, env, url, user); if (nws) return nws; // 📰 News and 🏠 home shortcuts
  if (path === '/api/rewards/seen' && method === 'POST') { await env.DB.prepare('UPDATE users SET rewards_new = NULL WHERE id = ?').bind(user.id).run(); return json({ ok: true }); }
  // 🎨 choose your picture, frame and title (only from what you've unlocked)
  if (path === '/api/look' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const row = await env.DB.prepare('SELECT rewards, look FROM users WHERE id = ?').bind(user.id).first();
    const kept = savedRewards(row.rewards), flags = { tester: user.tester, teacher: user.teacher, role: !!staffRole(user, env), owner: isAdmin(user, env) };
    if ([b.a, b.f, b.t, b.t2].some(x => /^[aft]_x_/.test(String(x || '')))) { // 🎲 drop rewards: check the drops table too
      for (const x of (await env.DB.prepare('SELECT id FROM drops WHERE user_id = ? AND n > 0').bind(user.id).all()).results) { const r = rewardById(x.id); if (r) { kept.add(x.id); (DROP_UNLOCKS[r.rar] || []).forEach(i => kept.add(i)); } }
    }
    const cur = lookIds(row.look), next = { ...cur };
    for (const [k, pre] of [['a', 'a_'], ['f', 'f_'], ['t', 't_'], ['t2', 't_']]) {
      if (b[k] == null) continue; const id = String(b[k]);
      if (!id.startsWith(pre) || !canUse(id, kept, flags)) return err(403, 'You haven’t unlocked that yet.');
      next[k] = id;
    }
    // 🏷️🏷️ two titles: the slot you just set wins if they're the same; "no title" in slot 2 clears it
    if (b.t != null && next.t2 === next.t) delete next.t2;
    if (b.t2 != null && next.t2 === next.t) next.t = 't_none';
    if (next.t2 === 't_none') delete next.t2;
    delete next.tn; delete next.tn2;
    for (const [k, nk] of [['t', 'tn'], ['t2', 'tn2']]) if (next[k] && next[k].startsWith('t_x_')) { const d = await env.DB.prepare('SELECT n FROM drops WHERE user_id = ? AND id = ?').bind(user.id, next[k]).first(); if (d && d.n > 1) next[nk] = d.n; }
    await env.DB.prepare('UPDATE users SET look = ? WHERE id = ?').bind(JSON.stringify(next), user.id).run();
    return json({ ok: true, look: next, view: lookView(JSON.stringify(next)) });
  }
  // 🙈 hide or show yourself on the leaderboard
  if (path === '/api/leaderboard/hide' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    await env.DB.prepare('UPDATE users SET lb_hidden = ? WHERE id = ?').bind(b.hidden ? 1 : 0, user.id).run();
    return json({ ok: true, hidden: !!b.hidden });
  }
  // someone's public card (from the leaderboard): their name, look and unlocked rewards. No stats.
  const cardHidden = path.match(/^\/api\/card\/(\d+)$/);
  if (cardHidden && method === 'GET' && +cardHidden[1] !== user.id && !isAdmin(user, env)) {
    const hu = await env.DB.prepare('SELECT lb_hidden FROM users WHERE id = ?').bind(+cardHidden[1]).first();
    if (hu && hu.lb_hidden) return err(404, 'Not found');
  }
  const cardM = path.match(/^\/api\/card\/(\d+)$/);
  if (cardM && method === 'GET') {
    const r = await env.DB.prepare('SELECT username, look, rewards FROM users WHERE id = ?').bind(+cardM[1]).first(); if (!r) return err(404, 'No such person');
    const got = [...savedRewards(r.rewards)];
    return json({ name: r.username, look: lookView(r.look), count: got.length, pics: got.filter(id => id.startsWith('a_')) });
  }
  // 🎯 Focus mode, turned on by the student themselves: { minutes: 1-480 } or { forever: true } to turn it on, { off: true } to turn it off
  if (path === '/api/focus' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const m = Math.floor(+b.minutes || 0);
    const until = b.off ? 0 : b.forever ? -1 : m >= 1 && m <= 480 ? now() + m * 60 : null;
    if (until === null) return err(400, 'Pick between 1 minute and 8 hours.');
    await env.DB.prepare('UPDATE users SET focus_until = ? WHERE id = ?').bind(until, user.id).run();
    return json({ ok: true, focus: focusOf({ focus_until: until }) });
  }
  // Study mode: only Maths, Science and Play with friends. Students can ask Beau to turn it off.
  if (path === '/api/study' && method === 'GET') return json(await studyPayload(env, user));
  if (path === '/api/study/request' && method === 'POST') {
    const st = await studyState(env, user); if (!st.study) return json({ ok: true, study: false });
    if (st.requested) return json({ ok: true, pending: true });
    const n = await env.DB.prepare("SELECT created_at FROM messages WHERE user_id = ? AND from_admin = 1 AND body = '[study-declined]' ORDER BY id DESC LIMIT 1").bind(user.id).first();
    if (n && now() - n.created_at < 86400) return err(429, 'Beau said not yet. You can ask again tomorrow.');
    const t = now();
    await env.DB.batch([env.DB.prepare('UPDATE users SET study_req = ? WHERE id = ?').bind(t, user.id), env.DB.prepare("INSERT INTO messages (user_id, from_admin, body, created_at) VALUES (?, 0, '[study-request]', ?)").bind(user.id, t)]);
    return json({ ok: true, pending: true }, 201);
  }
  // 👩‍🏫 Teachers: their class (students they added) with each student's study time and scores. Never messages.
  if (path.startsWith('/api/teacher/')) {
    if (!user.teacher && !isAdmin(user, env) && !permSet(user, env).has('exams')) return err(403, 'Only teachers can see this. Ask Beau for a Teacher code.');
    return handleTeacher(req, env, url, user);
  }
  // 🚩 Report a mistake on a question (works in study mode too): goes to Beau's Feedback with the question attached
  if (path === '/api/report-question' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const WHY = { answer: 'The answer is wrong', working: 'The working is wrong', question: 'The question doesn’t make sense', typo: 'There’s a typo', other: 'Something else' };
    const subject = b.subject === 'science' ? 'science' : 'maths', why = WHY[b.why] ? b.why : 'other';
    const note = String(b.note || '').replace(/\r\n?/g, '\n').trim().slice(0, 400);
    if (note) { const f = isAdmin(user, env) ? checkOwner(note) : checkText(note); if (!f.ok) { await logBlocked(env, user.id, 'report a mistake', f.why, note); return err(422, f.message); } }
    const ctx = { gen: String(b.gen || '').slice(0, 40), topic: String(b.topic || '').slice(0, 20), name: String(b.gname || '').slice(0, 80), q: String(b.q || '').slice(0, 600), ans: String(b.ans || '').slice(0, 200) };
    if (!checkWords(ctx.q + ' ' + ctx.ans + ' ' + ctx.name).ok) return err(422, 'That couldn’t be sent.');
    const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM feedback WHERE user_id = ? AND created_at > ?').bind(user.id, now() - 86400).first();
    if (recent.n >= 30) return err(429, 'You’ve sent a lot of reports today. Thanks! Try again tomorrow.');
    await env.DB.prepare('INSERT INTO feedback (user_id, name, kind, subject, rating, message, created_at, context) VALUES (?, ?, ?, ?, 0, ?, ?, ?)')
      .bind(user.id, user.username, 'problem', subject, '🚩 ' + WHY[why] + (note ? ': ' + note : ''), now(), JSON.stringify(ctx)).run();
    return json({ ok: true }, 201);
  }
  if (STUDY_BLOCKED(path) && !isAdmin(user, env) && (await studyState(env, user)).study) {
    return json({ error: 'Study mode is on, so chatting with friends and feedback are turned off for now. You can still message Beau.', study: true }, 403);
  }
  const cm = await handleCommunity(req, env, url, user); if (cm) return cm;
  const gm = await handleGames(req, env, url, user); if (gm) return gm;

  // Your profile (only ever your own): study time and streak, leaderboard place, scores by topic, friends (a number) and messages
  if (path === '/api/profile' && method === 'GET') {
    const t = now(), me = user.id, today = dayKey(t), study = (await studyState(env, user)).study;
    const [u, days, all, prog, fr, thr, beau, beauN] = await env.DB.batch([
      env.DB.prepare('SELECT username, created_at, rewards, look, rolls, ch_done FROM users WHERE id = ?').bind(me),
      env.DB.prepare('SELECT day, SUM(seconds) AS s FROM daily WHERE user_id = ? GROUP BY day ORDER BY day DESC LIMIT 400').bind(me),
      env.DB.prepare('SELECT SUM(seconds) AS s FROM daily WHERE user_id = ?').bind(me),
      env.DB.prepare('SELECT subject, data FROM progress WHERE user_id = ?').bind(me),
      env.DB.prepare("SELECT COUNT(*) AS n FROM dm_threads WHERE status = 'active' AND (a = ?1 OR b = ?1)").bind(me),
      env.DB.prepare(`SELECT t.id, u.username AS name, u.last_seen AS seen,
        (SELECT CASE WHEN body LIKE '[game:%' THEN '🎮 Game invite' ELSE body END FROM dm_messages WHERE thread_id = t.id AND hidden = 0 ORDER BY id DESC LIMIT 1) AS last,
        (SELECT MAX(created_at) FROM dm_messages WHERE thread_id = t.id AND hidden = 0) AS at,
        (SELECT COUNT(*) FROM dm_messages m WHERE m.thread_id = t.id AND m.user_id != ?1 AND m.hidden = 0 AND m.id > (CASE WHEN t.a = ?1 THEN t.a_read ELSE t.b_read END)) AS unread
        FROM dm_threads t JOIN users u ON u.id = (CASE WHEN t.a = ?1 THEN t.b ELSE t.a END) WHERE (t.a = ?1 OR t.b = ?1) AND t.status = 'active'`).bind(me),
      env.DB.prepare('SELECT body, from_admin, created_at FROM messages WHERE user_id = ? ORDER BY id DESC LIMIT 1').bind(me),
      env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE user_id = ? AND from_admin = 1 AND read_at IS NULL').bind(me)
    ]);
    const D = Object.fromEntries(days.results.map(r => [r.day, r.s || 0])), back = n => dayKey(t - n * 86400);
    const last14 = Array.from({ length: 14 }, (_, i) => ({ day: back(13 - i), s: D[back(13 - i)] || 0 }));
    let streak = 0; for (let i = D[today] >= 60 ? 0 : 1; i < 400 && (D[back(i)] || 0) >= 60; i++) streak++;
    const NAMES = { maths: Object.fromEntries(MATHS_TOPICS.map(x => [x.id, x.name])), science: Object.fromEntries(SCI_TOPICS.map(x => [x.id, x.name])) };
    const topics = [];
    prog.results.forEach(r => { let d = {}; try { d = JSON.parse(r.data); } catch { d = {}; } Object.entries(d.tstats || {}).forEach(([id, x]) => { if (x && x.a > 0 && NAMES[r.subject] && NAMES[r.subject][id]) topics.push({ subject: r.subject, id, name: NAMES[r.subject][id], a: x.a, c: Math.min(x.c || 0, x.a) }); }); });
    // 🏅 badges, worked out from saved progress, study time and friends
    const stats = { answered: 0, correct: 0, bookletDone: 0, exams: [], tried: { maths: new Set(), science: new Set() }, bySubj: {} };
    prog.results.forEach(r => { let d0 = {}; try { d0 = JSON.parse(r.data); } catch { d0 = {}; } const m = mathsStats(d0); stats.answered += m.answered; stats.correct += m.correct; stats.bookletDone += m.bookletDone; stats.bySubj[r.subject] = m.correct;
      (Array.isArray(d0.exams) ? d0.exams : []).forEach(e => stats.exams.push(e)); Object.entries(d0.tstats || {}).forEach(([id, x]) => { if (x && x.a > 0 && stats.tried[r.subject]) stats.tried[r.subject].add(id); }); });
    const hours = (all.results[0].s || 0) / 3600;
    const allTopics = s => s === 'maths' ? MATHS_TOPICS.length : SCI_TOPICS.length;
    const B = (icon, name, desc, have, need) => ({ icon, name, desc, earned: have >= need, have: Math.min(have, need), need });
    const badges = [
      B('🌱', 'First steps', 'Answer your first question', stats.answered, 1),
      B('🎯', 'Sharp shooter', 'Get 50 answers right', stats.correct, 50),
      B('💯', 'Century', 'Answer 100 questions', stats.answered, 100),
      B('🧠', 'Brainiac', 'Answer 500 questions', stats.answered, 500),
      B('🔥', 'On a roll', 'Study 3 days in a row', streak, 3),
      B('⚡', 'Week warrior', 'Study 7 days in a row', streak, 7),
      B('🏔️', 'Unstoppable', 'Study 14 days in a row', streak, 14),
      B('⏱️', 'First hour', 'Study for 1 hour in total', Math.floor(hours * 10) / 10, 1),
      B('📚', 'Bookworm', 'Study for 5 hours in total', Math.floor(hours * 10) / 10, 5),
      B('🏅', 'Dedicated', 'Study for 10 hours in total', Math.floor(hours * 10) / 10, 10),
      B('📝', 'Test taker', 'Finish a timed test', stats.exams.length, 1),
      B('🏁', 'Speedrunner', 'Finish a speedrun (5 minutes or less)', stats.exams.filter(e => e.lim > 0 && e.lim <= 5).length, 1),
      B('🌟', 'Top marks', 'Score 90% or more on a test of 10+ questions', stats.exams.filter(e => (e.n || 0) >= 10 && (e.p || 0) >= 90).length, 1),
      B('🗺️', 'Explorer', 'Practise every topic in Maths or Science', Math.max(stats.tried.maths.size / allTopics('maths'), stats.tried.science.size / allTopics('science')) >= 1 ? 1 : 0, 1),
      B('📘', 'Booklet boss', 'Mark 50 booklet questions', stats.bookletDone, 50),
      B('🤝', 'Friendly', 'Make a friend', fr.results[0].n, 1)
    ];
    if (user.tester) badges.push(B('🧪', 'Official tester', 'Helped test EC Revisions', 1, 1));
    const lbW = await leaderboard(env, me, 'week', isAdmin(user, env)), lb = { week: lbW.me, all: (await leaderboard(env, me, 'all', isAdmin(user, env))).me, ever: (await leaderboard(env, me, 'ever', isAdmin(user, env))).me, hidden: lbW.meHidden, season: SEASON_NAME };
    // 🎨 rewards: worked out from the same numbers, and anything unlocked before stays unlocked
    const role_ = staffRole(user, env), u0 = u.results[0], kept = savedRewards(u0.rewards);
    const SI = streakInfo(D);
    const rs = { correct: lb.all ? lb.all.correct : stats.correct, answered: stats.answered, streak, best: Math.max(SI.best, streak), days: SI.days, rolls: u0.rolls || 0, chDone: u0.ch_done || 0, hours, exams: stats.exams,
      explorer: Math.max(stats.tried.maths.size / allTopics('maths'), stats.tried.science.size / allTopics('science')) >= 1, booklet: stats.bookletDone, friends: fr.results[0].n,
      points: lb.ever ? lb.ever.points : 0, weekRank: lb.week ? lb.week.rank : 0, allRank: lb.all ? lb.all.rank : 0, mathsCorrect: stats.bySubj.maths || 0, sciCorrect: stats.bySubj.science || 0,
      tester: user.tester, teacher: user.teacher, role: !!role_, owner: isAdmin(user, env) };
    // 🎲 lucky drops always count (from the drops table), even if a save ever missed one
    const DS = await dropSummary(env, me), saved0 = new Set(kept);
    DS.list.forEach(x => { if (x.n) { kept.add(x.id); (DROP_UNLOCKS[x.rar] || []).forEach(i => kept.add(i)); } });
    const rewards = rewardStatus(rs, kept), keepNow = keepIds(rewards);
    const fresh = keepNow.filter(id => !saved0.has(id));
    if (fresh.length) await env.DB.prepare('UPDATE users SET rewards = ?, rewards_new = ? WHERE id = ?').bind(JSON.stringify([...new Set([...kept, ...keepNow])]), u0.rewards == null ? null : JSON.stringify(fresh), me).run();
    const NOTE = { '[unlock-request]': '🔔 You asked to unlock the booklet', '[unlock-allowed]': '✅ Beau unlocked the booklet', '[unlock-declined]': 'Beau said not yet', '[chat-request]': '🙋 You asked to use Chat', '[chat-allowed]': '✅ Beau let you into Chat', '[chat-declined]': 'Beau said not yet', '[chat-removed]': 'Chat turned off', '[study-request]': '📚 You asked to leave study mode', '[study-allowed]': '✅ Study mode off', '[study-declined]': 'Beau said not yet' };
    const b0 = beau.results[0];
    const tch = await env.DB.prepare('SELECT u.username AS name FROM teacher_students ts JOIN users u ON u.id = ts.teacher_id WHERE ts.student_id = ? ORDER BY u.username').bind(me).all();
    return json({ now: t, name: u.results[0].username, joined: u.results[0].created_at, rewards, groups: GROUPS, track: { correct: rs.correct, best: rs.best, days: rs.days, minutes: Math.floor(rs.hours * 60) }, drops: DS, look: lookIds(u0.look), lookView: lookView(u0.look), study, teacher: user.teacher, teachers: tch.results.map(x => x.name), role: staffRole(user, env), roleName: ROLE_NAME[staffRole(user, env)] || null, tester: user.tester, booklet: await hasUnlock(env, user, 'theory'),
      time: { today: D[today] || 0, week: Array.from({ length: 7 }, (_, i) => D[back(i)] || 0).reduce((a, x) => a + x, 0), all: all.results[0].s || 0, last14, streak },
      leaderboard: lb, topics, friends: fr.results[0].n, badges: badges.concat(lb && lb.week && lb.week.rank <= 3 ? [B('🏆', 'Podium', 'Top 3 on this week’s leaderboard', 1, 1)] : []),
      messages: { beau: { last: b0 ? (NOTE[b0.body] || b0.body) : null, mine: b0 ? !b0.from_admin : false, at: b0 ? b0.created_at : null, unread: beauN.results[0].n },
        chats: study ? [] : thr.results.map(r => ({ id: r.id, name: r.name, last: r.last, at: r.at || 0, unread: r.unread, online: t - (r.seen || 0) < 180 })).sort((a, b) => (b.unread - a.unread) || (b.at - a.at)) } });
  }
  if (path === '/api/ping' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const subject = String(body.subject || ''), visit = String(body.visit || '');
    if (!SUBJECTS.has(subject) || !/^[0-9a-f]{16,64}$/.test(visit)) return err(400, 'Bad request');
    const id = user.id + ':' + visit, t = now();
    const row = await env.DB.prepare('SELECT last_seen FROM visits WHERE id = ?').bind(id).first();
    let add = 0;
    if (!row) {
      const open = await env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE user_id = ? AND started_at > ?').bind(user.id, t - 3600).first();
      if (open.n >= 30) return json({ ok: true, counted: 0 }); // no flood of made-up visits
      await env.DB.prepare('INSERT INTO visits (id, user_id, subject, started_at, last_seen, seconds, device) VALUES (?, ?, ?, ?, ?, 0, ?)').bind(id, user.id, subject, t, t, deviceOf(req)).run();
    } else {
      const gap = t - row.last_seen;
      if (gap < 10) return json({ ok: true });
      // Pings come every minute while someone is active; a longer gap means they were away, so it isn't counted.
      add = gap <= 150 ? Math.min(gap, 75) : 0;
      // One clock per person: two tabs (or made-up pings) can't count the same minute twice
      const clk = await env.DB.prepare('SELECT study_clock FROM users WHERE id = ?').bind(user.id).first();
      add = Math.max(0, Math.min(add, t - ((clk && clk.study_clock) || 0)));
      await env.DB.prepare('UPDATE visits SET last_seen = ?, seconds = seconds + ? WHERE id = ?').bind(t, add, id).run();
    }
    const stmts = [env.DB.prepare('UPDATE users SET last_seen = ?, last_subject = ?' + (add > 0 ? ', study_clock = ?' : '') + ' WHERE id = ?').bind(...(add > 0 ? [t, subject, t, user.id] : [t, subject, user.id]))];
    if (add > 0) stmts.push(env.DB.prepare('INSERT INTO daily (user_id, day, subject, seconds) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, day, subject) DO UPDATE SET seconds = seconds + excluded.seconds').bind(user.id, dayKey(t), subject, add));
    await env.DB.batch(stmts);
    if (add > 0) await checkRewards(env, user); // study time can unlock rewards too
    if (add > 0) { try { await checkOnlineRecord(env); } catch (e) { console.error('online record', e); } } // 📊 most people studying at once
    return json({ ok: true, counted: add });
  }

  if (path === '/api/unlock/theory' && method === 'GET') {
    const unlocked = await hasUnlock(env, user, 'theory');
    return json({ unlocked, requested: !unlocked && (await lastUnlockNote(env, user.id)) === REQ_ASK });
  }
  // "Ask Beau to unlock it": a request in Message Beau that Beau can allow with one tap
  if (path === '/api/unlock/request' && method === 'POST') {
    if (await hasUnlock(env, user, 'theory')) return json({ ok: true, unlocked: true });
    if (isAdmin(user, env)) return err(400, 'You’re the admin.');
    const lastNote = await env.DB.prepare('SELECT body, created_at FROM messages WHERE user_id = ? AND ((body = ? AND from_admin = 0) OR (body IN (?, ?) AND from_admin = 1)) ORDER BY id DESC LIMIT 1').bind(user.id, REQ_ASK, REQ_YES, REQ_NO).first();
    if (lastNote && lastNote.body === REQ_ASK) return json({ ok: true, pending: true });
    if (lastNote && lastNote.body === REQ_NO && now() - lastNote.created_at < 86400) return err(429, 'Beau said not yet. You can ask again tomorrow, or send Beau a message.');
    await env.DB.prepare('INSERT INTO messages (user_id, from_admin, body, created_at) VALUES (?, 0, ?, ?)').bind(user.id, REQ_ASK, now()).run();
    return json({ ok: true, pending: true }, 201);
  }
  if (path === '/api/unlock' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    if (await hasUnlock(env, user, 'theory')) return json({ ok: true, already: true });
    const t = now();
    const fails = await env.DB.prepare('SELECT COUNT(*) AS n FROM unlock_attempts WHERE user_id = ? AND at > ?').bind(user.id, t - 3600).first();
    if (fails.n >= 5) return err(429, 'Too many wrong codes. Wait an hour and try again.');
    const ik = await ipKey(req); // and per device, so making lots of accounts doesn't give more guesses
    if (await overLimit(env, 'codefail:' + ik, 15, 3600, false)) return err(429, 'Too many wrong codes from here. Wait an hour and try again.');
    const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const fail = async msg => { await env.DB.batch([env.DB.prepare('INSERT INTO unlock_attempts (user_id, at) VALUES (?, ?)').bind(user.id, t), env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind('codefail:' + ik, t)]); return err(400, msg + ' (' + (4 - fails.n) + ' tries left this hour)'); };
    if (!/^[A-Z0-9]{5}$/.test(code)) return fail('Codes are 5 letters and numbers.');
    const row = await env.DB.prepare("SELECT code, feature, redeemed_by FROM codes WHERE code = ? AND feature = 'theory'").bind(code).first();
    if (!row) return fail('That isn’t a booklet code. (Other codes go in your profile.)');
    if (row.redeemed_by !== null) return fail('That code has already been used.');
    const r = await useCode(env, user, row, t); if (r.error) return err(400, r.error);
    return json({ ok: true });
  }
  // 🎟️ Codes typed into your profile: booklet, Top tier admin, Basic admin or Official tester
  if (path === '/api/code' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const t = now();
    const fails = await env.DB.prepare('SELECT COUNT(*) AS n FROM unlock_attempts WHERE user_id = ? AND at > ?').bind(user.id, t - 3600).first();
    if (fails.n >= 5) return err(429, 'Too many wrong codes. Wait an hour and try again.');
    const ik = await ipKey(req);
    if (await overLimit(env, 'codefail:' + ik, 15, 3600, false)) return err(429, 'Too many wrong codes from here. Wait an hour and try again.');
    const fail = async msg => { await env.DB.batch([env.DB.prepare('INSERT INTO unlock_attempts (user_id, at) VALUES (?, ?)').bind(user.id, t), env.DB.prepare('INSERT INTO rate_hits (k, at) VALUES (?, ?)').bind('codefail:' + ik, t)]); return err(400, msg + ' (' + (4 - fails.n) + ' tries left this hour)'); };
    const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z0-9]{5}$/.test(code)) return fail('Codes are 5 letters and numbers.');
    const row = await env.DB.prepare('SELECT code, feature, redeemed_by FROM codes WHERE code = ?').bind(code).first();
    if (!row || !CODE_TYPES[row.feature]) return fail('That code isn’t right.');
    if (row.redeemed_by !== null) return fail('That code has already been used.');
    const r = await useCode(env, user, row, t); if (r.error) return err(400, r.error);
    return json({ ok: true, type: row.feature, message: r.message });
  }
  // 📗 English (Hugo Cabret study pack): open to everyone who is logged in (no code needed)
  if (path === '/api/english' && method === 'GET') {
    return new Response(JSON.stringify(HUGO), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' } });
  }
  if (path === '/api/theory' && method === 'GET') {
    if (!(await hasUnlock(env, user, 'theory'))) return err(403, 'Locked. Enter a code to unlock the completed booklet.');
    // the completed booklet, page by page: each page's questions (Minimal and Extra info); pictures come from /api/theory/page/:n
    const rows = await env.DB.prepare("SELECT body, updated_at FROM content WHERE key LIKE 'bk-%' ORDER BY ord").all();
    const ver = rows.results.reduce((a, r) => Math.max(a, r.updated_at), 0);
    return new Response('{"ver":' + ver + ',"pages":[' + rows.results.map(r => r.body).join(',') + ']}', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' } });
  }
  const tp = path.match(/^\/api\/theory\/page\/(\d{1,2})$/);
  if (tp && method === 'GET') {
    if (!(await hasUnlock(env, user, 'theory'))) return err(403, 'Locked. Enter a code to unlock the completed booklet.');
    const rows = await env.DB.prepare('SELECT body FROM content WHERE key LIKE ? ORDER BY key').bind('img-' + tp[1].padStart(2, '0') + '-%').all();
    if (!rows.results.length) return err(404, 'No such page');
    const bin = atob(rows.results.map(r => r.body).join(''));
    const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    // private: only this browser may keep it; the page asks with ?v=<version>, so a new upload is fetched fresh
    return new Response(bytes, { headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=2592000', 'x-content-type-options': 'nosniff' } });
  }

  // ⭐ Rate the site: only accounts with 10+ minutes of study time (so people have actually tried the site)
  const SURVEY_MINS = 10;
  const studyMins = async () => Math.floor((((await env.DB.prepare('SELECT SUM(seconds) AS s FROM daily WHERE user_id = ?').bind(user.id).first()) || {}).s || 0) / 60);
  if (path === '/api/survey' && method === 'GET') {
    const mins = await studyMins(), ok = isAdmin(user, env) || mins >= SURVEY_MINS;
    return json({ ok, mins, need: SURVEY_MINS });
  }
  // ⭐ Rate the site: stars plus five short answers, filtered like everything else
  if (path === '/api/survey' && method === 'POST') {
    if (!isAdmin(user, env)) { const mins = await studyMins(); if (mins < SURVEY_MINS) return err(403, 'You need ' + SURVEY_MINS + ' minutes of study time to rate the site. You have ' + mins + ' so far.'); }
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const stars = Math.floor(+b.stars || 0); if (stars < 1 || stars > 5) return err(400, 'Pick 1 to 5 stars first.');
    const F = [['liked', 'what you liked'], ['disliked', 'what you didn’t like'], ['add_idea', 'what you would add'], ['control', 'what you would do in control'], ['other', 'anything else']];
    const v = {};
    for (const [k, label] of F) {
      const s = String(b[k] || '').replace(/\r\n?/g, '\n').trim().slice(0, 600); v[k] = s || null;
      if (s) { const f = isAdmin(user, env) ? checkOwner(s) : checkText(s); if (!f.ok) { await logBlocked(env, user.id, 'rate the site (' + label + ')', f.why, s); return err(422, 'In “' + label + '”: ' + f.message); } }
    }
    const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM surveys WHERE user_id = ? AND created_at > ?').bind(user.id, now() - 86400).first();
    if (recent.n >= 3) return err(429, 'You’ve already rated the site 3 times today. Thanks! Try again tomorrow.');
    await env.DB.prepare('INSERT INTO surveys (user_id, name, stars, liked, disliked, add_idea, control, other, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(user.id, user.username, stars, v.liked, v.disliked, v.add_idea, v.control, v.other, now()).run();
    return json({ ok: true }, 201);
  }
  if (path === '/api/feedback' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const kind = String(body.kind || ''), subject = String(body.subject || ''), rating = Math.round(+body.rating || 0), message = String(body.message || '').trim();
    if (!['problem', 'idea', 'question', 'compliment', 'other'].includes(kind)) return err(400, 'Pick what kind of feedback it is.');
    if (!['maths', 'science', 'site'].includes(subject)) return err(400, 'Pick which part of the site it’s about.');
    if (rating < 0 || rating > 5) return err(400, 'Bad rating');
    if (message.length < 3) return err(400, 'Write a little bit about it first.');
    if (message.length > 2000) return err(400, 'That’s too long. Keep it under 2000 characters.');
    const ff = isAdmin(user, env) ? checkOwner(message) : checkText(message); if (!ff.ok) { await logBlocked(env, user.id, 'feedback', ff.why, message); return err(422, ff.message); }
    const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM feedback WHERE user_id = ? AND created_at > ?').bind(user.id, now() - 86400).first();
    if (recent.n >= 20) return err(429, 'You’ve sent a lot of feedback today. Thanks! Try again tomorrow.');
    await env.DB.prepare('INSERT INTO feedback (user_id, name, kind, subject, rating, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(user.id, user.username, kind, subject, rating, message, now()).run();
    return json({ ok: true }, 201);
  }

  // "Message Beau" chat. GET returns the conversation (and marks Beau's replies read when read=1).
  if (path === '/api/messages/unread' && method === 'GET') {
    if (isAdmin(user, env)) { const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE from_admin = 0 AND read_at IS NULL').first(); return json({ unread: r.n || 0, admin: true }); }
    const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE user_id = ? AND from_admin = 1 AND read_at IS NULL').bind(user.id).first();
    return json({ unread: r.n || 0, admin: false });
  }
  if (path === '/api/messages' && method === 'GET') {
    const after = Math.max(0, parseInt(url.searchParams.get('after') || '0', 10) || 0);
    const rows = await env.DB.prepare('SELECT id, from_admin, body, created_at, read_at FROM messages WHERE user_id = ? AND id > ? ORDER BY id LIMIT 500').bind(user.id, after).all();
    if (url.searchParams.get('read') === '1') await env.DB.prepare('UPDATE messages SET read_at = ? WHERE user_id = ? AND from_admin = 1 AND read_at IS NULL').bind(now(), user.id).run();
    return json({ messages: rows.results.map(r => ({ id: r.id, mine: !r.from_admin, body: r.body, at: r.created_at, read: !!r.read_at })), admin: isAdmin(user, env) });
  }
  if (path === '/api/messages' && method === 'POST') {
    if (isAdmin(user, env)) return err(400, 'Reply to people from the dashboard.');
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const text = String(body.body || '').replace(/\r\n?/g, '\n').trim();
    if (!text) return err(400, 'Type a message first.');
    if (text.length > 1000) return err(400, 'Messages can be up to 1000 characters.');
    if (FAKE_NOTE.test(text)) return err(400, 'That message can’t be sent. Type it a different way.');
    let fm = checkText(text);
    if (fm.ok) { const rec = await env.DB.prepare('SELECT body FROM messages WHERE user_id = ? AND from_admin = 0 AND created_at > ? ORDER BY id DESC LIMIT 8').bind(user.id, now() - 180).all(); fm = checkPieces(rec.results.map(x => x.body).reverse(), text); }
    if (!fm.ok) { await logBlocked(env, user.id, 'Message Beau', fm.why, text); return err(422, fm.message); }
    const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE user_id = ? AND from_admin = 0 AND created_at > ?').bind(user.id, now() - 3600).first();
    if (recent.n >= 30) return err(429, 'That’s a lot of messages. Wait a little and try again.');
    const r = await env.DB.prepare('INSERT INTO messages (user_id, from_admin, body, created_at) VALUES (?, 0, ?, ?)').bind(user.id, text, now()).run();
    return json({ ok: true, id: r.meta.last_row_id }, 201);
  }

  if (path.startsWith('/api/admin/')) {
    const role = staffRole(user, env);
    if (!role) return err(403, 'Only the site admin can see this.');
    return handleAdmin(req, env, path, method, user, role, permSet(user, env));
  }

  const m = path.match(/^\/api\/progress\/([a-z]+)$/);
  if (m) {
    const subject = m[1]; if (!SUBJECTS.has(subject)) return err(404, 'Unknown subject');
    if (method === 'GET') {
      const row = await env.DB.prepare('SELECT data, updated_at FROM progress WHERE user_id = ? AND subject = ?').bind(user.id, subject).first();
      return json({ data: row ? JSON.parse(row.data) : {}, updated_at: row ? row.updated_at : 0 });
    }
    if (method === 'PUT') {
      let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
      if (!body || typeof body.data !== 'object' || Array.isArray(body.data)) return err(400, 'Bad request');
      const text = JSON.stringify(body.data); if (text.length > MAX_PROGRESS_BYTES) return err(413, 'Progress is too large');
      const t = now();
      const old = await env.DB.prepare('SELECT data, updated_at FROM progress WHERE user_id = ? AND subject = ?').bind(user.id, subject).first();
      let before = null; try { before = old ? JSON.parse(old.data) : null; } catch { before = null; }
      await env.DB.prepare('INSERT INTO progress (user_id, subject, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, subject) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').bind(user.id, subject, text, t).run();
      if (subject === 'english') return json({ ok: true, updated_at: t }); // English: quiz, flashcards and drafts (points come from study time)
      // leaderboard: newly correct answers, and booklet answers marked right beyond your best so far (no farming by re-marking)
      const was = mathsStats(before), now_ = mathsStats(body.data);
      const bb = await env.DB.prepare('SELECT best FROM booklet_best WHERE user_id = ? AND subject = ?').bind(user.id, subject).first();
      const best = bb ? bb.best : was.bookletRight;
      if (!bb || now_.bookletRight > best) await env.DB.prepare('INSERT INTO booklet_best (user_id, subject, best) VALUES (?, ?, ?) ON CONFLICT(user_id, subject) DO UPDATE SET best = MAX(best, excluded.best)').bind(user.id, subject, Math.max(best, now_.bookletRight)).run();
      // right answers that earn points: per topic, only answers beyond the most ever saved for that topic (so nothing
      // counts twice), at most 25 per topic per day, and no faster than about one every 3 seconds since the last save
      const day = dayKey(t), tsNow = (body.data && body.data.tstats) || {};
      const [bestRows, dayRows] = await env.DB.batch([
        env.DB.prepare('SELECT topic, best, bestp FROM topic_best WHERE user_id = ? AND subject = ?').bind(user.id, subject),
        env.DB.prepare('SELECT topic, n FROM topic_daily WHERE user_id = ? AND day = ? AND subject = ?').bind(user.id, day, subject)
      ]);
      const BEST = Object.fromEntries(bestRows.results.map(r => [r.topic, r.best])), BESTP = Object.fromEntries(bestRows.results.map(r => [r.topic, r.bestp || 0])), DAY = Object.fromEntries(dayRows.results.map(r => [r.topic, r.n]));
      const tsBefore = (before && before.tstats) || {};
      let budget = old ? Math.min(100, Math.ceil((t - (old.updated_at || 0)) / 3) + 2) : 20;
      const writes = []; let credited = 0, qpts = 0;
      for (const [topic, st] of Object.entries(tsNow)) {
        if (!/^[A-Za-z0-9]{1,6}$/.test(topic) || !st) continue;
        const c = Math.max(0, Math.floor(+st.c || 0)), top = Math.max(BEST[topic] ?? 0, Math.floor(+((tsBefore[topic] || {}).c) || 0));
        if (c <= top) continue;
        const give = Math.max(0, Math.min(c - top, TOPIC_DAY_MAX - (DAY[topic] || 0), budget));
        // question points (1-5 each by difficulty, saved by the page as st.p): only new ones, at most 5 per answer that counts
        const p = Math.max(0, Math.floor(+st.p || 0)), topP = Math.max(BESTP[topic] || 0, Math.floor(+((tsBefore[topic] || {}).p) || 0));
        const gotP = st.p == null ? give : Math.min(Math.max(0, p - topP), 5 * give); // old pages without st.p: 1 point each
        writes.push(env.DB.prepare('INSERT INTO topic_best (user_id, subject, topic, best, bestp) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, subject, topic) DO UPDATE SET best = MAX(best, excluded.best), bestp = MAX(bestp, excluded.bestp)').bind(user.id, subject, topic, c, p));
        if (give > 0) { credited += give; budget -= give; qpts += gotP; writes.push(env.DB.prepare('INSERT INTO topic_daily (user_id, day, subject, topic, n) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, day, subject, topic) DO UPDATE SET n = n + excluded.n').bind(user.id, day, subject, topic, give)); }
      }
      if (writes.length) await env.DB.batch(writes);
      await addPoints(env, user.id, { correct: 0, bookletRight: 0 }, { correct: credited, bookletRight: 0 }, Math.max(0, now_.bookletRight - best), qpts);
      const newRewards = await checkRewards(env, user);
      return json({ ok: true, updated_at: t, rewards: !!newRewards });
    }
  }

  if (path === '/api/password' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const row = await env.DB.prepare('SELECT pass_hash, salt FROM users WHERE id = ?').bind(user.id).first();
    if (!user.pwReset && !safeEqual(await hashPassword(String(body.current || ''), row.salt), row.pass_hash)) return err(401, 'Your current password is wrong.');
    const next = String(body.next || ''); if (next.length < 8 || next.length > 200) return err(400, 'Passwords need at least 8 characters.');
    const salt = randomHex(16);
    await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ?, pw_reset = 0 WHERE id = ?').bind(await hashPassword(next, salt), salt, user.id).run();
    // after a forgot-password reset, other devices stay logged in (Beau's choice); a normal change logs them out
    if (!user.pwReset) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(user.id, user.tokenHash).run();
    return json({ ok: true, others: !user.pwReset });
  }
  if (path === '/api/delete-account' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const row = await env.DB.prepare('SELECT pass_hash, salt FROM users WHERE id = ?').bind(user.id).first();
    if (!safeEqual(await hashPassword(String(body.password || ''), row.salt), row.pass_hash)) return err(401, 'That password is wrong.');
    await env.DB.batch([
      env.DB.prepare('UPDATE codes SET redeemed_by = NULL WHERE redeemed_by = ?').bind(user.id),
      env.DB.prepare('UPDATE feedback SET user_id = NULL WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM unlocks WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM unlock_attempts WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM visits WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM daily WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM progress WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM user_devices WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM messages WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM dm_messages WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM dm_messages WHERE thread_id IN (SELECT id FROM dm_threads WHERE a = ? OR b = ?)').bind(user.id, user.id),
      env.DB.prepare('DELETE FROM dm_threads WHERE a = ? OR b = ?').bind(user.id, user.id),
      env.DB.prepare('DELETE FROM group_messages WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM blocks WHERE user_id = ? OR blocked_id = ?').bind(user.id, user.id),
      env.DB.prepare('DELETE FROM chat_reports WHERE reporter_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM points_daily WHERE user_id = ?').bind(user.id),
      env.DB.prepare('UPDATE filter_log SET user_id = NULL WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id)
    ]);
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', url, 0, slotOf(req)) });
  }
  return err(404, 'Not found');
}

async function hasUnlock(env, user, feature) {
  if (isAdmin(user, env)) return true;
  const row = await env.DB.prepare('SELECT 1 AS ok FROM unlocks WHERE user_id = ? AND feature = ?').bind(user.id, feature).first();
  return !!row;
}
// 5-character codes from letters and numbers that can't be mixed up (no 0/O, 1/I/L), typed in any case
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode() { const b = crypto.getRandomValues(new Uint8Array(5)); return Array.from(b, x => CODE_CHARS[x % CODE_CHARS.length]).join(''); }
const CODE_TYPES = { theory: '📘 Science booklet', top: '⭐ Top tier admin', basic: '🛠️ Admin (basic permissions)', tester: '🧪 Official tester', teacher: '👩‍🏫 Teacher' };
// What a code does. Codes are only used up if they actually give you something new.
async function useCode(env, user, row, t) {
  const f = row.feature, owner = isAdmin(user, env);
  if (f === 'theory' && await hasUnlock(env, user, 'theory')) return { error: 'You already have the completed booklet, so this code wasn’t used. Give it to someone else.' };
  if ((f === 'top' || f === 'basic') && owner) return { error: 'You’re the owner already.' };
  if (f === 'top' && user.role === 'top') return { error: 'You’re already a Top tier admin, so this code wasn’t used.' };
  if (f === 'basic' && (user.role === 'top' || user.role === 'custom')) return { error: 'You’re already an admin, so this code wasn’t used.' };
  if (f === 'tester' && user.tester) return { error: 'You’re already an Official tester, so this code wasn’t used.' };
  if (f === 'teacher' && user.teacher) return { error: 'You’re already a teacher, so this code wasn’t used.' };
  const claim = await env.DB.prepare('UPDATE codes SET redeemed_by = ?, redeemed_at = ? WHERE code = ? AND redeemed_by IS NULL').bind(user.id, t, row.code).run();
  if (!claim.meta.changes) return { error: 'That code has already been used.' };
  if (f === 'theory') await env.DB.prepare("INSERT OR IGNORE INTO unlocks (user_id, feature, unlocked_at, code) VALUES (?, 'theory', ?, ?)").bind(user.id, t, row.code).run();
  if (f === 'top') await env.DB.prepare('UPDATE users SET role = ?, perms = NULL WHERE id = ?').bind('top', user.id).run();
  if (f === 'basic') await env.DB.prepare("UPDATE users SET role = 'custom', perms = ? WHERE id = ?").bind(JSON.stringify(BASIC_PERMS), user.id).run();
  if (f === 'tester') await env.DB.prepare('UPDATE users SET tester = 1 WHERE id = ?').bind(user.id).run();
  if (f === 'teacher') await env.DB.prepare('UPDATE users SET teacher = 1, in_stats = 0 WHERE id = ?').bind(user.id).run(); // teachers aren't on the leaderboard
  return { message: { theory: '📘 The completed Science booklet is unlocked! Open Science → Booklet.', top: '⭐ You’re now a Top tier admin. Open the dashboard from your profile.', basic: '🛡️ You’re now a Basic admin. Open the dashboard from your profile.', tester: '🧪 You’re now an Official tester! Check out your profile banner.', teacher: '👩‍🏫 You’re now a teacher. Open “My class” from your profile to add your students.' }[f] };
}

// Summarise one student's saved maths progress for the dashboard.
function mathsStats(data) {
  const out = { answered: 0, correct: 0, bookletDone: 0, bookletRight: 0, exams: 0, examAvg: null, gotIt: 0 };
  if (!data) return out;
  Object.values(data.tstats || {}).forEach(s => { out.answered += s.a || 0; out.correct += s.c || 0; });
  Object.values(data.bk || {}).forEach(v => { if (v === 0 || v === 1) { out.bookletDone++; if (v === 1) out.bookletRight++; } });
  const ex = Array.isArray(data.exams) ? data.exams : [];
  out.exams = ex.length; if (ex.length) out.examAvg = Math.round(ex.reduce((a, e) => a + (e.p || 0), 0) / ex.length);
  out.gotIt = Object.values(data.check || {}).filter(v => v === 2).length;
  return out;
}

// ---------- teachers ----------
// one student's study time and scores, worked out the same way as the profile
function studentSummary(u, dayRows, progRows, t) {
  const D = {}; dayRows.forEach(r => { D[r.day] = (D[r.day] || 0) + (r.s || 0); });
  const back = n => dayKey(t - n * 86400), today = dayKey(t);
  let streak = 0; for (let i = (D[today] || 0) >= 60 ? 0 : 1; i < 400 && (D[back(i)] || 0) >= 60; i++) streak++;
  const NAMES = { maths: Object.fromEntries(MATHS_TOPICS.map(x => [x.id, x.name])), science: Object.fromEntries(SCI_TOPICS.map(x => [x.id, x.name])) };
  const subj = {}, topics = [];
  progRows.forEach(r => { let d = {}; try { d = JSON.parse(r.data); } catch { d = {}; } const m = mathsStats(d); subj[r.subject] = { answered: m.answered, correct: m.correct, exams: m.exams, examAvg: m.examAvg, bookletDone: m.bookletDone };
    Object.entries(d.tstats || {}).forEach(([id, x]) => { if (x && x.a > 0 && NAMES[r.subject] && NAMES[r.subject][id]) topics.push({ subject: r.subject, id, name: NAMES[r.subject][id], a: x.a, c: Math.min(x.c || 0, x.a), p: Math.min(x.c || 0, x.a) / x.a }); }); });
  topics.sort((a, b) => a.p - b.p || b.a - a.a);
  return { id: u.id, name: u.username, lastSeen: u.last_seen, joined: u.created_at,
    week: Array.from({ length: 7 }, (_, i) => D[back(i)] || 0).reduce((a, x) => a + x, 0), all: Object.values(D).reduce((a, x) => a + x, 0), streak,
    maths: subj.maths || null, science: subj.science || null, weakest: topics.filter(x => x.a >= 3 && x.p < 0.8).slice(0, 3), topics, // under 80% only
    last14: Array.from({ length: 14 }, (_, i) => ({ day: back(13 - i), s: D[back(13 - i)] || 0 })) };
}
async function handleTeacher(req, env, url, user) {
  const path = url.pathname, method = req.method, t = now(), me = user.id;
  if (path === '/api/teacher/class' && method === 'GET') {
    let tid = me, tname = user.username, viewing = false;
    const want = +url.searchParams.get('teacher') || 0;
    if (want && want !== me) { // 🖨️ Beau opening a teacher's class report
      if (!isAdmin(user, env) && !permSet(user, env).has('exams')) return err(403, 'You can only see your own class.');
      const tu = await env.DB.prepare('SELECT id, username FROM users WHERE id = ? AND teacher = 1').bind(want).first();
      if (!tu) return err(404, 'That teacher isn’t there any more.');
      tid = tu.id; tname = tu.username; viewing = true;
    }
    const st = (await env.DB.prepare('SELECT u.id, u.username, u.last_seen, u.created_at, u.year FROM teacher_students ts JOIN users u ON u.id = ts.student_id WHERE ts.teacher_id = ? ORDER BY u.username COLLATE NOCASE').bind(tid).all()).results;
    if (!st.length) return json({ now: t, teacher: tname, viewing, students: [] });
    const ids = st.map(x => x.id), ph = ids.map(() => '?').join(',');
    const [days, prog, ans] = await env.DB.batch([
      env.DB.prepare('SELECT user_id, day, SUM(seconds) AS s FROM daily WHERE user_id IN (' + ph + ') GROUP BY user_id, day').bind(...ids),
      env.DB.prepare('SELECT user_id, subject, data FROM progress WHERE user_id IN (' + ph + ')').bind(...ids),
      env.DB.prepare('SELECT user_id, COUNT(*) AS n, SUM(ok) AS c FROM answers WHERE at > ? AND user_id IN (' + ph + ') GROUP BY user_id').bind(t - 7 * 86400, ...ids)
    ]);
    const students = st.map(u => { const s = studentSummary(u, days.results.filter(r => r.user_id === u.id), prog.results.filter(r => r.user_id === u.id), t); delete s.last14; delete s.topics;
      const a = ans.results.find(r => r.user_id === u.id); s.year = u.year || null; s.wkQ = a ? a.n : 0; s.wkC = a ? a.c || 0 : 0; return s; });
    return json({ now: t, teacher: tname, viewing, students });
  }
  const sm = path.match(/^\/api\/teacher\/student\/(\d+)$/);
  if (sm && method === 'GET') {
    const id = +sm[1];
    if (!await env.DB.prepare('SELECT 1 FROM teacher_students WHERE teacher_id = ? AND student_id = ?').bind(me, id).first()) return err(404, 'That student isn’t in your class.');
    const [u, days, prog] = await env.DB.batch([
      env.DB.prepare('SELECT id, username, last_seen, created_at FROM users WHERE id = ?').bind(id),
      env.DB.prepare('SELECT user_id, day, SUM(seconds) AS s FROM daily WHERE user_id = ? GROUP BY day').bind(id),
      env.DB.prepare('SELECT user_id, subject, data FROM progress WHERE user_id = ?').bind(id)
    ]);
    if (!u.results.length) return err(404, 'That student isn’t there any more.');
    return json({ now: t, student: studentSummary(u.results[0], days.results, prog.results, t) });
  }
  if (path === '/api/teacher/search' && method === 'GET') {
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 30); if (!q) return json({ people: [] });
    const esc = q.replace(/[\\%_]/g, c => '\\' + c);
    const rows = await env.DB.prepare(`SELECT u.id, u.username, u.last_subject, (SELECT 1 FROM teacher_students WHERE teacher_id = ?2 AND student_id = u.id) AS inClass FROM users u
      WHERE u.username LIKE ?1 ESCAPE '\\' AND u.id != ?2 AND u.teacher = 0 AND u.username != ?3 COLLATE NOCASE ORDER BY u.username COLLATE NOCASE LIMIT 15`).bind('%' + esc + '%', me, String(env.ADMIN_USERNAME || '')).all();
    return json({ people: rows.results.map(r => ({ id: r.id, name: r.username, subject: r.last_subject, inClass: !!r.inClass })) });
  }
  if (path === '/api/teacher/set-year' && method === 'POST') { // 🎓 fix the year of a student in your class
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const id = +b.id || 0, y = +b.year; if (y !== 8 && y !== 9) return err(400, 'Pick Year 8 or Year 9.');
    if (!await env.DB.prepare('SELECT 1 FROM teacher_students WHERE teacher_id = ? AND student_id = ?').bind(me, id).first()) return err(404, 'That student isn’t in your class.');
    await env.DB.prepare('UPDATE users SET year = ? WHERE id = ?').bind(y, id).run();
    return json({ ok: true, year: y });
  }
  if ((path === '/api/teacher/add' || path === '/api/teacher/remove') && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const id = +b.id || 0;
    if (path === '/api/teacher/remove') { await env.DB.prepare('DELETE FROM teacher_students WHERE teacher_id = ? AND student_id = ?').bind(me, id).run(); return json({ ok: true }); }
    const s = await env.DB.prepare('SELECT id, teacher, username FROM users WHERE id = ?').bind(id).first();
    if (!s || s.teacher || isAdmin(s, env)) return err(404, 'There’s no student with that name.');
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM teacher_students WHERE teacher_id = ?').bind(me).first();
    if (n.n >= 200) return err(400, 'A class can have up to 200 students.');
    await env.DB.prepare('INSERT OR IGNORE INTO teacher_students (teacher_id, student_id, added_at) VALUES (?, ?, ?)').bind(me, id, t).run();
    return json({ ok: true }, 201);
  }
  return err(404, 'Not found');
}

// which permission each admin page needs (anything not listed here is Beau's alone)
const NEEDS = [[/^\/api\/admin\/chat\//, 'chats'], [/^\/api\/admin\/(study|study-all)$/, ['studyOn', 'studyOff']], [/^\/api\/admin\/(feedback|feedback-status)$/, 'feedback'], [/^\/api\/admin\/news(\/|$)/, 'news'],
  [/^\/api\/admin\/(rename|set-year)$/, 'names'], [/^\/api\/admin\/exams$/, 'exams'], [/^\/api\/admin\/(surveys|survey-delete|problems)$/, 'ratings'], [/^\/api\/admin\/broadcast(\/stop)?$/, 'broadcast'],
  [/^\/api\/admin\/(insights|student-search|student\/\d+|user\/\d+)$/, 'people', 'GET']];
async function handleAdmin(req, env, path, method, me, role = 'owner', P = new Set()) {
  const t = now(), today = dayKey(t), url = new URL(req.url);
  const owner = role === 'owner';
  if (!owner) {
    const meta = { staff: true, role, roleName: ROLE_NAME[role], perms: [...P], permNames: PERMS };
    if (path === '/api/admin/overview' && !P.has('people')) return json({ now: t, ...meta });
    if (path !== '/api/admin/overview') { const n = NEEDS.find(([re]) => re.test(path)); const need = n && [].concat(n[1]); if (!n || !need.some(x => P.has(x)) || (n[2] && method !== n[2])) return err(403, 'You don’t have permission to do that. Ask Beau.'); }
  }
  const cma = await handleCommunityAdmin(req, env, url, role, P); if (cma) return cma;
  const nwa = await handleNewsAdmin(req, env, url, me, role); if (nwa) return nwa; // 📰 any admin level can post news
  const ina = await handleInsightsAdmin(req, env, url); if (ina) return ina; // 📈 Beau only (helpers are stopped above)
  // 📌 Beau's home-screen shortcuts: who's on, new feedback and unread messages (small and quick)
  if (path === '/api/admin/pulse' && method === 'GET') {
    const [on, fb, msg, pw] = await env.DB.batch([
      env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE last_seen >= ? AND last_subject IS NOT NULL AND in_stats = 1').bind(t - 120),
      env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE status = 'new'"),
      env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE from_admin = 0 AND read_at IS NULL'),
      env.DB.prepare("SELECT COUNT(*) AS n FROM pw_requests WHERE status = 'new' AND created_at > ?").bind(t - 3 * 86400)
    ]);
    return json({ online: on.results[0].n || 0, feedbackNew: fb.results[0].n || 0, unread: msg.results[0].n || 0, pwNew: pw.results[0].n || 0 });
  }
  if (path === '/api/admin/overview' && method === 'GET') {
    const since30 = dayKey(t - 29 * 86400), since7 = dayKey(t - 6 * 86400);
    const [users, perUser, perUser7, today_, visits, daily, signups, progress, sciProgress, unlockRows, codeCount, fbCount] = await env.DB.batch([
      env.DB.prepare('SELECT id, username, created_at, last_login, login_count, last_seen, last_subject, in_stats, chat_muted, chat_access, chat_req, role, perms, tester, teacher, year, arcade_ok FROM users ORDER BY last_seen DESC'),
      env.DB.prepare('SELECT user_id, SUM(seconds) AS s FROM daily GROUP BY user_id'),
      env.DB.prepare('SELECT user_id, SUM(seconds) AS s FROM daily WHERE day >= ? GROUP BY user_id').bind(since7),
      env.DB.prepare('SELECT user_id, SUM(seconds) AS s FROM daily WHERE day = ? GROUP BY user_id').bind(today),
      env.DB.prepare('SELECT user_id, COUNT(*) AS n, MAX(device) AS device FROM visits GROUP BY user_id'),
      env.DB.prepare('SELECT day, user_id, SUM(seconds) AS s FROM daily WHERE day >= ? GROUP BY day, user_id').bind(since30),
      env.DB.prepare('SELECT created_at FROM users WHERE created_at >= ? AND in_stats = 1').bind(t - 30 * 86400),
      env.DB.prepare("SELECT user_id, data FROM progress WHERE subject = 'maths'"),
      env.DB.prepare("SELECT user_id, data FROM progress WHERE subject = 'science'"),
      env.DB.prepare("SELECT user_id FROM unlocks WHERE feature = 'theory'"),
      env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN redeemed_by IS NULL THEN 0 ELSE 1 END) AS used FROM codes"),
      env.DB.prepare("SELECT COUNT(*) AS n, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS fresh FROM feedback")
    ]);
    const map = r => Object.fromEntries(r.results.map(x => [x.user_id, x]));
    const all = map(perUser), wk = map(perUser7), td = map(today_), vs = map(visits), pr = map(progress), spr = map(sciProgress);
    // accounts left out of the stats (the admin's own, test accounts) still show in the table, but count for nothing
    const left = new Set(users.results.filter(u => !u.in_stats).map(u => u.id));
    const unlocked = new Set(unlockRows.results.map(r => r.user_id).filter(id => !left.has(id)));
    const list = users.results.map(u => {
      let data = null; try { data = pr[u.id] ? JSON.parse(pr[u.id].data) : null; } catch { /* bad row */ }
      let sdata = null; try { sdata = spr[u.id] ? JSON.parse(spr[u.id].data) : null; } catch { /* bad row */ }
      return { id: u.id, name: u.username, joined: u.created_at, lastLogin: u.last_login, logins: u.login_count, lastSeen: u.last_seen, lastSubject: u.last_subject,
        online: t - u.last_seen <= 120 && !!u.last_subject, totalSeconds: (all[u.id] || {}).s || 0, weekSeconds: (wk[u.id] || {}).s || 0, todaySeconds: (td[u.id] || {}).s || 0,
        visits: (vs[u.id] || {}).n || 0, device: (vs[u.id] || {}).device || null, maths: mathsStats(data), science: mathsStats(sdata), unlocked: unlockRows.results.some(r => r.user_id === u.id), inStats: !left.has(u.id), chatMuted: !!u.chat_muted, chatAccess: !!u.chat_access, chatReq: !!u.chat_req, role: u.role || null, perms: (() => { try { return u.perms ? JSON.parse(u.perms) : []; } catch { return []; } })(), tester: !!u.tester, teacher: !!u.teacher, year: u.year || null, arcadeOk: !!u.arcade_ok, admin: u.username.toLowerCase() === String(env.ADMIN_USERNAME || '').toLowerCase() };
    });
    const signupDays = {}; signups.results.forEach(r => { const d = dayKey(r.created_at); signupDays[d] = (signupDays[d] || 0) + 1; });
    const counted = daily.results.filter(r => !left.has(r.user_id));
    const days = []; for (let i = 29; i >= 0; i--) { const d = dayKey(t - i * 86400); const rows = counted.filter(r => r.day === d); days.push({ day: d, people: rows.length, seconds: rows.reduce((a, r) => a + r.s, 0), signups: signupDays[d] || 0 }); }
    const inc = list.filter(u => u.inStats);
    const sum = (arr, k) => arr.reduce((a, x) => a + (x[k] || 0), 0);
    return json({
      now: t, today, permNames: PERMS, ...(owner ? {} : { staff: true, role, roleName: ROLE_NAME[role], perms: [...P] }),
      totals: { users: inc.length, leftOut: list.length - inc.length, online: inc.filter(u => u.online).length, activeToday: inc.filter(u => u.todaySeconds > 0).length, activeWeek: inc.filter(u => u.weekSeconds > 0).length,
        signupsToday: signupDays[today] || 0, signupsWeek: days.slice(-7).reduce((a, d) => a + d.signups, 0), secondsToday: sum(inc, 'todaySeconds'), secondsWeek: sum(inc, 'weekSeconds'), secondsAll: sum(inc, 'totalSeconds'),
        questions: inc.reduce((a, u) => a + u.maths.answered, 0), scienceQuestions: inc.reduce((a, u) => a + u.science.answered, 0),
        unlocked: unlocked.size, codesTotal: codeCount.results[0].total || 0, codesUsed: codeCount.results[0].used || 0, feedback: fbCount.results[0].n || 0, feedbackNew: fbCount.results[0].fresh || 0 },
      days, users: list
    });
  }
  if (path === '/api/admin/feedback' && method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, name, kind, subject, rating, message, status, created_at, context FROM feedback ORDER BY created_at DESC LIMIT 500').all();
    return json({ feedback: rows.results });
  }
  if (path === '/api/admin/codes' && method === 'GET') {
    const [rows, staff] = await env.DB.batch([
      env.DB.prepare("SELECT c.code, c.feature, c.created_at, c.redeemed_at, u.username AS redeemed_name FROM codes c LEFT JOIN users u ON u.id = c.redeemed_by ORDER BY c.feature, c.redeemed_at IS NOT NULL, c.redeemed_at DESC, c.created_at, c.code"),
      env.DB.prepare("SELECT id, username AS name, role, perms, tester, teacher FROM users WHERE role IS NOT NULL OR tester = 1 OR teacher = 1 ORDER BY username COLLATE NOCASE")
    ]);
    return json({ codes: rows.results, types: CODE_TYPES, people: staff.results, permNames: PERMS });
  }
  if (path === '/api/admin/role' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const id = +b.id || 0, set = [];
    const who = await env.DB.prepare('SELECT username FROM users WHERE id = ?').bind(id).first(); if (!who) return err(404, 'No such user');
    if (who.username.toLowerCase() === String(env.ADMIN_USERNAME || '').toLowerCase()) return err(400, 'That’s the owner account.');
    if ('role' in b) { const r = b.role === 'top' || b.role === 'custom' ? b.role : null; set.push(env.DB.prepare('UPDATE users SET role = ?, perms = ? WHERE id = ?').bind(r, r === 'custom' ? JSON.stringify(cleanPerms(b.perms ?? BASIC_PERMS)) : null, id)); }
    else if ('perms' in b) set.push(env.DB.prepare("UPDATE users SET perms = ? WHERE id = ? AND role = 'custom'").bind(JSON.stringify(cleanPerms(b.perms)), id));
    if ('tester' in b) set.push(env.DB.prepare('UPDATE users SET tester = ? WHERE id = ?').bind(b.tester ? 1 : 0, id));
    if ('teacher' in b) { set.push(env.DB.prepare('UPDATE users SET teacher = ? WHERE id = ?').bind(b.teacher ? 1 : 0, id)); if (!b.teacher) set.push(env.DB.prepare('DELETE FROM teacher_students WHERE teacher_id = ?').bind(id)); }
    if (set.length) await env.DB.batch(set);
    return json({ ok: true });
  }
  if (path === '/api/admin/codes' && method === 'POST') {
    let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
    const want = Math.max(1, Math.min(100, Math.floor(+body.count || 0))), type = CODE_TYPES[body.type] ? body.type : 'theory';
    const made = [];
    for (let tries = 0; made.length < want && tries < want * 20; tries++) {
      const c = newCode();
      const r = await env.DB.prepare('INSERT OR IGNORE INTO codes (code, feature, created_at) VALUES (?, ?, ?)').bind(c, type, t).run();
      if (r.meta.changes) made.push(c);
    }
    return json({ ok: true, codes: made });
  }
  if (path === '/api/admin/messages' && method === 'GET') {
    const rows = await env.DB.prepare(`SELECT u.id, u.username, m.body AS last, m.from_admin AS lastFromAdmin, m.created_at AS at,
        (SELECT COUNT(*) FROM messages x WHERE x.user_id = u.id AND x.from_admin = 0 AND x.read_at IS NULL) AS unread
      FROM users u JOIN messages m ON m.id = (SELECT MAX(id) FROM messages WHERE user_id = u.id) ORDER BY m.id DESC`).all();
    return json({ conversations: rows.results });
  }
  const mm = path.match(/^\/api\/admin\/messages\/(\d+)$/);
  if (mm && method === 'GET') {
    const uid = +mm[1], after = Math.max(0, parseInt(url.searchParams.get('after') || '0', 10) || 0);
    const who = await env.DB.prepare('SELECT id, username FROM users WHERE id = ?').bind(uid).first(); if (!who) return err(404, 'No such user');
    const rows = await env.DB.prepare('SELECT id, from_admin, body, created_at, read_at FROM messages WHERE user_id = ? AND id > ? ORDER BY id LIMIT 500').bind(uid, after).all();
    await env.DB.prepare('UPDATE messages SET read_at = ? WHERE user_id = ? AND from_admin = 0 AND read_at IS NULL').bind(t, uid).run();
    const ul = await env.DB.prepare("SELECT 1 FROM unlocks WHERE user_id = ? AND feature = 'theory'").bind(uid).first();
    const ca = await env.DB.prepare('SELECT chat_access, chat_req, study_req FROM users WHERE id = ?').bind(uid).first();
    return json({ user: who, unlocked: !!ul, chatAccess: !!ca.chat_access, chatReq: !!ca.chat_req, studyReq: !!ca.study_req, messages: rows.results.map(r => ({ id: r.id, mine: !!r.from_admin, body: r.body, at: r.created_at, read: !!r.read_at })) });
  }
  const um = path.match(/^\/api\/admin\/user\/(\d+)$/);
  if (um && method === 'GET') {
    const id = +um[1];
    const [u, vis, days] = await env.DB.batch([
      env.DB.prepare('SELECT id, username, created_at, last_login, login_count, last_seen FROM users WHERE id = ?').bind(id),
      env.DB.prepare('SELECT subject, started_at, last_seen, seconds, device FROM visits WHERE user_id = ? ORDER BY started_at DESC LIMIT 60').bind(id),
      env.DB.prepare('SELECT day, SUM(seconds) AS s FROM daily WHERE user_id = ? GROUP BY day ORDER BY day DESC LIMIT 30').bind(id)
    ]);
    if (!u.results.length) return err(404, 'No such user');
    return json({ user: u.results[0], visits: vis.results, days: days.results });
  }
  // Limits & usage: database size, accounts, and (with a CF_API_TOKEN secret) today's requests and database reads/writes
  if (path === '/api/admin/usage' && method === 'GET') {
    const r = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM progress) AS progress, (SELECT COUNT(*) FROM messages) + (SELECT COUNT(*) FROM dm_messages) AS messages,
      (SELECT COUNT(*) FROM visits) AS visits, (SELECT COUNT(*) FROM games) AS games, (SELECT value FROM settings WHERE key = 'cf_plan') AS plan`).all();
    const row = r.results[0];
    return json({ now: t, dbBytes: (r.meta && (r.meta.size_after || r.meta.size)) || null, counts: row, plan: row.plan === 'paid' ? 'paid' : 'free', cf: await cfUsage(env) });
  }
  if (path === '/api/admin/usage-plan' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('cf_plan', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(b.plan === 'paid' ? 'paid' : 'free').run();
    return json({ ok: true });
  }
  // Security: recent admin sign-ins (and wrong tries), and "log out everywhere else"
  // ⭐ site ratings from the Rate the site form
  if (path === '/api/admin/surveys' && method === 'GET') {
    if (!owner) return err(403, 'Only Beau can see this.');
    const [rows, sum] = await env.DB.batch([
      env.DB.prepare('SELECT id, name, stars, liked, disliked, add_idea, control, other, created_at FROM surveys ORDER BY id DESC LIMIT 300'),
      env.DB.prepare('SELECT stars, COUNT(*) AS n FROM surveys GROUP BY stars')
    ]);
    const rude = x => ['liked', 'disliked', 'add_idea', 'control', 'other'].some(k => x[k] && !checkWords(x[k]).ok); // 🚩 rude answers start hidden
    return json({ now: t, list: rows.results.map(x => ({ ...x, flag: rude(x) })), counts: Object.fromEntries(sum.results.map(r => [r.stars, r.n])) });
  }
  if (path === '/api/admin/survey-delete' && method === 'POST') {
    if (!owner) return err(403, 'Only Beau can do this.');
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    await env.DB.prepare('DELETE FROM surveys WHERE id = ?').bind(+b.id || 0).run(); return json({ ok: true });
  }
  // 💻 accounts that share a laptop (browser): made there, or logged in there
  if (path === '/api/admin/laptops' && method === 'GET') {
    if (!owner) return err(403, 'Only Beau can see this.');
    const rows = (await env.DB.prepare(`SELECT d.device, u.id, u.username AS name, (u.made_on = d.device) AS made, d.last_seen AS seen, u.created_at AS joined
      FROM user_devices d JOIN users u ON u.id = d.user_id WHERE d.device IN (SELECT device FROM user_devices GROUP BY device HAVING COUNT(*) > 1)
      ORDER BY d.device, made DESC, u.created_at`).all()).results;
    const allow = Object.fromEntries((await env.DB.prepare('SELECT device, extra FROM device_allow WHERE extra > 0').all()).results.map(r => [r.device, r.extra]));
    const map = new Map(); rows.forEach(r => { if (!map.has(r.device)) map.set(r.device, { device: r.device, extra: allow[r.device] || 0, people: [] }); map.get(r.device).people.push({ id: r.id, name: r.name, made: !!r.made, seen: r.seen, joined: r.joined }); });
    const groups = [...map.values()].sort((a, b) => b.people.filter(p => p.made).length - a.people.filter(p => p.made).length || b.people.length - a.people.length);
    return json({ now: t, groups });
  }
  if (path === '/api/admin/laptop-allow' && method === 'POST') {
    if (!owner) return err(403, 'Only Beau can do this.');
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const dev = String(b.device || ''); if (!/^[0-9a-f]{32}$/.test(dev)) return err(400, 'Bad request');
    await env.DB.prepare('INSERT INTO device_allow (device, extra) VALUES (?, 1) ON CONFLICT(device) DO UPDATE SET extra = extra + 1').bind(dev).run();
    return json({ ok: true });
  }
  if (path === '/api/admin/security' && method === 'GET') {
    const [log, sess] = await env.DB.batch([
      env.DB.prepare('SELECT at, ok, ip_hash, place, device FROM admin_log ORDER BY id DESC LIMIT 30'),
      env.DB.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ? AND expires_at > ?').bind(me.id, t)
    ]);
    return json({ now: t, log: log.results, sessions: sess.results[0].n, here: (await ipKey(req)).slice(0, 8) });
  }
  if (path === '/api/admin/logout-others' && method === 'POST') {
    const r = await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(me.id, me.tokenHash).run();
    return json({ ok: true, ended: r.meta.changes || 0 });
  }
  // Study mode: the site-wide switch, one person on/off (answers their request if they asked)
  if (path === '/api/admin/study' && method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, username AS name, study_mode, study_free, study_free_at, study_req, last_seen, chat_muted, role FROM users WHERE username != ? COLLATE NOCASE ORDER BY study_req IS NULL, study_req, username COLLATE NOCASE').bind(String(env.ADMIN_USERNAME || '')).all();
    const S = await siteStudy(env, true), site = S.on;
    return json({ now: t, site, siteBy: S.by, since: S.since, next: S.next, sched: S.sched, people: rows.results.map(u => ({ id: u.id, name: u.name, top: u.role === 'top',
      study: u.role !== 'top' && (!!u.study_mode || (site && !(u.study_free && u.study_free_at >= S.since))), own: !!u.study_mode, req: u.study_req, seen: u.last_seen, muted: !!u.chat_muted })), role });
  }
  if (path === '/api/admin/study-all' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const on = !!b.on;
    if (!P.has(on ? 'studyOn' : 'studyOff')) return err(403, 'You don’t have permission to turn study mode ' + (on ? 'on' : 'off') + '. Ask Beau.');
    // the switch wins until the next automatic time; turning it on puts back anyone Beau had let out
    await env.DB.batch([env.DB.prepare("INSERT INTO settings (key, value) VALUES ('study_all', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(on ? '1' : '0'),
      env.DB.prepare("INSERT INTO settings (key, value) VALUES ('study_all_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(String(t))]);
    await studyAll(env, true);
    return json({ ok: true, site: on });
  }
  if (path === '/api/admin/study-schedule' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const okT = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || ''));
    if (!okT(b.on) || !okT(b.off)) return err(400, 'Times look like 09:00 and 15:10.');
    const sched = { enabled: !!b.enabled, on: b.on, off: b.off, days: (Array.isArray(b.days) ? b.days : []).map(Number).filter(d => d >= 0 && d <= 6) };
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('study_sched', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(sched)).run();
    await studyAll(env, true);
    return json({ ok: true, sched });
  }
  if (path === '/api/admin/study' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const id = +b.id || 0, u = await env.DB.prepare('SELECT study_req FROM users WHERE id = ?').bind(id).first(); if (!u) return err(404, 'No such user');
    if (!P.has(b.on ? 'studyOn' : 'studyOff')) return err(403, 'You don’t have permission to ' + (b.on ? 'put someone into' : 'take someone out of') + ' study mode. Ask Beau.');
    const on = !!b.on, stmts = [on ? env.DB.prepare('UPDATE users SET study_mode = 1, study_free = 0, study_req = NULL WHERE id = ?').bind(id) : env.DB.prepare('UPDATE users SET study_mode = 0, study_free = 1, study_free_at = ?, study_req = NULL WHERE id = ?').bind(t, id)];
    if (u.study_req) stmts.push(env.DB.prepare('INSERT INTO messages (user_id, from_admin, body, created_at) VALUES (?, 1, ?, ?)').bind(id, on ? '[study-declined]' : '[study-allowed]', t),
      env.DB.prepare("UPDATE messages SET read_at = ? WHERE user_id = ? AND from_admin = 0 AND read_at IS NULL AND body = '[study-request]'").bind(t, id));
    await env.DB.batch(stmts);
    return json({ ok: true, study: on });
  }
  // "Message everyone" pop-up: send one (replaces any that's showing), stop it early, see recent ones
  if (path === '/api/admin/broadcast' && method === 'GET') {
    const [rec, on] = await env.DB.batch([
      env.DB.prepare('SELECT id, body, created_at, ends_at, stopped_at FROM broadcasts ORDER BY id DESC LIMIT 8'),
      env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE last_seen > ?').bind(t - 180)
    ]);
    return json({ now: t, live: await liveNotice(env, true), recent: rec.results, onNow: on.results[0].n });
  }
  if (path === '/api/admin/broadcast' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const text = String(b.body || '').replace(/\r\n?/g, '\n').trim(), secs = Math.round(+b.seconds || 0), remind = b.remind ? 1 : 0;
    if (!text) return err(400, 'Type a message first.'); if (text.length > 300) return err(400, 'Keep it to 300 characters so it fits in the pop-up.');
    if (!(secs >= 5 && secs <= 86400)) return err(400, 'Pick a time between 5 seconds and 24 hours.');
    const fr = owner ? checkOwner(text) : checkText(text); if (!fr.ok) { await logBlocked(env, me.id, 'message everyone', fr.why, text); return err(422, fr.message); }
    await env.DB.batch([
      env.DB.prepare('UPDATE broadcasts SET ends_at = ?, stopped_at = ? WHERE ends_at > ?').bind(t, t, t),
      env.DB.prepare('INSERT INTO broadcasts (body, created_at, ends_at, remind) VALUES (?, ?, ?, ?)').bind(text, t, t + secs, remind)
    ]);
    return json({ ok: true, live: await liveNotice(env, true) }, 201);
  }
  // 🎮 Share a game Beau is hosting to everyone's screen (a pop-up with a Join button), or stop sharing it
  if (path === '/api/admin/game-share' && method === 'POST') {
    let b; try { b = await readJson(req); } catch { return err(400, 'Bad request'); }
    const code = String(b.code || '').replace(/\D/g, '');
    const g = code.length === 6 ? await env.DB.prepare('SELECT * FROM games WHERE code = ?').bind(code).first() : null;
    if (!g) return err(404, 'There’s no game with that code.');
    if (g.host_id !== me.id) return err(403, 'You can only share a game you’re hosting.');
    if (b.stop) {
      await env.DB.prepare('UPDATE broadcasts SET ends_at = ?, stopped_at = ? WHERE game = ? AND ends_at > ?').bind(t, t, code, t).run();
      await liveNotice(env, true); return json({ ok: true, shared: false });
    }
    if (g.status === 'ended' || (g.status === 'live' && g.ends_at && g.ends_at <= t)) return err(410, 'That game has finished.');
    const MODE = { speed: '⚡ Speed Quiz', treasure: '💰 Treasure Chests', parkour: '🏃 Parkour Run' };
    const text = 'Beau is hosting a ' + (MODE[g.mode] || 'game') + ' (' + (g.subject === 'maths' ? 'Maths' : 'Science') + ', ' + g.minutes + ' min)! Tap Join game to play.';
    await env.DB.batch([
      env.DB.prepare('UPDATE broadcasts SET ends_at = ?, stopped_at = ? WHERE ends_at > ?').bind(t, t, t),
      env.DB.prepare('INSERT INTO broadcasts (body, created_at, ends_at, remind, game) VALUES (?, ?, ?, 0, ?)').bind(text, t, t + 1800, code),
      env.DB.prepare('UPDATE games SET shared = 1 WHERE id = ?').bind(g.id)
    ]);
    return json({ ok: true, shared: true, live: await liveNotice(env, true) }, 201);
  }
  if (path === '/api/admin/broadcast/stop' && method === 'POST') {
    await env.DB.prepare('UPDATE broadcasts SET ends_at = ?, stopped_at = ? WHERE ends_at > ?').bind(t, t, t).run();
    await liveNotice(env, true); return json({ ok: true });
  }
  if (path === '/api/admin/pw-requests' && method === 'GET') {
    if (role !== 'owner') return err(403, 'Only Beau can do this.');
    const rows = await env.DB.prepare("SELECT q.id, q.linked, q.message, q.status, q.created_at, q.decided_at, u.id AS uid, u.username, u.last_seen, (SELECT COUNT(*) FROM users m WHERE m.made_on = q.device) AS laptopAccounts FROM pw_requests q JOIN users u ON u.id = q.user_id WHERE q.status = 'new' OR q.created_at > ? ORDER BY (q.status = 'new') DESC, q.id DESC LIMIT 60").bind(now() - 14 * 86400).all();
    return json({ requests: rows.results.map(r => ({ id: r.id, userId: r.uid, name: r.username, linked: r.linked, message: r.message, status: r.status, at: r.created_at, decidedAt: r.decided_at, lastSeen: r.last_seen, old: r.status === 'new' && now() - r.created_at > 3 * 86400 })) });
  }
  if (path === '/api/admin/arcade' && method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, username FROM users WHERE arcade_ok = 1 ORDER BY username COLLATE NOCASE').all();
    return json({ allowed: rows.results.map(r => ({ id: r.id, name: r.username })) });
  }
  if (method !== 'POST') return err(404, 'Not found');
  let body; try { body = await readJson(req); } catch { return err(400, 'Bad request'); }
  const id = +body.id; if (!Number.isInteger(id)) return err(400, 'Bad request');
  // ✏️ change someone's name (Beau and Top tier admins). Their old name still works for logging in.
  if (path === '/api/admin/rename') {
    if (!P.has('names')) return err(403, 'You don’t have permission to change names. Ask Beau.');
    const u = await env.DB.prepare('SELECT id, username FROM users WHERE id = ?').bind(id).first(); if (!u) return err(404, 'No such user');
    if (u.username.toLowerCase() === String(env.ADMIN_USERNAME || '').toLowerCase()) return err(400, 'The owner account’s name can’t be changed here.');
    const name = cleanName(body.name);
    if (!USERNAME_RE.test(name)) return err(400, 'Names are 2–30 characters: letters, numbers, spaces, apostrophes, dots, dashes or underscores.');
    const ok = checkName(name, env.ADMIN_USERNAME); if (!ok.ok) return err(400, ok.message);
    if (name === u.username) return err(400, 'That’s already their name.');
    const taken = await env.DB.prepare('SELECT id FROM users WHERE (username = ?1 OR prev_name = ?1 COLLATE NOCASE) AND id != ?2').bind(name, id).first();
    if (taken) return err(409, 'Someone else already has (or had) that name. Add a last initial or a number.');
    await env.DB.prepare('UPDATE users SET username = ?, prev_name = ? WHERE id = ?').bind(name, u.username, id).run();
    return json({ ok: true, name, old: u.username });
  }
  if (path === '/api/admin/reset-password') {
    const pw = String(body.password || ''); if (pw.length < 8 || pw.length > 200) return err(400, 'Passwords need at least 8 characters.');
    const salt = randomHex(16);
    const r = await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ?, failed_logins = 0, locked_until = 0 WHERE id = ?').bind(await hashPassword(pw, salt), salt, id).run();
    if (!r.meta.changes) return err(404, 'No such user');
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run();
    return json({ ok: true });
  }
  if (path === '/api/admin/feedback-status') {
    if (body.status === 'delete' && !owner) return err(403, 'Only Beau can delete feedback.');
    if (body.status === 'delete') await env.DB.prepare('DELETE FROM feedback WHERE id = ?').bind(id).run();
    else if (['new', 'done'].includes(body.status)) await env.DB.prepare('UPDATE feedback SET status = ? WHERE id = ?').bind(body.status, id).run();
    else return err(400, 'Bad status');
    return json({ ok: true });
  }
  if (path === '/api/admin/messages') {
    const text = String(body.body || '').replace(/\r\n?/g, '\n').trim();
    if (!text) return err(400, 'Type a message first.'); if (text.length > 2000) return err(400, 'Messages can be up to 2000 characters.');
    const fr = owner ? checkOwner(text) : checkText(text); if (!fr.ok) { await logBlocked(env, me.id, 'reply from Beau', fr.why, text); return err(422, fr.message); }
    if (id === me.id) return err(400, 'You can’t message yourself.');
    if (!await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first()) return err(404, 'No such user');
    const r = await env.DB.prepare('INSERT INTO messages (user_id, from_admin, body, created_at) VALUES (?, 1, ?, ?)').bind(id, text, t).run();
    return json({ ok: true, id: r.meta.last_row_id }, 201);
  }
  // 🎓 fix a student's year
  if (path === '/api/admin/set-year') {
    const y = body.year === null ? null : +body.year; if (y !== null && y !== 8 && y !== 9) return err(400, 'Pick Year 8 or Year 9.');
    const r = await env.DB.prepare('UPDATE users SET year = ? WHERE id = ?').bind(y, id).run();
    if (!r.meta.changes) return err(404, 'No such user');
    return json({ ok: true, year: y });
  }
  // 🔑 accept or turn down a forgot-password request (Beau only)
  if (path === '/api/admin/pw-decide') {
    if (role !== 'owner') return err(403, 'Only Beau can do this.');
    const r = await env.DB.prepare("UPDATE pw_requests SET status = ?, decided_at = ? WHERE id = ? AND status = 'new'").bind(body.ok ? 'ok' : 'no', now(), +body.id || 0).run();
    if (!r.meta.changes) return err(409, 'That request was already answered.');
    return json({ ok: true });
  }
  // ⚡ let someone play Neon Rush (Beau only: it isn't in NEEDS)
  if (path === '/api/admin/arcade-allow') {
    const r = await env.DB.prepare('UPDATE users SET arcade_ok = ? WHERE id = ?').bind(body.ok ? 1 : 0, id).run();
    if (!r.meta.changes) return err(404, 'No such user');
    return json({ ok: true });
  }
  if (path === '/api/admin/set-stats') {
    const r = await env.DB.prepare('UPDATE users SET in_stats = ? WHERE id = ?').bind(body.inStats ? 1 : 0, id).run();
    if (!r.meta.changes) return err(404, 'No such user');
    return json({ ok: true });
  }
  if (path === '/api/admin/unlock-answer') {
    if (!await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first()) return err(404, 'No such user');
    const stmts = [env.DB.prepare('INSERT INTO messages (user_id, from_admin, body, created_at) VALUES (?, 1, ?, ?)').bind(id, body.allow ? REQ_YES : REQ_NO, t),
      env.DB.prepare('UPDATE messages SET read_at = ? WHERE user_id = ? AND from_admin = 0 AND read_at IS NULL').bind(t, id)];
    if (body.allow) stmts.unshift(env.DB.prepare("INSERT OR IGNORE INTO unlocks (user_id, feature, unlocked_at, code) VALUES (?, 'theory', ?, 'admin')").bind(id, t));
    await env.DB.batch(stmts);
    return json({ ok: true });
  }
  if (path === '/api/admin/set-unlock') {
    if (body.unlock) await env.DB.prepare("INSERT OR IGNORE INTO unlocks (user_id, feature, unlocked_at, code) VALUES (?, 'theory', ?, 'admin')").bind(id, t).run();
    else await env.DB.prepare("DELETE FROM unlocks WHERE user_id = ? AND feature = 'theory'").bind(id).run();
    return json({ ok: true });
  }
  if (path === '/api/admin/delete-user') {
    if (id === me.id) return err(400, 'You can’t delete your own admin account here.');
    await env.DB.prepare('UPDATE codes SET redeemed_by = NULL WHERE redeemed_by = ?').bind(id).run();
    await env.DB.prepare('UPDATE feedback SET user_id = NULL WHERE user_id = ?').bind(id).run();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM user_devices WHERE user_id = ?').bind(id),
      env.DB.prepare('DELETE FROM dm_messages WHERE user_id = ?').bind(id),
      env.DB.prepare('DELETE FROM dm_messages WHERE thread_id IN (SELECT id FROM dm_threads WHERE a = ? OR b = ?)').bind(id, id),
      env.DB.prepare('DELETE FROM dm_threads WHERE a = ? OR b = ?').bind(id, id),
      env.DB.prepare('DELETE FROM group_messages WHERE user_id = ?').bind(id),
      env.DB.prepare('DELETE FROM blocks WHERE user_id = ? OR blocked_id = ?').bind(id, id),
      env.DB.prepare('DELETE FROM chat_reports WHERE reporter_id = ?').bind(id),
      env.DB.prepare('DELETE FROM points_daily WHERE user_id = ?').bind(id),
      env.DB.prepare('UPDATE filter_log SET user_id = NULL WHERE user_id = ?').bind(id)
    ]);
    await env.DB.batch(['progress', 'sessions', 'visits', 'daily', 'unlocks', 'unlock_attempts', 'messages'].map(tb => env.DB.prepare('DELETE FROM ' + tb + ' WHERE user_id = ?').bind(id)).concat([env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id)]));
    return json({ ok: true });
  }
  return err(404, 'Not found');
}

// Every night: 1-on-1 chat messages older than 21 days are deleted (students are told this in Chat and on the
// privacy page), with any reports about them, and old rate-limit records are tidied away.
const CHAT_KEEP_DAYS = 21;
async function nightly(env) {
  try { await autoNews(env, true); } catch (e) { console.error('autoNews', e); } // 📰 weekly winners, milestones, records, challenge stars
  const cut = now() - CHAT_KEEP_DAYS * 86400;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM chat_reports WHERE kind = 'dm' AND message_id IN (SELECT id FROM dm_messages WHERE created_at < ?)").bind(cut),
    env.DB.prepare('DELETE FROM dm_messages WHERE created_at < ?').bind(cut),
    env.DB.prepare('DELETE FROM answers WHERE at < ?').bind(now() - 365 * 86400), // the answer log keeps a year
    env.DB.prepare('DELETE FROM drop_log WHERE at < ?').bind(now() - 60 * 86400), // 🍀 weekly luck only needs recent pulls
    env.DB.prepare('DELETE FROM arcade_runs WHERE started_at < ?').bind(now() - 2 * 86400), // 🕹️ unfinished games
    env.DB.prepare('DELETE FROM challenge WHERE day < ?').bind(dayKey(now() - 400 * 86400)),
    env.DB.prepare('DELETE FROM rate_hits WHERE at < ?').bind(now() - 2 * 86400)
  ]);
}
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(nightly(env)); },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await handleApi(req, env, url); }
      catch (e) { console.error(e); return err(500, 'Something went wrong on the server. Try again.'); }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    return servePage(url);
  }
};
