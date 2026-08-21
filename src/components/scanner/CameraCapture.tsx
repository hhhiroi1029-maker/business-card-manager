import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, X, AlertCircle } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageDataUrl: string) => void;
  onCancel: () => void;
}

export const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let currentStream: MediaStream | null = null;

    async function startCamera() {
      setIsLoading(true);
      setError(null);

      try {
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }

        const constraints: MediaStreamConstraints = {
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        };

        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        currentStream = mediaStream;
        setStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await videoRef.current.play();
        }
      } catch (err: any) {
        console.error('Camera access error:', err);
        setError('カメラへのアクセスに失敗しました。カメラの利用権限を許可してください。');
      } finally {
        setIsLoading(false);
      }
    }

    startCamera();

    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [facingMode]);

  const handleCapture = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);

    // カメラストリーム停止
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }

    onCapture(dataUrl);
  };

  const toggleFacingMode = () => {
    setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div className="relative w-full h-full bg-black flex flex-col justify-between overflow-hidden rounded-2xl">
      {/* 上部バー */}
      <div className="absolute top-0 left-0 right-0 z-20 p-4 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
        <span className="text-white text-xs font-semibold bg-black/40 px-3 py-1 rounded-full backdrop-blur-sm">
          名刺をフレーム内に収めてください (複数枚も同時認識可)
        </span>
        <button
          onClick={onCancel}
          className="p-2 text-white/80 hover:text-white bg-black/40 hover:bg-black/60 rounded-full backdrop-blur-sm"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* ビデオ画面 */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-10 text-white gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
            <span className="text-sm">カメラ起動中...</span>
          </div>
        )}

        {error ? (
          <div className="p-6 text-center text-rose-300 max-w-sm space-y-3">
            <AlertCircle className="w-10 h-10 mx-auto text-rose-400" />
            <p className="text-sm">{error}</p>
            <button
              onClick={onCancel}
              className="px-4 py-2 bg-slate-800 text-white text-xs rounded-xl hover:bg-slate-700"
            >
              閉じる
            </button>
          </div>
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}

        {/* ガイド枠線 */}
        <div className="absolute inset-8 border-2 border-white/30 border-dashed rounded-2xl pointer-events-none flex items-center justify-center">
          <div className="text-white/40 text-[11px] font-medium tracking-wide">
            1〜5枚の名刺を並べて撮影できます
          </div>
        </div>
      </div>

      {/* 下部コントロール */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-6 flex items-center justify-around bg-gradient-to-t from-black/80 to-transparent">
        <button
          type="button"
          onClick={toggleFacingMode}
          className="p-3 text-white/90 hover:text-white bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-sm transition-colors"
          title="カメラ切替"
        >
          <RefreshCw className="w-5 h-5" />
        </button>

        {/* シャッターボタン */}
        <button
          type="button"
          onClick={handleCapture}
          className="w-18 h-18 rounded-full border-4 border-white bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all shadow-lg flex items-center justify-center"
          title="撮影"
        >
          <Camera className="w-8 h-8 text-white" />
        </button>

        <div className="w-11" /> {/* スペーサー */}
      </div>
    </div>
  );
};