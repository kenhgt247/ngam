// Mở link video rút gọn trên điện thoại (vt.tiktok.com/..., tiktok.com/t/..., facebook.com/share/..., fb.watch/...)
// ra link đầy đủ có mã video. Chỉ nhận đúng mấy kiểu link này để không thành "cửa trung chuyển" cho trang khác.
const OK = /^https?:\/\/(?:(?:vt|vm)\.tiktok\.com\/[A-Za-z0-9_-]+|(?:www\.|m\.)?tiktok\.com\/t\/[A-Za-z0-9_-]+|(?:www\.|m\.)?facebook\.com\/share\/(?:r|v)\/[A-Za-z0-9_-]+|fb\.watch\/[A-Za-z0-9_-]+|youtube\.com\/shorts\/[A-Za-z0-9_-]+)\/?(?:\?.*)?$/i;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

export default async function handler(req, res) {
  const u = String((req.query && req.query.u) || '').trim();
  res.setHeader('Cache-Control', 'public, max-age=86400');
  if (!OK.test(u)) return res.status(400).json({ error: 'Link không hợp lệ' });
  let cur = u;
  try {
    for (let i = 0; i < 6; i++) {
      const r = await fetch(cur, { method: 'GET', redirect: 'manual', headers: { 'user-agent': UA } });
      const loc = r.headers.get('location');
      if (r.status >= 300 && r.status < 400 && loc) { cur = new URL(loc, cur).toString(); continue; }
      // Facebook đôi khi trả trang có thẻ og:url thay vì chuyển hướng
      if (r.ok && /facebook\.com/i.test(cur)) {
        const html = (await r.text()).slice(0, 300000);
        const m = html.match(/<meta[^>]+property="og:url"[^>]+content="([^"]+)"/i);
        if (m) cur = m[1].replace(/&amp;/g, '&');
      }
      break;
    }
  } catch (e) {
    return res.status(502).json({ error: 'Không mở được link' });
  }
  return res.status(200).json({ url: cur });
}
