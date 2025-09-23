export interface TMDBCredit {
    id: number;
    title?: string;
    name?: string;
    character: string;
    media_type: 'movie' | 'tv';
    poster_path: string | null;
    release_date?: string;
    first_air_date?: string;
}

export interface TMDBCreditsResponse {
    cast: TMDBCredit[];
}
  
interface TMDBPerson {
    adult: boolean;
    gender: number;
    id: number;                   // TMDB internal actor ID
    known_for_department: string;
    name: string;
    original_name: string;
    popularity: number;
    profile_path: string | null;
    known_for: Array<{
      adult: boolean;
      backdrop_path: string | null;
      id: number;                 // movie or tv show ID
      title?: string;             // present for movies
      name?: string;              // present for TV shows
      original_title?: string;
      original_name?: string;
      overview: string;
      poster_path: string | null;
      media_type: "movie" | "tv";
      original_language: string;
      genre_ids: number[];
      popularity: number;
      release_date?: string;      // movies
      first_air_date?: string;    // tv
      video?: boolean;
      vote_average: number;
      vote_count: number;
    }>;
  }
  
  export interface TMDBSearchResponse {
    page: number;
    results: TMDBPerson[];
    total_results: number;
    total_pages: number;
  }
