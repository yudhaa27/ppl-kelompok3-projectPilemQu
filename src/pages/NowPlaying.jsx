import { useCallback, useState } from 'react'
import MovieCatalog from '../components/MovieCatalog'
import { getNowPlayingMovies } from '../services/tmdb'

const SORT_OPTIONS = [
  { id: 'default', label: 'Semua (Default)' },
  { id: 'rating-desc', label: 'Rating Tertinggi' },
  { id: 'title-asc', label: 'Judul A–Z' },
]

/**
 * Displays movies currently playing in theaters from TMDB with sorting, rating filter, and cross-navigation.
 */
function NowPlaying({ onSelectMovie }) {
  const [sortBy, setSortBy] = useState('default')
  const [highRatedOnly, setHighRatedOnly] = useState(false)

  const fetchNowPlaying = useCallback(
    async (page) => {
      const data = await getNowPlayingMovies(page)
      let results = [...(data.results || [])]

      if (highRatedOnly) {
        results = results.filter((movie) => (movie.vote_average || 0) >= 7)
      }

      if (sortBy === 'rating-desc') {
        results.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
      } else if (sortBy === 'title-asc') {
        results.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
      }

      return { ...data, results }
    },
    [sortBy, highRatedOnly],
  )

  return (
    <>
      <section className="filter-strip" aria-label="Filter Now Playing">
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
            <span className="filter-strip-label">FILTER :</span>
            <div className="filter-strip-list">
              <button
                type="button"
                className={`filter-tab ${highRatedOnly ? 'active' : ''}`}
                onClick={() => setHighRatedOnly((prev) => !prev)}
              >
                ★ Rating ≥ 7.0
              </button>
            </div>
          </div>

          <a href="#/upcoming" className="button-primary filter-explore-cta">
            Upcoming
          </a>
        </div>
      </section>

      <MovieCatalog
        key={`now-playing-${sortBy}-${highRatedOnly}`}
        label="IN THEATERS"
        title="Now Playing Movies"
        description="Jelajahi film-film terbaru yang sedang tayang di bioskop saat ini."
        fetcher={fetchNowPlaying}
        loadingMessage="Memuat film yang sedang tayang..."
        emptyMessage={
          highRatedOnly
            ? 'Tidak ada film dengan rating ≥ 7.0 pada halaman ini.'
            : 'Belum ada film yang sedang tayang saat ini.'
        }
        onSelectMovie={onSelectMovie}
      />

      <section className="main-content">
        <div className="discovery-banner">
          <div>
            <span className="section-label">COMING SOON</span>
            <h2>Penasaran Film Berikutnya?</h2>
            <p>
              Cek daftar film yang akan segera rilis di bioskop lengkap dengan
              jadwal tayangnya.
            </p>
          </div>
          <a href="#/upcoming" className="button-primary">
            Lihat Upcoming →
          </a>
        </div>
      </section>
    </>
  )
}

export default NowPlaying
