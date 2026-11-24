# CHUM APARTMENT — ニュースサイト

チャムアパートメントの「ニュース」静的サイト（HTML / CSS / JS のみ）。
メニューサイト（chum-menu）とは独立。世界観は統一。

## 構成

```
chum-news/
├── index.html          ニュース一覧 + 詳細（ハッシュルーティングのSPA）
├── css/style.css       スタイル（メニューサイトと共通の世界観）
├── js/news.js          一覧/詳細の描画・カテゴリ絞り込み・ルーティング
├── data/news.json      ★記事データ（ここを編集すれば記事が増える）
├── images/             記事画像
└── pdf/                原本PDF
```

## ローカルでの表示確認

`data/news.json` を `fetch` で読み込むため、ファイルを直接ダブルクリック
（`file://`）で開くと**ブラウザのセキュリティ制限で記事が表示されません**。
かならずローカルサーバー経由で開いてください。

```bash
cd ~/projects/chum-news
python3 -m http.server 8000
```

→ ブラウザで http://localhost:8000/ を開く。
（終了は Ctrl+C）

## 記事の追加方法

1. 画像を `images/` に、PDFがあれば `pdf/` に置く。
2. `data/news.json` の配列に1件追加する。**並び順は気にしなくてOK**
   （日付の新しい順に自動で並びます）。

```json
{
  "id": "2026-05-01-example",   // URLになる一意のID（半角英数とハイフン）
  "date": "2026-05-01",         // YYYY-MM-DD
  "category": "media",          // media=メディア掲載 / press=プレスリリース / news=お知らせ
  "title": "記事タイトル",
  "summary": "一覧に出る一言",
  "body": "詳細の本文。\n\n空行2つで段落が分かれます。",
  "images": ["images/example.jpg"],  // 複数可。なければ []
  "pdf": "pdf/example.pdf",      // なければ "" （ボタンは出ません）
  "link": "https://..."          // 元記事の外部URL。なければ "" （ボタンは出ません）
}
```

### フィールドの挙動

- `pdf` が空文字 `""` のとき →「原本PDFをダウンロード」ボタンは**非表示**。
- `link` が空文字 `""` のとき →「元記事を見る」ボタンは**非表示**。
- `images` が空配列 `[]` のとき → 画像エリアなし。

> v1 は日本語のみ。号外NET / PR TIMES の元記事URLは未定のため `link` は空。
> URLが決まったら該当記事の `link` に差し込めば、自動でボタンが出ます。

## 各記事の固有URL

`https://news.chum-apt.net/#/<id>` の形（例: `#/2026-04-07-shokuniku`）。
一覧の行をクリックするとこのURLに遷移します。

## トップページ用画像（images/top.jpg）

- `images/top.jpg` は本体HP（chum-apt.net）トップの NEWS 欄の額縁から直接参照される。**ファイル名・場所は変更しない**。
- 比率は横4：縦3（1440×1080）、JPEG quality 86・progressive・メタデータ除去。
- 記事を追加するときは、指定があればその写真、なければ新記事の1枚目を中央基準で4:3に切り出して `top.jpg` を上書きする。
- 新聞紙面など縦長の画像しかない記事の場合は、上書きせずにあゆみさんに確認する。
