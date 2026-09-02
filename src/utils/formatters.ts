// 各種フォーマッターおよびURL生成ユーティリティ

/**
 * 住所からGoogle Maps検索URLを生成する
 */
export function generateGoogleMapsUrl(address: string | null | undefined): string {
  if (!address || !address.trim()) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
}

/**
 * Web版 Outlook (Outlook on the Web) の新規メール作成 URL を生成
 */
export function generateOutlookWebUrl(
  email: string | null | undefined,
  subject?: string,
  body?: string
): string {
  if (!email || !email.trim()) return '';
  const cleanEmail = email.trim();
  let url = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(cleanEmail)}`;
  if (subject && subject.trim()) {
    url += `&subject=${encodeURIComponent(subject.trim())}`;
  }
  if (body && body.trim()) {
    url += `&body=${encodeURIComponent(body.trim())}`;
  }
  return url;
}

/**
 * Web版 Outlook (Outlook on the Web) の検索 URL を生成
 */
export function generateOutlookWebSearchUrl(query: string | null | undefined): string {
  if (!query || !query.trim()) {
    return 'https://outlook.office.com/mail/';
  }
  const encoded = encodeURIComponent(query.trim());
  return `https://outlook.office.com/mail/0/search?query=${encoded}`;
}

/**
 * 郵便番号を3桁-4桁形式（例: 100-0001）に整形
 */
export function formatPostalCode(postalCode: string | null | undefined): string {
  if (!postalCode) return '';
  const digits = postalCode.replace(/[^\d]/g, '');
  if (digits.length === 7) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }
  return postalCode.trim();
}

/**
 * 電話番号を日本国内の標準ハイフン区切りに簡易整形
 */
export function formatPhoneNumber(phone: string | null | undefined): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[^\d+]/g, '');
  
  // 携帯電話 (090, 080, 070等) 11桁
  if (/^0[789]0\d{8}$/.test(cleaned)) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7)}`;
  }
  
  // 市外局番2桁 (03, 06等) 10桁
  if (/^(03|04|06)\d{8}$/.test(cleaned)) {
    return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 6)}-${cleaned.slice(6)}`;
  }

  // 市外局番3桁 (045, 052, 092等) 10桁
  if (/^0\d{2}\d{7}$/.test(cleaned)) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }

  // 既にハイフンが入っている場合はそのまま
  return phone.trim();
}

/**
 * 日時文字列の表示整形 (YYYY/MM/DD HH:mm)
 */
export function formatDisplayDateTime(dateTimeStr: string | null | undefined): string {
  if (!dateTimeStr) return '';
  try {
    const d = new Date(dateTimeStr.replace(/-/g, '/'));
    if (isNaN(d.getTime())) return dateTimeStr;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
  } catch {
    return dateTimeStr;
  }
}

/**
 * 会社名・氏名の重複判定用キーを正規化して生成
 * 例: "株式会社トーショー", "鈴木 孝征" -> "トーショー__鈴木孝征"
 */
export function createDuplicateKey(companyName: string | null | undefined, fullName: string | null | undefined): string {
  const normCompany = (companyName || '')
    .replace(/[\s　]+/g, '')
    .replace(/株式会社|有限会社|合同会社|合資会社|\(株\)|\(有\)|\(合\)|（株）|（有）|（合）/g, '')
    .toLowerCase()
    .trim();
  const normName = (fullName || '')
    .replace(/[\s　]+/g, '')
    .toLowerCase()
    .trim();
  if (!normCompany && !normName) return '';
  return `${normCompany}__${normName}`;
}