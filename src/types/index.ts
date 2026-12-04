// 名刺管理アプリ 型定義

// 名刺レコード型 (cards テーブル準拠)
export interface BusinessCard {
  card_id: string; // BC-YYYYMMDD-XXXX (PK)
  company_name: string; // 会社名
  company_kana?: string | null; // 会社名（カナ）
  department?: string | null; // 部署名
  position?: string | null; // 役職
  full_name: string; // 氏名
  full_name_kana?: string | null; // 氏名（カナ）
  postal_code?: string | null; // 郵便番号 (例: 100-0001)
  address?: string | null; // 住所
  map_url?: string | null; // Google Maps URL
  tel_company?: string | null; // 代表電話番号
  tel_direct?: string | null; // 直通/携帯電話番号
  tel_extension?: string | null; // 内線番号 (例: 1234, 内線1234)
  fax?: string | null; // FAX番号
  email?: string | null; // メールアドレス
  website_url?: string | null; // WebサイトURL
  image_url?: string | null; // 名刺画像データ（Google Drive URL / 相対パス）※ローカルには保持しない
  input_source: 'MOBILE_CAMERA' | 'PC_PDF' | 'PC_JPEG' | 'MANUAL'; // 取込元
  ocr_status: 'COMPLETED' | 'NEEDS_REVIEW' | 'FAILED'; // OCRステータス
  memo?: string | null; // 備考・メモ
  created_at: string; // 登録日時 (YYYY-MM-DD HH:mm:ss)
  updated_at: string; // 更新日時 (YYYY-MM-DD HH:mm:ss)
  box_2d?: [number, number, number, number] | null; // [ymin, xmin, ymax, xmax] (0-1000)
}

// 営業支援・AI調査ログ型 (ai_researches テーブル準拠)
export interface AiResearch {
  research_id: string; // RES-YYYYMMDD-XXXX (PK)
  card_id: string; // 名刺ID (FK)
  prompt_type: 'COMPANY_OVERVIEW' | 'INDUSTRY_PAIN_POINTS' | 'APPROACH_MAIL' | 'CUSTOM'; // プロンプト種別
  generated_prompt: string; // 生成プロンプト全文
  ai_response?: string | null; // AI調査結果テキスト
  created_at: string; // 実行日時 (YYYY-MM-DD HH:mm:ss)
}

// Gemini Vision API OCR検出結果スキーマ
export interface GeminiOcrCardItem {
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax] 0-1000
  company_name: string;
  company_kana?: string | null;
  department?: string | null;
  position?: string | null;
  full_name: string;
  full_name_kana?: string | null;
  postal_code?: string | null;
  address?: string | null;
  tel_company?: string | null;
  tel_direct?: string | null;
  tel_extension?: string | null;
  fax?: string | null;
  email?: string | null;
  website_url?: string | null;
  ocr_status: 'COMPLETED' | 'NEEDS_REVIEW';
}

export interface GeminiOcrResponse {
  cards: GeminiOcrCardItem[];
}

// アプリ設定
export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  useMockOcrIfNoKey: boolean;
  googleSpreadsheetUrl?: string;
  gasWebhookUrl?: string;
  gasAccessToken?: string; // GAS アクセスパスワード（認証トークン）
  autoSyncGoogleSheets: boolean;
  storageMode: 'LOCAL' | 'HYBRID' | 'GOOGLE_DRIVE';
  saveImagesToDriveOnly: boolean; // 画像はローカルに保持せずGoogle Driveのみ
  mobileNoLocalStorage: boolean; // モバイル時は端末にデータを一切保存しない（セキュア運用）
}

// Gemini 利用可能モデル選択肢
export interface GeminiModelOption {
  id: string; // モデルID（例: gemini-2.5-flash）
  displayName: string; // 表示名（例: Gemini 2.5 Flash）
  description?: string; // モデルの説明
  source?: 'api' | 'preset'; // 取得元（Google API / プリセット）
}

// UI表示用フィルタ・ソート
export interface CardFilterOptions {
  searchQuery: string;
  ocrStatus: 'ALL' | 'COMPLETED' | 'NEEDS_REVIEW' | 'FAILED';
  sortBy: 'created_at_desc' | 'created_at_asc' | 'company_name_asc' | 'full_name_asc';
}

// トースト通知
export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

// スキャン中の名刺候補
export interface ScannedCardCandidate extends GeminiOcrCardItem {
  tempId: string;
  croppedImageUrl: string;
  selected: boolean;
}