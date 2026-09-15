import React, { useState, useMemo } from 'react';
import { Search, ArrowUpDown, CreditCard, AlertCircle } from 'lucide-react';
import type { BusinessCard, CardFilterOptions } from '../../types';
import { CardCard } from './CardCard';

interface CardListProps {
  cards: BusinessCard[];
  selectedCard: BusinessCard | null;
  onSelectCard: (card: BusinessCard) => void;
  onOpenScanner: () => void;
  onOpenManualCreate: () => void;
}

export const CardList: React.FC<CardListProps> = ({
  cards,
  selectedCard,
  onSelectCard,
  onOpenScanner,
  onOpenManualCreate
}) => {
  const [filter, setFilter] = useState<CardFilterOptions>({
    searchQuery: '',
    ocrStatus: 'ALL',
    sortBy: 'created_at_desc'
  });

  const filteredCards = useMemo(() => {
    return cards
      .filter(card => {
        if (filter.ocrStatus !== 'ALL' && card.ocr_status !== filter.ocrStatus) {
          return false;
        }
        if (filter.searchQuery.trim()) {
          const q = filter.searchQuery.toLowerCase();
          const matchCompany = card.company_name?.toLowerCase().includes(q);
          const matchName = card.full_name?.toLowerCase().includes(q);
          const matchKana = card.full_name_kana?.toLowerCase().includes(q) || card.company_kana?.toLowerCase().includes(q);
          const matchPos = card.position?.toLowerCase().includes(q) || card.department?.toLowerCase().includes(q);
          const matchAddr = card.address?.toLowerCase().includes(q);
          const matchMemo = card.memo?.toLowerCase().includes(q);
          if (!matchCompany && !matchName && !matchKana && !matchPos && !matchAddr && !matchMemo) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (filter.sortBy === 'created_at_desc') {
          return (b.created_at || '').localeCompare(a.created_at || '');
        }
        if (filter.sortBy === 'created_at_asc') {
          return (a.created_at || '').localeCompare(b.created_at || '');
        }
        if (filter.sortBy === 'company_name_asc') {
          return (a.company_name || '').localeCompare(b.company_name || '', 'ja');
        }
        if (filter.sortBy === 'full_name_asc') {
          return (a.full_name || '').localeCompare(b.full_name || '', 'ja');
        }
        return 0;
      });
  }, [cards, filter]);

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-50 border-r border-slate-200 overflow-hidden">
      <div className="p-4 bg-white border-b border-slate-200/80 space-y-3 shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter.searchQuery}
            onChange={e => setFilter({ ...filter, searchQuery: e.target.value })}
            placeholder="会社名・氏名・住所・役職で検索..."
            className="w-full text-xs sm:text-sm pl-9 pr-4 py-2 bg-slate-100/80 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-indigo-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setFilter({ ...filter, ocrStatus: 'ALL' })}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                filter.ocrStatus === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              全て ({cards.length})
            </button>
            <button
              onClick={() => setFilter({ ...filter, ocrStatus: 'NEEDS_REVIEW' })}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                filter.ocrStatus === 'NEEDS_REVIEW'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              <AlertCircle className="w-3 h-3" />
              要確認 ({cards.filter(c => c.ocr_status === 'NEEDS_REVIEW').length})
            </button>
          </div>

          <div className="flex items-center gap-1 text-slate-500">
            <ArrowUpDown className="w-3.5 h-3.5" />
            <select
              value={filter.sortBy}
              onChange={e => setFilter({ ...filter, sortBy: e.target.value as any })}
              className="text-xs bg-transparent border-0 font-medium text-slate-700 focus:ring-0 cursor-pointer"
            >
              <option value="created_at_desc">登録日 (新しい順)</option>
              <option value="created_at_asc">登録日 (古い順)</option>
              <option value="company_name_asc">会社名 (昇順)</option>
              <option value="full_name_asc">氏名 (昇順)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-3">
        {filteredCards.length > 0 ? (
          filteredCards.map(card => (
            <CardCard
              key={card.card_id}
              card={card}
              isSelected={selectedCard?.card_id === card.card_id}
              onSelect={onSelectCard}
            />
          ))
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <CreditCard className="w-12 h-12 text-slate-300 mb-3 stroke-[1.5]" />
            <p className="text-sm font-semibold text-slate-600">該当する名刺がありません</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              検索条件を変更するか、新しく名刺をスキャンして登録してください。
            </p>
            <div className="flex gap-2 mt-4">
              <button
                onClick={onOpenScanner}
                className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold shadow-xs"
              >
                名刺をスキャン
              </button>
              <button
                onClick={onOpenManualCreate}
                className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
              >
                手動登録
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};