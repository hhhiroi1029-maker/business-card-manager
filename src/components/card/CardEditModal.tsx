import React, { useState, useEffect } from 'react';
import { X, Building2, Check } from 'lucide-react';
import type { BusinessCard } from '../../types';
import { generateCardId } from '../../utils/idGenerator';
import { generateGoogleMapsUrl, formatPostalCode, formatPhoneNumber } from '../../utils/formatters';

interface CardEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  card: BusinessCard | null;
  onSave: (savedCard: BusinessCard) => void;
}

export const CardEditModal: React.FC<CardEditModalProps> = ({
  isOpen,
  onClose,
  card,
  onSave
}) => {
  const [form, setForm] = useState<Partial<BusinessCard>>({});

  useEffect(() => {
    if (card) {
      setForm({ ...card });
    } else {
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
      setForm({
        card_id: generateCardId(),
        company_name: '',
        company_kana: '',
        department: '',
        position: '',
        full_name: '',
        full_name_kana: '',
        postal_code: '',
        address: '',
        tel_company: '',
        tel_direct: '',
        fax: '',
        email: '',
        website_url: '',
        input_source: 'MANUAL',
        ocr_status: 'COMPLETED',
        memo: '',
        created_at: now,
        updated_at: now
      });
    }
  }, [card, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company_name?.trim() || !form.full_name?.trim()) {
      alert('会社名と氏名は必須項目です');
      return;
    }

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const completeCard: BusinessCard = {
      card_id: form.card_id || generateCardId(),
      company_name: form.company_name.trim(),
      company_kana: form.company_kana?.trim() || null,
      department: form.department?.trim() || null,
      position: form.position?.trim() || null,
      full_name: form.full_name.trim(),
      full_name_kana: form.full_name_kana?.trim() || null,
      postal_code: formatPostalCode(form.postal_code),
      address: form.address?.trim() || null,
      map_url: generateGoogleMapsUrl(form.address),
      tel_company: formatPhoneNumber(form.tel_company),
      tel_direct: formatPhoneNumber(form.tel_direct),
      tel_extension: form.tel_extension?.trim() || null,
      fax: formatPhoneNumber(form.fax),
      email: form.email?.trim() || null,
      website_url: form.website_url?.trim() || null,
      image_url: form.image_url || null,
      input_source: form.input_source || 'MANUAL',
      ocr_status: form.ocr_status || 'COMPLETED',
      memo: form.memo?.trim() || null,
      created_at: form.created_at || now,
      updated_at: now,
      box_2d: form.box_2d || null
    };

    onSave(completeCard);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {card ? '名刺情報の編集' : '名刺の手動登録'}
              </h2>
              <p className="text-xs text-slate-500">ID: {form.card_id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                会社名 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.company_name || ''}
                onChange={e => setForm({ ...form, company_name: e.target.value })}
                placeholder="株式会社〇〇"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                会社名（フリガナ）
              </label>
              <input
                type="text"
                value={form.company_kana || ''}
                onChange={e => setForm({ ...form, company_kana: e.target.value })}
                placeholder="カブシキガイシャ〇〇"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">部署名</label>
              <input
                type="text"
                value={form.department || ''}
                onChange={e => setForm({ ...form, department: e.target.value })}
                placeholder="営業推進部 デジタル戦略課"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">役職</label>
              <input
                type="text"
                value={form.position || ''}
                onChange={e => setForm({ ...form, position: e.target.value })}
                placeholder="部長 / 課長"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                氏名 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.full_name || ''}
                onChange={e => setForm({ ...form, full_name: e.target.value })}
                placeholder="山田 太郎"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                氏名（フリガナ）
              </label>
              <input
                type="text"
                value={form.full_name_kana || ''}
                onChange={e => setForm({ ...form, full_name_kana: e.target.value })}
                placeholder="ヤマダ タロウ"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">郵便番号</label>
              <input
                type="text"
                value={form.postal_code || ''}
                onChange={e => setForm({ ...form, postal_code: e.target.value })}
                placeholder="100-0001"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">住所</label>
              <input
                type="text"
                value={form.address || ''}
                onChange={e => setForm({ ...form, address: e.target.value })}
                placeholder="東京都千代田区〇〇 1-2-3 ビル 5F"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* 電話番号 & 内線 & FAX */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">代表電話番号</label>
              <input
                type="text"
                value={form.tel_company || ''}
                onChange={e => setForm({ ...form, tel_company: e.target.value })}
                placeholder="03-1234-5678"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">内線番号</label>
              <input
                type="text"
                value={form.tel_extension || ''}
                onChange={e => setForm({ ...form, tel_extension: e.target.value })}
                placeholder="1234"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">直通 / 携帯電話</label>
              <input
                type="text"
                value={form.tel_direct || ''}
                onChange={e => setForm({ ...form, tel_direct: e.target.value })}
                placeholder="090-1234-5678"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">FAX番号</label>
              <input
                type="text"
                value={form.fax || ''}
                onChange={e => setForm({ ...form, fax: e.target.value })}
                placeholder="03-1234-5679"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">メールアドレス</label>
              <input
                type="email"
                value={form.email || ''}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="taro.yamada@example.com"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">WebサイトURL</label>
              <input
                type="url"
                value={form.website_url || ''}
                onChange={e => setForm({ ...form, website_url: e.target.value })}
                placeholder="https://example.com"
                className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">OCRステータス</label>
            <select
              value={form.ocr_status || 'COMPLETED'}
              onChange={e => setForm({ ...form, ocr_status: e.target.value as any })}
              className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="COMPLETED">完了 (COMPLETED)</option>
              <option value="NEEDS_REVIEW">要確認 (NEEDS_REVIEW)</option>
              <option value="FAILED">エラー (FAILED)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">面談メモ・備考</label>
            <textarea
              rows={3}
              value={form.memo || ''}
              onChange={e => setForm({ ...form, memo: e.target.value })}
              placeholder="展示会での会話メモ、次回アプローチ予定など..."
              className="w-full text-xs sm:text-sm px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>保存する</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};