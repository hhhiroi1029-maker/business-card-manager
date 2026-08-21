// Gemini API 連携サービス（名刺OCR・複数検出・営業支援リサーチ）
import type { GeminiOcrResponse } from '../types';
import { resizeImageForGemini } from './imageService';

const OCR_SYSTEM_INSTRUCTION = `あなたは名刺情報の読み取り・構造化に特化した高性能なAI-OCRエンジンです。
入力された画像（写真またはPDFから変換された画像）から名刺を検出し、記載されたテキストを高精度に抽出・正規化して指定されたJSONフォーマットのみを出力してください。

【処理要件・ガイドライン】
1. 複数名刺の個別認識:
   - 1枚の画像に複数枚の名刺が含まれている場合、それぞれの名刺を個別に識別し、名刺ごとに1つのJSONオブジェクトを作成して配列（Array）として出力してください。
   - 1枚のみの場合も、要素数1の配列として出力してください。

2. テキストの正規化ルール:
   - 氏名・会社名・役職などの表記ゆれを補正しつつ、名刺に明記されている文字を優先して抽出してください。
   - フリガナ（company_kana, full_name_kana）が名刺上に記載されている場合は抽出し、記載がない場合は一般的な読みを推定してカタカナで補完してください（確信が持てない場合はnull）。
   - 郵便番号（postal_code）: 3桁-4桁のハイフン付き形式（例: "100-0001"）に正規化してください。
   - 電話番号（tel_company, tel_direct）: 日本国内の一般的な市外局番ハイフン区切り（例: "03-1234-5678", "090-1234-5678"）に統一してください。「代表」「TEL」はtel_companyに、「携帯」「直通」「Mobile」はtel_directに分類してください。
   - FAX番号（fax）: 日本国内の一般的なハイフン区切り形式（例: "03-1234-5679"）に正規化してください。「FAX」「Fax」と表記された番号を抽出してください。
   - 住所（address）: 都道府県からビル名・階数までを含めた完全な住所として1行にまとめてください。
   - URL / メールアドレス: 小文字に統一し、不要なスペースや誤字（全角記号など）を修正してください。

3. バウンディングボックス（検出位置）:
   - 各名刺の画像上の位置（[ymin, xmin, ymax, xmax] 0〜1000の正規化座標）を box_2d に格納してください。クライアント側での画像切り出し・サムネイル生成に使用します。

4. 出力形式:
   - Markdownのコードブロック（\`\`\`json ... \`\`\`）や前置き・後書きは一切含めず、純粋なJSON文字列のみを出力してください。`;

const OCR_USER_PROMPT = `添付された画像からすべての名刺を検出し、各名刺の属性情報を抽出して指定のスキーマに従ったJSON配列を出力してください。
不明または名刺上に記載がない項目は null を設定してください。`;

const OCR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    cards: {
      type: 'array',
      description: '画像から検出された名刺のリスト',
      items: {
        type: 'object',
        properties: {
          box_2d: {
            type: 'array',
            description: '名刺のバウンディングボックス座標 [ymin, xmin, ymax, xmax] (0-1000の正規化値)',
            items: { type: 'integer' },
            minItems: 4,
            maxItems: 4
          },
          company_name: {
            type: 'string',
            description: '会社名・組織名（例: 株式会社サンプルテクノロジー）'
          },
          company_kana: {
            type: 'string',
            description: '会社名のフリガナ（カタカナ）',
            nullable: true
          },
          department: {
            type: 'string',
            description: '部署名・所属（例: 営業推進部 デジタル戦略課）',
            nullable: true
          },
          position: {
            type: 'string',
            description: '役職・肩書（例: 課長 / シニアマネージャー）',
            nullable: true
          },
          full_name: {
            type: 'string',
            description: '氏名（例: 山田 太郎）'
          },
          full_name_kana: {
            type: 'string',
            description: '氏名のフリガナ（カタカナ）（例: ヤマダ タロウ）',
            nullable: true
          },
          postal_code: {
            type: 'string',
            description: '郵便番号（ハイフン付き、例: 100-0001）',
            nullable: true
          },
          address: {
            type: 'string',
            description: '住所（都道府県、市区町村、番地、ビル・階数を含む完全な住所）',
            nullable: true
          },
          tel_company: {
            type: 'string',
            description: '代表電話番号（ハイフン区切り）',
            nullable: true
          },
          tel_direct: {
            type: 'string',
            description: '直通・携帯電話番号（ハイフン区切り）',
            nullable: true
          },
          fax: {
            type: 'string',
            description: 'FAX番号（ハイフン区切り）',
            nullable: true
          },
          email: {
            type: 'string',
            description: 'メールアドレス',
            nullable: true
          },
          website_url: {
            type: 'string',
            description: 'Webサイト・HPのURL',
            nullable: true
          },
          ocr_status: {
            type: 'string',
            enum: ['COMPLETED', 'NEEDS_REVIEW'],
            description: '文字の鮮明さや確信度に基づくステータス'
          }
        },
        required: ['box_2d', 'company_name', 'full_name', 'ocr_status']
      }
    }
  },
  required: ['cards']
};

