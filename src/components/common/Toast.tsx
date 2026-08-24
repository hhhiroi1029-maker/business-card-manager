import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X, Copy, Check } from 'lucide-react';
import type { ToastMessage } from '../../types';

interface ToastProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

export const ToastItem: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(toast.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const config = {
    success: {
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
      bg: 'bg-emerald-50/95 border-emerald-300 text-emerald-950',
      progress: 'bg-emerald-500'
    },
    error: {
      icon: <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />,
      bg: 'bg-rose-50/95 border-rose-300 text-rose-950 shadow-lg shadow-rose-100',
      progress: 'bg-rose-600'
    },
    warning: {
      icon: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
      bg: 'bg-amber-50/95 border-amber-300 text-amber-950',
      progress: 'bg-amber-500'
    },
    info: {
      icon: <Info className="w-5 h-5 text-indigo-500 shrink-0" />,
      bg: 'bg-indigo-50/95 border-indigo-300 text-indigo-950',
      progress: 'bg-indigo-500'
    }
  }[toast.type];

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-2xl border shadow-md backdrop-blur-sm transition-all animate-slide-in-bottom max-w-md w-full ${config.bg}`}
    >
      <div className="mt-0.5">{config.icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs sm:text-sm font-bold leading-relaxed break-words select-text">
          {toast.text}
        </p>
      </div>

      <div className="flex items-center gap-1 shrink-0 -mr-1 -mt-1">
        {toast.type === 'error' && (
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-rose-100/60 rounded-lg transition-colors"
            title="エラー内容をコピー"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-black/5 rounded-lg transition-colors"
          title="閉じる"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2 pointer-events-auto">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};