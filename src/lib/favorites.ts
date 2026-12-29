import type { MediaItem, MediaType } from '../types/media';

const FAVORITES_KEY = 'plex_cinema_favorites_v1';
const REGION_KEY = 'plex_cinema_region_v1';

function favoriteKey(type: MediaType, id: number): string {
  return `${type}:${id}`;
}

export function loadFavorites(): MediaItem[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MediaItem =>
        item &&
        typeof item.id === 'number' &&
        (item.mediaType === 'movie' || item.mediaType === 'tv') &&
        typeof item.title === 'string'
    );
  } catch {
    return [];
  }
}

export function saveFavorites(items: MediaItem[]): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

export function isFavoriteItem(items: MediaItem[], type: MediaType, id: number): boolean {
  const target = favoriteKey(type, id);
  return items.some((item) => favoriteKey(item.mediaType, item.id) === target);
}

export function toggleFavoriteItem(items: MediaItem[], item: MediaItem): MediaItem[] {
  const target = favoriteKey(item.mediaType, item.id);
  const exists = items.some((entry) => favoriteKey(entry.mediaType, entry.id) === target);
  if (exists) {
    return items.filter((entry) => favoriteKey(entry.mediaType, entry.id) !== target);
  }
  return [item, ...items];
}

export function loadPreferredRegion(): string {
  try {
    const saved = window.localStorage.getItem(REGION_KEY);
    if (saved && /^[A-Z]{2}$/.test(saved)) return saved;
  } catch {
    // Ignore storage access errors.
  }
  return 'US';
}

export function savePreferredRegion(region: string): void {
  try {
    if (/^[A-Z]{2}$/.test(region)) {
      window.localStorage.setItem(REGION_KEY, region);
    }
  } catch {
    // Ignore storage access errors.
  }
}
