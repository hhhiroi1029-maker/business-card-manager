import React, { useState } from 'react';
import { Sparkles, Building2, TrendingUp, Mail, Copy, Check, Play, RefreshCw } from 'lucide-react';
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

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Building2': return <Building2 className="w-4 h-4 text-indigo-600" />;
      case 'TrendingUp': return <TrendingUp className="w-4 h-4 text-amber-600" />;
      case 'Mail': return <Mail className="w-4 h-4 text-emerald-600" />;
      default: return <Sparkles className="w-4 h-4 text-indigo-600" />;
    }
  };

  const handleCopyPrompt = (type: any, promptText: string) => {
    navigator.clipboard.writeText(promptText);
    setCopiedType(type);
    onShowToast('プロンプトをクリップボードにコピーしました', 'success');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleRunAi = async (type: any, promptText: string) => {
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

      if (settings.autoSyncGoogleSheets && settings.gasWebhookUrl) {
        syncResearchToGoogleSheets(settings.gasWebhookUrl, newResearch);
      }
    } catch (err: any) {
      console.error('AI Research failed:', err);
      onShowToast(`AI調査エラー: ${err.message}`, 'error');
    } finally {
      setLoadingType(null);
    }
  };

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
        </div>
      </div>

      <ResearchHistory
        researches={researches}
        onDeleteResearch={onDeleteResearch}
        onShowToast={onShowToast}
      />
    </div>
  );
};