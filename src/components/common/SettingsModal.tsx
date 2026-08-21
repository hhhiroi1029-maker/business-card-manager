import React, { useState } from 'react';
import { X, Key, Database, Sheet, Check, Copy, RefreshCw, Sparkles, ExternalLink, ShieldCheck, Cpu, HardDrive, Smartphone } from 'lucide-react';
import type { AppSettings } from '../../types';
import { RECOMMENDED_GAS_CODE } from '../../services/googleSheetsService';
import { resetDatabaseWithSamples } from '../../services/db';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
  onResetData: () => void;
}

export const AVAILABLE_GEMINI_MODELS = [
  {
    group: 'Gemini 3.7 シリーズ (最新・最先端)',
    models: [
      { id: 'gemini-3.7-flash', name: 'Gemini 3.7 Flash (推奨・超高速マルチモーダル推論)' },
      { id: 'gemini-3.7-pro', name: 'Gemini 3.7 Pro (最高峰推論・詳細企業リサーチ)' },
      { id: 'gemini-3.7-flash-thinking', name: 'Gemini 3.7 Flash Thinking (思考プロセス付き)' }
    ]
  },
  {
    group: 'Gemini 3.x シリーズ',
    models: [
      { id: 'gemini-3.0-flash', name: 'Gemini 3.0 Flash (高速・高精度)' },
      { id: 'gemini-3.0-pro', name: 'Gemini 3.0 Pro' },
      { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash' }
    ]
  },
  {
    group: 'Gemini 2.x シリーズ (高パフォーマンス安定版)',
    models: [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
      { id: 'gemini-2.0-flash-lite', name: 'Gemini 2.0 Flash Lite (軽量・低レイテンシ)' },
      { id: 'gemini-2.0-pro-exp-02-05', name: 'Gemini 2.0 Pro Experimental' }
    ]
  },
  {
    group: 'Gemini 1.5 シリーズ (長期互換)',
    models: [
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' }
    ]
  }
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
  onResetData
}) => {
  const [form, setForm] = useState<AppSettings>({
    ...settings,
    saveImagesToDriveOnly: settings.saveImagesToDriveOnly ?? true,
    mobileNoLocalStorage: settings.mobileNoLocalStorage ?? true
  });
  const [showKey, setShowKey] = useState(false);
  const [copiedGas, setCopiedGas] = useState(false);
  const [isCustomModel, setIsCustomModel] = useState(() => {
    const allPresetIds = AVAILABLE_GEMINI_MODELS.flatMap(g => g.models.map(m => m.id));
    return !allPresetIds.includes(settings.geminiModel);
  });

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(form);
    onClose();
  };

  const copyGasCode = () => {
    navigator.clipboard.writeText(RECOMMENDED_GAS_CODE);
    setCopiedGas(true);
    setTimeout(() => setCopiedGas(false), 2000);
  };

  const handleReset = async () => {
    if (window.confirm('データベースを初期サンプルデータ（3件）にリセットしますか？')) {
      await resetDatabaseWithSamples();
      onResetData();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">アプリケーション設定</h2>
              <p className="text-xs text-slate-500">Gemini AI、Google Drive保存、モバイルセキュリティ設定</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* セキュリティ＆ストレージ保存方針セクション（最重要） */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              セキュリティ & Google Drive / クラウド保存設定
            </h3>

            <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.saveImagesToDriveOnly}
                  onChange={e => setForm({ ...form, saveImagesToDriveOnly: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 mt-0.5"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-emerald-700" />
                    名刺画像は端末に保存せず、全てGoogle Driveに保存する
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    画像バイナリをローカルには保持せず、GAS経由でGoogle Driveフォルダ（「名刺管理アプリ_名刺画像」）へ自動保存し、直リンクURLのみを紐付けます。
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer pt-1 border-t border-emerald-200/60">
                <input
                  type="checkbox"
                  checked={form.mobileNoLocalStorage}
                  onChange={e => setForm({ ...form, mobileNoLocalStorage: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 mt-0.5"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
                    スマホ利用時は一切ローカル（端末内）にデータを保存しない（セキュアモード）
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    スマホ紛失時の情報漏洩を防ぐため、端末内ストレージへの名刺データ保存を完全無効化し、Googleスプレッドシート・Driveと直接クラウド同期します。
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Gemini API 設定セクション */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                Gemini API 設定 (OCR & 営業支援)
              </h3>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1 font-medium"
              >
                APIキーを取得 <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Google Gemini API Key
                </label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={form.geminiApiKey}
                    onChange={e => setForm({ ...form, geminiApiKey: e.target.value })}
                    placeholder="AIzaSy..."
                    className="w-full text-sm font-mono px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg pr-20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700 bg-slate-100 rounded"
                  >
                    {showKey ? '隠す' : '表示'}
                  </button>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                    使用AIモデル (Gemini 3.7 / 3.x / 2.x)
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomModel(!isCustomModel)}
                    className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold"
                  >
                    {isCustomModel ? 'プリセット一覧から選ぶ' : 'モデルIDを直接入力'}
                  </button>
                </div>

                {isCustomModel ? (
                  <div>
                    <input
                      type="text"
                      value={form.geminiModel}
                      onChange={e => setForm({ ...form, geminiModel: e.target.value.trim() })}
                      placeholder="例: gemini-3.7-flash"
                      className="w-full text-xs font-mono px-3.5 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                ) : (
                  <select
                    value={form.geminiModel}
                    onChange={e => setForm({ ...form, geminiModel: e.target.value })}
                    className="w-full text-xs sm:text-sm px-3 py-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800"
                  >
                    {AVAILABLE_GEMINI_MODELS.map(grp => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.models.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                )}

                <div className="flex items-center pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.useMockOcrIfNoKey}
                      onChange={e => setForm({ ...form, useMockOcrIfNoKey: e.target.checked })}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <span className="text-xs text-slate-700 font-medium">
                      APIキー未設定時はデモ解析モードを使用
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Googleスプレッドシート連携セクション */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Sheet className="w-4 h-4 text-emerald-600" />
              Google スプレッドシート & Google Drive 連携 (GAS Webhook)
            </h3>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Google Apps Script Webhook URL
                </label>
                <input
                  type="url"
                  value={form.gasWebhookUrl || ''}
                  onChange={e => setForm({ ...form, gasWebhookUrl: e.target.value })}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full text-xs font-mono px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  GASのウェブアプリURLを設定すると、名刺画像はGoogle Driveへ自動アップロードされ、データはスプレッドシートへリアルタイム追記されます。
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.autoSyncGoogleSheets}
                    onChange={e => setForm({ ...form, autoSyncGoogleSheets: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span className="text-xs text-slate-700 font-medium">
                    名刺登録時にスプレッドシートへ自動送信する
                  </span>
                </label>

                <button
                  type="button"
                  onClick={copyGasCode}
                  className="text-xs px-2.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 flex items-center gap-1.5 font-medium transition-colors"
                >
                  {copiedGas ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copiedGas ? 'コードをコピー完了' : 'GAS用スクリプトをコピー'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* データベースリセット */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Database className="w-4 h-4 text-slate-600" />
              ローカルデータ管理
            </h3>
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-700">サンプルデータへの初期化</p>
                <p className="text-[11px] text-slate-500">データをリセットしてサンプル3件を再投入します。</p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                リセット
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
          >
            キャンセル
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
          >
            設定を保存
          </button>
        </div>
      </div>
    </div>
  );
};