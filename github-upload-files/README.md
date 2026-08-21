# 名刺管理 & 営業支援 AI アプリケーション (Business Card Manager)

Gemini 3.x Vision AI による高精度な名刺自動セグメンテーション（複数枚同時認識対応）・OCR構造化、Googleスプレッドシート連携、Google Maps連携、および営業支援用AIプロンプト自動生成・企業リサーチ機能を備えたクロスプラットフォーム対応（Windows / Android / Web / PWA）名刺管理アプリケーションです。

---

## 🚀 主な機能・特徴

1. **AI-OCR & 複数名刺自動セグメンテーション (Gemini 3.x Vision)**
   * **カメラ撮影 / ギャラリー選択 / ドラッグ＆ドロップ / PDFアップロード対応**（複数ページPDFも自動分割）。
   * 1枚の写真内に複数枚の名刺（3〜5枚）が並んで写っていても、Gemini 3.x Vision が各名刺領域（`box_2d` 正規化座標）を自動検出し、個別に高画質トリミング（切り出し）して一括構造化。
   * 会社名、カナ、部署名、役職、氏名、カナ、郵便番号、住所、代表TEL、直通/携帯TEL、**FAX番号**、Email、WebサイトURL、OCRステータスを高精度に抽出。
   * 最新の **Gemini 3.0 Flash**（推奨・高速）、**Gemini 3.0 Pro**（高精度）、**Gemini 3.5 Flash** に対応。

2. **Google スプレッドシート & ローカルストレージ ハイブリッド連携**
   * スプレッドシートテーブル定義書（`cards` / `ai_researches`）に100%準拠（FAX項目追加）。
   * **ローカル管理:** IndexedDB（Dexie.js）による完全オフライン動作＆即時永続化。
   * **スプレッドシート連携:** Google Apps Script (GAS) Webhook によるワンクリック自動行追加・同期。
   * **CSV / JSON 入出力:** Excel/スプレッドシート互換のBOM付きCSVエクスポート・インポート、完全JSONバックアップ＆復元。

3. **Google Maps & ワンクリック外部連携**
   * 詳細画面の住所横のピンアイコンから、ワンクリックでGoogle Maps（`https://www.google.com/maps/search/?api=1&query={address}`）を起動。
   * 電話番号発信（`tel:`）、メール作成（`mailto:`）、Webサイト表示にも対応。

4. **営業支援：AIプロンプト自動生成 & 企業調査ログ (Gemini 3.x)**
   * 登録された名刺の「会社名」「役職」「部署」から、以下の営業用プロンプトをワンクリック自動生成・コピー可能：
     1. **企業分析:** `「{会社名}の直近の主要事業、ニュース、IR情報、注力分野を箇条書きで要約してください。」`
     2. **業界課題・仮説出し:** `「{会社名}が属する業界の最新動向と、{部署・役職}が直面しやすいビジネス課題・ニーズを3点挙げてください。」`
     3. **アプローチメール案:** `「{会社名}の{役職} {氏名}様宛ての初回アプローチメールの文面を作成してください。」`
   * **AI即時リサーチ実行:** アプリ内で直接Gemini 3.x APIを実行し、要約・分析結果を `ai_researches` テーブルに履歴として蓄積。

5. **洗練されたレスポンシブ UI/UX**
   * **PC（Windows）:** 一覧リストと詳細プレビュー・編集・リサーチを同時に確認できる2ペインレイアウト。
   * **モバイル（Android）:** 片手操作しやすい下部ナビゲーション＆中央フローティングカメラFAB。

---

## 🛠️ 開発環境・起動方法

### 前提条件
* Node.js v18以上 (v24推奨)
* npm

### インストールと起動
```bash
# 依存関係のインストール（初回のみ）
npm install

# 開発用ローカルサーバーの起動
npm run dev

# プロダクションビルド
npm run build
```

ブラウザで `http://localhost:5173/` にアクセスして利用します。

---

## ⚙️ 初期設定・使い方

