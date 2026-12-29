import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

// Load local secrets first (.env.local overrides .env)
dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const PLEX_PROVIDER_ID = 538;
const ALLOWED_REGIONS = new Set(['US', 'GB', 'CA', 'AU', 'AE', 'SA', 'EG', 'KW', 'QA', 'DE', 'FR']);
const ALLOWED_SORTS = new Set([
  'popularity.desc',
  'vote_average.desc',
  'primary_release_date.desc',
]);

const DEFAULT_REGION = normalizeRegion(process.env.TMDB_REGION || 'US');

// Cache configuration with bounded size to prevent memory leaks
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const MAX_CACHE_ENTRIES = 600;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function getTmdbCredentials(): { apiKey: string; readToken: string; configured: boolean } {
  const apiKey = (process.env.TMDB_API_KEY || '').trim();
  const readToken = (process.env.TMDB_READ_ACCESS_TOKEN || '').trim();
  return {
    apiKey,
    readToken,
    configured: Boolean(apiKey || readToken),
  };
}

function normalizeRegion(input: unknown): string {
  const candidate = typeof input === 'string' ? input.trim().toUpperCase() : 'US';
  return ALLOWED_REGIONS.has(candidate) ? candidate : 'US';
}

function normalizeMediaType(input: unknown): 'all' | 'movie' | 'tv' {
  if (input === 'movie' || input === 'tv') return input;
  return 'all';
}

function normalizeSort(input: unknown): 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc' {
  if (typeof input === 'string' && ALLOWED_SORTS.has(input)) {
    return input as 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc';
  }
  return 'popularity.desc';
}

function parsePositiveInt(input: unknown, fallback: number, min: number, max: number): number {
  const n = Number(input);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function parseOptionalYear(input: unknown): number | null {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  const raw = String(input).trim();
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1900 || n > 2030) return null;
  return n;
}

function parseOptionalRating(input: unknown): number | null {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  const raw = String(input).trim();
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 10) return null;
  return n;
}

function parseOptionalGenreId(input: unknown): number | null {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  const raw = String(input).trim();
  if (!raw || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0 || n > 100000) return null;
  return n;
}

class TmdbHttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function tmdbFetch<T>(
  endpointPath: string,
  params: Record<string, string | number | boolean | undefined> = {},
  ttlMs = 10 * 60 * 1000
): Promise<T> {
  const creds = getTmdbCredentials();
  if (!creds.configured) {
    throw new TmdbHttpError(
      503,
      'TMDB_NOT_CONFIGURED',
      'لم يتم ضبط مفتاح TMDB_API_KEY على الخادم بعد.'
    );
  }

  // Strictly confine requests to TMDB API v3 base URL
  const safePath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const url = new URL(`${TMDB_BASE_URL}${safePath}`);
  if (url.origin !== 'https://api.themoviedb.org') {
    throw new TmdbHttpError(400, 'INVALID_ENDPOINT', 'مسار غير صالح.');
  }

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  const cacheKey = url.pathname + '?' + url.searchParams.toString();
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (creds.readToken && !creds.apiKey) {
    headers.Authorization = `Bearer ${creds.readToken}`;
  } else if (creds.readToken && creds.apiKey) {
    url.searchParams.set('api_key', creds.apiKey);
  } else {
    url.searchParams.set('api_key', creds.apiKey);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(url.toString(), { headers, signal: controller.signal });
    if (response.status === 401 || response.status === 403) {
      throw new TmdbHttpError(
        502,
        'TMDB_AUTH_FAILED',
        'مفتاح TMDB_API_KEY غير صالح أو غير مصرح له. يرجى التحقق من المفتاح في إعدادات البيئة.'
      );
    }
    if (response.status === 404) {
      throw new TmdbHttpError(404, 'NOT_FOUND', 'العنصر المطلوب غير موجود.');
    }
    if (!response.ok) {
      throw new TmdbHttpError(
        502,
        'TMDB_UPSTREAM_ERROR',
        'تعذر جلب البيانات من TMDB في الوقت الحالي.'
      );
    }
    const json = (await response.json()) as T;
    setCached(cacheKey, json, ttlMs);
    return json;
  } catch (err) {
    if (err instanceof TmdbHttpError) throw err;
    if ((err as Error)?.name === 'AbortError') {
      throw new TmdbHttpError(504, 'TMDB_TIMEOUT', 'انتهت مهلة الاتصال بخدمة TMDB.');
    }
    throw new TmdbHttpError(502, 'TMDB_NETWORK_ERROR', 'تعذر الوصول إلى خدمة TMDB.');
  } finally {
    clearTimeout(timeout);
  }
}

