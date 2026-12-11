# NS Photography Portfolio — 引継ぎ（Claude Code 用）

写真ポートフォリオ「NS PORTFOLIO / FRAGMENTS」。静的サイト（HTML/CSS/JS）。
会話は日本語。コマンドを実行する前に、何をするか一言添える。

## 環境
- 公開URL: https://ns-photograph-portfolio.vercel.app/ （gallery.html もあり）
- ホスティング: Vercel（GitHub連携で自動デプロイ。ビルド工程なし＝リポジトリのファイルをそのまま配信）
- リポジトリ: https://github.com/takuma9321-lang/vercel.git ／ ブランチ `main`
- ローカル: `D:\ドキュメント\ポートフォリオ`（Windows 11 / PowerShell）
- `convert_to_webp.py` と `update_gallery.py` はリポジトリ直下に置いて実行する（自分の場所を基準に `images/` を探すため）。`.gitignore` で除外済みなのでコミットされない。`make_wall.py` はコミットする（`.vercelignore` で非公開）。
- 写真を追加する手順: `images/works/<ジャンル>/<ジャンル> (次の番号).jpg` を置く（例 `images/works/scenes/scenes (19).jpg`）→ `python convert_to_webp.py` → `python update_gallery.py` → 動作確認 → 写真と gallery.html をコミット。新しいジャンルはフォルダを作るだけで自動でタブに加わる。`convert_to_webp.py`（2026-12-08 版）は `images/index_pics` と `images/works/*` の JPG を WebP（quality 92）にし、変換済みの JPG を `_originals/<同じ構成>/` へ自動で移す（写真フォルダには WebP だけが残る）。
- 元の JPG などの退避先: リポジトリ直下の `_originals/`（`.gitignore` / `.vercelignore` 済み。コミットも公開もされない）。旧 `images/gallery_pics` の中身もここに退避済み。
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
- 確認項目: 画像が全部出るか（欠番・リンク切れ）、ライトボックス、ページ遷移、ギャラリーの扉アイコン → 美術館モード、絞り羽根のページ遷移、スマホ幅表示、コンソールエラー

## 構成
```
index.html        トップ（ヒーロー + 厳選10枚 + About）
gallery.html      作品アーカイブ（COSPLAY 46枚 + SCENES 18枚 + About）
request.html      撮影依頼ページ（ご依頼の方法 + DM 文面コピー + 撮影規約。2026-12-09 追加。依頼は X の DM のみ）
fx.css / fx.js    両ページ共通（演出・グリッド生成・ライトボックス）
gx.css / gx.js    ギャラリー専用（扉アイコン / 美術館モード）
.gitignore        コミットしないファイル（convert_to_webp.py, update_gallery.py, node_modules）
.vercelignore     公開しないファイル（CLAUDE.md など）
CLAUDE.md         このファイル（公開しない）
tw.css            Tailwind（事前ビルド、約15KB）
lenis.min.js      Lenis 1.0.34（自前配信）
vercel.json       キャッシュ設定（images/ は1日キャッシュ＋7日間は古いものを出しつつ裏で更新、lenis.min.js は1年）
images/
  profile.webp    About の写真（900px。profile.jpg は未使用）
  og-fragments.jpg  SNS 共有用カード（OGP、1200×630、2026-12-11 作成）。トップとギャラリー用：黒地に細い FRAGMENTS・REC・AF枠の角＋右に作品3枚（index_pics 1/4/9）
  og-request-2.jpg  依頼ページ用（REQUEST・「撮影のご依頼は X の DM にて」＋ index_pics 10/8/3。6 は顔が見切れるのでユーザー希望で差し替え）
  og-card.jpg     旧 SNS 用（昔のサイトのスクショ。未使用）
  hero.jpg, profile.jpg, og-card.webp.png   未使用（リポジトリに残っているだけ）
  hero.webp, hero-blur.webp   トップのヒーロー（hero.jpg は未使用）
  index_pics/     `index_pics (N).webp`（N=1..10）トップの厳選
  strip/          `strip (N).webp`（N=1..10）旧ギャラリー入口の帯（未使用）
  wall/           `wall (N).webp`（正方形256px）トップのギャラリー入口の壁。make_wall.py が作る
  thumbs/         一覧用サムネイル（幅800px、quality 78）。`images/` 以下と同じ構成・同じ名前（例 `thumbs/works/cosplay/cosplay (1).webp`、`thumbs/index_pics/...`）。`update_gallery.py` が自動で作る・消す
  works/
    cosplay/      `cosplay (N).webp`（N=1..46、全部 WebP。42〜46 は 2026-12-09 追加、撮影データ無し）
    scenes/       `scenes (N).webp`（N=1..18、人物以外：街・建物・花・猫・雲海など。2026-12-08 追加、長辺 2048px）
```
- ファビコン（2026-12-11、ユーザーが B 案＝11枚羽根の絞りマークを選択）: `favicon.svg`（黒地の角丸に白い絞り）、`favicon.ico`（16/32/48）、`apple-touch-icon.png`（180、角丸なし・iOS が丸める）。3ページの head に link を設定。
- OGP: 3ページとも og:type / site_name / locale / url / title / description / image（幅・高さ・alt）と twitter:card（summary_large_image）・title・description・image、canonical、theme-color を設定。カードを作り直すときはファイル名を変える（X などは同じ URL の画像をしばらくキャッシュするため）。
画像名は「スペースと括弧入り」。コマンドでは必ずパスを `"..."` で囲む。
Tailwind は **事前ビルド済みの `tw.css`**（2026-12-08 に CDN 版から切り替え）。Lenis 1.0.34 は **`lenis.min.js` を自前で配信**（unpkg は使わない）。外部から読むのは Google Fonts だけ。
- **注意: Tailwind のクラスを HTML/JS に新しく書いても効かない**（`tw.css` に無いクラスは何も起きない）。新しい見た目は `fx.css` / `gx.css` に普通の CSS で書くのが基本。どうしても Tailwind のクラスを足したい場合は `tw.css` を作り直す。作り方: CDN 版（`<script src="https://cdn.tailwindcss.com">`）を一時的に入れたページをブラウザで開き、使う全クラスを並べた非表示の div を足して、CDN が `<style>` に書き出した CSS（`--tw-` を含むもの）をそのまま `tw.css` に保存する（2026-12-08 版は Tailwind v3.4.17、CDN の出力と長さ・ハッシュ一致を確認済み）。

