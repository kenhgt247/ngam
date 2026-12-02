import { useCallback, useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { collection, query, where, getDocs, limit, orderBy, updateDoc, doc, increment, setDoc, deleteDoc } from 'firebase/firestore';
import { Home, Compass, Plus, Clapperboard, BookOpen, PenLine, Video as VideoIcon, Search, X, Link2, ImageDown, Copy, Repeat, Music, Flag, Smartphone, Info, ChevronUp, Bell, Trash2 } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { Quote } from '../types';
import { quotes as fallbackQuotes } from '../data/quotes';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useAuth } from '../hooks/useAuth';
import { UserMenu, loginGoogle } from '../components/UserMenu';
import { LogoButton, AboutSheet } from '../components/Brand';
import { ReportSheet } from '../components/ReportSheet';
import { CommentsSheet } from '../components/CommentsSheet';
import { PostQuoteModal } from '../components/PostQuoteModal';
import { Sheet, SheetItem } from '../components/Sheet';
import { QuoteSlide, VideoSlide, EmbedSlide, ActionRail } from '../components/Slides';
import { PostVideoModal } from '../components/PostVideoModal';
import { hidden, todayQuote, shuffle, cap, bgOf, freshFirst, markSeen } from '../utils/feed';
import { speak, stopSpeak, canSpeak } from '../utils/speak';
import { shareQuoteImage } from '../utils/shareImage';
import { stripAccents } from '../utils/moderation';
import { pushSupported, subscribePush } from '../utils/push';

const CATS = ['Châm ngôn cuộc sống', 'Bài học cuộc sống', 'Ngẫm sự đời', 'Trưởng thành', 'Cô đơn', 'Buông bỏ', 'Cố gắng', 'Động lực',
  'Thức tỉnh', 'Chữa lành', 'Tình người', 'Tiền bạc và giá trị', 'Im lặng', 'Nhân quả', 'Bình yên'];
const MOODS = ['Trầm lắng', 'Tích cực', 'Buồn', 'Bình yên', 'Sâu sắc', 'Động lực', 'Ngẫm sự đời'];
const norm = (s: string) => stripAccents(s || '').toLowerCase();
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const ss = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string) => { try { sessionStorage.setItem(k, '1'); } catch {} } };

function localFallback(): Quote[] {
  return fallbackQuotes.map(q => ({ ...q, isApproved: true, createdAt: 0, views: 0, likes: 0, backgroundType: 'gradient', slug: q.id })) as Quote[];
}

