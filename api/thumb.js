// Ảnh bìa của video Facebook / TikTok (để làm nền mờ phía sau khung phát trên ngam): đọc thẻ og:image rồi chuyển tới ảnh đó.
// Facebook: ?id=<mã số>. TikTok: ?tt=<link video>&tid=<mã>. Thêm &dbg=1 để xem lý do khi không lấy được ảnh.
const TT = /^https:\/\/(?:[a-z0-9-]+\.)*tiktok\.com\//i;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const FB_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';

function go(res, url, age) {
  res.setHeader('Cache-Control', `public, max-age=${age}, s-maxage=${age}`);
  res.statusCode = 302;
  res.setHeader('Location', url);
  return res.end();
}

async function tiktokThumb(tt, tid, log) {
  const m = tt.match(/@([\w.-]+)\/video\/(\d{8,25})/i);
  const id = (m && m[2]) || (tt.match(/(?:video|v)\/(\d{8,25})/i) || [])[1] || tid;
  const user = (m && m[1]) || '_';
  const forms = [...new Set([tt, id && `https://www.tiktok.com/@${user}/video/${id}`, id && `https://www.tiktok.com/video/${id}`].filter(Boolean))];
  // 1) oEmbed công khai của TikTok
  for (const u of forms) {
    try {
      const r = await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(u), { headers: { 'user-agent': UA } });
      const j = r.ok ? await r.json().catch(() => null) : null;
      log.push(`oembed ${r.status} ${u} ${j && j.thumbnail_url ? 'co anh' : 'khong anh'}`);
      if (j && /^https:\/\//i.test(j.thumbnail_url || '')) return j.thumbnail_url;
    } catch (e) { log.push('oembed loi ' + e.message); }
  }
  // 2) đọc thẳng trang video, lấy og:image
  for (const u of forms.slice(0, 2)) {
    for (const ua of [FB_UA, UA]) {
      try {
        const r = await fetch(u, { headers: { 'user-agent': ua, 'accept-language': 'vi,en;q=0.8' } });
        const html = r.ok ? (await r.text()).slice(0, 600000) : '';
        const g = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i) || html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i)
          || html.match(/"(?:cover|originCover|dynamicCover)":"(https:[^"]+)"/);
        log.push(`trang ${r.status} ${ua === FB_UA ? 'fb' : 'dt'} ${g ? 'co anh' : 'khong anh'}`);
        if (g) return g[1].replace(/&amp;/g, '&').replace(/\\u002F/g, '/');
      } catch (e) { log.push('trang loi ' + e.message); }
    }
  }
  return '';
}

export default async function handler(req, res) {
  const q = req.query || {};
  const dbg = q.dbg === '1';
  // TikTok
  const tt = String(q.tt || '');
  if (tt) {
    if (!TT.test(tt)) return res.status(400).end();
    const log = [];
    const url = await tiktokThumb(tt, /^\d{8,25}$/.test(String(q.tid || '')) ? String(q.tid) : '', log);
    if (dbg) return res.status(200).json({ url, log });
    if (url) return go(res, url, 21600);
    res.setHeader('Cache-Control', 'public, max-age=600');
    return res.status(404).end();
  }
  const id = String(q.id || '');
  if (!/^\d{6,25}$/.test(id)) return res.status(400).end();
  for (const u of [`https://www.facebook.com/reel/${id}`, `https://www.facebook.com/watch/?v=${id}`]) {
    try {
      const r = await fetch(u, { headers: { 'user-agent': FB_UA, 'accept-language': 'vi,en;q=0.8' } });
      if (!r.ok) continue;
      const html = (await r.text()).slice(0, 400000);
      const m = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i) || html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i);
      if (m && /^https:\/\/[^/]*(?:fbcdn\.net|facebook\.com)\//i.test(m[1].replace(/&amp;/g, '&'))) {
        return go(res, m[1].replace(/&amp;/g, '&'), 21600);            // ảnh của Facebook có hạn dùng, giữ 6 giờ
      }
    } catch (e) {}
  }
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(404).end();
}
