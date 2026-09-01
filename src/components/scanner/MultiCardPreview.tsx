import React, { useState } from 'react';
import { Edit2, AlertCircle, Building2, User, CheckSquare, Square, Trash2, Check, Terminal, Copy } from 'lucide-react';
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
  const [logs, setLogs] = useState<string[]>([]);
  const [copiedLogs, setCopiedLogs] = useState(false);

  const appendLog = (msg: string) => {
    const time = new Date().toTimeString().slice(0, 8);
    setLogs(prev => [...prev, `[${time}] ${msg}`]);
  };

  const handleCopyLogs = () => {
    navigator.clipboard.writeText(logs.join('\n'));
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2000);
  };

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

    setLogs([]);
    appendLog(`🚀 選択された名刺 ${selected.length} 件の保存処理を開始します`);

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
        tel_extension: item.tel_extension || null,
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

    appendLog(`✅ 全 ${cardsToSave.length} 件の名刺データをクラウドへ送信します...`);
    onSaveCards(cardsToSave);
  };

  const selectedCount = candidates.filter(c => c.selected).length;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-xs">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2">
            <span>AI検出結果（余白カット済）</span>
          </h3>
          <p className="text-xs text-slate-500">
            切り抜かれた名刺写真とテキスト内容をご確認ください。
          </p>
        </div>

        <button
          type="button"
          onClick={toggleSelectAll}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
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

      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
        {candidates.map((card, idx) => (
          <div
            key={card.tempId}
            className={`bg-white rounded-xl border p-4 shadow-sm transition-all relative ${
              card.selected
                ? 'border-indigo-400 ring-2 ring-indigo-100/80 bg-white'
                : 'border-slate-200 opacity-60 bg-slate-50'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-start">
                <button
                  type="button"
                  onClick={() => toggleSelect(card.tempId)}
                  className="text-slate-400 hover:text-indigo-600 focus:outline-none p-1"
                >
                  {card.selected ? (
                    <CheckSquare className="w-5 h-5 text-indigo-600" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-300" />
                  )}
                </button>
                <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  #{idx + 1}
                </span>

                {/* 切り抜きサムネイル表示 */}
                {card.croppedImageUrl && (
                  <div className="w-16 h-10 bg-slate-100 rounded border border-slate-200 overflow-hidden shrink-0 shadow-xs">
                    <img src={card.croppedImageUrl} alt="名刺" className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="sm:hidden flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingTempId(editingTempId === card.tempId ? null : card.tempId)}
                    className="text-xs text-indigo-600 px-2 py-1 bg-indigo-50 rounded font-medium"
                  >
                    {editingTempId === card.tempId ? '閉じる' : '編集'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCandidate(card.tempId)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-w-0 w-full space-y-2">
                <div className="hidden sm:flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {card.ocr_status === 'NEEDS_REVIEW' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> 要確認
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingTempId(editingTempId === card.tempId ? null : card.tempId)}
                      className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1 font-medium px-2 py-1 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      {editingTempId === card.tempId ? '完了' : '編集'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCandidate(card.tempId)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {editingTempId === card.tempId ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs border-t border-slate-100">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">会社名</label>
                      <input
                        type="text"
                        value={card.company_name}
                        onChange={e => updateCandidateField(card.tempId, 'company_name', e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">氏名</label>
                      <input
                        type="text"
                        value={card.full_name}
                        onChange={e => updateCandidateField(card.tempId, 'full_name', e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg border-slate-300"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-start gap-2">
                      <Building2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 leading-snug break-words">
                          {card.company_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-6">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-bold text-slate-800 text-sm">{card.full_name}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {logs.length > 0 && (
          <div className="border border-slate-800 rounded-xl bg-slate-950 text-slate-200 overflow-hidden shadow-md">
            <div className="px-3 py-2 bg-slate-900 flex items-center justify-between text-xs font-mono font-bold">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Terminal className="w-3.5 h-3.5" /> 登録ログ ({logs.length}行)
              </span>
              <button
                type="button"
                onClick={handleCopyLogs}
                className="text-slate-400 hover:text-white px-2 py-0.5 bg-slate-800 rounded text-[10px] flex items-center gap-1"
              >
                {copiedLogs ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedLogs ? 'コピー完了' : 'コピー'}
              </button>
            </div>
            <div className="p-3 font-mono text-[11px] space-y-1 max-h-36 overflow-y-auto select-text leading-relaxed">
              {logs.map((line, idx) => (
                <div key={idx} className={line.includes('❌') ? 'text-rose-400 font-bold' : line.includes('✅') ? 'text-emerald-400' : 'text-slate-300'}>
                  {line}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between shrink-0 shadow-xs">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
        >
          キャンセル
        </button>

        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={handleSaveAll}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm"
        >
          <Check className="w-4 h-4" />
          <span>選択した名刺（{selectedCount}件）を一括登録</span>
        </button>
      </div>
    </div>
  );
};