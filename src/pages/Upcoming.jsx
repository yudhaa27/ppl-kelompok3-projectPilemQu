import { useCallback, useState } from 'react'
import MovieCatalog from '../components/MovieCatalog'
import { getUpcomingMovies } from '../services/tmdb'

const SORT_OPTIONS = [
  { id: 'default', label: 'Default TMDB' },
  { id: 'release-asc', label: 'Rilis Terdekat' },
  { id: 'rating-desc', label: 'Rating Tertinggi' },
]

/**
 * Displays upcoming movies scheduled for release from TMDB with release-date sorting and filters.
 */
function Upcoming({ onSelectMovie }) {
  const [sortBy, setSortBy] = useState('default')
  const [datedOnly, setDatedOnly] = useState(false)

  const fetchUpcoming = useCallback(
    async (page) => {
      const data = await getUpcomingMovies(page)
      let results = [...(data.results || [])]

      if (datedOnly) {
        results = results.filter((movie) => Boolean(movie.release_date))
      }

      if (sortBy === 'release-asc') {
        results.sort((a, b) => {
          if (!a.release_date) return 1
          if (!b.release_date) return -1
          return a.release_date.localeCompare(b.release_date)
        })
      } else if (sortBy === 'rating-desc') {
        results.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
      }

      return { ...data, results }
    },
    [sortBy, datedOnly],
  )

  return (
    <>
      <section className="filter-strip" aria-label="Filter Upcoming Movies">
        <div className="filter-strip-grid">
          <div className="filter-group">
            <span className="filter-strip-label">URUTKAN :</span>
            <div className="filter-strip-list">
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`filter-tab ${sortBy === option.id ? 'active' : ''}`}
                  onClick={() => setSortBy(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <span className="filter-divider" aria-hidden="true"></span>

          <div className="filter-group">
            <span className="filter-strip-label">JADWAL :</span>
            <div className="filter-strip-list">
              <button
                type="button"
                className={`filter-tab ${datedOnly ? 'active' : ''}`}
                onClick={() => setDatedOnly((prev) => !prev)}
              >
                Tanggal Rilis Tersedia
              </button>
            </div>
          </div>

          <a href="#/now-playing" className="button-primary filter-explore-cta">
            Now Playing
          </a>
        </div>
      </section>

      <MovieCatalog
        key={`upcoming-${sortBy}-${datedOnly}`}
        label="COMING SOON"
        title="Upcoming Movies"
        description="Temukan film-film yang akan segera tayang lengkap dengan jadwal rilisnya."
        fetcher={fetchUpcoming}
        loadingMessage="Memuat daftar film yang akan datang..."
        emptyMessage={
          datedOnly
            ? 'Belum ada film dengan tanggal rilis pasti pada halaman ini.'
            : 'Belum ada film yang akan datang untuk ditampilkan.'
        }
        showFullDate
        onSelectMovie={onSelectMovie}
      />

      <section className="main-content">
        <div className="discovery-banner">
          <div>
            <span className="section-label">IN THEATERS</span>
            <h2>Ingin Nonton Sekarang Juga?</h2>
            <p>
              Jelajahi film-film yang sudah resmi tayang di bioskop saat ini.
            </p>
          </div>
          <a href="#/now-playing" className="button-primary">
            Lihat Now Playing →
          </a>
        </div>
      </section>
    </>
  )
}

export default Upcoming
