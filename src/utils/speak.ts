// Đọc câu ngẫm bằng giọng tiếng Việt có sẵn trên máy (giọng trầm, chậm rãi).
let current: SpeechSynthesisUtterance | null = null;

export function canSpeak() { return typeof window !== 'undefined' && 'speechSynthesis' in window; }

export function stopSpeak() { if (canSpeak()) window.speechSynthesis.cancel(); current = null; }

export function speak(text: string, onEnd?: () => void) {
  if (!canSpeak()) return false;
  stopSpeak();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'vi-VN';
  const vs = window.speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('vi'));
  if (vs.length) u.voice = vs.find(v => /nam|male|minh/i.test(v.name)) || vs[0];
  u.rate = 0.88; u.pitch = 0.85;
  u.onend = () => { current = null; onEnd && onEnd(); };
  u.onerror = () => { current = null; onEnd && onEnd(); };
  current = u;
  window.speechSynthesis.speak(u);
  return true;
}
