// On-device screenshot text extraction using Tesseract.js (lazy-loaded on demand).
// Used when the server AI key is not connected so screenshot checks still work.

export async function extractTextFromImage(imageSource, onProgress) {
  const { createWorker } = await import('tesseract.js');
  let worker;
  try {
    worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          onProgress?.(Math.round(m.progress * 100));
        }
      },
    });
    const { data } = await worker.recognize(imageSource);
    return String(data?.text || '').replace(/\n{3,}/g, '\n\n').trim();
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        /* ignore cleanup errors */
      }
    }
  }
}