interface RawTmdbItem {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  original_language?: string;
  popularity?: number;
}

interface NormalizedMediaItem {
  id: number;
  mediaType: 'movie' | 'tv';
  title: string;
  originalTitle: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string;
  year: string;
  voteAverage: number;
  voteCount: number;
  genreIds: number[];
  originalLanguage: string;
}

function normalizeItem(raw: RawTmdbItem, mediaType: 'movie' | 'tv'): NormalizedMediaItem {
  const releaseDate = (mediaType === 'movie' ? raw.release_date : raw.first_air_date) || '';
  const title = (mediaType === 'movie' ? raw.title : raw.name) || raw.original_title || raw.original_name || 'بدون عنوان';
  const originalTitle = (mediaType === 'movie' ? raw.original_title : raw.original_name) || title;

  return {
    id: raw.id,
    mediaType,
    title,
    originalTitle,
    overview: raw.overview || '',
    posterPath: raw.poster_path || null,
    backdropPath: raw.backdrop_path || null,
    releaseDate,
    year: releaseDate ? releaseDate.slice(0, 4) : '',
    voteAverage: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    voteCount: typeof raw.vote_count === 'number' ? raw.vote_count : 0,
    genreIds: Array.isArray(raw.genre_ids)
      ? raw.genre_ids
      : Array.isArray(raw.genres)
        ? raw.genres.map((g) => g.id)
        : [],
    originalLanguage: raw.original_language || '',
  };
}

