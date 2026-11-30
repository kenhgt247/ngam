import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flag, X } from 'lucide-react';
import { addDoc, collection, doc, increment, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Quote } from '../types';
import { REPORT_REASONS } from '../utils/moderation';
import { useLocalStorage } from '../hooks/useLocalStorage';

/** Báo cáo một câu vi phạm. Đủ số lượt báo cáo thì câu tự ẩn chờ admin xem. */
export function ReportSheet({ quote, isOpen, onClose, onDone }: { quote: Quote; isOpen: boolean; onClose: () => void; onDone: (msg: string) => void }) {
  const [reported, setReported] = useLocalStorage<string[]>('ngam_reported', []);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const already = reported.includes(quote.id);

  const send = async () => {
    if (!reason || busy) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'reports'), {
        quoteId: quote.id, slug: quote.slug || '', content: quote.content.slice(0, 300),
        reason, note: note.trim().slice(0, 200), userId: auth.currentUser?.uid || '', createdAt: Date.now(),
      });
      await updateDoc(doc(db, 'quotes', quote.id), { reportCount: increment(1) }).catch(() => {});
      setReported([...reported, quote.id].slice(-500));
      setReason(''); setNote('');
      onDone('Cảm ơn bạn đã báo cáo. NGẪM sẽ xem xét sớm.');
      onClose();
    } catch (e) {
      console.error('Lỗi gửi báo cáo', e);
      onDone('Chưa gửi được báo cáo, thử lại sau nhé.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 text-slate-800 shadow-2xl"
            initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold flex items-center gap-2"><Flag className="w-5 h-5 text-rose-500" /> Báo cáo câu này</h3>
              <button onClick={onClose} className="p-1 text-slate-400" aria-label="Đóng"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-sm text-slate-500 line-clamp-2 mb-4">“{quote.content}”</p>
            {already ? (
              <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3">Bạn đã báo cáo câu này rồi. Cảm ơn bạn!</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {REPORT_REASONS.map(r => (
                    <button key={r} onClick={() => setReason(r)}
                      className={`px-3 py-2 rounded-xl border text-sm text-left ${reason === r ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200'}`}>{r}</button>
                  ))}
                </div>
                <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={200} rows={2} placeholder="Ghi chú thêm (không bắt buộc)"
                  className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-slate-400" />
                <button onClick={send} disabled={!reason || busy}
                  className="mt-4 w-full py-3 rounded-full bg-rose-600 text-white font-medium disabled:opacity-40">{busy ? 'Đang gửi...' : 'Gửi báo cáo'}</button>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
