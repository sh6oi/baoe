import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import type { MediaItem, MediaType } from '../types/media';
import { MediaCard } from './MediaCard';

interface MediaRowProps {
  title: string;
  subtitle?: string;
  items: MediaItem[];
  favorites: MediaItem[];
  onSelect: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onViewAll?: (opts: { mediaType?: MediaType; genreId?: number }) => void;
  mediaType?: MediaType;
  genreId?: number;
}

export function MediaRow({
  title,
  subtitle,
  items,
  favorites,
  onSelect,
  onToggleFavorite,
  onViewAll,
  mediaType,
  genreId,
}: MediaRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const isFav = (item: MediaItem) =>
    favorites.some((fav) => fav.id === item.id && fav.mediaType === item.mediaType);

  // In RTL horizontal flex containers, scrolling "forward" (towards the left edge) uses negative scrollBy values in modern browsers.
  const scrollByDirection = (direction: 'start' | 'end') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.8, 300);
    el.scrollBy({
      left: direction === 'end' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  if (!items.length) return null;

  return (
    <section className="space-y-4">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-white truncate">{title}</h2>
          {subtitle && <p className="text-sm text-[#A1A7B3]">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onViewAll && (mediaType || genreId) && (
            <button
              type="button"
              onClick={() => onViewAll({ mediaType, genreId })}
              className="text-sm font-medium text-[#E5A00D] hover:text-[#F2B429] transition-colors whitespace-nowrap shrink-0 ml-2 cursor-pointer"
            >
              عرض الكل
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollByDirection('start')}
            aria-label={`التمرير لليمين في ${title}`}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#14161C] border border-white/10 text-[#D4D8DF] hover:text-white hover:border-[#E5A00D]/60 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection('end')}
            aria-label={`التمرير لليسار في ${title}`}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#14161C] border border-white/10 text-[#D4D8DF] hover:text-white hover:border-[#E5A00D]/60 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
      >
        {items.map((item) => (
          <MediaCard
            key={`${item.mediaType}:${item.id}`}
            item={item}
            isFavorite={isFav(item)}
            onSelect={onSelect}
            onToggleFavorite={onToggleFavorite}
            className="w-[148px] sm:w-[176px] lg:w-[196px] shrink-0 snap-start"
          />
        ))}
      </div>
    </section>
  );
}
