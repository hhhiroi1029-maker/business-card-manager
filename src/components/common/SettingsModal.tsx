import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, Sparkles, Key, Check, Cloud, RefreshCw, Edit3, AlertCircle, Shield } from 'lucide-react';
import type { AppSettings, GeminiModelOption } from '../../types';
import { testGasConnection } from '../../services/googleSheetsService';
import {
  fetchAvailableGeminiModels,
  PRESET_GEMINI_MODELS,
  normalizeGeminiModelId
} from '../../services/geminiService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  totalCardsCount?: number;
  onSave: (newSettings: AppSettings) => void;
  onResetData: () => void;
  onCleanupDuplicates?: () => void;
  onCleanupOrphanImages?: () => void;
  onUploadAllCards?: () => void;
}

const CUSTOM_MODEL_OPTION_VALUE = '__CUSTOM__';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings: initialSettings,
  totalCardsCount = 0,
  onSave,
  onResetData,
  onCleanupDuplicates,
  onCleanupOrphanImages,
  onUploadAllCards
}) => {
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [testingGas, setTestingGas] = useState(false);
  const [gasTestResult, setGasTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Google APIから取得した利用可能モデル一覧の状態
  const [apiModels, setApiModels] = useState<GeminiModelOption[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelFetchStatus, setModelFetchStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // カスタムモデル名（手動入力）モードの状態
  const [isCustomModel, setIsCustomModel] = useState(false);
  const [customModelInput, setCustomModelInput] = useState('');
  const [customModelError, setCustomModelError] = useState<string | null>(null);

  // 直前に取得を実行したAPIキーと現在のモデルIDを保持（不要な再実行防止）
  const lastFetchedApiKeyRef = useRef<string>('');
  const currentModelRef = useRef<string>(initialSettings.geminiModel);

  useEffect(() => {
    currentModelRef.current = isCustomModel ? customModelInput : settings.geminiModel;
  }, [isCustomModel, customModelInput, settings.geminiModel]);

  // 現在ドロップダウンに表示するモデル一覧（API取得済みならAPI一覧、未取得ならプリセット）
  const availableModels = apiModels.length > 0 ? apiModels : PRESET_GEMINI_MODELS;

  /**
   * Google API (models.list) から利用可能な最新モデル一覧を取得
   */
  const loadModelsFromGoogleApi = useCallback(async (apiKey: string, currentModelId: string) => {
    const trimmedKey = (apiKey || '').trim();
    if (!trimmedKey) {
      setApiModels([]);
      setModelFetchStatus(null);
      return;
    }

    setLoadingModels(true);
    setModelFetchStatus(null);
    lastFetchedApiKeyRef.current = trimmedKey;

    try {
      const models = await fetchAvailableGeminiModels(trimmedKey);
      if (models.length > 0) {
        setApiModels(models);
        setModelFetchStatus({
          type: 'success',
          message: `Google APIから利用可能な ${models.length} モデルを自動取得しました`
        });

        // 現在のモデルが取得一覧にあればドロップダウン選択に、なければカスタム入力モードを維持
        const normalizedCurrent = normalizeGeminiModelId(currentModelId);
        const existsInApi = models.some(m => m.id === normalizedCurrent);
        if (existsInApi) {
          setIsCustomModel(false);
          setCustomModelError(null);
        } else if (normalizedCurrent) {
          setIsCustomModel(true);
          setCustomModelInput(normalizedCurrent);
        }
      } else {
        setApiModels([]);
        setModelFetchStatus({
          type: 'error',
          message: '利用可能なGeminiモデルが見つかりませんでした（プリセット一覧を表示中）'
        });
      }
    } catch (err: any) {
      setApiModels([]);
      setModelFetchStatus({
        type: 'error',
        message: `${err.message || 'モデル一覧の取得に失敗しました'}（プリセット一覧を表示中）`
      });
    } finally {
      setLoadingModels(false);
    }
  }, []);

  // モーダルを開いたタイミングで設定値を同期し、APIキーがあればモデル一覧を自動取得
  useEffect(() => {
    if (!isOpen) return;

    setSettings(initialSettings);
    setGasTestResult(null);
    setCustomModelError(null);

    const normalizedInitialModel = normalizeGeminiModelId(initialSettings.geminiModel);
    const existsInPreset = PRESET_GEMINI_MODELS.some(m => m.id === normalizedInitialModel);
    if (normalizedInitialModel && !existsInPreset) {
      setIsCustomModel(true);
      setCustomModelInput(normalizedInitialModel);
    } else {
      setIsCustomModel(false);
      setCustomModelInput(normalizedInitialModel);
    }

    const trimmedKey = (initialSettings.geminiApiKey || '').trim();
    if (trimmedKey) {
      loadModelsFromGoogleApi(trimmedKey, initialSettings.geminiModel);
    } else {
      setApiModels([]);
      setModelFetchStatus(null);
      lastFetchedApiKeyRef.current = '';
    }
  }, [isOpen, initialSettings, loadModelsFromGoogleApi]);

  // APIキーを入力・変更したタイミングで自動取得（デバウンス600ms）
  useEffect(() => {
    if (!isOpen) return;

    const trimmedKey = (settings.geminiApiKey || '').trim();
    if (!trimmedKey) {
      setApiModels([]);
      setModelFetchStatus(null);
      lastFetchedApiKeyRef.current = '';
      return;
    }

    // すでに同じキーで取得済み、または入力途中（極端に短い）の場合はスキップ
    if (trimmedKey === lastFetchedApiKeyRef.current || trimmedKey.length < 20) {
      return;
    }

    const timer = setTimeout(() => {
      loadModelsFromGoogleApi(trimmedKey, currentModelRef.current);
    }, 600);

    return () => clearTimeout(timer);
  }, [isOpen, settings.geminiApiKey, loadModelsFromGoogleApi]);

  if (!isOpen) return null;

  const handleModelSelectChange = (value: string) => {
    if (value === CUSTOM_MODEL_OPTION_VALUE) {
      setIsCustomModel(true);
      setCustomModelInput(normalizeGeminiModelId(settings.geminiModel));
      setCustomModelError(null);
    } else {
      setIsCustomModel(false);
      setCustomModelError(null);
      setSettings({ ...settings, geminiModel: value });
    }
  };

  const handleCustomModelInputChange = (value: string) => {
    setCustomModelInput(value);
    setCustomModelError(null);
    const normalized = normalizeGeminiModelId(value);
    if (normalized) {
      setSettings(prev => ({ ...prev, geminiModel: normalized }));
    }
  };

  const handleTestGasConnection = async () => {
    if (!settings.gasWebhookUrl) return;
    setTestingGas(true);
    setGasTestResult(null);
    try {
      const res = await testGasConnection(settings.gasWebhookUrl, settings.gasAccessToken);
      setGasTestResult(res);
    } catch (err: any) {
      setGasTestResult({ success: false, message: err.message });
    } finally {
      setTestingGas(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let finalModel = normalizeGeminiModelId(settings.geminiModel);
    if (isCustomModel) {
      finalModel = normalizeGeminiModelId(customModelInput);
      if (!finalModel) {
        setCustomModelError('カスタムモデル名を入力してください（例: gemini-3.9-flash）');
        return;
      }
    }

    onSave({
      ...settings,
      geminiApiKey: settings.geminiApiKey.trim(),
      geminiModel: finalModel,
      gasWebhookUrl: (settings.gasWebhookUrl || '').trim(),
      gasAccessToken: (settings.gasAccessToken || '').trim()
    });
    onClose();
  };

  // ドロップダウンの現在の選択値
  const selectValue = isCustomModel
    ? CUSTOM_MODEL_OPTION_VALUE
    : availableModels.some(m => m.id === settings.geminiModel)
      ? settings.geminiModel
      : CUSTOM_MODEL_OPTION_VALUE;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-800">アプリ設定 & クラウド連携</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              v2.9 (パスワード認証・セキュリティ強化)
            </span>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-indigo-600" />
              Google Gemini API キー
            </label>
            <input
              type="password"
              value={settings.geminiApiKey}
              onChange={e => setSettings({ ...settings, geminiApiKey: e.target.value })}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 border rounded-xl border-slate-300 font-mono"
            />
            <p className="text-[11px] text-slate-500">
              APIキーを入力すると、利用可能な最新AIモデル一覧をGoogle APIから自動取得します。
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="font-bold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                AI OCR & 営業リサーチモデル
              </label>
              <button
                type="button"
                onClick={() =>
                  loadModelsFromGoogleApi(
                    settings.geminiApiKey,
                    isCustomModel ? customModelInput : settings.geminiModel
                  )
                }
                disabled={loadingModels || !settings.geminiApiKey.trim()}
                className="text-[11px] text-indigo-600 hover:text-indigo-700 disabled:text-slate-400 font-bold flex items-center gap-1 transition-colors"
                title="Google APIから利用可能な最新モデル一覧を再取得"
              >
                <RefreshCw className={`w-3 h-3 ${loadingModels ? 'animate-spin' : ''}`} />
                {loadingModels ? 'モデル取得中...' : '最新モデル一覧を取得'}
              </button>
            </div>

            <select
              value={selectValue}
              onChange={e => handleModelSelectChange(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl border-slate-300 font-medium bg-white"
            >
              {apiModels.length > 0 ? (
                <optgroup label={`Google APIから自動取得済み (${apiModels.length}件)`}>
                  {apiModels.map(model => (
                    <option key={model.id} value={model.id}>
                      {model.displayName}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <optgroup label="プリセットモデル一覧">
                  {PRESET_GEMINI_MODELS.map(model => (
                    <option key={model.id} value={model.id}>
                      {model.displayName}
                    </option>
                  ))}
                </optgroup>
              )}
              <option value={CUSTOM_MODEL_OPTION_VALUE}>
                その他（手動入力 / カスタムモデル名）
              </option>
            </select>

            {modelFetchStatus && (
              <div
                className={`text-[11px] font-medium flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg border ${
                  modelFetchStatus.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {modelFetchStatus.type === 'success' ? (
                  <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                )}
                <span>{modelFetchStatus.message}</span>
              </div>
            )}

            {(isCustomModel || selectValue === CUSTOM_MODEL_OPTION_VALUE) && (
              <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200 space-y-1.5">
                <label className="font-bold text-indigo-900 flex items-center gap-1.5 text-[11px]">
                  <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                  カスタムモデル名（自由入力）
                </label>
                <input
                  type="text"
                  value={customModelInput}
                  onChange={e => handleCustomModelInputChange(e.target.value)}
                  placeholder="例: gemini-3.9-flash, gemini-4.0-pro"
                  className={`w-full px-3 py-2 border rounded-lg font-mono bg-white text-slate-800 ${
                    customModelError ? 'border-rose-400 focus:outline-rose-500' : 'border-indigo-300'
                  }`}
                />
                {customModelError ? (
                  <p className="text-[11px] text-rose-600 font-bold">{customModelError}</p>
                ) : (
                  <p className="text-[11px] text-indigo-700/80">
                    Googleが新モデルをリリースした際、ここにモデル名を入力して保存するだけで即座に切り替えられます。
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                Google Apps Script (GAS) Webhook URL
              </label>
              <input
                type="text"
                value={settings.gasWebhookUrl || ''}
                onChange={e => setSettings({ ...settings, gasWebhookUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3 py-2 border rounded-xl border-slate-300 font-mono bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                GAS アクセスパスワード（認証トークン）
              </label>
              <input
                type="password"
                value={settings.gasAccessToken || ''}
                onChange={e => setSettings({ ...settings, gasAccessToken: e.target.value })}
                placeholder="GAS側で設定した合言葉（パスワード）を入力"
                className="w-full px-3 py-2 border rounded-xl border-slate-300 font-mono bg-white"
              />
              <p className="text-[11px] text-slate-500">
                設定したパスワードがGAS側と一致しないアクセスを完全遮断します（第三者の閲覧防止）。
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleTestGasConnection}
                disabled={testingGas || !settings.gasWebhookUrl}
                className="text-[11px] text-indigo-600 hover:text-indigo-700 font-bold flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${testingGas ? 'animate-spin' : ''}`} />
                接続・認証テスト実行
              </button>
              {gasTestResult && (
                <span className={`text-[11px] font-bold ${gasTestResult.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {gasTestResult.message}
                </span>
              )}
            </div>
          </div>

          {onUploadAllCards && (
            <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-900">スプレッドシートへ全件送信</span>
                <button
                  type="button"
                  onClick={onUploadAllCards}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
                >
                  端末の全名刺 ({totalCardsCount}件) を送信
                </button>
              </div>
              <p className="text-[11px] text-indigo-600/80">
                端末内に保存されているすべての名刺データを、Googleスプレッドシートへ一括書き込み（アップロード）します。
              </p>
            </div>
          )}

          {onCleanupDuplicates && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">重複名刺の整理・統合</span>
                <button
                  type="button"
                  onClick={onCleanupDuplicates}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold transition-colors"
                >
                  重複を統合・整理する
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                同じ人物（会社名＋氏名が一致）の名刺が複数ある場合、最新の1枚に自動統合します。
              </p>
            </div>
          )}

          {onCleanupOrphanImages && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">未リンク写真の自動削除</span>
                <button
                  type="button"
                  onClick={onCleanupOrphanImages}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-xs font-bold transition-colors"
                >
                  不要な写真を削除
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                スプレッドシートやアプリの名刺にリンクしていない、Google Drive 上の不要な名刺写真ゴミファイルを自動検知して削除します。
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={onResetData}
              className="text-rose-500 hover:text-rose-600 text-[11px] font-bold"
            >
              ローカルデータを初期化
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4" /> 設定を保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