export async function analyzeBusinessCardsWithGemini(
  imageDataUrl: string,
  apiKey?: string,
  modelName: string = 'gemini-3.7-flash'
): Promise<GeminiOcrResponse> {
  if (!apiKey || !apiKey.trim()) {
    console.log('Gemini APIキーが設定されていないため、高精度デモ解析を実行します');
    await new Promise(r => setTimeout(r, 1500));
    return generateMockOcrResponse();
  }

  try {
    const { base64, mimeType } = await resizeImageForGemini(imageDataUrl);

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey.trim()}`;

    const requestBody = {
      systemInstruction: {
        parts: [{ text: OCR_SYSTEM_INSTRUCTION }]
      },
      contents: [
        {
          role: 'user',
          parts: [
            { text: OCR_USER_PROMPT },
            {
              inlineData: {
                mimeType: mimeType,
                data: base64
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
      throw new Error(`Gemini API エラー (${res.status}): ${errText}`);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Geminiから有効な解析結果が返却されませんでした');
    }

    const parsed: GeminiOcrResponse = JSON.parse(rawText);
    if (!parsed.cards || !Array.isArray(parsed.cards)) {
      throw new Error('返却されたJSONにcards配列が含まれていません');
    }

    return parsed;
  } catch (error: any) {
    console.error('Gemini Vision OCR 解析失敗:', error);
    throw error;
  }
}

export async function executeSalesResearchWithGemini(
  prompt: string,
  apiKey?: string,
  modelName: string = 'gemini-3.7-flash'
): Promise<string> {
  if (!apiKey || !apiKey.trim()) {
    console.log('Gemini APIキー未設定のため、デモ用AIリサーチ結果を生成します');
    await new Promise(r => setTimeout(r, 1200));
    return generateMockResearchResponse(prompt);
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey.trim()}`;

    const requestBody = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `あなたはB2B営業・ビジネスリサーチのプロフェッショナルです。以下の依頼に対して、具体的かつ実用的なビジネス視点で要点を整理して日本語で回答してください。\n\n${prompt}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7
      }
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API エラー (${res.status}): ${errText}`);
    }

    const data = await res.json();
    const resultText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return resultText || '調査結果が得られませんでした。';
  } catch (error: any) {
    console.error('営業支援AI実行エラー:', error);
    throw error;
  }
}

function generateMockOcrResponse(): GeminiOcrResponse {
  return {
    cards: [
      {
        box_2d: [80, 60, 480, 480],
        company_name: '株式会社ネクストイノベーション',
        company_kana: 'カブシキガイシャネクストイノベーション',
        department: 'DXソリューション事業部',
        position: '部長',
        full_name: '佐藤 健一',
        full_name_kana: 'サトウ ケンイチ',
        postal_code: '101-0021',
        address: '東京都千代田区外神田1-2-3 秋葉原テックビル 8F',
        tel_company: '03-5555-0123',
        tel_direct: '090-1111-2222',
        fax: '03-5555-0124',
        email: 'k-sato@next-innovation.example.jp',
        website_url: 'https://next-innovation.example.jp',
        ocr_status: 'COMPLETED'
      },
      {
        box_2d: [510, 520, 920, 940],
        company_name: 'グローバルロジスティクス合同会社',
        company_kana: 'グローバルロジスティクスゴウドウガイシャ',
        department: '海外統括本部',
        position: 'シニアディレクター',
        full_name: '鈴木 エリカ',
        full_name_kana: 'スズキ エリカ',
        postal_code: '231-0005',
        address: '神奈川県横浜市中区本町4-5-6 横浜ポートタワー 12F',
        tel_company: '045-666-7890',
        tel_direct: null,
        fax: '045-666-7899',
        email: 'erika.suzuki@globallogistics.example.com',
        website_url: 'https://globallogistics.example.com',
        ocr_status: 'NEEDS_REVIEW'
      }
    ]
  };
}

function generateMockResearchResponse(prompt: string): string {
  if (prompt.includes('主要事業') || prompt.includes('IR情報')) {
    return `【企業分析要約レポート (Gemini 3.7 Flash 生成)】
■ 主要事業
・エンタープライズ向けクラウドERPおよびAIソリューションの受託開発・導入支援
・サプライチェーン可視化SaaSプラットフォームの運営

■ 直近の動向・ニュース
・2026年度に海外展開（東南アジア拠点）を強化する方針を発表
・生成AIを用いた自動業務ワークフロー構築ツールを新リリース

■ 注力分野
・サプライチェーンセキュリティ対策とデータ連携基盤のモダナイゼーション`;
  }

  if (prompt.includes('ビジネス課題') || prompt.includes('業界動向')) {
    return `【業界動向および想定ビジネス課題 (Gemini 3.7 Flash 生成)】
1. レガシーシステム移行に伴うダウンタイムリスクとセキュリティガバナンスの確保
2. 業務効率化と現場オペレーターのデジタルリテラシー向上・定着化
3. 部門間データ連携のサイロ化解消とリアルタイムデータ活用基盤の不足`;
  }

  return `件名：【ご提案】業務効率化およびDX推進に関する情報交換のお願い

拝啓

貴社ますますご清栄のこととお慶び申し上げます。
私、〇〇株式会社の△△と申します。

貴社における先駆的な取り組みを拝見し、大変感銘を受けております。
本日は、同業他社様において導入が進んでおります「業務自動化およびデータ連携支援」に関して、貴社の課題解決に寄与できる事例をご案内したくご連絡いたしました。

ご多忙の折誠に恐縮ではございますが、直近のご都合のよろしい日程にて、15分〜30分程度オンラインにてお話しさせていただけないでしょうか。

何卒ご検討のほどよろしくお願い申し上げます。

敬具`;
}