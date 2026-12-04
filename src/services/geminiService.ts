import type { GeminiOcrResponse, BusinessCard, GeminiModelOption } from '../types';

const OCR_SYSTEM_INSTRUCTION = `あなたは日本国内のビジネス名刺を文字認識・構造化し、名刺の正確な輪郭を切り出す最高性能のAI-OCRエンジンです。
入力された画像/PDFに写っている名刺をすべて識別し、各名刺の情報と正確な四隅のバウンディングボックスをJSON配列（cards）として出力してください。

【重要：box_2d の指定ルール】
- box_2d: [ymin, xmin, ymax, xmax] (0〜1000の整数)
- 机、背景、用紙の余白を一切含めず、名刺の紙の四角形（外枠）のみをタイトに囲む座標を出力してください。

【抽出ルール】
1. 会社名、氏名、住所、TEL、内線番号、FAX、メール、役職、部署を正確に抽出。
2. 必ず指定されたJSONフォーマットのみを出力してください。`;

const OCR_USER_PROMPT = `名刺の四隅の輪郭（box_2d）を余白なしでタイトに検出し、テキスト情報を抽出してJSONで出力してください。`;

const OCR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    cards: {
      type: 'array',
      description: '検出された名刺のリスト',
      items: {
        type: 'object',
        properties: {
          box_2d: {
            type: 'array',
            description: '名刺の四隅をぴったり囲む座標 [ymin, xmin, ymax, xmax] (0-1000)',
            items: { type: 'integer' },
            minItems: 4,
            maxItems: 4
          },
          company_name: { type: 'string', description: '会社名・組織名' },
          company_kana: { type: 'string', description: '会社名フリガナ', nullable: true },
          department: { type: 'string', description: '部署名', nullable: true },
          position: { type: 'string', description: '役職', nullable: true },
          full_name: { type: 'string', description: '氏名' },
          full_name_kana: { type: 'string', description: '氏名フリガナ', nullable: true },
          postal_code: { type: 'string', description: '郵便番号', nullable: true },
          address: { type: 'string', description: '住所', nullable: true },
          tel_company: { type: 'string', description: '代表電話番号', nullable: true },
          tel_direct: { type: 'string', description: '直通/携帯番号', nullable: true },
          tel_extension: { type: 'string', description: '内線番号（例: 1234, 内線1234など）', nullable: true },
          fax: { type: 'string', description: 'FAX番号', nullable: true },
          email: { type: 'string', description: 'メールアドレス', nullable: true },
          website_url: { type: 'string', description: 'WebサイトURL', nullable: true },
          ocr_status: { type: 'string', enum: ['COMPLETED', 'NEEDS_REVIEW'] }
        },
        required: ['box_2d', 'company_name', 'full_name', 'ocr_status']
      }
    }
  },
  required: ['cards']
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Gemini 3.7 / 3.6 / 3.5 / 3.0 / 2.5 / 2.0 の全世代フォールバックリスト
const ACTIVE_FALLBACK_MODELS = [
  'gemini-3.7-flash',
  'gemini-3.7-pro',
  'gemini-3.6-flash',
  'gemini-3.6-pro',
  'gemini-3.5-flash',
  'gemini-3.5-pro',
  'gemini-3.0-flash',
  'gemini-3.0-pro',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash'
];

// API未取得時・オフライン時に表示するプリセットモデル一覧
export const PRESET_GEMINI_MODELS: GeminiModelOption[] = [
  { id: 'gemini-3.7-flash', displayName: 'Gemini 3.7 Flash (最先端・ハイブリッド推論・推奨)', source: 'preset' },
  { id: 'gemini-3.7-pro', displayName: 'Gemini 3.7 Pro (最高峰・最深層思考モデル)', source: 'preset' },
  { id: 'gemini-3.6-flash', displayName: 'Gemini 3.6 Flash (最新鋭・最速)', source: 'preset' },
  { id: 'gemini-3.6-pro', displayName: 'Gemini 3.6 Pro (高度深層推論)', source: 'preset' },
  { id: 'gemini-3.5-flash', displayName: 'Gemini 3.5 Flash (超高速・高精度)', source: 'preset' },
  { id: 'gemini-3.5-pro', displayName: 'Gemini 3.5 Pro (深層分析)', source: 'preset' },
  { id: 'gemini-3.0-flash', displayName: 'Gemini 3.0 Flash (高速)', source: 'preset' },
  { id: 'gemini-2.5-flash', displayName: 'Gemini 2.5 Flash (主力安定)', source: 'preset' },
  { id: 'gemini-2.0-flash', displayName: 'Gemini 2.0 Flash (超低遅延)', source: 'preset' }
];

