// Kiểm duyệt tự động cho bài đăng và bình luận của người dùng.
// Bài sạch được đăng ngay; bài có từ cấm bị chặn kèm lý do. Danh sách sửa được ở đây.

export const BANNED: Record<string, string[]> = {
  'quảng cáo': [
    'zalo', 'inbox', 'ib', 'hotline', 'sđt', 'số điện thoại', 'liên hệ ngay', 'mua ngay', 'đặt hàng', 'chốt đơn', 'giá rẻ',
    'khuyến mãi', 'giảm giá', 'freeship', 'shopee', 'lazada', 'tiktok shop', 'kiếm tiền online', 'việc nhẹ lương cao',
    'vay tiền', 'vay nhanh', 'cá độ', 'nhà cái', 'casino', 'lô đề', 'tài xỉu', 'nổ hũ', 'đổi thưởng', 'link bio', 'bấm link',
    'click link', 'đăng ký kênh', 'follow kênh', 'telegram',
  ],
  'tục tĩu': [
    'địt', 'đụ', 'đéo', 'lồn', 'cặc', 'buồi', 'đĩ', 'cave', 'chó đẻ', 'mẹ mày', 'bố mày', 'đm', 'đmm', 'đcm', 'dm', 'dmm',
    'dcm', 'dkm', 'đkm', 'vcl', 'vkl', 'vl', 'clgt', 'cmm', 'cc', 'óc chó', 'súc vật', 'đồ chó', 'thằng chó', 'con chó cái',
  ],
  'vũ khí': ['súng', 'đạn', 'lựu đạn', 'thuốc nổ', 'bom', 'mìn', 'vũ khí', 'dao găm', 'mã tấu', 'kiếm nhật'],
  'thuốc lá, chất cấm': [
    'thuốc lá', 'thuốc lào', 'vape', 'shisha', 'xì gà', 'cần sa', 'ma túy', 'ma tuý', 'heroin', 'thuốc lắc', 'ketamine',
    'cỏ mỹ', 'bóng cười', 'hàng trắng', 'thuốc phiện',
  ],
  'nội dung người lớn': [
    'sex', 'xxx', 'porn', 'khiêu dâm', 'làm tình', 'chịch', 'nude', '18+', 'phim người lớn', 'gái gọi', 'kích dục',
    'dâm dục', 'dâm đãng', 'dâm ô', 'nứng', 'thủ dâm', 'sugar baby', 'onlyfans',
  ],
};

// Viết không dấu để lách luật (chỉ khớp khi người viết gõ không dấu, nên "các bạn", "đeo kính" không bị chặn nhầm)
const NO_ACCENT: Record<string, string[]> = {
  'tục tĩu': ['dit me', 'dit con', 'djt', 'du ma', 'du me', 'dm may', 'me may', 'deo me'],
  'quảng cáo': ['ca do', 'nha cai', 'tai xiu', 'no hu', 'vay tien'],
  'vũ khí': ['sung dan', 'luu dan', 'thuoc no'],
  'thuốc lá, chất cấm': ['thuoc la', 'ma tuy', 'can sa', 'thuoc lac'],
  'nội dung người lớn': ['khieu dam', 'lam tinh', 'phim sex'],
};

export const LIMITS = { minLen: 10, maxLen: 300, maxLines: 8, perDay: 5, commentMax: 300, hideAfterReports: 3 };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
const word = (list: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(${list.map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'iu');
const RX = Object.entries(BANNED).map(([k, l]) => [k, word(l)] as const);
const RX2 = Object.entries(NO_ACCENT).map(([k, l]) => [k, word(l)] as const);
const LINK = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|vn|net|org|xyz|info|shop|link|me|io|top|site|online)(?![\p{L}\p{N}]))/iu;
const PHONE = /(\+?84|0)[\s.-]?\d([\s.-]?\d){7,9}/;

export function stripAccents(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

/** Trả về null nếu sạch, hoặc câu giải thích lý do bị chặn. */
export function checkText(text: string): string | null {
  const t = text.normalize('NFC');
  // gom chữ bị chèn dấu chấm/gạch: "s.e.x", "đ-ị-t"
  const joined = t.replace(/(?<=\p{L})[.\-_*]+(?=\p{L})/gu, '');
  if (LINK.test(t)) return 'Không được chèn đường link hay tên trang web.';
  if (PHONE.test(t)) return 'Không được ghi số điện thoại.';
  for (const src of [t, joined]) {
    for (const [k, rx] of RX) if (rx.test(src)) return `Nội dung có từ thuộc nhóm "${k}" nên không đăng được.`;
  }
  for (const [k, rx] of RX2) if (rx.test(joined)) return `Nội dung có từ thuộc nhóm "${k}" nên không đăng được.`;
  return null;
}

/** Kiểm tra độ dài + từ cấm cho một câu đăng mới. */
export function checkQuote(content: string): string | null {
  const c = content.trim();
  if (c.length < LIMITS.minLen) return `Câu quá ngắn (tối thiểu ${LIMITS.minLen} ký tự).`;
  if (c.length > LIMITS.maxLen) return `Câu quá dài (tối đa ${LIMITS.maxLen} ký tự).`;
  if (c.split('\n').length > LIMITS.maxLines) return `Tối đa ${LIMITS.maxLines} dòng.`;
  return checkText(c);
}

export const REPORT_REASONS = ['Quảng cáo, spam', 'Tục tĩu, xúc phạm', 'Bạo lực, vũ khí', 'Thuốc lá, chất cấm', 'Nội dung người lớn', 'Lý do khác'];
