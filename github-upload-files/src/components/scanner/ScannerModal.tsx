import React, { useState, useRef } from 'react';
import { X, Camera, FileText, Image as ImageIcon, Sparkles } from 'lucide-react';
import { CameraCapture } from './CameraCapture';
import { MultiCardPreview } from './MultiCardPreview';
import type { ScannedCardCandidate, BusinessCard, AppSettings } from '../../types';
import { analyzeBusinessCardsWithGemini } from '../../services/geminiService';
import { fileToDataUrl, convertPdfToImages, cropImageByBox2d } from '../../services/imageService';

interface ScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onCardsAdded: (cards: BusinessCard[]) => void;
  onShowToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const ScannerModal: React.FC<ScannerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onCardsAdded,
  onShowToast
}) => {
  const [mode, setMode] = useState<'SELECT' | 'CAMERA' | 'ANALYZING' | 'PREVIEW'>('SELECT');
  const [inputSource, setInputSource] = useState<'MOBILE_CAMERA' | 'PC_PDF' | 'PC_JPEG' | 'MANUAL'>('PC_JPEG');
  const [candidates, setCandidates] = useState<ScannedCardCandidate[]>([]);
  const [analysisStatus, setAnalysisStatus] = useState<string>('AIモデルに画像を送信中...');
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleCameraCapture = async (dataUrl: string) => {
    setInputSource('MOBILE_CAMERA');
    await processImageData(dataUrl);
  };

  const handleFileUpload = async (file: File) => {
    try {
      if (file.type === 'application/pdf') {
        setInputSource('PC_PDF');
        setMode('ANALYZING');
        setAnalysisStatus('PDFを各ページ画像に変換中...');
        const pageImages = await convertPdfToImages(file);
        if (pageImages.length === 0) throw new Error('PDFから画像を抽出できませんでした');

        const allCandidates: ScannedCardCandidate[] = [];
        for (let i = 0; i < pageImages.length; i++) {
          setAnalysisStatus(`PDF ページ ${i + 1}/${pageImages.length} をGeminiで解析中...`);
          const response = await analyzeBusinessCardsWithGemini(
            pageImages[i],
            settings.geminiApiKey,
            settings.geminiModel
          );

          for (const card of response.cards) {
            let croppedUrl = '';
            try {
              croppedUrl = await cropImageByBox2d(pageImages[i], card.box_2d);
            } catch (e) {
              console.warn('Cropping error:', e);
            }
            allCandidates.push({
              ...card,
              tempId: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
              croppedImageUrl: croppedUrl || pageImages[i],
              selected: true
            });
          }
        }

        if (allCandidates.length === 0) {
          throw new Error('名刺情報を検出できませんでした。');
        }

        setCandidates(allCandidates);
        setMode('PREVIEW');
      } else if (file.type.startsWith('image/')) {
        setInputSource('PC_JPEG');
        const dataUrl = await fileToDataUrl(file);
        await processImageData(dataUrl);
      } else {
        throw new Error('サポートされていないファイル形式です (JPEG, PNG, PDFに対応)');
      }
    } catch (err: any) {
      console.error(err);
      onShowToast(`解析エラー: ${err.message}`, 'error');
      setMode('SELECT');
    }
  };

  const processImageData = async (dataUrl: string) => {
    setMode('ANALYZING');
    setAnalysisStatus('Gemini Vision AI で複数名刺を自動セグメンテーション中...');

    try {
      const response = await analyzeBusinessCardsWithGemini(
        dataUrl,
        settings.geminiApiKey,
        settings.geminiModel
      );

      if (!response.cards || response.cards.length === 0) {
        throw new Error('名刺情報が検出されませんでした。名刺全体が写るように再撮影してください。');
      }

      setAnalysisStatus('各名刺領域の画像を自動トリミング中...');

      const candidatesWithCrops: ScannedCardCandidate[] = [];
      for (const card of response.cards) {
        let croppedUrl = '';
        try {
          if (card.box_2d && card.box_2d.length === 4) {
            croppedUrl = await cropImageByBox2d(dataUrl, card.box_2d);
          }
        } catch (cropErr) {
          console.warn('トリミング失敗:', cropErr);
        }

        candidatesWithCrops.push({
          ...card,
          tempId: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          croppedImageUrl: croppedUrl || dataUrl,
          selected: true
        });
      }

      setCandidates(candidatesWithCrops);
      setMode('PREVIEW');
    } catch (err: any) {
      console.error('OCR Processing error:', err);
      onShowToast(`名刺解析エラー: ${err.message}`, 'error');
      setMode('SELECT');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleSaveCards = (cards: BusinessCard[]) => {
    onCardsAdded(cards);
    onShowToast(`${cards.length}件の名刺を保存しました`, 'success');
    onClose();
    setMode('SELECT');
    setCandidates([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full h-[90vh] max-h-[800px] flex flex-col overflow-hidden border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">名刺取り込み & AI解析</h2>
              <p className="text-xs text-slate-500">
                カメラ撮影 / 画像・PDFアップロード（複数枚同時認識対応）
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden relative">
          {mode === 'SELECT' && (
            <div className="h-full p-6 flex flex-col justify-center max-w-xl mx-auto space-y-6">
              <button
                type="button"
                onClick={() => setMode('CAMERA')}
                className="group p-6 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-2xl shadow-lg shadow-indigo-200 hover:shadow-indigo-300 flex items-center gap-5 transition-all text-left"
              >
                <div className="p-4 bg-white/10 rounded-xl group-hover:scale-105 transition-transform">
                  <Camera className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-bold">カメラで撮影</h3>
                  <p className="text-xs text-indigo-100 mt-1">
                    デスク上の名刺（1〜5枚同時OK）を直接撮影して瞬時にデータ化
                  </p>
                </div>
              </button>

              <div
                onDragOver={e => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isDragOver
                    ? 'border-indigo-600 bg-indigo-50/50'
                    : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/20'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                  className="hidden"
                />
                <div className="flex items-center gap-3 mb-3 text-indigo-600">
                  <ImageIcon className="w-8 h-8" />
                  <FileText className="w-8 h-8" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">
                  画像（JPEG / PNG）または PDF をアップロード
                </h4>
                <p className="text-xs text-slate-500 mt-1.5 max-w-sm">
                  ドラッグ＆ドロップ、またはクリックしてファイルを選択してください。複数ページPDFや複数枚の名刺が写った写真も自動分割解析します。
                </p>
              </div>
            </div>
          )}

          {mode === 'CAMERA' && (
            <CameraCapture
              onCapture={handleCameraCapture}
              onCancel={() => setMode('SELECT')}
            />
          )}

          {mode === 'ANALYZING' && (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-indigo-600" />
                </div>
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Gemini Vision AI 解析中</h3>
                <p className="text-xs text-indigo-600 font-medium mt-1 animate-pulse">
                  {analysisStatus}
                </p>
                <p className="text-[11px] text-slate-400 mt-2">
                  複数名刺の自動検出、座標切り出し、会社名・役職・住所等を構造化しています
                </p>
              </div>
            </div>
          )}

          {mode === 'PREVIEW' && (
            <MultiCardPreview
              candidates={candidates}
              inputSource={inputSource}
              onSaveCards={handleSaveCards}
              onCancel={() => setMode('SELECT')}
            />
          )}
        </div>
      </div>
    </div>
  );
};