import type { GeminiOcrResponse } from '../types';

const OCR_SYSTEM_INSTRUCTION = `あなたは日本国内のビジネス名刺を文字認識・構造化し、名刺の正確な輪郭を切り出す最高性能のAI-OCRエンジンです。
入力された画像/PDFに写っている名刺を識別し、各名刺の情報と正確な四隅のバウンディングボックスをJSON配列（cards）として出力してください。

【重要：box_2d の指定ルール】
- box_2d: [ymin, xmin, ymax, xmax] (0〜1000の整数)
- 机、背景、余白、影を一切含めず、名刺の紙の境界線（四隅の角）のみをぴったりタイトに囲む座標を出力してください。
- 画像全体 [0, 0, 1000, 1000] ではなく、名刺が存在する実際の領域を正確に切り出してください。

【テキスト抽出ルール】
1. 会社名、氏名、住所、TEL、FAX、メール、役職、部署を正確に抽出。
2. 必ず指定されたJSONフォーマットのみを出力してください。`;

const OCR_USER_PROMPT = `名刺の四隅の輪郭（box_2d）を背景余白なしでタイトに検出し、テキスト情報を抽出してJSONで出力してください。`;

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

export async function analyzeBusinessCardsWithGemini(
  base64Data: string,
  apiKey?: string,
  modelName: string = 'gemini-2.5-flash',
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

  log(`🌐 Google Gemini API (${modelName}) へ高精度解析リクエスト送信中...`);

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey.trim()}`;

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

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody)
  });

  if (!res.ok) {
    const errText = await res.text();
    log(`❌ APIエラー (${res.status}): ${errText}`);
    throw new Error(`Gemini API エラー (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('APIから応答がありませんでした。');

  log('✅ Gemini AI による輪郭検出＆テキスト認識が完了しました');
  return JSON.parse(rawText) as GeminiOcrResponse;
}

export async function executeSalesResearchWithGemini(
  prompt: string,
  apiKey?: string,
  modelName: string = 'gemini-2.5-flash'
): Promise<string> {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Gemini APIキーが未設定です。');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey.trim()}`;

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }]
      }
    ]
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API エラー: ${errText}`);
  }

  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '結果を取得できませんでした。';
}