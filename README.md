# LUNARIA　星詠みのタロット

星空の聖堂でカードを選び、絵に込めた意味を読み解く日本語の3Dタロット占いです。大アルカナ22枚と小アルカナ56枚を収録しています。

**[ブラウザで占いをはじめる](https://lunaria.saedgewell.workers.dev/)**

[単体版をダウンロード（約85 MiB）](https://github.com/otomatty/lunaria/raw/refs/heads/main/Lunaria.html)　・　[スマホ画面](docs/previews/mobile.png)　・　[4種類の「5」を見比べる](docs/previews/fives.png)　・　[数札40枚の図解を読む](https://github.com/otomatty/lunaria/raw/refs/heads/main/output/pdf/Lunaria-40.pdf)

![星詠みのタロットのホーム画面](docs/previews/home.png)

## すぐに占う

パソコンやスマホで[Web版](https://lunaria.saedgewell.workers.dev/)を開くと、そのまま占えます。Web版と単体版の履歴は別々に保存されます。

### オフラインで使う場合

GitHub から入手する場合は、上の「単体版をダウンロード」を右クリックし、リンク先を `Lunaria.html` という名前で保存してください。通常のクリックでは HTML の中身が文字で表示されることがあります。

保存した [Lunaria.html](./Lunaria.html) を Chrome や Edge で開きます。絵、書体、解説がすべて入っているので、保存後はインストールやネット接続が不要です。初回の読み込みには少し時間がかかることがあります。

### 占い方

1. 「占いをはじめる」を押して、一枚引きか三枚引きとテーマを選びます。テーマは総合運・恋愛・仕事・人間関係の4種類です。
2. 最初は大アルカナ22枚と小アルカナ56枚のフルデッキが選ばれています。大アルカナだけでも占えます。
3. 「カードを混ぜる」を押し、気になる一枚を選びます。78枚のときは左右の矢印かスワイプで4つの山札を行き来できます。三枚引きでは選んだ順に過去・現在・未来を表します。途中から残りをおまかせにすることもできます。
4. めくられた絵を押すと、拡大して上下を回転できます。「結果を読む」では正逆とテーマに応じた読みと、今日試せる小さな行動を表示します。拡大表示で向きを変えても占い結果は変わりません。

## 小アルカナを見比べる

「カード図鑑」から「数字で比較」を開くと、エースから10まで、数字ごとにワンド・カップ・ソード・ペンタクルの絵を並べられます。カードを選ぶと、その絵の象徴と正位置・逆位置の解釈を読めます。左右キーで数字やカードを移動できます。

数札を引いたときは、占い結果の「絵に込めた意味」を開き、「同じ数字の4枚を比べる」を押してください。比較画面を閉じると、読みかけの位置に戻ります。過去の占いでも同じ操作ができます。

[数札の図像と参考文献](docs/numbered-cards.md) には、40の場面を一覧にしました。[A4横の図解冊子](output/pdf/Lunaria-40.pdf) では1ページに一つの数字を取り上げ、4枚の絵と読みどころ、正逆のキーワードを載せています。

## 履歴と音

[聖堂の響きを試聴する（三枚引き、約15秒のステレオ音声）](https://raw.githubusercontent.com/otomatty/lunaria/main/docs/previews/sanctuary.mp3)

- 履歴はカードをめくったときに現在のブラウザ内へ保存し、直近50件を残します。「占い履歴」から1件ずつ、またはまとめて削除できます。
- 端末間の同期はありません。ブラウザの設定によっては履歴が残らず、単体版を別の場所に移すと履歴が引き継がれない場合があります。アプリは占い内容を送信しません。
- 音は初期状態でオフです。右上のスピーカーを押すと、聖堂を吹き抜ける風と遠くの水滴が響きます。三枚引きでは、絵柄が光るたびにガラスの粒が散るような音が左から右へ移ります。
- 小アルカナをめくると、ワンドには火の粉、カップには水滴、ソードには風、ペンタクルには砂粒の音が重なります。カード図鑑でも一枚ずつ聴き比べられます。
- 環境音と効果音は Web Audio API で端末内で作ります。単体版でも音声ファイルのダウンロードは不要です。タブを離れると音が一時停止します。
- 動きを減らす設定が有効な端末では演出を短縮します。WebGL 2 が使えない場合は CSS の立体表示に切り替わります。

## 制作と構成

全78枚の原画、裏面、縦横の背景を組み込みの画像生成ツール image_gen で制作しました。カードごとに人物、情景、シンボルを指定し、絵を確認して選定しています。文字、番号、金の縁飾りは描画時に重ねています。

| 内容 | 場所 |
| --- | --- |
| 原画のWebPと軽量版 | [public/art](public/art/) |
| 大アルカナと背景などの生成指示 | [docs/art-prompts.md](docs/art-prompts.md) |
| 小アルカナの生成指示 | [docs/minor-prompts.md](docs/minor-prompts.md) |
| 抽選、並び順、履歴 | [src/arcana.ts](src/arcana.ts) |
| 大アルカナと三枚の読み | [src/meanings.ts](src/meanings.ts) |
| 小アルカナの読み | [ワンド](src/wands.ts)・[カップ](src/cups.ts)・[ソード](src/swords.ts)・[ペンタクル](src/pentacles.ts) |
| 数字ごとの絵の見出し | [src/numbered.ts](src/numbered.ts) |
| 額装、立体表示、配り方 | [plate.tsx](src/plate.tsx)・[render.ts](src/render.ts)・[Stage.tsx](src/Stage.tsx)・[layout.ts](src/layout.ts) |
| 聖堂の残響、環境音、カードの効果音 | [acoustics.ts](src/acoustics.ts)・[audio.ts](src/audio.ts) |
| 使用ライブラリと書体のライセンス | [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt) と単体HTML内 |

抽選はシャッフル時に全カードの順番と正逆を確定します。正逆は各札について独立に等確率です。4つの山札を移動しても順番は変わりません。占い文は本作のために書いた日本語の解釈です。

## 開発用

Node.js 24 と npm を使用しています。PowerShell では `npm.cmd` でも実行できます。通常の利用には以下の操作は不要です。

```sh
npm ci
npm run dev
```

開発用URLは [http://127.0.0.1:5267](http://127.0.0.1:5267) です。

| コマンド | 処理 |
| --- | --- |
| `npm run release` | 型チェック後、静的配信用の `dist/` と単体版 `Lunaria.html` を作成 |
| `npm run build` | 型チェックと静的配信用のビルド |
| `npm run build:production` | テスト、型チェック、ビルド、配信ファイルの確認 |
| `npm run preview` | 静的配信版をローカルで確認 |
| `npm test` | 絵の重複とサイズ、解釈、数札の対応、抽選、画面配置、履歴、残響と効果音を検証 |
| `npm run test:ui` | ビルド済みの両形式を Chromium で操作し、表示、履歴の復元、ステレオ出力と発光の同期を検証 |
| `npm run guide` | アプリと同じ額装と本文から図解冊子を作成 |

ブラウザテストと冊子作成には Playwright の Chromium が必要です。未導入の場合は `npx playwright install chromium` で準備できます。ブラウザテストは静的ファイルをローカルで読み込み、単体版はオフラインで直接開きます。

## Cloudflareへの本番デプロイ

[本番サイト](https://lunaria.saedgewell.workers.dev/) は Cloudflare Workers の `lunaria` で配信しています。[wrangler.jsonc](wrangler.jsonc) には本番環境だけを定義し、バージョンごとのプレビューURLを無効にしています。

### GitHub からの自動デプロイ

[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) との接続後は、`otomatty/lunaria` の `main` にプッシュすると `npm run build:production` が走ります。テスト、型チェック、ビルド、配信ファイルの検証にすべて合格した場合にだけ、`npx wrangler deploy --strict` で公開します。その他のブランチとプルリクエストのプレビューは無効です。

接続の確認と初回登録には [connect-builds.ps1](scripts/connect-builds.ps1) を使えます。PowerShell 7 と Cloudflare CLI（`cf`）を使用し、本番のアカウントにログインして実行します。Cloudflare の GitHub 連携が対象リポジトリを読めることと、利用を許可されたビルドトークンが必要です。

```powershell
# 接続済みか、これから登録する内容を確認
./scripts/connect-builds.ps1

# 初回だけ実行。引数は Cloudflare に登録済みの表示名
./scripts/connect-builds.ps1 -Apply -BuildTokenName 'ビルドトークンの名前'
```

認証の値はコマンドやリポジトリに記入しません。既存の連携設定がある場合、スクリプトは変更せずに終了します。ビルド履歴は Cloudflare の `lunaria` から確認できます。自動デプロイが完了すると、本番の `/version.json` に公開したコミットの SHA が入ります。

### 手動での公開

初回は `npm ci` で依存関係を用意し、`npx wrangler login` で本番の Cloudflare アカウントにログインします。

```sh
npx wrangler whoami
npm run deploy
```

`npm run deploy` は `npm run build:production` を実行し、すべての確認が通ったら `dist/` の内容だけを本番に反映します。公開せずに確認する場合は `npm run build:production` に続いて `npx wrangler deploy --dry-run --strict` を実行します。
