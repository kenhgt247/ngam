import { useEffect, useRef, useState, ReactNode } from 'react';
import ReactPlayer from 'react-player';
import { Heart, MessageCircle, Bookmark, Headphones, Share2, MoreHorizontal, Play, Volume2, VolumeX, Pause, Sun } from 'lucide-react';
import { Quote } from '../types';
import { bgOf, cap, authorOf, todayLabel, mediaUrl, isFresh } from '../utils/feed';
import { embedUrl, KIND_NAME } from '../utils/videoLink';

const sizeFor = (t: string) => (t.length < 60 ? 'text-[30px] sm:text-5xl' : t.length < 120 ? 'text-[26px] sm:text-4xl' : t.length < 200 ? 'text-[22px] sm:text-3xl' : 'text-[19px] sm:text-2xl');

/** Một câu ngẫm tràn màn hình */
export function QuoteSlide({ q, active, today, musicOn, onOpenVideo }: { q: Quote; active: boolean; today?: boolean; musicOn: boolean; onOpenVideo?: (q: Quote) => void }) {
  const isYT = (u?: string) => !!u && ReactPlayer.canPlay(u);
  return (
    <div className="absolute inset-0">
      <img src={bgOf(q)} alt="" className="absolute inset-0 w-full h-full object-cover" referrerPolicy="no-referrer" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-black/60" />
      <div className="absolute inset-0 flex flex-col items-center justify-center pl-7 pr-20 sm:px-24 pt-24 pb-36 text-center">
        <div key={q.id + (active ? 'a' : '')} className={active ? 'fade-in w-full max-w-3xl' : 'w-full max-w-3xl'}>
          {today && (
            <div className="inline-flex items-center gap-1.5 mb-5 px-3 py-1 rounded-full bg-nang/20 border border-nang/40 text-nang text-xs font-semibold tracking-wide">
              <Sun className="w-3.5 h-3.5" /> Câu ngẫm hôm nay · {todayLabel()}
            </div>
          )}
          {!today && isFresh(q) && (
            <div className="inline-flex items-center gap-1.5 mb-5 px-3 py-1 rounded-full bg-la/30 border border-la/50 text-kem text-xs font-semibold tracking-wide">
              ✨ Mới đăng
            </div>
          )}
          <div className="font-serif text-nang/70 text-7xl leading-none h-10 select-none">“</div>
          <p className={`font-serif font-medium text-kem leading-[1.5] text-shadow ${sizeFor(q.content)}`}>{q.content}</p>
          <p className="mt-6 text-[13px] tracking-[0.3em] uppercase text-kem/75 text-shadow">{authorOf(q)}</p>
          <p className="mt-2 text-[11px] text-kem/55">{[cap(q.category), cap(q.mood)].filter(Boolean).join(' · ')}</p>
          {q.videoUrl && onOpenVideo && (
            <button onClick={() => onOpenVideo(q)} className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-la/90 text-kem text-sm font-medium shadow-lg active:scale-95">
              <Play className="w-4 h-4" fill="currentColor" /> {q.videoKind ? 'Xem video' : <>Xem video ông Tư &amp; Bin</>}
            </button>
          )}
        </div>
      </div>
      {active && musicOn && isYT(q.audioUrl) && (
        <div className="hidden"><ReactPlayer url={q.audioUrl} playing loop volume={0.5} width="0" height="0" playsinline
          config={{ youtube: { playerVars: { autoplay: 1, controls: 0 } } } as any} /></div>
      )}
    </div>
  );
}