## 実装済みの仕組み
**fx.js**
- `#grid` の data 属性（`data-dir` `data-count` `data-tag`）から画像を生成。パスは `images/${dir}/${dir} (${i}).webp`。読み込み失敗時は `.jpg` に1回だけ切り替え。
- ギャラリー（`gallery.html`）は「写真集風」と「元のタイル」の中間の密度：`#grid` に `data-layout="editorial"` と `data-ratios`（写真ごとの 幅/高さ、カンマ区切り、0=欠番）。flex の行に2〜3枚（縦横比の合計 3.8 まで）を並べ、`flex-grow` を縦横比にして同じ行の高さをそろえる。6行に1回は1枚だけの行（左右交互に寄せる）、一部の行は片側に余白、奇数行の2枚目を少し下げる。各写真の下に `REC 07`。スマホは1行に1〜2枚（合計 2.3 まで）。画面幅768px をまたいだら組み直す。トップ（`index.html`）は従来のマソンリーのまま。
  - **写真を追加・差し替え・削除したら `python update_gallery.py` を実行する**（リポジトリ直下、`.gitignore` 済み）。`images/works/*` を全部調べて、gallery.html の `data-cats` と各ジャンルの `data-n-<key>` / `data-r-<key>` を書き換える。番号の抜けは 0（欠番）になり自動で飛ばされる。新しいジャンルのフォルダは自動で `data-cats` に追加（表示名はフォルダ名の先頭を大文字に）。
  - **表示順は色順**（ユーザー希望。区切りは出さず並べ替えだけ）: `update_gallery.py` が各写真の色を解析し（64px に縮小、HSV の色相を「彩度²×明るさ」で重み付けした平均）、色味のある写真は赤→黄→緑→青→紫、色の薄い写真（強さ 0.035 以下）は後ろに明るい順で、`data-o-<key>` に番号を並べる。fx.js はこの順で一覧を作る（ライトボックス・美術館モードも同じ順）。番号・表記（`COSPLAY 07`）は写真ごとにそのまま。番号順に戻すなら `python update_gallery.py --no-color`。
  - **背景のにじみ（アンビエント）**（ユーザー希望。配色ルールの例外として、写真の色を背景にほんのり出す）: `update_gallery.py` が写真ごとの代表色（鮮やかな部分を重く平均し、明るさ 0.55〜0.9 に整えた #rrggbb）を `data-c-<key>` に番号順で書く。fx.js が画面中央に近い写真の色を、body 直下の固定レイヤー `.amb`（`<i>` 2枚をクロスフェード、不透明度 .24、楕円の放射グラデーション、z-index:-1）で黒の余白ににじませる。グリッドが画面に無いとき（About など）は消える。拡大表示でも写真の後ろにその色の光（`.lbx.toned::before`）。`prefers-reduced-motion` では無し。
  - **撮影データ**（ユーザー希望）: `update_gallery.py` が `_originals/images/works/<key>/<key> (N).jpg|tif` の EXIF から「カメラ|レンズ|焦点距離|F値|シャッター速度|ISO|日付」を読み、`data-x-<key>="N~...;N~..."` に書く（元写真が無い番号は前回の値を残す）。拡大表示の下に1行目 `500mm · f/6.7 · 1/125s · ISO 500`、2行目 カメラ・レンズ・日付を表示（`.lb-ex`、写真の読み込み後にフェードイン）。データが無い写真は何も出ない。**コスプレの元写真には EXIF が残っていない**（書き出し時に消えた）ため、今は SCENES だけ表示される。コスプレにも出したい場合は、EXIF 付きの書き出しを `_originals/images/works/cosplay/cosplay (N).jpg` に置いて `update_gallery.py` を実行する。
  - **サムネイル**: 一覧の `<img>` は `srcset`（サムネイル 800w と原寸）＋`sizes`（レイアウト後に実際の幅を JS で設定）で、ブラウザが画面の大きさ・解像度に合わせて選ぶ。ファイル名にスペースがあるので srcset 内は `encodeURI` 必須（しないと srcset が丸ごと無視される）。拡大表示は常に原寸（`img.src`）。美術館モードの額縁もサムネイル（`dataset.thumb`、無ければ原寸）。サムネイルが無いときは原寸 → JPG の順に自動で切り替える。
  - 比率が書かれている写真（＝`update_gallery.py` 済み）は存在確認の HEAD リクエストを省略（以前は全写真に HEAD を送っていた）。
  - 実行し忘れた場合: 枚数（`data-n-<key>`）を超える番号の写真は表示されない。比率が無い写真は縦長として配置され、読み込み後に大きさだけ実際の比率に直る。
