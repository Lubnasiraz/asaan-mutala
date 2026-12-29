// Tesseract.js OCR for scanned pages
const OCR = {
  async read(canvas, lang, onProgress) {
    if (!window.Tesseract) throw new Error('Tesseract.js did not load. Check your internet connection.');
    const worker = await Tesseract.createWorker(lang, 1, {
      logger: m => { if (m.status === 'recognizing text') onProgress(m.progress); }
    });
    try { return (await worker.recognize(canvas)).data.text.trim(); }
    finally { await worker.terminate(); }
  }
};
