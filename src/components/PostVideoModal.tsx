import { useEffect, useState } from 'react';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import slugify from 'slugify';
import { db } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { Sheet } from './Sheet';
import { checkQuote, LIMITS } from '../utils/moderation';
import { parseVideoLink, KIND_NAME, isShortLink } from '../utils/videoLink';

const CATS = ['Bài học cuộc sống', 'Ngẫm sự đời', 'Trưởng thành', 'Tình người', 'Tiền bạc và giá trị', 'Cố gắng', 'Chữa lành', 'Bình yên', 'Buông bỏ', 'Nhân quả'];

/** Người dùng dán link video ngắn của mình (YouTube Shorts, TikTok, Facebook Reels) kèm một câu ngẫm. */
export function PostVideoModal({ isOpen, onClose, onDone }: { isOpen: boolean; onClose: () => void; onDone: (m: string) => void }) {
  const { user, isAdmin } = useAuth();
  const [link, setLink] = useState('');
  const [text, setText] = useState('');
  const [cat, setCat] = useState('Ngẫm sự đời');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const v = parseVideoLink(link);

  // Link rút gọn từ điện thoại (vt.tiktok.com/..., facebook.com/share/r/...): nhờ máy chủ mở ra link đầy đủ
  useEffect(() => {
    const u = link.trim();
    if (v || !isShortLink(u)) return;
    let huy = false;
    setOpening(true);
    fetch('/api/link?u=' + encodeURIComponent(u)).then(r => r.json()).then(j => {
      if (!huy && j && j.url && parseVideoLink(j.url)) setLink(j.url);
    }).catch(() => {}).finally(() => { if (!huy) setOpening(false); });
    return () => { huy = true; };
  }, [link, v]);

  const submit = async () => {
    if (!user || busy) return;
    setErr('');
    if (!v) { setErr('Link chưa đúng. Hãy dán link video YouTube Shorts, TikTok hoặc Facebook Reels.'); return; }
    const bad = checkQuote(text);
    if (bad) { setErr(bad); return; }
    setBusy(true);
    try {
      if (!isAdmin) {
        const mine = await getDocs(query(collection(db, 'quotes'), where('authorId', '==', user.uid)));
        const since = Date.now() - 24 * 3600 * 1000;
        if (mine.docs.filter(d => (d.data().createdAt || 0) > since).length >= LIMITS.perDay) {
          setErr(`Mỗi người được đăng tối đa ${LIMITS.perDay} bài trong 24 giờ. Hẹn bạn ngày mai nhé!`); setBusy(false); return;
        }
      }
      await addDoc(collection(db, 'quotes'), {
        content: text.trim(), author: user.displayName || 'Bạn đọc', authorId: user.uid, authorDisplayName: user.displayName || '',
        authorPhotoURL: user.photoURL || '', category: cat, mood: 'Sâu sắc', isApproved: true, isFeatured: false, createdAt: Date.now(),
        views: 0, likes: 0, reportCount: 0, backgroundType: 'gradient', imageUrl: '', audioUrl: '',
        videoUrl: v.url, videoKind: v.kind, videoId: v.id,
        slug: slugify(text.trim().slice(0, 50), { lower: true, strict: true }) + '-' + Date.now().toString().slice(-6),
      });
      setLink(''); setText('');
      onDone('Đã đăng video! Xem trong tab Video.');
      onClose();
    } catch (e) {
      console.error(e);
      setErr('Chưa đăng được. Có thể nội dung có từ bị chặn, hãy sửa lại.');
    } finally { setBusy(false); }
  };

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Đăng video ngắn" tall>
      <p className="text-sm text-kem/70 leading-relaxed">Dán link video ngắn của bạn trên <b>YouTube Shorts</b>, <b>TikTok</b> hoặc <b>Facebook Reels</b>, kèm một câu ngẫm về video.</p>
      <label className="block text-xs uppercase tracking-widest text-kem/50 mt-5 mb-2">Link video</label>
      <input value={link} onChange={e => setLink(e.target.value)} inputMode="url" placeholder="https://www.tiktok.com/@ban/video/..."
        className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/10 outline-none focus:border-nang/60 text-kem placeholder:text-kem/35 select-text" />
      {link.trim() && <p className={`text-xs mt-1.5 ${v ? 'text-emerald-300' : opening ? 'text-kem/70' : 'text-rose-300'}`}>{v ? `✓ Video ${KIND_NAME[v.kind]}` : opening ? 'Đang mở link rút gọn…' : 'Chưa nhận ra link này'}</p>}
      <label className="block text-xs uppercase tracking-widest text-kem/50 mt-5 mb-2">Câu ngẫm về video ({LIMITS.minLen}–{LIMITS.maxLen} ký tự)</label>
      <textarea value={text} onChange={e => setText(e.target.value)} rows={3} maxLength={LIMITS.maxLen} placeholder="Video này nhắc mình điều gì?"
        className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/10 outline-none focus:border-nang/60 text-kem placeholder:text-kem/35 select-text font-serif" />
      <label className="block text-xs uppercase tracking-widest text-kem/50 mt-5 mb-2">Chủ đề</label>
      <div className="flex flex-wrap gap-2">
        {CATS.map(c => <button key={c} onClick={() => setCat(c)} className={`px-3 py-1.5 rounded-full text-sm border ${cat === c ? 'bg-kem text-reu border-kem' : 'border-white/15 bg-white/5'}`}>{c}</button>)}
      </div>
      {err && <p className="mt-4 text-sm text-rose-300">{err}</p>}
      <button onClick={submit} disabled={busy || !v || text.trim().length < LIMITS.minLen}
        className="mt-6 w-full py-3 rounded-full bg-kem text-reu font-semibold disabled:opacity-40">{busy ? 'Đang đăng...' : 'Đăng video'}</button>
      <p className="mt-3 text-[11px] text-kem/45 text-center">Video có nội dung xấu sẽ bị ẩn khi có người báo cáo.</p>
    </Sheet>
  );
}
