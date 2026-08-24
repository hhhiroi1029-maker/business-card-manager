import type { BusinessCard, AiResearch } from '../types';

export interface GasSyncResponse {
  success: boolean;
  message?: string;
  driveImageUrl?: string;
  cards?: BusinessCard[];
  error?: string;
}

export async function testGasConnection(
  webhookUrl: string,
  onLog?: (msg: string) => void
): Promise<{ success: boolean; message: string }> {
  const log = (m: string) => {
    console.log(m);
    if (onLog) onLog(m);
  };

  if (!webhookUrl || !webhookUrl.trim()) {
    log('❌ エラー: Google Apps Script の URL が未入力です');
    return { success: false, message: 'Google Apps Script のURLが未入力です。' };
  }

  const cleanUrl = webhookUrl.trim();
  log(`🌐 接続テスト送信先: ${cleanUrl}`);

  try {
    log('📤 POST リクエスト送信中 (action: ping)...');
    await fetch(cleanUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'ping' })
    });

    log('📥 Google Apps Script から応答を受信 (通信疎通OK)');
    return {
      success: true,
      message: '🟢 Google Apps Script への接続疎通を確認しました！'
    };
  } catch (err: any) {
    log(`❌ 通信エラー: ${err.message}`);
    return {
      success: false,
      message: `接続テスト失敗: ${err.message}`
    };
  }
}

export async function syncCardsBulkToGoogleSheets(
  webhookUrl: string,
  cards: BusinessCard[],
  onLog?: (msg: string) => void
): Promise<GasSyncResponse> {
  const log = (m: string) => {
    console.log(m);
    if (onLog) onLog(m);
  };

  if (!webhookUrl || !webhookUrl.trim()) {
    log('❌ エラー: Webhook URL が未設定です');
    return { success: false, message: 'Webhook URLが未設定です' };
  }

  const cleanUrl = webhookUrl.trim();
  log(`🌐 送信先 Webhook URL: ${cleanUrl}`);

  try {
    const payload = {
      action: 'save_cards_bulk',
      cards: cards.map(c => ({
        card_id: c.card_id,
        company_name: c.company_name,
        company_kana: c.company_kana || '',
        department: c.department || '',
        position: c.position || '',
        full_name: c.full_name,
        full_name_kana: c.full_name_kana || '',
        postal_code: c.postal_code || '',
        address: c.address || '',
        map_url: c.map_url || (c.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}` : ''),
        tel_company: c.tel_company || '',
        tel_direct: c.tel_direct || '',
        fax: c.fax || '',
        email: c.email || '',
        website_url: c.website_url || '',
        image_url: c.image_url || '',
        input_source: c.input_source,
        ocr_status: c.ocr_status,
        memo: c.memo || '',
        created_at: c.created_at,
        updated_at: c.updated_at
      }))
    };

    const payloadJson = JSON.stringify(payload);
    const sizeKb = (payloadJson.length / 1024).toFixed(2);
    log(`📤 送信ペイロード準備完了: 名刺 ${cards.length} 件, データサイズ ${sizeKb} KB`);
    log('🚀 Google Apps Script へ一括POST送信開始...');

    await fetch(cleanUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: payloadJson
    });

    log(`✅ Google Apps Script への一括POST送信完了 (${cards.length}件)`);

    return {
      success: true,
      message: `${cards.length}件の名刺をスプレッドシートへ送信しました`
    };
  } catch (error: any) {
    log(`❌ 通信エラー発生: ${error.message}`);
    return { success: false, error: error.message };
  }
}

export async function syncCardToGoogleSheets(
  webhookUrl: string,
  card: BusinessCard,
  _imageBase64?: string | null
): Promise<GasSyncResponse> {
  return syncCardsBulkToGoogleSheets(webhookUrl, [card]);
}

export async function syncResearchToGoogleSheets(
  webhookUrl: string,
  research: AiResearch
): Promise<GasSyncResponse> {
  if (!webhookUrl || !webhookUrl.trim()) return { success: false };
  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'save_research', research })
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function fetchCardsFromGoogleSheets(_webhookUrl?: string): Promise<BusinessCard[]> {
  return [];
}

export const GAS_TEMPLATE_CODE = `// GASコード`;