import { useEffect, useState } from 'react'
import ErrorMessage from '../components/ErrorMessage'
import Loading from '../components/Loading'
import MovieList from '../components/MovieList'
import { getGenres, searchMovies } from '../services/tmdb'

const QUICK_SUGGESTIONS = [
  'Inception',
  'Interstellar',
  'Spider-Man',
  'Parasite',
]

const DEFAULT_GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
]

const YEAR_OPTIONS = [
  { value: '', label: 'Semua Tahun' },
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
  { value: '2024', label: '2024' },
  { value: '2020-2023', label: '2020 – 2023' },
  { value: '2010-2019', label: '2010 – 2019' },
  { value: 'before-2010', label: 'Sebelum 2010' },
]

const RATING_OPTIONS = [
  { value: '', label: 'Semua Rating' },
  { value: '8', label: '8.0+ ★' },
  { value: '7', label: '7.0+ ★' },
  { value: '6', label: '6.0+ ★' },
  { value: '5', label: '5.0+ ★' },
]

function matchesYearFilter(releaseDate, yearFilter) {
  if (!yearFilter) return true
  const year = Number.parseInt(releaseDate?.slice(0, 4) || '', 10)
  if (Number.isNaN(year)) return false

  if (yearFilter === 'before-2010') return year < 2010
  if (yearFilter.includes('-')) {
    const [start, end] = yearFilter.split('-').map(Number)
    return year >= start && year <= end
  }
  return year === Number(yearFilter)
}

function filterSearchResults(movies, { genreId, year, minRating }) {
  return movies.filter((movie) => {
    if (genreId) {
      const genreIds = Array.isArray(movie.genre_ids) ? movie.genre_ids : []
      if (!genreIds.includes(Number(genreId))) return false
    }

    if (!matchesYearFilter(movie.release_date, year)) {
      return false
    }

    if (minRating) {
      const rating = typeof movie.vote_average === 'number' ? movie.vote_average : 0
      if (rating < Number(minRating)) return false
    }

    return true
  })
}

