import { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

/** Bảng trượt lên từ dưới (dùng chung cho Khám phá, Tìm kiếm, Chia sẻ, Thêm...). */
export function Sheet({ isOpen, onClose, title, children, tall }: { isOpen: boolean; onClose: () => void; title: string; children: ReactNode; tall?: boolean }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
          onTouchStart={e => e.stopPropagation()}>
          <motion.div className={`w-full sm:max-w-lg bg-reu-2 text-kem rounded-t-3xl border-t border-white/10 shadow-2xl flex flex-col ${tall ? 'h-[85dvh]' : 'max-h-[85dvh]'}`}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h2 className="font-serif text-xl">{title}</h2>
              <button onClick={onClose} className="p-2 -mr-2 text-kem/60" aria-label="Đóng"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-5 pb-6 overflow-y-auto no-scrollbar safe-bottom">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SheetItem({ icon, label, hint, onClick, danger }: { icon: ReactNode; label: string; hint?: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-4 py-3.5 border-b border-white/5 text-left active:bg-white/5 ${danger ? 'text-rose-300' : ''}`}>
      <span className="w-10 h-10 rounded-full bg-white/8 bg-white/10 flex items-center justify-center shrink-0">{icon}</span>
      <span className="flex-1">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-xs text-kem/55 mt-0.5">{hint}</span>}
      </span>
    </button>
  );
}
