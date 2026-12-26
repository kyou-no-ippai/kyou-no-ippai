// 今日の一杯に迷う人が、30秒で見つけて残せるラーメンメディア Vol.01九州エリア版
// Worker skeleton: server-rendered diary pages with OGP meta tags.
// Diary data will move to D1; photos to R2 (see schema.sql / README).

const SITE_NAME = "ラーメン偏愛ログ";
const SITE_DESC = "今日の一杯に迷う人が、30秒で見つけて残せるメディア Vol.01九州エリア版";

// Seed entries (migrated from the Muse diary app, 2026-12-26).
// topPhoto is null until photo migration to R2; OGP falls back to /og/default.svg.
const ENTRIES = [
  {
    id: 1,
    nickname: "リュウ",
    shopName: "一味ラーメン 久留米合川店",
    area: "福岡県久留米市",
    address: "〒839-0865 福岡県久留米市新合川2丁目6-28 丸山第6ビル",
    visitedOn: "2026-11-22",
    hitokoto: "僕が一番好きな店。一番最初に紹介したい。",
    ordered: "通常のラーメン＋ご飯＋ホルモン煮のセット",
    body: "久留米系の豚骨＋細麺。スープは濃すぎず塩気も強くないので、最後まで飲み干せる。10年以上通っていて、2〜3ヶ月に一度は行く。駐車場あり、家族向けの座敷とテーブル席あり。麺の硬さや一味の量も細かくリクエストできて、注文はタブレット。",
    ryugi: "看板の一味をラーメンからもつ煮へ移して、一味まみれのもつ煮をおかずに白ご飯を食べながらラーメンをすする。とにかく最高。",
    tags: ["豚骨", "細麺", "久留米ラーメン", "辛味"],
    conditions: ["駐車場あり", "座敷あり", "テーブルあり", "家族連れOK", "タブレット注文", "麺の硬さリクエストOK", "一味の量リクエストOK"],
    scores: { soup: 5, noodle: 5, toppings: 5, hospitality: 4, repeat: 5 },
    isPublic: true,
    isFavorite: true,
    topPhoto: null,
    updatedAt: "2026-12-26",
  },
  {
    id: 2,
    nickname: "リュウ",
    shopName: "らぁめん柿の木（熊本店）",
    area: "熊本市東区",
    address: "〒862-0909 熊本県熊本市東区湖東3丁目4-200",
    visitedOn: "2026-12-26",
    hitokoto: "とにかく麺とスープ、病みつきになる！",
    ordered: "柿の木ラーメン、半チャーハン",
    body: "鹿児島ラーメンのスープは濃すぎず、最後の一滴まで飲めるおいしさ。自家製麺とのマッチングが抜群で、病みつきになる。月に一度は食べたい。チャーハンも絶品で、ここに来たら頼まないと後悔するよ！本店は鹿児島。",
    ryugi: "このお店の量は多めなので、半チャーハンセットにするなら、ラーメンは小サイズにしてもちょうどいい。",
    tags: ["醤油", "豚骨"],
    conditions: ["駐車場あり", "テーブルあり", "家族連れOK"],
    scores: { soup: 5, noodle: 5, toppings: 4, hospitality: 5, repeat: 5 },
    isPublic: true,
    isFavorite: true,
    topPhoto: null,
    updatedAt: "2026-12-26",
  },
];

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

