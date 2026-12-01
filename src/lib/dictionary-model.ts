import { z } from 'zod';

const link = z.string().max(2000).refine(value => {
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
});
const license = z.object({ name: z.string().max(300), url: link });
export const dictionarySchema = z.object({
  term: z.string().min(1).max(200),
  provider: z.enum(['Free Dictionary API', 'Princeton WordNet']),
  fetchedAt: z.string().datetime(),
  entries: z.array(z.object({
    word: z.string().max(300),
    phonetics: z.array(z.object({ text: z.string().max(1000) })),
    meanings: z.array(z.object({ partOfSpeech: z.string().max(300),
      definitions: z.array(z.object({ definition: z.string().min(1).max(20000), example: z.string().max(20000) })).min(1) })).min(1),
    sourceUrls: z.array(link), license: license.optional(),
  })).min(1),
}).refine(value => JSON.stringify(value).length <= 500000, 'Dictionary result too large');
export type DictionaryData = z.infer<typeof dictionarySchema>;

export function dictionaryText(data: DictionaryData) {
  return data.entries.flatMap(entry => entry.meanings.map(meaning =>
    `${entry.word} (${meaning.partOfSpeech})\n${meaning.definitions.map((sense, i) => `${i + 1}. ${sense.definition}`).join('\n')}`)).join('\n\n');
}
export function dictionaryPhonetic(data: DictionaryData) {
  return [...new Set(data.entries.flatMap(entry => entry.phonetics.map(item => item.text)).filter(Boolean))].join(' · ');
}
