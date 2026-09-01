import type { GeminiOcrResponse, BusinessCard } from '../types';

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

  const modelsToTry = [modelName, ...ACTIVE_FALLBACK_MODELS].filter(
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

  const modelsToTry = [modelName, ...ACTIVE_FALLBACK_MODELS].filter(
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