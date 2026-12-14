import MovieCatalog from '../components/MovieCatalog'
import { getUpcomingMovies } from '../services/tmdb'

const UPCOMING_SORT_OPTIONS = [
  { id: 'default', label: 'Default' },
  {
    id: 'release-asc',
    label: 'Rilis Terdekat',
    compare: (a, b) => {
      if (!a.release_date) return 1
      if (!b.release_date) return -1
      return a.release_date.localeCompare(b.release_date)
    },
  },
  {
    id: 'release-desc',
    label: 'Rilis Terjauh',
    compare: (a, b) => {
      if (!a.release_date) return 1
      if (!b.release_date) return -1
      return b.release_date.localeCompare(a.release_date)
    },
  },
  {
    id: 'popularity-desc',
    label: 'Paling Dinanti',
    compare: (a, b) => (b.popularity || 0) - (a.popularity || 0),
  },
  {
    id: 'rating-desc',
    label: 'Rating Tertinggi',
    compare: (a, b) => (b.vote_average || 0) - (a.vote_average || 0),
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

const UPCOMING_FILTERS = [
  {
    id: 'dated-only',
    label: 'Jadwal Rilis Pasti',
    predicate: (movie) => Boolean(movie.release_date),
  },
  {
    id: 'high-hype',
    label: '★ Antisipasi ≥ 7.0',
    predicate: (movie) => (movie.vote_average || 0) >= 7,
  },
  {
    id: 'has-backdrop',
    label: '🎬 Punya Backdrop',
    predicate: (movie) => Boolean(movie.backdrop_path),
  },
  {
    id: 'has-overview',
    label: '📝 Sinopsis Lengkap',
    predicate: (movie) => Boolean(movie.overview?.trim()),
  },
]

const UPCOMING_SECONDARY_ACTION = {
  label: 'Now Playing →',
  href: '#/now-playing',
}

const UPCOMING_BANNER = {
  label: 'IN THEATERS',
  title: 'Ingin Nonton Sekarang Juga?',
  description:
    'Jelajahi film-film terbaru yang sudah resmi tayang di bioskop saat ini.',
  ctaLabel: 'Lihat Now Playing →',
  href: '#/now-playing',
}

/**
 * Displays upcoming movies scheduled for release from TMDB with Netflix-inspired browse controls, release sorting, and filters.
 */
function Upcoming({ onSelectMovie }) {
  return (
    <MovieCatalog
      key="upcoming"
      label="COMING SOON"
      title="Upcoming Movies"
      description="Temukan film-film yang akan segera tayang lengkap dengan jadwal rilisnya."
      spotlightTag="SEGERA TAYANG PILIHAN"
      sectionTitle="Jadwal Film Akan Datang"
      fetcher={getUpcomingMovies}
      loadingMessage="Memuat daftar film yang akan datang..."
      emptyMessage="Belum ada film yang akan datang untuk ditampilkan."
      showFullDate
      sortOptions={UPCOMING_SORT_OPTIONS}
      quickFilters={UPCOMING_FILTERS}
      enableLocalSearch
      enableNetflixBrowse
      searchPlaceholder="Cari judul di Upcoming..."
      secondaryAction={UPCOMING_SECONDARY_ACTION}
      banner={UPCOMING_BANNER}
      onSelectMovie={onSelectMovie}
    />
  )
}

export default Upcoming
