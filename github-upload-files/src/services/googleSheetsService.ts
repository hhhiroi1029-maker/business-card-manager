// Google スプレッドシート & Google Drive 連携サービス
import type { BusinessCard, AiResearch } from '../types';

export interface GasSyncResponse {
  success: boolean;
  message?: string;
  driveImageUrl?: string;
}

/**
 * 名刺データをGoogle Apps Script Webhookへ送信（画像はGoogle Driveに自動保存）
 */
export async function syncCardToGoogleSheets(
  webhookUrl: string,
  card: BusinessCard,
  imageBase64DataUrl?: string | null
): Promise<GasSyncResponse> {
  if (!webhookUrl || !webhookUrl.startsWith('http')) {
    throw new Error('有効なGoogle Apps Script Webhook URLが設定されていません');
  }

  try {
    const payload = {
      action: 'ADD_OR_UPDATE_CARD',
      sheet: 'cards',
      data: {
        card_id: card.card_id,
        company_name: card.company_name,
        company_kana: card.company_kana || '',
        department: card.department || '',
        position: card.position || '',
        full_name: card.full_name,
        full_name_kana: card.full_name_kana || '',
        postal_code: card.postal_code || '',
        address: card.address || '',
        map_url: card.map_url || '',
        tel_company: card.tel_company || '',
        tel_direct: card.tel_direct || '',
        fax: card.fax || '',
        email: card.email || '',
        website_url: card.website_url || '',
        image_url: card.image_url || '',
        input_source: card.input_source,
        ocr_status: card.ocr_status,
        memo: card.memo || '',
        created_at: card.created_at,
        updated_at: card.updated_at
      },
      // Google Drive 保存用の画像データ
      image_data: imageBase64DataUrl || (card.image_url?.startsWith('data:image') ? card.image_url : null)
    };

    // Google Apps Script Webhook へ送信
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8' // GASのCORSプレフライトを回避
      },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      try {
        const json = await res.json();
        return {
          success: json.status === 'success',
          message: json.message || 'Google Drive & スプレッドシートへ保存しました',
          driveImageUrl: json.drive_image_url
        };
      } catch {
        return {
          success: true,
          message: 'Google スプレッドシートへ保存リクエストを送信しました'
        };
      }
    }

    return {
      success: true,
      message: 'Google スプレッドシートへ送信しました'
    };
  } catch (err: any) {
    console.error('Google Sheets sync error:', err);
    return {
      success: false,
      message: `同期エラー: ${err.message}`
    };
  }
}

/**
 * 調査ログデータをGoogle Apps Script Webhookへ送信
 */
export async function syncResearchToGoogleSheets(
  webhookUrl: string,
  research: AiResearch
): Promise<GasSyncResponse> {
  if (!webhookUrl || !webhookUrl.startsWith('http')) return { success: false, message: 'URL未設定' };

  try {
    const payload = {
      action: 'ADD_RESEARCH',
      sheet: 'ai_researches',
      data: {
        research_id: research.research_id,
        card_id: research.card_id,
        prompt_type: research.prompt_type,
        generated_prompt: research.generated_prompt,
        ai_response: research.ai_response || '',
        created_at: research.created_at
      }
    };

    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });

    return { success: true, message: '調査ログをスプレッドシートへ同期しました' };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * スプレッドシートから全名刺データをリアルタイム取得（スマホ等でローカル保存しない場合の同期用）
 */
export async function fetchCardsFromGoogleSheets(webhookUrl: string): Promise<BusinessCard[]> {
  if (!webhookUrl || !webhookUrl.startsWith('http')) return [];

  try {
    const res = await fetch(`${webhookUrl}?action=FETCH_CARDS`);
    if (!res.ok) throw new Error('スプレッドシートからの取得に失敗しました');
    const json = await res.json();
    if (json.status === 'success' && Array.isArray(json.cards)) {
      return json.cards;
    }
  } catch (err) {
    console.error('Fetch cards error:', err);
  }
  return [];
}

/**
 * Google Apps Script 側で設定する完全版スクリプトコード
 * （Google Drive 自動フォルダ作成・画像保存・共有URL生成・スプレッドシート同期・全件取得対応）
 */
