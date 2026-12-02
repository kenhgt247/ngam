// Nhận diện link video ngắn người dùng dán vào (YouTube Shorts, TikTok, Facebook Reels) và tạo link nhúng.
export type VideoKind = 'youtube' | 'tiktok' | 'facebook';

export function parseVideoLink(raw: string): { kind: VideoKind; id: string; url: string } | null {
  const u = raw.trim();
  let m = u.match(/(?:youtube\.com\/(?:shorts\/|watch\?(?:.*&)?v=|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  if (m) return { kind: 'youtube', id: m[1], url: `https://www.youtube.com/shorts/${m[1]}` };
  m = u.match(/tiktok\.com\/@[^/]+\/video\/(\d{8,25})/i) || u.match(/tiktok\.com\/(?:embed\/v2\/|player\/v1\/|v\/)(\d{8,25})/i);
  if (m) return { kind: 'tiktok', id: m[1], url: u.split('?')[0] };
  // Facebook: reel, watch?v=, /videos/<mã> hoặc /videos/<tên-video>/<mã> (cả m.facebook.com). fb.watch phải mở ra trước.
  m = u.match(/facebook\.com\/(?:reel\/|watch\/?\?(?:.*&)?v=|[^/]+\/videos\/(?:[^/?]+\/)?)(\d{6,25})/i);
  if (m) return { kind: 'facebook', id: m[1], url: /\/videos\//i.test(u) ? `https://www.facebook.com/${u.match(/facebook\.com\/([^/?]+)\/videos/i)![1]}/videos/${m[1]}` : `https://www.facebook.com/reel/${m[1]}` };
  return null;
}

/** Link rút gọn khi bấm "Chia sẻ → Sao chép liên kết" trên điện thoại: chưa có mã video, phải mở ra mới biết. */
export const isShortLink = (raw: string) =>
  /^https?:\/\/(?:(?:vt|vm)\.tiktok\.com\/|(?:www\.|m\.)?tiktok\.com\/t\/|(?:www\.|m\.|web\.)?facebook\.com\/share\/(?:[rvp]\/)?|fb\.watch\/|m\.facebook\.com\/story\.php)/i.test(raw.trim());

/** Link khung phát nhúng (tự phát, tắt tiếng) */
export function embedUrl(kind: VideoKind, id: string, url: string, width = 400, height = 711) {
  if (kind === 'youtube') return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${id}&rel=0&modestbranding=1`;
  if (kind === 'tiktok') return `https://www.tiktok.com/player/v1/${id}?autoplay=1&loop=1&music_info=0&description=0&rel=0`;
  // Facebook: dựng khung theo mã video (bài cũ có thể lưu link rút gọn/fb.watch mà khung phát không đọc được)
  // Video dọc (Reels) như mã nhúng chính thức của Facebook: link /reel/<mã> + cả chiều rộng lẫn chiều cao 9:16
  const isWatch = /\/videos\//i.test(url);          // ngam là video ngắn: mặc định coi là Reels (kể cả bài cũ lưu dạng watch?v=)
  const href = /^\d{6,25}$/.test(id) ? (isWatch ? `https://www.facebook.com/watch/?v=${id}` : `https://www.facebook.com/reel/${id}`) : url;
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false&autoplay=false&mute=0&allowfullscreen=true&width=${Math.round(width)}&height=${Math.round(height)}&t=0`;   // người xem tự bấm ▶ nên phát kèm tiếng luôn
}

export const KIND_NAME: Record<VideoKind, string> = { youtube: 'YouTube', tiktok: 'TikTok', facebook: 'Facebook' };
