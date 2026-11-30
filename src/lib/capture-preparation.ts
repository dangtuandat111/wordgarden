import nlp from 'compromise';
import { z } from 'zod';
import { applyDictionary, enrichEntry, lookupDictionary } from './dictionary';
import type { DictionaryData } from './dictionary-model';
import { clearStaleDictionary, normalizeDictionaryTerm, type EntryInput } from './model';
import { lexicalSenses, wordnetDictionary } from './wordnet';

export type PreparationMode = 'auto' | 'whole' | 'words';
export type PreparedItem = { input: EntryInput; surface: string; kind: 'word' | 'phrase' | 'manual'; explanation: string; warnings: string[] };
export type CapturePlan = { selection: string; normalized: string; items: PreparedItem[]; warnings: string[] };
export class PreparationError extends Error {}
export function preparationNeedsReview(plan: CapturePlan) {
  return plan.items.length !== 1 || plan.items.some(item => normalizeDictionaryTerm(item.input.term) !== normalizeDictionaryTerm(cleanStoredTerm(plan.selection)) ||
    item.warnings.some(warning => warning.startsWith('Có thể') || warning.startsWith('Từ xuất hiện')));
}

export function cleanTypography(value: string) {
  return value.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/[‘’ʼ]/g, "'").replace(/[‐‑‒–—]/g, '-').replace(/[^\S\n]+/g, ' ').trim();
}
const tokenPattern = /[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*(?:\+{1,2}|#)?/gu;
export function cleanStoredTerm(value: string) {
  const clean = cleanTypography(value).replace(/\s+/g, ' ');
  // Strip surrounding decoration, preserving internal apostrophes, hyphens, C++/C#.
  return clean.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, '').trim();
}
const analysisSchema = z.array(z.object({ terms: z.array(z.object({ text: z.string(), normal: z.string(),
  tags: z.array(z.string()), root: z.string().nullish(),
})) }));
type Analysis = z.infer<typeof analysisSchema>[number]['terms'][number];
function analyze(text: string): Analysis[] {
  const doc = nlp(cleanTypography(text)); doc.compute('root');
  return analysisSchema.parse(doc.json()).flatMap(sentence => sentence.terms).flatMap(term => {
    const parts = [...term.text.matchAll(tokenPattern)];
    return parts.map(part => ({ ...term, text: part[0], normal: part[0].toLowerCase(), ...(parts.length > 1 ? { root: undefined } : {}) }));
  });
}
type Token = { surface: string; term: string; start: number; end: number; tags: string[]; warnings: string[] };
const canonicalBe = new Set(['am', 'is', 'are', 'was', 'were', 'been', 'being']);
export async function prepareCapture(input: EntryInput, mode: PreparationMode = 'auto', remote = false): Promise<CapturePlan> {
  if (input.term.length > 200) throw new PreparationError('Chọn tối đa 200 ký tự; app không cắt bỏ phần còn lại.');
  const text = cleanTypography(input.term);
  const matches = [...text.matchAll(tokenPattern)];
  if (!matches.length) throw new PreparationError('Chưa tìm thấy từ để lưu trong phần được chọn.');
  if (matches.length > 30) throw new PreparationError('Chọn tối đa 30 từ mỗi lần để xem lại trước khi lưu.');
  const selected = analyze(text);
  const context = input.content.sentence ? analyze(input.content.sentence) : [];
  const starts: number[] = [];
  for (let at = 0; at <= context.length - matches.length; at++) {
    if (matches.every((match, i) => normalizeDictionaryTerm(match[0]) === normalizeDictionaryTerm(context[at + i].normal))) starts.push(at);
  }
  const tokens: Token[] = [];
  for (const [i, match] of matches.entries()) {
    const contexts = starts.map(at => context[at + i]);
    const consistent = contexts.length && contexts.every(item => item.root === contexts[0].root && item.tags.includes('Verb') === contexts[0].tags.includes('Verb'));
    const info = consistent ? contexts[0] : selected[i];
    const warnings: string[] = [];
    const surface = match[0];
    const proper = info?.tags.includes('Acronym') || (info?.tags.some(tag => ['ProperNoun', 'Person', 'Place', 'Organization'].includes(tag)) && !(await lexicalSenses(surface.toLowerCase())).length);
    let term = proper || surface === 'I' ? surface : surface.toLowerCase();
    const canInflect = !surface.includes("'") && (info?.tags.includes('Verb') || (info?.tags.includes('Plural') && !proper));
    const root = info?.tags.includes('Verb') && canonicalBe.has(term.toLowerCase()) ? 'be' : info?.root;
    if (canInflect && root && normalizeDictionaryTerm(root) !== normalizeDictionaryTerm(term)) {
      const evidence = await lexicalSenses(root);
      if (evidence.length) {
        if (!consistent && (await lexicalSenses(term)).some(sense => sense.pos !== 'v')) warnings.push('Có thể là từ loại khác. Xem lại dạng gốc theo câu bạn đang đọc.');
        term = root;
      } else warnings.push(`Chưa xác nhận được dạng gốc “${root}”; giữ nguyên để bạn xem lại.`);
    }
    if (contexts.length > 1 && !consistent) warnings.push('Từ xuất hiện nhiều lần với cách dùng khác nhau trong câu; hãy kiểm tra dạng gốc.');
    tokens.push({ surface, term, start: match.index!, end: match.index! + surface.length, tags: info?.tags || [], warnings });
  }
  const items: PreparedItem[] = [];
  const manual = !!input.definition.trim() || !!input.content.meaningVi || !!input.content.phonetic;
  if (manual && tokens.length > 1 && mode === 'words') throw new PreparationError('Hãy bỏ nghĩa/phiên âm đã nhập cho cả đoạn trước khi tách, để tránh gán nhầm nghĩa đó cho từng từ.');
  let onlinePhrase: { term: string; dictionary: DictionaryData } | undefined;
  if (remote && mode === 'auto' && !manual && tokens.length > 1 && tokens.length <= 8 && !/[.!?;,:/\n]/.test(text)) {
    const candidates = [...new Set([tokens.map(token => token.surface.toLowerCase()).join(' '), tokens.map(token => token.term.toLowerCase()).join(' ')])];
    // Confirm newer phrases that are missing from the bundled WordNet lexicon.
    for (const term of candidates) {
      if ((await lexicalSenses(term)).length) break;
      const result = await lookupDictionary(term);
      if (result.status === 'ok' && result.dictionary.entries.some(entry => normalizeDictionaryTerm(entry.word).replace(/[-_]/g, ' ') === normalizeDictionaryTerm(term))) {
        onlinePhrase = { term, dictionary: result.dictionary }; break;
      }
      if (result.status === 'unavailable' || result.status === 'rate-limited') break;
    }
  }
  const originalTokens = [...input.term.matchAll(tokenPattern)];
  for (let at = 0; at < tokens.length;) {
    let count = 1, kind: PreparedItem['kind'] = 'word', chosen = tokens[at].term;
    if (onlinePhrase) {
      count = tokens.length; chosen = onlinePhrase.term; kind = 'phrase';
    } else if (mode === 'whole' || (manual && tokens.length > 1)) {
      count = tokens.length; chosen = cleanStoredTerm(text); kind = manual ? 'manual' : 'phrase';
    } else if (mode !== 'words') {
      // Longest lexical match wins; punctuation/newlines mark selection boundaries.
      for (let size = Math.min(8, tokens.length - at); size >= 2; size--) {
        const span = tokens.slice(at, at + size);
        if (span.slice(1).some((token, j) => /[.!?;,:/\n]/.test(text.slice(span[j].end, token.start)))) continue;
        const raw = span.map(token => token.surface.toLowerCase()).join(' ');
        const base = span.map(token => token.term.toLowerCase()).join(' ');
        if ((await lexicalSenses(raw)).length) { chosen = raw; count = size; kind = 'phrase'; break; }
        if (base !== raw && (await lexicalSenses(base)).length) { chosen = base; count = size; kind = 'phrase'; break; }
      }
      // NLP-recognized particles stay grouped even when the lexical database lacks them.
      if (count === 1 && tokens[at].tags.includes('PhrasalVerb') && !tokens[at].tags.includes('Particle')) {
        let end = at + 1;
        while (end < tokens.length && tokens[end].tags.includes('Particle') && !/[.!?;,:/\n]/.test(text.slice(tokens[end - 1].end, tokens[end].start))) end++;
        if (end > at + 1) { count = end - at; chosen = tokens.slice(at, end).map(token => token.term).join(' '); kind = 'phrase'; }
      }
    }
    const span = tokens.slice(at, at + count);
    const surface = text.slice(span[0].start, span.at(-1)!.end);
    const warnings = span.flatMap(token => token.warnings);
    const changed = normalizeDictionaryTerm(surface) !== normalizeDictionaryTerm(chosen);
    const explanation = kind === 'manual' ? 'Giữ cả mục vì bạn đã nhập nghĩa/phiên âm thủ công.' : mode === 'whole' ? 'Bạn chọn giữ nguyên toàn bộ như một cụm.' : kind === 'phrase' ?
      `Giữ cả cụm có nghĩa riêng${changed ? `; dạng gốc của “${surface}” là “${chosen}”` : ''}.` : changed ? `Dạng gốc đề xuất: “${surface}” → “${chosen}”.` : 'Từ riêng; đã chuẩn hóa cách viết.';
    let prepared = clearStaleDictionary({ ...structuredClone(input), term: chosen });
    const observed = originalTokens.length === tokens.length ? input.term.slice(originalTokens[at].index!, originalTokens[at + count - 1].index! + originalTokens[at + count - 1][0].length) : surface;
    prepared.content.capture = { selection: input.term, surface: observed, base: chosen, kind, explanation };
    if (!prepared.content.sentence && tokens.length > 1) prepared.content.sentence = input.term;
    const dictionary = onlinePhrase?.dictionary || await wordnetDictionary(normalizeDictionaryTerm(chosen));
    if (dictionary && !prepared.content.dictionary && !prepared.definition.trim()) prepared = applyDictionary(prepared, dictionary);
    if (!dictionary && !prepared.content.dictionary) warnings.push('Chưa có nghĩa trong từ điển cục bộ. Bạn có thể nhập/sửa hoặc thử nguồn trực tuyến.');
    if (!items.some(item => normalizeDictionaryTerm(item.input.term) === normalizeDictionaryTerm(chosen))) items.push({ input: prepared, surface, kind, explanation, warnings });
    at += count;
  }
  if (remote) {
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(3, items.length) }, async () => {
      while (next < items.length) {
        const item = items[next++];
        const enriched = await enrichEntry(item.input, true); item.input = enriched.input;
        if (item.input.content.dictionary) item.warnings = item.warnings.filter(warning => !warning.startsWith('Chưa có nghĩa'));
        else if (enriched.result) item.warnings.push(enriched.result.message);
      }
    }));
  }
  return { selection: input.term, normalized: text, items, warnings: ['Phân tích tự động có thể nhầm từ loại/cụm từ; bạn có thể sửa từng thẻ hoặc đổi cách tách trước khi lưu.'] };
}