- **ジャンル（カテゴリ）分け**（ユーザー希望）: gallery.html の `#grid` に `data-cats="cosplay:Cosplay:works/cosplay/cosplay,scenes:Scenes:works/scenes/scenes"`（キー:表示名:パスの接頭辞 → `images/<接頭辞> (N).webp`）。各ジャンルの枚数・比率は `data-n-<key>` / `data-r-<key>`。写真があるジャンルが2つ以上になると、グリッド上に `ALL · COSPLAY · SCENES` のタブ（`.cat-tabs`、枚数つき）を表示し、`gallery.html#scenes` で直接開ける（ハッシュ連動）。1つだけのあいだはタブを出さない。写真の下の表記はジャンル名（`COSPLAY 07`）。ALL のときはジャンルの境目に細い線と「SCENES 18」の区切り `.ed-sep`（2026-12-09、ユーザー希望。行はジャンルをまたがない）。ライトボックスは開いているタブの写真だけを送る。美術館モードはタブに関係なく全ジャンルを順に展示し、ジャンルが2つ以上なら各ジャンルの先頭に「ROOM 1 / COSPLAY」のような看板（`.cend.room`）。`window.galleryItems` に全写真を公開。
  - フォルダ構成: `images/works/<key>/<key> (N).webp`。cosplay は 2026-12-08 に旧 `images/gallery_pics` から移動済み（23・35 番は最初のコミット 523c181 から復元）。
  - 人物以外の区分の名前は SCENES（ユーザーが「風景」より「その他もろもろ」に近いとして選んだ。旧案 landscape は使わない）。
  - トップの「Enter the Gallery」を COSPLAY / SCENES の2つの入口に分け、背景の帯にも SCENES を混ぜる予定（未実装）。SCENES の部屋の内装を少し明るくするのも予定（未実装）。
