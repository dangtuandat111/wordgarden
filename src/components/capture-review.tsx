'use client';

import { useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import type { CapturePlan, PreparationMode } from '@/lib/capture-preparation';
import { clearStaleDictionary, type EntryInput } from '@/lib/model';
import { DictionaryDetails } from './dictionary-details';

export function CaptureReview({ plan, busy, error, onBack, onClose, onPrepare, onSave }: {
  plan: CapturePlan; busy: boolean; error: string; onBack: () => void; onClose: () => void;
  onPrepare: (mode: PreparationMode) => void; onSave: (entries: EntryInput[]) => Promise<void>;
}) {
  const [items, setItems] = useState(plan.items.map(item => ({ ...item, selected: true })));
  const [saveError, setSaveError] = useState('');
  const selected = items.filter(item => item.selected);
  return <div className="modal-backdrop no-print" onClick={() => !busy && onClose()}><section className="modal capture-review" role="dialog" aria-modal="true" aria-labelledby="capture-review-title" onClick={e => e.stopPropagation()}>
    <div className="modal-top"><span className="eyebrow">CHUẨN HÓA TRƯỚC KHI LƯU</span><button className="icon-button" disabled={busy} title="Đóng" onClick={onClose}><X size={20}/></button></div>
    <h2 id="capture-review-title">Xem lại các thẻ.</h2><p className="capture-selection">Đã copy: <q>{plan.selection}</q></p>
    <p className="subtitle">Mỗi từ/cụm được chọn sẽ thành một thẻ riêng. Câu gốc và nguồn được giữ lại.</p>
    <div className="button-row capture-modes"><button className="secondary" disabled={busy} onClick={() => onPrepare('auto')}>Tự nhận diện cụm</button><button className="secondary" disabled={busy} onClick={() => onPrepare('whole')}>Giữ nguyên cả cụm</button><button className="secondary" disabled={busy} onClick={() => onPrepare('words')}>Tách từng từ</button></div>
    <div className="editor-scroll"><p className="capture-warning">{plan.warnings.join(' ')}</p>
      {items.map((item, index) => <article className="prepared-card" key={index}>
        <label className="capture-select"><input type="checkbox" checked={item.selected} disabled={busy} onChange={e => setItems(previous => previous.map((value, at) => at === index ? { ...value, selected: e.target.checked } : value))}/><strong>Thẻ {index + 1} · {item.kind === 'word' ? 'Từ riêng' : 'Cụm từ'}</strong></label>
        <label>Từ/cụm thứ {index + 1}<input value={item.input.term} maxLength={200} disabled={busy} onChange={e => setItems(previous => previous.map((value, at) => {
          if (at !== index) return value;
          const input = clearStaleDictionary({ ...value.input, term: e.target.value });
          if (input.content.capture) input.content.capture = { ...input.content.capture, base: input.term };
          return { ...value, input };
        }))}/></label>
        <p className="capture-explanation">{item.explanation}</p>
        {item.input.content.phonetic && <p className="word-pronunciation">{item.input.content.phonetic}</p>}
        <p className="capture-definition">{item.input.definition || 'Chưa có nghĩa từ nguồn. Bạn vẫn có thể giữ thẻ và bổ sung sau.'}</p>
        {item.input.content.dictionary && <details open={item.kind === 'phrase'}><summary>Xem toàn bộ nghĩa và phiên âm</summary><DictionaryDetails data={item.input.content.dictionary}/></details>}
        {item.warnings.map((warning, i) => <p className="capture-warning" key={i}>{warning}</p>)}
      </article>)}
      {(error || saveError) && <div className="notice danger" role="alert">{error || saveError}</div>}
    </div>
    <div className="modal-footer"><button className="text-button" disabled={busy} onClick={onBack}>Quay lại chỉnh nội dung</button><button className="primary" disabled={busy || !selected.length || selected.some(item => !item.input.term.trim())} onClick={async () => {
      setSaveError(''); try { await onSave(selected.map(item => item.input)); } catch (err) { setSaveError((err as Error).message); }
    }}>{busy ? <Loader2 className="spin" size={17}/> : <Check size={17}/>} Lưu {selected.length} thẻ</button></div>
  </section></div>;
}
