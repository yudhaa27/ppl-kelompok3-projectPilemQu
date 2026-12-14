import { useEffect, useMemo, useState } from 'react'
import { getImageUrl } from '../services/tmdb'
import MovieList from './MovieList'

const MAX_TMDB_PAGE = 500

const TMDB_GENRE_MAP = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
}

const LANGUAGE_LABELS = {
  en: 'English',
  id: 'Indonesia',
  ko: 'Korea',
  ja: 'Jepang',
  zh: 'Mandarin',
  fr: 'Prancis',
  es: 'Spanyol',
  hi: 'India',
  th: 'Thailand',
}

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
 * Formats a release date for the hero spotlight and showcase metadata rows.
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
 * Shared paginated movie catalog layout with Netflix-inspired browse controls, spotlight hero, and view switcher.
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
  quickFilters = [],
  enableLocalSearch = false,
  enableNetflixBrowse = false,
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
  const [activeFilters, setActiveFilters] = useState([])
  const [selectedGenre, setSelectedGenre] = useState('all')
  const [selectedLanguage, setSelectedLanguage] = useState('all')
  const [localQuery, setLocalQuery] = useState('')
  const [viewMode, setViewMode] = useState('grid')

  const normalizedQuickFilters = useMemo(() => {
    if (quickFilters.length > 0) return quickFilters
    return quickFilter ? [quickFilter] : []
  }, [quickFilters, quickFilter])

  useEffect(() => {
    let ignore = false

    Promise.resolve()
      .then(() => fetcher(page))
      .then((data) => {
        if (ignore) return

        const results = Array.isArray(data?.results) ? data.results : []

        setMovies(results)
        setTotalPages(
          Math.max(1, Math.min(data?.total_pages || 1, MAX_TMDB_PAGE)),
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

  const availableGenres = useMemo(() => {
    const genreIds = new Set()
    movies.forEach((movie) => {
      if (Array.isArray(movie.genre_ids)) {
        movie.genre_ids.forEach((id) => {
          if (TMDB_GENRE_MAP[id]) genreIds.add(id)
        })
      }
    })

    return Array.from(genreIds)
      .map((id) => ({ id: String(id), name: TMDB_GENRE_MAP[id] }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [movies])

  const availableLanguages = useMemo(() => {
    const langCodes = new Set()
    movies.forEach((movie) => {
      if (movie.original_language) {
        langCodes.add(movie.original_language)
      }
    })

    return Array.from(langCodes)
      .map((code) => ({
        code,
        label: LANGUAGE_LABELS[code] || code.toUpperCase(),
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [movies])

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

    if (selectedGenre !== 'all') {
      const targetGenreId = Number(selectedGenre)
      list = list.filter(
        (movie) =>
          Array.isArray(movie.genre_ids) &&
          movie.genre_ids.includes(targetGenreId),
      )
    }

    if (selectedLanguage !== 'all') {
      list = list.filter(
        (movie) => movie.original_language === selectedLanguage,
      )
    }

    if (activeFilters.length > 0) {
      activeFilters.forEach((filterId) => {
        const matchedFilter = normalizedQuickFilters.find(
          (item) => item.id === filterId,
        )
        if (matchedFilter?.predicate) {
          list = list.filter(matchedFilter.predicate)
        }
      })
    }

    const activeSort = sortOptions.find((option) => option.id === sortBy)
    if (activeSort?.compare) {
      list.sort(activeSort.compare)
    }

    return list
  }, [
    movies,
    localQuery,
    selectedGenre,
    selectedLanguage,
    activeFilters,
    normalizedQuickFilters,
    sortBy,
    sortOptions,
  ])

  const hasToolbar =
    sortOptions.length > 0 ||
    normalizedQuickFilters.length > 0 ||
    enableLocalSearch ||
    enableNetflixBrowse

  const activeSortOption = sortOptions.find((option) => option.id === sortBy)

  const dynamicSectionTitle = (() => {
    const isDefaultSort = sortBy === sortOptions[0]?.id
    const activeFilterLabels = normalizedQuickFilters
      .filter((item) => activeFilters.includes(item.id))
      .map((item) => item.label)

    if (selectedGenre !== 'all') {
      const genreName = TMDB_GENRE_MAP[Number(selectedGenre)] || 'Genre'
      return isDefaultSort || !activeSortOption
        ? `Genre ${genreName}`
        : `Genre ${genreName} · ${activeSortOption.label}`
    }

    if (activeFilterLabels.length > 0 && !isDefaultSort && activeSortOption) {
      return `${activeFilterLabels[0]} · ${activeSortOption.label}`
    }

    if (activeFilterLabels.length > 0) {
      return activeFilterLabels.join(' · ')
    }

    if (!isDefaultSort && activeSortOption) {
      return `Film: ${activeSortOption.label}`
    }

    return sectionTitle
  })()

  const hasActiveLocalFilter =
    Boolean(localQuery.trim()) ||
    activeFilters.length > 0 ||
    selectedGenre !== 'all' ||
    selectedLanguage !== 'all' ||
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

  const toggleQuickFilter = (filterId) => {
    setActiveFilters((prev) =>
      prev.includes(filterId)
        ? prev.filter((id) => id !== filterId)
        : [...prev, filterId],
    )
  }

  const handleResetFilters = () => {
    setLocalQuery('')
    setActiveFilters([])
    setSelectedGenre('all')
    setSelectedLanguage('all')
    if (sortOptions.length > 0) {
      setSortBy(sortOptions[0].id)
    }
  }

  const handleSpotlightSelect = (event, movie = spotlightMovie) => {
    if (!movie || !onSelectMovie) return
    event.preventDefault()
    onSelectMovie(movie)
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
              onClick={(event) => handleSpotlightSelect(event, spotlightMovie)}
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
                  onClick={(event) => handleSpotlightSelect(event, spotlightMovie)}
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
            <div className="nf-hero-rail" role="tablist" aria-label="Film pilihan">
              {featuredMovies.map((movie, index) => (
                <button
                  key={movie.id}
                  type="button"
                  role="tab"
                  aria-selected={index === activeSlide}
                  aria-label={`Tampilkan ${movie.title}`}
                  title={movie.title}
                  className={`nf-hero-thumb ${index === activeSlide ? 'active' : ''}`}
                  onClick={() => setActiveSlide(index)}
                >
                  <span className="nf-hero-thumb-rank">0{index + 1}</span>
                  <span>Top {index + 1}</span>
                </button>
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
            {(enableNetflixBrowse || enableLocalSearch || sortOptions.length > 0) && (
              <div className="nf-browse-bar">
                <div className="nf-browse-left">
                  {enableNetflixBrowse && (
                    <div className="nf-select-wrap">
                      <label htmlFor={`${label}-genre-select`} className="nf-select-label">
                        Genre
                      </label>
                      <select
                        id={`${label}-genre-select`}
                        className="nf-select"
                        aria-label="Filter Genre"
                        value={selectedGenre}
                        onChange={(event) => setSelectedGenre(event.target.value)}
                      >
                        <option value="all">Semua Genre</option>
                        {availableGenres.map((genre) => (
                          <option key={genre.id} value={genre.id}>
                            {genre.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {enableNetflixBrowse && (
                    <div className="nf-select-wrap">
                      <label htmlFor={`${label}-lang-select`} className="nf-select-label">
                        Bahasa
                      </label>
                      <select
                        id={`${label}-lang-select`}
                        className="nf-select"
                        aria-label="Filter Bahasa"
                        value={selectedLanguage}
                        onChange={(event) => setSelectedLanguage(event.target.value)}
                      >
                        <option value="all">Semua Bahasa</option>
                        {availableLanguages.map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {sortOptions.length > 0 && (
                    <div className="nf-select-wrap">
                      <label htmlFor={`${label}-sort-select`} className="nf-select-label">
                        Urutkan
                      </label>
                      <select
                        id={`${label}-sort-select`}
                        className="nf-select"
                        aria-label="Urutkan Film"
                        value={sortBy}
                        onChange={(event) => setSortBy(event.target.value)}
                      >
                        {sortOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="nf-browse-right">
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

                  {enableNetflixBrowse && (
                    <div
                      className="nf-view-toggle"
                      role="group"
                      aria-label="Mode tampilan"
                    >
                      <button
                        type="button"
                        className={`nf-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                        onClick={() => setViewMode('grid')}
                        aria-pressed={viewMode === 'grid'}
                      >
                        ⊞ Grid
                      </button>
                      <button
                        type="button"
                        className={`nf-view-btn ${viewMode === 'list' ? 'active' : ''}`}
                        onClick={() => setViewMode('list')}
                        aria-pressed={viewMode === 'list'}
                      >
                        ☰ Daftar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(sortOptions.length > 0 || normalizedQuickFilters.length > 0) && (
              <div className="nf-chip-bar">
                {sortOptions.length > 0 && (
                  <div className="filter-group">
                    <span className="filter-strip-label">URUTKAN CEPAT :</span>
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

                {normalizedQuickFilters.length > 0 && (
                  <>
                    <span className="filter-divider" aria-hidden="true"></span>
                    <div className="filter-group">
                      <span className="filter-strip-label">FILTER CEPAT :</span>
                      <div className="filter-strip-list">
                        {normalizedQuickFilters.map((filterItem) => {
                          const isActive = activeFilters.includes(filterItem.id)
                          return (
                            <button
                              key={filterItem.id}
                              type="button"
                              aria-pressed={isActive}
                              className={`filter-tab ${isActive ? 'active' : ''}`}
                              onClick={() => toggleQuickFilter(filterItem.id)}
                            >
                              {filterItem.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </>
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
          ) : viewMode === 'list' && !loading && !error && displayedMovies.length > 0 ? (
            <div className="nf-showcase-list" aria-label="Daftar film mode showcase">
              {displayedMovies.map((movie, index) => {
                const posterUrl = getImageUrl(movie.poster_path, 'w500')
                const movieGenres = Array.isArray(movie.genre_ids)
                  ? movie.genre_ids.map((id) => TMDB_GENRE_MAP[id]).filter(Boolean).slice(0, 3)
                  : []
                const hasRating =
                  typeof movie.vote_average === 'number' && movie.vote_average > 0

                return (
                  <article key={movie.id} className="nf-showcase-row">
                    <span className="nf-showcase-rank">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="nf-showcase-poster">
                      {posterUrl ? (
                        <img
                          src={posterUrl}
                          alt={movie.title || 'Movie Poster'}
                          loading="lazy"
                        />
                      ) : (
                        <div className="poster-placeholder">No Poster Available</div>
                      )}
                    </div>

                    <div className="nf-showcase-info">
                      <h3 title={movie.title}>{movie.title}</h3>
                      <div className="nf-showcase-meta">
                        <span>{formatSpotlightDate(movie.release_date, showFullDate)}</span>
                        <span>•</span>
                        <span className="rating">
                          ★ {hasRating ? movie.vote_average.toFixed(1) : 'TBA'}
                        </span>
                        {movie.original_language && (
                          <>
                            <span>•</span>
                            <span>
                              {LANGUAGE_LABELS[movie.original_language] ||
                                movie.original_language.toUpperCase()}
                            </span>
                          </>
                        )}
                      </div>

                      {movieGenres.length > 0 && (
                        <div className="nf-showcase-genres">
                          {movieGenres.map((genreName) => (
                            <span key={genreName} className="nf-genre-tag">
                              {genreName}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="nf-showcase-overview">
                        {movie.overview || 'Sinopsis singkat belum tersedia untuk film ini.'}
                      </p>
                    </div>

                    <a
                      href={`#/movie/${movie.id}`}
                      className="button-secondary"
                      onClick={(event) => handleSpotlightSelect(event, movie)}
                    >
                      Lihat Detail ↗
                    </a>
                  </article>
                )
              })}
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
