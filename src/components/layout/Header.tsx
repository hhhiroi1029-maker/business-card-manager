import React from 'react';
import { CreditCard, Settings, FileSpreadsheet, Plus, Camera, Sparkles, Sheet, ShieldCheck, RefreshCw } from 'lucide-react';
import type { AppSettings } from '../../types';

interface HeaderProps {
  totalCardsCount: number;
  settings: AppSettings;
  isMobile?: boolean;
  isCloudSyncing?: boolean;
  onRefreshCloud?: () => void;
  onOpenSettings: () => void;
  onOpenExportImport: () => void;
  onOpenScanner: () => void;
  onOpenManualCreate: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  totalCardsCount,
  settings,
  isMobile,
  isCloudSyncing,
  onRefreshCloud,
  onOpenSettings,
  onOpenExportImport,
  onOpenScanner,
  onOpenManualCreate
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* ロゴ・タイトル */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-500 text-white rounded-xl shadow-md shadow-indigo-100 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 leading-tight">
                名刺管理 & 営業支援 AI
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <Sparkles className="w-3 h-3 text-indigo-500" />
                Gemini 3.7
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Google Drive & スプレッドシート連携 / クラウド保存 ({totalCardsCount}件)
            </p>
          </div>
        </div>

        {/* アクションボタングループ */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* モバイル時：セキュア端末保存なしバッジ */}
          {isMobile && (
            <div className="flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-800 rounded-lg text-[10px] font-bold border border-emerald-200" title="端末にデータを保存しないセキュア運用中">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>端末保存なし</span>
            </div>
          )}

          {/* スプレッドシート連携状態 & 更新ボタン */}
          {settings.gasWebhookUrl && (
            <button
              onClick={onRefreshCloud}
              disabled={isCloudSyncing}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold border border-emerald-200 transition-colors"
              title="Googleスプレッドシートから最新データを再取得"
            >
              <Sheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isCloudSyncing ? '同期中...' : 'クラウド同期'}</span>
              <RefreshCw className={`w-3 h-3 ${isCloudSyncing ? 'animate-spin' : ''}`} />
            </button>
          )}

          {/* CSV / 連携ボタン */}
          <button
            onClick={onOpenExportImport}
            className="p-2 sm:px-3 sm:py-2 text-slate-700 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/80 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="CSVエクスポート / インポート / スプレッドシート同期"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden md:inline">データ入出力</span>
          </button>

          {/* 設定ボタン */}
          <button
            onClick={onOpenSettings}
            className="p-2 sm:px-3 sm:py-2 text-slate-700 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/80 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="APIキー・スプレッドシート・セキュリティ設定"
          >
            <Settings className="w-4 h-4 text-slate-600" />
            <span className="hidden md:inline">設定</span>
          </button>

          {/* 手動登録ボタン (PC向け) */}
          <button
            onClick={onOpenManualCreate}
            className="hidden sm:flex p-2 sm:px-3 sm:py-2 text-slate-700 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/80 rounded-xl text-xs font-semibold items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>手動登録</span>
          </button>

          {/* スキャン/撮影ボタン (メインCTA) */}
          <button
            onClick={onOpenScanner}
            className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm shadow-indigo-200 hover:shadow transition-all"
          >
            <Camera className="w-4 h-4" />
            <span>名刺を取り込む</span>
          </button>
        </div>
      </div>
    </header>
  );
};