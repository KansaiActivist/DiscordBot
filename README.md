# Discord NPB Bot

Discord.js v14 を使用した日本語対応Discord Botです。

## 機能

- `/baseball`：選択した球団の当日試合情報を表示
- 試合開始前：対戦カード、開始予定時刻、球場、先発予想、公開済みスタメン、今季成績
- 試合中：スコア、イニング、取得可能な打席状況、試合経過
- 途中出場：テキスト速報に記録された代打・代走・守備交代・投手交代を抽出
- 試合終了後：最終スコア、勝敗投手、セーブ、観客数、試合時間、試合別打撃・投手成績
- `/weather`：都道府県の現在の天気
- `/ping`、`/react`、`/say`
- `/baseball` はBot全体で1時間あたり最大10回に制限

## 必要環境

- Node.js 20以上
- DiscordアプリケーションとBotトークン

## セットアップ

1. リポジトリをクローンします。
2. ルートにある `.env.example` を `.env` にコピーします。
3. `.env` にBotトークンとApplication IDを設定します。
4. 依存関係をインストールします。
5. スラッシュコマンドを登録し、Botを起動します。

```bash
npm install
npm run deploy
npm start
```

`.env` の設定例：

```env
TOKEN=YOUR_DISCORD_BOT_TOKEN
CLIENT_ID=YOUR_DISCORD_APPLICATION_ID
```

`.env` はGit管理対象外です。実際のトークンをコミットしないでください。

## FeatherPanel / Pterodactyl

起動コマンドは `npm start` または `node index.js` に設定してください。コマンド登録はサーバー起動コマンドに連結せず、必要なときにコンソールから `npm run deploy` を個別実行してください。

## プレイ中ステータス

Bot起動時にDiscordのアクティビティを `プレイ中：精スプ` に固定します。変更する場合は `index.js` の `ACTIVITY_NAME` を編集してください。

## データ提供元

野球データはSPAIA NPB APIを利用します。非公式の公開エンドポイントを利用しているため、提供状況・応答形式・速報反映時刻は変更される場合があります。API側で未公開の情報は表示できません。

天気情報は既存の天気機能の実装に従います。
