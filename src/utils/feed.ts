import { Quote } from '../types';
import { LIMITS } from './moderation';
import { images as STOCK } from './backgrounds';
import { sceneFor } from './scenes';

/** Ảnh nền của câu: ảnh riêng người dùng tải lên, nếu không thì cảnh quê theo câu. */
export function bgOf(q: Quote) {
  const img = q.backgroundType === 'image' && q.imageUrl && !STOCK.includes(q.imageUrl) ? q.imageUrl : '';
  return img || sceneFor(q.id, q.scene);
}

export const cap = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export const authorOf = (q: Quote) => (q.author || 'NGẪM').trim();

export const hidden = (q: Quote) => (q.reportCount || 0) >= LIMITS.hideAfterReports && !q.reportOk;

const dayKey = () => { const d = new Date(Date.now() + 7 * 3600e3); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** "Câu ngẫm hôm nay": ưu tiên câu nổi bật, cố định trong ngày, giống nhau với mọi người. */
export function todayQuote(list: Quote[]) {
  if (!list.length) return null;
  const pool = list.filter(q => q.isFeatured).length >= 3 ? list.filter(q => q.isFeatured) : list;
  const sorted = [...pool].sort((a, b) => (a.id < b.id ? -1 : 1));
  return sorted[hash(dayKey()) % sorted.length];
}

export function shuffle<T>(a: T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export const todayLabel = () => new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

/** Video/ảnh bìa đang nằm ở GitHub Release: phát qua máy chủ trang làm video để iPhone xem được. */
export function mediaUrl(u?: string) {
  if (!u) return u;
  const m = u.match(/^https:\/\/github\.com\/kenhgt247\/hdvideos\/releases\/download\/(job-[a-z0-9]+)\/(.+)$/i);
  return m ? `https://hdv.buivanbac.workers.dev/ngam-v/${m[1]}/${m[2]}` : u;
}

/** Bài mới: đăng trong FRESH_DAYS ngày gần đây. Máy này đã lướt qua thì thôi không đẩy lên đầu nữa. */
const FRESH_DAYS = 3;
const SEEN_KEY = 'ngam_seen_new';
function seenSet(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')); } catch { return new Set(); }
}
export function markSeen(id: string) {
  try {
    const s = seenSet();
    if (s.has(id)) return;
    s.add(id);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-300)));
  } catch {}
}
export const isFresh = (q: Quote) => (q.createdAt || 0) > Date.now() - FRESH_DAYS * 86400e3;
export function freshFirst(list: Quote[], max = 12) {
  const seen = seenSet();
  return list.filter(q => isFresh(q) && !seen.has(q.id)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, max);
}
