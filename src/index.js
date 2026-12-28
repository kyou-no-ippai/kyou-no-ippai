// ラーメン地図 — 今日の一杯に迷う人が、30秒で見つけて残せる Vol.01九州エリア版
// Cloudflare Worker: server-rendered diary pages with OGP, D1 data, KV photos,
// /write input form (admin login via GitHub OAuth), PWA manifest.
// Cloudflare Access was rejected: even its free plan requires a payment
// method. GitHub OAuth keeps the fixed cost at zero.
// If env.DB is not bound yet, falls back to the seed entries below so the
// site never breaks during deploy ordering. Fixed cost: zero (free tiers).

// Naming (owner decision 2026-12-27): media name is 「ラーメン地図」 with
// subtitle; the diary feature inside it is 「ラーメン偏愛ログ」.
const MEDIA_NAME = "ラーメン地図";
const MEDIA_SUBTITLE = "今日の一杯に迷う人が、30秒で見つけて残せる Vol.01九州エリア版";
const MEDIA_NAME_FULL = `${MEDIA_NAME}｜${MEDIA_SUBTITLE}`;
const DIARY_NAME = "ラーメン偏愛ログ";
const SITE_DESC = "「そろそろお昼だな！この近くでオススメラーメンってないかな？」に、他の人の公開日記からエリアごとに答えるメディア。点数で店を裁かず、駐車場・子連れ・価格帯・居心地など生活条件と「また来たい」記憶で選べる。九州から開始。";
const THEME_COLOR = "#1f1b16";

// Seed entries (original text from the Muse diary app, 2026-12-26).
// Used as fallback when D1 is not bound; seed.sql inserts the same rows.
const SEED_ENTRIES = [
  {
    id: 1,
    nickname: "リュウ",
    shopName: "一味ラーメン 久留米合川店",
    area: "福岡県久留米市",
    address: "〒839-0865 福岡県久留米市新合川２丁目６−２８ 丸山第６ビル",
    visitedOn: "2026-11-22",
    hitokoto: "僕が一番好きな店。一番最初に紹介したい。",
    orderedItems: "通常のラーメン＋ご飯＋ホルモン煮のセット",
    body: "もう10年以上通っているが、頼むのは通常のラーメンにご飯とホルモン煮をセットにしたもの。\n\n年に２、３回は来てるかもしれない。\n\nいわゆる久留米ラーメンの豚骨＋細麺なんだが、スープはそれほど濃くなく、塩気も強くないから完飲できる。\nラーメン自体がめちゃくちゃ自分好みなのは言うまでもない。\n\nとにかく自分の一番のオススメ店なんで、ぜひ行ってみてください！！",
    ryugi: "名物トッピングの一味をラーメンから取って、もつ煮にかける。ラーメン食べながら、この一味がけもつ煮をおかずに白飯を食うのがとにかく最高！",
    tags: ["豚骨", "細麺", "久留米ラーメン", "辛味"],
    conditions: ["駐車場あり", "座敷あり", "テーブルあり", "家族連れOK", "タブレット注文", "麺の硬さリクエストOK", "一味の量リクエストOK"],
    scores: { soup: 5, noodle: 5, toppings: 5, hospitality: 4, repeat: 5 },
    isPublic: true,
    isFavorite: true,
    topPhotoId: null,
    photoIds: [],
    updatedAt: "2026-12-26",
  },
  {
    id: 2,
    nickname: "リュウ",
    shopName: "らぁめん柿の木（熊本店）",
    area: "熊本市東区",
    address: "〒862-0909 熊本県熊本市東区湖東３丁目４−２００",
    visitedOn: "2026-12-26",
    hitokoto: "とにかく麺とスープ、病みつきになる！",
    orderedItems: "柿の木ラーメン、半チャーハン",
    body: "これぞ鹿児島ラーメンのスープと言える、濃すぎず最後の一滴まで飲み干せる美味さ。\nそして自家製麺とのマッチングは素晴らしい👍\nほぼ中毒状態になって、月に一度は食べたくなっちゃう笑\n\nちなみに、ここのチャーハンも絶品なので、ここに来たら頼まないと後悔するよ！\n\n※ 本店は鹿児島にあります",
    ryugi: "このお店の量は多めなので、半チャーハンセットにするなら、ラーメンは小サイズにしてもちょうどいい。",
    tags: ["醤油", "豚骨"],
    conditions: ["駐車場あり", "テーブルあり", "家族連れOK"],
    scores: { soup: 5, noodle: 5, toppings: 4, hospitality: 5, repeat: 5 },
    isPublic: true,
    isFavorite: true,
    topPhotoId: null,
    photoIds: [],
    updatedAt: "2026-12-26",
  },
];

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

const stars = (n) => {
  const v = Math.max(0, Math.min(5, Number(n) || 0));
  return "★".repeat(v) + "☆".repeat(5 - v);
};

const parseJson = (s, fallback) => {
  try { const v = JSON.parse(s); return v ?? fallback; } catch { return fallback; }
};

function rowToEntry(row, photoIds = []) {
  return {
    id: row.id,
    nickname: row.nickname,
    shopName: row.shop_name,
    area: row.area,
    address: row.address,
    visitedOn: row.visited_on,
    hitokoto: row.hitokoto,
    orderedItems: row.ordered_items,
    body: row.body,
    ryugi: row.ryugi,
    tags: parseJson(row.tags_json, []),
    conditions: parseJson(row.conditions_json, []),
    scores: parseJson(row.scores_json, {}),
    isPublic: !!row.is_public,
    isFavorite: !!row.is_favorite,
    topPhotoId: row.top_photo_id ?? null,
    photoIds,
    updatedAt: row.updated_at,
  };
}

async function listEntries(env) {
  if (env && env.DB) {
    try {
      const { results } = await env.DB.prepare(
        "SELECT * FROM diary_entries ORDER BY id DESC"
      ).all();
      const photos = await env.DB.prepare(
        "SELECT id, entry_id FROM photos ORDER BY sort_order, id"
      ).all();
      const byEntry = new Map();
      for (const p of photos.results || []) {
        if (!byEntry.has(p.entry_id)) byEntry.set(p.entry_id, []);
        byEntry.get(p.entry_id).push(p.id);
      }
      return (results || []).map((r) => rowToEntry(r, byEntry.get(r.id) || []));
    } catch {
      // Table not created yet (deploy ordering): fall back to seed.
    }
  }
  return SEED_ENTRIES;
}

async function getEntry(env, id) {
  const entries = await listEntries(env);
  return entries.find((e) => e.id === id) || null;
}

