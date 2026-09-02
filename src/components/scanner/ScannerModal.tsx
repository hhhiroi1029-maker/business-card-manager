import React, { useState, useRef } from 'react';
import { X, Upload, Camera, FileText, Loader2, Sparkles, Terminal, Copy, Check } from 'lucide-react';
import type { AppSettings, ScannedCardCandidate, BusinessCard } from '../../types';
import { CameraCapture } from './CameraCapture';
import { MultiCardPreview } from './MultiCardPreview';
import { analyzeBusinessCardsWithGemini } from '../../services/geminiService';
import { convertPdfToJpegAndCrop, cropCardImageFromNormalizedBox } from '../../services/imageService';

interface ScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  existingCards?: BusinessCard[];
  onCardsAdded: (cards: BusinessCard[]) => void;
  onShowToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const ScannerModal: React.FC<ScannerModalProps> = ({
  isOpen,
  onClose,
  settings,
  existingCards = [],
  onCardsAdded,
  onShowToast
}) => {
  const [mode, setMode] = useState<'SELECT' | 'CAMERA' | 'PREVIEW'>('SELECT');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [candidates, setCandidates] = useState<ScannedCardCandidate[]>([]);
  const [inputSource, setInputSource] = useState<'MOBILE_CAMERA' | 'PC_PDF' | 'PC_JPEG' | 'MANUAL'>('PC_JPEG');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const appendLog = (msg: string) => {
    const time = new Date().toTimeString().slice(0, 8);
    setLogs(prev => [...prev, `[${time}] ${msg}`]);
  };

  const handleCopyLogs = () => {
    navigator.clipboard.writeText(logs.join('\n'));
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2000);
  };

  const handleProcessFile = async (file: File) => {
    setIsProcessing(true);
    setLogs([]);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    setInputSource(isPdf ? 'PC_PDF' : 'PC_JPEG');

    const fileSizeKb = (file.size / 1024).toFixed(1);
    const mimeType = isPdf ? 'application/pdf' : (file.type || 'image/jpeg');
    appendLog(`📄 ファイル選択: ${file.name} (サイズ: ${fileSizeKb} KB, 形式: ${mimeType})`);

    try {
      setProgressText('ファイルを読み込み中...');
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      setProgressText('Gemini AI で名刺を検出中...');
      appendLog('🚀 Gemini AI に送信して高精度OCRを実行...');

      const ocrResult = await analyzeBusinessCardsWithGemini(
        base64Data,
        settings.geminiApiKey,
        settings.geminiModel,
        mimeType,
        appendLog
      );

      if (!ocrResult || !ocrResult.cards || ocrResult.cards.length === 0) {
        throw new Error('名刺が検出されませんでした。');
      }

      let renderedBase64Image = base64Data;
      if (isPdf) {
        setProgressText('PDFを高解像度画像に変換中...');
        appendLog('🖼️ PDFをCanvas画像に実体化中...');
        const pdfBoxes: [number, number, number, number][] = ocrResult.cards.map(
          c => (c.box_2d as [number, number, number, number]) || [0, 0, 1000, 1000]
        );
        const pdfRes = await convertPdfToJpegAndCrop(file, pdfBoxes);
        renderedBase64Image = pdfRes.fullImageDataUrl;
      }

      setProgressText('名刺の余白を自動カット中...');
      appendLog('✂️ 名刺部分の輪郭を検出し、余白を自動クロップ中...');

      const newCandidates: ScannedCardCandidate[] = [];
      for (let i = 0; i < ocrResult.cards.length; i++) {
        const cardItem = ocrResult.cards[i];
        let croppedImg = renderedBase64Image;
        if (cardItem.box_2d) {
          croppedImg = await cropCardImageFromNormalizedBox(
            renderedBase64Image,
            cardItem.box_2d as [number, number, number, number]
          );
        }

        newCandidates.push({
          ...cardItem,
          tempId: `temp-${Date.now()}-${i}`,
          croppedImageUrl: croppedImg,
          selected: true
        });
      }

      setCandidates(newCandidates);
      setMode('PREVIEW');
      onShowToast(`${newCandidates.length}枚の名刺を検出しました！`, 'success');
    } catch (err: any) {
      appendLog(`❌ エラー: ${err.message}`);
      onShowToast(`取り込みエラー: ${err.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleCaptureImage = async (dataUrl: string) => {
    setIsProcessing(true);
    setLogs([]);
    setInputSource('MOBILE_CAMERA');
    setProgressText('撮影画像を Gemini で解析中...');
    appendLog('📸 カメラ撮影画像を受信 (余白自動カット準備)');

    try {
      const ocrResult = await analyzeBusinessCardsWithGemini(
        dataUrl,
        settings.geminiApiKey,
        settings.geminiModel,
        'image/jpeg',
        appendLog
      );

      setProgressText('名刺部分のみを自動切り抜き中...');
      appendLog('✂️ 余白を省き、名刺枠のみを自動クロップ中...');

      const newCandidates: ScannedCardCandidate[] = [];
      for (let i = 0; i < ocrResult.cards.length; i++) {
        const cardItem = ocrResult.cards[i];
        let croppedImg = dataUrl;
        if (cardItem.box_2d) {
          croppedImg = await cropCardImageFromNormalizedBox(
            dataUrl,
            cardItem.box_2d as [number, number, number, number]
          );
        }

        newCandidates.push({
          ...cardItem,
          tempId: `temp-${Date.now()}-${i}`,
          croppedImageUrl: croppedImg,
          selected: true
        });
      }

      appendLog(`✅ ${newCandidates.length} 件の名刺を余白カットして準備完了！`);
      setCandidates(newCandidates);
      setMode('PREVIEW');
    } catch (err: any) {
      appendLog(`❌ エラー: ${err.message}`);
      onShowToast(`解析エラー: ${err.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAll = (cards: BusinessCard[]) => {
    onCardsAdded(cards);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-800">
              {mode === 'PREVIEW' ? 'AI検出結果（余白自動カット済）' : '名刺スキャン / ファイル取込'}
            </h2>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isProcessing ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
              <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
              <div>
                <p className="text-sm font-bold text-slate-800">{progressText}</p>
                <p className="text-xs text-slate-400 mt-1">AIが名刺の枠を正確に検出しています</p>
              </div>
            </div>
          ) : mode === 'CAMERA' ? (
            <CameraCapture onCapture={handleCaptureImage} onCancel={() => setMode('SELECT')} />
          ) : mode === 'PREVIEW' ? (
            <MultiCardPreview
              candidates={candidates}
              existingCards={existingCards}
              inputSource={inputSource}
              onSaveCards={handleSaveAll}
              onCancel={() => setMode('SELECT')}
            />
          ) : (
            <div className="space-y-4">
              <div
                onDragOver={e => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-indigo-200 hover:border-indigo-500 rounded-2xl p-8 text-center cursor-pointer transition-all bg-indigo-50/30 hover:bg-indigo-50/60"
              >
                <Upload className="w-10 h-10 text-indigo-500 mx-auto mb-3 stroke-[1.5]" />
                <h3 className="text-sm font-bold text-slate-800">
                  PDF / 画像ファイルをここにドラッグ＆ドロップ
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  スキャンPDFまたはJPEG/PNG画像に対応（名刺枠を自動認識）
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={e => e.target.files?.[0] && handleProcessFile(e.target.files[0])}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('CAMERA')}
                  className="p-4 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-xl flex items-center justify-center gap-2.5 text-xs font-bold text-slate-700 hover:text-indigo-700 transition-colors"
                >
                  <Camera className="w-4 h-4 text-indigo-600" />
                  カメラで撮影
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-xl flex items-center justify-center gap-2.5 text-xs font-bold text-slate-700 hover:text-emerald-700 transition-colors"
                >
                  <FileText className="w-4 h-4 text-emerald-600" />
                  ファイルを選択 (PDF/画像)
                </button>
              </div>
            </div>
          )}

          {logs.length > 0 && (
            <div className="border border-slate-800 rounded-xl bg-slate-950 text-slate-200 overflow-hidden shadow-md">
              <div className="px-3 py-2 bg-slate-900 flex items-center justify-between text-xs font-mono font-bold">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <Terminal className="w-3.5 h-3.5" /> リアルタイム処理ログ ({logs.length}行)
                </span>
                <button
                  type="button"
                  onClick={handleCopyLogs}
                  className="text-slate-400 hover:text-white px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-[10px] flex items-center gap-1"
                >
                  {copiedLogs ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedLogs ? 'コピー完了' : 'ログをコピー'}
                </button>
              </div>
              <div className="p-3 font-mono text-[11px] space-y-1 max-h-36 overflow-y-auto select-text leading-relaxed">
                {logs.map((line, idx) => (
                  <div key={idx} className={line.includes('❌') ? 'text-rose-400 font-bold' : line.includes('✅') ? 'text-emerald-400' : 'text-slate-300'}>
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};