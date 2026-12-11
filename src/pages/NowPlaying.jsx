import MovieCatalog from '../components/MovieCatalog'
import { getNowPlayingMovies } from '../services/tmdb'

const NOW_PLAYING_SORT_OPTIONS = [
  { id: 'default', label: 'Terpopuler' },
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
]

const NOW_PLAYING_QUICK_FILTER = {
  id: 'high-rated',
  label: '★ Rating ≥ 7.0',
  predicate: (movie) => (movie.vote_average || 0) >= 7,
}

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
 * Displays movies currently playing in theaters from TMDB with spotlight hero, filters, and sorting.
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
      quickFilter={NOW_PLAYING_QUICK_FILTER}
      enableLocalSearch
      searchPlaceholder="Cari judul di Now Playing..."
      secondaryAction={NOW_PLAYING_SECONDARY_ACTION}
      banner={NOW_PLAYING_BANNER}
      onSelectMovie={onSelectMovie}
    />
  )
}

export default NowPlaying
