-- Seed: schema + first two diary entries (original text, fixed ids).
-- Run once after creating D1: wrangler d1 execute kyou-no-ippai --remote --file=seed.sql

-- D1 schema: diary entries and their photos.
-- Photo binaries live in KV (binding PHOTOS): key photo:{photoId},
-- OGP derivative (1200x630 JPEG) at key og:{entryId}.
CREATE TABLE IF NOT EXISTS diary_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  visited_on TEXT NOT NULL DEFAULT '',
  ordered_items TEXT NOT NULL DEFAULT '',
  hitokoto TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  ryugi TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  conditions_json TEXT NOT NULL DEFAULT '[]',
  scores_json TEXT NOT NULL DEFAULT '{}',
  is_public INTEGER NOT NULL DEFAULT 1,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  top_photo_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id INTEGER NOT NULL REFERENCES diary_entries(id),
  kv_key TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO diary_entries
  (id, nickname, shop_name, area, address, visited_on, ordered_items, hitokoto, body, ryugi,
   tags_json, conditions_json, scores_json, is_public, is_favorite)
VALUES (1, 'リュウ', '一味ラーメン 久留米合川店', '福岡県久留米市', '〒839-0865 福岡県久留米市新合川２丁目６−２８ 丸山第６ビル', '2026-11-22', '通常のラーメン＋ご飯＋ホルモン煮のセット', '僕が一番好きな店。一番最初に紹介したい。', 'もう10年以上通っているが、頼むのは通常のラーメンにご飯とホルモン煮をセットにしたもの。

年に２、３回は来てるかもしれない。

いわゆる久留米ラーメンの豚骨＋細麺なんだが、スープはそれほど濃くなく、塩気も強くないから完飲できる。
ラーメン自体がめちゃくちゃ自分好みなのは言うまでもない。

とにかく自分の一番のオススメ店なんで、ぜひ行ってみてください！！', '名物トッピングの一味をラーメンから取って、もつ煮にかける。ラーメン食べながら、この一味がけもつ煮をおかずに白飯を食うのがとにかく最高！', '["豚骨", "細麺", "久留米ラーメン", "辛味"]', '["駐車場あり", "座敷あり", "テーブルあり", "家族連れOK", "タブレット注文", "麺の硬さリクエストOK", "一味の量リクエストOK"]', '{"soup": 5, "noodle": 5, "toppings": 5, "hospitality": 4, "repeat": 5}', 1, 1);

INSERT OR IGNORE INTO diary_entries
  (id, nickname, shop_name, area, address, visited_on, ordered_items, hitokoto, body, ryugi,
   tags_json, conditions_json, scores_json, is_public, is_favorite)
VALUES (2, 'リュウ', 'らぁめん柿の木（熊本店）', '熊本市東区', '〒862-0909 熊本県熊本市東区湖東３丁目４−２００', '2026-12-26', '柿の木ラーメン、半チャーハン', 'とにかく麺とスープ、病みつきになる！', 'これぞ鹿児島ラーメンのスープと言える、濃すぎず最後の一滴まで飲み干せる美味さ。
そして自家製麺とのマッチングは素晴らしい👍
ほぼ中毒状態になって、月に一度は食べたくなっちゃう笑

ちなみに、ここのチャーハンも絶品なので、ここに来たら頼まないと後悔するよ！

※ 本店は鹿児島にあります', 'このお店の量は多めなので、半チャーハンセットにするなら、ラーメンは小サイズにしてもちょうどいい。', '["醤油", "豚骨"]', '["駐車場あり", "テーブルあり", "家族連れOK"]', '{"soup": 5, "noodle": 5, "toppings": 4, "hospitality": 5, "repeat": 5}', 1, 1);
