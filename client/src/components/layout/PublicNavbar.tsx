import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X, ArrowUpRight } from 'lucide-react';
import { BrandLogo } from '../ui/Primitives';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export function PublicNavbar() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Explore', to: '/explore' },
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'AI Technology', to: '/ai-technology' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#FFF4E5]/90 dark:bg-[#181512]/90 backdrop-blur-md border-b border-[#E8DCCB] dark:border-[#3A322B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0">
          <BrandLogo />
        </Link>

        <nav className="hidden md:flex items-center gap-1.5">
          {navLinks.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#202020] text-[#FFF4E5] dark:bg-[#FF6B35] dark:text-white'
                    : 'text-[#202020] dark:text-[#FFF4E5] hover:bg-[#FFD6C2] dark:hover:bg-[#35271E]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="p-2.5 rounded-full bg-white dark:bg-[#221E1A] border border-[#E8DCCB] dark:border-[#3A322B] text-[#202020] dark:text-[#FFF4E5] hover:border-[#202020] transition-colors"
            aria-label="Toggle theme"
            title="Switch editorial theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#FF6B35]" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <Link
              to="/dashboard"
              className="btn-sunset px-5 py-2.5 rounded-full text-sm font-bold inline-flex items-center gap-1.5"
            >
              Dashboard <ArrowUpRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="px-4 py-2 rounded-full text-sm font-bold text-[#202020] dark:text-[#FFF4E5] hover:bg-[#FFD6C2] dark:hover:bg-[#35271E] transition-colors"
              >
                Login
              </Link>
              <Link
                to="/auth?mode=register"
                className="btn-sunset px-5 py-2.5 rounded-full text-sm font-bold inline-flex items-center gap-1.5"
              >
                Get Started <ArrowUpRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full bg-white dark:bg-[#221E1A] border border-[#E8DCCB]"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#FF6B35]" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-xl bg-white dark:bg-[#221E1A] border-2 border-[#202020]"
            aria-label="Open menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8DCCB] dark:border-[#3A322B] bg-white dark:bg-[#221E1A] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#202020] dark:text-[#FFF4E5] hover:bg-[#FFF4E5] dark:hover:bg-[#35271E]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 flex flex-col gap-2.5 border-t border-[#E8DCCB] dark:border-[#3A322B]">
            {user ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="btn-sunset px-4 py-2.5 rounded-xl text-sm font-bold text-center"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-outline-ink px-4 py-2.5 rounded-xl text-sm font-bold text-center"
                >
                  Login
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-sunset px-4 py-2.5 rounded-xl text-sm font-bold text-center"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
