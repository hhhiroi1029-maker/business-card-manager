import React, { useState, useEffect, useCallback } from 'react';
import type { BusinessCard, AiResearch, AppSettings, ToastMessage } from './types';
import {
  getAllCards,
  getResearchesByCardId,
  addMultipleCards,
  updateCard,
  deleteCard,
  deleteAiResearch,
  loadAppSettings,
  saveAppSettings,
  initializeDatabase,
  isMobileEnvironment,
  cleanupDuplicateCards
} from './services/db';
import { Header } from './components/layout/Header';
import { TabBar } from './components/layout/TabBar';
import { CardList } from './components/card/CardList';
import { CardDetail } from './components/card/CardDetail';
import { CardEditModal } from './components/card/CardEditModal';
import { ScannerModal } from './components/scanner/ScannerModal';
import { SettingsModal } from './components/common/SettingsModal';
import { ExportImportModal } from './components/common/ExportImportModal';
import { ToastContainer } from './components/common/Toast';
import { syncCardsBulkToGoogleSheets, fetchCardsFromGoogleSheets, deleteCardFromGoogleSheets, cleanupOrphanImagesFromDrive } from './services/googleSheetsService';
import { generateCardId } from './utils/idGenerator';

export const App: React.FC = () => {
  const [cards, setCards] = useState<BusinessCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<BusinessCard | null>(null);
  const [researches, setResearches] = useState<AiResearch[]>([]);
  const [settings, setSettings] = useState<AppSettings>(loadAppSettings);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);

  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<BusinessCard | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportImportOpen, setIsExportImportOpen] = useState(false);
  const [showMobileDetail, setShowMobileDetail] = useState(false);

  const isMobile = isMobileEnvironment();

  const showToast = useCallback(
    (text: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts(prev => [...prev, { id, text, type }]);
      const duration = type === 'error' ? 15000 : type === 'warning' ? 8000 : 4000;
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    },
    []
  );

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const loadData = useCallback(async () => {
    try {
      await initializeDatabase();
      const allCards = await getAllCards();
      setCards(allCards);

      if (allCards.length > 0) {
        setSelectedCard(prev => {
          if (!prev) return allCards[0];
          const exists = allCards.find(c => c.card_id === prev.card_id);
          return exists || allCards[0];
        });
      } else {
        setSelectedCard(null);
      }
    } catch (err) {
      console.error('データ読み込みエラー:', err);
      showToast('データの読み込みに失敗しました', 'error');
    }
  }, [showToast]);

  const handleRefreshCloud = useCallback(
    async (overrideSettings?: AppSettings, silentIfUnset = false) => {
      const activeSettings = overrideSettings || settings;
      const targetUrl = (activeSettings.gasWebhookUrl || '').trim();
      if (!targetUrl) {
        if (!silentIfUnset) {
          showToast('設定画面から GAS Webhook URL を登録してください', 'warning');
        }
        return;
      }

      try {
        setIsCloudSyncing(true);
        showToast('スプレッドシートから名刺データを取得中...', 'info');

        const remoteCards = await fetchCardsFromGoogleSheets(
          targetUrl,
          activeSettings.gasAccessToken
        );
        if (remoteCards.length > 0) {
          await addMultipleCards(remoteCards);
          setCards(remoteCards);
          setSelectedCard(prev => {
            if (!prev) return remoteCards[0];
            const exists = remoteCards.find(c => c.card_id === prev.card_id);
            return exists || remoteCards[0];
          });
          showToast(`スプレッドシートから名刺 ${remoteCards.length} 件を読み込みました！`, 'success');
        } else {
          showToast('スプレッドシートに名刺データがありませんでした', 'info');
        }
      } catch (err: any) {
        console.error('クラウド同期エラー:', err);
        showToast(`クラウド同期失敗: ${err.message}`, 'error');
      } finally {
        setIsCloudSyncing(false);
      }
    },
    [settings, showToast]
  );

  useEffect(() => {
    loadData().then(() => {
      handleRefreshCloud(undefined, true);
    });
  }, []);

  useEffect(() => {
    if (selectedCard) {
      getResearchesByCardId(selectedCard.card_id).then(setResearches);
    } else {
      setResearches([]);
    }
  }, [selectedCard]);

  const handleSelectCard = (card: BusinessCard) => {
    setSelectedCard(card);
    setShowMobileDetail(true);
  };

  const handleCreateNewCard = () => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newBlankCard: BusinessCard = {
      card_id: generateCardId(cards.length),
      company_name: '',
      full_name: '',
      input_source: 'MANUAL',
      ocr_status: 'COMPLETED',
      created_at: now,
      updated_at: now
    };
    setEditingCard(newBlankCard);
    setIsEditModalOpen(true);
  };

  const handleCardsAdded = async (newCards: BusinessCard[]) => {
    if (settings.gasWebhookUrl) {
      try {
        showToast(`名刺 ${newCards.length} 件をGoogle Drive & スプレッドシートへ送信中...`, 'info');
        await syncCardsBulkToGoogleSheets(
          settings.gasWebhookUrl,
          newCards,
          settings.gasAccessToken
        );
        showToast(`Google Drive & スプレッドシートに保存完了しました！`, 'success');
      } catch (err: any) {
        console.error('クラウド同期エラー:', err);
      }
    }

    await addMultipleCards(newCards);
    await loadData();
    if (newCards.length > 0) {
      setSelectedCard(newCards[0]);
    }
  };

  const handleSaveEditedCard = async (updated: BusinessCard) => {
    await updateCard(updated);
    if (settings.gasWebhookUrl) {
      syncCardsBulkToGoogleSheets(
        settings.gasWebhookUrl,
        [updated],
        settings.gasAccessToken
      ).catch(console.error);
    }
    await loadData();
    setSelectedCard(updated);
    setIsEditModalOpen(false);
    showToast('名刺情報を更新しました', 'success');
  };

  const handleDeleteCard = async (cardId: string) => {
    const targetCard = cards.find(c => c.card_id === cardId);
    if (settings.gasWebhookUrl && targetCard) {
      deleteCardFromGoogleSheets(
        settings.gasWebhookUrl,
        cardId,
        targetCard.image_url,
        settings.gasAccessToken
      ).catch(console.error);
    }
    await deleteCard(cardId);
    await loadData();
    showToast('名刺およびクラウド写真データを削除しました', 'info');
  };

  const handleDeleteResearch = async (researchId: string) => {
    await deleteAiResearch(researchId);
    if (selectedCard) {
      const updated = await getResearchesByCardId(selectedCard.card_id);
      setResearches(updated);
    }
    showToast('AI調査ログを削除しました', 'info');
  };

  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    saveAppSettings(newSettings);
    showToast('設定を保存しました', 'success');
    if (newSettings.gasWebhookUrl && newSettings.gasWebhookUrl.trim()) {
      handleRefreshCloud(newSettings, true);
    }
  };

  const handleCleanupDuplicates = async () => {
    if (!window.confirm('同じ人物（会社名＋氏名が一致）の名刺を最新の1件に統合・整理しますか？')) {
      return;
    }
    const { removedCards, remainingCards } = await cleanupDuplicateCards();
    await loadData();
    if (removedCards.length > 0) {
      showToast(`重複名刺 ${removedCards.length} 件を整理・統合しました！`, 'success');
      if (settings.gasWebhookUrl) {
        showToast('クラウドスプレッドシートも最新状態に同期中...', 'info');
        syncCardsBulkToGoogleSheets(
          settings.gasWebhookUrl,
          remainingCards,
          settings.gasAccessToken
        ).catch(console.error);
      }
    } else {
      showToast('重複している名刺はありませんでした', 'info');
    }
  };

  const handleCleanupOrphanImages = async () => {
    if (!settings.gasWebhookUrl) {
      showToast('Google Apps Script の Webhook URL が未設定です', 'warning');
      return;
    }
    if (!window.confirm('データベース（スプレッドシートやアプリ）に登録されていない不要な名刺写真ファイルを Google Drive から自動削除しますか？')) {
      return;
    }
    showToast('不要な写真の自動クリーンアップを実行中...', 'info');
    const res = await cleanupOrphanImagesFromDrive(
      settings.gasWebhookUrl,
      settings.gasAccessToken
    );
    if (res.success) {
      showToast(res.message || '未リンク写真のクリーンアップが完了しました！', 'success');
    } else {
      showToast(`クリーンアップエラー: ${res.error || res.message}`, 'error');
    }
  };

  const handleUploadAllCardsToCloud = async () => {
    if (!settings.gasWebhookUrl) {
      showToast('設定画面から GAS Webhook URL を登録してください', 'warning');
      return;
    }
    if (cards.length === 0) {
      showToast('アップロードする名刺データが端末内にありません', 'info');
      return;
    }
    try {
      showToast(`名刺 ${cards.length} 件をスプレッドシートへ一括アップロード中...`, 'info');
      const res = await syncCardsBulkToGoogleSheets(
        settings.gasWebhookUrl,
        cards,
        settings.gasAccessToken
      );
      if (res.success) {
        showToast(`名刺 ${cards.length} 件をスプレッドシートへ送信完了しました！`, 'success');
      } else {
        showToast(`アップロード失敗: ${res.error || res.message}`, 'error');
      }
    } catch (err: any) {
      showToast(`アップロードエラー: ${err.message}`, 'error');
    }
  };

  return (
    <div className="h-screen h-[100dvh] bg-slate-100 flex flex-col font-sans text-slate-800 overflow-hidden">
      <Header
        totalCardsCount={cards.length}
        settings={settings}
        isMobile={isMobile}
        isCloudSyncing={isCloudSyncing}
        onRefreshCloud={() => handleRefreshCloud()}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExportImport={() => setIsExportImportOpen(true)}
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenManualCreate={handleCreateNewCard}
      />

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div className={`w-full md:w-96 md:border-r border-slate-200 flex flex-col h-full min-h-0 overflow-hidden ${isMobile && showMobileDetail ? 'hidden' : 'flex'}`}>
          <CardList
            cards={cards}
            selectedCard={selectedCard}
            onSelectCard={handleSelectCard}
            onOpenScanner={() => setIsScannerOpen(true)}
            onOpenManualCreate={handleCreateNewCard}
          />
        </div>

        <div className={`flex-1 flex flex-col h-full min-h-0 overflow-hidden bg-slate-50 ${isMobile && !showMobileDetail ? 'hidden' : 'flex'}`}>
          <CardDetail
            card={selectedCard}
            researches={researches}
            settings={settings}
            onEdit={(card: BusinessCard) => {
              setEditingCard(card);
              setIsEditModalOpen(true);
            }}
            onDelete={handleDeleteCard}
            onBackMobile={() => setShowMobileDetail(false)}
            onResearchAdded={async () => {
              if (selectedCard) {
                const list = await getResearchesByCardId(selectedCard.card_id);
                setResearches(list);
              }
            }}
            onDeleteResearch={handleDeleteResearch}
            onShowToast={showToast}
          />
        </div>
      </div>

      <TabBar
        onBackToCardList={() => setShowMobileDetail(false)}
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExportImport={() => setIsExportImportOpen(true)}
        onOpenManualCreate={handleCreateNewCard}
      />

      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        settings={settings}
        existingCards={cards}
        onCardsAdded={handleCardsAdded}
        onShowToast={showToast}
      />

      {editingCard && (
        <CardEditModal
          isOpen={isEditModalOpen}
          card={editingCard}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveEditedCard}
        />
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        totalCardsCount={cards.length}
        onSave={handleSaveSettings}
        onResetData={loadData}
        onCleanupDuplicates={handleCleanupDuplicates}
        onCleanupOrphanImages={handleCleanupOrphanImages}
        onUploadAllCards={handleUploadAllCardsToCloud}
      />

      <ExportImportModal
        isOpen={isExportImportOpen}
        onClose={() => setIsExportImportOpen(false)}
        cards={cards}
        researches={researches}
        settings={settings}
        onDataChanged={loadData}
        onShowToast={showToast}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default App;