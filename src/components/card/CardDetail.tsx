import React, { useState } from 'react';
import {
  Building2,
  MapPin,
  Phone,
  Printer,
  Mail,
  Globe,
  ExternalLink,
  Edit,
  Trash2,
  Sheet,
  AlertCircle,
  FileText,
  Sparkles,
  ArrowLeft
} from 'lucide-react';
import type { BusinessCard, AiResearch, AppSettings } from '../../types';
import { SalesResearchPanel } from '../research/SalesResearchPanel';
import { formatDisplayDateTime } from '../../utils/formatters';
import { syncCardToGoogleSheets } from '../../services/googleSheetsService';

interface CardDetailProps {
  card: BusinessCard | null;
  researches: AiResearch[];
  settings: AppSettings;
  onEdit: (card: BusinessCard) => void;
  onDelete: (cardId: string) => void;
  onBackMobile?: () => void;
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
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);

  if (!card) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 bg-white">
        <Building2 className="w-16 h-16 text-slate-200 mb-3 stroke-[1.2]" />
        <h3 className="text-base font-bold text-slate-700">名刺を選択してください</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          左側の一覧から名刺を選択すると、詳細情報の閲覧・編集、Google Maps連携、営業リサーチAIプロンプトの生成が行えます。
        </p>
      </div>
    );
  }

  const handleSyncToGoogleSheets = async () => {
    if (!settings.gasWebhookUrl) {
      onShowToast('設定画面でGoogle Apps Script Webhook URLを設定してください', 'warning');
      return;
    }

    setIsSyncingSheet(true);
    try {
      await syncCardToGoogleSheets(settings.gasWebhookUrl, card);
      onShowToast('スプレッドシートへ送信しました', 'success');
    } catch (err: any) {
      onShowToast(`送信エラー: ${err.message}`, 'error');
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleDelete = () => {
    if (window.confirm(`「${card.company_name} - ${card.full_name}」の名刺データを削除しますか？`)) {
      onDelete(card.card_id);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-y-auto">
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 py-3.5 border-b border-slate-200 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          {onBackMobile && (
            <button
              onClick={onBackMobile}
              className="md:hidden p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
            {card.card_id}
          </span>
          {card.ocr_status === 'NEEDS_REVIEW' && (
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> 要確認
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {settings.gasWebhookUrl && (
            <button
              onClick={handleSyncToGoogleSheets}
              disabled={isSyncingSheet}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              title="Googleスプレッドシートへ送信"
            >
              <Sheet className="w-3.5 h-3.5" />
              <span>{isSyncingSheet ? '送信中...' : 'Sheets送信'}</span>
            </button>
          )}

          <button
            onClick={() => onEdit(card)}
            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Edit className="w-3.5 h-3.5" />
            <span>編集</span>
          </button>

          <button
            onClick={handleDelete}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            title="削除"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-white border-b border-slate-200 px-6 flex gap-6">
        <button
          onClick={() => setActiveTab('info')}
          className={`py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'info'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          名刺情報・連絡先
        </button>
        <button
          onClick={() => setActiveTab('research')}
          className={`py-3 text-sm font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'research'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-indigo-500" />
          営業支援AIリサーチ ({researches.length})
        </button>
      </div>

      <div className="p-6 max-w-4xl space-y-6">
        {activeTab === 'info' ? (
          <>
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 relative overflow-hidden">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                {card.image_url ? (
                  <div className="w-full md:w-64 h-40 bg-slate-900/5 rounded-xl border border-slate-200 overflow-hidden shadow-inner shrink-0 flex items-center justify-center">
                    <img
                      src={card.image_url}
                      alt={`${card.company_name} 名刺`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-full md:w-48 h-32 bg-slate-100 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0">
                    <Building2 className="w-8 h-8 mb-1" />
                    <span className="text-[11px]">画像なし</span>
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-3">
                  <div>
                    {card.company_kana && (
                      <p className="text-xs text-slate-400 font-medium tracking-wide">
                        {card.company_kana}
                      </p>
                    )}
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                      {card.company_name}
                    </h2>
                  </div>

                  <div className="pt-1">
                    {(card.department || card.position) && (
                      <p className="text-xs sm:text-sm font-semibold text-slate-600">
                        {[card.department, card.position].filter(Boolean).join(' ')}
                      </p>
                    )}
                    <div className="flex items-baseline gap-3 mt-1">
                      <h3 className="text-lg sm:text-xl font-bold text-slate-800">
                        {card.full_name}
                      </h3>
                      {card.full_name_kana && (
                        <span className="text-xs text-slate-400">({card.full_name_kana})</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 text-[11px] text-slate-400">
                    <span>取込元: {card.input_source}</span>
                    <span>•</span>
                    <span>登録: {formatDisplayDateTime(card.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 住所 & Google Maps連携 */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-rose-500" />
                    所在地・マップ
                  </span>
                  {card.address && (
                    <a
                      href={card.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(card.address)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                    >
                      Google Maps で開く <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div>
                  {card.postal_code && (
                    <p className="text-xs font-mono text-slate-500">〒{card.postal_code}</p>
                  )}
                  <p className="text-sm font-medium text-slate-800 mt-0.5">
                    {card.address || '（住所未登録）'}
                  </p>
                </div>
              </div>

              {/* 電話番号 & FAX番号 */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-emerald-600" />
                  電話番号 / FAX
                </span>
                <div className="space-y-1.5">
                  {card.tel_company ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">代表TEL:</span>
                      <a
                        href={`tel:${card.tel_company}`}
                        className="font-bold text-slate-800 hover:text-indigo-600 font-mono"
                      >
                        {card.tel_company}
                      </a>
                    </div>
                  ) : null}

                  {card.tel_direct ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">直通/携帯:</span>
                      <a
                        href={`tel:${card.tel_direct}`}
                        className="font-bold text-slate-800 hover:text-indigo-600 font-mono"
                      >
                        {card.tel_direct}
                      </a>
                    </div>
                  ) : null}

                  {card.fax ? (
                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Printer className="w-3 h-3 text-slate-400" />
                        FAX:
                      </span>
                      <span className="font-bold text-slate-800 font-mono">{card.fax}</span>
                    </div>
                  ) : null}

                  {!card.tel_company && !card.tel_direct && !card.fax && (
                    <p className="text-xs text-slate-400">（電話・FAX番号未登録）</p>
                  )}
                </div>
              </div>

              {/* メールアドレス */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-blue-500" />
                  メールアドレス
                </span>
                <div>
                  {card.email ? (
                    <a
                      href={`mailto:${card.email}`}
                      className="text-xs sm:text-sm font-semibold text-indigo-600 hover:underline break-all block"
                    >
                      {card.email}
                    </a>
                  ) : (
                    <p className="text-xs text-slate-400">（メールアドレス未登録）</p>
                  )}
                </div>
              </div>

              {/* WebサイトURL */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-violet-500" />
                  Webサイト
                </span>
                <div>
                  {card.website_url ? (
                    <a
                      href={card.website_url.startsWith('http') ? card.website_url : `https://${card.website_url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs sm:text-sm font-semibold text-indigo-600 hover:underline flex items-center gap-1 truncate"
                    >
                      <span className="truncate">{card.website_url}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ) : (
                    <p className="text-xs text-slate-400">（Webサイト未登録）</p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-2 shadow-2xs">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-400" />
                面談メモ・備考
              </span>
              <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {card.memo || '（面談メモはありません。編集ボタンより追加できます）'}
              </p>
            </div>
          </>
        ) : (
          <SalesResearchPanel
            card={card}
            researches={researches}
            settings={settings}
            onResearchAdded={onResearchAdded}
            onDeleteResearch={onDeleteResearch}
            onShowToast={onShowToast}
          />
        )}
      </div>
    </div>
  );
};