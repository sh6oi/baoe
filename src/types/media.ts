export type MediaType = 'movie' | 'tv';

export interface MediaItem {
  id: number;
  mediaType: MediaType;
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

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
}

export interface VideoItem {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface PlexAvailability {
  available: boolean;
  region: string;
  modes: ('free' | 'ads' | 'flatrate' | 'rent' | 'buy')[];
  plexUrl: string;
  plexSearchUrl: string;
  tmdbWatchLink: string | null;
}

export interface MediaDetail extends MediaItem {
  tagline: string;
  runtime: number | null;
  numberOfSeasons: number | null;
  numberOfEpisodes: number | null;
  status: string;
  genres: Genre[];
  cast: CastMember[];
  director: string | null;
  trailer: VideoItem | null;
  plex: PlexAvailability;
  recommendations: MediaItem[];
}

export interface HomeSection {
  id: string;
  title: string;
  subtitle?: string;
  mediaType?: MediaType;
  genreId?: number;
  items: MediaItem[];
}

export interface HomePayload {
  configured: true;
  region: string;
  hero: MediaItem | null;
  sections: HomeSection[];
  genres: {
    movie: Genre[];
    tv: Genre[];
  };
}

export interface DiscoverResponse {
  configured: true;
  region: string;
  page: number;
  totalPages: number;
  totalResults: number;
  results: MediaItem[];
}

export interface SearchResponse {
  configured: true;
  region: string;
  query: string;
  totalResults: number;
  checkedCount: number;
  results: MediaItem[];
}

export interface ApiErrorPayload {
  configured: boolean;
  error: string;
  message: string;
}

export interface FilterState {
  query: string;
  type: 'all' | MediaType;
  genre: string;
  year: string;
  minRating: string;
  sort: 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc';
}
