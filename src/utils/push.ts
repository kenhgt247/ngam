// Đăng ký nhận "câu ngẫm mỗi sáng" (Web Push). Máy dựng video gửi thông báo mỗi ngày.
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && ('PushManager' in window || isIOS());
}

function b64ToBytes(s: string) {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

export async function subscribePush(): Promise<'ok' | 'ios-install' | 'denied' | 'unsupported' | 'error'> {
  try {
    if (isIOS() && !standalone()) return 'ios-install';
    if (!('PushManager' in window) || !('Notification' in window)) return 'unsupported';
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return 'denied';
    const cfg = await getDoc(doc(db, 'cau_hinh', 'push'));
    const key = cfg.data()?.vapidPublic;
    if (!key) return 'error';
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
    const j: any = sub.toJSON();
    await setDoc(doc(db, 'push_subs', hash(j.endpoint)), { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, createdAt: Date.now() });
    return 'ok';
  } catch (e) {
    console.error('Đăng ký thông báo lỗi:', e);
    return 'error';
  }
}
