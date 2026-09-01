import React from 'react';
import { Building2, Phone, Mail, Printer, AlertCircle } from 'lucide-react';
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
      className={`p-3.5 rounded-xl border transition-all cursor-pointer text-left relative ${
        isSelected
          ? 'bg-indigo-50/80 border-indigo-500 shadow-sm ring-1 ring-indigo-400/50'
          : 'bg-white hover:bg-slate-50/80 border-slate-200/80 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <h4 className="text-xs sm:text-sm font-bold text-slate-800 truncate leading-snug">
            {card.company_name}
          </h4>
        </div>
        {card.ocr_status === 'NEEDS_REVIEW' && (
          <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-0.5">
            <AlertCircle className="w-3 h-3" /> 要確認
          </span>
        )}
      </div>

      <div className="pl-5 space-y-1">
        {(card.department || card.position) && (
          <p className="text-[11px] text-slate-500 truncate leading-tight">
            {[card.department, card.position].filter(Boolean).join(' ')}
          </p>
        )}

        <div className="flex items-baseline gap-2">
          <span className="text-xs sm:text-sm font-black text-slate-900">{card.full_name}</span>
          {card.full_name_kana && (
            <span className="text-[10px] text-slate-400 truncate">({card.full_name_kana})</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-500 pt-1">
          {(card.tel_company || card.tel_direct || card.tel_extension) && (
            <span className="flex items-center gap-1 font-mono">
              <Phone className="w-2.5 h-2.5 text-slate-400" />
              {card.tel_direct || card.tel_company || `内線: ${card.tel_extension}`}
              {card.tel_company && card.tel_extension && (
                <span className="text-slate-400 font-normal"> (内線:{card.tel_extension})</span>
              )}
            </span>
          )}
          {card.fax && (
            <span className="flex items-center gap-1 font-mono">
              <Printer className="w-2.5 h-2.5 text-slate-400" />
              FAX: {card.fax}
            </span>
          )}
          {card.email && (
            <span className="flex items-center gap-1 truncate max-w-[180px]">
              <Mail className="w-2.5 h-2.5 text-slate-400" />
              {card.email}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};