- 存在しない写真は自動で非表示（`.gone`）。ページ表示時に HEAD リクエストで .webp → .jpg の有無を先に確認し、無ければ一覧・ライトボックス・Shutter・回廊のすべてから外す（http(s) のときのみ。file:// では読み込み失敗時に外す）。
- 画像は読み込み前に `.ld`（aspect-ratio 2/3）の枠を確保し、読み込み後にピントが合うように表示（`.fx-img` → `.ok`）。
- ライトボックスは JS で生成（REC カウンタ、矢印キー、スワイプ、スライド切替）。`window.lbOpen` で開閉状態を公開。
- ページ遷移は**絞り羽根（アイリス）**演出（`.iris`、HTML に置いた SVG を fx.js が描画。11枚の円形絞り（2026-12-11、ユーザー希望「高級レンズ並みに枚数を増やして、絞ると丸っぽく」）。穴の各辺は円弧（半径 `rho = r/(1-.55p)`、p=開き具合）で、開いているときは少し角のある十一角形、絞るほどほぼ真円になる。回転しながら開閉し、羽根の境目を細い線で表示）。ページを開くと約0.95秒で開き、別ページへのリンクでは約0.56秒で閉じてから移動。JS が動かない場合は CSS で4秒後に隠れる。上下に閉じる旧シャッター演出（`.shutter`）は廃止。AF枠カーソル（マウスのみ）。Lenis。トップのヒーローは写真＋ゆっくりズーム（`.kb`）（回廊の線・スポットライト・REC/ISO 表示はユーザー希望で削除済み）。ヒーロー写真は `images/hero.webp`（2400px、元の hero.jpg 6000px・8MB から変換）。スクロールで視差効果：写真レイヤー `.hero-px` が約0.4倍速で動き、事前にぼかした小さな画像 `images/hero-blur.webp`（640px、ぼかし・暗さ込み）の透明度（CSS 変数 `--hb`）だけを上げて、写真エリアへなめらかにぼかしてつなぐ。タイトル `.hero-txt` は少し速く上がりながら消え、`.hero-cue`（SCROLL↓）は先に消える。下端は `.hero-fade` のグラデーションで黒へ。ヒーローが画面内のときだけ動く。
- ヒーローのスライドショー: `#hero` の `data-slides` にカンマ区切りで写真を並べると、7秒ごとにゆっくりクロスフェード（1枚なら切り替えなし。画面外・タブ非表示中は止まる）。各写真の隣に `名前-blur.webp` があればそれをぼかし用に使い、無ければ CSS でぼかす（`.raw`）。**ユーザーが追加の写真を後で用意する予定**。追加時はヒーロー写真も 2400px 程度の WebP にし、ぼかし版（640px・GaussianBlur 6・明るさ0.75）も作るとよい。
- ヒーローの文言（2026-12-11、ユーザー希望「FRAGMENTS って何？とならないように、スタイリッシュなまま親しみやすく」で C 案）: FRAGMENTS の下に `NS PHOTOGRAPHY · COSPLAY / PORTRAIT`（`.hero-sub`、スマホは字間を詰めて1行）と日本語 `撮影の一瞬を、かけらとして。`（`.hero-jp`、少し遅れてフェードイン）。名前の意味はユーザーも忘れたが「撮影の一瞬一瞬のかけら」の路線で OK とのこと。
- 依頼への一言: トップとギャラリーの About に「撮影のご相談、お気軽にどうぞ →」（`.ab-cta`、request.html へ）、依頼ページの見出し下に「撮影のご相談、お気軽にどうぞ。」（`.rq-soft`）。
- 開いた瞬間の演出: 絞り羽根が開くのと同時に写真がフェードイン、タイトル FRAGMENTS を1文字ずつ（`.ch`、0.08秒間隔）浮かび上がらせ、最後に Visual Portfolio。
- ギャラリー入口（2026-12-12 作り直し、ユーザー希望「ここに入ればたくさん見れる感」→「ボタンの中に収まるくらい、ぎゅっと」）: トップ下部の「Enter the Gallery」ボタン `.gal-btn`（幅 min(520px,86vw)、高さ 132〜168px）の中に、全作品（cosplay＋scenes、64枚）の小さな正方形タイル `images/wall/wall (N).webp`（256px、quality 72、計約620KB）を5段・すき間3pxで詰めた壁 `.gal-wall`（`.gal-row`、偶数段は半タイルずらし）が、1つのまとまりとして左へ約14px/秒で流れる（各段を2回並べて半分動かすとつながるループ）。文字の後ろは `.gal-shade`（中央 .94〜端 .62 の暗幕、タイルは不透明度 .6。ユーザー希望「文字が目立つように暗く」。ホバーで少し薄く）。文字の下に「64 WORKS INSIDE」（`.gal-count`、`data-n` から）。近づいてから（IntersectionObserver、800px 手前）画像を読み込む。タイルと枚数は `make_wall.py`（リポジトリ直下。**コミットする**が `.vercelignore` で公開しない）が作り、index.html の `data-n` を書き換える。**`update_gallery.py` の最後から自動で呼ぶ**（ユーザーが update_gallery.py の末尾に呼び出しを追加。単体でも `python make_wall.py` で実行可）。タイルが無い番号は表示しない（`onerror` で隠す）ので、枚数とタイルがずれても壊れた枠は出ない。ユーザー方針「写真を追加して push したら、なるべく勝手に合ってほしい。複雑な処理は前処理でも可」。旧 `images/strip/` は未使用（残っているだけ）。
- `prefers-reduced-motion` では演出を止める。

