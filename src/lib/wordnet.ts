import WordPOS, { type WordNetSense } from 'wordpos';
import { dictionarySchema, type DictionaryData } from './dictionary-model';

const lexicon = new WordPOS({ stopwords: false });
const cache = new Map<string, Promise<WordNetSense[]>>();
export async function lexicalSenses(term: string): Promise<WordNetSense[]> {
  const key = term.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '_');
  let result = cache.get(key);
  if (!result) {
    if (cache.size >= 500) cache.delete(cache.keys().next().value!);
    result = lexicon.lookup(key).catch(error => { cache.delete(key); throw error; });
    cache.set(key, result);
  }
  return result;
}
export async function wordnetDictionary(term: string): Promise<DictionaryData | undefined> {
  const senses = await lexicalSenses(term);
  if (!senses.length) return undefined;
  const parts: Record<string, string> = { n: 'noun', v: 'verb', a: 'adjective', s: 'adjective', r: 'adverb' };
  const meanings = new Map<string, { definition: string; example: string }[]>();
  for (const sense of senses) {
    const partOfSpeech = parts[sense.pos] || sense.pos;
    const definitions = meanings.get(partOfSpeech) || [];
    if (!definitions.some(item => item.definition === sense.def)) definitions.push({ definition: sense.def, example: sense.exp?.join(' ') || '' });
    meanings.set(partOfSpeech, definitions);
  }
  return dictionarySchema.parse({ term, provider: 'Princeton WordNet', fetchedAt: new Date().toISOString(), entries: [{
    word: term, phonetics: [], meanings: [...meanings].map(([partOfSpeech, definitions]) => ({ partOfSpeech, definitions })),
    sourceUrls: ['https://wordnet.princeton.edu/'],
    license: { name: 'WordNet license', url: 'https://wordnet.princeton.edu/license-and-commercial-use' },
  }] });
}
