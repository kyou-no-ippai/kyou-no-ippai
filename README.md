# ラーメン地図

副題「今日の一杯に迷う人が、30秒で見つけて残せる Vol.01九州エリア版」。サイト全体の顔はメディア名「ラーメン地図」。その中の日記機能が「ラーメン偏愛ログ」（日記ページ・入力フォーム・ログイン画面に表示）。

メディアの最大の価値は、「そろそろお昼だ！この近辺のオススメラーメンは何かな？」に、他の人の公開日記からエリアごとに答えること。点数で店を裁かず、駐車場・子連れ・価格帯・居心地など生活条件と「また来たい」記憶で選べる。九州（沖縄を除く）から開始し、将来全国展開。

トップページ構成: ヘッダー（ラーメン地図／エリアで探す／日記を書く）→ メディアの目的と価値 → 日記のメリット → ビジョン・理念 → 地域ごとの公開日記（エリアでグループ化、クリックで日記詳細へ）。

日記導線: メニュー・バナー → `/diary-about`（活用説明）→ 日記を書いてみる → メンバー登録（準備中）→ ユーザー用画面（準備中）。トップに入力フォーム自体は載せない。

公開URL: https://ramen.kyou-no-ippai.workers.dev/

## 構成（固定費ゼロ）

- GitHub（kyou-no-ippai/kyou-no-ippai）→ Cloudflare Workers（Worker名 `ramen`、GitHub更新で自動デプロイ）
- 日記データ: Cloudflare D1（binding `DB`、テーブル `diary_entries` / `photos`）
- 写真バイナリとOGP画像（1200×630）: Cloudflare KV（binding `PHOTOS`、キー `photo:{photoId}` / `og:{entryId}`）
- D1未接続の間は `src/index.js` 内のseed日記2件でフォールバック表示（デプロイ順序で壊れない）
- 日記ページはサーバーレンダリングで `/diary/{id}` の実URLを持ち、OGPメタタグ（トップ写真サムネイル `/og/{id}.jpg`）をHTMLに含める。非公開日記は404＋noindex
- 入力フォーム `/write`（`?id=` で編集・削除）: 店名検索（OpenStreetMap Nominatim、出典表示）で住所ワンタップ入力、手入力も可。写真最大3枚（ブラウザ側で長辺1600px JPEGに縮小）、トップ写真指定、トップ写真から1200×630のOGP画像を生成して保存
- 管理者ログインはGitHub OAuth（Cloudflare Accessは無料プランでも支払い方法登録が必須のため不採用、ゼロ円厳守）。許可ユーザーは `ADMIN_GITHUB_LOGIN`（既定 `kyou-no-ippai`）のみ。ログイン後はHMAC-SHA256署名付きセッションcookie（HttpOnly、30日）で `/write` と書き込みAPI（`POST /api/entries`、`PUT/DELETE /api/entries/{id}`）を許可し、未ログインの書き込みは403（ローカルテスト時のみ `ALLOW_UNAUTHENTICATED_WRITE=1` で許可、本番では有効化しない）。将来の会員制移行時は、フォームと日記データはそのままに認証だけ差し替える
- PWA: `/manifest.webmanifest`＋アイコンSVG、theme-color対応。スマホのホーム画面に追加できる

## ルート

- `/` メディア「ラーメン地図」のトップ（目的・価値、メリット、ビジョン、地域ごとの公開日記）（`?q=` 検索、`?area=` エリア、`?tag=` タグ、`?favorite=1` お気に入り）
- `/diary-about` 日記機能「ラーメン偏愛ログ」の活用説明（メリット・書き方・はじめ方の流れ。メンバー登録は準備中表示、「書いてみる」は管理者ログインへ）
- `/diary/{id}` 「ラーメン偏愛ログ」の日記詳細（共有用URL。発行後は変えない）
- `/write` 「ラーメン偏愛ログ」の入力フォーム（管理者ログイン必須、未ログイン時はログイン案内）／`/write?id={id}` 編集
- `/login` GitHub OAuthログイン開始／`/auth/callback` OAuthコールバック／`/logout` ログアウト
- `/photos/{photoId}.jpg` 写真（KVから配信、キャッシュ付き）
- `/og/{entryId}.jpg` トップ写真のOGP画像／`/og/default.svg` 既定OGP画像
- `/manifest.webmanifest`、`/icon.svg`
- `/healthz` 死活確認

## デプロイ手順（初回）

1. D1データベース `kyou-no-ippai` とKVネームスペースを作成する（無料枠）
2. `wrangler.toml` の `REPLACE_WITH_D1_DATABASE_ID` / `REPLACE_WITH_KV_NAMESPACE_ID` を実IDに差し替える
3. `seed.sql` をD1に実行する（スキーマ＋日記2件、id固定・再実行しても重複しない）
   例: `wrangler d1 execute kyou-no-ippai --remote --file=seed.sql`
4. GitHubへpushして自動デプロイ（または `wrangler deploy`）
5. 管理者ログイン（GitHub OAuth）を設定する
   - GitHubでOAuth Appを作成する（Settings → Developer settings → OAuth Apps）。Authorization callback URL は `https://ramen.kyou-no-ippai.workers.dev/auth/callback`
   - Client IDを `wrangler.toml` の `[vars] GITHUB_CLIENT_ID` に入れる（公開可）
   - Client SecretはCloudflareダッシュボード（Workers & Pages → `ramen` → Settings → Variables and Secrets → Add → Secret）で `GITHUB_CLIENT_SECRET` という名前のsecretとして追加する。コードやGitに書かない
   - 未設定の間は `/login` に「ログイン未設定」と表示され、書き込みは403のまま
6. `/`、`/diary/1`、`/write`（GitHubログイン後）の表示と保存を確認する

## 運用ルール

- 他アカウントの丸写し・模倣禁止
- Google・食べログ・ホットペッパーの口コミ本文の転載・無断抽出禁止
- 日記はニックネーム制。顔出し・実名公開なし
- 確かでない情報は断定しない
