// Tạo ảnh câu ngẫm (1080 x 1350) có logo và ngam.blog để chia sẻ lên Facebook, Zalo.
import { Quote } from '../types';
import { sceneFor } from './scenes';

function load(src: string) {
  return new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = bad; i.src = src; });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/); const lines: string[] = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}

export async function makeQuoteImage(q: Quote): Promise<Blob> {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  try { await document.fonts.load('500 60px Lora'); await document.fonts.load('600 30px "Be Vietnam Pro"'); } catch {}
  // nền cảnh quê (cắt giữa khung dọc)
  try {
    const bg = await load(sceneFor(q.id, q.scene));
    const s = Math.max(W / bg.width, H / bg.height); const bw = bg.width * s, bh = bg.height * s;
    ctx.drawImage(bg, (W - bw) / 2, (H - bh) / 2 - 80, bw, bh);
  } catch { ctx.fillStyle = '#12201B'; ctx.fillRect(0, 0, W, H); }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(10,20,16,.55)'); g.addColorStop(.5, 'rgba(10,20,16,.35)'); g.addColorStop(1, 'rgba(10,20,16,.75)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // dấu ngoặc lớn
  ctx.fillStyle = 'rgba(232,196,106,.55)'; ctx.font = '600 220px Lora'; ctx.textAlign = 'center';
  ctx.fillText('“', W / 2, 360);
  // câu
  let size = 64; let lines: string[] = [];
  for (; size >= 40; size -= 4) { ctx.font = `500 ${size}px Lora`; lines = wrap(ctx, q.content, 880); if (lines.length * size * 1.45 < 620) break; }
  const lh = size * 1.45; let y = 700 - (lines.length * lh) / 2 + size * .4;
  ctx.fillStyle = '#F5EBD3'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 18;
  for (const l of lines) { ctx.fillText(l, W / 2, y); y += lh; }
  ctx.shadowBlur = 0;
  ctx.font = '600 30px "Be Vietnam Pro"'; ctx.fillStyle = 'rgba(245,235,211,.75)';
  ctx.fillText((q.author && !/^(sưu tầm|khuyết danh)$/i.test(q.author) ? q.author : 'NGẪM').toUpperCase().split('').join(' '), W / 2, y + 40);
  // logo + tên miền
  try { const lg = await load('/logo-192.png'); ctx.drawImage(lg, W / 2 - 160, H - 170, 96, 96); } catch {}
  ctx.textAlign = 'left'; ctx.fillStyle = '#F5EBD3'; ctx.font = '700 40px "Be Vietnam Pro"'; ctx.fillText('NGẪM', W / 2 - 44, H - 125);
  ctx.font = '500 28px "Be Vietnam Pro"'; ctx.fillStyle = '#E8C46A'; ctx.fillText('ngam.blog', W / 2 - 44, H - 86);
  return await new Promise<Blob>(ok => c.toBlob(b => ok(b!), 'image/jpeg', 0.92));
}

/** Chia sẻ ảnh (điện thoại) hoặc tải ảnh về (máy tính). */
export async function shareQuoteImage(q: Quote) {
  const blob = await makeQuoteImage(q);
  const file = new File([blob], 'ngam-' + (q.slug || q.id).slice(0, 40) + '.jpg', { type: 'image/jpeg' });
  const nav: any = navigator;
  if (nav.canShare && nav.canShare({ files: [file] })) {
    await nav.share({ files: [file], title: 'NGẪM', text: `“${q.content}” — ngam.blog` });
    return 'shared';
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  return 'downloaded';
}
