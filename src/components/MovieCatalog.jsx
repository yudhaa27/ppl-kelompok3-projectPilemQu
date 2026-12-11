import { useEffect, useMemo, useState } from 'react'
import { getImageUrl } from '../services/tmdb'
import MovieList from './MovieList'

const MAX_TMDB_PAGE = 500

/**
 * Formats TMDB date range metadata (minimum - maximum) into a readable Indonesian range.
 */
function formatDateRange(dates) {
  if (!dates?.minimum || !dates?.maximum) return ''

  const formatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const minDate = new Date(`${dates.minimum}T00:00:00`)
  const maxDate = new Date(`${dates.maximum}T00:00:00`)

  if (Number.isNaN(minDate.getTime()) || Number.isNaN(maxDate.getTime())) {
    return `${dates.minimum} – ${dates.maximum}`
  }

  return `${formatter.format(minDate)} – ${formatter.format(maxDate)}`
}

/**
 * Formats a release date for the hero spotlight metadata row.
 */
function formatSpotlightDate(dateString, showFullDate) {
  if (!dateString) return showFullDate ? 'Tanggal belum tersedia' : 'Unknown'
  if (!showFullDate) return dateString.slice(0, 4)

  const parsed = new Date(`${dateString}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateString

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed)
}

/**
 * Shared paginated movie catalog layout with cinematic spotlight hero, filter bar, and discovery banner.
 */
function MovieCatalog({
  label,
  title,
  description,
  fetcher,
  loadingMessage,
  emptyMessage,
  showFullDate = false,
  onSelectMovie,
  spotlightTag = 'PILIHAN UTAMA',
  sectionTitle = 'Daftar Film',
  sortOptions = [],
  quickFilter = null,
  enableLocalSearch = false,
  searchPlaceholder = 'Filter judul di halaman ini...',
  secondaryAction = null,
  banner = null,
}) {
  const [movies, setMovies] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [dateRange, setDateRange] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [activeSlide, setActiveSlide] = useState(0)
  const [sortBy, setSortBy] = useState(() => sortOptions[0]?.id || 'default')
  const [quickFilterActive, setQuickFilterActive] = useState(false)
  const [localQuery, setLocalQuery] = useState('')

  useEffect(() => {
    let ignore = false

    Promise.resolve()
      .then(() => fetcher(page))
      .then((data) => {
        if (ignore) return

        const results = Array.isArray(data?.results)
          ? data.results
          : []

        setMovies(results)
        setTotalPages(
          Math.max(
            1,
            Math.min(data?.total_pages || 1, MAX_TMDB_PAGE),
          ),
        )
        setDateRange(formatDateRange(data?.dates))
        setActiveSlide(0)
      })
      .catch((err) => {
        if (ignore) return

        setMovies([])
        setTotalPages(1)
        setDateRange('')
        setError(err?.message || 'Gagal memuat daftar film.')
      })
      .finally(() => {
        if (ignore) return
        setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [fetcher, page, reloadToken])

  const featuredMovies = useMemo(() => movies.slice(0, 4), [movies])
  const spotlightMovie = featuredMovies[activeSlide] || featuredMovies[0] || null
  const spotlightBackdrop = getImageUrl(spotlightMovie?.backdrop_path, 'original')
  const spotlightPoster = getImageUrl(spotlightMovie?.poster_path, 'w500')

  const displayedMovies = useMemo(() => {
    let list = [...movies]
    const normalizedQuery = localQuery.trim().toLowerCase()

    if (normalizedQuery) {
      list = list.filter((movie) =>
        (movie.title || '').toLowerCase().includes(normalizedQuery),
      )
    }

    if (quickFilterActive && quickFilter?.predicate) {
      list = list.filter(quickFilter.predicate)
    }

    const activeSort = sortOptions.find((option) => option.id === sortBy)
    if (activeSort?.compare) {
      list.sort(activeSort.compare)
    }

    return list
  }, [movies, localQuery, quickFilterActive, quickFilter, sortBy, sortOptions])

  const hasToolbar =
    sortOptions.length > 0 || Boolean(quickFilter) || enableLocalSearch

  const activeSortOption = sortOptions.find(
    (option) => option.id === sortBy,
  )

  const dynamicSectionTitle = (() => {
    const isDefaultSort = sortBy === sortOptions[0]?.id

    if (quickFilterActive && !isDefaultSort) {
      return `${quickFilter.label} · ${activeSortOption?.label}`
    }

    if (quickFilterActive) {
      return quickFilter.label
    }

    if (!isDefaultSort && activeSortOption) {
      return `Film: ${activeSortOption.label}`
    }

    return sectionTitle
  })()

  const hasActiveLocalFilter =
    Boolean(localQuery.trim()) ||
    quickFilterActive ||
    (sortOptions.length > 0 && sortBy !== sortOptions[0]?.id)

  const changePage = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return
    setLoading(true)
    setError('')
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setReloadToken((prev) => prev + 1)
  }

  const handleResetFilters = () => {
    setLocalQuery('')
    setQuickFilterActive(false)
    if (sortOptions.length > 0) {
      setSortBy(sortOptions[0].id)
    }
  }

  const handleSpotlightSelect = (event) => {
    if (!spotlightMovie || !onSelectMovie) return
    event.preventDefault()
    onSelectMovie(spotlightMovie)
  }

  return (
    <>
      {!loading && !error && spotlightMovie ? (
        <section
          className={`hero catalog-hero ${spotlightBackdrop ? '' : 'hero-fallback'}`}
          style={
            spotlightBackdrop
              ? {
                backgroundImage: `linear-gradient(90deg, #101114 0%, rgba(16,17,20,0.9) 42%, rgba(16,17,20,0.34) 100%), linear-gradient(0deg, #101114 0%, transparent 45%), url('${spotlightBackdrop}')`,
              }
              : undefined
          }
        >
          <div className="hero-inner">
            <a
              href={`#/movie/${spotlightMovie.id}`}
              className="hero-poster-card"
              onClick={handleSpotlightSelect}
              aria-label={`Lihat detail ${spotlightMovie.title}`}
            >
              {spotlightPoster ? (
                <img src={spotlightPoster} alt={spotlightMovie.title} />
              ) : (
                <div className="poster-placeholder">No Poster Available</div>
              )}
            </a>

            <div className="hero-content">
              <div className="hero-top-row">
                <span className="hero-label">
                  <span className="gold-dot"></span>
                  {label}
                </span>

                {dateRange && (
                  <span className="page-badge">Periode: {dateRange}</span>
                )}

                <span className="page-badge">
                  Halaman {page} dari {totalPages}
                </span>
              </div>

              <h1>{title}</h1>

              <div className="catalog-hero-spotlight">
                <span>{spotlightTag}:</span>
                <strong>{spotlightMovie.title}</strong>
              </div>

              <div className="hero-meta">
                <span>
                  {formatSpotlightDate(spotlightMovie.release_date, showFullDate)}
                </span>
                <span>{title}</span>
                <span className="rating">
                  ★{' '}
                  {typeof spotlightMovie.vote_average === 'number' &&
                    spotlightMovie.vote_average > 0
                    ? spotlightMovie.vote_average.toFixed(1)
                    : 'TBA'}
                </span>
              </div>

              <p className="hero-description">
                {spotlightMovie.overview || description}
              </p>

              <div className="hero-buttons">
                <a
                  href={`#/movie/${spotlightMovie.id}`}
                  className="button-primary"
                  onClick={handleSpotlightSelect}
                >
                  ▶ Lihat Detail Film
                </a>

                {secondaryAction && (
                  <a href={secondaryAction.href} className="button-secondary">
                    {secondaryAction.label}
                  </a>
                )}
              </div>
            </div>
          </div>

          {featuredMovies.length > 1 && (
            <div className="hero-dots" role="tablist" aria-label="Film pilihan">
              {featuredMovies.map((movie, index) => (
                <button
                  key={movie.id}
                  type="button"
                  role="tab"
                  aria-selected={index === activeSlide}
                  aria-label={`Tampilkan ${movie.title}`}
                  className={`hero-dot ${index === activeSlide ? 'active' : ''}`}
                  onClick={() => setActiveSlide(index)}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="page-hero">
          <div className="page-hero-content">
            <span className="hero-label">
              <span className="gold-dot"></span>
              {label}
            </span>

            <h1>{title}</h1>
            <p className="page-hero-description">{description}</p>

            {dateRange && (
              <div className="page-hero-meta">
                <span className="page-badge">Periode: {dateRange}</span>
              </div>
            )}
          </div>
        </section>
      )}

      {hasToolbar && (
        <section className="filter-strip" aria-label={`Kontrol ${title}`}>
          <div className="catalog-toolbar-grid">
            <div className="catalog-toolbar-controls">
              {sortOptions.length > 0 && (
                <div className="filter-group">
                  <span className="filter-strip-label">URUTKAN :</span>
                  <div className="filter-strip-list">
                    {sortOptions.map((option) => (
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
              )}

              {quickFilter && (
                <>
                  <span className="filter-divider" aria-hidden="true"></span>
                  <div className="filter-group">
                    <span className="filter-strip-label">FILTER :</span>
                    <div className="filter-strip-list">
                      <button
                        type="button"
                        className={`filter-tab ${quickFilterActive ? 'active' : ''}`}
                        onClick={() => setQuickFilterActive((prev) => !prev)}
                      >
                        {quickFilter.label}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {enableLocalSearch && (
              <div className="catalog-inline-search">
                <input
                  type="search"
                  value={localQuery}
                  onChange={(event) => setLocalQuery(event.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
                {localQuery && (
                  <button
                    type="button"
                    className="catalog-clear-btn"
                    onClick={() => setLocalQuery('')}
                    aria-label="Bersihkan filter judul"
                  >
                    ×
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      <main className="main-content">
        <section className="popular-section">
          {!loading && !error && movies.length > 0 && (
            <div className="section-heading">
              <h2>{dynamicSectionTitle}</h2>

              <div className="catalog-section-meta">
                <span className="catalog-count-pill">
                  Menampilkan {displayedMovies.length} dari {movies.length} film
                </span>

                {hasActiveLocalFilter && (
                  <button
                    type="button"
                    className="catalog-reset-btn"
                    onClick={handleResetFilters}
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            </div>
          )}

          {!loading &&
            !error &&
            movies.length > 0 &&
            displayedMovies.length === 0 ? (
            <div className="empty-state-box">
              <span className="section-label">TIDAK ADA HASIL</span>
              <h3>Tidak ada film yang cocok dengan filter</h3>
              <p>
                Coba ubah kata kunci pencarian atau reset filter untuk melihat
                seluruh film pada halaman ini.
              </p>
              <button
                type="button"
                className="button-secondary"
                onClick={handleResetFilters}
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <MovieList
              movies={displayedMovies}
              loading={loading}
              error={error}
              onRetry={handleRetry}
              loadingMessage={loadingMessage}
              emptyMessage={emptyMessage}
              showFullDate={showFullDate}
              onSelectMovie={onSelectMovie}
            />
          )}

          {!loading && !error && totalPages > 1 && (
            <nav className="pagination" aria-label="Pagination">
              <button
                type="button"
                className="button-secondary pagination-button"
                onClick={() => changePage(page - 1)}
                disabled={page <= 1}
              >
                ← Sebelumnya
              </button>

              <span className="pagination-info">
                Halaman <strong>{page}</strong> dari {totalPages}
              </span>

              <button
                type="button"
                className="button-secondary pagination-button"
                onClick={() => changePage(page + 1)}
                disabled={page >= totalPages}
              >
                Berikutnya →
              </button>
            </nav>
          )}

          {banner && (
            <div className="discovery-banner catalog-banner-slot">
              <div>
                <span className="section-label">{banner.label}</span>
                <h2>{banner.title}</h2>
                <p>{banner.description}</p>
              </div>
              <a href={banner.href} className="button-primary">
                {banner.ctaLabel}
              </a>
            </div>
          )}
        </section>
      </main>
    </>
  )
}

export default MovieCatalog
