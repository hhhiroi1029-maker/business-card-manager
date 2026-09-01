// CSV / JSON エクスポート・インポートサービス（スプレッドシート定義書準拠 + FAX追加）
import Papa from 'papaparse';
import type { BusinessCard, AiResearch } from '../types';
import { db } from './db';

export const CARDS_CSV_HEADERS = [
  'card_id',
  'company_name',
  'company_kana',
  'department',
  'position',
  'full_name',
  'full_name_kana',
  'postal_code',
  'address',
  'map_url',
  'tel_company',
  'tel_direct',
  'tel_extension',
  'fax',
  'email',
  'website_url',
  'image_url',
  'input_source',
  'ocr_status',
  'memo',
  'created_at',
  'updated_at'
];

export const RESEARCHES_CSV_HEADERS = [
  'research_id',
  'card_id',
  'prompt_type',
  'generated_prompt',
  'ai_response',
  'created_at'
];

export function exportCardsToCsv(cards: BusinessCard[]): string {
  const data = cards.map(c => ({
    card_id: c.card_id,
    company_name: c.company_name,
    company_kana: c.company_kana || '',
    department: c.department || '',
    position: c.position || '',
    full_name: c.full_name,
    full_name_kana: c.full_name_kana || '',
    postal_code: c.postal_code || '',
    address: c.address || '',
    map_url: c.map_url || '',
    tel_company: c.tel_company || '',
    tel_direct: c.tel_direct || '',
    tel_extension: c.tel_extension || '',
    fax: c.fax || '',
    email: c.email || '',
    website_url: c.website_url || '',
    image_url: c.image_url ? '(image data)' : '',
    input_source: c.input_source,
    ocr_status: c.ocr_status,
    memo: c.memo || '',
    created_at: c.created_at,
    updated_at: c.updated_at
  }));

  const csv = Papa.unparse(data, {
    columns: CARDS_CSV_HEADERS,
    header: true
  });

  return '\uFEFF' + csv;
}

export function exportResearchesToCsv(researches: AiResearch[]): string {
  const data = researches.map(r => ({
    research_id: r.research_id,
    card_id: r.card_id,
    prompt_type: r.prompt_type,
    generated_prompt: r.generated_prompt,
    ai_response: r.ai_response || '',
    created_at: r.created_at
  }));

  const csv = Papa.unparse(data, {
    columns: RESEARCHES_CSV_HEADERS,
    header: true
  });

  return '\uFEFF' + csv;
}

export function downloadFile(content: string, filename: string, mimeType: string = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseCardsCsv(csvString: string): Promise<BusinessCard[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(csvString, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const cards: BusinessCard[] = results.data.map((row: any) => ({
            card_id: row.card_id || `BC-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.random().toString(36).substr(2,4).toUpperCase()}`,
            company_name: row.company_name || '名称未設定',
            company_kana: row.company_kana || null,
            department: row.department || null,
            position: row.position || null,
            full_name: row.full_name || '氏名未設定',
            full_name_kana: row.full_name_kana || null,
            postal_code: row.postal_code || null,
            address: row.address || null,
            map_url: row.map_url || (row.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(row.address)}` : null),
            tel_company: row.tel_company || null,
            tel_direct: row.tel_direct || null,
            tel_extension: row.tel_extension || null,
            fax: row.fax || null,
            email: row.email || null,
            website_url: row.website_url || null,
            image_url: null,
            input_source: (row.input_source as any) || 'MANUAL',
            ocr_status: (row.ocr_status as any) || 'COMPLETED',
            memo: row.memo || null,
            created_at: row.created_at || new Date().toISOString().replace('T', ' ').substring(0, 19),
            updated_at: row.updated_at || new Date().toISOString().replace('T', ' ').substring(0, 19)
          }));
          resolve(cards);
        } catch (err) {
          reject(err);
        }
      },
      error: (error: any) => {
        reject(error);
      }
    });
  });
}

export async function exportFullBackupJson(): Promise<string> {
  const cards = await db.cards.toArray();
  const researches = await db.ai_researches.toArray();
  const backup = {
    version: '1.1.0',
    export_date: new Date().toISOString(),
    cards,
    ai_researches: researches
  };
  return JSON.stringify(backup, null, 2);
}

export async function restoreFullBackupJson(jsonString: string): Promise<{ cardsCount: number; researchesCount: number }> {
  const backup = JSON.parse(jsonString);
  if (!backup.cards || !Array.isArray(backup.cards)) {
    throw new Error('バックアップ形式が不正です');
  }

  await db.transaction('rw', db.cards, db.ai_researches, async () => {
    await db.cards.bulkPut(backup.cards);
    if (backup.ai_researches && Array.isArray(backup.ai_researches)) {
      await db.ai_researches.bulkPut(backup.ai_researches);
    }
  });

  return {
    cardsCount: backup.cards.length,
    researchesCount: backup.ai_researches?.length || 0
  };
}