import { Bookmark, Check, Info, Play, Star } from 'lucide-react';
import { useState } from 'react';
import { ARABIC_MEDIA_TYPE, backdropUrl } from '../lib/tmdbClient';
import type { MediaItem } from '../types/media';

const FALLBACK_BACKDROP = '/src/assets/images/cinema_hero_backdrop_1798542124375.jpg';

interface HeroSectionProps {
  item: MediaItem;
  isFavorite: boolean;
  onOpenDetail: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
}

export function HeroSection({
  item,
  isFavorite,
  onOpenDetail,
  onToggleFavorite,
}: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = (!imgFailed && backdropUrl(item.backdropPath, 'original')) || FALLBACK_BACKDROP;

  return (
    <section
      aria-label="العمل البارز"
      className="relative w-full min-h-[70vh] sm:min-h-[76vh] lg:min-h-[82vh] flex items-end overflow-hidden bg-[#0A0B0E]"
    >
      {/* Full-bleed backdrop */}
      <img
        src={src}
        alt={item.title}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Measured contrast scrims for RTL legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0A0B0E] via-[#0A0B0E]/55 to-[#0A0B0E]/30"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-l from-[#0A0B0E]/92 via-[#0A0B0E]/45 to-transparent"
      />

      {/* Content */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-14 sm:pb-20 pt-28">
        <div className="max-w-2xl space-y-5">
          {/* Unboxed metadata line */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#D4D8DF]">
            <span className="text-[#E5A00D] font-semibold">أحدث إصدار على Plex</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span>{ARABIC_MEDIA_TYPE[item.mediaType]}</span>
            {item.year && (
              <>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span className="tabular-nums">{item.year}</span>
              </>
            )}
            {item.voteAverage > 0 && (
              <>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 text-[#E5A00D] fill-[#E5A00D]" aria-hidden="true" />
                  {item.voteAverage.toFixed(1)}
                </span>
              </>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold leading-[1.15] text-white tracking-tight">
            {item.title}
          </h1>

          {item.overview && (
            <p className="text-base sm:text-lg leading-relaxed text-[#D4D8DF] line-clamp-3 max-w-xl">
              {item.overview}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              className="inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-lg bg-[#E5A00D] hover:bg-[#F2B429] text-[#0A0B0E] font-bold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A00D]"
            >
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>مشاهدة التفاصيل</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(item)}
              className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-white/12 hover:bg-white/20 text-white font-medium text-sm sm:text-base backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isFavorite ? (
                <>
                  <Check className="w-4 h-4 text-[#E5A00D] shrink-0" aria-hidden="true" />
                  <span>في المفضلة</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>أضف للمفضلة</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              className="hidden sm:inline-flex items-center justify-center gap-2 h-12 px-4 rounded-lg text-[#D4D8DF] hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>الطاقم والإعلان</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
