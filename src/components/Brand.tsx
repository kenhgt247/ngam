import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

/** Màn hình chờ có logo NGẪM */
export function Splash() {
  return (
    <div className="w-full h-[100dvh] flex flex-col items-center justify-center gap-5 bg-[#FDF8EC]">
      <img src="/logo-192.png" alt="NGẪM" width={120} height={120} className="w-28 h-28 rounded-full shadow-lg animate-pulse" />
      <p className="font-serif italic text-[#2E5E2B] text-base tracking-wide">Chậm lại một chút để ngẫm sâu hơn</p>
    </div>
  );
}

/** Nút logo tròn ở góc trên */
export function LogoButton({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 pointer-events-auto group" title="Giới thiệu NGẪM">
      <img src="/logo-96.png" alt="NGẪM" width={44} height={44}
        className="w-11 h-11 rounded-full shadow-lg ring-2 ring-white/40 bg-[#FDF8EC] transition-transform group-active:scale-95" />
      <span className="font-serif text-lg font-semibold tracking-[0.2em] text-white/90 drop-shadow-md">NGẪM</span>
    </button>
  );
}

/** Bảng giới thiệu có ảnh bìa */
export function AboutSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="relative w-full sm:max-w-xl bg-[#FDF8EC] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
            initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={e => e.stopPropagation()}>
            <img src="/cover.jpg" alt="NGẪM – Trang chia sẻ video và những câu nói hay" className="w-full h-auto block" />
            <button onClick={onClose} className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center" aria-label="Đóng">
              <X className="w-5 h-5" />
            </button>
            <div className="px-6 py-5 text-[#3B2A22]">
              <p className="text-[15px] leading-relaxed">
                <b>NGẪM</b> là nơi chia sẻ những câu nói hay và video ngắn về cuộc sống. Mỗi ngày một câu, đọc chậm, ngẫm sâu.
              </p>
              <p className="mt-3 text-sm text-[#2E5E2B] font-serif italic">“Chậm lại một chút để ngẫm sâu hơn”</p>
              <button onClick={onClose} className="mt-5 w-full py-3 rounded-full bg-[#2E5E2B] text-[#FDF8EC] font-medium active:scale-[.98]">Đọc tiếp</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
