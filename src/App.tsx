import { Bookmark, ChevronLeft, ChevronRight, Film, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DetailView } from './components/DetailView';
import { FilterBar } from './components/FilterBar';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { MediaCard } from './components/MediaCard';
import { MediaRow } from './components/MediaRow';
import { Navbar, type NavTab } from './components/Navbar';
import { SetupScreen } from './components/SetupScreen';
import { GridSkeleton, HeroSkeleton, RowSkeleton } from './components/Skeletons';
import {
  isFavoriteItem,
  loadFavorites,
  loadPreferredRegion,
  saveFavorites,
  savePreferredRegion,
  toggleFavoriteItem,
} from './lib/favorites';
import {
  ApiClientError,
  fetchDiscover,
  fetchHome,
  fetchSearch,
} from './lib/tmdbClient';
import type {
  FilterState,
  Genre,
  HomePayload,
  MediaItem,
  MediaType,
} from './types/media';

const DEFAULT_FILTERS: FilterState = {
  query: '',
  type: 'all',
  genre: '',
  year: '',
  minRating: '',
  sort: 'popularity.desc',
};

function parseHashDetail(): { mediaType: MediaType; id: number } | null {
  const hash = window.location.hash.replace(/^#/, '');
  const match = hash.match(/^(movie|tv)\/(\d+)$/);
  if (!match) return null;
  return { mediaType: match[1] as MediaType, id: Number(match[2]) };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [region, setRegion] = useState<string>(() => loadPreferredRegion());
  const [favorites, setFavorites] = useState<MediaItem[]>(() => loadFavorites());

  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<{ code: string; message: string } | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [genres, setGenres] = useState<{ movie: Genre[]; tv: Genre[] }>({
    movie: [],
    tv: [],
  });

  // Browse & search state
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [browseItems, setBrowseItems] = useState<MediaItem[]>([]);
  const [browseLoading, setBrowseLoading] = useState(false);
  const [browseError, setBrowseError] = useState<string | null>(null);
  const [browsePage, setBrowsePage] = useState(1);
  const [browseTotalPages, setBrowseTotalPages] = useState(1);
  const [browseTotalResults, setBrowseTotalResults] = useState(0);

  // Detail modal synced with URL hash for native Back button support
  const [selectedDetail, setSelectedDetail] = useState<{
    mediaType: MediaType;
    id: number;
  } | null>(() => parseHashDetail());

  useEffect(() => {
    const onHashChange = () => setSelectedDetail(parseHashDetail());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    savePreferredRegion(region);
  }, [region]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(filters.query.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [filters.query]);

  // Fetch home catalog & genres
  useEffect(() => {
    const controller = new AbortController();
    setHomeLoading(true);
    setHomeError(null);

    fetchHome(region, controller.signal)
      .then((data) => {
        setHomeData(data);
        setGenres(data.genres);
        setHomeLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError) {
          setHomeError({ code: err.code, message: err.message });
        } else {
          setHomeError({
            code: 'NETWORK_ERROR',
            message: 'تعذر الاتصال بالخادم حالياً.',
          });
        }
        setHomeLoading(false);
      });

    return () => controller.abort();
  }, [region, retryTick]);

  // Active genre list depending on current tab/type filter
  const activeGenres = useMemo(() => {
    const currentType =
      activeTab === 'movies'
        ? 'movie'
        : activeTab === 'tv'
          ? 'tv'
          : filters.type;

    if (currentType === 'movie') return genres.movie;
    if (currentType === 'tv') return genres.tv;

    // Deduplicate combined movie + tv genres
    const map = new Map<number, Genre>();
    for (const g of [...genres.movie, ...genres.tv]) {
      if (!map.has(g.id)) map.set(g.id, g);
    }
    return Array.from(map.values());
  }, [activeTab, filters.type, genres]);

  // Fetch Movies / TV / Search view results
  useEffect(() => {
    if (activeTab === 'home' || activeTab === 'favorites') return;
    if (homeError?.code === 'TMDB_NOT_CONFIGURED') return;

    const controller = new AbortController();
    setBrowseLoading(true);
    setBrowseError(null);

    const effectiveType: 'all' | MediaType =
      activeTab === 'movies' ? 'movie' : activeTab === 'tv' ? 'tv' : filters.type;

    const run =
      activeTab === 'search' && debouncedQuery
        ? fetchSearch(
            {
              region,
              query: debouncedQuery,
              type: effectiveType,
              genre: filters.genre,
              year: filters.year,
              minRating: filters.minRating,
            },
            controller.signal
          ).then((res) => {
            setBrowseItems(res.results);
            setBrowseTotalPages(1);
            setBrowseTotalResults(res.totalResults);
          })
        : fetchDiscover(
            {
              region,
              type: effectiveType,
              genre: filters.genre,
              year: filters.year,
              minRating: filters.minRating,
              sort: filters.sort,
              page: browsePage,
            },
            controller.signal
          ).then((res) => {
            setBrowseItems(res.results);
            setBrowseTotalPages(res.totalPages);
            setBrowseTotalResults(res.totalResults);
          });

    run
      .then(() => {
        if (!controller.signal.aborted) setBrowseLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setBrowseError(err?.message || 'تعذر تحميل النتائج.');
        setBrowseLoading(false);
      });

    return () => controller.abort();
  }, [
    activeTab,
    region,
    filters.type,
    filters.genre,
    filters.year,
    filters.minRating,
    filters.sort,
    debouncedQuery,
    browsePage,
    retryTick,
    homeError?.code,
  ]);

  const handleNavigate = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    setBrowsePage(1);
    if (tab === 'movies') {
      setFilters({ ...DEFAULT_FILTERS, type: 'movie' });
    } else if (tab === 'tv') {
      setFilters({ ...DEFAULT_FILTERS, type: 'tv' });
    } else if (tab === 'search') {
      setFilters((prev) => ({ ...prev, query: prev.query }));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFilterChange = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setBrowsePage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      type: activeTab === 'movies' ? 'movie' : activeTab === 'tv' ? 'tv' : 'all',
      query: activeTab === 'search' ? '' : prev.query,
    }));
    setBrowsePage(1);
  }, [activeTab]);

  const handleViewAll = useCallback((opts: { mediaType?: MediaType; genreId?: number }) => {
    const nextTab: NavTab = opts.mediaType === 'tv' ? 'tv' : opts.mediaType === 'movie' ? 'movies' : 'search';
    setActiveTab(nextTab);
    setFilters({
      ...DEFAULT_FILTERS,
      type: opts.mediaType || 'all',
      genre: opts.genreId ? String(opts.genreId) : '',
    });
    setBrowsePage(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenDetail = useCallback((item: MediaItem) => {
    window.location.hash = `${item.mediaType}/${item.id}`;
    setSelectedDetail({ mediaType: item.mediaType, id: item.id });
  }, []);

  const handleCloseDetail = useCallback(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setSelectedDetail(null);
  }, []);

  const handleToggleFavorite = useCallback((item: MediaItem) => {
    setFavorites((prev) => toggleFavoriteItem(prev, item));
  }, []);

  const isFav = useCallback(
    (item: MediaItem) => isFavoriteItem(favorites, item.mediaType, item.id),
    [favorites]
  );

  const showSetup = Boolean(homeError && !homeLoading && !homeData);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0E] text-[#F4F5F7]">
      <Navbar
        activeTab={activeTab}
        favoritesCount={favorites.length}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {showSetup && activeTab !== 'favorites' && (
          <SetupScreen
            errorCode={homeError?.code}
            message={homeError?.message}
            loading={homeLoading}
            onRetry={() => setRetryTick((t) => t + 1)}
          />
        )}

        {/* Home View */}
        {!showSetup && activeTab === 'home' && (
          <>
            {homeLoading ? (
              <div className="space-y-12 pb-12">
                <HeroSkeleton />
                <RowSkeleton />
                <RowSkeleton />
              </div>
            ) : (
              <div className="space-y-12 sm:space-y-14 pb-8">
                {homeData?.hero && (
                  <HeroSection
                    item={homeData.hero}
                    isFavorite={isFav(homeData.hero)}
                    onOpenDetail={handleOpenDetail}
                    onToggleFavorite={handleToggleFavorite}
                  />
                )}

                {homeData?.sections.map((section) => (
                  <MediaRow
                    key={section.id}
                    title={section.title}
                    subtitle={section.subtitle}
                    items={section.items}
                    favorites={favorites}
                    mediaType={section.mediaType}
                    genreId={section.genreId}
                    onSelect={handleOpenDetail}
                    onToggleFavorite={handleToggleFavorite}
                    onViewAll={handleViewAll}
                  />
                ))}

                {homeData && homeData.sections.length === 0 && (
                  <div className="max-w-lg mx-auto px-4 py-32 text-center space-y-3">
                    <Film className="w-10 h-10 text-[#E5A00D] mx-auto" aria-hidden="true" />
                    <h2 className="text-xl font-bold text-white">
                      لا توجد أعمال متاحة حالياً لمنطقة {region}
                    </h2>
                    <p className="text-sm text-[#A1A7B3]">
                      جرب تغيير منطقة المشاهدة من صفحة البحث لاستعراض مكتبة Plex الكاملة.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Movies / TV / Search Views */}
        {!showSetup && (activeTab === 'movies' || activeTab === 'tv' || activeTab === 'search') && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-28 pb-10 space-y-8">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {activeTab === 'movies'
                  ? 'أفلام متاحة على Plex'
                  : activeTab === 'tv'
                    ? 'مسلسلات متاحة على Plex'
                    : 'البحث والتصفية في مكتبة Plex'}
              </h1>
              <p className="text-sm text-[#A1A7B3]">
                {activeTab === 'search' && debouncedQuery
                  ? `عرض نتائج "${debouncedQuery}" المتوفرة فقط على Plex (منطقة ${region})`
                  : `يتم عرض الأعمال المتوفرة للمشاهدة على Plex (معرف المزود 538) لمنطقة ${region}`}
              </p>
            </div>

            <FilterBar
              filters={filters}
              region={region}
              genres={activeGenres}
              showSearchInput={activeTab === 'search'}
              onChange={handleFilterChange}
              onRegionChange={(next) => {
                setRegion(next);
                setBrowsePage(1);
              }}
              onReset={handleResetFilters}
            />

            {browseError && (
              <div className="rounded-xl bg-[#14161C] border border-white/10 p-6 text-center space-y-2">
                <p className="text-base font-semibold text-white">{browseError}</p>
                <button
                  type="button"
                  onClick={() => setRetryTick((t) => t + 1)}
                  className="text-sm font-medium text-[#E5A00D] hover:underline cursor-pointer"
                >
                  إعادة المحاولة
                </button>
              </div>
            )}

            {browseLoading ? (
              <GridSkeleton count={12} />
            ) : browseItems.length > 0 ? (
              <>
                <div className="flex items-center justify-between text-xs text-[#A1A7B3]">
                  <span className="tabular-nums">
                    إجمالي النتائج: {browseTotalResults.toLocaleString('en-US')}
                  </span>
                  {browseTotalPages > 1 && (
                    <span className="tabular-nums">
                      صفحة {browsePage} من {browseTotalPages}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7 sm:gap-x-5">
                  {browseItems.map((item) => (
                    <MediaCard
                      key={`${item.mediaType}:${item.id}`}
                      item={item}
                      isFavorite={isFav(item)}
                      onSelect={handleOpenDetail}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>

                {/* Pagination for discover views */}
                {!(activeTab === 'search' && debouncedQuery) && browseTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-6">
                    <button
                      type="button"
                      disabled={browsePage <= 1}
                      onClick={() => {
                        setBrowsePage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#14161C] border border-white/10 text-sm text-white hover:border-[#E5A00D]/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      <span>السابق</span>
                    </button>
                    <span className="text-sm text-[#A1A7B3] tabular-nums px-2">
                      {browsePage} / {browseTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={browsePage >= browseTotalPages}
                      onClick={() => {
                        setBrowsePage((p) => Math.min(browseTotalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#14161C] border border-white/10 text-sm text-white hover:border-[#E5A00D]/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <span>التالي</span>
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              !browseError && (
                <div className="rounded-xl bg-[#14161C] border border-white/10 py-16 px-4 text-center space-y-3">
                  <Search className="w-8 h-8 text-[#7D8492] mx-auto" aria-hidden="true" />
                  <p className="text-lg font-bold text-white">
                    لا توجد أعمال مطابقة متاحة على Plex
                  </p>
                  <p className="text-sm text-[#A1A7B3] max-w-md mx-auto">
                    جرب كلمات بحث مختلفة أو غيّر التصنيف أو منطقة المشاهدة ({region}).
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#E5A00D] text-[#0A0B0E] font-bold text-sm cursor-pointer mt-2"
                  >
                    إعادة ضبط الفلاتر
                  </button>
                </div>
              )
            )}
          </div>
        )}

        {/* Favorites / Watchlist View */}
        {activeTab === 'favorites' && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-28 pb-10 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  قائمة المفضلة
                </h1>
                <p className="text-sm text-[#A1A7B3]">
                  الأعمال المحفوظة محلياً في متصفحك (LocalStorage) للرجوع إليها في أي وقت.
                </p>
              </div>
              {favorites.length > 0 && (
                <span className="text-sm text-[#E5A00D] font-medium tabular-nums">
                  {favorites.length} {favorites.length === 1 ? 'عمل' : 'أعمال'}
                </span>
              )}
            </div>

            {favorites.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7 sm:gap-x-5">
                {favorites.map((item) => (
                  <MediaCard
                    key={`${item.mediaType}:${item.id}`}
                    item={item}
                    isFavorite
                    onSelect={handleOpenDetail}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-[#14161C] border border-white/10 py-20 px-4 text-center space-y-4">
                <Bookmark className="w-10 h-10 text-[#7D8492] mx-auto" aria-hidden="true" />
                <div className="space-y-1.5">
                  <p className="text-lg font-bold text-white">قائمة المفضلة فارغة</p>
                  <p className="text-sm text-[#A1A7B3]">
                    تصفح الأفلام والمسلسلات واضغط على أيقونة الحفظ لإضافتها إلى قائمتك.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className="inline-flex items-center justify-center h-11 px-6 rounded-lg bg-[#E5A00D] text-[#0A0B0E] font-bold text-sm cursor-pointer"
                >
                  استكشاف الرئيسية
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />

      {selectedDetail && (
        <DetailView
          mediaType={selectedDetail.mediaType}
          id={selectedDetail.id}
          region={region}
          favorites={favorites}
          onClose={handleCloseDetail}
          onSelectMedia={handleOpenDetail}
          onToggleFavorite={handleToggleFavorite}
        />
      )}
    </div>
  );
}
