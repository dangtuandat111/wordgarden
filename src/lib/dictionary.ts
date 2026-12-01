import { z } from 'zod';
import { dictionarySchema, dictionaryPhonetic, type DictionaryData } from './dictionary-model';
import { clearStaleDictionary, normalizeDictionaryTerm, type EntryInput } from './model';
import { wordnetDictionary } from './wordnet';

const rawLicense = z.object({ name: z.string(), url: z.string() });
const responseSchema = z.array(z.object({
  word: z.string(), phonetic: z.string().optional(),
  phonetics: z.array(z.object({ text: z.string().optional() })).default([]),
  meanings: z.array(z.object({ partOfSpeech: z.string(), definitions: z.array(z.object({
    definition: z.string().min(1), example: z.string().optional(),
  })).min(1) })).min(1),
  sourceUrls: z.array(z.string()).default([]), license: rawLicense.optional(),
})).min(1);
function https(value = '') {
  try { const url = new URL(value.startsWith('//') ? `https:${value}` : value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
}
function license(value?: z.infer<typeof rawLicense>) {
  const url = https(value?.url); return value && url ? { name: value.name, url } : undefined;
}
export function parseDictionary(raw: unknown, term: string): DictionaryData {
  const entries = responseSchema.parse(raw).map(entry => {
    const phonetics = entry.phonetics.filter(item => item.text).map(item => ({ text: item.text! }));
    if (entry.phonetic && !phonetics.some(item => item.text === entry.phonetic)) {
      phonetics.unshift({ text: entry.phonetic });
    }
    return { word: entry.word, phonetics, meanings: entry.meanings.map(meaning => ({
      partOfSpeech: meaning.partOfSpeech, definitions: meaning.definitions.map(sense => ({ definition: sense.definition, example: sense.example || '' })),
    })), sourceUrls: entry.sourceUrls.map(value => https(value)).filter(Boolean),
    ...(license(entry.license) ? { license: license(entry.license) } : {}) };
  });
  return dictionarySchema.parse({ term: normalizeDictionaryTerm(term), provider: 'Free Dictionary API', fetchedAt: new Date().toISOString(), entries });
}
export type LookupResult = { status: 'ok'; dictionary: DictionaryData; message: string } |
  { status: 'not-found' | 'unavailable' | 'rate-limited'; message: string };
const cache = new Map<string, { until: number; result: LookupResult }>();
const pending = new Map<string, Promise<LookupResult>>();
export async function lookupDictionary(term: string): Promise<LookupResult> {
  const key = normalizeDictionaryTerm(term);
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return structuredClone(hit.result);
  const running = pending.get(key);
  if (running) return structuredClone(await running);
  const promise = fetchDictionary(key);
  pending.set(key, promise);
  try {
    const result = await promise;
    if (cache.size >= 200) cache.delete(cache.keys().next().value!);
    cache.set(key, { until: Date.now() + (result.status === 'ok' ? 86400000 : 60000), result });
    return structuredClone(result);
  } finally { pending.delete(key); }
}
async function fetchDictionary(term: string): Promise<LookupResult> {
  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`, {
      headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(6000), redirect: 'error', cache: 'no-store',
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 404) return { status: 'not-found', message: 'Từ điển miễn phí chưa có từ/cụm từ này. Bạn vẫn có thể nhập nghĩa thủ công.' };
      if (response.status === 429) return { status: 'rate-limited', message: 'Từ điển đang giới hạn lượt tra. Hãy thử lại sau.' };
      throw new Error('Dictionary unavailable');
    }
    if (!response.body) throw new Error('Empty dictionary response');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let body = '', bytes = 0;
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > 500000) throw new Error('Dictionary response too large');
        body += decoder.decode(chunk.value, { stream: true });
      }
      body += decoder.decode();
    } finally { await reader.cancel(); reader.releaseLock(); }
    return { status: 'ok', dictionary: parseDictionary(JSON.parse(body), term), message: 'Đã bổ sung toàn bộ nghĩa có trong nguồn từ điển miễn phí.' };
  } catch {
    return { status: 'unavailable', message: 'Chưa lấy được nghĩa từ từ điển miễn phí. Từ và câu gốc vẫn được lưu; bạn có thể thử lại sau.' };
  }
}

export async function enrichEntry(input: EntryInput, force = false): Promise<{ input: EntryInput; result?: LookupResult }> {
  input = clearStaleDictionary(input);
  if (force && input.content.dictionary?.provider === 'Princeton WordNet') {
    const content = { ...input.content }; delete content.dictionary;
    input = { ...input, definition: content.definitionSource === 'Princeton WordNet' ? '' : input.definition, content };
  }
  if (input.content.dictionary || (!force && input.definition.trim())) return { input };
  let result = await lookupDictionary(input.term);
  if (result.status !== 'ok') {
    try {
      const dictionary = await wordnetDictionary(normalizeDictionaryTerm(input.term));
      if (dictionary) result = { status: 'ok', dictionary, message: 'Đã bổ sung nghĩa từ Princeton WordNet (nguồn miễn phí).' };
    } catch { /* Provider failure must not block saving. */ }
  }
  if (result.status !== 'ok') return { input, result };
  return { input: applyDictionary(input, result.dictionary), result };
}
export function applyDictionary(input: EntryInput, dictionary: DictionaryData): EntryInput {
  const content = { ...input.content, dictionary };
  if (!content.phonetic) content.phonetic = dictionaryPhonetic(dictionary).slice(0, 200);
  if (!content.partOfSpeech) content.partOfSpeech = [...new Set(dictionary.entries.flatMap(entry => entry.meanings.map(item => item.partOfSpeech)))].join(', ').slice(0, 100);
  let definition = input.definition;
  if (!definition.trim()) {
    definition = dictionary.entries[0].meanings[0].definitions[0].definition.slice(0, 3000);
    content.definitionSource = dictionary.provider;
    if (!content.dictionaryUrl) content.dictionaryUrl = dictionary.entries.flatMap(entry => entry.sourceUrls)[0] || 'https://dictionaryapi.dev/';
  }
  return { ...input, definition, content };
}
