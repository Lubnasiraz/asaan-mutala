// PDF.js: open, draw pages, read the text layer
const PDFReader = (() => {
  let pdf, task;
  return {
    get pages() { return pdf ? pdf.numPages : 0; },
    async load(blob) {
      if (!window.pdfjsLib) throw new Error('PDF.js did not load. Check your internet connection.');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const next = await pdfjsLib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
      if (pdf) pdf.destroy();
      pdf = next;
    },
    async render(n, canvas, zoom) {
      const page = await pdf.getPage(n);
      if (task) task.cancel();
      const base = page.getViewport({ scale: 1 });
      const fit = Math.max(280, canvas.parentElement.clientWidth - 20) / base.width;
      const view = page.getViewport({ scale: fit * zoom });
      canvas.width = view.width; canvas.height = view.height;
      task = page.render({ canvasContext: canvas.getContext('2d'), viewport: view });
      try { await task.promise; } catch (e) { if (e.name !== 'RenderingCancelledException') throw e; }
    },
    async text(n) {
      const c = await (await pdf.getPage(n)).getTextContent();
      return c.items.map(i => i.str + (i.hasEOL ? '\n' : '')).join('').trim();
    },
    async image(n) {
      const page = await pdf.getPage(n), view = page.getViewport({ scale: 2 });
      const c = document.createElement('canvas');
      c.width = view.width; c.height = view.height;
      await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
      return c;
    }
  };
})();
