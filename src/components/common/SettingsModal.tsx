import React, { useState } from 'react';
import { X, Sparkles, Key, Check, Cloud, RefreshCw } from 'lucide-react';
import type { AppSettings } from '../../types';
import { testGasConnection } from '../../services/googleSheetsService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  totalCardsCount?: number;
  onSave: (newSettings: AppSettings) => void;
  onResetData: () => void;
  onCleanupDuplicates?: () => void;
  onCleanupOrphanImages?: () => void;
  onUploadAllCards?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings: initialSettings,
  totalCardsCount = 0,
  onSave,
  onResetData,
  onCleanupDuplicates,
  onCleanupOrphanImages,
  onUploadAllCards
}) => {
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [testingGas, setTestingGas] = useState(false);
  const [gasTestResult, setGasTestResult] = useState<{ success: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const handleTestGasConnection = async () => {
    if (!settings.gasWebhookUrl) return;
    setTestingGas(true);
    setGasTestResult(null);
    try {
      const res = await testGasConnection(settings.gasWebhookUrl);
      setGasTestResult(res);
    } catch (err: any) {
      setGasTestResult({ success: false, message: err.message });
    } finally {
      setTestingGas(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(settings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-800">アプリ設定 & クラウド連携</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              v2.6 (Drive画像フォールバック & 原本リンク対応)
            </span>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-indigo-600" />
              Google Gemini API キー
            </label>
            <input
              type="password"
              value={settings.geminiApiKey}
              onChange={e => setSettings({ ...settings, geminiApiKey: e.target.value })}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 border rounded-xl border-slate-300 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              AI OCR & 営業リサーチモデル
            </label>
            <select
              value={settings.geminiModel}
              onChange={e => setSettings({ ...settings, geminiModel: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl border-slate-300 font-medium"
            >
              <option value="gemini-3.7-flash">Gemini 3.7 Flash (最先端・ハイブリッド推論・推奨)</option>
              <option value="gemini-3.7-pro">Gemini 3.7 Pro (最高峰・最深層思考モデル)</option>
              <option value="gemini-3.6-flash">Gemini 3.6 Flash (最新鋭・最速)</option>
              <option value="gemini-3.6-pro">Gemini 3.6 Pro (高度深層推論)</option>
              <option value="gemini-3.5-flash">Gemini 3.5 Flash (超高速・高精度)</option>
              <option value="gemini-3.5-pro">Gemini 3.5 Pro (深層分析)</option>
              <option value="gemini-3.0-flash">Gemini 3.0 Flash (高速)</option>
              <option value="gemini-2.5-flash">Gemini 2.5 Flash (主力安定)</option>
              <option value="gemini-2.0-flash">Gemini 2.0 Flash (超低遅延)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-indigo-600" />
              Google Apps Script (GAS) Webhook URL
            </label>
            <input
              type="text"
              value={settings.gasWebhookUrl}
              onChange={e => setSettings({ ...settings, gasWebhookUrl: e.target.value })}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3 py-2 border rounded-xl border-slate-300 font-mono"
            />
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleTestGasConnection}
                disabled={testingGas || !settings.gasWebhookUrl}
                className="text-[11px] text-indigo-600 hover:text-indigo-700 font-bold flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${testingGas ? 'animate-spin' : ''}`} />
                接続テスト実行
              </button>
              {gasTestResult && (
                <span className={`text-[11px] font-bold ${gasTestResult.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {gasTestResult.message}
                </span>
              )}
            </div>
          </div>

          {onUploadAllCards && (
            <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-900">スプレッドシートへ全件送信</span>
                <button
                  type="button"
                  onClick={onUploadAllCards}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
                >
                  端末の全名刺 ({totalCardsCount}件) を送信
                </button>
              </div>
              <p className="text-[11px] text-indigo-600/80">
                端末内に保存されているすべての名刺データを、Googleスプレッドシートへ一括書き込み（アップロード）します。
              </p>
            </div>
          )}

          {onCleanupDuplicates && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">重複名刺の整理・統合</span>
                <button
                  type="button"
                  onClick={onCleanupDuplicates}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold transition-colors"
                >
                  重複を統合・整理する
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                同じ人物（会社名＋氏名が一致）の名刺が複数ある場合、最新の1枚に自動統合します。
              </p>
            </div>
          )}

          {onCleanupOrphanImages && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">未リンク写真の自動削除</span>
                <button
                  type="button"
                  onClick={onCleanupOrphanImages}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-xs font-bold transition-colors"
                >
                  不要な写真を削除
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                スプレッドシートやアプリの名刺にリンクしていない、Google Drive 上の不要な名刺写真ゴミファイルを自動検知して削除します。
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={onResetData}
              className="text-rose-500 hover:text-rose-600 text-[11px] font-bold"
            >
              ローカルデータを初期化
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4" /> 設定を保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};