1. **Gemini APIキーの設定（任意）**
   * 右上の「設定」アイコンをクリックし、Google AI Studio で取得した API Key を入力して保存します。
   * 使用モデルは **Gemini 3.0 Flash**、**Gemini 3.0 Pro**、**Gemini 3.5 Flash** 等から自由に選択可能です。
   * ※ APIキーが未設定の場合でも、**デモモード**で複数名刺のセグメンテーション・切り出し・登録・営業リサーチの全フローを即座にお試しいただけます。

2. **Google スプレッドシート連携（GAS Webhook）の設定手順**
   1. Googleスプレッドシートを新規作成し、シート名を `cards` および `ai_researches` とします。
   2. 「拡張機能」 > 「Apps Script」を開き、アプリ設定画面の「GAS用スクリプトをコピー」ボタンで取得したコードを貼り付けます。
   3. 「デプロイ」 > 「新しいデプロイ」 > 種類の選択「ウェブアプリ」
      * 次のユーザーとして実行: 「自分」
      * アクセスできるユーザー: 「全員」
   4. 発行された「ウェブアプリURL」をアプリ設定画面の「Google Apps Script Webhook URL」に入力して保存します。
   5. 「名刺登録時にスプレッドシートへ自動送信する」にチェックを入れると、スキャン・手動登録時に自動連携されます。

---

## 📊 データスキーマ（テーブル定義）

### `cards` テーブル（名刺マスタ）
| 列 | 物理名 | 論理名 | 説明 / 登録例 |
|---|---|---|---|
| A | `card_id` | 名刺ID (PK) | `BC-YYYYMMDD-XXXX` |
| B | `company_name` | 会社名 | 必須 |
| C | `company_kana` | 会社名（カナ） | カタカナ |
| D | `department` | 部署名 | 例: 営業推進部 デジタル戦略課 |
| E | `position` | 役職 | 例: 部長 / 課長 |
| F | `full_name` | 氏名 | 必須 |
| G | `full_name_kana` | 氏名（カナ） | 例: ヤマダ タロウ |
| H | `postal_code` | 郵便番号 | 例: 100-0001 |
| I | `address` | 住所 | 都道府県〜ビル名 |
| J | `map_url` | Google Map URL | マップ検索URL |
| K | `tel_company` | 代表電話番号 | 例: 03-1234-5678 |
| L | `tel_direct` | 直通/携帯番号 | 例: 090-1234-5678 |
| M | `fax` | FAX番号 | 例: 03-1234-5679 |
| N | `email` | メールアドレス | 小文字正規化 |
| O | `website_url` | WebサイトURL | https://... |
| P | `image_url` | 名刺画像データ | 切り出し画像DataURL |
| Q | `input_source` | 取込元 | MOBILE_CAMERA / PC_PDF / PC_JPEG / MANUAL |
| R | `ocr_status` | OCRステータス | COMPLETED / NEEDS_REVIEW / FAILED |
| S | `memo` | 備考・メモ | 面談メモなど |
| T | `created_at` | 登録日時 | YYYY-MM-DD HH:mm:ss |
| U | `updated_at` | 更新日時 | YYYY-MM-DD HH:mm:ss |

### `ai_researches` テーブル（営業支援AI調査ログ）
| 列 | 物理名 | 論理名 | 説明 / 登録例 |
|---|---|---|---|
| A | `research_id` | 調査ID (PK) | `RES-YYYYMMDD-XXXX` |
| B | `card_id` | 名刺ID (FK) | 対象の `card_id` |
| C | `prompt_type` | プロンプト種別 | COMPANY_OVERVIEW / INDUSTRY_PAIN_POINTS / APPROACH_MAIL |
| D | `generated_prompt` | 生成プロンプト | 生成されたプロンプト本文 |
| E | `ai_response` | AI調査結果 | AIによる要約・分析結果テキスト |
| F | `created_at` | 実行日時 | YYYY-MM-DD HH:mm:ss |