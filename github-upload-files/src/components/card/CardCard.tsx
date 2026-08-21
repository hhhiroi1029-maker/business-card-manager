import React from 'react';
import { Building2, User, MapPin, AlertCircle, Calendar } from 'lucide-react';
import type { BusinessCard } from '../../types';

interface CardCardProps {
  card: BusinessCard;
  isSelected: boolean;
  onSelect: (card: BusinessCard) => void;
}

export const CardCard: React.FC<CardCardProps> = ({ card, isSelected, onSelect }) => {
  return (
    <div
      onClick={() => onSelect(card)}
      className={`p-4 rounded-xl border transition-all cursor-pointer text-left bg-white relative ${
        isSelected
          ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-md bg-indigo-50/20'
          : 'border-slate-200/80 hover:border-indigo-300 hover:shadow-xs'
      }`}
    >
      {/* 上部：会社名・OCRステータス */}
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
          <h3 className="text-sm font-bold text-slate-900 truncate">
            {card.company_name}
          </h3>
        </div>

        {card.ocr_status === 'NEEDS_REVIEW' && (
          <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-0.5">
            <AlertCircle className="w-3 h-3" /> 要確認
          </span>
        )}
        {card.ocr_status === 'COMPLETED' && (
          <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            完了
          </span>
        )}
      </div>

      {/* 氏名・役職 */}
      <div className="flex items-baseline gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-sm font-bold text-slate-800">{card.full_name}</span>
        </div>
        {(card.position || card.department) && (
          <span className="text-xs text-slate-500 truncate">
            {[card.department, card.position].filter(Boolean).join(' ')}
          </span>
        )}
      </div>

      {/* 住所抜粋 */}
      {card.address && (
        <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate mb-2">
          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
          <span className="truncate">{card.address}</span>
        </div>
      )}

      {/* 下部メタ情報 */}
      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100">
        <span className="font-mono text-slate-400">{card.card_id}</span>
        <div className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          <span>{card.created_at ? card.created_at.slice(0, 10) : ''}</span>
        </div>
      </div>
    </div>
  );
};