**gx.js**（ギャラリーのみ。`fx.js` の後に読み込む）
- 画面下の操作バーは廃止（Light モード・Shutter ボタンともユーザー希望で削除済み）。美術館モードへは**右下の小さな扉アイコン**（`.gx-door`、ドット絵の扉。時々少し開き、ホバーで開いて中の光が見える＋「Exhibition」表示）から入る。Grid / Corridor の切り替えボタンは廃止。
- Corridor: **美術館モード**（横から見た豪華な美術館の回廊）。
  - 入場: 美術館の正面玄関の画面（`.gate`：パネル壁・左右の壁灯 `.sconce`（ゆらぎ）・木の床・アーチの扉枠 `.gframe`・放射状の桟の扇窓 `.gtrans`・彫りパネルと真鍮の取っ手の木の扉 `.door`・扉の隙間から漏れる光、2026-12-09 作り直し。ユーザー「のっぺりしている」）で、扉の前の銘板 `.gin` の「Enter with sound / without sound」を選ぶと、扉が奥へ開いて（rotateY）光があふれ、手前へズームして入る（約1.65秒）。前回の選択は localStorage `nsGallerySound` に保存。展示中は通常のナビと操作バーを隠し、上部に「● EXHIBITION MODE」と Auto / Sound / Exit ボタン。Esc でも退出。
  - 背景: 天井の装飾、額縁パネルの壁、腰壁、木の床、金の額縁＋マット、真鍮のピクチャーランプ、スポットライト、6枚ごとにベルベットのベンチ。**このモードの中だけ** 控えめなゴールド（184,149,90）と木の色を使う（ユーザー希望。サイト全体の配色ルールの例外）。
  - 自動歩行（Auto、初期オン）: 各写真の前で約4.8秒止まり（45%の確率でリアクション）、約75px/秒で次へ。端で折り返す。ユーザーがスクロール/ドラッグ/キー/クリックすると7秒間は手動、その後自動に戻る。
  - キャラ: ゆめにっき風の雰囲気の、頭の大きい（約2頭身）オリジナルのドット絵キャラ（まどつき本人の特徴＝三つ編み・ピンクのセーター等は使わない）。**シンプルでかわいく**（ユーザー希望）: 黒ではなく同系色のやわらかい輪郭線、大きめの目＋白いハイライト、ほっぺの薄いピンク、丸い頭、短い手足、ミトンの手。黒っぽいボブ髪・くすんだ緑のセーター・半ズボン・茶色の靴。カメラは持たない（例外：END での `invite` だけ、正面を向いてカメラを構える。ユーザー希望）。canvas 22×32 に `SP.side`（横向き）と `SP.front`（正面：手を振る・こちらを見る用）を合成（spec: h / arm / legs / lift / hx / hy / front）。目の差分 f/u（見上げ）/b（目を閉じた笑顔）はコードで作る。歩きは `WALK`＝歩幅→立ち→反対の歩幅→立ち、約22px ごと・最短 140ms、歩幅のコマで足音。待機中は瞬き・見上げ・ゆっくり呼吸（頭が1px上下）。ポーズ追加は `SP` の文字列を直接編集する。
  - 遊び心（ユーザー希望）: 入場直後に正面を向いて手を振り「ようこそ」/ キャラをタップ→ぴょんと跳ねて ♡・♪・えへへ 等（`pet`）/ 自動歩行中に約16〜34秒ごと、つまずく・こちらに手を振る・くしゃみ（`stumble` `wave` `sneeze`）/ 写真の前で 35% は写真リアクション、30% はつぶやき「きれい…」「いい光」等（`muse`）/ 写真の間にベンチがあれば 55% の確率で座って休憩、うとうと「z z…」（`rest`）/ 最後の作品の先（END）で一度だけ正面を向いて「またね」（`bye`）/ スポットライトの中に光の粒が漂う（`.motes`、点灯中の写真があるときだけ表示）。写真クリック時のリアクションは `PHOTO_ACTS` の11種だけから選ぶ。
  - 横に進めることがわかる案内（ユーザー希望）: 左右の端に「‹ ›」の丸い矢印（`.nav-arr`、ときどき外側へ揺れる、押すと1枚ずつ移動、端では消える）/ 画面下に進み具合の細い線と点＋「03 / 39」（`.mprog`）/ 入場後約9秒（または操作するまで）、左右に動く点のアイコン付き「← SCROLL / DRAG →」（`.cor-hint`）。
  - 写真クリック → その写真の前まで歩く → ランダムなリアクション（`ACT`、11種：指さし! / うなずき / ジャンプ♪ / 額から外して掲げる♡ / 拍手♡ / くるくる / 背伸び / 首かしげ? / 座って眺める… / 傾いた額を直す! / お辞儀）→ 拡大表示。リアクション中にもう一度クリックで即拡大。
  - サウンド（`AU`、WebAudio で全部合成、音声ファイル無し）: カフェ風ジャズのループ（76BPM、Fmaj7-Em7-Dm7-G7-Cmaj7-Am7-Dm7-G7、エレピ・ウォーキングベース・ブラシ・ときどきビブラフォン）、足音、リアクションごとの効果音（`ACT[].se`）、扉が開く音。タブを隠すと一時停止。
  - `data-lenis-prevent` で Lenis 無効化。画面の約1.4倍以内の写真だけ遅延読み込み。`prefers-reduced-motion` ではアクション無しで即拡大。
  - **2026-12-09 追加（ユーザー希望「美術館モードを極める」）**:
    - 見た目のディテール: 天井のライトレール（`.wall` の背景）＋写真ごとのスポット器具 `.fix` と光の筋 `.beam`（clip-path の台形、`--bt` = 額の上端から天井までの距離、`--H` は 100dvh）。壁に写真の代表色がにじむ `.glow`（`--tc` = gallery の `data-tone`）。床の層 `.deco`（track の中、z-index:1）に、写真ごとの `.dk`（床の光だまり `.pool` ＋真鍮ポールとベルベットロープ `.rope`）。END の上に緑の非常口サイン `.exit`。（「お手を触れないでください」の看板と「NO FLASH」プレートは一度入れたが、写真をタップして見る操作と意味がぶつかるのでユーザー希望で削除）位置は `measure()` で写真の中心 `f.c` から決める。
    - エンディング `invite`: END の前で（自動歩行でも手動でも、止まって約1.6秒）正面を向いてカメラ（`SP.front.arm.cam`）を構える → フラッシュ `.mflash` ＋シャッター音 → 吹き出し「あなたの写真も\n飾ってみない？」→「またね」→ END に `.invited` が付き、依頼ページへのボタン `.mcta`（request.html）が出る。1回の入場で1回（`byeDone`）。reduced-motion では最初からボタンを表示。
    - 夜の美術館: 見ている人の時刻が 19〜5時なら `.cor3d.night`（HUD の ☾/☀ ボタンで切り替え可、入場ごとにリセット）。部屋全体を暗く青っぽく（壁・床に filter、全面に薄い紺のベール `.nveil`）、スポットライトは白っぽく控えめ、目の前の写真だけ照らされる。入口の文言が「夜間開館中」、あいさつが「こんばんは…」。（懐中電灯で照らす方式は、スクロール操作と光の動きが二重になって変な感じがするためユーザー希望でやめた。`SP.side.arm.torch` と SE `torch` は未使用で残っている）
    - ほかのお客さん: 同じスプライトの色違い（`NPAL`: coat / elder / kid / guard）。`makeDraw(ctx, palette)` で描く。`.deco` の中を約40px/秒で近くの写真へ歩き、5〜12秒眺める（ときどき「♪」「ほぉ」など）。昼は3人、夜は警備員だけ（キャラとすれ違うと「こんばんは」→「ごゆっくり」、20秒に1回まで）。reduced-motion では出さない。
    - 見た記録（この端末の localStorage `nsMuseum` = {seen:[写真名], visits, done}）: 写真の前に約1.2秒いると「見た」。銘板に小さな点、画面下に「SEEN 23 / 64」。全部見ると `complete`（「ぜんぶ見てくれた！」→「ありがとう♡」、写真が増えたらまた起きる）。入場回数で `hello` のセリフが変わる（1回目「ようこそ」、2〜4回目「また来てくれた！」、5回目以降「おかえり！」など）。
    - こっちに話しかける `talk`（ユーザー希望で追加）: 写真の前で止まったとき、30% 写真リアクション / 25% つぶやき `muse` / 25% は正面を向いて見ている人に話しかける（1〜2行の吹き出し、`TALK` の中からランダム）。写真の中身は分からないので、セリフは部屋（cosplay / scenes の専用セリフが出やすい）・昼夜・見た枚数（半分見たら1回だけ「もう半分見たね！」、5枚未満なら「まだまだあるよ」等）だけで変える。セリフを増やすときは `TALK` に配列を足す（2行なら ['1行目','2行目']）。
    - **キャラは4人からランダム**（ユーザー希望。案内役ではなく「お客さんの1人」のイメージ。扉の「本日の案内係」表示はユーザー希望で削除）: 入場（扉が出る `setCor(true)`）ごとに `GUIDES` = girl（今までの女の子）/ boy（同じ体で短い髪の頭 `SP.*.headBoy`、青いパーカー `BOYPAL`）/ black（黒猫）/ calico（三毛猫、`CAT.calicoSide/Front` のぶち模様）から1人。猫は `makeCatDraw`（2026-12-09 に描き直し：ユーザー「全然可愛くない」→ 大きな丸い頭・ハイライト付きの大きな目・ピンクの耳とほっぺ・小さな笑った口 `M`・細い体・くるんとした尻尾のちびキャラ。横向き＝`CAT.side`＋`CAT.legs` の A/B/stand/sit、正面＝おすわり `CAT.front`。腕の指定は肉球・カメラは胸の前に変換。キャンバス下寄せで小さいので吹き出しも下げる `.walker.cat .bub`）。猫はエンディングでカメラを持たない（ユーザー希望）：`invite` の代わりに `inviteCat`（正面でおすわり→セリフ→手（前足）を振る、フラッシュ無し）。猫の写真リアクションは手を使わないもの `CAT_ACTS`（うなずき・ジャンプ・くるくる・伸び・首かしげ・おすわり）だけ。セリフはキャラごと（`LINES.human/cat`、話しかけ `TALK` / `TALK_CAT`、猫は「〜にゃ」）。
    - **会った記録はキャラごと**: `nsMuseum.met = {girl:n, boy:n, black:n, calico:n}`。扉が開くとき、それまでに会った回数 `metPrev` で `HELLO[guide]` のあいさつが変わる（0回＝初対面 first、1〜3回＝again、4回以上＝often、夜は nf / na）。例: 黒猫は「にゃ…？」→「にゃ！おぼえてるにゃ」、男の子は「はじめまして！」→「また会えたね」。
    - BGM 4曲（`AU` の `TR`）: Cafe Jazz / Bossa / Piano / Night Box（オルゴール＋レコードのノイズ）。HUD の ♫ ボタンで切り替え（選んだ曲は localStorage `nsGalleryTrack`）。選んでいなければ、昼は入場ごとに3曲からランダム、夜は Night Box。
    - HUD は Auto / Sound / ♫曲 / ☾昼夜 / Exit。スマホ幅では短い表記。
    - **どうぶつの森っぽいブラッシュアップ（2026-12-09、ユーザー希望。キャラや画面デザインはまねせず雰囲気だけオリジナルで）**:
      - 会話: 見ている人へのセリフ（`ACT` の `dlg:1` = hello / talk / gift / complete / invite / inviteCat）は画面下のクリーム色の丸い会話ウィンドウ `.mdlg`（傾いた名前タグ `.nm`、色は `GUIDES[].col`）に、1文字ずつ（48ms）表示。しゃべり声は `AU.voice(GUIDES[].v)`（2文字に1回の短い音、キャラごとに高さが違う。猫は少し上がる）。名前は しずく（女の子）/ そら（男の子）/ よる（黒猫）/ みけ（三毛猫）。セリフが終わると ▼ が揺れ、終わって1.5秒で消える。
      - 感情アイコン: `!` `?` `♪` `♡` `…` `z z…` は頭の上にポンと出るアイコン `.emo`（`speak()`）。それ以外のつぶやきは今までの小さい吹き出し `.bub`。
      - 歩き: ぽよんと上下に弾む（`bounce()`、canvas の transform）＋一歩ごとに足元の土ぼこり `.puff`。
      - 窓: 写真9枚ごとに壁にアーチ窓 `.win`。`sky()` が `.cor3d` に `data-tod`（morning 5〜10時 / day / evening 16〜19時 / night）・`data-ssn`（季節）・`data-wx`（日付から決まる日替わりの天気：clear / cloud / rain、冬は snow）を付け、空の色・太陽/月・雪/雨/花びら/落ち葉が変わる。30秒ごとに更新。
      - BGM: 曲を自分で選んでいなければ時間帯で変わる（朝 Piano / 昼 Cafe Jazz / 夕方 Bossa / 夜 Night Box、`hourTrack()`）。
      - 説明プレート: 撮影データがある写真は、前に立つと銘板の下に日付と焦点距離・F値・シャッター速度が出る（`.plate small`）。
      - ミュージアムカード: HUD の「✉ Card」で開く `.mcard`。来館日スタンプ（10個で1枚、`nsMuseum.days`）、アルバム（見た写真・もらったポストカードはサムネイル、まだは「？」。タップでその写真まで移動）、ポストカード枚数。
      - おみやげ: その日はじめての入場で、あいさつのあとにキャラが「今日のおみやげ！」→ ポストカード（まだもらっていない写真から1枚）が飛んで Card ボタンへ（`giveCard()`、`nsMuseum.cards`、ボタンに赤い点）。
    - `.cor3d` は `overflow:clip`（フォーカス移動などで中身がずれないように。hidden だとプログラムからスクロールできてしまい画面が崩れた）。

