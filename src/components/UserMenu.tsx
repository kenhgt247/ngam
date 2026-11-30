import { useState } from 'react';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { auth } from '../lib/firebase';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { useAuth } from '../hooks/useAuth';
import { Link } from 'react-router-dom';

export function UserMenu() {
  const { user, dbUser } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsMenuOpen(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <>
      <div className="relative">
        {user ? (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="w-9 h-9 rounded-full overflow-hidden border-2 border-kem/40 focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full bg-white/20 flex items-center justify-center text-white">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogin}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-black/25 backdrop-blur-md border border-white/20 rounded-full text-kem text-sm font-medium"
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập</span>
          </button>
        )}

        {isMenuOpen && user && (
          <div className="absolute right-0 mt-2 w-48 bg-reu-2/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
            <div className="px-4 py-3 border-b border-white/10">
              <p className="text-sm font-medium text-white truncate">{user.displayName}</p>
              <p className="text-xs text-white/50 truncate">{user.email}</p>
            </div>
            <div className="p-2">
              {dbUser?.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                >
                  <UserIcon className="w-4 h-4" />
                  Quản trị viên
                </Link>
              )}
              <Link
                to={`/profile/${user.uid}`}
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              >
                <UserIcon className="w-4 h-4" />
                Trang cá nhân
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-white/10 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export async function loginGoogle() {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); return true; } catch (e) { console.error('Login error:', e); return false; }
}
