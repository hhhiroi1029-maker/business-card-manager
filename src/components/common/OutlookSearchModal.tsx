import React, { useState } from 'react';
import { X, Search, Sparkles, Mail, Building2, Paperclip, FileText, Calendar, ExternalLink, RefreshCw, Copy, Check, Info } from 'lucide-react';
import type { BusinessCard, AppSettings } from '../../types';
import { generateOutlookWebSearchUrl } from '../../utils/formatters';
import { generateOutlookSearchQueryWithGemini } from '../../services/geminiService';

interface OutlookSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  card: BusinessCard;
  settings: AppSettings;
  onShowToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const OutlookSearchModal: React.FC<OutlookSearchModalProps> = ({
  isOpen,
  onClose,
  card,
  settings,
  onShowToast
}) => {
  const [naturalQuery, setNaturalQuery] = useState('');
  const [finalSearchQuery, setFinalSearchQuery] = useState(
    card.email
      ? `from:${card.email} OR to:${card.email}`
      : card.company_name
      ? `"${card.company_name}"`
      : ''
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleApplyPreset = (query: string) => {
    setFinalSearchQuery(query);
  };

  const handleGenerateAiQuery = async () => {
    if (!naturalQuery.trim()) {
      onShowToast('探したいメールの内容を入力してください', 'warning');
      return;
    }

    setIsGenerating(true);
    try {
      const generated = await generateOutlookSearchQueryWithGemini(
        naturalQuery,
        card,
        settings.geminiApiKey,
        settings.geminiModel
      );
      setFinalSearchQuery(generated);
      onShowToast('AIが最適なOutlook検索クエリを生成しました！', 'success');
    } catch (err: any) {
      onShowToast(`AIクエリ生成エラー: ${err.message}`, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenOutlookSearch = () => {
    if (!finalSearchQuery.trim()) {
      onShowToast('検索クエリが設定されていません', 'warning');
      return;
    }

    // 検索クエリを自動コピー
    navigator.clipboard.writeText(finalSearchQuery);
    setCopied(true);

    const searchUrl = generateOutlookWebSearchUrl(finalSearchQuery);
    window.open(searchUrl, '_blank', 'noopener,noreferrer');

    onShowToast('Outlookを起動しました！検索バーで Ctrl+V (貼り付け) も可能です', 'success');
  };

  const handleCopyQuery = () => {
    navigator.clipboard.writeText(finalSearchQuery);
    setCopied(true);
    onShowToast('検索クエリをクリップボードにコピーしました', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const email = card.email || '';
  const company = card.company_name || '';

  const presets = [
    {
      title: 'この担当者との送受信メール',
      desc: '差出人・宛先に一致する全メール',
      icon: Mail,
      query: email ? `from:${email} OR to:${email}` : `"${card.full_name}"`
    },
    {
      title: 'この会社に関する全社内メール',
      desc: '社内でやり取りされた関連メール',
      icon: Building2,
      query: company ? `"${company}"` : `"${card.full_name}"`
    },
    {
      title: '見積・提案・契約関連のメール',
      desc: '商談や受発注に関わるやり取り',
      icon: FileText,
      query: `(${email ? `from:${email} OR to:${email}` : `"${company}"`}) ("見積" OR "提案" OR "契約" OR "発注")`
    },
    {
      title: '添付ファイル付きメール',
      desc: 'PDFやExcel資料が添付されたメール',
      icon: Paperclip,
      query: `(${email ? `from:${email} OR to:${email}` : `"${company}"`}) hasattachment:yes`
    },
    {
      title: '直近1ヶ月以内のやり取り',
      desc: '最近の最新メールを絞り込み',
      icon: Calendar,
      query: `(${email ? `from:${email} OR to:${email}` : `"${company}"`}) received:this month`
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 text-white rounded-lg shadow-xs">
              <Search className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <span>Outlook(Web) メールAI検索</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  AQS高度検索
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                {card.company_name} - {card.full_name} 様 ({card.email || 'メール未登録'})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* コンテンツ */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* AI 自然言語検索クエリ自動生成 */}
          <div className="p-4 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/50 rounded-xl border border-indigo-200 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-indigo-900 font-bold">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>AIスマート検索（自然言語で探す）</span>
            </div>
            <p className="text-[11px] text-slate-500">
              探したい内容を自由に入力すると、Gemini AI が Outlook の高度検索演算子に最適化します
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={naturalQuery}
                onChange={e => setNaturalQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleGenerateAiQuery()}
                placeholder="例: 先月の価格交渉の見積書 / トラブル対応の履歴 / 打ち合わせ議事録"
                className="flex-1 px-3 py-2 bg-white border border-indigo-200 rounded-lg text-xs outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-400"
              />
              <button
                type="button"
                disabled={isGenerating || !naturalQuery.trim()}
                onClick={handleGenerateAiQuery}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-bold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
              >
                {isGenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>AIクエリ生成</span>
              </button>
            </div>
          </div>

          {/* クイック検索プリセット */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-700 block">
              ⚡ クイック検索プリセット（ワンクリック適用）
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {presets.map((p, idx) => {
                const Icon = p.icon;
                const isSelected = finalSearchQuery === p.query;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(p.query)}
                    className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all ${
                      isSelected
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-900 ring-1 ring-indigo-400'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[11px] truncate">{p.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">{p.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 実行される Outlook 検索クエリ（直接編集可能） */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <Search className="w-3 h-3 text-indigo-600" />
                実行する Outlook 検索クエリ (AQS構文)
              </label>
              <button
                type="button"
                onClick={handleCopyQuery}
                className="text-[10px] text-slate-500 hover:text-indigo-600 flex items-center gap-1"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'コピー完了' : 'クエリをコピー'}</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={finalSearchQuery}
              onChange={e => setFinalSearchQuery(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-800 outline-none focus:border-indigo-500"
            />
          </div>

          {/* ヒントガイダンス */}
          <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl flex items-start gap-2 text-[11px] text-blue-900 leading-relaxed">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Outlook Web での検索について:</span>
              「Outlook(Web)で検索を開く」を押すとクエリが自動コピーされます。Outlook側の検索バーで <kbd className="px-1 py-0.5 bg-white border border-blue-200 rounded font-mono font-bold">Ctrl + V</kbd> (貼り付け) ➔ <kbd className="px-1 py-0.5 bg-white border border-blue-200 rounded font-mono font-bold">Enter</kbd> を押すことで、確実に過去メールを絞り込めます。
            </div>
          </div>
        </div>

        {/* フッター */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
          >
            閉じる
          </button>
          <button
            type="button"
            onClick={handleOpenOutlookSearch}
            disabled={!finalSearchQuery.trim()}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold flex items-center gap-2 shadow-sm transition-colors text-xs"
          >
            <Mail className="w-4 h-4" />
            <span>Outlook(Web) で検索を開く</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </button>
        </div>
      </div>
    </div>
  );
};
