import React, { useState } from 'react';
import { History, Trash2, Copy, Check, ChevronDown, ChevronUp, Bot, Mail, ExternalLink } from 'lucide-react';
import type { AiResearch, BusinessCard } from '../../types';
import { formatDisplayDateTime, generateOutlookWebUrl } from '../../utils/formatters';

interface ResearchHistoryProps {
  card?: BusinessCard;
  researches: AiResearch[];
  onDeleteResearch: (researchId: string) => void;
  onShowToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const ResearchHistory: React.FC<ResearchHistoryProps> = ({
  card,
  researches,
  onDeleteResearch,
  onShowToast
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(researches[0]?.research_id || null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (researches.length === 0) {
    return (
      <div className="p-6 text-center text-slate-400 bg-slate-50/50 rounded-xl border border-slate-200/60">
        <Bot className="w-8 h-8 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
        <p className="text-xs font-semibold text-slate-600">調査履歴はありません</p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          上のプロンプトから「AIで即時調査を実行」すると、ここに分析結果が蓄積されます。
        </p>
      </div>
    );
  }

  const getTypeName = (type: string) => {
    switch (type) {
      case 'COMPANY_OVERVIEW': return '企業分析・最新動向';
      case 'INDUSTRY_PAIN_POINTS': return '業界課題・仮説出し';
      case 'APPROACH_MAIL': return 'アプローチメール案';
      case 'CUSTOM': return 'カスタム自由入力リサーチ';
      default: return '営業リサーチ';
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    onShowToast('AI調査結果をクリップボードにコピーしました', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-indigo-600" />
          <span>調査ログ履歴 ({researches.length}件)</span>
        </h4>
      </div>

      <div className="space-y-2.5">
        {researches.map(item => {
          const isExpanded = expandedId === item.research_id;
          const isMailType = item.prompt_type === 'APPROACH_MAIL';
          const emailSubject = card ? `【ご挨拶】${card.company_name} ${card.full_name}様` : 'ご挨拶';
          const outlookUrl = generateOutlookWebUrl(card?.email, emailSubject, item.ai_response || '');

          return (
            <div
              key={item.research_id}
              className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden transition-all"
            >
              <div
                onClick={() => setExpandedId(isExpanded ? null : item.research_id)}
                className="p-3 bg-slate-50/70 hover:bg-slate-100/70 cursor-pointer flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
                    {getTypeName(item.prompt_type)}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {formatDisplayDateTime(item.created_at)}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteResearch(item.research_id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                    title="削除"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </div>
              </div>

              {isExpanded && (
                <div className="p-4 space-y-3 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      実行プロンプト
                    </label>
                    <p className="p-2.5 bg-slate-50 rounded-lg text-slate-600 font-mono text-[11px] border border-slate-100">
                      {item.generated_prompt}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                        AI調査結果
                      </label>
                      <div className="flex items-center gap-2">
                        {isMailType && card?.email && (
                          <a
                            href={outlookUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md flex items-center gap-1 shadow-xs transition-colors"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Outlook(Web)でメール作成</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopy(item.research_id, item.ai_response || '')}
                          className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-indigo-600 bg-slate-100 hover:bg-slate-200 rounded-md flex items-center gap-1 transition-colors"
                        >
                          {copiedId === item.research_id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          {copiedId === item.research_id ? 'コピー済' : 'コピー'}
                        </button>
                      </div>
                    </div>
                    <div className="p-3 bg-indigo-50/40 border border-indigo-100 rounded-lg text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {item.ai_response || '(調査結果なし)'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};