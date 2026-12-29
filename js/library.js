// IndexedDB storage for documents and reading progress
const Library = (() => {
  let db;
  const open = () => db ? Promise.resolve(db) : new Promise((ok, no) => {
    const r = indexedDB.open('asaan-mutala', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
    r.onsuccess = () => ok(db = r.result);
    r.onerror = () => no(r.error);
  });
  const run = async (mode, fn) => {
    const d = await open();
    return new Promise((ok, no) => {
      const t = d.transaction('docs', mode), r = fn(t.objectStore('docs'));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  };
  return {
    save: doc => run('readwrite', s => s.put(doc)),
    get: id => run('readonly', s => s.get(id)),
    all: () => run('readonly', s => s.getAll()),
    remove: id => run('readwrite', s => s.delete(id))
  };
})();
