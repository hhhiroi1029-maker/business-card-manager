import React from 'react';
import { CreditCard, Settings, Download, Plus, Camera, Sparkles, Cloud, CloudOff, RefreshCw } from 'lucide-react';
import type { AppSettings } from '../../types';

interface HeaderProps {
  totalCardsCount: number;
  settings: AppSettings;
  isMobile: boolean;
  isCloudSyncing: boolean;
  onRefreshCloud: () => void;
  onOpenSettings: () => void;
  onOpenExportImport: () => void;
  onOpenScanner: () => void;
  onOpenManualCreate: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  totalCardsCount,
  settings,
  isCloudSyncing,
  onRefreshCloud,
  onOpenSettings,
  onOpenExportImport,
  onOpenScanner,
  onOpenManualCreate
}) => {
  const isDriveConnected = Boolean(settings.gasWebhookUrl && settings.gasWebhookUrl.trim());

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-800">
                名刺管理 ＆ 営業支援 AI
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-xs">
                v2.5 (完全クラウド直結)
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                <Sparkles className="w-3 h-3 text-indigo-500" />
                {settings.geminiModel || 'Gemini 3.7'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{totalCardsCount}件登録中</span>
              <span className="text-slate-300">•</span>
              <button
                onClick={onOpenSettings}
                className="flex items-center gap-1 hover:underline focus:outline-none"
              >
                {isDriveConnected ? (
                  <span className="flex items-center gap-1 text-emerald-600 font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <Cloud className="w-3.5 h-3.5" /> Google Drive連携中
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-slate-400 hover:text-indigo-600 font-medium">
                    <CloudOff className="w-3.5 h-3.5" /> Drive未連携（設定から接続）
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isDriveConnected && (
            <button
              onClick={onRefreshCloud}
              disabled={isCloudSyncing}
              className="p-2 sm:px-3 sm:py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50"
              title="Google Drive / スプレッドシートから最新データを同期"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin text-emerald-600' : ''}`} />
              <span className="hidden sm:inline">クラウド同期</span>
            </button>
          )}

          <button
            onClick={onOpenExportImport}
            className="p-2 sm:px-3 sm:py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-xl flex items-center gap-1.5 transition-colors"
            title="CSV / JSON エクスポート・インポート"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">データ入出力</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="p-2 sm:px-3 sm:py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-xl flex items-center gap-1.5 transition-colors"
            title="アプリ設定"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">設定</span>
          </button>

          <button
            onClick={onOpenManualCreate}
            className="hidden md:flex px-3 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl items-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4 text-slate-500" />
            <span>手動登録</span>
          </button>

          <button
            onClick={onOpenScanner}
            className="px-3.5 py-2 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-xl flex items-center gap-1.5 shadow-sm shadow-indigo-200 transition-colors"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden xs:inline">名刺を取り込む</span>
          </button>
        </div>
      </div>
    </header>
  );
};