**request.html**（撮影依頼ページ）
- ヘッダー・フッターは他ページと同じ。メニューは全ページ Home / Gallery / Request / About（request から About は `index.html#about`）。スマホ幅（560px 以下）はメニューの間隔と字間を詰めて4項目を収めている（fx.css 末尾）。
- 見た目は fx.css の `.rq-*`（Tailwind を使わず普通の CSS）。「X で DM を送る」は https://x.com/NS_Photograph、「DM の文面をコピー」は `#rq-copy` の `data-text` をクリップボードへ（使えないときは execCommand で代替）。
- 撮影規約は、ユーザーが書いた規約を意味を変えずに言い回しだけ整えたもの（です・ます調）。規約の中身を変えるときは request.html を直接編集する。

## 既知の問題・未対応
1. （解決済み）23・35 番の欠番は復元済み。
2. （解決済み）コスプレ写真は全部 WebP 化済み。元の JPG は `_originals/` に退避。
3. （解決済み）hero / profile / og-card は軽量版に置き換え済み。`hero.jpg`・`profile.jpg`・`og-card.webp.png` は未使用だがリポジトリに残っている（不要なら退避・削除可）。
4. （解決済み 2026-12-08）Tailwind CDN → 事前ビルドの `tw.css`。Lenis も自前配信。
5. （解決済み 2026-12-08）一覧・美術館はサムネイル、拡大表示だけ原寸。ギャラリーの写真データ量は原寸 18.6MB に対しサムネイル 2.7MB、トップの厳選は 5.1MB（縮小前）に対し 0.44MB。トップの厳選写真も長辺 2048px に縮小（最大 1.6MB → 611KB）。
6. 美術館モードは実機で未確認。歩く速さ（自動 75px/秒）、止まる時間、キャラの大きさ、背景の明るさ、BGM と効果音の音量（`mus`/`sfx` の gain）を見て調整する。キャラに愛着がわくことを重視。
7. 動作確認は、ブラウザ上ではまだ十分にできていない部分がある。変更後は「動作確認」の手順で確認すること。

## 方針メモ
- **Tailwind 事前ビルド**: 済み（`tw.css` をコミットする方式。Vercel 側のビルド設定は変えず静的サイトのまま）。
- **サムネイル**: 済み（`images/thumbs/`）。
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
1. （済）欠番画像の復元 → WebP一括変換 → JPG退避
2. （済）hero / profile のWebP化
3. （済）Tailwind の事前ビルド化
4. （済）サムネイル生成
5. 美術館回廊の実機調整
6. 余力: COOL ↔ WARM スライダー、写真ごとのキャプション
