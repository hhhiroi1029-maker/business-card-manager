import React, { useState } from 'react';
import { Sparkles, Building2, TrendingUp, Mail, Copy, Check, Play, RefreshCw, PenLine, Plus } from 'lucide-react';
import type { BusinessCard, AiResearch, AppSettings } from '../../types';
import { SALES_PROMPT_TEMPLATES } from '../../services/promptService';
import { executeSalesResearchWithGemini } from '../../services/geminiService';
import { generateResearchId } from '../../utils/idGenerator';
import { addAiResearch } from '../../services/db';
import { syncResearchToGoogleSheets } from '../../services/googleSheetsService';
import { ResearchHistory } from './ResearchHistory';

interface SalesResearchPanelProps {
  card: BusinessCard;
  researches: AiResearch[];
  settings: AppSettings;
  onResearchAdded: (research: AiResearch) => void;
  onDeleteResearch: (researchId: string) => void;
  onShowToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const SalesResearchPanel: React.FC<SalesResearchPanelProps> = ({
  card,
  researches,
  settings,
  onResearchAdded,
  onDeleteResearch,
  onShowToast
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [loadingType, setLoadingType] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState<string>(
    `${card.company_name || '対象企業'}の強みと競合他社との差別化ポイントを教えてください。また、${card.full_name || 'ご担当者'}様への効果的な提案トピックを提案してください。`
  );

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Building2': return <Building2 className="w-4 h-4 text-indigo-600" />;
      case 'TrendingUp': return <TrendingUp className="w-4 h-4 text-amber-600" />;
      case 'Mail': return <Mail className="w-4 h-4 text-emerald-600" />;
      case 'PenLine': return <PenLine className="w-4 h-4 text-violet-600" />;
      default: return <Sparkles className="w-4 h-4 text-indigo-600" />;
    }
  };

  const handleCopyPrompt = (type: any, promptText: string) => {
    if (!promptText.trim()) return;
    navigator.clipboard.writeText(promptText);
    setCopiedType(type);
    onShowToast('プロンプトをクリップボードにコピーしました', 'success');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleRunAi = async (type: any, promptText: string) => {
    if (!promptText || !promptText.trim()) {
      onShowToast('プロンプトを入力してください', 'warning');
      return;
    }

    setLoadingType(type);
    try {
      const response = await executeSalesResearchWithGemini(
        promptText,
        settings.geminiApiKey,
        settings.geminiModel
      );

      const newResearch: AiResearch = {
        research_id: generateResearchId(researches.length),
        card_id: card.card_id,
        prompt_type: type,
        generated_prompt: promptText,
        ai_response: response,
        created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
      };

      await addAiResearch(newResearch);
      onResearchAdded(newResearch);
      onShowToast('AI調査が完了し、ログに保存しました', 'success');

      if (settings.gasWebhookUrl) {
        syncResearchToGoogleSheets(settings.gasWebhookUrl, newResearch, settings.gasAccessToken);
      }
    } catch (err: any) {
      console.error('AI Research failed:', err);
      onShowToast(`AI調査エラー: ${err.message}`, 'error');
    } finally {
      setLoadingType(null);
    }
  };

  const insertTextToCustomPrompt = (textToInsert: string) => {
    setCustomPrompt(prev => prev + (prev.endsWith(' ') || prev.length === 0 ? '' : ' ') + textToInsert);
  };

  const isCustomCopying = copiedType === 'CUSTOM';
  const isCustomRunning = loadingType === 'CUSTOM';

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-gradient-to-tr from-indigo-500 to-violet-500 text-white rounded-lg shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              営業支援：AIプロンプト自動生成
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">ワンクリック生成・即時AI実行</span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {SALES_PROMPT_TEMPLATES.map(tmpl => {
            const generatedPrompt = tmpl.generate(card);
            const isCopying = copiedType === tmpl.type;
            const isRunning = loadingType === tmpl.type;

            return (
              <div
                key={tmpl.type}
                className="p-4 bg-white rounded-xl border border-slate-200/90 shadow-xs hover:border-indigo-300 transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {getIcon(tmpl.iconName)}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{tmpl.title}</h4>
                      <p className="text-[11px] text-slate-500">{tmpl.description}</p>
                    </div>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-50 rounded-lg text-slate-700 text-xs font-mono border border-slate-100/80 leading-relaxed">
                  {generatedPrompt}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(tmpl.type, generatedPrompt)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    {isCopying ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span>{isCopying ? 'コピー完了' : 'プロンプトをコピー'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => handleRunAi(tmpl.type, generatedPrompt)}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    {isRunning ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                    <span>{isRunning ? 'AI分析中...' : 'AIで即時調査を実行'}</span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* 4番目: カスタム自由入力プロンプト */}
          <div className="p-4 bg-gradient-to-br from-violet-50/50 via-white to-indigo-50/30 rounded-xl border-2 border-violet-200 shadow-xs hover:border-violet-400 transition-all space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1 bg-violet-100 text-violet-700 rounded-lg">
                  <PenLine className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-violet-900 flex items-center gap-1.5">
                    <span>4. カスタム自由入力プロンプト</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] bg-violet-600 text-white font-bold">自由編集</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    独自の質問や指示（競合調査、協業提案、アポ戦略など）を自由に入力してAIに分析させます
                  </p>
                </div>
              </div>
            </div>

            {/* 名刺情報クイック挿入タグ */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400 text-[10px] font-bold">クイック挿入:</span>
              {card.company_name && (
                <button
                  type="button"
                  onClick={() => insertTextToCustomPrompt(card.company_name)}
                  className="px-2 py-0.5 bg-white hover:bg-violet-50 border border-violet-200 text-violet-700 rounded-md text-[10px] font-medium flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-2.5 h-2.5" /> 会社名 ({card.company_name})
                </button>
              )}
              {card.full_name && (
                <button
                  type="button"
                  onClick={() => insertTextToCustomPrompt(card.full_name + '様')}
                  className="px-2 py-0.5 bg-white hover:bg-violet-50 border border-violet-200 text-violet-700 rounded-md text-[10px] font-medium flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-2.5 h-2.5" /> 氏名 ({card.full_name}様)
                </button>
              )}
              {card.position && (
                <button
                  type="button"
                  onClick={() => insertTextToCustomPrompt(card.position!)}
                  className="px-2 py-0.5 bg-white hover:bg-violet-50 border border-violet-200 text-violet-700 rounded-md text-[10px] font-medium flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-2.5 h-2.5" /> 役職 ({card.position})
                </button>
              )}
            </div>

            <textarea
              rows={3}
              value={customPrompt}
              onChange={e => setCustomPrompt(e.target.value)}
              placeholder="AIへの指示や質問を自由に入力してください..."
              className="w-full p-2.5 bg-white rounded-lg text-slate-800 text-xs font-mono border border-violet-300 focus:border-violet-600 focus:ring-1 focus:ring-violet-400 outline-none leading-relaxed transition-all resize-y"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleCopyPrompt('CUSTOM', customPrompt)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1.5 transition-colors"
              >
                {isCustomCopying ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{isCustomCopying ? 'コピー完了' : 'プロンプトをコピー'}</span>
              </button>

              <button
                type="button"
                disabled={isCustomRunning || !customPrompt.trim()}
                onClick={() => handleRunAi('CUSTOM', customPrompt)}
                className="px-4 py-1.5 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
              >
                {isCustomRunning ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{isCustomRunning ? 'AI分析中...' : 'カスタムAI調査を実行'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <ResearchHistory
        card={card}
        researches={researches}
        onDeleteResearch={onDeleteResearch}
        onShowToast={onShowToast}
      />
    </div>
  );
};