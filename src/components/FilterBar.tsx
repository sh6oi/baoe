import { RotateCcw, Search, X } from 'lucide-react';
import { REGION_OPTIONS } from '../lib/tmdbClient';
import type { FilterState, Genre, MediaType } from '../types/media';

interface FilterBarProps {
  filters: FilterState;
  region: string;
  genres: Genre[];
  showSearchInput?: boolean;
  onChange: (patch: Partial<FilterState>) => void;
  onRegionChange: (region: string) => void;
  onReset: () => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 45 }, (_, i) => String(CURRENT_YEAR - i));
const RATINGS = [
  { value: '8', label: '8.0 فأعلى' },
  { value: '7', label: '7.0 فأعلى' },
  { value: '6', label: '6.0 فأعلى' },
  { value: '5', label: '5.0 فأعلى' },
];

const TYPE_TABS: { id: 'all' | MediaType; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'movie', label: 'أفلام' },
  { id: 'tv', label: 'مسلسلات' },
];

export function FilterBar({
  filters,
  region,
  genres,
  showSearchInput = true,
  onChange,
  onRegionChange,
  onReset,
}: FilterBarProps) {
  const hasActiveFilters = Boolean(
    filters.query.trim() ||
      filters.genre ||
      filters.year ||
      filters.minRating ||
      (showSearchInput && filters.type !== 'all')
  );

  return (
    <div className="space-y-4">
      {showSearchInput && (
        <div className="relative">
          <Search
            className="w-5 h-5 text-[#A1A7B3] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder="ابحث عن فيلم أو مسلسل متاح على Plex..."
            aria-label="ابحث عن فيلم أو مسلسل"
            className="w-full h-13 pr-12 pl-12 rounded-xl bg-[#14161C] border border-white/10 focus:border-[#E5A00D] text-white placeholder:text-[#7D8492] text-base transition-colors outline-none"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => onChange({ query: '' })}
              aria-label="مسح البحث"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#A1A7B3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {showSearchInput && (
          <div
            role="tablist"
            aria-label="نوع العمل"
            className="inline-flex items-center p-1 rounded-lg bg-[#14161C] border border-white/10"
          >
            {TYPE_TABS.map((tab) => {
              const active = filters.type === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChange({ type: tab.id, genre: '' })}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#E5A00D] text-[#0A0B0E]'
                      : 'text-[#A1A7B3] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <select
          value={filters.genre}
          onChange={(e) => onChange({ genre: e.target.value })}
          aria-label="التصنيف"
          className="h-10 px-3 rounded-lg bg-[#14161C] border border-white/10 focus:border-[#E5A00D] text-sm text-[#F4F5F7] outline-none cursor-pointer"
        >
          <option value="">كل التصنيفات</option>
          {genres.map((genre) => (
            <option key={genre.id} value={String(genre.id)}>
              {genre.name}
            </option>
          ))}
        </select>

        <select
          value={filters.year}
          onChange={(e) => onChange({ year: e.target.value })}
          aria-label="سنة الإصدار"
          className="h-10 px-3 rounded-lg bg-[#14161C] border border-white/10 focus:border-[#E5A00D] text-sm text-[#F4F5F7] outline-none cursor-pointer tabular-nums"
        >
          <option value="">كل السنوات</option>
          {YEARS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        <select
          value={filters.minRating}
          onChange={(e) => onChange({ minRating: e.target.value })}
          aria-label="التقييم"
          className="h-10 px-3 rounded-lg bg-[#14161C] border border-white/10 focus:border-[#E5A00D] text-sm text-[#F4F5F7] outline-none cursor-pointer tabular-nums"
        >
          <option value="">كل التقييمات</option>
          {RATINGS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>

        {!filters.query.trim() && (
          <select
            value={filters.sort}
            onChange={(e) =>
              onChange({
                sort: e.target.value as FilterState['sort'],
              })
            }
            aria-label="الترتيب"
            className="h-10 px-3 rounded-lg bg-[#14161C] border border-white/10 focus:border-[#E5A00D] text-sm text-[#F4F5F7] outline-none cursor-pointer"
          >
            <option value="popularity.desc">الأكثر مشاهدة</option>
            <option value="primary_release_date.desc">الأحدث إصداراً</option>
            <option value="vote_average.desc">الأعلى تقييماً</option>
          </select>
        )}

        <select
          value={region}
          onChange={(e) => onRegionChange(e.target.value)}
          aria-label="منطقة المشاهدة على Plex"
          className="h-10 px-3 rounded-lg bg-[#14161C] border border-white/10 focus:border-[#E5A00D] text-sm text-[#F4F5F7] outline-none cursor-pointer"
        >
          {REGION_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg text-sm font-medium text-[#A1A7B3] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>إعادة ضبط</span>
          </button>
        )}
      </div>
    </div>
  );
}
