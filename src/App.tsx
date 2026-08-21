import React, { useState, useEffect, useCallback } from 'react';
import type { BusinessCard, AiResearch, AppSettings, ToastMessage } from './types';
import {
  getAllCards,
  getResearchesByCardId,
  addCard,
  addMultipleCards,
  updateCard,
  deleteCard,
  deleteAiResearch,
  loadAppSettings,
  saveAppSettings,
  initializeDatabase,
  isMobileEnvironment,
  shouldSkipLocalStorage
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
import { syncCardToGoogleSheets, fetchCardsFromGoogleSheets } from './services/googleSheetsService';

export const App: React.FC = () => {
  const [cards, setCards] = useState<BusinessCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<BusinessCard | null>(null);
  const [researches, setResearches] = useState<AiResearch[]>([]);
  const [settings, setSettings] = useState<AppSettings>(loadAppSettings);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 3500);
    },
    []
  );

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const loadData = useCallback(async () => {
    try {
      await initializeDatabase();
      let allCards = await getAllCards();

      // GAS Webhook が設定されており、モバイルまたはクラウド同期の場合、スプレッドシートから最新データをフェッチ
      if (settings.gasWebhookUrl && (shouldSkipLocalStorage() || allCards.length === 0)) {
        try {
          setIsCloudSyncing(true);
          const remoteCards = await fetchCardsFromGoogleSheets(settings.gasWebhookUrl);
          if (remoteCards.length > 0) {
            allCards = remoteCards;
            if (!shouldSkipLocalStorage()) {
              await addMultipleCards(remoteCards);
            }
          }
        } catch (e) {
          console.warn('Remote sync notice:', e);
        } finally {
          setIsCloudSyncing(false);
        }
      }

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
    } finally {
      setIsLoading(false);
    }
  }, [settings.gasWebhookUrl, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  // 名刺追加（スキャン結果等：画像はGoogle Driveへアップロードしローカルには保持しない）
  const handleCardsAdded = async (newCards: BusinessCard[]) => {
    const processedCards: BusinessCard[] = [];

    for (const card of newCards) {
      let finalCard = { ...card };
      const originalImageBase64 = card.image_url;

      // Google Apps Script が設定されている場合、画像をGoogle Driveへ送信してDrive URLを取得
      if (settings.gasWebhookUrl) {
        try {
          showToast(`「${card.company_name}」の画像をGoogle Driveへ保存中...`, 'info');
          const syncRes = await syncCardToGoogleSheets(
            settings.gasWebhookUrl,
            finalCard,
            originalImageBase64
          );
          if (syncRes.driveImageUrl) {
            finalCard.image_url = syncRes.driveImageUrl;
          } else {
            finalCard.image_url = null; // ローカルにはBase64を保持しない
          }
        } catch (err) {
          console.error('Drive save error:', err);
          finalCard.image_url = null;
        }
      } else {
        // GAS未設定の場合はローカルにも保存しない（null）
        finalCard.image_url = null;
      }

      processedCards.push(finalCard);
    }

    await addMultipleCards(processedCards);
    await loadData();
    if (processedCards.length > 0) {
      setSelectedCard(processedCards[0]);
    }
    showToast(`${processedCards.length}件の名刺をGoogle Drive & クラウドへ保存しました`, 'success');
  };

  const handleSaveCard = async (card: BusinessCard) => {
    const isNew = !cards.some(c => c.card_id === card.card_id);
    const cleanCard = { ...card };
    if (cleanCard.image_url?.startsWith('data:image')) {
      cleanCard.image_url = null;
    }

    if (isNew) {
      await addCard(cleanCard);
      showToast('名刺を新規登録しました', 'success');
      if (settings.autoSyncGoogleSheets && settings.gasWebhookUrl) {
        syncCardToGoogleSheets(settings.gasWebhookUrl, cleanCard, card.image_url);
      }
    } else {
      await updateCard(cleanCard);
      showToast('名刺情報を更新しました', 'success');
      if (settings.autoSyncGoogleSheets && settings.gasWebhookUrl) {
        syncCardToGoogleSheets(settings.gasWebhookUrl, cleanCard, card.image_url);
      }
    }
    await loadData();
    setSelectedCard(cleanCard);
  };

  const handleDeleteCard = async (cardId: string) => {
    await deleteCard(cardId);
    showToast('名刺を削除しました', 'info');
    setShowMobileDetail(false);
    await loadData();
  };

  const handleResearchAdded = (newResearch: AiResearch) => {
    setResearches(prev => [newResearch, ...prev]);
  };

  const handleDeleteResearch = async (researchId: string) => {
    await deleteAiResearch(researchId);
    setResearches(prev => prev.filter(r => r.research_id !== researchId));
    showToast('調査ログを削除しました', 'info');
  };

  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    saveAppSettings(newSettings);
    showToast('設定を保存しました', 'success');
  };

  const handleOpenManualCreate = () => {
    setEditingCard(null);
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (card: BusinessCard) => {
    setEditingCard(card);
    setIsEditModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 font-sans pb-16 sm:pb-0">
      <Header
        totalCardsCount={cards.length}
        settings={settings}
        isMobile={isMobile}
        isCloudSyncing={isCloudSyncing}
        onRefreshCloud={loadData}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExportImport={() => setIsExportImportOpen(true)}
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenManualCreate={handleOpenManualCreate}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-2 sm:p-4 md:p-6 overflow-hidden flex">
        <div className="w-full h-[calc(100vh-5rem)] bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col md:flex-row">
          <div
            className={`w-full md:w-80 lg:w-96 h-full shrink-0 ${
              showMobileDetail ? 'hidden md:flex' : 'flex'
            }`}
          >
            <CardList
              cards={cards}
              selectedCard={selectedCard}
              onSelectCard={handleSelectCard}
              onOpenScanner={() => setIsScannerOpen(true)}
              onOpenManualCreate={handleOpenManualCreate}
            />
          </div>

          <div
            className={`flex-1 h-full overflow-hidden ${
              showMobileDetail ? 'flex flex-col' : 'hidden md:flex flex-col'
            }`}
          >
            <CardDetail
              card={selectedCard}
              researches={researches}
              settings={settings}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteCard}
              onBackMobile={() => setShowMobileDetail(false)}
              onResearchAdded={handleResearchAdded}
              onDeleteResearch={handleDeleteResearch}
              onShowToast={showToast}
            />
          </div>
        </div>
      </main>

      <TabBar
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExportImport={() => setIsExportImportOpen(true)}
        onOpenManualCreate={handleOpenManualCreate}
      />

      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        settings={settings}
        onCardsAdded={handleCardsAdded}
        onShowToast={showToast}
      />

      <CardEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        card={editingCard}
        onSave={handleSaveCard}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
        onResetData={loadData}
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