// Trang /quote/:slug cho máy của Facebook, Zalo... đọc: tiêu đề và mô tả là đúng câu đó.
// Người xem vẫn nhận trang web bình thường (cùng index.html), chỉ khác phần thẻ meta.
const FS = 'https://firestore.googleapis.com/v1/projects/dh34-441615/databases/ai-studio-a3b851b0-da8c-4601-9177-0474a95dbb56/documents:runQuery?key=AIzaSyDpJ_etIjbi7SW419fVELL37V160DJ8Sqk';
const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const val = v => (v ? v.stringValue ?? v.integerValue ?? v.booleanValue ?? '' : '');

async function findQuote(slug) {
  const eq = (f, v) => ({ fieldFilter: { field: { fieldPath: f }, op: 'EQUAL', value: v } });
  const r = await fetch(FS, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'quotes' }], where: { compositeFilter: { op: 'AND', filters: [eq('slug', { stringValue: slug }), eq('isApproved', { booleanValue: true })] } }, limit: 1 } }) });
  const j = await r.json();
  const d = (j.find && j.find(x => x.document) || {}).document;
  if (!d) return null;
  const g = d.fields || {};
  return { content: val(g.content), author: val(g.author), thumb: val(g.thumbUrl) };
}

function setMeta(html, prop, content, attr = 'property') {
  const re = new RegExp(`<meta ${attr}="${prop}" content="[^"]*"\\s*/?>`);
  const tag = `<meta ${attr}="${prop}" content="${esc(content)}" />`;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
}

export default async function handler(req, res) {
  const slug = String((req.query && req.query.slug) || '').slice(0, 200);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const base = `https://${host}`;
  let html = '';
  try { html = await (await fetch(base + '/index.html')).text(); } catch { res.writeHead(302, { location: '/' }); return res.end(); }
  try {
    const q = slug && await findQuote(slug);
    if (q && q.content) {
      const title = `“${q.content.length > 90 ? q.content.slice(0, 88) + '…' : q.content}”`;
      const desc = `${q.author && !/^(sưu tầm|khuyết danh)$/i.test(q.author) ? q.author + ' · ' : ''}Một câu ngẫm trên NGẪM – ngam.blog`;
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} – NGẪM</title>`);
      html = setMeta(html, 'og:title', title);
      html = setMeta(html, 'og:description', desc);
      html = setMeta(html, 'description', q.content, 'name');
      html = setMeta(html, 'og:url', `${base}/quote/${slug}`);
      if (q.thumb) { html = setMeta(html, 'og:image', q.thumb); html = html.replace(/<meta property="og:image:(width|height)"[^>]*>\s*/g, ''); }
    }
  } catch (e) { console.error('og lỗi', e); }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
  res.status(200).send(html);
}
