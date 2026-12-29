// Real translation goes through YOUR server. Without one, a clearly marked demo runs.
const Translator = (() => {
  const words = { and: 'aur', is: 'hai', are: 'hain', the: '', of: 'ka', in: 'mein', knowledge: 'ilm',
    book: 'kitab', said: 'farmaya', we: 'hum', you: 'aap', not: 'nahi', with: 'ke saath', for: 'ke liye',
    this: 'yeh', that: 'woh', good: 'achha', learn: 'seekhna', read: 'parhna', heart: 'dil' };
  // Kept unchanged: {verses}, «hadith», [references], Arabic script
  const keep = /(\{[^}]*\}|«[^»]*»|\[[^\]]*\]|[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]+)/;
  function demo(text) {
    const out = text.split(keep).map((part, i) => i % 2 ? part :
      part.replace(/[A-Za-z]+/g, w => Object.hasOwn(words, w.toLowerCase()) ? words[w.toLowerCase()] : w)).join('');
    return { translation: '[DEMO – not a real translation]\n' + out,
      explanation: 'Demo mode mein asli wazahat nahi banti. Settings mein apna server address likhein.' };
  }
  return {
    demo,
    async translate(text, style, url, code) {
      if (!url) return demo(text);
      const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(90000),
        headers: { 'Content-Type': 'application/json', 'X-Access-Code': code },
        body: JSON.stringify({ text, style }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.translation) throw new Error(data.error || 'Server error ' + res.status);
      return data;
    }
  };
})();