export const RECOMMENDED_GAS_CODE = `/**
 * 名刺管理アプリ Google Drive & スプレッドシート完全連携スクリプト
 */
var FOLDER_NAME = "名刺管理アプリ_名刺画像";

function doGet(e) {
  var action = e.parameter.action;
  if (action === "FETCH_CARDS") {
    return fetchAllCards();
  }
  return ContentService.createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var contents = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = contents.sheet || 'cards';
    var sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    var data = contents.data;
    
    if (sheetName === 'cards') {
      var driveImageUrl = "";
      
      // 1. 画像データ(Base64)がある場合、Google Driveの専用フォルダに保存
      if (contents.image_data && contents.image_data.indexOf("data:image") === 0) {
        driveImageUrl = saveImageToGoogleDrive(data.card_id, contents.image_data);
        data.image_url = driveImageUrl;
      }
      
      // 2. 既存レコードがあるか検索（更新または新規追加）
      var existingRow = findRowByCardId(sheet, data.card_id);
      var rowData = [
        data.card_id,
        data.company_name,
        data.company_kana,
        data.department,
        data.position,
        data.full_name,
        data.full_name_kana,
        data.postal_code,
        data.address,
        data.map_url,
        data.tel_company,
        data.tel_direct,
        data.fax,
        data.email,
        data.website_url,
        data.image_url,
        data.input_source,
        data.ocr_status,
        data.memo,
        data.created_at,
        data.updated_at
      ];
      
      if (existingRow > 0) {
        sheet.getRange(existingRow, 1, 1, rowData.length).setValues([rowData]);
      } else {
        sheet.appendRow(rowData);
      }
      
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Google Driveおよびスプレッドシートへ保存完了",
        drive_image_url: driveImageUrl
      })).setMimeType(ContentService.MimeType.JSON);
      
    } else if (sheetName === 'ai_researches') {
      sheet.appendRow([
        data.research_id,
        data.card_id,
        data.prompt_type,
        data.generated_prompt,
        data.ai_response,
        data.created_at
      ]);
      return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Google Driveに画像ファイルを保存して直リンクURLを取得
 */
function saveImageToGoogleDrive(cardId, dataUrl) {
  try {
    // フォルダ取得または作成
    var folders = DriveApp.getFoldersByName(FOLDER_NAME);
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_NAME);
    
    // Base64デコード
    var parts = dataUrl.split(",");
    var mimeMatch = parts[0].match(/:(.*?);/);
    var mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
    var base64Data = parts[1];
    var decoded = Utilities.base64Decode(base64Data);
    
    var fileName = cardId + "_front.jpg";
    var blob = Utilities.newBlob(decoded, mimeType, fileName);
    
    // 既存同名ファイルの削除（上書き時）
    var existingFiles = folder.getFilesByName(fileName);
    while (existingFiles.hasNext()) {
      existingFiles.next().setTrashed(true);
    }
    
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // 直接プレビュー可能なサムネイル/Drive画像URLを返却
    return "https://lh3.googleusercontent.com/d/" + file.getId();
  } catch (e) {
    Logger.log("Drive save error: " + e.toString());
    return "";
  }
}

/**
 * card_idで既存行を検索
 */
function findRowByCardId(sheet, cardId) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === cardId) {
      return i + 1;
    }
  }
  return 0;
}

/**
 * スプレッドシートから全名刺データをJSONで取得
 */
function fetchAllCards() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('cards');
    if (!sheet) return ContentService.createTextOutput(JSON.stringify({ status: "success", cards: [] })).setMimeType(ContentService.MimeType.JSON);
    
    var values = sheet.getDataRange().getValues();
    if (values.length <= 1) return ContentService.createTextOutput(JSON.stringify({ status: "success", cards: [] })).setMimeType(ContentService.MimeType.JSON);
    
    var cards = [];
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      if (!row[0]) continue;
      cards.push({
        card_id: String(row[0]),
        company_name: String(row[1] || ''),
        company_kana: row[2] ? String(row[2]) : null,
        department: row[3] ? String(row[3]) : null,
        position: row[4] ? String(row[4]) : null,
        full_name: String(row[5] || ''),
        full_name_kana: row[6] ? String(row[6]) : null,
        postal_code: row[7] ? String(row[7]) : null,
        address: row[8] ? String(row[8]) : null,
        map_url: row[9] ? String(row[9]) : null,
        tel_company: row[10] ? String(row[10]) : null,
        tel_direct: row[11] ? String(row[11]) : null,
        fax: row[12] ? String(row[12]) : null,
        email: row[13] ? String(row[13]) : null,
        website_url: row[14] ? String(row[14]) : null,
        image_url: row[15] ? String(row[15]) : null,
        input_source: row[16] || 'MANUAL',
        ocr_status: row[17] || 'COMPLETED',
        memo: row[18] ? String(row[18]) : null,
        created_at: String(row[19] || ''),
        updated_at: String(row[20] || '')
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ status: "success", cards: cards })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}`;