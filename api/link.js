// Mở link video rút gọn khi bấm "Chia sẻ → Sao chép liên kết" trên điện thoại ra link đầy đủ có mã video:
//   TikTok  : vt.tiktok.com/..., vm.tiktok.com/..., tiktok.com/t/...
//   Facebook: facebook.com/share/r/..., /share/v/..., /share/<mã>, fb.watch/..., m.facebook.com/story.php?...
// Chỉ nhận đúng mấy kiểu link này, và chỉ đi theo chuyển hướng trong TikTok/Facebook,
// để không thành "cửa trung chuyển" cho trang khác.
const OK = /^https?:\/\/(?:(?:vt|vm)\.tiktok\.com\/[A-Za-z0-9_-]+|(?:www\.|m\.)?tiktok\.com\/t\/[A-Za-z0-9_-]+|(?:www\.|m\.|web\.)?facebook\.com\/share\/(?:[rvp]\/)?[A-Za-z0-9_-]+|fb\.watch\/[A-Za-z0-9_-]+|m\.facebook\.com\/story\.php\?[A-Za-z0-9_=&%.-]+)\/?(?:\?.*)?$/i;
const HOST = /^https:\/\/(?:[a-z0-9-]+\.)*(?:tiktok\.com|facebook\.com|fb\.watch)(?:\/|$)/i;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
// Facebook trả thẻ og:url (link thật của video) cho máy đọc của chính nó, nên giả làm máy đó
const FB_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';

export default async function handler(req, res) {
  const u = String((req.query && req.query.u) || '').trim();
  res.setHeader('Cache-Control', 'public, max-age=86400');
  if (!OK.test(u)) return res.status(400).json({ error: 'Link không hợp lệ' });
  let cur = u.replace(/^http:/i, 'https:');
  try {
    for (let i = 0; i < 6; i++) {
      if (!HOST.test(cur)) break;
      const fb = /facebook\.com|fb\.watch/i.test(cur);
      const r = await fetch(cur, { method: 'GET', redirect: 'manual', headers: { 'user-agent': fb ? FB_UA : UA, 'accept-language': 'vi,en;q=0.8' } });
      const loc = r.headers.get('location');
      if (r.status >= 300 && r.status < 400 && loc) { cur = new URL(loc, cur).toString(); continue; }
      if (r.ok && fb) {
        const html = (await r.text()).slice(0, 400000);
        const m = html.match(/<meta[^>]+property="og:url"[^>]+content="([^"]+)"/i) || html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:url"/i);
        if (m) cur = m[1].replace(/&amp;/g, '&');
        if (!/(?:\/reel\/|\/videos\/|watch\/?\?)/i.test(cur)) {          // vẫn chưa ra link video: tìm mã video trong trang
          const mv = html.match(/"video_id":"(\d{6,25})"/) || html.match(/\/reel\/(\d{6,25})/) || html.match(/\/videos\/(?:[^/"?]+\/)?(\d{6,25})/);
          if (mv) cur = 'https://www.facebook.com/reel/' + mv[1];
        }
      }
      break;
    }
  } catch (e) {
    return res.status(502).json({ error: 'Không mở được link' });
  }
  return res.status(200).json({ url: cur });
}
