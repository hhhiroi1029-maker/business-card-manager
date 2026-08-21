import React, { useState } from 'react';
import { Edit2, AlertCircle, Building2, User, Phone, Printer, Mail, MapPin, CheckSquare, Square, Trash2, Check } from 'lucide-react';
import type { ScannedCardCandidate, BusinessCard } from '../../types';
import { generateCardId } from '../../utils/idGenerator';
import { generateGoogleMapsUrl, formatPostalCode, formatPhoneNumber } from '../../utils/formatters';

interface MultiCardPreviewProps {
  candidates: ScannedCardCandidate[];
  inputSource: 'MOBILE_CAMERA' | 'PC_PDF' | 'PC_JPEG' | 'MANUAL';
  onSaveCards: (cards: BusinessCard[]) => void;
  onCancel: () => void;
}

export const MultiCardPreview: React.FC<MultiCardPreviewProps> = ({
  candidates: initialCandidates,
  inputSource,
  onSaveCards,
  onCancel
}) => {
  const [candidates, setCandidates] = useState<ScannedCardCandidate[]>(initialCandidates);
  const [editingTempId, setEditingTempId] = useState<string | null>(null);

  const toggleSelect = (tempId: string) => {
    setCandidates(prev =>
      prev.map(c => (c.tempId === tempId ? { ...c, selected: !c.selected } : c))
    );
  };

  const toggleSelectAll = () => {
    const allSelected = candidates.every(c => c.selected);
    setCandidates(prev => prev.map(c => ({ ...c, selected: !allSelected })));
  };

  const removeCandidate = (tempId: string) => {
    setCandidates(prev => prev.filter(c => c.tempId !== tempId));
  };

  const updateCandidateField = (tempId: string, field: keyof ScannedCardCandidate, value: any) => {
    setCandidates(prev =>
      prev.map(c => (c.tempId === tempId ? { ...c, [field]: value } : c))
    );
  };

  const handleSaveAll = () => {
    const selected = candidates.filter(c => c.selected);
    if (selected.length === 0) return;

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const cardsToSave: BusinessCard[] = selected.map((item, index) => {
      const cardId = generateCardId(index);
      return {
        card_id: cardId,
        company_name: item.company_name || '名称未設定',
        company_kana: item.company_kana || null,
        department: item.department || null,
        position: item.position || null,
        full_name: item.full_name || '氏名未設定',
        full_name_kana: item.full_name_kana || null,
        postal_code: formatPostalCode(item.postal_code),
        address: item.address || null,
        map_url: generateGoogleMapsUrl(item.address),
        tel_company: formatPhoneNumber(item.tel_company),
        tel_direct: formatPhoneNumber(item.tel_direct),
        fax: formatPhoneNumber(item.fax),
        email: item.email || null,
        website_url: item.website_url || null,
        image_url: item.croppedImageUrl || null,
        input_source: inputSource,
        ocr_status: item.ocr_status || 'COMPLETED',
        memo: null,
        created_at: now,
        updated_at: now,
        box_2d: item.box_2d
      };
    });

    onSaveCards(cardsToSave);
  };

  const selectedCount = candidates.filter(c => c.selected).length;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span>AI名刺検出結果 ({candidates.length}件検出)</span>
          </h3>
          <p className="text-xs text-slate-500">
            登録する名刺を選択し、必要に応じて誤認識箇所を修正してください。
          </p>
        </div>

        <button
          onClick={toggleSelectAll}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 rounded-lg"
        >
          {candidates.every(c => c.selected) ? (
            <>
              <CheckSquare className="w-4 h-4" /> 全選択解除
            </>
          ) : (
            <>
              <Square className="w-4 h-4" /> 全て選択
            </>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {candidates.map((card, idx) => (
          <div
            key={card.tempId}
            className={`bg-white rounded-xl border transition-all p-4 shadow-sm ${
              card.selected
                ? 'border-indigo-500 ring-2 ring-indigo-100'
                : 'border-slate-200 opacity-60'
            }`}
          >
            <div className="flex items-start gap-4">
              <button
                type="button"
                onClick={() => toggleSelect(card.tempId)}
                className="mt-1 text-slate-400 hover:text-indigo-600 focus:outline-none"
              >
                {card.selected ? (
                  <CheckSquare className="w-5 h-5 text-indigo-600" />
                ) : (
                  <Square className="w-5 h-5 text-slate-300" />
                )}
              </button>

              {card.croppedImageUrl && (
                <div className="w-28 h-20 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 shrink-0 shadow-inner flex items-center justify-center">
                  <img
                    src={card.croppedImageUrl}
                    alt="名刺切り出し"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400">名刺 #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    {card.ocr_status === 'NEEDS_REVIEW' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> 要確認
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingTempId(editingTempId === card.tempId ? null : card.tempId)}
                      className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1 font-medium"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      {editingTempId === card.tempId ? '閉じる' : '編集'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCandidate(card.tempId)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {editingTempId === card.tempId ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">会社名</label>
                      <input
                        type="text"
                        value={card.company_name}
                        onChange={e => updateCandidateField(card.tempId, 'company_name', e.target.value)}
                        className="w-full px-2 py-1.5 border rounded border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">氏名</label>
                      <input
                        type="text"
                        value={card.full_name}
                        onChange={e => updateCandidateField(card.tempId, 'full_name', e.target.value)}
                        className="w-full px-2 py-1.5 border rounded border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">部署・役職</label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          placeholder="部署"
                          value={card.department || ''}
                          onChange={e => updateCandidateField(card.tempId, 'department', e.target.value)}
                          className="w-1/2 px-2 py-1.5 border rounded border-slate-300"
                        />
                        <input
                          type="text"
                          placeholder="役職"
                          value={card.position || ''}
                          onChange={e => updateCandidateField(card.tempId, 'position', e.target.value)}
                          className="w-1/2 px-2 py-1.5 border rounded border-slate-300"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">住所</label>
                      <input
                        type="text"
                        value={card.address || ''}
                        onChange={e => updateCandidateField(card.tempId, 'address', e.target.value)}
                        className="w-full px-2 py-1.5 border rounded border-slate-300"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-[10px] font-bold text-slate-500">代表TEL / 携帯 / FAX</label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          placeholder="代表TEL"
                          value={card.tel_company || ''}
                          onChange={e => updateCandidateField(card.tempId, 'tel_company', e.target.value)}
                          className="w-1/3 px-2 py-1.5 border rounded border-slate-300"
                        />
                        <input
                          type="text"
                          placeholder="携帯/直通"
                          value={card.tel_direct || ''}
                          onChange={e => updateCandidateField(card.tempId, 'tel_direct', e.target.value)}
                          className="w-1/3 px-2 py-1.5 border rounded border-slate-300"
                        />
                        <input
                          type="text"
                          placeholder="FAX"
                          value={card.fax || ''}
                          onChange={e => updateCandidateField(card.tempId, 'fax', e.target.value)}
                          className="w-1/3 px-2 py-1.5 border rounded border-slate-300"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">メールアドレス</label>
                      <input
                        type="email"
                        value={card.email || ''}
                        onChange={e => updateCandidateField(card.tempId, 'email', e.target.value)}
                        className="w-full px-2 py-1.5 border rounded border-slate-300"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-slate-700">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-bold text-slate-900 truncate">{card.company_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800">{card.full_name}</span>
                      {(card.department || card.position) && (
                        <span className="text-slate-500 text-[11px]">
                          ({[card.department, card.position].filter(Boolean).join(' ')})
                        </span>
                      )}
                    </div>
                    {card.address && (
                      <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{card.address}</span>
                      </div>
                    )}
                    {(card.tel_company || card.tel_direct || card.fax || card.email) && (
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                        {(card.tel_company || card.tel_direct) && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {card.tel_company || card.tel_direct}
                          </span>
                        )}
                        {card.fax && (
                          <span className="flex items-center gap-1">
                            <Printer className="w-3 h-3 text-slate-400" />
                            FAX: {card.fax}
                          </span>
                        )}
                        {card.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {card.email}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
        >
          キャンセル・やり直す
        </button>

        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={handleSaveAll}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-colors"
        >
          <Check className="w-4 h-4" />
          <span>選択した名刺（{selectedCount}件）を一括登録</span>
        </button>
      </div>
    </div>
  );
};