import { Menu, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export type NavTab = 'home' | 'movies' | 'tv' | 'favorites' | 'search';

interface NavbarProps {
  activeTab: NavTab;
  favoritesCount: number;
  onNavigate: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'movies', label: 'أفلام' },
  { id: 'tv', label: 'مسلسلات' },
  { id: 'favorites', label: 'المفضلة' },
];

export function Navbar({ activeTab, favoritesCount, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSelect = (tab: NavTab) => {
    onNavigate(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
        scrolled || mobileMenuOpen
          ? 'bg-[#0A0B0E]/95 backdrop-blur-md border-b border-white/10'
          : 'bg-gradient-to-b from-[#0A0B0E]/90 via-[#0A0B0E]/50 to-transparent'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="text-xl font-extrabold tracking-tight text-white hover:text-[#E5A00D] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A00D]"
        >
          شاشة <span className="text-[#E5A00D]">بلكس</span>
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A00D] ${
                  isActive ? 'text-white' : 'text-[#A1A7B3] hover:text-white'
                }`}
              >
                {item.label}
                {item.id === 'favorites' && favoritesCount > 0 && (
                  <span className="mr-1.5 text-xs text-[#E5A00D] tabular-nums">
                    ({favoritesCount})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-0.5 bg-[#E5A00D] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action (search) + mobile drawer trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('search')}
            aria-label="البحث والتصفية"
            className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A00D] ${
              activeTab === 'search'
                ? 'bg-[#E5A00D] text-[#0A0B0E]'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">بحث</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg bg-white/10 text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <nav
          aria-label="قائمة الجوال"
          className="md:hidden border-t border-white/10 bg-[#0A0B0E]/98 px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-right px-4 py-3 rounded-lg text-base font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white/10 text-[#E5A00D]'
                    : 'text-[#D4D8DF] hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
                {item.id === 'favorites' && favoritesCount > 0 && (
                  <span className="mr-2 text-sm text-[#E5A00D] tabular-nums">
                    ({favoritesCount})
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
