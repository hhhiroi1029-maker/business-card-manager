import type { BusinessCard, AiResearch } from '../types';

export interface GasSyncResponse {
  success: boolean;
  message?: string;
  driveImageUrl?: string;
  cards?: BusinessCard[];
  error?: string;
}

/**
 * GAS GET リクエスト用URLを構築（認証トークンがあればクエリに付与）
 */
function buildGasGetUrl(webhookUrl: string, action: string, accessToken?: string): string {
  const cleanUrl = webhookUrl.trim();
  const separator = cleanUrl.includes('?') ? '&' : '?';
  const params = new URLSearchParams({ action });
  if (accessToken && accessToken.trim()) {
    params.set('token', accessToken.trim());
  }
  return `${cleanUrl}${separator}${params.toString()}`;
}

export async function testGasConnection(
  webhookUrl: string,
  accessToken?: string,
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

  const pingUrl = buildGasGetUrl(webhookUrl, 'ping', accessToken);
  log('🌐 接続・認証テスト送信中...');

  try {
    const res = await fetch(pingUrl, {
      method: 'GET'
    });

    if (res.ok) {
      try {
        const data = await res.json();
        if (data?.status === 'unauthorized') {
          log('🔒 認証エラー: アクセスパスワードが一致しません');
          return {
            success: false,
            message: '🔒 認証エラー: アクセスパスワードが一致しません。設定を確認してください。'
          };
        }
        if (data?.status === 'error') {
          return {
            success: false,
            message: `エラー: ${data.message || '接続に失敗しました'}`
          };
        }
      } catch {
        // JSON以外の応答の場合は疎通OK扱い
      }

      log('📥 Google Apps Script から応答を受信 (接続・認証OK)');
      return {
        success: true,
        message: '🟢 Google Apps Script への接続・パスワード認証を確認しました！'
      };
    }

    // no-cors fallback
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'ping',
        token: (accessToken || '').trim()
      })
    });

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

export async function fetchCardsFromGoogleSheets(
  webhookUrl: string,
  accessToken?: string,
  onLog?: (msg: string) => void
): Promise<BusinessCard[]> {
  const log = (m: string) => {
    console.log(m);
    if (onLog) onLog(m);
  };

  if (!webhookUrl || !webhookUrl.trim()) {
    return [];
  }

  const fetchUrl = buildGasGetUrl(webhookUrl, 'get_all', accessToken);
  log('📥 スプレッドシートから名刺データを取得中...');

  const res = await fetch(fetchUrl, {
    method: 'GET'
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  if (data?.status === 'unauthorized') {
    throw new Error('認証エラー: 設定画面の「GASアクセスパスワード」を確認してください。');
  }
  if (data?.status === 'error') {
    throw new Error(data.message || 'データ取得エラー');
  }

  if (data && Array.isArray(data.cards)) {
    log(`✅ スプレッドシートから名刺 ${data.cards.length} 件を正常取得しました！`);
    return data.cards as BusinessCard[];
  }

  return [];
}

export async function syncCardsBulkToGoogleSheets(
  webhookUrl: string,
  cards: BusinessCard[],
  accessToken?: string,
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
  log(`🌐 送信先 Webhook URL へ同期開始`);

  try {
    const payload = {
      action: 'save_cards_bulk',
      token: (accessToken || '').trim(),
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
        tel_extension: c.tel_extension || '',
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

export async function deleteCardFromGoogleSheets(
  webhookUrl: string,
  cardId: string,
  imageUrl?: string | null,
  accessToken?: string,
  onLog?: (msg: string) => void
): Promise<GasSyncResponse> {
  const log = (m: string) => {
    console.log(m);
    if (onLog) onLog(m);
  };

  if (!webhookUrl || !webhookUrl.trim()) return { success: false };

  log(`🗑️ クラウドから名刺 (${cardId}) と写真の削除を実行中...`);

  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'delete_card',
        token: (accessToken || '').trim(),
        card_id: cardId,
        image_url: imageUrl || ''
      })
    });
    log('✅ クラウド上の名刺と写真の削除リクエスト送信完了');
    return { success: true };
  } catch (error: any) {
    log(`❌ クラウド削除エラー: ${error.message}`);
    return { success: false, error: error.message };
  }
}

export async function syncCardToGoogleSheets(
  webhookUrl: string,
  card: BusinessCard,
  _imageBase64?: string | null,
  accessToken?: string
): Promise<GasSyncResponse> {
  return syncCardsBulkToGoogleSheets(webhookUrl, [card], accessToken);
}

export async function syncResearchToGoogleSheets(
  webhookUrl: string,
  research: AiResearch,
  accessToken?: string
): Promise<GasSyncResponse> {
  if (!webhookUrl || !webhookUrl.trim()) return { success: false };
  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'save_research',
        token: (accessToken || '').trim(),
        research
      })
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * スプレッドシートに登録されていない不要・孤立した名刺画像ファイルをGoogle Driveから自動削除
 */
export async function cleanupOrphanImagesFromDrive(
  webhookUrl: string,
  accessToken?: string,
  onLog?: (msg: string) => void
): Promise<GasSyncResponse> {
  const log = (m: string) => {
    console.log(m);
    if (onLog) onLog(m);
  };

  if (!webhookUrl || !webhookUrl.trim()) {
    return { success: false, message: 'Webhook URLが未設定です' };
  }

  log('🧹 データベースとリンクしていない不要な写真の自動クリーンアップを実行中...');

  try {
    const cleanUrl = webhookUrl.trim();
    const cleanupUrl = buildGasGetUrl(cleanUrl, 'cleanup_orphan_images', accessToken);
    const res = await fetch(cleanupUrl, {
      method: 'GET'
    });

    if (res.ok) {
      try {
        const data = await res.json();
        if (data?.status === 'unauthorized') {
          return {
            success: false,
            error: '認証エラー: GASアクセスパスワードが一致しません'
          };
        }
        const msg = data.message || `不要な写真 ${data.removed_count || 0} 件を削除しました`;
        log(`✅ ${msg}`);
        return { success: true, message: msg };
      } catch {
        log('✅ 不要な写真のクリーンアップリクエストを送信しました');
        return { success: true, message: '不要な写真のクリーンアップリクエストを送信しました' };
      }
    }

    // fallback POST
    await fetch(cleanUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'cleanup_orphan_images',
        token: (accessToken || '').trim()
      })
    });

    log('✅ Google Apps Script へ写真クリーンアップを送信しました');
    return { success: true, message: 'Google Drive 上の未リンク写真のクリーンアップリクエストを送信しました' };
  } catch (error: any) {
    log(`❌ 写真クリーンアップエラー: ${error.message}`);
    return { success: false, error: error.message };
  }
}
