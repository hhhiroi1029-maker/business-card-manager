import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
}

/**
 * PDF内部の ImageXObject ビットマップを直接取得してCanvasに実体化
 */
export async function convertPdfToJpegAndCrop(
  file: File,
  boxes: [number, number, number, number][]
): Promise<{ fullImageDataUrl: string; croppedImages: string[]; width: number; height: number }> {
  try {
    const arrayBuffer = await file.arrayBuffer();

    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      cMapPacked: true
    });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    let finalCanvas: HTMLCanvasElement | null = null;

    // 1. オペレータリストから埋め込み画像オブジェクトを直接抽出
    const ops = await page.getOperatorList();
    let imageObj: any = null;

    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      const args = ops.argsArray[i];
      // paintImageXObject または paintInlineImageXObject を検出
      if (fn === (pdfjsLib as any).OPS?.paintImageXObject || fn === 82 || fn === 83) {
        const imgName = args[0];
        if (imgName && page.objs) {
          imageObj = await new Promise((resolve) => {
            page.objs.get(imgName, (data: any) => resolve(data));
          });
          if (imageObj) break;
        }
      }
    }

    if (imageObj && imageObj.data && imageObj.width && imageObj.height) {
      // 生ピクセルデータからCanvasを直接生成
      finalCanvas = document.createElement('canvas');
      finalCanvas.width = imageObj.width;
      finalCanvas.height = imageObj.height;
      const ctx = finalCanvas.getContext('2d');
      if (ctx) {
        const imgData = ctx.createImageData(imageObj.width, imageObj.height);
        const srcData = imageObj.data;
        const dest = imgData.data;

        if (imageObj.kind === 1 || srcData.length === imageObj.width * imageObj.height) {
          // グレースケール/1ビット
          for (let i = 0, j = 0; i < srcData.length; i++, j += 4) {
            const val = srcData[i];
            dest[j] = val;
            dest[j + 1] = val;
            dest[j + 2] = val;
            dest[j + 3] = 255;
          }
        } else if (srcData.length === imageObj.width * imageObj.height * 3) {
          // RGB
          for (let i = 0, j = 0; i < srcData.length; i += 3, j += 4) {
            dest[j] = srcData[i];
            dest[j + 1] = srcData[i + 1];
            dest[j + 2] = srcData[i + 2];
            dest[j + 3] = 255;
          }
        } else {
          // RGBA
          dest.set(srcData);
        }
        ctx.putImageData(imgData, 0, 0);
      }
    }

    // フォールバック: 通常のViewport描画
    if (!finalCanvas) {
      const viewport = page.getViewport({ scale: 2.0 });
      finalCanvas = document.createElement('canvas');
      finalCanvas.width = Math.floor(viewport.width);
      finalCanvas.height = Math.floor(viewport.height);
      const ctx = finalCanvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
      await page.render({ canvasContext: ctx, viewport: viewport } as any).promise;
    }

    const fullImageDataUrl = finalCanvas.toDataURL('image/jpeg', 0.92);

    // 2. 各名刺の切り出し
    const croppedImages: string[] = [];
    if (boxes.length > 0) {
      for (const box of boxes) {
        const [ymin, xmin, ymax, xmax] = box;
        const cropX = Math.max(0, (xmin / 1000) * finalCanvas.width);
        const cropY = Math.max(0, (ymin / 1000) * finalCanvas.height);
        const cropW = Math.min(finalCanvas.width - cropX, ((xmax - xmin) / 1000) * finalCanvas.width);
        const cropH = Math.min(finalCanvas.height - cropY, ((ymax - ymin) / 1000) * finalCanvas.height);

        if (cropW > 10 && cropH > 10) {
          const cropCanvas = document.createElement('canvas');
          cropCanvas.width = cropW;
          cropCanvas.height = cropH;
          const cropCtx = cropCanvas.getContext('2d');
          if (cropCtx) {
            cropCtx.drawImage(finalCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            croppedImages.push(cropCanvas.toDataURL('image/jpeg', 0.92));
          } else {
            croppedImages.push(fullImageDataUrl);
          }
        } else {
          croppedImages.push(fullImageDataUrl);
        }
      }
    }

    return {
      fullImageDataUrl,
      croppedImages,
      width: finalCanvas.width,
      height: finalCanvas.height
    };
  } catch (err: any) {
    console.error('PDF画像オブジェクト抽出エラー:', err);
    throw new Error(`PDF画像オブジェクト抽出エラー: ${err.message}`);
  }
}

export async function cropCardImageFromNormalizedBox(
  imageDataUrl: string,
  box2d: [number, number, number, number]
): Promise<string> {
  return new Promise((resolve) => {
    if (!imageDataUrl || !imageDataUrl.startsWith('data:image')) {
      resolve('');
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const [ymin, xmin, ymax, xmax] = box2d;
        const imgW = img.naturalWidth || img.width;
        const imgH = img.naturalHeight || img.height;

        const cropX = Math.max(0, (xmin / 1000) * imgW);
        const cropY = Math.max(0, (ymin / 1000) * imgH);
        const cropW = Math.min(imgW - cropX, ((xmax - xmin) / 1000) * imgW);
        const cropH = Math.min(imgH - cropY, ((ymax - ymin) / 1000) * imgH);

        if (cropW <= 0 || cropH <= 0) {
          resolve(imageDataUrl);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = cropW;
        canvas.height = cropH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageDataUrl);
          return;
        }

        ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(imageDataUrl);
      }
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
}