// 画像処理・Canvas切り出し・PDFレンダリングサービス
import * as pdfjsLib from 'pdfjs-dist';

// pdfjs-dist のワーカー設定
try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
} catch (e) {
  console.warn('PDF.js worker setup fallback:', e);
}

/**
 * 画像ファイルをDataURLに変換
 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Image要素をロード
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * box_2d [ymin, xmin, ymax, xmax] (0〜1000の正規化値) から画像をトリミングしてDataURLとして出力
 */
export async function cropImageByBox2d(
  imageSrc: string,
  box2d: [number, number, number, number]
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context が取得できませんでした');

  const [ymin, xmin, ymax, xmax] = box2d;
  
  const naturalWidth = img.naturalWidth;
  const naturalHeight = img.naturalHeight;

  // 余白パディング（2%）
  const paddingY = (ymax - ymin) * 0.02;
  const paddingX = (xmax - xmin) * 0.02;

  const cropY = Math.max(0, ((ymin - paddingY) / 1000) * naturalHeight);
  const cropX = Math.max(0, ((xmin - paddingX) / 1000) * naturalWidth);
  const cropHeight = Math.min(naturalHeight - cropY, (((ymax + paddingY) - (ymin - paddingY)) / 1000) * naturalHeight);
  const cropWidth = Math.min(naturalWidth - cropX, (((xmax + paddingX) - (xmin - paddingX)) / 1000) * naturalWidth);

  canvas.width = Math.max(10, Math.round(cropWidth));
  canvas.height = Math.max(10, Math.round(cropHeight));

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.drawImage(
    img,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * PDFファイルを各ページの画像DataURL配列に変換
 */
export async function convertPdfToImages(file: File): Promise<string[]> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const images: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await (page.render as any)({
      canvasContext: ctx,
      viewport: viewport,
      canvas: canvas
    }).promise;

    images.push(canvas.toDataURL('image/jpeg', 0.9));
  }

  return images;
}

/**
 * Gemini送信用に画像を適正サイズ（長辺1600px程度）に縮小
 */
export async function resizeImageForGemini(dataUrl: string, maxDim: number = 1600): Promise<{ base64: string; mimeType: string }> {
  const img = await loadImage(dataUrl);
  let width = img.naturalWidth;
  let height = img.naturalHeight;

  if (width > maxDim || height > maxDim) {
    if (width > height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context error');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
  const base64 = resizedDataUrl.split(',')[1];
  return { base64, mimeType: 'image/jpeg' };
}