// ---- Admin login: GitHub OAuth -------------------------------------------
// Env: GITHUB_CLIENT_ID (var, public), GITHUB_CLIENT_SECRET (Worker secret,
// also the HMAC key for cookies), ADMIN_GITHUB_LOGIN (default kyou-no-ippai).
// OAuth App callback URL: https://ramen.kyou-no-ippai.workers.dev/auth/callback
const SESSION_COOKIE = "ramen_session";
const STATE_COOKIE = "ramen_oauth_state";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days

function oauthConfigured(env) {
  return !!(
    env &&
    env.GITHUB_CLIENT_ID &&
    !String(env.GITHUB_CLIENT_ID).startsWith("REPLACE_WITH") &&
    env.GITHUB_CLIENT_SECRET
  );
}

function adminLogin(env) {
  return (env && env.ADMIN_GITHUB_LOGIN) || "kyou-no-ippai";
}

const b64urlEncode = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const b64urlDecode = (s) => {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function hmacSign(env, data) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(env.GITHUB_CLIENT_SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return b64urlEncode(sig);
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function parseCookies(request) {
  const cookies = {};
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) cookies[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return cookies;
}

async function makeSessionCookie(env, login) {
  const payload = b64urlEncode(new TextEncoder().encode(JSON.stringify({
    login, exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  })));
  const value = `${payload}.${await hmacSign(env, payload)}`;
  return `${SESSION_COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE}`;
}

// Returns the logged-in GitHub login, or null.
async function sessionLogin(request, env) {
  if (!oauthConfigured(env)) return null;
  const value = parseCookies(request)[SESSION_COOKIE];
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  if (!timingSafeEqual(sig, await hmacSign(env, payload))) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)));
    if (!data.login || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data.login;
  } catch {
    return null;
  }
}

async function isAuthorized(request, env) {
  if (env && String(env.ALLOW_UNAUTHENTICATED_WRITE) === "1") return true;
  return (await sessionLogin(request, env)) === adminLogin(env);
}

async function handleLogin(request, env, origin) {
  if (!oauthConfigured(env)) {
    return new Response(layout({
      title: `ログイン未設定｜${DIARY_NAME}`,
      description: SITE_DESC,
      ogImage: `${origin}/og/default.svg`,
      ogUrl: `${origin}/login`,
      noindex: true,
      body: `<p><a href="/">← 日記一覧へ</a></p>
        <h1>ログイン未設定</h1>
        <p>管理者ログイン（GitHub OAuth）がまだ設定されていません。GITHUB_CLIENT_ID と GITHUB_CLIENT_SECRET を設定してください。</p>`,
    }), { headers: { "content-type": "text/html; charset=utf-8" } });
  }
  const state = b64urlEncode(crypto.getRandomValues(new Uint8Array(24)));
  const stateCookie =
    `${STATE_COOKIE}=${state}.${await hmacSign(env, state)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`;
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${origin}/auth/callback`);
  authorize.searchParams.set("scope", "read:user");
  authorize.searchParams.set("state", state);
  return new Response(null, {
    status: 302,
    headers: { location: authorize.href, "set-cookie": stateCookie },
  });
}

async function handleAuthCallback(request, env, origin, url) {
  const fail = (message, status = 403) => new Response(layout({
    title: `ログインできませんでした｜${DIARY_NAME}`,
    description: SITE_DESC,
    ogImage: `${origin}/og/default.svg`,
    ogUrl: `${origin}/login`,
    noindex: true,
    body: `<p><a href="/">← 日記一覧へ</a></p><h1>ログインできませんでした</h1>
      <p>${esc(message)}</p><p><a href="/login">もう一度ログインする</a></p>`,
  }), { status, headers: { "content-type": "text/html; charset=utf-8" } });

  if (!oauthConfigured(env)) return fail("ログイン未設定です。", 503);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const stateCookie = parseCookies(request)[STATE_COOKIE] || "";
  const [cookieState, cookieSig] = stateCookie.split(".");
  if (!code || !state || state !== cookieState ||
      !timingSafeEqual(cookieSig || "", await hmacSign(env, state))) {
    return fail("認証の確認に失敗しました（state不一致）。");
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${origin}/auth/callback`,
    }),
  });
  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenData.access_token) return fail("GitHubとの認証に失敗しました。", 502);

  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      authorization: `Bearer ${tokenData.access_token}`,
      accept: "application/vnd.github+json",
      "user-agent": "kyou-no-ippai-worker",
    },
  });
  const user = await userRes.json().catch(() => ({}));
  if (!user.login) return fail("GitHubユーザー情報を取得できませんでした。", 502);
  if (user.login !== adminLogin(env)) {
    return fail(`このアカウント（${user.login}）には管理者権限がありません。`);
  }

  const headers = new Headers({ location: "/write" });
  headers.append("set-cookie", await makeSessionCookie(env, user.login));
  headers.append("set-cookie",
    `${STATE_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`);
  return new Response(null, { status: 302, headers });
}

function renderLoginGuide(origin) {
  return layout({
    title: `ログイン｜${DIARY_NAME}`,
    description: SITE_DESC,
    ogImage: `${origin}/og/default.svg`,
    ogUrl: `${origin}/write`,
    noindex: true,
    body: `<p><a href="/">← 日記一覧へ</a></p>
      <h1>${DIARY_NAME}</h1>
      <p><strong>日記を書くにはログインが必要です</strong></p>
      <p>入力フォームは管理者専用です。GitHubアカウントでログインしてください。</p>
      <p><a href="/login"><button type="button">GitHubでログイン</button></a></p>`,
  });
}