export default function HomePage() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [all, setAll] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'home' | 'video'>(location.pathname.startsWith('/video') ? 'video' : 'home');
  const [filter, setFilter] = useState<{ category?: string; mood?: string }>({});
  const [startId, setStartId] = useState<string | null>(null);
  const [feed, setFeed] = useState<Quote[]>([]);
  const [active, setActive] = useState(0);
  const feedRef = useRef<HTMLDivElement>(null);
  const viewed = useRef(new Set<string>());

  const [liked, setLiked] = useLocalStorage<string[]>('ngam_liked', []);
  const [favorites, setFavorites] = useLocalStorage<Quote[]>('ngam_favorites', []);
  const [likeDelta, setLikeDelta] = useState<Record<string, number>>({});
  const [musicOn, setMusicOn] = useState(true);
  const [autoplay, setAutoplay] = useState(false);
  const [muted, setMuted] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [sheet, setSheet] = useState<'' | 'explore' | 'search' | 'share' | 'more' | 'sotay' | 'login' | 'install' | 'post'>('');
  const [isCommentsOpen, setCommentsOpen] = useState(false);
  const [isReportOpen, setReportOpen] = useState(false);
  const [isAboutOpen, setAboutOpen] = useState(false);
  const [isPostOpen, setPostOpen] = useState(false);
  const [isPostVideoOpen, setPostVideoOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [intro, setIntro] = useState(!ss.get('ngam_intro'));
  const [showHint, setShowHint] = useState(!ss.get('ngam_hint'));
  const [installTip, setInstallTip] = useState(false);
  const deferredPrompt = useRef<any>(null);

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2200); };

  // ---- tải câu (lưu bản sao để mở được khi mất mạng)
  const load = useCallback(async () => {
      try {
        // 500 câu bất kỳ + 40 câu mới nhất (cần chỉ mục isApproved + createdAt; chưa có thì bỏ qua, không lỗi)
        const [snap, moi] = await Promise.all([
          getDocs(query(collection(db, 'quotes'), where('isApproved', '==', true), limit(500))),
          getDocs(query(collection(db, 'quotes'), where('isApproved', '==', true), orderBy('createdAt', 'desc'), limit(40))).catch(e => { console.warn('Chưa có chỉ mục câu mới:', e?.message); return null; }),
        ]);
        const seenIds = new Set<string>();
        const list = [...(moi ? moi.docs : []), ...snap.docs].filter(d => !seenIds.has(d.id) && (seenIds.add(d.id), true)).map(d => ({ id: d.id, ...d.data() } as Quote));
        if (list.length) {
          setAll(list);
          try { localStorage.setItem('ngam_cache', JSON.stringify(list.slice(0, 300).map(q => ({ ...q, imageUrl: (q.imageUrl || '').startsWith('data:') ? '' : q.imageUrl })))); } catch {}
        } else setAll(localFallback());
      } catch (e) {
        console.error('Không tải được câu:', e);
        try { const c = JSON.parse(localStorage.getItem('ngam_cache') || '[]'); setAll(c.length ? c : localFallback()); } catch { setAll(localFallback()); }
      } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // ---- dựng danh sách vuốt
  const visible = useMemo(() => all.filter(q => !hidden(q)), [all]);
  const videos = useMemo(() => visible.filter(q => q.videoUrl).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), [visible]);
  const today = useMemo(() => todayQuote(visible), [visible]);

  const buildFeed = useCallback(() => {
    if (tab === 'video') return videos;
    let list = visible;
    if (filter.category) list = list.filter(q => norm(q.category) === norm(filter.category!));
    if (filter.mood) list = list.filter(q => norm(q.mood) === norm(filter.mood!));
    const first: Quote[] = [];
    const pick = (id?: string | null, s?: string) => list.find(q => (id && q.id === id) || (s && (q.slug === s || q.id === s)));
    const start = pick(startId) || (slug && !filter.category && !filter.mood ? pick(null, slug) : undefined);
    if (start) first.push(start);
    else if (!filter.category && !filter.mood) {
      first.push(...freshFirst(list));               // bài mới đăng (3 ngày) mà máy này chưa xem: lên đầu, mới nhất trước
      if (today && !first.includes(today)) first.push(today);
    }
    return [...first, ...shuffle(list.filter(q => !first.includes(q)))];
  }, [tab, visible, videos, filter, startId, slug, today]);

  useEffect(() => {
    if (loading) return;
    setFeed(buildFeed());
    setActive(0);
    feedRef.current?.scrollTo({ top: 0 });
  }, [loading, buildFeed]);

  const cur = feed[active];
  useEffect(() => { if (cur && tab === 'home') markSeen(cur.id); }, [cur, tab]);   // đã thấy bài mới này thì lần sau thôi đẩy lên đầu

  // ---- vuốt: biết đang ở câu nào, nạp thêm khi gần hết
  const onScroll = () => {
    const el = feedRef.current; if (!el) return;
    const i = Math.round(el.scrollTop / el.clientHeight);
    if (i !== active) {
      setActive(i);
      if (showHint && i > 0) { setShowHint(false); ss.set('ngam_hint'); }
      if (tab === 'home' && i >= feed.length - 3 && visible.length > 1 && !filter.category && !filter.mood) setFeed(f => [...f, ...shuffle(visible)]);
      if (i === 4 && !isStandalone() && !localStorage.getItem('ngam_install_seen')) setInstallTip(true);
    }
  };

  useEffect(() => {
    stopSpeak(); setSpeakingId(null);
    if (cur && cur.id.length > 5 && !viewed.current.has(cur.id)) {
      viewed.current.add(cur.id);
      updateDoc(doc(db, 'quotes', cur.id), { views: increment(1) }).catch(() => {});
    }
    if (cur && tab === 'home' && location.pathname.startsWith('/quote/')) window.history.replaceState(null, '', '/quote/' + (cur.slug || cur.id));
  }, [cur?.id]);

  // tự chuyển câu
  useEffect(() => {
    if (!autoplay || tab !== 'home') return;
    const t = setTimeout(() => { const el = feedRef.current; if (el) el.scrollTo({ top: (active + 1) * el.clientHeight, behavior: 'smooth' }); }, 9000);
    return () => clearTimeout(t);
  }, [autoplay, active, tab]);

  // màn chào "Một phút chiêm nghiệm" (một lần mỗi lần vào trang)
  useEffect(() => { if (intro && !loading) { const t = setTimeout(() => { setIntro(false); ss.set('ngam_intro'); }, 2300); return () => clearTimeout(t); } }, [intro, loading]);

  // Android: giữ lời mời cài ứng dụng
  useEffect(() => {
    const h = (e: any) => { e.preventDefault(); deferredPrompt.current = e; };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  // ---- hành động
  const isLiked = !!cur && liked.includes(cur.id);
  const isSaved = !!cur && favorites.some(f => f.id === cur.id);
  const like = () => {
    if (!cur) return;
    const on = !isLiked;
    setLiked(on ? [...liked, cur.id].slice(-2000) : liked.filter(x => x !== cur.id));
    setLikeDelta(d => ({ ...d, [cur.id]: (d[cur.id] || 0) + (on ? 1 : -1) }));
    if (cur.id.length > 5) updateDoc(doc(db, 'quotes', cur.id), { likes: increment(on ? 1 : -1) }).catch(() => {});
  };
  const save = async () => {
    if (!cur) return;
    if (isSaved) { setFavorites(favorites.filter(f => f.id !== cur.id)); showToast('Đã bỏ khỏi sổ tay'); }
    else { setFavorites([{ ...cur, imageUrl: (cur.imageUrl || '').startsWith('data:') ? '' : cur.imageUrl }, ...favorites].slice(0, 300)); showToast('Đã lưu vào sổ tay'); }
    if (auth.currentUser && cur.id.length > 5) {
      const ref = doc(db, 'favorites', `${auth.currentUser.uid}_${cur.id}`);
      (isSaved ? deleteDoc(ref) : setDoc(ref, { userId: auth.currentUser.uid, quoteId: cur.id, createdAt: Date.now() })).catch(() => {});
    }
  };
  const listen = () => {
    if (!cur) return;
    if (speakingId === cur.id) { stopSpeak(); setSpeakingId(null); return; }
    if (!canSpeak() || !speak(cur.content, () => setSpeakingId(null))) { showToast('Máy này chưa có giọng đọc tiếng Việt'); return; }
    setSpeakingId(cur.id);
  };
  const linkOf = (q: Quote) => `${window.location.origin}/quote/${q.slug || q.id}`;
  const shareLink = async () => {
    if (!cur) return; setSheet('');
    const url = linkOf(cur);
    if (navigator.share) { try { await navigator.share({ title: 'NGẪM', text: `“${cur.content}”`, url }); } catch {} }
    else { try { await navigator.clipboard.writeText(url); showToast('Đã sao chép link'); } catch {} }
  };
  const shareImg = async () => {
    if (!cur) return; setSheet(''); showToast('Đang tạo ảnh...');
    try { const r = await shareQuoteImage(cur); if (r === 'downloaded') showToast('Đã lưu ảnh'); } catch (e) { console.error(e); }
  };
  const copyQuote = async () => {
    if (!cur) return; setSheet('');
    try { await navigator.clipboard.writeText(`“${cur.content}” — ${cur.author || 'NGẪM'} (ngam.blog)`); showToast('Đã sao chép câu'); } catch {}
  };
  const openVideo = (q: Quote) => { setStartId(null); setTab('video'); setTimeout(() => {
    const i = videos.findIndex(v => v.id === q.id); const el = feedRef.current;
    if (el && i > 0) el.scrollTo({ top: i * el.clientHeight });
  }, 80); };
  const goHome = () => { setTab('home'); setFilter({}); setStartId(null); if (location.pathname !== '/') navigate('/'); feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); };
  const doInstall = async () => {
    localStorage.setItem('ngam_install_seen', '1'); setInstallTip(false);
    if (deferredPrompt.current) { deferredPrompt.current.prompt(); deferredPrompt.current = null; return; }
    setSheet('install');
  };
  const doPush = async () => {
    setSheet('');
    const r = await subscribePush();
    showToast(r === 'ok' ? 'Mỗi sáng NGẪM sẽ gửi bạn một câu 🌿' : r === 'ios-install' ? 'Trên iPhone, hãy cài NGẪM ra màn hình chính trước' : r === 'denied' ? 'Bạn đã tắt thông báo cho trang này' : 'Máy này chưa hỗ trợ thông báo');
    if (r === 'ios-install') setSheet('install');
  };

  const counts = useMemo(() => { const m: Record<string, number> = {}; for (const q of visible) { for (const k of ['category', 'mood'] as const) { const key = k + ':' + norm((q as any)[k] || ''); m[key] = (m[key] || 0) + 1; } } return m; }, [visible]);
  const count = (v: string, k: 'category' | 'mood') => counts[k + ':' + norm(v)] || 0;
  const catList = useMemo(() => {
    const seen = new Set(CATS.map(norm)); const extra: string[] = [];
    for (const q of visible) { const c = cap((q.category || '').trim()); if (c && !seen.has(norm(c))) { seen.add(norm(c)); extra.push(c); } }
    return [...CATS, ...extra].filter(c => count(c, 'category'));
  }, [visible, counts]);

  const searchResults = useMemo(() => {
    const t = norm(searchText.trim()); if (t.length < 2) return [];
    return visible.filter(q => norm(q.content + ' ' + q.author + ' ' + q.category).includes(t)).slice(0, 40);
  }, [searchText, visible]);

  if (loading) return (
    <div className="w-full h-[100dvh] flex flex-col items-center justify-center gap-5 bg-[#FDF8EC]">
      <img src="/logo-192.png" alt="NGẪM" className="w-28 h-28 rounded-full shadow-lg animate-pulse" />
      <p className="font-serif italic text-[#2E5E2B]">Một phút chiêm nghiệm</p>
    </div>
  );

  const filterLabel = filter.category || filter.mood;
  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-reu sm:max-w-[460px] sm:mx-auto sm:border-x sm:border-white/10 sm:shadow-2xl">
      {/* ---- danh sách vuốt dọc */}
      <div ref={feedRef} onScroll={onScroll} className="feed">
        {feed.map((q, i) => (
          <section key={q.id + '_' + i} className="slide bg-reu">
            {Math.abs(i - active) <= 2 && (tab === 'video'
              ? (q.videoKind
                ? <EmbedSlide q={q} active={i === active && !sheet && !isCommentsOpen} muted={muted} setMuted={setMuted} />
                : <VideoSlide q={q} active={i === active && !sheet && !isCommentsOpen} muted={muted} setMuted={setMuted} />)
              : <QuoteSlide q={q} active={i === active} today={!!today && q.id === today.id && i === 0 && !filterLabel} musicOn={musicOn} onOpenVideo={openVideo} />)}
            {i === 0 && showHint && tab === 'home' && feed.length > 1 && (
              <div className="absolute bottom-24 inset-x-0 flex flex-col items-center text-kem/80 pointer-events-none">
                <ChevronUp className="w-6 h-6 bob" />
                <span className="text-[11px] tracking-[0.35em] uppercase">Vuốt lên để đọc tiếp</span>
              </div>
            )}
          </section>
        ))}
        {!feed.length && (
          <section className="slide flex flex-col items-center justify-center text-center px-10 gap-4">
            <img src={bgOf({ id: 'trong' } as Quote)} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />
            <div className="relative">
              <Clapperboard className="w-10 h-10 mx-auto text-nang" />
              <p className="mt-4 font-serif text-xl text-kem">{tab === 'video' ? 'Video của ông Tư và bé Bin đang được làm' : 'Chưa có câu nào ở mục này'}</p>
              <p className="mt-2 text-sm text-kem/60">{tab === 'video' ? 'Quay lại sau ít hôm nhé.' : 'Thử chọn chủ đề khác.'}</p>
            </div>
          </section>
        )}
      </div>

      {/* ---- thanh trên */}
      <header className="absolute top-0 inset-x-0 z-40 px-4 safe-top pb-2 flex items-center justify-between bg-gradient-to-b from-black/40 to-transparent pointer-events-none">
        <div className="pointer-events-auto"><LogoButton onClick={() => setAboutOpen(true)} /></div>
        <div className="flex items-center gap-2 pointer-events-auto">
          <button onClick={() => setSheet('search')} className="w-10 h-10 rounded-full bg-black/25 backdrop-blur-md border border-white/15 flex items-center justify-center text-kem" aria-label="Tìm kiếm">
            <Search className="w-5 h-5" />
          </button>
          <UserMenu />
        </div>
      </header>
      {filterLabel && tab === 'home' && (
        <button onClick={() => setFilter({})} className="absolute z-40 left-1/2 -translate-x-1/2 top-[max(64px,calc(env(safe-area-inset-top)+56px))] flex items-center gap-1.5 px-3 py-1 rounded-full bg-la/90 text-kem text-xs font-medium">
          {cap(filterLabel)} <X className="w-3.5 h-3.5" />
        </button>
      )}

      {/* ---- cột nút bên phải */}
      {cur && (
        <ActionRail video={tab === 'video'} liked={isLiked} likes={(cur.likes || 0) + (likeDelta[cur.id] || 0)} saved={isSaved} speaking={speakingId === cur.id}
          onLike={like} onComment={() => setCommentsOpen(true)} onSave={save} onListen={listen} onShare={() => setSheet('share')} onMore={() => setSheet('more')} />
      )}

      {/* ---- thanh dưới */}
      <nav className="absolute bottom-0 inset-x-0 z-40 bg-gradient-to-t from-black/70 via-black/40 to-transparent pt-6 safe-bottom">
        <div className="grid grid-cols-5 items-end text-kem/75 text-[11px] font-medium">
          <TabBtn icon={<Home className="w-6 h-6" />} label="Hôm nay" on={tab === 'home' && !filterLabel} onClick={goHome} />
          <TabBtn icon={<Compass className="w-6 h-6" />} label="Khám phá" on={!!filterLabel && tab === 'home'} onClick={() => setSheet('explore')} />
          <div className="flex justify-center pb-1">
            <button onClick={() => (user ? setSheet('post') : setSheet('login'))} aria-label="Đăng câu của bạn"
              className="w-14 h-10 rounded-2xl bg-kem text-reu flex items-center justify-center shadow-lg active:scale-95 border-2 border-nang">
              <Plus className="w-6 h-6" strokeWidth={2.6} />
            </button>
          </div>
          <TabBtn icon={<Clapperboard className="w-6 h-6" />} label="Video" on={tab === 'video'} onClick={() => { setStartId(null); setTab('video'); }} />
          <TabBtn icon={<BookOpen className="w-6 h-6" />} label="Sổ tay" on={sheet === 'sotay'} onClick={() => setSheet('sotay')} />
        </div>
      </nav>

      {installTip && (
        <div className="absolute z-40 left-3 right-16 bottom-24 flex items-center gap-3 p-3 rounded-2xl bg-reu-2/95 border border-white/10 shadow-xl fade-in">
          <img src="/logo-96.png" alt="" className="w-10 h-10 rounded-full" />
          <button onClick={doInstall} className="flex-1 text-left text-sm"><b>Cài NGẪM lên màn hình chính</b><br /><span className="text-kem/60 text-xs">Mở nhanh như một ứng dụng</span></button>
          <button onClick={() => { setInstallTip(false); localStorage.setItem('ngam_install_seen', '1'); }} className="p-1 text-kem/50" aria-label="Đóng"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ---- màn chào */}
      {intro && (
        <div className="absolute inset-0 z-[80] flex flex-col items-center justify-center gap-5 bg-reu/95 transition-opacity" onClick={() => { setIntro(false); ss.set('ngam_intro'); }}>
          <img src="/logo-192.png" alt="NGẪM" className="w-24 h-24 rounded-full shadow-xl fade-in" />
          <p className="font-serif text-2xl text-kem fade-in">Một phút chiêm nghiệm</p>
          <p className="text-xs tracking-[0.3em] uppercase text-nang/80 fade-in">ngam.blog</p>
        </div>
      )}

      {toast && <div className="absolute z-[90] top-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-black/70 text-kem text-sm shadow-xl whitespace-nowrap">{toast}</div>}

      {/* ---- các bảng */}
      <Sheet isOpen={sheet === 'explore'} onClose={() => setSheet('')} title="Khám phá">
        <h3 className="text-xs uppercase tracking-widest text-kem/50 mb-3">Chủ đề</h3>
        <div className="flex flex-wrap gap-2">
          {catList.map(c => <button key={c} onClick={() => { setTab('home'); setStartId(null); setFilter({ category: c }); setSheet(''); }}
            className={`px-3.5 py-2 rounded-full text-sm border ${filter.category === c ? 'bg-kem text-reu border-kem' : 'border-white/15 bg-white/5'}`}>{c} <span className="opacity-50 text-xs">{count(c, 'category')}</span></button>)}
        </div>
        <h3 className="text-xs uppercase tracking-widest text-kem/50 mt-6 mb-3">Tâm trạng</h3>
        <div className="flex flex-wrap gap-2">
          {MOODS.filter(m => count(m, 'mood')).map(m => <button key={m} onClick={() => { setTab('home'); setStartId(null); setFilter({ mood: m }); setSheet(''); }}
            className={`px-3.5 py-2 rounded-full text-sm border ${filter.mood === m ? 'bg-kem text-reu border-kem' : 'border-white/15 bg-white/5'}`}>{m} <span className="opacity-50 text-xs">{count(m, 'mood')}</span></button>)}
        </div>
        {filterLabel && <button onClick={() => { setFilter({}); setSheet(''); }} className="mt-6 w-full py-3 rounded-full border border-white/20 text-sm">Bỏ lọc, xem tất cả</button>}
      </Sheet>

      <Sheet isOpen={sheet === 'search'} onClose={() => setSheet('')} title="Tìm câu" tall>
        <input autoFocus value={searchText} onChange={e => setSearchText(e.target.value)} placeholder="Gõ vài chữ, ví dụ: mẹ, tiền, im lặng..."
          className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/10 outline-none focus:border-nang/60 text-kem placeholder:text-kem/40 select-text" />
        <div className="mt-3">
          {searchResults.map(q => (
            <button key={q.id} onClick={() => { setFilter({}); setTab('home'); setStartId(q.id); setSheet(''); }} className="w-full text-left py-3 border-b border-white/5">
              <p className="font-serif text-[15px] leading-snug line-clamp-2">“{q.content}”</p>
              <p className="text-xs text-kem/50 mt-1">{q.author} · {cap(q.category)}</p>
            </button>
          ))}
          {searchText.trim().length >= 2 && !searchResults.length && <p className="text-sm text-kem/50 py-6 text-center">Chưa tìm thấy câu nào.</p>}
        </div>
      </Sheet>

      <Sheet isOpen={sheet === 'share'} onClose={() => setSheet('')} title="Chia sẻ">
        <SheetItem icon={<ImageDown className="w-5 h-5 text-nang" />} label="Lưu ảnh câu này" hint="Ảnh đẹp có logo NGẪM để đăng Facebook, Zalo" onClick={shareImg} />
        <SheetItem icon={<Link2 className="w-5 h-5" />} label="Gửi link" hint="Mở đúng câu này khi bạn bè bấm vào" onClick={shareLink} />
        <SheetItem icon={<Copy className="w-5 h-5" />} label="Sao chép câu" onClick={copyQuote} />
      </Sheet>

      <Sheet isOpen={sheet === 'more'} onClose={() => setSheet('')} title="Thêm">
        {tab === 'home' && <SheetItem icon={<Repeat className={`w-5 h-5 ${autoplay ? 'text-nang' : ''}`} />} label={autoplay ? 'Tắt tự chuyển câu' : 'Tự chuyển câu'} hint="Mỗi câu dừng khoảng 9 giây" onClick={() => { setAutoplay(!autoplay); setSheet(''); }} />}
        {cur?.audioUrl && tab === 'home' && <SheetItem icon={<Music className={`w-5 h-5 ${musicOn ? 'text-nang' : ''}`} />} label={musicOn ? 'Tắt nhạc nền' : 'Bật nhạc nền'} onClick={() => { setMusicOn(!musicOn); setSheet(''); }} />}
        {pushSupported() && <SheetItem icon={<Bell className="w-5 h-5" />} label="Nhận câu ngẫm mỗi sáng" hint="Thông báo nhẹ nhàng, mỗi ngày một câu" onClick={doPush} />}
        {!isStandalone() && <SheetItem icon={<Smartphone className="w-5 h-5" />} label="Cài NGẪM lên màn hình chính" onClick={() => { setSheet(''); doInstall(); }} />}
        <SheetItem icon={<Info className="w-5 h-5" />} label="Giới thiệu NGẪM" onClick={() => { setSheet(''); setAboutOpen(true); }} />
        <SheetItem icon={<Flag className="w-5 h-5" />} label="Báo cáo câu này" danger onClick={() => { setSheet(''); setReportOpen(true); }} />
      </Sheet>

      <Sheet isOpen={sheet === 'sotay'} onClose={() => setSheet('')} title="Sổ tay của bạn" tall>
        {!favorites.length && <p className="text-sm text-kem/60 py-8 text-center">Bấm biểu tượng 🔖 ở câu bạn thích để lưu vào đây.</p>}
        {favorites.map(q => (
          <div key={q.id} className="flex items-start gap-3 py-3 border-b border-white/5">
            <button onClick={() => { setFilter({}); setTab('home'); setStartId(q.id); setSheet(''); }} className="flex-1 text-left">
              <p className="font-serif text-[15px] leading-snug line-clamp-3">“{q.content}”</p>
              <p className="text-xs text-kem/50 mt-1">{q.author}</p>
            </button>
            <button onClick={() => setFavorites(favorites.filter(f => f.id !== q.id))} className="p-2 text-kem/40" aria-label="Xoá"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </Sheet>

      <Sheet isOpen={sheet === 'login'} onClose={() => setSheet('')} title="Đăng bài của bạn">
        <p className="text-sm text-kem/75 leading-relaxed">Đăng nhập bằng Google để chia sẻ câu ngẫm hoặc video ngắn của bạn với mọi người. Bài được hiện ngay sau khi qua bộ lọc của NGẪM.</p>
        <button onClick={async () => { if (await loginGoogle()) setSheet('post'); }} className="mt-5 w-full py-3 rounded-full bg-kem text-reu font-semibold">Đăng nhập bằng Google</button>
      </Sheet>

      <Sheet isOpen={sheet === 'post'} onClose={() => setSheet('')} title="Bạn muốn đăng gì?">
        <SheetItem icon={<PenLine className="w-5 h-5 text-nang" />} label="Câu ngẫm" hint="Một câu nói hay của bạn" onClick={() => { setSheet(''); setPostOpen(true); }} />
        <SheetItem icon={<VideoIcon className="w-5 h-5 text-nang" />} label="Video ngắn" hint="Dán link YouTube Shorts, TikTok hoặc Facebook Reels" onClick={() => { setSheet(''); setPostVideoOpen(true); }} />
      </Sheet>

      <Sheet isOpen={sheet === 'install'} onClose={() => setSheet('')} title="Cài NGẪM lên điện thoại">
        {isIOS() ? (
          <ol className="text-sm text-kem/85 space-y-3 list-decimal pl-5 leading-relaxed">
            <li>Mở trang này bằng <b>Safari</b>.</li>
            <li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên đi lên) ở thanh dưới.</li>
            <li>Chọn <b>Thêm vào MH chính</b> (Add to Home Screen), rồi bấm <b>Thêm</b>.</li>
            <li>Mở NGẪM từ biểu tượng mới trên màn hình chính.</li>
          </ol>
        ) : (
          <ol className="text-sm text-kem/85 space-y-3 list-decimal pl-5 leading-relaxed">
            <li>Bấm nút <b>⋮</b> ở góc trên của Chrome.</li>
            <li>Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.</li>
          </ol>
        )}
      </Sheet>

      {cur && <CommentsSheet isOpen={isCommentsOpen} onClose={() => setCommentsOpen(false)} quoteId={cur.id} />}
      {cur && <ReportSheet quote={cur} isOpen={isReportOpen} onClose={() => setReportOpen(false)} onDone={showToast} />}
      <AboutSheet isOpen={isAboutOpen} onClose={() => setAboutOpen(false)} />
      <PostQuoteModal isOpen={isPostOpen} onClose={() => setPostOpen(false)} />
      <PostVideoModal isOpen={isPostVideoOpen} onClose={() => setPostVideoOpen(false)} onDone={m => { showToast(m); load().then(() => setTab('video')); }} />
    </main>
  );
}

function TabBtn({ icon, label, on, onClick }: { icon: ReactNode; label: string; on?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-0.5 pb-1 ${on ? 'text-kem' : ''}`}>
      <span className={on ? 'text-nang' : ''}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}
