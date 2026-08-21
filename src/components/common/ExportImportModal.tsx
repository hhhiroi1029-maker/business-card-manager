import React, { useState, useRef } from 'react';
import { X, Download, Upload, FileSpreadsheet, FileJson, Check, RefreshCw } from 'lucide-react';
import type { BusinessCard, AiResearch, AppSettings } from '../../types';
import {
  exportCardsToCsv,
  exportResearchesToCsv,
  downloadFile,
  parseCardsCsv,
  exportFullBackupJson,
  restoreFullBackupJson
} from '../../services/exportImportService';
import { syncCardToGoogleSheets } from '../../services/googleSheetsService';
import { addMultipleCards } from '../../services/db';

interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  cards: BusinessCard[];
  researches: AiResearch[];
  settings: AppSettings;
  onDataChanged: () => void;
  onShowToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  isOpen,
  onClose,
  cards,
  researches,
  settings,
  onDataChanged,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import' | 'sync'>('export');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleExportCardsCsv = () => {
    const csv = exportCardsToCsv(cards);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    downloadFile(csv, `cards_${dateStr}.csv`);
    onShowToast(`名刺データ（${cards.length}件）をCSV出力しました`, 'success');
  };

  const handleExportResearchesCsv = () => {
    const csv = exportResearchesToCsv(researches);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    downloadFile(csv, `ai_researches_${dateStr}.csv`);
    onShowToast(`AI調査ログ（${researches.length}件）をCSV出力しました`, 'success');
  };

  const handleExportJson = async () => {
    const json = await exportFullBackupJson();
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    downloadFile(json, `business_cards_backup_${dateStr}.json`, 'application/json');
    onShowToast('完全バックアップJSONを出力しました', 'success');
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const text = await file.text();
      const importedCards = await parseCardsCsv(text);
      if (importedCards.length === 0) {
        throw new Error('取り込み可能な名刺データが見つかりませんでした');
      }
      await addMultipleCards(importedCards);
      onShowToast(`${importedCards.length}件の名刺データをCSVから取り込みました`, 'success');
      onDataChanged();
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      onShowToast(`インポート失敗: ${err.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleJsonFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const text = await file.text();
      const res = await restoreFullBackupJson(text);
      onShowToast(`バックアップを復元しました（名刺: ${res.cardsCount}件, 調査: ${res.researchesCount}件）`, 'success');
      onDataChanged();
      if (jsonInputRef.current) jsonInputRef.current.value = '';
    } catch (err: any) {
      onShowToast(`復元失敗: ${err.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSyncAllToSheets = async () => {
    if (!settings.gasWebhookUrl) {
      onShowToast('設定画面でGoogle Apps Script Webhook URLを設定してください', 'warning');
      return;
    }

    setIsProcessing(true);
    try {
      let count = 0;
      for (const card of cards) {
        await syncCardToGoogleSheets(settings.gasWebhookUrl, card);
        count++;
      }
      onShowToast(`${count}件の名刺をGoogleスプレッドシートへ送信しました`, 'success');
    } catch (err: any) {
      onShowToast(`同期エラー: ${err.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">データ連携・入出力</h2>
              <p className="text-xs text-slate-500">CSV・JSONエクスポート / インポート / スプレッドシート同期</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 bg-slate-50 px-6">
          <button
            onClick={() => setActiveTab('export')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'export'
                ? 'border-emerald-600 text-emerald-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            エクスポート
          </button>
          <button
            onClick={() => setActiveTab('import')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'import'
                ? 'border-emerald-600 text-emerald-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-4 h-4" />
            インポート・復元
          </button>
          <button
            onClick={() => setActiveTab('sync')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'sync'
                ? 'border-emerald-600 text-emerald-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            スプレッドシート一括同期
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">名刺マスタ CSV (cards.csv)</h4>
                    <p className="text-xs text-slate-500">Googleスプレッドシート定義書に完全準拠した形式（A〜T列）</p>
                  </div>
                  <button
                    onClick={handleExportCardsCsv}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    CSVダウンロード ({cards.length}件)
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">AI調査ログ CSV (ai_researches.csv)</h4>
                    <p className="text-xs text-slate-500">企業調査・営業プロンプト実行ログ（A〜F列）</p>
                  </div>
                  <button
                    onClick={handleExportResearchesCsv}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    CSVダウンロード ({researches.length}件)
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <FileJson className="w-4 h-4 text-indigo-600" />
                      完全バックアップ (JSON)
                    </h4>
                    <p className="text-xs text-slate-500">画像データや設定を含む全データの完全バックアップファイル</p>
                  </div>
                  <button
                    onClick={handleExportJson}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    JSONバックアップ
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">CSVファイルから名刺を取り込む</h4>
                  <p className="text-xs text-slate-500">
                    エクスポートした `cards.csv` または同形式のCSVを読み込みます（既存データはID重複時更新）。
                  </p>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv,text/csv"
                  onChange={handleCsvFileChange}
                  className="hidden"
                />
                <button
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  {isProcessing ? '処理中...' : 'CSVファイルを選択してインポート'}
                </button>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">JSONバックアップから復元</h4>
                  <p className="text-xs text-slate-500">以前保存したJSONバックアップファイルからデータを復元します。</p>
                </div>
                <input
                  type="file"
                  ref={jsonInputRef}
                  accept=".json,application/json"
                  onChange={handleJsonFileChange}
                  className="hidden"
                />
                <button
                  disabled={isProcessing}
                  onClick={() => jsonInputRef.current?.click()}
                  className="w-full py-3 border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-600 hover:text-indigo-700 bg-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <FileJson className="w-4 h-4" />
                  {isProcessing ? '処理中...' : 'JSONバックアップファイルを選択して復元'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'sync' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2 text-emerald-900">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Google スプレッドシート連携状態
                </h4>
                <p className="text-xs text-emerald-700">
                  {settings.gasWebhookUrl
                    ? `Webhook連携URL設定済み: ${settings.gasWebhookUrl.substring(0, 45)}...`
                    : 'Webhook URLが未設定です。設定画面よりURLを入力してください。'}
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">現在登録されている名刺（{cards.length}件）を一括同期</h4>
                  <p className="text-xs text-slate-500">
                    設定済みのGAS Webhookへ名刺データを順次POSTし、スプレッドシートの末尾に追加します。
                  </p>
                </div>
                <button
                  disabled={isProcessing || !settings.gasWebhookUrl}
                  onClick={handleSyncAllToSheets}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
                  {isProcessing ? '同期中...' : '今すぐスプレッドシートへ一括送信'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-100 bg-slate-50/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};