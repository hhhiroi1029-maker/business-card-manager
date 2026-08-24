import React, { useState } from 'react';
import {
  Building2, Phone, Printer, Mail, Globe, MapPin, Edit2, Trash2,
  ExternalLink, Sparkles, AlertCircle, Maximize2, X, Cloud
} from 'lucide-react';
import type { BusinessCard, AiResearch, AppSettings } from '../../types';
import { SalesResearchPanel } from '../research/SalesResearchPanel';

interface CardDetailProps {
  card: BusinessCard | null;
  researches: AiResearch[];
  settings: AppSettings;
  onEdit: (card: BusinessCard) => void;
  onDelete: (cardId: string) => void;
  onBackMobile: () => void;
  onResearchAdded: (research: AiResearch) => void;
  onDeleteResearch: (researchId: string) => void;
  onShowToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const CardDetail: React.FC<CardDetailProps> = ({
  card,
  researches,
  settings,
  onEdit,
  onDelete,
  onResearchAdded,
  onDeleteResearch,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'research'>('info');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);

  if (!card) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center bg-slate-50">
        <Building2 className="w-16 h-16 stroke-[1.2] mb-3 text-slate-300" />
        <h3 className="text-sm font-bold text-slate-600">名刺が選択されていません</h3>
        <p className="text-xs text-slate-400 mt-1">
          左側の一覧から名刺を選択するか、新しい名刺を取り込んでください。
        </p>
      </div>
    );
  }

  const handleDelete = () => {
    if (window.confirm(`「${card.company_name} - ${card.full_name}」の名刺を削除しますか？`)) {
      onDelete(card.card_id);
    }
  };

  const getDirectImageUrl = (url?: string | null): string => {
    if (!url) return '';
    if (url.includes('drive.google.com/file/d/')) {
      const match = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
      if (match && match[1]) {
        return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w1200`;
      }
    }
    return url;
  };

  const displayImageUrl = getDirectImageUrl(card.image_url);

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* 詳細ヘッダー */}
      <div className="p-4 sm:p-5 bg-white border-b border-slate-200/80 flex items-center justify-between shrink-0 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
            {card.card_id}
          </span>
          {card.ocr_status === 'NEEDS_REVIEW' && (
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> 要確認
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onEdit(card)}
            className="px-3 py-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" /> 編集
          </button>
          <button
            onClick={handleDelete}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
            title="名刺を削除"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* タブ切り替え */}
      <div className="px-4 bg-white border-b border-slate-200 flex gap-6 shrink-0">
        <button
          onClick={() => setActiveTab('info')}
          className={`py-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'info'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" /> 名刺情報・連絡先
        </button>
        <button
          onClick={() => setActiveTab('research')}
          className={`py-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'research'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <span>営業支援AIリサーチ</span>
          {researches.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-100 text-indigo-700 font-bold">
              {researches.length}
            </span>
          )}
        </button>
      </div>

      {/* メインコンテンツ */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {activeTab === 'info' ? (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* 名刺カードヘッダー＆画像プレビュー */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-5 items-start">
              {/* 名刺画像エリア */}
              <div className="w-full sm:w-56 aspect-[16/10] sm:aspect-[1.58/1] bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shrink-0 relative group shadow-inner flex items-center justify-center">
                {displayImageUrl ? (
                  <>
                    <img
                      src={displayImageUrl}
                      alt={card.company_name}
                      className="w-full h-full object-cover cursor-pointer hover:opacity-95 transition-opacity"
                      onClick={() => setIsImageModalOpen(true)}
                    />
                    <button
                      onClick={() => setIsImageModalOpen(true)}
                      className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity gap-1 text-xs font-bold"
                    >
                      <Maximize2 className="w-4 h-4" /> 拡大表示
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                    <Building2 className="w-8 h-8 mb-1 opacity-40" />
                    <span className="text-[11px] font-medium">画像なし</span>
                  </div>
                )}
              </div>

              {/* 会社名・氏名情報 */}
              <div className="flex-1 min-w-0 space-y-2 w-full">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-snug break-words">
                    {card.company_name}
                  </h2>
                  {card.company_kana && (
                    <p className="text-xs text-slate-400 mt-0.5">{card.company_kana}</p>
                  )}
                </div>

                <div className="pt-1">
                  {(card.department || card.position) && (
                    <p className="text-xs sm:text-sm font-semibold text-slate-600 break-words">
                      {[card.department, card.position].filter(Boolean).join(' ')}
                    </p>
                  )}
                  <div className="flex items-baseline gap-2 mt-1">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900">
                      {card.full_name}
                    </h3>
                    {card.full_name_kana && (
                      <span className="text-xs text-slate-400 font-medium">
                        ({card.full_name_kana})
                      </span>
                    )}
                  </div>
                </div>

                {card.image_url?.includes('drive.google.com') && (
                  <div className="pt-1">
                    <a
                      href={card.image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      <Cloud className="w-3.5 h-3.5" /> Google Driveで元画像を開く
                      <ExternalLink className="w-3 h-3 ml-0.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* 連絡先・詳細情報グリッド */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 住所 */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-1.5 md:col-span-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-indigo-600" /> 所在地 / 住所
                  </span>
                  {card.map_url && (
                    <a
                      href={card.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:underline flex items-center gap-1 text-[11px]"
                    >
                      Google Maps で開く <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-800 break-words pl-5">
                  {card.postal_code && <span className="font-mono mr-2">〒{card.postal_code}</span>}
                  {card.address || '未登録'}
                </p>
              </div>

              {/* 電話番号・FAX */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-emerald-600" /> 電話番号 / FAX
                </span>
                <div className="space-y-1 pl-5 text-xs sm:text-sm">
                  {card.tel_company && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs">代表TEL:</span>
                      <a href={`tel:${card.tel_company}`} className="font-mono font-bold text-slate-800 hover:text-indigo-600">
                        {card.tel_company}
                      </a>
                    </div>
                  )}
                  {card.tel_direct && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs">直通/携帯:</span>
                      <a href={`tel:${card.tel_direct}`} className="font-mono font-bold text-indigo-600 hover:underline">
                        {card.tel_direct}
                      </a>
                    </div>
                  )}
                  {card.fax && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1">
                        <Printer className="w-3 h-3 text-slate-400" /> FAX:
                      </span>
                      <span className="font-mono font-bold text-slate-800">{card.fax}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* メール & Webサイト */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-violet-600" /> メール / Webサイト
                </span>
                <div className="space-y-1.5 pl-5 text-xs sm:text-sm">
                  {card.email ? (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs">Mail:</span>
                      <a href={`mailto:${card.email}`} className="font-bold text-indigo-600 hover:underline truncate max-w-[200px]">
                        {card.email}
                      </a>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">メール未登録</span>
                  )}
                  {card.website_url && (
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      <span className="text-slate-500 text-xs flex items-center gap-1">
                        <Globe className="w-3 h-3 text-slate-400" /> Web:
                      </span>
                      <a href={card.website_url} target="_blank" rel="noopener noreferrer" className="font-bold text-slate-700 hover:text-indigo-600 flex items-center gap-1 truncate max-w-[200px] text-xs">
                        {card.website_url.replace(/^https?:\/\//, '')}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto">
            <SalesResearchPanel
              card={card}
              researches={researches}
              settings={settings}
              onResearchAdded={onResearchAdded}
              onDeleteResearch={onDeleteResearch}
              onShowToast={onShowToast}
            />
          </div>
        )}
      </div>

      {/* 画像拡大モーダル */}
      {isImageModalOpen && displayImageUrl && (
        <div
          onClick={() => setIsImageModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in cursor-zoom-out"
        >
          <div className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center">
            <img
              src={displayImageUrl}
              alt={card.company_name}
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-white/20"
            />
            <button
              onClick={() => setIsImageModalOpen(false)}
              className="absolute top-4 right-4 p-2 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};