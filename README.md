# 今日の一杯 — ラーメン偏愛ログ

今日の一杯に迷う人が、30秒で見つけて残せるラーメンメディア Vol.01九州エリア版。

点数で店を裁かず、駐車場・子連れ・価格帯・居心地など生活条件と「また来たい」記憶で、推し麺を記録するラーメン日記メディア。九州（沖縄を除く）から開始し、将来全国展開。

公開URL: https://ramen.kyou-no-ippai.workers.dev/

## 構成（固定費ゼロ）

- GitHub（kyou-no-ippai/kyou-no-ippai）→ Cloudflare Workers（Worker名 `ramen`、GitHub更新で自動デプロイ）
- 日記データ: Cloudflare D1（binding `DB`、テーブル `diary_entries` / `photos`）
- 写真バイナリとOGP画像（1200×630）: Cloudflare KV（binding `PHOTOS`、キー `photo:{photoId}` / `og:{entryId}`）
- D1未接続の間は `src/index.js` 内のseed日記2件でフォールバック表示（デプロイ順序で壊れない）
- 日記ページはサーバーレンダリングで `/diary/{id}` の実URLを持ち、OGPメタタグ（トップ写真サムネイル `/og/{id}.jpg`）をHTMLに含める。非公開日記は404＋noindex
- 入力フォーム `/write`（`?id=` で編集・削除）: 店名検索（OpenStreetMap Nominatim、出典表示）で住所ワンタップ入力、手入力も可。写真最大3枚（ブラウザ側で長辺1600px JPEGに縮小）、トップ写真指定、トップ写真から1200×630のOGP画像を生成して保存
- 書き込みAPI（`POST /api/entries`、`PUT/DELETE /api/entries/{id}`）はCloudflare Accessで保護する前提。Worker側でも `Cf-Access-Authenticated-User-Email` ヘッダが無い書き込みは403（ローカルテスト時のみ `ALLOW_UNAUTHENTICATED_WRITE=1` で許可、本番では有効化しない）
- PWA: `/manifest.webmanifest`＋アイコンSVG、theme-color対応。スマホのホーム画面に追加できる

## ルート

- `/` 日記一覧（`?q=` 検索、`?area=` エリア、`?tag=` タグ、`?favorite=1` お気に入り）
- `/diary/{id}` 日記詳細（共有用URL。発行後は変えない）
- `/write` 入力フォーム（Access保護）／`/write?id={id}` 編集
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
5. Cloudflare Accessで `/write*` と `/api/*` を保護する（許可メールは所有者のみ）
6. `/`、`/diary/1`、`/write`（Accessログイン後）の表示と保存を確認する

## 運用ルール

- 他アカウントの丸写し・模倣禁止
- Google・食べログ・ホットペッパーの口コミ本文の転載・無断抽出禁止
- 日記はニックネーム制。顔出し・実名公開なし
- 確かでない情報は断定しない
