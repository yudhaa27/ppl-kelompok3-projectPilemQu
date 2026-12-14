import MovieCatalog from '../components/MovieCatalog'
import { getNowPlayingMovies } from '../services/tmdb'

const NOW_PLAYING_SORT_OPTIONS = [
  { id: 'default', label: 'Terpopuler' },
  {
    id: 'popularity-desc',
    label: 'Paling Hangat',
    compare: (a, b) => (b.popularity || 0) - (a.popularity || 0),
  },
  {
    id: 'rating-desc',
    label: 'Rating Tertinggi',
    compare: (a, b) => (b.vote_average || 0) - (a.vote_average || 0),
  },
  {
    id: 'release-desc',
    label: 'Rilis Terbaru',
    compare: (a, b) => (b.release_date || '').localeCompare(a.release_date || ''),
  },
  {
    id: 'title-asc',
    label: 'Judul A–Z',
    compare: (a, b) => (a.title || '').localeCompare(b.title || ''),
  },
  {
    id: 'title-desc',
    label: 'Judul Z–A',
    compare: (a, b) => (b.title || '').localeCompare(a.title || ''),
  },
]

const NOW_PLAYING_FILTERS = [
  {
    id: 'high-rated',
    label: '★ Rating ≥ 7.0',
    predicate: (movie) => (movie.vote_average || 0) >= 7,
  },
  {
    id: 'trending',
    label: '🔥 Populer',
    predicate: (movie) => (movie.popularity || 0) >= 50,
  },
  {
    id: 'has-overview',
    label: '📝 Sinopsis Lengkap',
    predicate: (movie) => Boolean(movie.overview?.trim()),
  },
  {
    id: 'has-poster',
    label: '🖼️ Poster Tersedia',
    predicate: (movie) => Boolean(movie.poster_path),
  },
]

const NOW_PLAYING_SECONDARY_ACTION = {
  label: 'Upcoming Movies →',
  href: '#/upcoming',
}

const NOW_PLAYING_BANNER = {
  label: 'COMING SOON',
  title: 'Penasaran Film Berikutnya?',
  description:
    'Lihat daftar film yang akan segera rilis di bioskop lengkap dengan jadwal tayangnya.',
  ctaLabel: 'Lihat Upcoming →',
  href: '#/upcoming',
}

/**
 * Displays movies currently playing in theaters from TMDB with Netflix-inspired browse controls, filters, and sorting.
 */
function NowPlaying({ onSelectMovie }) {
  return (
    <MovieCatalog
      key="now-playing"
      label="IN THEATERS"
      title="Now Playing Movies"
      description="Jelajahi film-film terbaru yang sedang tayang di bioskop saat ini."
      spotlightTag="SEDANG TAYANG PILIHAN"
      sectionTitle="Daftar Film Sedang Tayang"
      fetcher={getNowPlayingMovies}
      loadingMessage="Memuat film yang sedang tayang..."
      emptyMessage="Belum ada film yang sedang tayang saat ini."
      sortOptions={NOW_PLAYING_SORT_OPTIONS}
      quickFilters={NOW_PLAYING_FILTERS}
      enableLocalSearch
      enableNetflixBrowse
      searchPlaceholder="Cari judul di Now Playing..."
      secondaryAction={NOW_PLAYING_SECONDARY_ACTION}
      banner={NOW_PLAYING_BANNER}
      onSelectMovie={onSelectMovie}
    />
  )
}

export default NowPlaying
