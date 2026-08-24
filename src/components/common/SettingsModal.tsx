import React, { useState } from 'react';
import { X, Key, Cloud, Check, Sparkles, AlertCircle, Copy, Loader2, Trash2 } from 'lucide-react';
import type { AppSettings } from '../../types';
import { GAS_TEMPLATE_CODE, testGasConnection } from '../../services/googleSheetsService';
import { deleteAllSampleCards, clearAllCards } from '../../services/db';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  onResetData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings: initialSettings,
  onSave,
  onResetData
}) => {
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [showGasCode, setShowGasCode] = useState(false);
  const [copiedGas, setCopiedGas] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const handleCopyGas = () => {
    navigator.clipboard.writeText(GAS_TEMPLATE_CODE);
    setCopiedGas(true);
    setTimeout(() => setCopiedGas(false), 2000);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    const res = await testGasConnection(settings.gasWebhookUrl || '');
    setTestResult(res);
    setIsTesting(false);
  };

  const handleDeleteSamples = async () => {
    if (window.confirm('初期サンプルデータ（テスト名刺）を削除しますか？\n（ご自身で取り込んだ名刺は残ります）')) {
      await deleteAllSampleCards();
      await onResetData();
      alert('初期サンプルデータを削除しました。');
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('【警告】登録されているすべての名刺データを完全に削除して空にしますか？')) {
      await clearAllCards();
      await onResetData();
      alert('すべての名刺データを削除しました。');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(settings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-800">アプリ設定 & クラウド連携</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
              v2.2 (余白自動カット)
            </span>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Gemini API 設定 */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-indigo-600" /> Gemini API 設定
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Gemini API Key
              </label>
              <input
                type="password"
                value={settings.geminiApiKey || ''}
                onChange={e => setSettings({ ...settings, geminiApiKey: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                未入力の場合はデモ解析モードで動作します。
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                使用 AI モデル
              </label>
              <select
                value={settings.geminiModel || 'gemini-2.5-flash'}
                onChange={e => setSettings({ ...settings, geminiModel: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white font-medium"
              >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (推奨・超高速＆安定)</option>
                <option value="gemini-3.7-flash">Gemini 3.7 Flash (最新フラッグシップ)</option>
                <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
              </select>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Google Drive & スプレッドシート連携 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-emerald-600" /> Google Drive & Sheets 連携
              </h3>
              <button
                type="button"
                onClick={() => setShowGasCode(!showGasCode)}
                className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-1"
              >
                {showGasCode ? '連携手順を閉じる' : '連携用コード・手順を表示'}
              </button>
            </div>

            {showGasCode && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs text-slate-600">
                <p className="font-bold text-slate-800">
                  【3分で完了】Google Drive & スプレッドシート連携手順:
                </p>
                <ol className="list-decimal list-inside space-y-1 text-[11px]">
                  <li>Google スプレッドシートを新規作成。</li>
                  <li>メニューの「拡張機能」＞「Apps Script」を開く。</li>
                  <li>以下のコードを貼り付けて「デプロイ」＞「新しいデプロイ」を実行。</li>
                  <li>アクセスできるユーザーを「全員」にしてデプロイURLを取得。</li>
                  <li>発行されたURLを下の「GAS Webhook URL」に貼り付け。</li>
                </ol>
                <button
                  type="button"
                  onClick={handleCopyGas}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 shadow-xs"
                >
                  <Copy className="w-3.5 h-3.5 text-indigo-600" />
                  {copiedGas ? 'コピー完了！' : 'GAS連携スクリプトをコピー'}
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Google Apps Script (GAS) Webhook URL
              </label>
              <input
                type="url"
                value={settings.gasWebhookUrl || ''}
                onChange={e => {
                  setSettings({ ...settings, gasWebhookUrl: e.target.value });
                  setTestResult(null);
                }}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting || !settings.gasWebhookUrl?.trim()}
                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {isTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>🔍 Google Drive 接続テストを実行</span>
              </button>

              {testResult && (
                <div
                  className={`mt-2 p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                    testResult.success
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {testResult.success ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* データクリーンアップ・管理 */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5 text-rose-500" /> データ整理・初期化
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDeleteSamples}
                className="px-3.5 py-2 bg-slate-100 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5 text-amber-600" />
                初期サンプルデータ（3件）を削除
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-3.5 py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-300 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                全データを削除して空にする
              </button>
            </div>
          </div>
        </form>

        <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            閉じる
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Check className="w-4 h-4" />
            <span>設定を保存</span>
          </button>
        </div>
      </div>
    </div>
  );
};