import type {
  DiscoverResponse,
  Genre,
  HomePayload,
  MediaDetail,
  MediaType,
  SearchResponse,
} from '../types/media';

export const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p';

export function posterUrl(path: string | null, size: 'w342' | 'w500' | 'w780' = 'w500'): string | null {
  if (!path || !path.startsWith('/')) return null;
  return `${TMDB_IMG_BASE}/${size}${path}`;
}

export function backdropUrl(
  path: string | null,
  size: 'w780' | 'w1280' | 'original' = 'w1280'
): string | null {
  if (!path || !path.startsWith('/')) return null;
  return `${TMDB_IMG_BASE}/${size}${path}`;
}

export function profileUrl(path: string | null): string | null {
  if (!path || !path.startsWith('/')) return null;
  return `${TMDB_IMG_BASE}/w185${path}`;
}

export class ApiClientError extends Error {
  code: string;
  configured: boolean;
  status: number;

  constructor(code: string, message: string, configured: boolean, status: number) {
    super(message);
    this.code = code;
    this.configured = configured;
    this.status = status;
  }
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiClientError(
      data?.error || 'REQUEST_FAILED',
      data?.message || 'تعذر الاتصال بالخادم حالياً.',
      Boolean(data?.configured),
      res.status
    );
  }

  return data as T;
}

export function fetchHome(region: string, signal?: AbortSignal): Promise<HomePayload> {
  const params = new URLSearchParams({ region });
  return requestJson<HomePayload>(`/api/home?${params.toString()}`, signal);
}

export function fetchGenres(
  region: string,
  signal?: AbortSignal
): Promise<{ movie: Genre[]; tv: Genre[] }> {
  const params = new URLSearchParams({ region });
  return requestJson<{ movie: Genre[]; tv: Genre[] }>(`/api/genres?${params.toString()}`, signal);
}

export function fetchDiscover(
  opts: {
    region: string;
    type: 'all' | MediaType;
    genre?: string;
    year?: string;
    minRating?: string;
    sort?: string;
    page?: number;
  },
  signal?: AbortSignal
): Promise<DiscoverResponse> {
  const params = new URLSearchParams({
    region: opts.region,
    type: opts.type,
    page: String(opts.page ?? 1),
  });
  if (opts.genre) params.set('genre', opts.genre);
  if (opts.year) params.set('year', opts.year);
  if (opts.minRating) params.set('minRating', opts.minRating);
  if (opts.sort) params.set('sort', opts.sort);

  return requestJson<DiscoverResponse>(`/api/discover?${params.toString()}`, signal);
}

export function fetchSearch(
  opts: {
    region: string;
    query: string;
    type: 'all' | MediaType;
    genre?: string;
    year?: string;
    minRating?: string;
  },
  signal?: AbortSignal
): Promise<SearchResponse> {
  const params = new URLSearchParams({
    region: opts.region,
    q: opts.query,
    type: opts.type,
  });
  if (opts.genre) params.set('genre', opts.genre);
  if (opts.year) params.set('year', opts.year);
  if (opts.minRating) params.set('minRating', opts.minRating);

  return requestJson<SearchResponse>(`/api/search?${params.toString()}`, signal);
}

export function fetchMediaDetail(
  type: MediaType,
  id: number,
  region: string,
  signal?: AbortSignal
): Promise<MediaDetail> {
  const params = new URLSearchParams({ region });
  return requestJson<MediaDetail>(`/api/details/${type}/${id}?${params.toString()}`, signal);
}

export function formatRuntime(minutes: number | null): string {
  if (!minutes || minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} د`;
  if (m === 0) return `${h} س`;
  return `${h} س ${m} د`;
}

export const REGION_OPTIONS = [
  { code: 'US', label: 'الولايات المتحدة (US)' },
  { code: 'GB', label: 'المملكة المتحدة (GB)' },
  { code: 'CA', label: 'كندا (CA)' },
  { code: 'AU', label: 'أستراليا (AU)' },
  { code: 'AE', label: 'الإمارات (AE)' },
  { code: 'SA', label: 'السعودية (SA)' },
  { code: 'EG', label: 'مصر (EG)' },
  { code: 'DE', label: 'ألمانيا (DE)' },
  { code: 'FR', label: 'فرنسا (FR)' },
];

export const PLEX_MODE_LABELS: Record<string, string> = {
  free: 'مجاني',
  ads: 'مجاني مع إعلانات',
  flatrate: 'اشتراك',
  rent: 'استئجار',
  buy: 'شراء',
};

export const ARABIC_MEDIA_TYPE: Record<MediaType, string> = {
  movie: 'فيلم',
  tv: 'مسلسل',
};
