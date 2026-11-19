/**
 * Translation engine, separate from the dictionary so the browser loads src/i18n/hi.json (about 700 KB) only for
 * visitors who switch to Hindi (LocaleProvider imports it on demand). Server code and the report use translate.js,
 * which binds this engine to the dictionary directly.
 *
 * createTranslator(hi) → (text) => Hindi text, or the original when there is no translation.
 * Exact authored messages first; explicit {variable} templates second. Never changes unknown text.
 */
export function createTranslator(hi) {
  const lowerCase = Object.fromEntries(Object.entries(hi).map(([key, value]) => [key.toLowerCase(), value]));
  const patterns = Object.entries(hi).filter(([key]) => key.includes('{')).map(([source, target]) => {
    const names = [];
    const escaped = source.split(/(\{\w+\})/).map((part) => {
      if (/^\{\w+\}$/.test(part)) { names.push(part.slice(1, -1)); return '(.+?)'; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
    return {regex: new RegExp(`^${escaped}$`), names, target, literal: source.replace(/\{\w+\}/g, '').length};
  }).sort((a, b) => b.literal - a.literal); // most specific template first, so "{plane}. {reading}" never shadows a fuller sentence

  return function translate(text) {
    if (typeof text !== 'string' || !/[A-Za-z]/.test(text)) return text;
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (!normalized) return text;
    let translated = hi[normalized] ?? lowerCase[normalized.toLowerCase()];
    if (translated === undefined) {
      for (const {regex, names, target} of patterns) {
        const match = regex.exec(normalized);
        if (match) { translated = target.replace(/\{(\w+)\}/g, (_, name) => translate(match[names.indexOf(name) + 1])); break; }
      }
    }
    if (translated === undefined && normalized.includes(', ')) {
      const parts = normalized.split(', '); const mapped = parts.map((part) => translate(part));
      if (mapped.some((part, i) => part !== parts[i])) translated = mapped.join(', ');
    }
    if (translated === undefined) return text;
    return text.match(/^\s*/)[0] + translated + text.match(/\s*$/)[0];
  };
}