function layout({ title, description, ogImage, ogUrl, body, noindex = false }) {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${esc(ogUrl)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${SITE_NAME}">
<meta name="twitter:card" content="summary_large_image">
<style>
body{font-family:system-ui,-apple-system,"Hiragino Sans",sans-serif;margin:0;background:#fff8f0;color:#2b2118}
main{max-width:720px;margin:0 auto;padding:24px 16px 64px}
a{color:#c2410c}
.card{background:#fff;border:1px solid #f0e2d0;border-radius:16px;padding:16px;margin:12px 0}
.tag{display:inline-block;background:#ffedd5;border-radius:999px;padding:2px 10px;margin:2px;font-size:13px}
h1{font-size:26px;line-height:1.4}
.muted{color:#8a7a68;font-size:14px}
button{background:#ea580c;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-size:15px;cursor:pointer}
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

function ogImageUrl(origin, entry) {
  if (entry.topPhoto) return `${origin}/og/${entry.id}.jpg?v=${encodeURIComponent(entry.updatedAt)}`;
  return `${origin}/og/default.svg`;
}

function renderTop(origin) {
  const cards = ENTRIES.filter((e) => e.isPublic).map((e) => `
    <div class="card">
      <a href="/diary/${e.id}"><strong>${esc(e.shopName)}</strong></a>
      <div class="muted">${esc(e.area)}｜${esc(e.nickname)}の日記</div>
      <p>${esc(e.hitokoto)}</p>
      <div>${e.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
    </div>`).join("");
  return layout({
    title: `${SITE_NAME}｜${SITE_DESC}`,
    description: SITE_DESC,
    ogImage: `${origin}/og/default.svg`,
    ogUrl: `${origin}/`,
    body: `<h1>🍜 ${SITE_NAME}</h1><p>${SITE_DESC}</p><p class="muted">点数で店を裁かず、「また来たい」記憶で推し麺を記録します。</p>${cards}`,
  });
}

function renderDiary(origin, entry) {
  const url = `${origin}/diary/${entry.id}`;
  const desc = `${entry.hitokoto}（${entry.area}）`;
  const s = entry.scores;
  const shareText = `${entry.hitokoto}\n${entry.shopName}｜${SITE_NAME}\n${url}`;
  const body = `
    <p><a href="/">← 日記一覧へ</a></p>
    <h1>${esc(entry.shopName)}</h1>
    <p class="muted">${esc(entry.area)}｜${esc(entry.address)}｜訪問日 ${esc(entry.visitedOn)}｜${esc(entry.nickname)}の日記</p>
    <p><strong>${esc(entry.hitokoto)}</strong></p>
    <p>注文：${esc(entry.ordered)}</p>
    <p>${esc(entry.body)}</p>
    <div class="card"><strong>流儀</strong><p>${esc(entry.ryugi)}</p></div>
    <div>${entry.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
    <div>${entry.conditions.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
    <div class="card">
      <div>スープの満足度 ${stars(s.soup)}</div>
      <div>麺の食感・相性 ${stars(s.noodle)}</div>
      <div>チャーシュー・具材 ${stars(s.toppings)}</div>
      <div>接客・居心地 ${stars(s.hospitality)}</div>
      <div>コスパ・また来たい度 ${stars(s.repeat)}</div>
    </div>
    <p>
      <button onclick="navigator.clipboard.writeText('${url}').then(()=>this.textContent='URLをコピーしました')">URLをコピー</button>
      <button onclick="navigator.clipboard.writeText(${JSON.stringify(shareText)}).then(()=>this.textContent='紹介文をコピーしました')">紹介文をコピー</button>
    </p>`;
  return layout({
    title: `${entry.shopName}｜${SITE_NAME}`,
    description: desc,
    ogImage: ogImageUrl(origin, entry),
    ogUrl: url,
    body,
  });
}

const DEFAULT_OG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#fff8f0"/>
<text x="600" y="300" font-size="72" text-anchor="middle" fill="#c2410c" font-family="sans-serif">🍜 ラーメン偏愛ログ</text>
<text x="600" y="390" font-size="36" text-anchor="middle" fill="#2b2118" font-family="sans-serif">今日の一杯に迷う人が、30秒で見つけて残せるメディア</text>
</svg>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = url.origin;
    const html = (body, status = 200) =>
      new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });

    if (url.pathname === "/") return html(renderTop(origin));

    const diaryMatch = url.pathname.match(/^\/diary\/(\d+)$/);
    if (diaryMatch) {
      const entry = ENTRIES.find((e) => e.id === Number(diaryMatch[1]));
      if (!entry || !entry.isPublic) {
        return html(layout({
          title: `見つかりません｜${SITE_NAME}`,
          description: SITE_DESC,
          ogImage: `${origin}/og/default.svg`,
          ogUrl: url.href,
          noindex: true,
          body: `<h1>日記が見つかりません</h1><p><a href="/">日記一覧へ</a></p>`,
        }), 404);
      }
      return html(renderDiary(origin, entry));
    }

    if (url.pathname === "/og/default.svg") {
      return new Response(DEFAULT_OG_SVG, { headers: { "content-type": "image/svg+xml" } });
    }

    if (url.pathname === "/healthz") return new Response("ok");

    return html(layout({
      title: `見つかりません｜${SITE_NAME}`,
      description: SITE_DESC,
      ogImage: `${origin}/og/default.svg`,
      ogUrl: url.href,
      noindex: true,
      body: `<h1>ページが見つかりません</h1><p><a href="/">トップへ</a></p>`,
    }), 404);
  },
};
