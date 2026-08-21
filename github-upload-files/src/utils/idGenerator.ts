// ID生成ユーティリティ（仕様書準拠）

/**
 * 現在日付からYYYYMMDD文字列を取得する
 */
export function getFormattedDateString(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

/**
 * 現在日時からYYYY-MM-DD HH:mm:ss文字列を取得する
 */
export function getFormattedDateTimeString(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

/**
 * ランダム4桁英数字（大文字）を生成
 */
function getRandomHex4(): string {
  const chars = '0123456789ABCDEF';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * 名刺ID (card_id) を生成: BC-YYYYMMDD-XXXX
 */
export function generateCardId(existingCountToday?: number): string {
  const dateStr = getFormattedDateString();
  if (typeof existingCountToday === 'number') {
    const seq = String(existingCountToday + 1).padStart(4, '0');
    return `BC-${dateStr}-${seq}`;
  }
  return `BC-${dateStr}-${getRandomHex4()}`;
}

/**
 * 調査ID (research_id) を生成: RES-YYYYMMDD-XXXX
 */
export function generateResearchId(existingCountToday?: number): string {
  const dateStr = getFormattedDateString();
  if (typeof existingCountToday === 'number') {
    const seq = String(existingCountToday + 1).padStart(4, '0');
    return `RES-${dateStr}-${seq}`;
  }
  return `RES-${dateStr}-${getRandomHex4()}`;
}