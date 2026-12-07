# NS Photography Portfolio — 引継ぎ（Claude Code 用）

写真ポートフォリオ「NS PORTFOLIO / FRAGMENTS」。静的サイト（HTML/CSS/JS）。
会話は日本語。コマンドを実行する前に、何をするか一言添える。

## 環境
- 公開URL: https://ns-photograph-portfolio.vercel.app/ （gallery.html もあり）
- ホスティング: Vercel（GitHub連携で自動デプロイ。ビルド工程なし＝リポジトリのファイルをそのまま配信）
- リポジトリ: https://github.com/takuma9321-lang/vercel.git ／ ブランチ `main`
- ローカル: `D:\ドキュメント\ポートフォリオ`（Windows 11 / PowerShell）
- `convert_to_webp.py` と `update_gallery.py` はリポジトリ直下に置いて実行する（自分の場所を基準に `images/` を探すため）。`.gitignore` で除外済みなのでコミットされない。
- 写真を追加する手順: `images/gallery_pics/gallery_pics (次の番号).jpg` を置く → `python convert_to_webp.py` → `python update_gallery.py` → 動作確認 → 写真と gallery.html をコミット。
- 作業用の外部フォルダ（リポジトリには入れない）:
  - JPG退避先: `D:\ドキュメント\ポートフォリオ_jpg退避\`（`images/` 以下のフォルダ構成を保って移す）　※要確認
- Node.js: 未確認（Tailwind 事前ビルドの前に `node -v` で確認する）
- Python: Pillow 使用（`python -c "import PIL"` で確認できる）

## 反映（デプロイ）手順
1. `git status` で変更内容を確認（意図しない画像の変更・削除が無いか）
2. 変更したファイルだけを `git add "パス"` で追加（`git add .` は使わない）
3. `git commit -m "..."`
4. `git push origin main` → Vercel が自動デプロイ

## 動作確認
- リポジトリ直下で `python -m http.server 8000` → http://localhost:8000 と http://localhost:8000/gallery.html を開く
- `file://` で直接開かない（本番と挙動が変わることがある）
- 確認項目: 画像が全部出るか（欠番・リンク切れ）、ライトボックス、ページ遷移、ギャラリーの Grid / Corridor / Light / Shutter、スマホ幅表示、コンソールエラー

## 構成
```
index.html        トップ（ヒーロー + 厳選10枚 + About）
gallery.html      作品アーカイブ（41枚 + About）
fx.css / fx.js    両ページ共通（演出・グリッド生成・ライトボックス）
gx.css / gx.js    ギャラリー専用（Light / Shutter / Corridor）
.gitignore        コミットしないファイル（convert_to_webp.py, update_gallery.py, node_modules）
.vercelignore     公開しないファイル（CLAUDE.md など）
CLAUDE.md         このファイル（公開しない）
images/
  hero.jpg, profile.jpg, og-card.webp.png
  index_pics/     `index_pics (N).webp`（N=1..10）
  gallery_pics/   `gallery_pics (N).webp`（N=1..41）。一部JPGが混在
```
画像名は「スペースと括弧入り」。コマンドでは必ずパスを `"..."` で囲む。
Tailwind は `https://cdn.tailwindcss.com`（CDN版）。Lenis 1.0.34（unpkg）。

## 実装済みの仕組み
**fx.js**
- `#grid` の data 属性（`data-dir` `data-count` `data-tag`）から画像を生成。パスは `images/${dir}/${dir} (${i}).webp`。読み込み失敗時は `.jpg` に1回だけ切り替え。
- ギャラリー（`gallery.html`）は写真集風レイアウト：`#grid` に `data-layout="editorial"` と `data-ratios`（写真ごとの 幅/高さ、カンマ区切り、0=欠番）。12カラムの行を作り、縦長(p)/横長(l)の組み合わせ（ll / pp / pl / lp）でテンプレートを選ぶ。1行おきに左右反転、3行に1回は1枚だけの行。写真の高さは画面の約78%まで。各写真の下に `REC 07` の小さな番号。スマホは1列（縦長は幅76%で左右交互）。トップ（`index.html`）は従来のマソンリーのまま。
  - **写真を追加・差し替え・削除したら `python update_gallery.py` を実行する**（リポジトリ直下、`.gitignore` 済み）。`images/gallery_pics` を数えて `data-count` と `data-ratios` を書き換える。番号の抜けは 0（欠番）になり自動で飛ばされる。
  - 実行し忘れた場合: `data-count` を超える番号の写真は表示されない。比率が無い写真は縦長として配置され、読み込み後に大きさだけ実際の比率に直る。
- 存在しない写真は自動で非表示（`.gone`）。ページ表示時に HEAD リクエストで .webp → .jpg の有無を先に確認し、無ければ一覧・ライトボックス・Shutter・回廊のすべてから外す（http(s) のときのみ。file:// では読み込み失敗時に外す）。
- 画像は読み込み前に `.ld`（aspect-ratio 2/3）の枠を確保し、読み込み後にピントが合うように表示（`.fx-img` → `.ok`）。
- ライトボックスは JS で生成（REC カウンタ、矢印キー、スワイプ、スライド切替）。`window.lbOpen` で開閉状態を公開。
- ページ遷移はシャッター演出（`.shutter`）。AF枠カーソル（マウスのみ）。ヒーローのスポットライト（`#hero .spot` `.cor` `#hud`）。Lenis。
- `prefers-reduced-motion` では演出を止める。

