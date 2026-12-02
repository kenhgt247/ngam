// Ảnh bìa của video Facebook (để làm nền mờ phía sau khung phát trên ngam): đọc thẻ og:image rồi chuyển tới ảnh đó.
// Chỉ nhận mã video là số.
const FB_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';

export default async function handler(req, res) {
  const id = String((req.query && req.query.id) || '');
  if (!/^\d{6,25}$/.test(id)) return res.status(400).end();
  for (const u of [`https://www.facebook.com/reel/${id}`, `https://www.facebook.com/watch/?v=${id}`]) {
    try {
      const r = await fetch(u, { headers: { 'user-agent': FB_UA, 'accept-language': 'vi,en;q=0.8' } });
      if (!r.ok) continue;
      const html = (await r.text()).slice(0, 400000);
      const m = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i) || html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i);
      if (m && /^https:\/\/[^/]*(?:fbcdn\.net|facebook\.com)\//i.test(m[1].replace(/&amp;/g, '&'))) {
        res.setHeader('Cache-Control', 'public, max-age=21600, s-maxage=21600');   // ảnh của Facebook có hạn dùng, giữ 6 giờ
        res.statusCode = 302;
        res.setHeader('Location', m[1].replace(/&amp;/g, '&'));
        return res.end();
      }
    } catch (e) {}
  }
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(404).end();
}