/**
 * モデルIDから余分な空白や "models/" プレフィックスを除去して正規化
 */
export function normalizeGeminiModelId(modelName: string): string {
  return (modelName || '').trim().replace(/^models\//i, '');
}

/**
 * モデルIDからバージョン番号を抽出して比較用スコアを算出（新しい世代ほど大きい値）
 */
function extractModelVersionScore(modelId: string): number {
  const match = modelId.match(/gemini-(\d+)(?:\.(\d+))?/i);
  if (!match) return 0;
  const major = parseInt(match[1], 10) || 0;
  const minor = parseInt(match[2] || '0', 10) || 0;
  return major * 100 + minor;
}

/**
 * Google Gemini API (models.list) から現在のAPIキーで利用可能なモデル一覧を自動取得
 */
export async function fetchAvailableGeminiModels(apiKey: string): Promise<GeminiModelOption[]> {
  const trimmedKey = (apiKey || '').trim();
  if (!trimmedKey) {
    throw new Error('Gemini APIキーが未入力です。');
  }

  const collected: GeminiModelOption[] = [];
  const seenIds = new Set<string>();
  let pageToken: string | undefined = undefined;
  const maxPages = 5;

  for (let page = 0; page < maxPages; page++) {
    const params = new URLSearchParams({
      key: trimmedKey,
      pageSize: '100'
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models?${params.toString()}`;
    const res = await fetch(endpoint, { method: 'GET' });

    if (!res.ok) {
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        throw new Error('APIキーが無効、または権限がありません。キーをご確認ください。');
      }
      throw new Error(`モデル一覧の取得に失敗しました (HTTP ${res.status})`);
    }

    const data = await res.json();
    const rawModels: any[] = Array.isArray(data?.models) ? data.models : [];

    for (const m of rawModels) {
      const methods: string[] = Array.isArray(m?.supportedGenerationMethods)
        ? m.supportedGenerationMethods
        : [];
      // generateContent 非対応のモデル（埋め込み専用など）は除外
      if (!methods.includes('generateContent')) continue;

      const id = normalizeGeminiModelId(m?.name || '');
      if (!id || seenIds.has(id)) continue;

      // Gemini系モデルを対象（embedding系は除外）
      const lowerId = id.toLowerCase();
      if (!lowerId.startsWith('gemini-') || lowerId.includes('embedding')) continue;

      seenIds.add(id);
      const displayName = m?.displayName ? `${m.displayName} (${id})` : id;
      collected.push({
        id,
        displayName,
        description: m?.description || undefined,
        source: 'api'
      });
    }

    if (data?.nextPageToken) {
      pageToken = data.nextPageToken;
    } else {
      break;
    }
  }

  // 新しい世代・安定版（preview/exp より通常版を優先しつつ世代降順）でソート
  collected.sort((a, b) => {
    const scoreDiff = extractModelVersionScore(b.id) - extractModelVersionScore(a.id);
    if (scoreDiff !== 0) return scoreDiff;

    const aIsPreview = /preview|exp|experimental/i.test(a.id) ? 1 : 0;
    const bIsPreview = /preview|exp|experimental/i.test(b.id) ? 1 : 0;
    if (aIsPreview !== bIsPreview) return aIsPreview - bIsPreview;

    return a.id.localeCompare(b.id);
  });

  return collected;
}

export async function analyzeBusinessCardsWithGemini(
  base64Data: string,
  apiKey?: string,
  modelName: string = 'gemini-3.7-flash',
  mimeType: string = 'image/jpeg',
  onLog?: (msg: string) => void
): Promise<GeminiOcrResponse> {
  const log = (m: string) => {
    console.log(m);
    if (onLog) onLog(m);
  };

  if (!apiKey || !apiKey.trim()) {
    log('❌ エラー: Gemini APIキーが未入力です');
    throw new Error('Gemini APIキーが未設定です。');
  }

  let rawBase64 = base64Data;
  if (base64Data.includes(',')) {
    rawBase64 = base64Data.split(',')[1];
  }

  const normalizedPrimary = normalizeGeminiModelId(modelName);
  const modelsToTry = [normalizedPrimary, ...ACTIVE_FALLBACK_MODELS].filter(
    (v, i, a) => v && a.indexOf(v) === i
  );

  let lastError: any = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const currentModel = modelsToTry[i];
    log(`🌐 Google Gemini API (${currentModel}) へ解析リクエスト送信中...`);

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${apiKey.trim()}`;

    const requestBody = {
      systemInstruction: { parts: [{ text: OCR_SYSTEM_INSTRUCTION }] },
      contents: [
        {
          role: 'user',
          parts: [
            { text: OCR_USER_PROMPT },
            {
              inlineData: {
                mimeType: mimeType,
                data: rawBase64
              }
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: OCR_RESPONSE_SCHEMA
      }
    };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (res.status === 503 || res.status === 429 || res.status === 500) {
        log(`⚠️ ${currentModel} が混雑中 (${res.status}) のため、安定モデルへ自動切替します...`);
        await delay(600);
        continue;
      }

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini API エラー (${res.status}): ${errText}`);
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error('APIから応答がありませんでした。');

      log(`✅ Gemini AI (${currentModel}) による輪郭検出＆認識が完了しました！`);
      return JSON.parse(rawText) as GeminiOcrResponse;
    } catch (err: any) {
      lastError = err;
      if (i < modelsToTry.length - 1) {
        log(`🔄 安定モデル ${modelsToTry[i + 1]} で自動再試行中...`);
        await delay(400);
      }
    }
  }

  throw lastError || new Error('すべてのAIモデルでリクエストが失敗しました。');
}

export async function executeSalesResearchWithGemini(
  prompt: string,
  apiKey?: string,
  modelName: string = 'gemini-3.7-flash'
): Promise<string> {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Gemini APIキーが未設定です。');
  }

  const normalizedPrimary = normalizeGeminiModelId(modelName);
  const modelsToTry = [normalizedPrimary, ...ACTIVE_FALLBACK_MODELS].filter(
    (v, i, a) => v && a.indexOf(v) === i
  );

  let lastError: any = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const currentModel = modelsToTry[i];
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${apiKey.trim()}`;

    const requestBody = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ]
    };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (res.status === 503 || res.status === 429 || res.status === 500) {
        await delay(500);
        continue;
      }

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini API エラー: ${errText}`);
      }

      const data = await res.json();
      const resultText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (resultText) {
        return resultText;
      }
    } catch (err: any) {
      lastError = err;
      if (i < modelsToTry.length - 1) {
        await delay(300);
      }
    }
  }

  throw lastError || new Error('AIリサーチの実行に失敗しました。');
}

/**
 * ユーザーの自然言語の要望と名刺情報から、Outlook (Web) の高度検索クエリ (AQS) を自動生成
 */
export async function generateOutlookSearchQueryWithGemini(
  userQuery: string,
  card: BusinessCard,
  apiKey?: string,
  modelName: string = 'gemini-3.7-flash'
): Promise<string> {
  if (!apiKey || !apiKey.trim()) {
    // APIキーがない場合のフォールバック（簡易生成）
    const parts: string[] = [];
    if (card.email) {
      parts.push(`(from:${card.email} OR to:${card.email})`);
    } else if (card.company_name) {
      parts.push(`"${card.company_name}"`);
    }
    if (userQuery && userQuery.trim()) {
      parts.push(userQuery.trim());
    }
    return parts.join(' AND ');
  }

  const prompt = `あなたはOutlookの高度検索クエリ（AQS: Advanced Query Syntax）を生成するエキスパートです。
以下の名刺情報と、ユーザーが探したいメールの要望に基づいて、Microsoft Outlook (Web) の検索バーに直接入力できる最適な検索クエリを1行のみで出力してください。

【名刺情報】
- 会社名: ${card.company_name || '未登録'}
- 氏名: ${card.full_name || '未登録'}
- メール: ${card.email || '未登録'}

【ユーザーの探したいメールの要望】
${userQuery || 'この顧客との過去のやり取りや関連メール'}

【出力ルール】
- 余計な解説、挨拶、マークダウンのコードブロックは一切含めず、Outlook検索クエリ文字列のみを1行で出力してください。
- 必要に応じて from:, to:, subject:, hasattachment:yes, AND, OR, 引用符 "" などの演算子を効果的に活用してください。
例: (from:${card.email || 'sample@test.com'} OR "${card.company_name || '会社名'}") AND ("見積" OR "提案")`;

  try {
    const rawResult = await executeSalesResearchWithGemini(prompt, apiKey, modelName);
    const cleaned = rawResult.replace(/```[a-z]*\n?/g, '').replace(/```/g, '').trim();
    return cleaned;
  } catch (err) {
    console.warn('AI query generation failed, using fallback:', err);
    return `(from:${card.email || ''} OR "${card.company_name || ''}") ${userQuery}`.trim();
  }
}