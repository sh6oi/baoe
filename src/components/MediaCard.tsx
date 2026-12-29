import { Bookmark, Check, Star } from 'lucide-react';
import { useState } from 'react';
import { ARABIC_MEDIA_TYPE, posterUrl } from '../lib/tmdbClient';
import type { MediaItem } from '../types/media';

const POSTER_FALLBACK = '/src/assets/images/poster_fallback_art_1798542125097.jpg';

interface MediaCardProps {
  item: MediaItem;
  isFavorite: boolean;
  onSelect: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  className?: string;
}

export function MediaCard({
  item,
  isFavorite,
  onSelect,
  onToggleFavorite,
  className = '',
}: MediaCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = (!imgFailed && posterUrl(item.posterPath, 'w500')) || POSTER_FALLBACK;

  return (
    <article className={`group relative flex flex-col ${className}`}>
      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-[#14161C]">
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="block w-full h-full text-right cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A00D]"
          aria-label={`عرض تفاصيل ${item.title}`}
        >
          <img
            src={src}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />

          {/* Subtle gradient overlay on fallback or hover */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-200 bg-gradient-to-t from-[#0A0B0E]/85 via-transparent to-transparent ${
              !item.posterPath || imgFailed ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          />

          {/* Clean fallback title only when TMDB poster is missing */}
          {(!item.posterPath || imgFailed) && (
            <div className="absolute inset-x-3 bottom-4 text-center">
              <p className="text-sm font-bold text-white line-clamp-2">{item.title}</p>
            </div>
          )}
        </button>

        {/* Quick favorite toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(item);
          }}
          aria-label={isFavorite ? `إزالة ${item.title} من المفضلة` : `إضافة ${item.title} إلى المفضلة`}
          className={`absolute top-2.5 left-2.5 w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer backdrop-blur-md ${
            isFavorite
              ? 'bg-[#E5A00D] text-[#0A0B0E] opacity-100'
              : 'bg-[#0A0B0E]/75 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:bg-[#E5A00D] hover:text-[#0A0B0E]'
          }`}
        >
          {isFavorite ? (
            <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          ) : (
            <Bookmark className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Unboxed title & clean typographic metadata */}
      <div className="pt-2.5 space-y-1">
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="block w-full text-right text-sm font-semibold text-[#F4F5F7] group-hover:text-[#E5A00D] transition-colors truncate cursor-pointer"
        >
          {item.title}
        </button>
        <div className="flex items-center gap-1.5 text-xs text-[#A1A7B3]">
          <span>{ARABIC_MEDIA_TYPE[item.mediaType]}</span>
          {item.year && (
            <>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="tabular-nums">{item.year}</span>
            </>
          )}
          {item.voteAverage > 0 && (
            <>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#E5A00D]">
                <Star className="w-3 h-3 fill-[#E5A00D]" aria-hidden="true" />
                {item.voteAverage.toFixed(1)}
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
