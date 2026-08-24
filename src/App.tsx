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
import { syncCardsBulkToGoogleSheets, fetchCardsFromGoogleSheets } from './services/googleSheetsService';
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
      let allCards = await getAllCards();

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
        await syncCardsBulkToGoogleSheets(settings.gasWebhookUrl, newCards);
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
      syncCardsBulkToGoogleSheets(settings.gasWebhookUrl, [updated]).catch(console.error);
    }
    await loadData();
    setSelectedCard(updated);
    setIsEditModalOpen(false);
    showToast('名刺情報を更新しました', 'success');
  };

  const handleDeleteCard = async (cardId: string) => {
    await deleteCard(cardId);
    await loadData();
    showToast('名刺を削除しました', 'info');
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
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
      <Header
        totalCardsCount={cards.length}
        settings={settings}
        isMobile={isMobile}
        isCloudSyncing={isCloudSyncing}
        onRefreshCloud={loadData}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExportImport={() => setIsExportImportOpen(true)}
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenManualCreate={handleCreateNewCard}
      />

      <div className="flex-1 flex overflow-hidden">
        <div className={`w-full md:w-96 md:border-r border-slate-200 flex flex-col ${isMobile && showMobileDetail ? 'hidden' : 'flex'}`}>
          <CardList
            cards={cards}
            selectedCard={selectedCard}
            onSelectCard={handleSelectCard}
            onOpenScanner={() => setIsScannerOpen(true)}
            onOpenManualCreate={handleCreateNewCard}
          />
        </div>

        <div className={`flex-1 overflow-y-auto bg-slate-50 ${isMobile && !showMobileDetail ? 'hidden' : 'block'}`}>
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
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExportImport={() => setIsExportImportOpen(true)}
        onOpenManualCreate={handleCreateNewCard}
      />

      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        settings={settings}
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