function slugifyForPlex(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function buildPlexUrls(mediaType: 'movie' | 'tv', originalTitle: string, year: string) {
  const slug = slugifyForPlex(originalTitle);
  const plexSearchUrl = `https://watch.plex.tv/search?query=${encodeURIComponent(originalTitle)}`;
  if (!slug) {
    return { plexUrl: plexSearchUrl, plexSearchUrl };
  }
  const pathPart = mediaType === 'movie' ? (year ? `movie/${slug}-${year}` : `movie/${slug}`) : `show/${slug}`;
  return {
    plexUrl: `https://watch.plex.tv/${pathPart}`,
    plexSearchUrl,
  };
}

interface RawWatchProviderEntry {
  provider_id: number;
  provider_name: string;
}

interface RawWatchRegionData {
  link?: string;
  free?: RawWatchProviderEntry[];
  ads?: RawWatchProviderEntry[];
  flatrate?: RawWatchProviderEntry[];
  rent?: RawWatchProviderEntry[];
  buy?: RawWatchProviderEntry[];
}

interface RawWatchProvidersResponse {
  results?: Record<string, RawWatchRegionData>;
}

function extractPlexAvailability(
  regionData: RawWatchRegionData | undefined,
  mediaType: 'movie' | 'tv',
  originalTitle: string,
  year: string,
  region: string
) {
  const modes: ('free' | 'ads' | 'flatrate' | 'rent' | 'buy')[] = [];
  if (regionData) {
    const keys: ('free' | 'ads' | 'flatrate' | 'rent' | 'buy')[] = [
      'free',
      'ads',
      'flatrate',
      'rent',
      'buy',
    ];
    for (const mode of keys) {
      const list = regionData[mode];
      if (Array.isArray(list) && list.some((p) => p.provider_id === PLEX_PROVIDER_ID)) {
        modes.push(mode);
      }
    }
  }

  const { plexUrl, plexSearchUrl } = buildPlexUrls(mediaType, originalTitle, year);
  const safeWatchLink =
    regionData?.link && /^https:\/\/(www\.)?themoviedb\.org\//.test(regionData.link)
      ? regionData.link
      : null;

  return {
    available: modes.length > 0,
    region,
    modes,
    plexUrl,
    plexSearchUrl,
    tmdbWatchLink: safeWatchLink,
  };
}

async function discoverPlex(opts: {
  mediaType: 'movie' | 'tv';
  region: string;
  sort?: string;
  genreId?: number | null;
  year?: number | null;
  minRating?: number | null;
  page?: number;
}) {
  const sort = opts.sort || 'popularity.desc';
  const mappedSort =
    opts.mediaType === 'tv' && sort === 'primary_release_date.desc'
      ? 'first_air_date.desc'
      : sort;

  const params: Record<string, string | number | boolean | undefined> = {
    language: 'ar-SA',
    watch_region: opts.region,
    with_watch_providers: PLEX_PROVIDER_ID,
    include_adult: false,
    sort_by: mappedSort,
    page: opts.page ?? 1,
  };

  if (opts.genreId) {
    params.with_genres = opts.genreId;
  }

  if (opts.year) {
    if (opts.mediaType === 'movie') {
      params.primary_release_year = opts.year;
    } else {
      params.first_air_date_year = opts.year;
    }
  }

  if (opts.minRating && opts.minRating > 0) {
    params['vote_average.gte'] = opts.minRating;
    params['vote_count.gte'] = 10;
  } else if (mappedSort === 'vote_average.desc') {
    params['vote_count.gte'] = 50;
  } else if (mappedSort === 'primary_release_date.desc' || mappedSort === 'first_air_date.desc') {
    const today = new Date().toISOString().slice(0, 10);
    if (opts.mediaType === 'movie') {
      params['primary_release_date.lte'] = today;
    } else {
      params['first_air_date.lte'] = today;
    }
  }

  const data = await tmdbFetch<{
    page: number;
    total_pages: number;
    total_results: number;
    results: RawTmdbItem[];
  }>(`/discover/${opts.mediaType}`, params);

  return {
    page: data.page || 1,
    totalPages: Math.min(data.total_pages || 1, 500),
    totalResults: data.total_results || 0,
    results: (data.results || []).map((item) => normalizeItem(item, opts.mediaType)),
  };
}

async function fetchGenresForType(mediaType: 'movie' | 'tv') {
  const data = await tmdbFetch<{ genres: { id: number; name: string }[] }>(
    `/genre/${mediaType}/list`,
    { language: 'ar-SA' },
    6 * 60 * 60 * 1000
  );
  return data.genres || [];
}

function sendError(res: Response, err: unknown) {
  if (err instanceof TmdbHttpError) {
    res.status(err.status).json({
      configured: err.code !== 'TMDB_NOT_CONFIGURED',
      error: err.code,
      message: err.message,
    });
    return;
  }
  res.status(500).json({
    configured: getTmdbCredentials().configured,
    error: 'INTERNAL_ERROR',
    message: 'حدث خطأ غير متوقع في الخادم.',
  });
}

function pickHeroCandidate(movies: NormalizedMediaItem[]): NormalizedMediaItem | null {
  const withBackdrop = movies.filter((m) => Boolean(m.backdropPath));
  if (withBackdrop.length > 0) {
    // Prefer a recent/popular movie with a non-empty Arabic overview if available
    const withOverview = withBackdrop.find((m) => m.overview.trim().length > 20);
    return withOverview || withBackdrop[0];
  }
  return movies[0] || null;
}

async function checkItemOnPlex(
  mediaType: 'movie' | 'tv',
  id: number,
  region: string
): Promise<boolean> {
  const cacheKey = `plex_check:${mediaType}:${id}:${region}`;
  const cached = getCached<boolean>(cacheKey);
  if (cached !== null) return cached;

  try {
    const data = await tmdbFetch<RawWatchProvidersResponse>(
      `/${mediaType}/${id}/watch/providers`,
      {},
      30 * 60 * 1000
    );
    const regionData = data.results?.[region];
    const keys: ('free' | 'ads' | 'flatrate' | 'rent' | 'buy')[] = [
      'free',
      'ads',
      'flatrate',
      'rent',
      'buy',
    ];
    const available = Boolean(
      regionData &&
        keys.some((mode) =>
          regionData[mode]?.some((provider) => provider.provider_id === PLEX_PROVIDER_ID)
        )
    );
    setCached(cacheKey, available, 30 * 60 * 1000);
    return available;
  } catch {
    return false;
  }
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/status', (_req: Request, res: Response) => {
    const creds = getTmdbCredentials();
    res.json({
      configured: creds.configured,
      region: DEFAULT_REGION,
      providerId: PLEX_PROVIDER_ID,
      providerName: 'Plex',
    });
  });

  app.get('/api/genres', async (_req: Request, res: Response) => {
    try {
      const [movie, tv] = await Promise.all([
        fetchGenresForType('movie'),
        fetchGenresForType('tv'),
      ]);
      res.json({ movie, tv });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/home', async (req: Request, res: Response) => {
    try {
      const region = normalizeRegion(req.query.region || DEFAULT_REGION);

      const [
        popularMovies,
        latestMovies,
        latestTv,
        popularTv,
        actionMovies,
        dramaMovies,
        comedyMovies,
        movieGenres,
        tvGenres,
      ] = await Promise.all([
        discoverPlex({ mediaType: 'movie', region, sort: 'popularity.desc', page: 1 }),
        discoverPlex({ mediaType: 'movie', region, sort: 'primary_release_date.desc', page: 1 }),
        discoverPlex({ mediaType: 'tv', region, sort: 'primary_release_date.desc', page: 1 }),
        discoverPlex({ mediaType: 'tv', region, sort: 'popularity.desc', page: 1 }),
        discoverPlex({ mediaType: 'movie', region, sort: 'popularity.desc', genreId: 28, page: 1 }),
        discoverPlex({ mediaType: 'movie', region, sort: 'popularity.desc', genreId: 18, page: 1 }),
        discoverPlex({ mediaType: 'movie', region, sort: 'popularity.desc', genreId: 35, page: 1 }),
        fetchGenresForType('movie'),
        fetchGenresForType('tv'),
      ]);

      // Mix top movies and top TV shows for the "Most Popular on Plex" row
      const popularMixed: NormalizedMediaItem[] = [];
      const maxMix = Math.max(popularMovies.results.length, popularTv.results.length);
      for (let i = 0; i < maxMix && popularMixed.length < 20; i++) {
        if (popularMovies.results[i]) popularMixed.push(popularMovies.results[i]);
        if (popularTv.results[i] && popularMixed.length < 20) popularMixed.push(popularTv.results[i]);
      }

      const hero =
        pickHeroCandidate(latestMovies.results) ||
        pickHeroCandidate(popularMovies.results) ||
        pickHeroCandidate(popularTv.results);

      const sections = [
        {
          id: 'popular-plex',
          title: 'الأكثر مشاهدة على Plex',
          subtitle: 'أعمال رائجة متاحة حالياً',
          items: popularMixed,
        },
        {
          id: 'latest-movies',
          title: 'أحدث الأفلام',
          mediaType: 'movie' as const,
          items: latestMovies.results.slice(0, 18),
        },
        {
          id: 'latest-tv',
          title: 'أحدث المسلسلات',
          mediaType: 'tv' as const,
          items: latestTv.results.slice(0, 18),
        },
        {
          id: 'genre-action',
          title: 'أكشن وإثارة',
          mediaType: 'movie' as const,
          genreId: 28,
          items: actionMovies.results.slice(0, 18),
        },
        {
          id: 'genre-drama',
          title: 'دراما مختارة',
          mediaType: 'movie' as const,
          genreId: 18,
          items: dramaMovies.results.slice(0, 18),
        },
        {
          id: 'genre-comedy',
          title: 'كوميديا',
          mediaType: 'movie' as const,
          genreId: 35,
          items: comedyMovies.results.slice(0, 18),
        },
      ].filter((section) => section.items.length > 0);

      res.json({
        configured: true,
        region,
        hero,
        sections,
        genres: {
          movie: movieGenres,
          tv: tvGenres,
        },
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/discover', async (req: Request, res: Response) => {
    try {
      const region = normalizeRegion(req.query.region || DEFAULT_REGION);
      const type = normalizeMediaType(req.query.type);
      const genreId = parseOptionalGenreId(req.query.genre);
      const year = parseOptionalYear(req.query.year);
      const minRating = parseOptionalRating(req.query.minRating);
      const sort = normalizeSort(req.query.sort);
      const page = parsePositiveInt(req.query.page, 1, 1, 500);

      if (type === 'all') {
        const [movies, tv] = await Promise.all([
          discoverPlex({ mediaType: 'movie', region, sort, genreId, year, minRating, page }),
          discoverPlex({ mediaType: 'tv', region, sort, genreId, year, minRating, page }),
        ]);

        const combined: NormalizedMediaItem[] = [];
        const maxLen = Math.max(movies.results.length, tv.results.length);
        for (let i = 0; i < maxLen; i++) {
          if (movies.results[i]) combined.push(movies.results[i]);
          if (tv.results[i]) combined.push(tv.results[i]);
        }

        res.json({
          configured: true,
          region,
          page,
          totalPages: Math.max(movies.totalPages, tv.totalPages),
          totalResults: movies.totalResults + tv.totalResults,
          results: combined,
        });
        return;
      }

      const data = await discoverPlex({
        mediaType: type,
        region,
        sort,
        genreId,
        year,
        minRating,
        page,
      });

      res.json({
        configured: true,
        region,
        page: data.page,
        totalPages: data.totalPages,
        totalResults: data.totalResults,
        results: data.results,
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/search', async (req: Request, res: Response) => {
    try {
      const region = normalizeRegion(req.query.region || DEFAULT_REGION);
      const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
      const type = normalizeMediaType(req.query.type);
      const genreId = parseOptionalGenreId(req.query.genre);
      const year = parseOptionalYear(req.query.year);
      const minRating = parseOptionalRating(req.query.minRating);

      if (!query) {
        res.json({
          configured: true,
          region,
          query: '',
          totalResults: 0,
          checkedCount: 0,
          results: [],
        });
        return;
      }

      // Query TMDB search endpoints (movies and/or TV), then strictly verify Plex (538) availability
      const searchPromises: Promise<NormalizedMediaItem[]>[] = [];

      if (type === 'all' || type === 'movie') {
        searchPromises.push(
          tmdbFetch<{ results: RawTmdbItem[] }>('/search/movie', {
            query,
            language: 'ar-SA',
            include_adult: false,
            primary_release_year: year || undefined,
            page: 1,
          }).then((d) => (d.results || []).map((item) => normalizeItem(item, 'movie')))
        );
      }

      if (type === 'all' || type === 'tv') {
        searchPromises.push(
          tmdbFetch<{ results: RawTmdbItem[] }>('/search/tv', {
            query,
            language: 'ar-SA',
            include_adult: false,
            first_air_date_year: year || undefined,
            page: 1,
          }).then((d) => (d.results || []).map((item) => normalizeItem(item, 'tv')))
        );
      }

      const batches = await Promise.all(searchPromises);
      let candidates = batches.flat();

      if (genreId) {
        candidates = candidates.filter((item) => item.genreIds.includes(genreId));
      }
      if (minRating && minRating > 0) {
        candidates = candidates.filter((item) => item.voteAverage >= minRating);
      }

      // Deduplicate and check top 24 candidates against Plex watch provider 538
      const seen = new Set<string>();
      const uniqueCandidates: NormalizedMediaItem[] = [];
      for (const item of candidates) {
        const key = `${item.mediaType}:${item.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueCandidates.push(item);
        }
      }

      uniqueCandidates.sort((a, b) => b.voteCount - a.voteCount);
      const toCheck = uniqueCandidates.slice(0, 24);

      const checks = await Promise.all(
        toCheck.map(async (item) => ({
          item,
          available: await checkItemOnPlex(item.mediaType, item.id, region),
        }))
      );

      const plexOnly = checks.filter((entry) => entry.available).map((entry) => entry.item);

      res.json({
        configured: true,
        region,
        query,
        totalResults: plexOnly.length,
        checkedCount: toCheck.length,
        results: plexOnly,
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/details/:type/:id', async (req: Request, res: Response) => {
    try {
      const rawType = req.params.type;
      if (rawType !== 'movie' && rawType !== 'tv') {
        res.status(400).json({
          configured: getTmdbCredentials().configured,
          error: 'INVALID_TYPE',
          message: 'نوع العمل غير صالح.',
        });
        return;
      }

      const rawId = req.params.id;
      if (!/^\d+$/.test(rawId)) {
        res.status(400).json({
          configured: getTmdbCredentials().configured,
          error: 'INVALID_ID',
          message: 'معرف العمل غير صالح.',
        });
        return;
      }

      const id = Number(rawId);
      const region = normalizeRegion(req.query.region || DEFAULT_REGION);

      interface RawDetail extends RawTmdbItem {
        tagline?: string;
        runtime?: number;
        episode_run_time?: number[];
        number_of_seasons?: number;
        number_of_episodes?: number;
        status?: string;
        credits?: {
          cast?: {
            id: number;
            name: string;
            character: string;
            profile_path: string | null;
          }[];
          crew?: {
            job: string;
            name: string;
          }[];
        };
        created_by?: { name: string }[];
        videos?: {
          results?: {
            id: string;
            key: string;
            name: string;
            site: string;
            type: string;
            official: boolean;
          }[];
        };
        'watch/providers'?: RawWatchProvidersResponse;
        recommendations?: {
          results?: RawTmdbItem[];
        };
      }

      const detail = await tmdbFetch<RawDetail>(`/${rawType}/${id}`, {
        language: 'ar-SA',
        append_to_response: 'credits,videos,watch/providers,recommendations',
      });

      let overview = detail.overview || '';
      let tagline = detail.tagline || '';
      let videos = detail.videos?.results || [];

      // Fetch English fallback only when Arabic overview or trailer list is missing
      if (!overview.trim() || !videos.some((v) => v.site === 'YouTube' && v.type === 'Trailer')) {
        try {
          const enDetail = await tmdbFetch<RawDetail>(`/${rawType}/${id}`, {
            language: 'en-US',
            append_to_response: 'videos',
          });
          if (!overview.trim() && enDetail.overview) overview = enDetail.overview;
          if (!tagline.trim() && enDetail.tagline) tagline = enDetail.tagline;
          if (enDetail.videos?.results?.length) {
            videos = [...videos, ...enDetail.videos.results];
          }
        } catch {
          // Graceful fallback: proceed with Arabic payload
        }
      }

      const base = normalizeItem(detail, rawType);
      const trailer =
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
        videos.find((v) => v.site === 'YouTube' && v.type === 'Teaser') ||
        null;

      const safeTrailer =
        trailer && /^[A-Za-z0-9_-]{6,20}$/.test(trailer.key) ? trailer : null;

      const runtime =
        rawType === 'movie'
          ? detail.runtime || null
          : Array.isArray(detail.episode_run_time) && detail.episode_run_time.length > 0
            ? detail.episode_run_time[0]
            : null;

      const director =
        rawType === 'movie'
          ? detail.credits?.crew?.find((c) => c.job === 'Director')?.name || null
          : detail.created_by?.map((c) => c.name).slice(0, 2).join('، ') || null;

      const cast = (detail.credits?.cast || []).slice(0, 12).map((member) => ({
        id: member.id,
        name: member.name,
        character: member.character,
        profilePath: member.profile_path || null,
      }));

      const regionProviders = detail['watch/providers']?.results?.[region];
      const plex = extractPlexAvailability(
        regionProviders,
        rawType,
        base.originalTitle,
        base.year,
        region
      );

      // Verify Plex availability on up to 8 recommended items so recommendations stay Plex-only
      const recCandidates = (detail.recommendations?.results || []).slice(0, 12);
      const recChecks = await Promise.all(
        recCandidates.map(async (item) => ({
          item: normalizeItem(item, rawType),
          available: await checkItemOnPlex(rawType, item.id, region),
        }))
      );
      const plexRecommendations = recChecks
        .filter((entry) => entry.available)
        .slice(0, 8)
        .map((entry) => entry.item);

      res.json({
        ...base,
        overview,
        tagline,
        runtime,
        numberOfSeasons: detail.number_of_seasons ?? null,
        numberOfEpisodes: detail.number_of_episodes ?? null,
        status: detail.status || '',
        genres: detail.genres || [],
        cast,
        director,
        trailer: safeTrailer,
        plex,
        recommendations: plexRecommendations,
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // Catch-all for unknown /api routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      configured: getTmdbCredentials().configured,
      error: 'NOT_FOUND',
      message: 'المسار غير موجود.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