/** Video người dùng dán link (YouTube/TikTok/Facebook). Lớp phủ trong suốt giữ thao tác vuốt; chạm để bật tiếng/dừng. */
export function EmbedSlide({ q, active, muted, setMuted }: { q: Quote; active: boolean; muted: boolean; setMuted: (m: boolean) => void }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);          // Facebook: đã chạm để điều khiển khung phát chưa
  const kind = q.videoKind!, id = q.videoId || '';
  const send = (cmd: 'unMute' | 'mute' | 'play' | 'pause') => {
    const w = ref.current?.contentWindow; if (!w) return;
    if (kind === 'youtube') {
      const f = { unMute: 'unMute', mute: 'mute', play: 'playVideo', pause: 'pauseVideo' }[cmd];
      w.postMessage(JSON.stringify({ event: 'command', func: f, args: [] }), '*');
    } else if (kind === 'tiktok') w.postMessage({ type: cmd, value: null, 'x-tiktok-player': true }, '*');
  };
  useEffect(() => { if (active && !muted) setTimeout(() => send('unMute'), 900); setPaused(false); setLive(false); }, [active]);
  const tap = () => {
    if (kind === 'facebook') { setLive(true); return; }    // bỏ lớp chạm, để bấm thẳng nút ▶ của Facebook
    if (muted) { setMuted(false); send('unMute'); send('play'); return; }
    if (paused) { send('play'); setPaused(false); } else { send('pause'); setPaused(true); }
  };
  // Facebook: khung lùi khỏi cột nút bên phải (72px) và dòng chữ bên dưới, để nút ▶ / loa / toàn màn hình của Facebook không bị che
  // Khung dọc 9:16 vừa vùng trống: dưới thanh trên (9%), trên dòng chữ (170px), trái cột nút bên phải (72px)
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390, vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const fbW = Math.round(Math.min(420, vw - 84, (vh * 0.91 - 170) * 9 / 16)), fbH = Math.round(fbW * 16 / 9);
  const fbLeft = Math.max(8, Math.round((vw - 72 - fbW) / 2)), fbTop = Math.round(vh * 0.09 + Math.max(0, (vh * 0.91 - 170 - fbH) / 2));
  const src = embedUrl(kind, id, q.videoUrl || '', fbW, fbH) + (kind === 'youtube' ? '&enablejsapi=1' : '');
  const thumb = kind === 'youtube' ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : kind === 'facebook' && /^\d{6,25}$/.test(id) ? `/api/thumb?id=${id}` : '';
  const [thumbOk, setThumbOk] = useState(true);
  return (
    <div className="absolute inset-0 bg-black">
      {thumb && thumbOk && (kind === 'facebook'
        // Nền mờ ăn theo màu chính video (như "ánh sáng nền" của YouTube), phủ tối nhẹ để khung video nổi lên
        ? <><img src={thumb} alt="" referrerPolicy="no-referrer" onError={() => setThumbOk(false)}
              className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-80" />
            <div className="absolute inset-0 bg-black/35" /></>
        : <img src={thumb} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60 blur-sm" />)}
      {active && <iframe ref={ref} src={src} title="video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
        scrolling="no" style={kind === 'facebook' ? { left: fbLeft, top: fbTop, width: fbW, height: fbH,
          boxShadow: '0 0 0 1px rgba(255,236,190,0.28), 0 0 26px 2px rgba(240,196,76,0.28), 0 18px 40px rgba(0,0,0,0.55)' } : undefined}
        className={kind === 'facebook' ? 'absolute border-0 rounded-xl' : 'absolute inset-x-0 top-[8%] h-[84%] w-full border-0'} />}
      {/* Lớp chạm giữ thao tác vuốt sang bài khác. Facebook: chạm lần đầu thì bỏ lớp này để bấm nút ▶ của Facebook */}
      {!(kind === 'facebook' && live) && <div className="absolute inset-0" onClick={tap} />}
      {active && kind !== 'facebook' && muted && (
        <div className="absolute left-4 bottom-[150px] flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 text-kem text-xs pointer-events-none">
          <VolumeX className="w-4 h-4" /> Chạm để bật tiếng
        </div>
      )}
      {paused && <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="w-20 h-20 rounded-full bg-black/40 flex items-center justify-center text-kem"><Pause className="w-9 h-9" fill="currentColor" /></div></div>}
      <div className="absolute left-4 right-20 bottom-24 text-left pointer-events-none">
        <p className="text-sm font-semibold text-kem text-shadow">{q.author} · <span className="font-normal text-kem/70">{KIND_NAME[kind]}</span></p>
        <p className="mt-1 font-serif text-[15px] leading-snug text-kem/90 line-clamp-2 text-shadow">{q.content}</p>
      </div>
    </div>
  );
}

/** Một video tràn màn hình, tự phát khi đang xem */
export function VideoSlide({ q, active, muted, setMuted }: { q: Quote; active: boolean; muted: boolean; setMuted: (m: boolean) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [flash, setFlash] = useState<'' | 'play' | 'pause' | 'sound'>('');
  useEffect(() => {
    const v = ref.current; if (!v) return;
    if (active) {
      v.muted = muted;
      v.play().then(() => setPaused(false)).catch(() => { v.muted = true; setMuted(true); v.play().catch(() => setPaused(true)); });
    } else { v.pause(); try { v.currentTime = 0; } catch {} }
  }, [active]);
  useEffect(() => { if (ref.current) ref.current.muted = muted; }, [muted]);
  const tap = () => {
    const v = ref.current; if (!v) return;
    if (muted) { setMuted(false); v.muted = false; v.play().catch(() => {}); setFlash('sound'); }
    else if (v.paused) { v.play().catch(() => {}); setPaused(false); setFlash('play'); }
    else { v.pause(); setPaused(true); setFlash('pause'); }
    setTimeout(() => setFlash(''), 700);
  };
  return (
    <div className="absolute inset-0 bg-black" onClick={tap}>
      <video ref={ref} src={mediaUrl(q.videoUrl)} poster={mediaUrl(q.thumbUrl)} playsInline loop muted={muted} preload={active ? 'auto' : 'metadata'}
        className="absolute inset-0 w-full h-full object-contain" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
      {muted && active && (
        <div className="absolute left-4 bottom-24 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 text-kem text-xs pointer-events-none">
          <VolumeX className="w-4 h-4" /> Chạm để bật tiếng
        </div>
      )}
      {(paused || flash) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-20 h-20 rounded-full bg-black/40 flex items-center justify-center text-kem">
            {flash === 'sound' ? <Volume2 className="w-9 h-9" /> : flash === 'pause' || paused ? <Pause className="w-9 h-9" fill="currentColor" /> : <Play className="w-9 h-9" fill="currentColor" />}
          </div>
        </div>
      )}
    </div>
  );
}

function RailBtn({ icon, label, onClick, on }: { icon: ReactNode; label?: string; onClick: () => void; on?: boolean }) {
  return (
    <button onClick={e => { e.stopPropagation(); onClick(); }} className={`flex flex-col items-center gap-1 active:scale-90 transition-transform ${on ? 'text-nang' : 'text-kem'}`}>
      <span className="w-11 h-11 rounded-full bg-black/25 backdrop-blur-sm flex items-center justify-center drop-shadow">{icon}</span>
      {label !== undefined && <span className="text-[11px] font-medium text-kem/90 text-shadow">{label}</span>}
    </button>
  );
}

const short = (n: number) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.0', '') + 'k' : String(n));

/** Cột nút dọc bên phải kiểu TikTok */
export function ActionRail(p: { liked: boolean; likes: number; saved: boolean; speaking?: boolean; video?: boolean;
  onLike: () => void; onComment: () => void; onSave: () => void; onListen?: () => void; onShare: () => void; onMore: () => void }) {
  return (
    <div className="absolute right-2.5 bottom-28 z-30 flex flex-col items-center gap-4">
      <RailBtn on={p.liked} icon={<Heart className={`w-6 h-6 ${p.liked ? 'text-rose-400' : ''}`} fill={p.liked ? 'currentColor' : 'none'} />} label={short(Math.max(0, p.likes))} onClick={p.onLike} />
      <RailBtn icon={<MessageCircle className="w-6 h-6" />} label="Bình luận" onClick={p.onComment} />
      <RailBtn on={p.saved} icon={<Bookmark className="w-6 h-6" fill={p.saved ? 'currentColor' : 'none'} />} label="Lưu" onClick={p.onSave} />
      {!p.video && p.onListen && <RailBtn on={p.speaking} icon={<Headphones className="w-6 h-6" />} label="Nghe" onClick={p.onListen} />}
      <RailBtn icon={<Share2 className="w-6 h-6" />} label="Chia sẻ" onClick={p.onShare} />
      <RailBtn icon={<MoreHorizontal className="w-6 h-6" />} onClick={p.onMore} />
    </div>
  );
}
