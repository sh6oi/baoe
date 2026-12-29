import {
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  Film,
  Play,
  Star,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ARABIC_MEDIA_TYPE,
  PLEX_MODE_LABELS,
  backdropUrl,
  fetchMediaDetail,
  formatRuntime,
  posterUrl,
  profileUrl,
} from '../lib/tmdbClient';
import type { MediaDetail, MediaItem, MediaType } from '../types/media';
import { MediaCard } from './MediaCard';

const BACKDROP_FALLBACK = '/src/assets/images/cinema_hero_backdrop_1798542124375.jpg';
const POSTER_FALLBACK = '/src/assets/images/poster_fallback_art_1798542125097.jpg';

interface DetailViewProps {
  mediaType: MediaType;
  id: number;
  region: string;
  favorites: MediaItem[];
  onClose: () => void;
  onSelectMedia: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
}

export function DetailView({
  mediaType,
  id,
  region,
  favorites,
  onClose,
  onSelectMedia,
  onToggleFavorite,
}: DetailViewProps) {
  const [detail, setDetail] = useState<MediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setTrailerOpen(false);
    setBackdropFailed(false);
    setPosterFailed(false);

    fetchMediaDetail(mediaType, id, region, controller.signal)
      .then((data) => {
        setDetail(data);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err?.message || 'تعذر تحميل تفاصيل العمل.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [mediaType, id, region]);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (trailerOpen) {
          setTrailerOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, trailerOpen]);

  const isFavorite = detail
    ? favorites.some((f) => f.id === detail.id && f.mediaType === detail.mediaType)
    : false;

  const isItemFav = (item: MediaItem) =>
    favorites.some((f) => f.id === item.id && f.mediaType === item.mediaType);

  const heroImg =
    (!backdropFailed && backdropUrl(detail?.backdropPath ?? null, 'original')) || BACKDROP_FALLBACK;
  const posterImg =
    (!posterFailed && posterUrl(detail?.posterPath ?? null, 'w500')) || POSTER_FALLBACK;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={detail?.title || 'تفاصيل العمل'}
      className="fixed inset-0 z-50 bg-[#0A0B0E] overflow-y-auto"
    >
      {/* Top sticky close bar */}
      <div className="sticky top-0 z-30 h-16 bg-[#0A0B0E]/85 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-full flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#D4D8DF] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق صفحة التفاصيل"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8 items-start">
            <div className="aspect-[2/3] w-full max-w-[260px] rounded-xl skeleton-shimmer" />
            <div className="space-y-4 pt-2">
              <div className="h-10 w-2/3 rounded-lg skeleton-shimmer" />
              <div className="h-5 w-1/3 rounded-lg skeleton-shimmer" />
              <div className="h-24 w-full max-w-2xl rounded-lg skeleton-shimmer" />
              <div className="h-12 w-52 rounded-lg skeleton-shimmer" />
            </div>
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
          <Film className="w-10 h-10 text-[#E5A00D] mx-auto" aria-hidden="true" />
          <p className="text-lg font-bold text-white">{error}</p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center h-11 px-6 rounded-lg bg-[#E5A00D] text-[#0A0B0E] font-bold text-sm cursor-pointer"
          >
            العودة للرئيسية
          </button>
        </div>
      )}

      {!loading && detail && (
        <div className="pb-20">
          {/* Cinematic backdrop header */}
          <div className="relative">
            <div className="absolute inset-0 h-[420px] sm:h-[520px] overflow-hidden">
              <img
                src={heroImg}
                alt={detail.title}
                referrerPolicy="no-referrer"
                onError={() => setBackdropFailed(true)}
                className="w-full h-full object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A0B0E] via-[#0A0B0E]/70 to-[#0A0B0E]/35"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-l from-[#0A0B0E]/92 via-[#0A0B0E]/55 to-transparent"
              />
            </div>

            <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-16 pb-10">
              <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[290px_1fr] gap-8 lg:gap-12 items-start">
                {/* Poster */}
                <div className="w-[190px] sm:w-[240px] md:w-full aspect-[2/3] rounded-xl overflow-hidden bg-[#14161C] shadow-2xl shadow-black/60 mx-auto md:mx-0">
                  <img
                    src={posterImg}
                    alt={detail.title}
                    referrerPolicy="no-referrer"
                    onError={() => setPosterFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Primary metadata & actions */}
                <div className="space-y-6 pt-1">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#D4D8DF]">
                      <span className="text-[#E5A00D] font-semibold">
                        {ARABIC_MEDIA_TYPE[detail.mediaType]}
                      </span>
                      {detail.year && (
                        <>
                          <span aria-hidden="true" className="text-white/30">·</span>
                          <span className="tabular-nums">{detail.year}</span>
                        </>
                      )}
                      {detail.runtime && (
                        <>
                          <span aria-hidden="true" className="text-white/30">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-[#A1A7B3]" aria-hidden="true" />
                            {formatRuntime(detail.runtime)}
                          </span>
                        </>
                      )}
                      {detail.mediaType === 'tv' && detail.numberOfSeasons && (
                        <>
                          <span aria-hidden="true" className="text-white/30">·</span>
                          <span className="tabular-nums">
                            {detail.numberOfSeasons} مواسم
                          </span>
                        </>
                      )}
                      {detail.voteAverage > 0 && (
                        <>
                          <span aria-hidden="true" className="text-white/30">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums text-[#E5A00D] font-semibold">
                            <Star className="w-4 h-4 fill-[#E5A00D]" aria-hidden="true" />
                            {detail.voteAverage.toFixed(1)}
                            <span className="text-[#A1A7B3] font-normal">/ 10</span>
                          </span>
                        </>
                      )}
                    </div>

                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight">
                      {detail.title}
                    </h1>

                    {detail.originalTitle && detail.originalTitle !== detail.title && (
                      <p dir="ltr" className="text-right text-sm text-[#A1A7B3]">
                        {detail.originalTitle}
                      </p>
                    )}

                    {detail.tagline && (
                      <p className="text-base text-[#E5A00D]/90 italic pt-1">{detail.tagline}</p>
                    )}
                  </div>

                  {/* Genres as clean unboxed inline text */}
                  {detail.genres.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#D4D8DF]">
                      {detail.genres.map((g, idx) => (
                        <span key={g.id} className="inline-flex items-center gap-2">
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-white/25">·</span>
                          )}
                          <span>{g.name}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Storyline */}
                  <div className="space-y-2 max-w-2xl">
                    <h2 className="text-sm font-bold text-[#A1A7B3]">القصة</h2>
                    <p className="text-base leading-relaxed text-[#E4E7EC]">
                      {detail.overview || 'لا يتوفر ملخص عربي لهذا العمل حالياً.'}
                    </p>
                  </div>

                  {/* Director / Creator */}
                  {detail.director && (
                    <div className="text-sm text-[#A1A7B3]">
                      <span>{detail.mediaType === 'movie' ? 'إخراج: ' : 'تأليف: '}</span>
                      <span className="text-white font-medium">{detail.director}</span>
                    </div>
                  )}

                  {/* Plex availability line */}
                  {detail.plex.modes.length > 0 && (
                    <div className="text-sm text-[#D4D8DF]">
                      <span>متاح على Plex ({detail.plex.region}): </span>
                      <span className="text-[#E5A00D] font-medium">
                        {detail.plex.modes
                          .map((mode) => PLEX_MODE_LABELS[mode] || mode)
                          .join(' · ')}
                      </span>
                    </div>
                  )}

                  {/* Primary & secondary CTAs */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={detail.plex.plexUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-lg bg-[#E5A00D] hover:bg-[#F2B429] text-[#0A0B0E] font-bold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A00D]"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                      <span>شاهد الآن على Plex</span>
                      <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(detail)}
                      className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isFavorite ? (
                        <>
                          <Check className="w-4 h-4 text-[#E5A00D]" aria-hidden="true" />
                          <span>في المفضلة</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-4 h-4" aria-hidden="true" />
                          <span>أضف للمفضلة</span>
                        </>
                      )}
                    </button>

                    {detail.trailer && (
                      <button
                        type="button"
                        onClick={() => setTrailerOpen(true)}
                        className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-[#14161C] border border-white/15 hover:border-[#E5A00D]/60 text-white font-medium text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-4 h-4 text-[#E5A00D]" aria-hidden="true" />
                        <span>الإعلان الترويجي</span>
                      </button>
                    )}
                  </div>

                  {/* Direct Plex search fallback link */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A1A7B3]">
                    <a
                      href={detail.plex.plexSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#E5A00D] underline underline-offset-4 transition-colors"
                    >
                      البحث عن العمل مباشرة داخل Plex
                    </a>
                    {detail.plex.tmdbWatchLink && (
                      <a
                        href={detail.plex.tmdbWatchLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-white underline underline-offset-4 transition-colors"
                      >
                        عرض جميع خيارات المشاهدة على TMDB
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inline Trailer Section */}
          {detail.trailer && (
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-white">الإعلان الترويجي</h2>
              {trailerOpen ? (
                <div className="relative w-full max-w-4xl aspect-video rounded-xl overflow-hidden bg-[#14161C] border border-white/10">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${detail.trailer.key}?autoplay=1&rel=0`}
                    title={detail.trailer.name || `إعلان ${detail.title}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  className="group relative w-full max-w-4xl aspect-video rounded-xl overflow-hidden bg-[#14161C] border border-white/10 flex items-center justify-center cursor-pointer"
                >
                  <img
                    src={heroImg}
                    alt={`معاينة إعلان ${detail.title}`}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-black/45 group-hover:bg-black/35 transition-colors"
                  />
                  <div className="relative z-10 flex flex-col items-center gap-3">
                    <span className="w-16 h-16 rounded-full bg-[#E5A00D] text-[#0A0B0E] flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Play className="w-7 h-7 fill-current mr-0.5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold text-white">
                      تشغيل الإعلان الترويجي
                    </span>
                  </div>
                </button>
              )}
            </section>
          )}

          {/* Cast section */}
          {detail.cast.length > 0 && (
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 space-y-5">
              <h2 className="text-xl sm:text-2xl font-bold text-white">طاقم التمثيل</h2>
              <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                {detail.cast.map((member) => {
                  const photo = profileUrl(member.profilePath);
                  return (
                    <div
                      key={member.id}
                      className="w-[124px] sm:w-[138px] shrink-0 space-y-2"
                    >
                      <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#14161C] flex items-center justify-center">
                        {photo ? (
                          <img
                            src={photo}
                            alt={member.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <User className="w-8 h-8 text-[#525866]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-white truncate">
                          {member.name}
                        </p>
                        {member.character && (
                          <p className="text-xs text-[#A1A7B3] truncate">
                            {member.character}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recommendations on Plex */}
          {detail.recommendations.length > 0 && (
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 space-y-5">
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                أعمال مشابهة متاحة على Plex
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {detail.recommendations.map((rec) => (
                  <MediaCard
                    key={`${rec.mediaType}:${rec.id}`}
                    item={rec}
                    isFavorite={isItemFav(rec)}
                    onSelect={onSelectMedia}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
