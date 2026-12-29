// App controller: connects the buttons to the modules
const $ = id => document.getElementById(id);
let doc = null, page = 1, zoom = 1, busy = false;
const prefs = (() => { try { return JSON.parse(localStorage.getItem('am-prefs')) || {}; } catch { return {}; } })();
const setPref = (k, v) => { prefs[k] = v; try { localStorage.setItem('am-prefs', JSON.stringify(prefs)); } catch {} };
const say = msg => $('status').textContent = msg;

// Runs one long task at a time, with loading bar and error message
async function task(label, fn) {
  if (busy) return say('Please wait for the current task to finish.');
  busy = true; say(label); $('bar').hidden = false; $('bar').removeAttribute('value');
  document.querySelectorAll('button, #file, #pageNo, #marks').forEach(b => b.disabled = true);
  try { const msg = await fn(); say(msg || ''); }
  catch (e) { console.error(e); say('Could not finish: ' + e.message); }
  finally { busy = false; $('bar').hidden = true; document.querySelectorAll('button, #file, #pageNo, #marks').forEach(b => b.disabled = false); }
}
const save = () => { doc.page = page; doc.at = Date.now(); return Library.save(doc); };
async function pageText(n) {
  if (!doc.texts[n]) doc.texts[n] = await PDFReader.text(n);
  return doc.texts[n];
}
async function show(n) {
  page = Math.min(Math.max(1, Math.trunc(n) || 1), doc.pages);
  await PDFReader.render(page, $('canvas'), zoom);
  const t = doc.trans[page];
  $('en').textContent = await pageText(page) || 'No text found. This page is a scan: press "OCR this page" or "Translate page".';
  $('ur').textContent = t ? t.translation : 'Press "Translate page" to see Roman Urdu here.';
  $('notes').textContent = t && $('mode').value === 'study' ? 'Asaan wazahat:\n' + t.explanation : '';
  $('pageNo').value = page; $('pageNo').max = doc.pages;
  $('readBar').value = page / doc.pages;
  $('info').textContent = `${doc.name} — page ${page} of ${doc.pages}`;
  $('mark').textContent = doc.marks.includes(page) ? 'Remove bookmark' : 'Bookmark page';
  $('marks').replaceChildren(new Option('Bookmarks', ''), ...doc.marks.map(m => new Option('Page ' + m, m)));
  await save(); setPref('last', doc.id);
}
async function openDoc(record) {
  await PDFReader.load(record.blob);
  doc = record; doc.pages = PDFReader.pages; zoom = 1;
  $('reader').hidden = false;
  await show(doc.page || 1);
}
async function listLibrary() {
  const docs = (await Library.all()).sort((a, b) => b.at - a.at);
  $('library').replaceChildren(...docs.map(d => {
    const li = document.createElement('li');
    li.textContent = `${d.name} (page ${d.page} of ${d.pages})`;
    const btn = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; li.append(b); };
    btn('Open', () => task('Opening…', async () => openDoc(await Library.get(d.id)).then(() => '')));
    btn('Delete', () => {
      if (!confirm('Delete this document and its translations?')) return;
      task('Deleting…', async () => {
        await Library.remove(d.id);
        if (doc && doc.id === d.id) { doc = null; $('reader').hidden = true; }
        await listLibrary(); return 'Deleted.';
      });
    });
    return li;
  }));
  if (!docs.length) $('library').textContent = 'No saved documents yet. Upload a PDF to start.';
}
function upload(file) {
  if (!file) return;
  if (!/\.pdf$/i.test(file.name)) return say('Please choose a PDF file.');
  task('Opening PDF…', async () => {
    const id = file.name + ':' + file.size;
    await openDoc(await Library.get(id) || { id, name: file.name, blob: file, page: 1, texts: {}, trans: {}, marks: [] });
    await listLibrary();
    return `${doc.name}: ${doc.pages} pages, saved in this browser.`;
  });
}
$('file').onchange = e => { upload(e.target.files[0]); e.target.value = ''; };
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(type => $('drop').addEventListener(type, e => {
  e.preventDefault();
  $('drop').classList.toggle('over', type === 'dragenter' || type === 'dragover');
  if (type === 'drop') upload(e.dataTransfer.files[0]);
}));
const go = n => task('Loading page…', () => show(n));
$('prev').onclick = () => go(page - 1);
$('next').onclick = () => go(page + 1);
$('pageNo').onchange = e => go(+e.target.value);
$('marks').onchange = e => e.target.value && go(+e.target.value);
$('zoomIn').onclick = () => { zoom = Math.min(3, zoom + .25); go(page); };
$('zoomOut').onclick = () => { zoom = Math.max(.5, zoom - .25); go(page); };
$('mark').onclick = () => {
  doc.marks = doc.marks.includes(page) ? doc.marks.filter(m => m !== page) : [...doc.marks, page].sort((a, b) => a - b);
  go(page);
};
$('find').onclick = () => task('Searching…', async () => {
  const q = $('query').value.trim().toLowerCase();
  if (!q) return 'Type a word to search.';
  for (let i = 1; i <= doc.pages; i++) {
    const n = (page - 1 + i) % doc.pages + 1;
    if ((await pageText(n)).toLowerCase().includes(q)) { await show(n); return `Found on page ${n}.`; }
  }
  return 'Not found. Scanned pages need OCR before they can be searched.';
});
$('query').onkeydown = e => { if (e.key === 'Enter') $('find').click(); };
$('ocr').onclick = () => task('Reading the scan… first use downloads language data.', async () => {
  const text = await OCR.read(await PDFReader.image(page), $('ocrLang').value, p => $('bar').value = p);
  if (!text) return 'OCR found no text on this page.';
  doc.texts[page] = text; delete doc.trans[page];
  await show(page); return 'OCR done. Check the text for mistakes, especially Arabic.';
});
async function translatePage(n) {
  let text = await pageText(n);
  if (!text) { // scanned page: run OCR first
    text = doc.texts[n] = await OCR.read(await PDFReader.image(n), $('ocrLang').value, () => {});
  }
  if (!text) return false;
  doc.trans[n] = await Translator.translate(text, $('style').value, prefs.api, prefs.code || '');
  await save(); return true;
}
$('translate').onclick = () => task('Translating…', async () => {
  if (!await translatePage(page)) return 'No text found on this page.';
  await show(page); return prefs.api ? 'Translated. Verify religious text against the original.' : 'Demo output only.';
});
$('translateAll').onclick = () => {
  if (!confirm(`Translate all ${doc.pages} pages? A real server may charge you for this.`)) return;
  task('Translating all pages…', async () => {
    let skipped = 0;
    for (let n = 1; n <= doc.pages; n++) {
      say(`Translating page ${n} of ${doc.pages}…`); $('bar').value = n / doc.pages;
      if (!await translatePage(n)) skipped++;
    }
    await show(page); return `Done. ${skipped} pages without text were skipped.`;
  });
};
document.querySelectorAll('[data-export]').forEach(b => b.onclick = () =>
  task('Preparing export…', () => Exporter(b.dataset.export, doc)));
