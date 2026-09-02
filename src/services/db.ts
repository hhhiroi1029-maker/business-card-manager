import Dexie, { type Table } from 'dexie';
import type { BusinessCard, AiResearch, AppSettings } from '../types';
import { INITIAL_SAMPLE_CARDS, INITIAL_SAMPLE_RESEARCHES } from '../utils/sampleData';
import { createDuplicateKey } from '../utils/formatters';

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
const INITIALIZED_FLAG_KEY = 'business_card_app_samples_initialized_v2';

export function isMobileEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;
}

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  useMockOcrIfNoKey: true,
  googleSpreadsheetUrl: '',
  gasWebhookUrl: 'https://script.google.com/macros/s/AKfycbwTJ1oUE6UsUyVCMWGbVNwnJlCzHgweAAPq4RowhhW0rYXHpvyMepCDSDBn3VknTjPe-w/exec',
  autoSyncGoogleSheets: true,
  storageMode: 'LOCAL',
  saveImagesToDriveOnly: false,
  mobileNoLocalStorage: true
};

export function loadAppSettings(): AppSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_SETTINGS, ...parsed, gasWebhookUrl: parsed.gasWebhookUrl || DEFAULT_SETTINGS.gasWebhookUrl };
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

let inMemoryCards: BusinessCard[] = [];
let inMemoryResearches: AiResearch[] = [];
let isMobileDbCleared = false;

export function shouldSkipLocalStorage(): boolean {
  return isMobileEnvironment();
}

export async function initializeDatabase(): Promise<void> {
  // モバイル環境の場合、起動時に1度だけ IndexedDB の過去ゴミデータを消去
  if (isMobileEnvironment()) {
    if (!isMobileDbCleared) {
      isMobileDbCleared = true;
      try {
        await db.cards.clear();
        await db.ai_researches.clear();
        console.log('📱 スマホ環境: 端末内ローカルデータをクリアしました（完全クラウド直結）');
      } catch (e) {
        console.error('ローカルデータクリアエラー:', e);
      }
    }
    return;
  }

  const isAlreadyInit = localStorage.getItem(INITIALIZED_FLAG_KEY);
  if (isAlreadyInit) {
    return;
  }

  const count = await db.cards.count();
  if (count === 0) {
    await db.cards.bulkAdd(INITIAL_SAMPLE_CARDS);
    await db.ai_researches.bulkAdd(INITIAL_SAMPLE_RESEARCHES);
  }
  localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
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
  if (shouldSkipLocalStorage()) {
    const idx = inMemoryCards.findIndex(c => c.card_id === card.card_id);
    if (idx >= 0) inMemoryCards[idx] = card;
    else inMemoryCards.unshift(card);
    return card.card_id;
  }
  return await db.cards.put(card);
}

export async function addMultipleCards(cards: BusinessCard[]): Promise<void> {
  if (shouldSkipLocalStorage()) {
    inMemoryCards = [...cards];
    return;
  }
  await db.cards.bulkPut(cards);
}

export async function updateCard(card: BusinessCard): Promise<string> {
  card.updated_at = new Date().toISOString().replace('T', ' ').substring(0, 19);
  if (shouldSkipLocalStorage()) {
    const idx = inMemoryCards.findIndex(c => c.card_id === card.card_id);
    if (idx >= 0) inMemoryCards[idx] = card;
    return card.card_id;
  }
  return await db.cards.put(card);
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

export async function deleteAllSampleCards(): Promise<void> {
  localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
  const sampleIds = ['BC-20260821-0001', 'BC-20260821-0002', 'BC-20260821-0003'];
  if (shouldSkipLocalStorage()) {
    inMemoryCards = inMemoryCards.filter(c => !sampleIds.includes(c.card_id));
    inMemoryResearches = inMemoryResearches.filter(r => !sampleIds.includes(r.card_id));
    return;
  }
  await db.transaction('rw', db.cards, db.ai_researches, async () => {
    for (const id of sampleIds) {
      await db.cards.delete(id);
      await db.ai_researches.where('card_id').equals(id).delete();
    }
  });
}

export async function clearAllCards(): Promise<void> {
  localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
  inMemoryCards = [];
  inMemoryResearches = [];
  if (!shouldSkipLocalStorage()) {
    await db.cards.clear();
    await db.ai_researches.clear();
  }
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

/**
 * 会社名と氏名から既存の名刺を検索（重複防止用）
 */
export async function findExistingCardByPerson(
  companyName: string | null | undefined,
  fullName: string | null | undefined
): Promise<BusinessCard | undefined> {
  const targetKey = createDuplicateKey(companyName, fullName);
  if (!targetKey) return undefined;

  const allCards = await getAllCards();
  return allCards.find(c => createDuplicateKey(c.company_name, c.full_name) === targetKey);
}

/**
 * 重複名刺のクリーンアップ（同一人物の名刺が複数ある場合、最新1件を残して古い重複を自動削除）
 */
export async function cleanupDuplicateCards(): Promise<{ removedCards: BusinessCard[]; remainingCards: BusinessCard[] }> {
  const allCards = await getAllCards();
  const seenMap = new Map<string, BusinessCard>();
  const duplicatesToRemove: BusinessCard[] = [];
  const remainingCards: BusinessCard[] = [];

  // getAllCards は新しい順にソートされているため、最初に見つかったものを「最新」として残す
  for (const card of allCards) {
    const key = createDuplicateKey(card.company_name, card.full_name);
    if (!key) {
      remainingCards.push(card);
      continue;
    }

    if (seenMap.has(key)) {
      duplicatesToRemove.push(card);
    } else {
      seenMap.set(key, card);
      remainingCards.push(card);
    }
  }

  // 重複した古い名刺を削除
  for (const dup of duplicatesToRemove) {
    await deleteCard(dup.card_id);
  }

  return { removedCards: duplicatesToRemove, remainingCards };
}