// Export translated pages as TXT, DOCX, or print to PDF (keeps Arabic readable)
const Exporter = (() => {
  const build = doc => Object.keys(doc.trans).sort((a, b) => a - b).map(n =>
    `Page ${n}\n\n${doc.trans[n].translation}\n\nWazahat: ${doc.trans[n].explanation || ''}`).join('\n\n----------\n\n');
  const download = (blob, name) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const xml = s => s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return async (type, doc) => {
    const text = build(doc), name = doc.name.replace(/\.pdf$/i, '') + '-roman-urdu';
    if (!text) throw new Error('Translate at least one page before exporting.');
    if (type === 'txt') return download(new Blob([text], { type: 'text/plain;charset=utf-8' }), name + '.txt');
    if (type === 'pdf') { document.getElementById('print').textContent = text; return window.print(); }
    if (!window.JSZip) throw new Error('DOCX library did not load.');
    const zip = new JSZip(), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    zip.file('[Content_Types].xml', head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.file('_rels/.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    const body = text.split('\n').map(l => `<w:p><w:r><w:t xml:space="preserve">${xml(l)}</w:t></w:r></w:p>`).join('');
    zip.file('word/document.xml', head + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`);
    download(await zip.generateAsync({ type: 'blob' }), name + '.docx');
  };
})();