function SearchResults({
  query,
  page,
  filters,
  hasActiveFilters,
  onPageChange,
  onResetSearch,
  onResetFilters,
  onRetry,
}) {
  const [movies, setMovies] = useState([])
  const [totalResults, setTotalResults] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    searchMovies(query, page, { signal: controller.signal })
      .then((data) => {
        setMovies(data.results || [])
        setTotalResults(data.total_results || 0)
        setTotalPages(Math.min(data.total_pages || 1, 500))
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Gagal memuat hasil pencarian film.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [query, page])

  if (loading) {
    return <Loading message={`Mencari film "${query}"...`} />
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={onRetry} />
  }

  if (!movies.length) {
    return (
      <div className="empty-state-box">
        <span className="section-label">TIDAK DITEMUKAN</span>
        <h3>Tidak ada hasil untuk &ldquo;{query}&rdquo;</h3>
        <p>
          Coba periksa ejaan judul atau gunakan kata kunci lain yang lebih
          umum.
        </p>
        <button
          type="button"
          className="button-secondary"
          onClick={onResetSearch}
        >
          Reset Pencarian
        </button>
      </div>
    )
  }

  const filteredMovies = filterSearchResults(movies, filters)

  return (
    <>
      <div className="search-summary">
        <p className="search-summary-text">
          Menampilkan{' '}
          <strong>{filteredMovies.length}</strong>
          {hasActiveFilters ? ` dari ${movies.length} film di halaman ini` : ''}{' '}
          • Total{' '}
          <strong>{totalResults.toLocaleString('id-ID')}</strong> hasil untuk{' '}
          <span className="search-summary-query">&ldquo;{query}&rdquo;</span>
        </p>
        {hasActiveFilters && (
          <span className="search-summary-badge">Filter Aktif</span>
        )}
      </div>

      {filteredMovies.length > 0 ? (
        <MovieList movies={filteredMovies} />
      ) : (
        <div className="empty-state-box">
          <span className="section-label">FILTER TIDAK COCOK</span>
          <h3>Tidak ada film yang cocok dengan filter</h3>
          <p>
            Sesuaikan atau reset filter Genre, Tahun Rilis, atau Rating untuk
            melihat semua hasil pencarian.
          </p>
          <button
            type="button"
            className="button-secondary"
            onClick={onResetFilters}
          >
            Tampilkan Semua Hasil
          </button>
        </div>
      )}

      {totalPages > 1 && (
        <nav className="pagination" aria-label="Navigasi Halaman Pencarian">
          <button
            type="button"
            className="button-secondary pagination-btn"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            ← Sebelumnya
          </button>

          <span className="pagination-info">
            Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong>
          </span>

          <button
            type="button"
            className="button-secondary pagination-btn"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Berikutnya →
          </button>
        </nav>
      )}
    </>
  )
}

function Search({ query = '', page = 1, onSearch }) {
  const [inputValue, setInputValue] = useState(query)
  const [validationError, setValidationError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [genres, setGenres] = useState(DEFAULT_GENRES)
  const [selectedGenre, setSelectedGenre] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedRating, setSelectedRating] = useState('')

  useEffect(() => {
    if (!import.meta.env.VITE_TMDB_API_KEY) return undefined

    const controller = new AbortController()
    getGenres({ signal: controller.signal })
      .then((data) => {
        if (Array.isArray(data?.genres) && data.genres.length > 0) {
          setGenres(data.genres)
        }
      })
      .catch(() => {})

    return () => controller.abort()
  }, [])

  const trimmedActiveQuery = query.trim()
  const hasActiveFilters = Boolean(
    selectedGenre || selectedYear || selectedRating,
  )

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmed = inputValue.trim()

    if (!trimmed) {
      setValidationError(
        'Masukkan judul film terlebih dahulu untuk memulai pencarian.',
      )
      return
    }

    setValidationError('')
    onSearch(trimmed, 1)
  }

  const handleInputChange = (event) => {
    setInputValue(event.target.value)
    if (validationError) {
      setValidationError('')
    }
  }

  const handleClear = () => {
    setInputValue('')
    setValidationError('')
    if (trimmedActiveQuery) {
      onSearch('', 1)
    }
  }

  const handleResetFilters = () => {
    setSelectedGenre('')
    setSelectedYear('')
    setSelectedRating('')
  }

  const handlePageChange = (nextPage) => {
    onSearch(trimmedActiveQuery, nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="main-content search-page">
      <section className="search-header">
        <span className="section-label">SEARCH MOVIES</span>
        <h1>Temukan Film Favoritmu</h1>
        <p className="search-subtitle">
          Cari judul film favorit dan saring hasilnya berdasarkan genre, tahun
          rilis, maupun rating penonton.
        </p>

        <form className="search-form" onSubmit={handleSubmit} noValidate>
          <div className="search-input-wrap">
            <span className="search-icon" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className="search-input"
              placeholder="Cari judul film, misalnya: Inception, Interstellar..."
              aria-label="Cari judul film"
              value={inputValue}
              onChange={handleInputChange}
            />
            {inputValue && (
              <button
                type="button"
                className="search-clear"
                aria-label="Bersihkan kata kunci"
                onClick={handleClear}
              >
                ×
              </button>
            )}
          </div>

          <button type="submit" className="button-primary search-submit">
            Cari{' '}
            <span className="search-submit-arrow" aria-hidden="true">
              →
            </span>
          </button>
        </form>

        {validationError && (
          <p className="search-validation" role="alert">
            {validationError}
          </p>
        )}

        <div className="search-filters-bar" aria-label="Filter Pencarian Film">
          <label className="search-filter-field">
            <span className="search-filter-label">Genre</span>
            <select
              className="search-filter-select"
              aria-label="Filter Genre"
              value={selectedGenre}
              onChange={(event) => setSelectedGenre(event.target.value)}
            >
              <option value="">Semua Genre</option>
              {genres.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>
          </label>

          <label className="search-filter-field">
            <span className="search-filter-label">Tahun Rilis</span>
            <select
              className="search-filter-select"
              aria-label="Filter Tahun Rilis"
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
            >
              {YEAR_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="search-filter-field">
            <span className="search-filter-label">Rating</span>
            <select
              className="search-filter-select"
              aria-label="Filter Rating"
              value={selectedRating}
              onChange={(event) => setSelectedRating(event.target.value)}
            >
              {RATING_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              className="search-filter-reset"
              onClick={handleResetFilters}
            >
              Reset Filter
            </button>
          )}
        </div>
      </section>

      <section className="search-results-section">
        {trimmedActiveQuery ? (
          <SearchResults
            key={`${trimmedActiveQuery}-${page}-${retryCount}`}
            query={trimmedActiveQuery}
            page={page}
            filters={{
              genreId: selectedGenre,
              year: selectedYear,
              minRating: selectedRating,
            }}
            hasActiveFilters={hasActiveFilters}
            onPageChange={handlePageChange}
            onResetSearch={handleClear}
            onResetFilters={handleResetFilters}
            onRetry={() => setRetryCount((count) => count + 1)}
          />
        ) : (
          <div className="search-idle-minimal">
            <p className="search-idle-hint">
              Ketik judul film pada kolom pencarian di atas atau pilih kata
              kunci cepat:
            </p>
            <div className="suggestion-chips">
              {QUICK_SUGGESTIONS.map((title) => (
                <button
                  key={title}
                  type="button"
                  className="suggestion-chip"
                  onClick={() => {
                    setInputValue(title)
                    setValidationError('')
                    onSearch(title, 1)
                  }}
                >
                  {title}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

export default Search
