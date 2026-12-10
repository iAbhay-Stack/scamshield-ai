import { imageDimensions } from './image-header';

const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_IMAGE_MB = 5;

export async function readImage(file: File, kind: 'qr' | 'screenshot') {
  if (!TYPES.includes(file.type)) throw new Error('type');
  if (!file.size || file.size > MAX_IMAGE_MB * 1024 * 1024) throw new Error('size');
  const header = imageDimensions(new Uint8Array(await file.arrayBuffer()), file.type);
  if (!header?.width || !header.height) throw new Error('type');
  if (header.width * header.height > 24_000_000 || Math.max(header.width, header.height) > 10_000) throw new Error('size');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  try {
    if (bitmap.width * bitmap.height > 24_000_000) throw new Error('size');
    const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('unreadable');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (kind === 'qr') {
      const { default: jsQR } = await import('jsqr');
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      return jsQR(data, canvas.width, canvas.height, { inversionAttempts: 'attemptBoth' })?.data ?? '';
    }
    const { createWorker } = await import('tesseract.js');
    let expired = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => { expired = true; reject(new Error('timeout')); }, 30_000);
    });
    const setup = createWorker(['eng', 'hin'], 1, {
      cacheMethod: 'none', workerBlobURL: false, workerPath: '/ocr/worker.min.js',
      corePath: '/ocr/tesseract-core-lstm.wasm.js', langPath: '/ocr',
    }).then(async worker => {
      if (expired) await worker.terminate();
      return worker;
    });
    let worker: Awaited<typeof setup> | undefined;
    try {
      worker = await Promise.race([setup, deadline]);
      return (await Promise.race([worker.recognize(canvas), deadline])).data.text;
    } finally {
      clearTimeout(timer);
      await worker?.terminate();
    }
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
