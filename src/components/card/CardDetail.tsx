import React, { useState } from 'react';
import {
  Building2, Phone, Printer, Mail, Globe, MapPin, Edit2, Trash2,
  ExternalLink, Sparkles, AlertCircle, Maximize2, X, Search, ArrowLeft
} from 'lucide-react';
import type { BusinessCard, AiResearch, AppSettings } from '../../types';
import { SalesResearchPanel } from '../research/SalesResearchPanel';
import { generateOutlookWebUrl } from '../../utils/formatters';
import { OutlookSearchModal } from '../common/OutlookSearchModal';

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
  onBackMobile,
  onResearchAdded,
  onDeleteResearch,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'research'>('info');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isOutlookSearchOpen, setIsOutlookSearchOpen] = useState(false);
  const [imageCandidateIdx, setImageCandidateIdx] = useState(0);
  const [imageHasError, setImageHasError] = useState(false);

  // カードが切り替わったら画像状態をリセット
  React.useEffect(() => {
    setImageCandidateIdx(0);
    setImageHasError(false);
  }, [card?.card_id, card?.image_url]);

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

  const extractDriveFileId = (url?: string | null): string | null => {
    if (!url) return null;
    const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
                  url.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
                  url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    return match && match[1] ? match[1] : null;
  };

  const getDriveImageCandidates = (url?: string | null): string[] => {
    if (!url) return [];
    if (url.startsWith('data:image') || url.startsWith('blob:')) {
      return [url];
    }
    const fileId = extractDriveFileId(url);
    if (!fileId) return [url];
    return [
      `https://lh3.googleusercontent.com/d/${fileId}`,
      `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`,
      `https://drive.google.com/uc?export=view&id=${fileId}`,
      url
    ];
  };

  const fileId = extractDriveFileId(card.image_url);
  const candidates = getDriveImageCandidates(card.image_url);
  const currentImageSrc = candidates[imageCandidateIdx] || card.image_url || '';
  const rawDriveUrl = fileId ? `https://drive.google.com/file/d/${fileId}/view` : card.image_url;

  const handleImageError = () => {
    if (imageCandidateIdx < candidates.length - 1) {
      setImageCandidateIdx(prev => prev + 1);
    } else {
      setImageHasError(true);
    }
  };

  return (
    <div className="h-full min-h-0 flex flex-col bg-slate-100 overflow-hidden">
      {/* 詳細ヘッダー */}
      <div className="p-3 sm:p-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-xs">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* スマホ用 戻るボタン */}
          <button
            type="button"
            onClick={onBackMobile}
            className="sm:hidden p-2 -ml-1 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-colors shrink-0 flex items-center gap-0.5"
            aria-label="名刺一覧に戻る"
          >
            <ArrowLeft className="w-5 h-5 text-indigo-600" />
            <span className="text-xs font-bold text-indigo-600">一覧</span>
          </button>

          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-black text-base sm:text-lg shrink-0">
            {card.company_name ? card.company_name.charAt(0) : '名'}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                {card.company_name}
              </h2>
              {card.ocr_status === 'NEEDS_REVIEW' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1 shrink-0">
                  <AlertCircle className="w-3 h-3" /> 要確認
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-medium">
              ID: <span className="font-mono">{card.card_id}</span>
            </p>
          </div>
        </div>

        {/* アクションボタン */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {card.email && (
            <button
              onClick={() => setIsOutlookSearchOpen(true)}
              className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors shadow-xs"
              title="Outlook Web でメール検索"
            >
              <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600" />
              <span className="hidden md:inline">メール検索</span>
            </button>
          )}

          <button
            onClick={() => onEdit(card)}
            className="p-1.5 sm:p-2 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-colors"
            title="編集"
          >
            <Edit2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 sm:p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
            title="削除"
          >
            <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* タブ切り替え */}
      <div className="flex items-center gap-4 px-4 sm:px-6 bg-white border-b border-slate-200 shrink-0">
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
      <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 pb-32 sm:pb-8">
        {activeTab === 'info' ? (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* 名刺カードヘッダー＆画像プレビュー */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-5 items-start">
              {/* 名刺画像エリア */}
              <div className="w-full sm:w-56 aspect-[16/10] sm:aspect-[1.58/1] bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shrink-0 relative group shadow-inner flex items-center justify-center">
                {card.image_url ? (
                  imageHasError ? (
                    <div className="text-center p-3 flex flex-col items-center justify-center gap-1.5 w-full h-full bg-slate-50">
                      <AlertCircle className="w-5 h-5 text-amber-500" />
                      <span className="text-[10px] text-slate-600 font-bold">画像を直接読み込めません</span>
                      {rawDriveUrl && (
                        <a
                          href={rawDriveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-xs transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" /> Driveで原本を開く
                        </a>
                      )}
                    </div>
                  ) : (
                    <>
                      <img
                        src={currentImageSrc}
                        alt={card.company_name}
                        onError={handleImageError}
                        className="w-full h-full object-cover cursor-pointer hover:opacity-95 transition-opacity"
                        onClick={() => setIsImageModalOpen(true)}
                      />
                      <div className="absolute bottom-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {rawDriveUrl && (
                          <a
                            href={rawDriveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="p-1.5 bg-slate-900/70 hover:bg-slate-900 text-white rounded-lg flex items-center gap-1 text-[10px]"
                            title="Google Driveで原本を開く"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          onClick={() => setIsImageModalOpen(true)}
                          className="p-1.5 bg-slate-900/70 hover:bg-slate-900 text-white rounded-lg flex items-center gap-1 text-[10px]"
                        >
                          <Maximize2 className="w-3 h-3" /> 拡大
                        </button>
                      </div>
                    </>
                  )
                ) : (
                  <div className="text-center p-4">
                    <Building2 className="w-8 h-8 mx-auto text-slate-300 mb-1" />
                    <span className="text-[11px] text-slate-400 font-medium">画像なし</span>
                  </div>
                )}
              </div>

              {/* 会社・氏名・役職情報 */}
              <div className="flex-1 min-w-0 space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                    {card.company_kana || '会社名'}
                  </span>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                    {card.company_name}
                  </h3>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 block">
                    {card.full_name_kana || '氏名'}
                  </span>
                  <div className="flex items-baseline gap-3">
                    <span className="text-base sm:text-lg font-black text-slate-900">
                      {card.full_name}
                    </span>
                    {(card.department || card.position) && (
                      <span className="text-xs font-semibold text-slate-600">
                        {[card.department, card.position].filter(Boolean).join(' ')}
                      </span>
                    )}
                  </div>
                </div>

                {card.memo && (
                  <div className="p-3 bg-amber-50/60 border border-amber-100 rounded-xl text-xs text-amber-900 leading-relaxed">
                    <span className="font-bold block text-[10px] text-amber-700 uppercase mb-0.5">社内メモ:</span>
                    {card.memo}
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
                  <Phone className="w-4 h-4 text-emerald-600" /> 電話番号 / 内線 / FAX
                </span>
                <div className="space-y-1.5 pl-5 text-xs sm:text-sm">
                  {card.tel_company && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs">代表TEL:</span>
                      <div className="flex items-center gap-2">
                        <a href={`tel:${card.tel_company}`} className="font-mono font-bold text-slate-800 hover:text-indigo-600">
                          {card.tel_company}
                        </a>
                        {card.tel_extension && (
                          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                            内線: {card.tel_extension}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  {!card.tel_company && card.tel_extension && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs">内線番号:</span>
                      <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 text-xs">
                        内線 {card.tel_extension}
                      </span>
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

              {/* メール & Webサイト & Outlook検索 */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-violet-600" /> メール / Webサイト
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsOutlookSearchOpen(true)}
                    className="self-start sm:self-auto px-2.5 py-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg flex items-center gap-1 transition-colors border border-indigo-200 shadow-xs"
                    title="この顧客とのOutlookメールをAI検索"
                  >
                    <Search className="w-3 h-3" /> OutlookメールAI検索
                  </button>
                </div>

                <div className="space-y-2 text-xs sm:text-sm">
                  {card.email ? (
                    <div className="p-2.5 bg-slate-50/80 rounded-xl border border-slate-100 space-y-1">
                      <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider">Mail (Outlook連携):</span>
                      <a
                        href={generateOutlookWebUrl(card.email, `【ご挨拶】${card.company_name} ${card.full_name}様`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-start gap-1.5 break-all text-xs sm:text-sm leading-snug"
                        title="Web版 Outlook で新規メール作成を開く"
                      >
                        <span className="flex-1">{card.email}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-indigo-400 mt-0.5" />
                      </a>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 pl-2">メール未登録</span>
                  )}
                  {card.website_url && (
                    <div className="p-2.5 bg-slate-50/80 rounded-xl border border-slate-100 space-y-1">
                      <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider flex items-center gap-1">
                        <Globe className="w-3 h-3 text-slate-400" /> Webサイト:
                      </span>
                      <a
                        href={card.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-slate-700 hover:text-indigo-600 flex items-start gap-1.5 break-all text-xs sm:text-sm leading-snug"
                      >
                        <span className="flex-1">{card.website_url.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5" />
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
      {isImageModalOpen && card.image_url && !imageHasError && (
        <div
          onClick={() => setIsImageModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in cursor-zoom-out"
        >
          <div className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center">
            <img
              src={currentImageSrc}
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

      {/* Outlook メール AI 検索モーダル */}
      <OutlookSearchModal
        isOpen={isOutlookSearchOpen}
        onClose={() => setIsOutlookSearchOpen(false)}
        card={card}
        settings={settings}
        onShowToast={onShowToast}
      />
    </div>
  );
};