**gx.js**（ギャラリーのみ。`fx.js` の後に読み込む）
- 画面下の操作バー: Grid / Corridor / Light / Shutter
- Light: 全体を暗くしてカーソル周辺だけ明るくする（タッチ端末は画面中央）。**初期状態はオフ**（ボタンでオン）
- Shutter: 未表示の写真からランダムに1枚。フラッシュ + WebAudioのシャッター音。壊れた画像は飛ばす
- Corridor: **美術館を横から見た回廊**。壁に額装した写真（下に `REC 07` のプレート）、天井からのスポットライト、床の線。画面中央にドット絵のちびカメラマン（オリジナル。canvas 16×22 にパーツ合成：頭 `P.h`（f正面/u見上げ/b目閉じ）、体 `P.b`、脚 `P.l`（i/w1/w2/t背伸び/s座り）、腕 `P.x`。色は白・グレー・黒＋カメラの REC ランプだけ赤）。
  - スクロール/横ドラッグ/フリック/←→キー（1枚ずつ）/Home・End で歩く。追従 0.065、ホイール係数 0.8、歩きコマは 38px ごと・最短 130ms（ゆったり歩く）。いちばん近い写真だけスポットライトが点く。
  - 待機中: ときどき瞬き、写真の前では時々見上げる。カメラを構える待機モーションは無し（ユーザー希望）。
  - 写真クリック → キャラがその写真の前まで歩く → ランダムなリアクション（`ACT`、11種：指さし! / うなずき / ジャンプ♪ / 額から外して掲げる♡ / 拍手♡ / くるくる / 背伸び / 首かしげ? / 座って眺める… / 傾いた額を直す! / お辞儀）→ 終わると拡大表示。一巡するまで同じ動きは出ない。リアクション中にもう一度クリックすると即拡大。スクロールで中断。Enter で目の前の写真に反応。
  - 入口に「FRAGMENTS / PHOTO EXHIBITION」、最後に「FRAGMENTS / END」。`data-lenis-prevent` で Lenis 無効化。画面の約1.4倍以内の写真だけ遅延読み込み。`prefers-reduced-motion` ではアクション無しで即拡大。

## 既知の問題・未対応
1. `gallery_pics (23)` と `(35)` が欠番（WebPもJPGも無い）。表示上は自動で非表示になるが、元画像は復元したい。復元したら `python update_gallery.py` を実行する。
   - まず `git show --name-only a114262 -- images/gallery_pics/` などで、a114262 に実在するファイル名（.webp か .jpg か）を確認する。
   - 復元例（WebPの場合）:
     `git checkout a114262 -- "images/gallery_pics/gallery_pics (23).webp" "images/gallery_pics/gallery_pics (35).webp"`
2. JPG→WebP変換が途中。`convert_to_webp.py`（Pillow、quality 92、元JPGは残す）で一括変換する。変換後、JPGは上記の退避先へ移動し、git 上は削除として扱う。変換後、スクリプトの出力で欠番が無いことを確認する。
3. `hero.jpg` / `profile.jpg` は未変換（HTML/CSS/JS 内の参照も要修正。`og:image` など meta タグも確認）。`og-card.webp.png` はそのまま。
4. 遅さの最大要因はおそらく Tailwind CDN。Tailwind CLI で事前ビルドしたCSSに置き換えたい。
5. 一覧用のサムネイルが無い（一覧もライトボックスも同じ原寸画像）。サムネイル生成 + `width`/`height` 付与で改善できる。
6. 美術館回廊は実機で未確認。歩く速さ・歩幅、写真の高さ `--h`、キャラの大きさ（96px / スマホ 80px）、スポットライトの強さ、床の高さ `--floor`、リアクションの長さを見て調整する。キャラに愛着がわくことを重視。
7. 動作確認は、ブラウザ上ではまだ十分にできていない部分がある。変更後は「動作確認」の手順で確認すること。

## 方針メモ
- **Tailwind 事前ビルド**: ビルド済みCSS（例 `tw.css`）をリポジトリにコミットする方式にする。Vercel 側のビルド設定は変えない（静的サイトのまま）。`node_modules/` は `.gitignore` と `.vercelignore` に登録済み。
- **サムネイル**: 原寸とは別フォルダ（例 `images/gallery_thumbs/`）に同じ命名で生成し、一覧はサムネイル、ライトボックスは原寸を使う。
- 大きな変更（Tailwind置換・サムネイル導入）は、1項目ずつコミットを分ける。

## デザイン方針（崩さない）
- 黒基調（#050505）、細いフォント（Montserrat 100–300 / Noto Sans JP）、広い字間。
- 遊び心はカメラ・光・回廊のモチーフで。ただし写真ポートフォリオのスタイリッシュさが最優先。
- 1画面に目立つ動きは1つまで。アニメは `transform` と `opacity` 中心（重いblurや多用は避ける）。
- 色を増やさない（白・黒・アクセントの赤は REC 表示のみ）。

## git の注意
- **`--force` は使わない。** push が拒否されたら `git fetch` → `git log --oneline HEAD..origin/main` で差分を見て、`git pull --rebase origin main`。衝突時は内容を確認してから解決。
- コミット前に必ず `git status` を確認する（過去に `git add .` で画像の差し替えが混入した）。
- Vim が開いて困る場合: `git config --global core.editor notepad`
- 「LF will be replaced by CRLF」の警告は無害。

## 次の候補（優先順）
0. `.gitignore` / `.vercelignore` / `CLAUDE.md` をコミット → push 後、本番URLの `/CLAUDE.md` が 404 になることを確認
1. 欠番画像の復元 → WebP一括変換 → JPG退避 → 動作確認 → push
2. hero / profile のWebP化（参照の修正含む）
3. Tailwind の事前ビルド化
4. サムネイル生成 + 画像の寸法指定
5. 美術館回廊の実機調整
6. 余力: COOL ↔ WARM スライダー、写真ごとのキャプション