$('resume').onclick = () => task('Opening…', async () => {
  const d = prefs.last && await Library.get(prefs.last);
  if (!d) return 'Nothing to continue yet.';
  await openDoc(d);
});
// Settings are applied now and remembered
const apply = {
  theme: v => document.documentElement.dataset.theme = v,
  mode: v => { $('text').dataset.mode = v; const t = doc && doc.trans[page];
    $('notes').textContent = t && v === 'study' ? 'Asaan wazahat:\n' + t.explanation : ''; },
  size: v => document.documentElement.style.setProperty('--size', v + 'px'),
  spacing: v => document.documentElement.style.setProperty('--space', v),
  style: () => {}, ocrLang: () => {}
};
for (const [id, fn] of Object.entries(apply)) {
  if (prefs[id]) $(id).value = prefs[id];
  fn($(id).value);
  $(id).addEventListener('input', e => { setPref(id, e.target.value); fn(e.target.value); });
}
$('api').value = prefs.api || ''; $('code').value = prefs.code || '';
$('saveApi').onclick = () => {
  const url = $('api').value.trim();
  if (url && !/^(https:\/\/|http:\/\/localhost)/.test(url)) return say('The server address must start with https://');
  setPref('api', url); setPref('code', $('code').value);
  say(url ? 'Server saved.' : 'Demo mode is on.');
};
listLibrary().catch(e => say('Library unavailable in this browser: ' + e.message));
