// Cảnh làng quê Việt vẽ bằng SVG (khung dọc 1080 x 1920) làm nền cho câu ngẫm.
// Cùng tông màu với logo: xanh rêu, kem, vàng nắng. Phần giữa để thoáng cho chữ.

type Rng = () => number;
function rng(seed: number): Rng { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const f = (n: number) => Math.round(n * 10) / 10;

function sky(id: string, stops: [number, string][]) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}
function hills(y: number, amp: number, color: string, r: Rng, n = 5) {
  let d = `M0,1920 L0,${y}`;
  const step = 1080 / n;
  for (let i = 0; i < n; i++) {
    const x0 = i * step, x1 = x0 + step;
    d += ` Q${f(x0 + step / 2)},${f(y - amp * (0.4 + r()))} ${f(x1)},${f(y + (r() - .5) * amp * .4)}`;
  }
  return `<path d="${d} L1080,1920Z" fill="${color}"/>`;
}
function stars(r: Rng, n: number, maxY: number) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${f(r() * 1080)}" cy="${f(r() * maxY)}" r="${f(1 + r() * 2.2)}" fill="#FFF6DA" opacity="${f(.3 + r() * .6)}"/>`;
  return s;
}
function birds(r: Rng, n: number, y: number, color: string) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = 120 + r() * 840, yy = y + r() * 160, w = 14 + r() * 12;
    s += `<path d="M${f(x - w)},${f(yy)} q${f(w / 2)},-${f(w / 2)} ${f(w)},0 q${f(w / 2)},-${f(w / 2)} ${f(w)},0" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
  }
  return s;
}
function bamboo(x: number, base: number, h: number, color: string, r: Rng, flip = 1) {
  let s = '';
  for (let i = 0; i < 6; i++) {
    const bx = x + i * 16 * flip, top = base - h + r() * 160, lean = (i - 2) * 28 * flip;
    s += `<path d="M${bx},${base} Q${f(bx + lean * .3)},${f((base + top) / 2)} ${f(bx + lean)},${f(top)}" stroke="${color}" stroke-width="${f(7 - i * .6)}" fill="none"/>`;
    for (let k = 0; k < 7; k++) {
      const t = .25 + k * .1, px = bx + lean * t * t, py = base - (base - top) * t;
      const dir = (k % 2 ? 1 : -1);
      s += `<path d="M${f(px)},${f(py)} q${f(dir * 40)},${f(-10 - r() * 12)} ${f(dir * 78)},${f(8 + r() * 10)} q${f(-dir * 36)},${f(4)} ${f(-dir * 78)},${f(-8 - r() * 10)}Z" fill="${color}"/>`;
    }
  }
  return s;
}
function roofs(y: number, color: string, r: Rng, light: string) {
  let s = '';
  let x = -40;
  while (x < 1100) {
    const w = 170 + r() * 140, h = 60 + r() * 50, by = y + r() * 30;
    s += `<path d="M${f(x)},${f(by + h)} L${f(x + 30)},${f(by)} L${f(x + w - 30)},${f(by)} L${f(x + w)},${f(by + h)} Z" fill="${color}"/>`;
    s += `<rect x="${f(x + 18)}" y="${f(by + h)}" width="${f(w - 36)}" height="${f(70 + r() * 30)}" fill="${color}"/>`;
    if (r() < .6) s += `<rect x="${f(x + w / 2 - 12)}" y="${f(by + h + 24)}" width="24" height="30" rx="3" fill="${light}" opacity=".85"/>`;
    if (r() < .35) s += `<path d="M${f(x + w * .7)},${f(by)} q-20,-60 10,-120 q25,-50 -5,-110" fill="none" stroke="#E8E2D0" stroke-width="10" stroke-linecap="round" opacity=".18"/>`;
    x += w + 10 + r() * 30;
  }
  return s;
}

type Scene = { ten: string; svg: (r: Rng) => string };

export const SCENES: Record<string, Scene> = {
  dong_lua: { ten: 'Đồng lúa buổi sớm', svg: r => {
    let s = `<defs>${sky('g', [[0, '#2E4A3E'], [.45, '#7C8D63'], [.62, '#E3C98A'], [1, '#C9A85E']])}</defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += `<circle cx="760" cy="1120" r="110" fill="#F6E3A8" opacity=".9"/>`;
    s += hills(1180, 120, '#5F7350', r, 4) + hills(1260, 80, '#4A6140', r, 6);
    for (let i = 0; i < 16; i++) { const y = 1300 + i * i * 2.6 + i * 10; s += `<path d="M0,${f(y)} Q540,${f(y - 14)} 1080,${f(y)}" stroke="${i % 2 ? '#9FB063' : '#7E9450'}" stroke-width="${f(6 + i * 1.6)}" fill="none" opacity=".85"/>`; }
    s += `<rect y="1300" width="1080" height="620" fill="#2B3F2A" opacity=".25"/>`;
    s += birds(r, 5, 700, '#2B3A30');
    return s; } },
  bo_tre: { ten: 'Bờ tre chiều', svg: r => {
    let s = `<defs>${sky('g', [[0, '#1F3A33'], [.55, '#4F6B52'], [.75, '#C9B27A'], [1, '#3A4F38']])}</defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += `<circle cx="540" cy="1260" r="150" fill="#E9D79B" opacity=".55"/>`;
    s += hills(1330, 60, '#2F4A36', r, 5);
    s += bamboo(40, 1500, 1050, '#1C3127', r) + bamboo(1040, 1520, 980, '#1C3127', r, -1);
    s += `<path d="M380,1920 Q520,1600 560,1420 Q600,1600 760,1920Z" fill="#C2A86C" opacity=".35"/>`;
    s += `<rect y="1500" width="1080" height="420" fill="#16261E" opacity=".55"/>`;
    return s; } },
  mai_ngoi: { ten: 'Mái ngói làng', svg: r => {
    let s = `<defs>${sky('g', [[0, '#263C3A'], [.5, '#6E7A5C'], [.7, '#E2B97A'], [1, '#B98A55']])}</defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += `<circle cx="300" cy="1180" r="95" fill="#F3D79A" opacity=".85"/>`;
    s += hills(1240, 90, '#55684C', r, 5);
    s += roofs(1330, '#3B4636', r, '#F2C46A') + roofs(1450, '#273024', r, '#F2C46A');
    s += `<rect y="1600" width="1080" height="320" fill="#1D251B"/>`;
    s += birds(r, 4, 820, '#2A3530');
    return s; } },
  mua_que: { ten: 'Mưa quê', svg: r => {
    let s = `<defs>${sky('g', [[0, '#2C3B42'], [.6, '#55676A'], [1, '#2E3B36']])}</defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += hills(1300, 70, '#40524A', r, 5) + roofs(1380, '#2E3A34', r, '#E8C77A');
    for (let i = 0; i < 140; i++) { const x = r() * 1180 - 50, y = r() * 1920, l = 30 + r() * 50; s += `<path d="M${f(x)},${f(y)} l-${f(l * .25)},${f(l)}" stroke="#D8E2E0" stroke-width="2" opacity="${f(.15 + r() * .25)}"/>`; }
    s += `<path d="M0,1560 C200,1500 300,1700 120,1920 L0,1920Z" fill="#22302A"/><path d="M1080,1520 C860,1460 760,1700 960,1920 L1080,1920Z" fill="#22302A"/>`;
    for (let i = 0; i < 6; i++) { const cx = 200 + r() * 700, cy = 1700 + r() * 150; s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(40 + r() * 40)}" ry="${f(8 + r() * 6)}" fill="none" stroke="#C9D6D2" stroke-width="2" opacity=".25"/>`; }
    return s; } },
  hoang_hon: { ten: 'Hoàng hôn trên sông', svg: r => {
    let s = `<defs>${sky('g', [[0, '#2C3E3A'], [.45, '#8C7A57'], [.62, '#EFB66E'], [.66, '#E0A25E'], [1, '#3E4A3A']])}</defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += `<circle cx="540" cy="1200" r="120" fill="#FBE3A4"/>`;
    s += hills(1250, 90, '#5B6249', r, 4);
    s += `<rect y="1270" width="1080" height="650" fill="#4C5A4A"/>`;
    for (let i = 0; i < 14; i++) s += `<rect x="${f(470 + (r() - .5) * 160)}" y="${f(1290 + i * 22)}" width="${f(140 - i * 6)}" height="5" rx="2" fill="#F6D58F" opacity="${f(.55 - i * .03)}"/>`;
    s += `<path d="M300,1520 q90,30 180,0 l-20,22 l-140,0Z" fill="#1E2A22"/><path d="M380,1520 l0,-70" stroke="#1E2A22" stroke-width="4"/><path d="M380,1455 q30,30 0,60" fill="#1E2A22" opacity=".8"/>`;
    s += `<path d="M0,1700 C300,1640 700,1760 1080,1680 L1080,1920 L0,1920Z" fill="#26332B"/>`;
    s += birds(r, 6, 760, '#3B3A32');
    return s; } },
  dem_trang: { ten: 'Đêm trăng', svg: r => {
    let s = `<defs>${sky('g', [[0, '#0F1E24'], [.6, '#1E3638'], [1, '#14221D']])}<radialGradient id="m" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF4C9" stop-opacity=".5"/><stop offset="1" stop-color="#FFF4C9" stop-opacity="0"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += stars(r, 90, 1100);
    s += `<circle cx="760" cy="420" r="260" fill="url(#m)"/><circle cx="760" cy="420" r="90" fill="#F8EDC4"/>`;
    s += hills(1320, 80, '#1B2D28', r, 5) + roofs(1400, '#121D19', r, '#F2C46A');
    s += `<rect y="1600" width="1080" height="320" fill="#0D1613"/>`;
    for (let i = 0; i < 18; i++) s += `<circle cx="${f(r() * 1080)}" cy="${f(1450 + r() * 400)}" r="${f(2.5 + r() * 2)}" fill="#E9F59A" opacity="${f(.4 + r() * .5)}"/>`;
    return s; } },
  ao_lang: { ten: 'Ao sen sương sớm', svg: r => {
    let s = `<defs>${sky('g', [[0, '#3A5248'], [.55, '#A7B392'], [.7, '#D9D6B4'], [1, '#5E7A64']])}</defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += hills(1220, 70, '#8A9C7E', r, 5) + hills(1290, 50, '#6E8566', r, 6);
    s += `<rect y="1320" width="1080" height="600" fill="#5C7A68"/>`;
    s += `<rect y="1320" width="1080" height="80" fill="#E8E6CF" opacity=".25"/>`;
    for (let i = 0; i < 16; i++) { const cx = r() * 1080, cy = 1450 + r() * 440, rx = 50 + r() * 60; s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(rx * .38)}" fill="${i % 3 ? '#3F6A4A' : '#4E7E55'}"/><path d="M${f(cx)},${f(cy)} l${f(rx * .9)},-${f(rx * .1)}" stroke="#2F543A" stroke-width="3"/>`; }
    for (let i = 0; i < 4; i++) { const x = 150 + r() * 780, y = 1460 + r() * 300; s += `<path d="M${f(x)},${f(y)} l0,-90" stroke="#3F6A4A" stroke-width="4"/><path d="M${f(x)},${f(y - 90)} c-22,-10 -26,-48 0,-70 c26,22 22,60 0,70Z" fill="#F0B6B8"/><path d="M${f(x)},${f(y - 92)} c-30,0 -42,-26 -36,-44 c18,4 30,22 36,44Z M${f(x)},${f(y - 92)} c30,0 42,-26 36,-44 c-18,4 -30,22 -36,44Z" fill="#E59CA2"/>`; }
    return s; } },
  hien_nha: { ten: 'Hiên nhà', svg: r => {
    let s = `<defs>${sky('g', [[0, '#2E453B'], [.55, '#7E8C64'], [.72, '#DDBE80'], [1, '#6E7A50']])}</defs><rect width="1080" height="1920" fill="url(#g)"/>`;
    s += hills(1240, 80, '#58704C', r, 5) + bamboo(820, 1450, 700, '#30473A', r, -1);
    s += `<rect y="1450" width="1080" height="470" fill="#4F5E3E"/>`;
    s += `<rect x="0" y="0" width="1080" height="150" fill="#2A1F18"/>`;
    for (let x = 0; x < 1100; x += 60) s += `<path d="M${x},150 q30,26 60,0" fill="#5A3A28"/>`;
    s += `<rect x="40" y="150" width="70" height="1500" fill="#3A2A1F"/><rect x="970" y="150" width="70" height="1500" fill="#3A2A1F"/>`;
    s += `<rect x="0" y="1640" width="1080" height="280" fill="#7A3E2A"/>`;
    for (let i = 0; i < 6; i++) s += `<path d="M0,${1660 + i * 46} H1080" stroke="#5E2E20" stroke-width="3"/>`;
    s += `<path d="M150,150 q40,40 0,80 q-40,40 0,80" stroke="#B98A55" stroke-width="3" fill="none" opacity=".0"/>`;
    s += `<rect x="440" y="160" width="200" height="4" fill="#2A1F18"/><path d="M540,164 l0,70" stroke="#2A1F18" stroke-width="3"/><ellipse cx="540" cy="262" rx="34" ry="44" fill="#C8432E"/><ellipse cx="540" cy="262" rx="20" ry="36" fill="#E8644A" opacity=".7"/>`;
    return s; } },
};

export const SCENE_KEYS = Object.keys(SCENES);

function hash(str: string) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const cache = new Map<string, string>();
/** Ảnh nền (data URI SVG) cho một câu, cố định theo id câu. */
export function sceneFor(id: string, key?: string) {
  const k = key && SCENES[key] ? key : SCENE_KEYS[hash(id || 'ngam') % SCENE_KEYS.length];
  if (!cache.has(k)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">${SCENES[k].svg(rng(hash(k)))}</svg>`;
    cache.set(k, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  }
  return cache.get(k)!;
}