function layout({ title, description, ogImage, ogUrl, body, noindex = false, narrow = false }) {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="${THEME_COLOR}">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${esc(ogUrl)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${MEDIA_NAME}">
<meta name="twitter:card" content="summary_large_image">
<style>
:root{
  --ink:#211c16; --ink-soft:#3a332a; --paper:#f6f1e7; --surface:#fffdf8;
  --shu:#bc3a1e; --shu-dark:#9c2d14; --muted:#7d7263; --line:#e2d7c4;
  --serif:"Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif;
  --sans:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;
}
*{box-sizing:border-box}
body{font-family:var(--sans);margin:0;background:var(--paper);color:var(--ink);line-height:1.75;font-size:16px;-webkit-font-smoothing:antialiased}
main{max-width:1020px;margin:0 auto;padding:0 20px 72px}
main.narrow{max-width:780px}
a{color:var(--shu-dark);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
h1,h2,h3{font-family:var(--serif);font-weight:600;line-height:1.45;letter-spacing:.02em}
h1{font-size:clamp(28px,5vw,40px);margin:.4em 0}
h2{font-size:clamp(21px,3.4vw,27px);margin:0 0 14px;padding-bottom:10px;border-bottom:1px solid var(--line);position:relative}
h2::after{content:"";position:absolute;left:0;bottom:-1px;width:56px;height:2px;background:var(--shu)}
h3{font-size:19px;margin:26px 0 10px}
section{margin:52px 0}
p{margin:.7em 0}
.muted{color:var(--muted);font-size:14px}
.lead{font-size:18px;line-height:1.9}
/* header */
header.site{display:flex;gap:18px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:20px 0 16px;border-bottom:1px solid var(--line)}
header.site .logo{font-family:var(--serif);font-size:24px;font-weight:700;letter-spacing:.14em;color:var(--ink)}
header.site .logo span{color:var(--shu)}
header.site nav{display:flex;gap:22px;flex-wrap:wrap;font-size:14px;letter-spacing:.06em}
header.site nav a{color:var(--ink-soft)}
/* hero (image-swappable: replace background with a photo later) */
.hero{margin:28px 0 8px;border-radius:6px;overflow:hidden;color:#f6f1e7;
  background:
    radial-gradient(ellipse 90% 70% at 85% 10%, rgba(188,58,30,.55), transparent 55%),
    radial-gradient(ellipse 60% 50% at 8% 95%, rgba(214,164,96,.28), transparent 60%),
    linear-gradient(135deg,#2a241d 0%,#1c1712 58%,#241a12 100%);
  padding:clamp(40px,8vw,76px) clamp(24px,6vw,64px)}
.hero .eyebrow{font-size:13px;letter-spacing:.34em;color:#d8c9ae;margin:0 0 14px}
.hero h1{font-size:clamp(42px,9vw,72px);letter-spacing:.16em;margin:0;line-height:1.2}
.hero h1 .dot{color:var(--shu)}
.hero .concept{font-family:var(--serif);font-size:clamp(17px,3.4vw,23px);line-height:1.8;margin:20px 0 6px;color:#efe6d4}
.hero .quote{margin:26px 0 0;padding:16px 20px;border-left:3px solid var(--shu);background:rgba(246,241,231,.07);font-size:clamp(16px,3vw,19px)}
.hero .keywords{display:flex;gap:8px;flex-wrap:wrap;margin-top:26px}
.hero .keywords span{border:1px solid rgba(246,241,231,.4);border-radius:999px;padding:3px 14px;font-size:13px;letter-spacing:.08em;color:#efe6d4}
/* cards & diary list */
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:20px;margin:14px 0;box-shadow:0 1px 3px rgba(33,28,22,.05)}
a.card{display:block;color:var(--ink);padding:0;overflow:hidden;margin:0;transition:box-shadow .18s,transform .18s}
a.card:hover{text-decoration:none;box-shadow:0 8px 24px rgba(33,28,22,.12);transform:translateY(-2px)}
.card .thumb{width:100%;height:210px;object-fit:cover;display:block;background:#e9dfcd}
.card .card-body{padding:18px 20px 20px}
.card .shop{font-family:var(--serif);font-size:20px;font-weight:700;line-height:1.5}
.card .hitokoto{margin:8px 0 4px;color:var(--ink-soft)}
.fav{color:var(--shu);font-size:14px;letter-spacing:.1em}
.area-head{display:flex;align-items:baseline;gap:12px;margin:36px 0 16px}
.area-head h3{margin:0;font-size:22px;letter-spacing:.08em}
.area-head .count{color:var(--muted);font-size:13px}
.area-head::after{content:"";flex:1;border-top:1px solid var(--line)}
.tag{display:inline-block;border:1px solid var(--line);background:#fbf7ee;color:var(--ink-soft);border-radius:999px;padding:1px 11px;margin:2px 2px 2px 0;font-size:12.5px}
.tag.cond{border-color:#e8cdbd;color:var(--shu-dark);background:#fdf3ec}
/* banner / buttons */
.banner{display:block;background:var(--ink);color:#f6f1e7;border-radius:6px;padding:26px 28px;margin:24px 0}
.banner:hover{text-decoration:none;background:#2c251d}
.banner strong{font-family:var(--serif);font-size:20px;letter-spacing:.06em;display:block;margin-bottom:4px}
.banner span{color:#cfc2ab;font-size:14px}
button,.btn{display:inline-block;background:var(--shu);color:#fff;border:1px solid var(--shu);border-radius:999px;padding:11px 26px;font-size:15px;letter-spacing:.05em;cursor:pointer;font-family:var(--sans)}
button:hover,.btn:hover{background:var(--shu-dark);text-decoration:none}
button.sub,.btn.sub{background:transparent;color:var(--shu-dark)}
button.sub:hover,.btn.sub:hover{background:#fdf3ec}
button:disabled{background:transparent;color:var(--muted);border-color:var(--line);cursor:default}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
/* diary detail */
.crumb{font-size:13px;color:var(--muted);letter-spacing:.06em;margin:24px 0 8px}
img.photo{width:100%;border-radius:6px;margin:10px 0;display:block}
.hitokoto-big{font-family:var(--serif);font-size:clamp(20px,4vw,26px);line-height:1.7;border-left:3px solid var(--shu);padding:6px 0 6px 18px;margin:28px 0}
.ryugi{background:#fbf6ea;border:1px solid var(--line);border-radius:6px;padding:20px 24px;margin:24px 0}
.ryugi strong{font-family:var(--serif);letter-spacing:.2em;color:var(--shu-dark)}
.scores{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 24px;margin:24px 0}
.scores .score-row{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid #efe7d6}
.scores .score-row:last-child{border-bottom:0}
.scores .stars{color:var(--shu);letter-spacing:.18em;white-space:nowrap}
.note{font-size:13px;color:var(--muted)}
/* forms */
input,textarea,select{width:100%;padding:11px 13px;border:1px solid var(--line);border-radius:6px;font-size:16px;margin:5px 0 16px;background:var(--surface);color:var(--ink);font-family:var(--sans)}
input:focus,textarea:focus,select:focus{outline:2px solid rgba(188,58,30,.35);border-color:var(--shu)}
label{font-weight:600;font-size:14px;letter-spacing:.04em}
.search-box{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:20px 22px;margin:18px 0 8px}
ul.merits{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
ul.merits li{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:18px 20px}
ul.merits li strong{display:block;font-family:var(--serif);font-size:17px;margin-bottom:4px}
footer.site{margin-top:64px;padding-top:22px;border-top:1px solid var(--line);color:var(--muted);font-size:13px;line-height:1.9}
footer.site .foot-logo{font-family:var(--serif);letter-spacing:.16em;color:var(--ink-soft);font-size:16px}
@media (max-width:560px){
  main{padding:0 16px 56px}
  header.site nav{gap:14px}
  .grid{grid-template-columns:1fr}
  section{margin:40px 0}
}
</style>
</head>
<body><main${narrow ? ' class="narrow"' : ""}>${body}
<footer class="site">
  <div class="foot-logo">${MEDIA_NAME}</div>
  <p>${MEDIA_SUBTITLE}</p>
  <p>掲載している日記は、書いた人の個人的な記録です。★は公式の評価ではなく、書いた人の満足度です。営業時間・価格・メニュー等は訪問日時点のもので、変更される場合があります。ご来店前に店舗の公式情報をご確認ください。掲載内容に誤りがある場合は、確認のうえ訂正します。</p>
</footer>
</main></body>
</html>`;
}

function ogImageUrl(origin, entry) {
  if (entry.topPhotoId) {
    return `${origin}/og/${entry.id}.jpg?v=${encodeURIComponent(entry.updatedAt || "")}`;
  }
  return `${origin}/og/default.svg`;
}


function siteHeader() {
  return `<header class="site">
    <a class="logo" href="/">${MEDIA_NAME}<span>。</span></a>
    <nav>
      <a href="/#areas">エリアで探す</a>
      <a href="/diary-about">日記を書く（${DIARY_NAME}）</a>
    </nav>
  </header>`;
}

function diaryBanner() {
  return `<a class="banner" href="/diary-about">
    <strong>${DIARY_NAME} — あなたの推し麺を記録しよう</strong>
    <span>日記の活用説明と書き方はこちら。写真と決め手で30秒から残せます。</span>
  </a>`;
}

function renderDiaryAbout(origin) {
  const body = `
    ${siteHeader()}
    <p class="crumb"><a href="/">トップ</a> ＞ ${DIARY_NAME}</p>
    <h1>${DIARY_NAME}</h1>
    <p class="lead"><strong>食べた一杯を、次に迷ったときの答えにする日記機能です。</strong></p>
    <section>
      <h2>日記のメリット</h2>
      <ul class="merits">
        <li><strong>次に迷ったとき、推し店へ戻れる</strong>自分の「また来たい」が記録されているから、店選びで迷わない。</li>
        <li><strong>写真に店名と決め手が付く</strong>スマホに眠るラーメン写真が、後から探せる自分のラーメン史になる。</li>
        <li><strong>誰かの店選びの参考になる</strong>公開日記は、近くの誰かの「今日の一杯」を決める助けになる。</li>
        <li><strong>推しの店に「好き」が残る</strong>愛される店への記録が、その店を守ることにつながる。</li>
      </ul>
    </section>
    <section>
      <h2>書き方は30秒から</h2>
      <p>写真と決め手（ひとこと）だけでも残せます。店名を入れれば住所は候補からワンタッチ。駐車場・子連れなどの条件と、スープ・麺・具材・居心地・また来たい度の5軸で、後から探しやすい記録になります。★は店を裁く点数ではなく、書いた人の満足度です。</p>
    </section>
    <section>
      <h2>はじめ方</h2>
      <p>現在は見本日記を公開中です。一般の方が日記を書けるメンバー登録とユーザー用画面は準備中です。公開日記を見て、「こんな記録なら残したい」と思える形を育てています。</p>
      <ol>
        <li>この説明を読む</li>
        <li>日記を書いてみる</li>
        <li>メンバー登録する（準備中）</li>
        <li>ユーザー用画面で自分の日記を育てる（準備中）</li>
      </ol>
      <p class="row">
        <a class="btn" href="/login">日記を書いてみる</a>
        <button type="button" class="sub" disabled>メンバー登録は準備中</button>
      </p>
      <p class="muted">現在、日記を書けるのは管理者ログインのみです。</p>
    </section>`;
  return layout({
    title: `${DIARY_NAME}とは｜${MEDIA_NAME}`,
    description: `${DIARY_NAME}は、食べた一杯を次に迷ったときの答えにする日記機能です。推し麺を写真と決め手で30秒から記録できます。`,
    ogImage: `${origin}/og/default.svg`,
    ogUrl: `${origin}/diary-about`,
    body,
    narrow: true,
  });
}

function renderTop(origin, entries, params) {
  const q = (params.get("q") || "").trim();
  const area = params.get("area") || "";
  const tag = params.get("tag") || "";
  const fav = params.get("favorite") === "1";
  const publicEntries = entries.filter((e) => e.isPublic);
  const areas = [...new Set(publicEntries.map((e) => e.area).filter(Boolean))];
  const tags = [...new Set(publicEntries.flatMap((e) => e.tags || []))];
  const filtered = publicEntries.filter((e) => {
    if (area && e.area !== area) return false;
    if (tag && !(e.tags || []).includes(tag)) return false;
    if (fav && !e.isFavorite) return false;
    if (q) {
      const hay = [e.shopName, e.area, e.hitokoto, e.body, ...(e.tags || []), ...(e.conditions || [])].join(" ");
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const opt = (v, cur) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(v)}</option>`;
  const card = (e) => `
    <a class="card" href="/diary/${e.id}">
      ${e.topPhotoId ? `<img class="thumb" src="/photos/${e.topPhotoId}.jpg" alt="${esc(e.shopName)}のトップ写真">` : ""}
      <div class="card-body">
        <div class="shop">${esc(e.shopName)}${e.isFavorite ? ' <span class="fav">推し</span>' : ""}</div>
        <div class="muted">${esc(e.area)}｜${esc(e.nickname)}の日記｜訪問日 ${esc(e.visitedOn)}</div>
        <p class="hitokoto">${esc(e.hitokoto)}</p>
        <div>${(e.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}${(e.conditions || []).map((t) => `<span class="tag cond">${esc(t)}</span>`).join("")}</div>
      </div>
    </a>`;
  // Group public diaries by area (prefecture / city) for browsing by region.
  const byArea = new Map();
  for (const e of filtered) {
    const key = e.area || "エリア未設定";
    if (!byArea.has(key)) byArea.set(key, []);
    byArea.get(key).push(e);
  }
  const areaSections = [...byArea.entries()].map(([areaName, list]) => `
    <div class="area-head"><h3>${esc(areaName)}</h3><span class="count">公開日記 ${list.length}件</span></div>
    <div class="grid">${list.map(card).join("")}</div>`).join("");
  const body = `
    ${siteHeader()}
    <div class="hero">
      <p class="eyebrow">RAMEN MAP — KYUSHU</p>
      <h1>${MEDIA_NAME}<span class="dot">。</span></h1>
      <p class="concept">今日の一杯に迷う人が、30秒で見つけて残せる。<br>Vol.01 九州エリア版</p>
      <p class="quote">「そろそろお昼だな！この近くでオススメラーメンってないかな？」</p>
      <div class="keywords"><span>エリアで探す</span><span>公開日記</span><span>駐車場・子連れ</span><span>また来たい記憶</span><span>${DIARY_NAME}</span></div>
    </div>
    <section>
      <h2>このメディアの目的と価値</h2>
      <p class="lead">${MEDIA_NAME}は、「今日はどこで食べよう？」にエリアごとの公開日記で答えるメディアです。点数で店を裁かず、駐車場・子連れ・価格帯・居心地など生活条件と、書いた人の「また来たい」で、今日の一杯を30秒で決められます。</p>
    </section>
    <section>
      <h2>日記を書くメリット</h2>
      <ul class="merits">
        <li><strong>次に迷ったとき、推し店へ戻れる</strong>自分の「また来たい」が記録されているから、店選びで迷わない。</li>
        <li><strong>写真に店名と決め手が付く</strong>スマホに眠るラーメン写真が、後から探せる自分のラーメン史になる。</li>
        <li><strong>誰かの店選びの参考になる</strong>公開日記は、近くの誰かの「今日の一杯」を決める助けになる。</li>
        <li><strong>推しの店に「好き」が残る</strong>愛される店への記録が、その店を守ることにつながる。</li>
      </ul>
      ${diaryBanner()}
    </section>
    <section>
      <h2>目指すビジョンと理念</h2>
      <p class="lead">広告の順位や匿名の悪口ではなく、「好き」の記録で店と人を繋ぐ。本当に愛される独立店が残り、地域のラーメン文化と一杯の記憶が、次の人へ渡るメディアを目指します。</p>
    </section>
    <section id="areas">
      <h2>エリアで探す — 地域ごとの公開日記</h2>
      <div class="search-box">
      <form method="get" action="/#areas">
        <label>検索<input name="q" value="${esc(q)}" placeholder="店名・キーワード"></label>
        <div class="row">
          <label style="flex:1;min-width:160px">エリア<select name="area"><option value="">すべて</option>${areas.map((a) => opt(a, area)).join("")}</select></label>
          <label style="flex:1;min-width:160px">味・タグ<select name="tag"><option value="">すべて</option>${tags.map((t) => opt(t, tag)).join("")}</select></label>
        </div>
        <label><input type="checkbox" name="favorite" value="1"${fav ? " checked" : ""} style="width:auto"> 推しだけ</label>
        <p class="row"><button type="submit">絞り込む</button> <a href="/#areas">リセット</a> <span class="muted">${filtered.length}件</span></p>
      </form>
      </div>
      ${areaSections || "<p>条件に合う公開日記がありません。</p>"}
    </section>`;
  return layout({
    title: MEDIA_NAME_FULL,
    description: SITE_DESC,
    ogImage: `${origin}/og/default.svg`,
    ogUrl: `${origin}/`,
    body,
  });
}

function renderDiary(origin, entry) {
  const url = `${origin}/diary/${entry.id}`;
  const desc = `${entry.hitokoto}（${entry.area}）`;
  const s = entry.scores || {};
  const shareText = `${entry.hitokoto}
${entry.shopName}｜${DIARY_NAME}
${url}`;
  const photos = (entry.photoIds || []).map((pid) =>
    `<img class="photo" src="/photos/${pid}.jpg" alt="${esc(entry.shopName)}の写真">`).join("");
  const scoreRow = (label, v) =>
    `<div class="score-row"><span>${label}</span><span class="stars">${stars(v)}</span></div>`;
  const body = `
    ${siteHeader()}
    <p class="crumb"><a href="/">トップ</a> ＞ ${DIARY_NAME}（日記）＞ ${esc(entry.area)}</p>
    <h1>${esc(entry.shopName)}${entry.isFavorite ? ' <span class="fav">推し</span>' : ""}</h1>
    <p class="muted">${esc(entry.area)}｜${esc(entry.address)}<br>訪問日 ${esc(entry.visitedOn)}（訪問日時点の記録です）｜${esc(entry.nickname)}の日記</p>
    ${photos}
    <p class="hitokoto-big">${esc(entry.hitokoto)}</p>
    <p><strong>注文</strong>　${esc(entry.orderedItems)}</p>
    <p style="white-space:pre-wrap">${esc(entry.body)}</p>
    ${entry.ryugi ? `<div class="ryugi"><strong>流儀</strong><p style="white-space:pre-wrap">${esc(entry.ryugi)}</p></div>` : ""}
    <div>${(entry.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}${(entry.conditions || []).map((t) => `<span class="tag cond">${esc(t)}</span>`).join("")}</div>
    <div class="scores">
      ${scoreRow("スープの満足度", s.soup)}
      ${scoreRow("麺の食感・相性", s.noodle)}
      ${scoreRow("チャーシュー・具材", s.toppings)}
      ${scoreRow("接客・居心地", s.hospitality)}
      ${scoreRow("コスパ・また来たい度", s.repeat)}
    </div>
    <p class="note">★は公式の評価ではなく、書いた人の満足度です。営業時間・価格・メニュー等は訪問日時点のもので、変更される場合があります。</p>
    <p class="row">
      <button onclick="navigator.clipboard.writeText('${url}').then(()=>this.textContent='URLをコピーしました')">URLをコピー</button>
      <button class="sub" onclick="navigator.clipboard.writeText(${JSON.stringify(shareText)}).then(()=>this.textContent='紹介文をコピーしました')">紹介文をコピー</button>
    </p>
    ${diaryBanner()}`;
  return layout({
    title: `${entry.shopName}｜${DIARY_NAME}`,
    description: desc,
    ogImage: ogImageUrl(origin, entry),
    ogUrl: url,
    body,
    narrow: true,
  });
}

function scoreSelect(name, label) {
  const opts = [5, 4, 3, 2, 1].map((n) => `<option value="${n}">${"★".repeat(n)}</option>`).join("");
  return `<label>${label}<select id="score-${name}">${opts}</select></label>`;
}

function renderWrite(origin, login) {
  const body = `
    <p><a href="/">← 日記一覧へ</a>${login ? `｜${esc(login)} でログイン中｜<a href="/logout">ログアウト</a>` : ""}</p>
    <h1>${DIARY_NAME}</h1>
    <p><strong>＋ 今日の一杯を書く</strong></p>
    <div id="msg" class="card" style="display:none"></div>
    <label>ニックネーム<input id="nickname" value="リュウ"></label>
    <label>店名<input id="shopName" placeholder="例：一味ラーメン 久留米合川店"></label>
    <p><button type="button" class="sub" id="searchBtn">店名から住所を探す</button></p>
    <div id="candidates"></div>
    <label>エリア<input id="area" placeholder="例：福岡県久留米市"></label>
    <label>住所<input id="address" placeholder="手入力もできます"></label>
    <label>訪問日<input id="visitedOn" type="date"></label>
    <label>決め手（ひとこと）<input id="hitokoto" placeholder="例：僕が一番好きな店。"></label>
    <label>注文したもの<input id="orderedItems" placeholder="例：ラーメン＋ご飯＋ホルモン煮のセット"></label>
    <label>本文<textarea id="body" rows="8"></textarea></label>
    <label>流儀・おいしく食べるコツ<textarea id="ryugi" rows="3"></textarea></label>
    <label>タグ（カンマ区切り）<input id="tags" placeholder="豚骨, 細麺, 辛味"></label>
    <label>お店の条件（カンマ区切り）<input id="conditions" placeholder="駐車場あり, 座敷あり, 家族連れOK"></label>
    ${scoreSelect("soup", "スープの満足度")}
    ${scoreSelect("noodle", "麺の食感・相性")}
    ${scoreSelect("toppings", "チャーシュー・具材の充実度")}
    ${scoreSelect("hospitality", "接客・居心地の良さ")}
    ${scoreSelect("repeat", "コスパ・また来たい度")}
    <label>写真（最大3枚。長辺1600pxに縮小して保存します）</label>
    <div id="photoRows"></div>
    <p class="muted">「トップ写真」に選んだ写真が一覧と共有サムネイル（1200×630）に使われます。編集時に新しい写真を選ばなければ既存の写真を保持します。</p>
    <label><input type="checkbox" id="isPublic" checked style="width:auto"> 公開する</label><br>
    <label><input type="checkbox" id="isFavorite" style="width:auto"> お気に入り</label>
    <p class="row"><button type="button" id="saveBtn">保存する</button>
    <button type="button" class="sub" id="deleteBtn" style="display:none">この日記を削除</button></p>
    <script>
    var editId = new URLSearchParams(location.search).get("id");
    var $ = function(id){ return document.getElementById(id); };
    function showMsg(t){ var m=$("msg"); m.style.display="block"; m.textContent=t; window.scrollTo(0,0); }
    // photo rows
    var rowsHtml = "";
    for (var i=0;i<3;i++){
      rowsHtml += '<div class="row"><input type="file" accept="image/*" id="photo'+i+'" style="flex:1">'
        + '<label><input type="radio" name="topPhoto" value="'+i+'"'+(i===0?" checked":"")+' style="width:auto"> トップ写真</label></div>';
    }
    $("photoRows").innerHTML = rowsHtml;
    $("visitedOn").value = new Date().toISOString().slice(0,10);
    // shop search via OpenStreetMap Nominatim
    $("searchBtn").onclick = async function(){
      var q = $("shopName").value.trim();
      if(!q){ showMsg("先に店名を入れてください"); return; }
      $("candidates").innerHTML = "<p class='muted'>探しています…</p>";
      try{
        var url = "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=jp&q=" + encodeURIComponent(q);
        var res = await fetch(url, {headers:{"Accept-Language":"ja"}});
        var list = await res.json();
        if(!list.length){ $("candidates").innerHTML = "<p>候補が見つかりませんでした。住所は手入力してください。</p>"; return; }
        var html = "<p><strong>この店で合っていますか？</strong></p>";
        list.forEach(function(c, idx){
          html += '<div class="card"><div>'+c.display_name+'</div>'
            + '<p><button type="button" class="sub" data-idx="'+idx+'">この住所を使う</button></p></div>';
        });
        html += '<p class="muted">出典：OpenStreetMap Nominatim</p>';
        $("candidates").innerHTML = html;
        $("candidates").querySelectorAll("button[data-idx]").forEach(function(btn){
          btn.onclick = function(){
            var c = list[Number(btn.dataset.idx)];
            var a = c.address || {};
            var name = c.name || q;
            var postcode = a.postcode ? "〒"+a.postcode+" " : "";
            var addr = postcode + [a.state,a.city||a.town||a.village,a.suburb,a.road,a.house_number].filter(Boolean).join("");
            $("shopName").value = name;
            $("address").value = addr || c.display_name;
            $("area").value = [a.state, a.city||a.town||a.village].filter(Boolean).join("");
            $("candidates").innerHTML = "<p class='muted'>入力しました。違うところは手で直せます。</p>";
          };
        });
      }catch(e){ $("candidates").innerHTML = "<p>検索に失敗しました。住所は手入力してください。</p>"; }
    };
    function loadImage(file){
      return new Promise(function(resolve,reject){
        var img = new Image();
        img.onload = function(){ resolve(img); };
        img.onerror = reject;
        img.src = URL.createObjectURL(file);
      });
    }
    async function resizeToBase64(file, maxSide){
      var img = await loadImage(file);
      var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width*scale);
      canvas.height = Math.round(img.height*scale);
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
      return canvas.toDataURL("image/jpeg",0.82).split(",")[1];
    }
    async function makeOgBase64(file){
      var img = await loadImage(file);
      var target = 1200/630;
      var sw = img.width, sh = img.height;
      if (sw/sh > target) { sw = Math.round(sh*target); } else { sh = Math.round(sw/target); }
      var sx = Math.round((img.width-sw)/2), sy = Math.round((img.height-sh)/2);
      var canvas = document.createElement("canvas");
      canvas.width = 1200; canvas.height = 630;
      canvas.getContext("2d").drawImage(img,sx,sy,sw,sh,0,0,1200,630);
      return canvas.toDataURL("image/jpeg",0.85).split(",")[1];
    }
    function splitList(v){ return v.split(/[,、]/).map(function(s){return s.trim();}).filter(Boolean); }
    async function collectPayload(){
      var topIdx = Number(document.querySelector("input[name=topPhoto]:checked").value);
      var photos = [];
      var ogImage = null;
      for (var i=0;i<3;i++){
        var f = $("photo"+i).files[0];
        if(!f) continue;
        photos.push({ dataBase64: await resizeToBase64(f,1600), isTop: i===topIdx });
        if(i===topIdx) ogImage = await makeOgBase64(f);
      }
      if (photos.length && !photos.some(function(p){return p.isTop;})) {
        photos[0].isTop = true;
        var firstFile = [0,1,2].map(function(i){return $("photo"+i).files[0];}).filter(Boolean)[0];
        ogImage = await makeOgBase64(firstFile);
      }
      return {
        nickname: $("nickname").value.trim() || "リュウ",
        shopName: $("shopName").value.trim(),
        area: $("area").value.trim(),
        address: $("address").value.trim(),
        visitedOn: $("visitedOn").value,
        hitokoto: $("hitokoto").value.trim(),
        orderedItems: $("orderedItems").value.trim(),
        body: $("body").value,
        ryugi: $("ryugi").value,
        tags: splitList($("tags").value),
        conditions: splitList($("conditions").value),
        scores: {
          soup: Number($("score-soup").value),
          noodle: Number($("score-noodle").value),
          toppings: Number($("score-toppings").value),
          hospitality: Number($("score-hospitality").value),
          repeat: Number($("score-repeat").value)
        },
        isPublic: $("isPublic").checked,
        isFavorite: $("isFavorite").checked,
        photos: photos.length ? photos : null,
        ogImage: ogImage
      };
    }
    $("saveBtn").onclick = async function(){
      var payload = await collectPayload();
      if(!payload.shopName){ showMsg("店名を入れてください"); return; }
      var res = await fetch(editId ? "/api/entries/"+editId : "/api/entries", {
        method: editId ? "PUT" : "POST",
        headers: {"content-type":"application/json"},
        body: JSON.stringify(payload)
      });
      var data = await res.json().catch(function(){return {};});
      if(!res.ok){ showMsg("保存できませんでした：" + (data.error || res.status)); return; }
      location.href = "/diary/" + data.id;
    };
    if (editId) {
      $("deleteBtn").style.display = "";
      fetch("/api/entries/"+editId).then(function(r){ return r.json(); }).then(function(e){
        if(e.error){ showMsg("読み込めませんでした：" + e.error); return; }
        $("nickname").value = e.nickname||"リュウ";
        $("shopName").value = e.shopName||"";
        $("area").value = e.area||"";
        $("address").value = e.address||"";
        $("visitedOn").value = e.visitedOn||"";
        $("hitokoto").value = e.hitokoto||"";
        $("orderedItems").value = e.orderedItems||"";
        $("body").value = e.body||"";
        $("ryugi").value = e.ryugi||"";
        $("tags").value = (e.tags||[]).join(", ");
        $("conditions").value = (e.conditions||[]).join(", ");
        ["soup","noodle","toppings","hospitality","repeat"].forEach(function(k){
          if(e.scores && e.scores[k]) $("score-"+k).value = e.scores[k];
        });
        $("isPublic").checked = !!e.isPublic;
        $("isFavorite").checked = !!e.isFavorite;
      });
      $("deleteBtn").onclick = async function(){
        if(!confirm("この日記を削除しますか？")) return;
        var res = await fetch("/api/entries/"+editId, {method:"DELETE"});
        if(!res.ok){ showMsg("削除できませんでした"); return; }
        location.href = "/";
      };
    }
    </script>`;
  return layout({
    title: `今日の一杯を書く｜${DIARY_NAME}`,
    description: SITE_DESC,
    ogImage: `${origin}/og/default.svg`,
    ogUrl: `${origin}/write`,
    noindex: true,
    body,
    narrow: true,
  });
}

const DEFAULT_OG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#1c1712"/>
<rect x="0" y="0" width="1200" height="10" fill="#bc3a1e"/>
<text x="600" y="240" font-size="110" letter-spacing="18" text-anchor="middle" fill="#f6f1e7" font-family="serif">ラーメン地図</text>
<text x="600" y="345" font-size="42" text-anchor="middle" fill="#efe6d4" font-family="serif">今日の一杯に迷う人が、30秒で見つけて残せる</text>
<text x="600" y="440" font-size="34" text-anchor="middle" fill="#cfc2ab" font-family="sans-serif">Vol.01九州エリア版｜日記機能「ラーメン偏愛ログ」</text>
</svg>`;

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="96" fill="#1c1712"/>
<circle cx="256" cy="256" r="150" fill="none" stroke="#bc3a1e" stroke-width="14"/>
<text x="256" y="330" font-size="190" text-anchor="middle" fill="#f6f1e7" font-family="serif">麺</text>
</svg>`;

const MANIFEST = {
  name: MEDIA_NAME_FULL,
  short_name: MEDIA_NAME,
  description: SITE_DESC,
  start_url: "/",
  display: "standalone",
  background_color: "#f6f1e7",
  theme_color: THEME_COLOR,
  icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function validatePayload(p) {
  if (!p || typeof p !== "object") return "invalid body";
  if (!String(p.shopName || "").trim()) return "shopName is required";
  if (p.photos != null && (!Array.isArray(p.photos) || p.photos.length > 3)) {
    return "photos must be an array of at most 3";
  }
  return null;
}

async function savePhotos(env, entryId, photos, ogImage) {
  // Replace existing photos.
  const old = await env.DB.prepare("SELECT id FROM photos WHERE entry_id = ?")
    .bind(entryId).all();
  for (const row of old.results || []) {
    if (env.PHOTOS) await env.PHOTOS.delete(`photo:${row.id}`);
  }
  await env.DB.prepare("DELETE FROM photos WHERE entry_id = ?").bind(entryId).run();
  let topPhotoId = null;
  let order = 0;
  for (const photo of photos || []) {
    const inserted = await env.DB.prepare(
      "INSERT INTO photos (entry_id, kv_key, sort_order) VALUES (?, '', ?)"
    ).bind(entryId, order++).run();
    const photoId = inserted.meta.last_row_id;
    const key = `photo:${photoId}`;
    await env.DB.prepare("UPDATE photos SET kv_key = ? WHERE id = ?").bind(key, photoId).run();
    if (env.PHOTOS && photo.dataBase64) {
      await env.PHOTOS.put(key, base64ToBytes(photo.dataBase64));
    }
    if (photo.isTop || topPhotoId === null) topPhotoId = photoId;
  }
  await env.DB.prepare(
    "UPDATE diary_entries SET top_photo_id = ?, updated_at = datetime('now') WHERE id = ?"
  ).bind(topPhotoId, entryId).run();
  if (env.PHOTOS) {
    if (ogImage) await env.PHOTOS.put(`og:${entryId}`, base64ToBytes(ogImage));
    else await env.PHOTOS.delete(`og:${entryId}`);
  }
  return topPhotoId;
}

async function handleApi(request, env, url) {
  if (!(await isAuthorized(request, env))) {
    return json({ error: "unauthorized: admin login required (/login)" }, 403);
  }
  if (!env || !env.DB) {
    return json({ error: "D1 binding DB is not configured yet" }, 503);
  }
  const idMatch = url.pathname.match(/^\/api\/entries\/(\d+)$/);

  if (request.method === "POST" && url.pathname === "/api/entries") {
    const p = await request.json().catch(() => null);
    const err = validatePayload(p);
    if (err) return json({ error: err }, 400);
    const inserted = await env.DB.prepare(
      `INSERT INTO diary_entries
       (nickname, shop_name, area, address, visited_on, ordered_items, hitokoto, body, ryugi,
        tags_json, conditions_json, scores_json, is_public, is_favorite)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      p.nickname || "リュウ", p.shopName, p.area || "", p.address || "", p.visitedOn || "",
      p.orderedItems || "", p.hitokoto || "", p.body || "", p.ryugi || "",
      JSON.stringify(p.tags || []), JSON.stringify(p.conditions || []),
      JSON.stringify(p.scores || {}), p.isPublic ? 1 : 0, p.isFavorite ? 1 : 0
    ).run();
    const id = inserted.meta.last_row_id;
    if (p.photos) await savePhotos(env, id, p.photos, p.ogImage);
    return json({ id }, 201);
  }

  if (idMatch && request.method === "GET") {
    const entry = await getEntry(env, Number(idMatch[1]));
    if (!entry) return json({ error: "not found" }, 404);
    return json(entry);
  }

  if (idMatch && request.method === "PUT") {
    const id = Number(idMatch[1]);
    const p = await request.json().catch(() => null);
    const err = validatePayload(p);
    if (err) return json({ error: err }, 400);
    const updated = await env.DB.prepare(
      `UPDATE diary_entries SET nickname=?, shop_name=?, area=?, address=?, visited_on=?,
       ordered_items=?, hitokoto=?, body=?, ryugi=?, tags_json=?, conditions_json=?,
       scores_json=?, is_public=?, is_favorite=?, updated_at=datetime('now') WHERE id=?`
    ).bind(
      p.nickname || "リュウ", p.shopName, p.area || "", p.address || "", p.visitedOn || "",
      p.orderedItems || "", p.hitokoto || "", p.body || "", p.ryugi || "",
      JSON.stringify(p.tags || []), JSON.stringify(p.conditions || []),
      JSON.stringify(p.scores || {}), p.isPublic ? 1 : 0, p.isFavorite ? 1 : 0, id
    ).run();
    if (!updated.meta.changes) return json({ error: "not found" }, 404);
    if (p.photos) await savePhotos(env, id, p.photos, p.ogImage);
    return json({ id });
  }

  if (idMatch && request.method === "DELETE") {
    const id = Number(idMatch[1]);
    const photos = await env.DB.prepare("SELECT id FROM photos WHERE entry_id = ?")
      .bind(id).all();
    if (env.PHOTOS) {
      for (const row of photos.results || []) await env.PHOTOS.delete(`photo:${row.id}`);
      await env.PHOTOS.delete(`og:${id}`);
    }
    await env.DB.prepare("DELETE FROM photos WHERE entry_id = ?").bind(id).run();
    const deleted = await env.DB.prepare("DELETE FROM diary_entries WHERE id = ?").bind(id).run();
    if (!deleted.meta.changes) return json({ error: "not found" }, 404);
    return json({ id, deleted: true });
  }

  return json({ error: "not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = url.origin;
    const html = (body, status = 200) =>
      new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });
    const notFound = () => html(layout({
      title: `見つかりません｜${MEDIA_NAME}`,
      description: SITE_DESC,
      ogImage: `${origin}/og/default.svg`,
      ogUrl: url.href,
      noindex: true,
      body: `<h1>ページが見つかりません</h1><p><a href="/">トップへ</a></p>`,
    }), 404);

    if (url.pathname === "/healthz") return new Response("ok");

    if (url.pathname === "/manifest.webmanifest") {
      return new Response(JSON.stringify(MANIFEST), {
        headers: { "content-type": "application/manifest+json; charset=utf-8" },
      });
    }
    if (url.pathname === "/icon.svg") {
      return new Response(ICON_SVG, {
        headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" },
      });
    }
    if (url.pathname === "/og/default.svg") {
      return new Response(DEFAULT_OG_SVG, {
        headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" },
      });
    }

    const photoMatch = url.pathname.match(/^\/photos\/(\d+)\.jpg$/);
    if (photoMatch) {
      if (!env || !env.PHOTOS) return notFound();
      const data = await env.PHOTOS.get(`photo:${photoMatch[1]}`, "arrayBuffer");
      if (!data) return notFound();
      return new Response(data, {
        headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400, immutable" },
      });
    }

    const ogMatch = url.pathname.match(/^\/og\/(\d+)\.jpg$/);
    if (ogMatch) {
      if (!env || !env.PHOTOS) return notFound();
      const data = await env.PHOTOS.get(`og:${ogMatch[1]}`, "arrayBuffer");
      if (!data) return notFound();
      return new Response(data, {
        headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=3600" },
      });
    }

    if (url.pathname.startsWith("/api/")) return handleApi(request, env, url);

    if (url.pathname === "/") {
      const entries = await listEntries(env);
      return html(renderTop(origin, entries, url.searchParams));
    }

    if (url.pathname === "/diary-about") return html(renderDiaryAbout(origin));

    if (url.pathname === "/login") return handleLogin(request, env, origin);

    if (url.pathname === "/auth/callback") return handleAuthCallback(request, env, origin, url);

    if (url.pathname === "/logout") {
      return new Response(null, {
        status: 302,
        headers: {
          location: "/",
          "set-cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`,
        },
      });
    }

    if (url.pathname === "/write") {
      const login = await sessionLogin(request, env);
      if (login !== adminLogin(env) &&
          !(env && String(env.ALLOW_UNAUTHENTICATED_WRITE) === "1")) {
        return html(renderLoginGuide(origin));
      }
      return html(renderWrite(origin, login));
    }

    const diaryMatch = url.pathname.match(/^\/diary\/(\d+)$/);
    if (diaryMatch) {
      const entry = await getEntry(env, Number(diaryMatch[1]));
      if (!entry || !entry.isPublic) return notFound();
      return html(renderDiary(origin, entry));
    }

    return notFound();
  },
};
