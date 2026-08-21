import Dexie, { type Table } from 'dexie';
import type { BusinessCard, AiResearch, AppSettings } from '../types';
import { INITIAL_SAMPLE_CARDS, INITIAL_SAMPLE_RESEARCHES } from '../utils/sampleData';

class BusinessCardDatabase extends Dexie {
  cards!: Table<BusinessCard, string>;
  ai_researches!: Table<AiResearch, string>;

  constructor() {
    super('BusinessCardManagerDB');
    this.version(1).stores({
      cards: 'card_id, company_name, full_name, created_at, ocr_status, input_source',
      ai_researches: 'research_id, card_id, prompt_type, created_at'
    });
  }
}

export const db = new BusinessCardDatabase();

const SETTINGS_KEY = 'business_card_app_settings';

/**
 * モバイル端末（スマホ・タブレット）かどうかを判定
 */
export function isMobileEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;
}

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-3.7-flash',
  useMockOcrIfNoKey: true,
  googleSpreadsheetUrl: '',
  gasWebhookUrl: '',
  autoSyncGoogleSheets: true,
  storageMode: 'GOOGLE_DRIVE',
  saveImagesToDriveOnly: true, // 名刺画像はローカルには保存せずGoogle Driveのみ
  mobileNoLocalStorage: true  // スマホの場合は一切ローカルにデータを保存しない
};

export function loadAppSettings(): AppSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (!parsed.geminiModel) {
        parsed.geminiModel = 'gemini-3.7-flash';
      }
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch (err) {
    console.error('設定の読み込みに失敗しました:', err);
  }
  return DEFAULT_SETTINGS;
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('設定の保存に失敗しました:', err);
  }
}

// メモリ保持用キャッシュ（スマホ・セキュアモード用）
let inMemoryCards: BusinessCard[] = [];
let inMemoryResearches: AiResearch[] = [];

/**
 * ローカルへの保存をスキップすべきか（スマホまたはセキュアモード時）
 */
export function shouldSkipLocalStorage(): boolean {
  const settings = loadAppSettings();
  return (settings.mobileNoLocalStorage && isMobileEnvironment()) || settings.storageMode === 'GOOGLE_DRIVE';
}

export async function initializeDatabase(): Promise<void> {
  if (shouldSkipLocalStorage()) {
    console.log('セキュアモード: モバイル環境のため端末ストレージへの保存を無効化しています');
    if (inMemoryCards.length === 0) {
      inMemoryCards = [...INITIAL_SAMPLE_CARDS];
      inMemoryResearches = [...INITIAL_SAMPLE_RESEARCHES];
    }
    return;
  }

  const count = await db.cards.count();
  if (count === 0) {
    console.log('初期サンプルデータを投入します...');
    await db.cards.bulkAdd(INITIAL_SAMPLE_CARDS);
    await db.ai_researches.bulkAdd(INITIAL_SAMPLE_RESEARCHES);
  }
}

export async function getAllCards(): Promise<BusinessCard[]> {
  if (shouldSkipLocalStorage()) {
    return [...inMemoryCards].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }
  return await db.cards.orderBy('created_at').reverse().toArray();
}

export async function getCardById(cardId: string): Promise<BusinessCard | undefined> {
  if (shouldSkipLocalStorage()) {
    return inMemoryCards.find(c => c.card_id === cardId);
  }
  return await db.cards.get(cardId);
}

export async function addCard(card: BusinessCard): Promise<string> {
  // 画像がDataURL(Base64)の場合、ローカル保存しない設定なら除外
  const cleanCard = { ...card };
  if (cleanCard.image_url?.startsWith('data:image')) {
    cleanCard.image_url = null; // ローカルには画像Base64を保持しない
  }

  if (shouldSkipLocalStorage()) {
    const idx = inMemoryCards.findIndex(c => c.card_id === cleanCard.card_id);
    if (idx >= 0) inMemoryCards[idx] = cleanCard;
    else inMemoryCards.unshift(cleanCard);
    return cleanCard.card_id;
  }
  return await db.cards.put(cleanCard);
}

export async function addMultipleCards(cards: BusinessCard[]): Promise<void> {
  const cleanCards = cards.map(c => ({
    ...c,
    image_url: c.image_url?.startsWith('data:image') ? null : c.image_url
  }));

  if (shouldSkipLocalStorage()) {
    for (const c of cleanCards) {
      const idx = inMemoryCards.findIndex(item => item.card_id === c.card_id);
      if (idx >= 0) inMemoryCards[idx] = c;
      else inMemoryCards.unshift(c);
    }
    return;
  }
  await db.cards.bulkPut(cleanCards);
}

export async function updateCard(card: BusinessCard): Promise<string> {
  card.updated_at = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const cleanCard = { ...card };
  if (cleanCard.image_url?.startsWith('data:image')) {
    cleanCard.image_url = null;
  }

  if (shouldSkipLocalStorage()) {
    const idx = inMemoryCards.findIndex(c => c.card_id === cleanCard.card_id);
    if (idx >= 0) inMemoryCards[idx] = cleanCard;
    return cleanCard.card_id;
  }
  return await db.cards.put(cleanCard);
}

export async function deleteCard(cardId: string): Promise<void> {
  if (shouldSkipLocalStorage()) {
    inMemoryCards = inMemoryCards.filter(c => c.card_id !== cardId);
    inMemoryResearches = inMemoryResearches.filter(r => r.card_id !== cardId);
    return;
  }
  await db.transaction('rw', db.cards, db.ai_researches, async () => {
    await db.cards.delete(cardId);
    await db.ai_researches.where('card_id').equals(cardId).delete();
  });
}

export async function getResearchesByCardId(cardId: string): Promise<AiResearch[]> {
  if (shouldSkipLocalStorage()) {
    return inMemoryResearches
      .filter(r => r.card_id === cardId)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }
  return await db.ai_researches
    .where('card_id')
    .equals(cardId)
    .reverse()
    .sortBy('created_at');
}

export async function addAiResearch(research: AiResearch): Promise<string> {
  if (shouldSkipLocalStorage()) {
    inMemoryResearches.unshift(research);
    return research.research_id;
  }
  return await db.ai_researches.put(research);
}

export async function deleteAiResearch(researchId: string): Promise<void> {
  if (shouldSkipLocalStorage()) {
    inMemoryResearches = inMemoryResearches.filter(r => r.research_id !== researchId);
    return;
  }
  await db.ai_researches.delete(researchId);
}

export async function resetDatabaseWithSamples(): Promise<void> {
  inMemoryCards = [...INITIAL_SAMPLE_CARDS];
  inMemoryResearches = [...INITIAL_SAMPLE_RESEARCHES];
  if (!shouldSkipLocalStorage()) {
    await db.cards.clear();
    await db.ai_researches.clear();
    await db.cards.bulkAdd(INITIAL_SAMPLE_CARDS);
    await db.ai_researches.bulkAdd(INITIAL_SAMPLE_RESEARCHES);
  }
}