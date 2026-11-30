'use client';

import type { DictionaryData } from '@/lib/dictionary-model';
import { safeUrl } from '@/lib/model';

function Attribution({ name, url }: { name: string; url: string }) {
  const href = safeUrl(url);
  return href ? <a href={href} target="_blank" rel="noreferrer">{name}</a> : null;
}
export function DictionaryDetails({ data }: { data: DictionaryData }) {
  return <section className="dictionary-details" aria-label="Toàn bộ nghĩa và phiên âm">
    <div className="dictionary-heading"><span className="field-caption">TOÀN BỘ NGHĨA & PHIÊN ÂM</span><small>{data.provider}</small></div>
    {data.entries.map((entry, index) => <div className="dictionary-entry" key={index}>
      {data.entries.length > 1 && <h4>{entry.word} · Mục {index + 1}</h4>}
      {entry.phonetics.map((phonetic, i) => <div className="dictionary-pronunciation" key={i}>
        {phonetic.text && <span>{phonetic.text}</span>}
      </div>)}
      {entry.meanings.map((meaning, i) => <div className="dictionary-meaning" key={i}><strong>{meaning.partOfSpeech}</strong><ol>{meaning.definitions.map((sense, j) => <li key={j}>{sense.definition}</li>)}</ol></div>)}
      <div className="dictionary-attribution">{entry.sourceUrls.map(url => <Attribution key={url} name="Nguồn định nghĩa" url={url}/>)} {entry.license && <Attribution {...entry.license}/>}</div>
    </div>)}
    <small>Nghĩa theo nguồn từ điển, chưa chọn theo câu gốc. <Attribution name={data.provider} url={data.provider === 'Princeton WordNet' ? 'https://wordnet.princeton.edu/' : 'https://dictionaryapi.dev/'}/></small>
  </section>;
}
