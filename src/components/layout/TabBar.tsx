import React from 'react';
import { CreditCard, Camera, Settings, FileSpreadsheet, Plus } from 'lucide-react';

interface TabBarProps {
  onBackToCardList: () => void;
  onOpenScanner: () => void;
  onOpenSettings: () => void;
  onOpenExportImport: () => void;
  onOpenManualCreate: () => void;
}

export const TabBar: React.FC<TabBarProps> = ({
  onBackToCardList,
  onOpenScanner,
  onOpenSettings,
  onOpenExportImport,
  onOpenManualCreate
}) => {
  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2 flex items-center justify-around shadow-lg">
      <button
        onClick={onBackToCardList}
        className="flex flex-col items-center justify-center text-indigo-600 hover:text-indigo-800 active:scale-95 transition-transform w-14 py-1"
        aria-label="名刺一覧を表示"
      >
        <CreditCard className="w-5 h-5" />
        <span className="text-[10px] font-bold mt-0.5">一覧</span>
      </button>

      <button
        onClick={onOpenManualCreate}
        className="flex flex-col items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-transform w-14 py-1"
      >
        <Plus className="w-5 h-5" />
        <span className="text-[10px] font-medium mt-0.5">手動追加</span>
      </button>

      {/* 中央の目立つFABボタン（カメラ撮影） */}
      <div className="relative -top-5">
        <button
          onClick={onOpenScanner}
          className="w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-300 active:scale-95 transition-transform"
          aria-label="名刺を撮影・アップロード"
        >
          <Camera className="w-7 h-7" />
        </button>
      </div>

      <button
        onClick={onOpenExportImport}
        className="flex flex-col items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-transform w-14 py-1"
      >
        <FileSpreadsheet className="w-5 h-5" />
        <span className="text-[10px] font-medium mt-0.5">入出力</span>
      </button>

      <button
        onClick={onOpenSettings}
        className="flex flex-col items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-transform w-14 py-1"
      >
        <Settings className="w-5 h-5" />
        <span className="text-[10px] font-medium mt-0.5">設定</span>
      </button>
    </nav>
  );
};