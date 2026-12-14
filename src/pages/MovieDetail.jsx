import { useEffect, useState } from 'react'
import ErrorMessage from '../components/ErrorMessage'
import Loading from '../components/Loading'
import { getImageUrl, getMovieDetail } from '../services/tmdb'

const WRITING_JOBS = new Set([
  'Writer',
  'Screenplay',
  'Story',
  'Original Story',
  'Teleplay',
  'Novel',
  'Characters',
])

const MAX_VISIBLE_CREW = 3

function formatReleaseDate(dateString) {
  if (!dateString) return 'Belum tersedia'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatRuntime(minutes) {
  if (!minutes || minutes <= 0) return null
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  if (hours === 0) return `${remainingMinutes}m`
  if (remainingMinutes === 0) return `${hours}j`
  return `${hours}j ${remainingMinutes}m`
}

function getInitials(name) {
  if (!name || typeof name !== 'string') return '?'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function groupUniqueCrew(items) {
  const byName = new Map()

  for (const person of items) {
    if (!person?.name) continue
    const existing = byName.get(person.name)
    if (existing) {
      if (person.job && !existing.jobs.includes(person.job)) {
        existing.jobs.push(person.job)
      }
      if (!existing.profile_path && person.profile_path) {
        existing.profile_path = person.profile_path
      }
    } else {
      byName.set(person.name, {
        id: person.id ?? person.name,
        name: person.name,
        profile_path: person.profile_path || null,
        jobs: person.job ? [person.job] : [],
      })
    }
  }

  return Array.from(byName.values())
}

function extractMovieCredits(credits) {
  const crew = Array.isArray(credits?.crew) ? credits.crew : []

  const directors = groupUniqueCrew(
    crew.filter((member) => member.job === 'Director'),
  )

  const writers = groupUniqueCrew(
    crew.filter(
      (member) =>
        member.department === 'Writing' || WRITING_JOBS.has(member.job),
    ),
  )

  const primaryProducers = crew.filter((member) => member.job === 'Producer')
  const fallbackProducers = crew.filter(
    (member) =>
      member.job === 'Executive Producer' || member.job === 'Co-Producer',
  )
  const producers = groupUniqueCrew(
    primaryProducers.length > 0 ? primaryProducers : fallbackProducers,
  )

  return { directors, writers, producers }
}

function scrollToSection(sectionId) {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
}

function CreditRoleCard({
  roleLabel,
  roleEnglish,
  members,
  emptyText,
  isExpanded,
  onToggleExpand,
}) {
  const hasOverflow = members.length > MAX_VISIBLE_CREW
  const visibleMembers =
    hasOverflow && !isExpanded ? members.slice(0, MAX_VISIBLE_CREW) : members

  return (
    <article className="detail-credit-card">
      <div className="detail-credit-header">
        <div>
          <span className="detail-credit-badge">{roleEnglish}</span>
          <h3>{roleLabel}</h3>
        </div>
        {members.length > 0 && (
          <span className="detail-credit-count">{members.length}</span>
        )}
      </div>

      {visibleMembers.length > 0 ? (
        <ul className="detail-credit-list">
          {visibleMembers.map((person) => {
            const avatarUrl = getImageUrl(person.profile_path, 'w185')
            return (
              <li key={person.id} className="detail-credit-person">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={person.name}
                    className="credit-avatar"
                    loading="lazy"
                  />
                ) : (
                  <span className="credit-avatar-fallback" aria-hidden="true">
                    {getInitials(person.name)}
                  </span>
                )}
                <div className="credit-person-info">
                  <strong>{person.name}</strong>
                  {person.jobs.length > 0 && (
                    <span>{person.jobs.join(', ')}</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="detail-credit-empty">{emptyText}</p>
      )}

      {hasOverflow && (
        <button
          type="button"
          className="detail-credit-toggle"
          onClick={onToggleExpand}
        >
          {isExpanded
            ? 'Tampilkan lebih sedikit'
            : `Lihat semua (${members.length})`}
        </button>
      )}
    </article>
  )
}

function MovieDetail({ movieId, onBack }) {
  const [movie, setMovie] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [activeTab, setActiveTab] = useState('all')
  const [expandedRoles, setExpandedRoles] = useState({})
  const [copiedLink, setCopiedLink] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    getMovieDetail(movieId, { signal: controller.signal })
      .then((data) => {
        setMovie(data)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Gagal memuat detail film.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [movieId, retryCount])

  useEffect(() => {
    if (!copiedLink) return undefined
    const timer = setTimeout(() => {
      setCopiedLink(false)
    }, 2200)
    return () => clearTimeout(timer)
  }, [copiedLink])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setRetryCount((count) => count + 1)
  }

  const handleToggleRole = (roleKey) => {
    setExpandedRoles((prev) => ({
      ...prev,
      [roleKey]: !prev[roleKey],
    }))
  }

  const handleShareLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href)
      }
      setCopiedLink(true)
    } catch {
      setCopiedLink(true)
    }
  }

  if (loading) {
    return (
      <main className="main-content detail-page">
        <Loading message="Memuat detail film..." />
      </main>
    )
  }

  if (error || !movie) {
    return (
      <main className="main-content detail-page">
        <ErrorMessage
          message={error || 'Data detail film tidak tersedia.'}
          onRetry={handleRetry}
        >
          <a href="#/" className="button-primary">
            Kembali ke Beranda
          </a>
        </ErrorMessage>
      </main>
    )
  }

  const backdropUrl = getImageUrl(movie.backdrop_path, 'w1280')
  const posterUrl = getImageUrl(movie.poster_path, 'w500')
  const releaseYear = movie.release_date?.slice(0, 4) || 'Unknown'
  const runtimeLabel = formatRuntime(movie.runtime)
  const hasRating =
    typeof movie.vote_average === 'number' && movie.vote_average > 0
  const ratingValue = hasRating ? movie.vote_average.toFixed(1) : 'N/A'
  const ratingPercent = hasRating
    ? Math.min(100, Math.max(0, Math.round(movie.vote_average * 10)))
    : 0
  const genres = Array.isArray(movie.genres) ? movie.genres : []
  const productionCountries = Array.isArray(movie.production_countries)
    ? movie.production_countries.map((country) => country.name).join(', ')
    : ''
  const productionCompanies = Array.isArray(movie.production_companies)
    ? movie.production_companies
    : []
  const { directors, writers, producers } = extractMovieCredits(movie.credits)

  const creditCards = [
    {
      key: 'director',
      roleLabel: 'Sutradara',
      roleEnglish: 'Director',
      members: directors,
      emptyText: 'Informasi sutradara belum tersedia.',
    },
    {
      key: 'writer',
      roleLabel: 'Penulis Skenario',
      roleEnglish: 'Writer',
      members: writers,
      emptyText: 'Informasi penulis skenario belum tersedia.',
    },
    {
      key: 'producer',
      roleLabel: 'Produser',
      roleEnglish: 'Producer',
      members: producers,
      emptyText: 'Informasi produser belum tersedia.',
    },
  ]

  const showCrewSection = activeTab === 'all' || activeTab === 'crew'
  const showCompaniesSection = activeTab === 'all' || activeTab === 'companies'

  return (
    <div className="detail-page">
      <section
        className={`detail-hero ${backdropUrl ? '' : 'hero-fallback'}`}
        style={
          backdropUrl
            ? {
                backgroundImage: `linear-gradient(90deg, #101114 0%, rgba(16,17,20,0.94) 44%, rgba(16,17,20,0.68) 100%), linear-gradient(0deg, #101114 0%, rgba(16,17,20,0.28) 45%), url('${backdropUrl}')`,
              }
            : undefined
        }
      >
        <div className="detail-hero-inner">
          <div className="detail-topbar">
            <button
              type="button"
              className="detail-back-button"
              onClick={onBack}
            >
              ← Kembali
            </button>

            <div className="detail-quick-actions">
              <button
                type="button"
                className="detail-action-pill"
                onClick={() => scrollToSection('credits-production')}
              >
                Tim &amp; Studio
              </button>
              <button
                type="button"
                className="detail-action-pill"
                onClick={() => scrollToSection('production-info')}
              >
                Detail Produksi
              </button>
              <button
                type="button"
                className={`detail-action-pill ${copiedLink ? 'is-copied' : ''}`}
                onClick={handleShareLink}
              >
                {copiedLink ? '✓ Tautan Disalin' : 'Bagikan Film'}
              </button>
            </div>
          </div>

          <div className="detail-hero-grid">
            <div className="detail-poster-wrap">
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={movie.title}
                  className="detail-poster"
                />
              ) : (
                <div className="poster-placeholder detail-poster-fallback">
                  No Poster Available
                </div>
              )}
            </div>

            <div className="detail-summary">
              <span className="hero-label">
                <span className="gold-dot"></span>
                MOVIE DETAIL
              </span>

              <h1>{movie.title}</h1>

              {movie.original_title &&
                movie.original_title !== movie.title && (
                  <p className="detail-original-title">
                    Judul Asli: {movie.original_title}
                  </p>
                )}

              {movie.tagline && (
                <p className="detail-tagline">&ldquo;{movie.tagline}&rdquo;</p>
              )}

              <div className="hero-meta detail-meta">
                <span className="rating">
                  ★ {ratingValue}
                  {typeof movie.vote_count === 'number' &&
                  movie.vote_count > 0
                    ? ` (${movie.vote_count.toLocaleString('id-ID')} suara)`
                    : ''}
                </span>
                <span>{releaseYear}</span>
                {runtimeLabel && <span>{runtimeLabel}</span>}
              </div>

              {hasRating && (
                <div
                  className="detail-rating-bar"
                  aria-label={`Skor penonton ${ratingPercent}%`}
                >
                  <div className="detail-rating-track">
                    <div
                      className="detail-rating-fill"
                      style={{ width: `${ratingPercent}%` }}
                    />
                  </div>
                  <span className="detail-rating-percent">
                    {ratingPercent}% Skor Penonton
                  </span>
                </div>
              )}

              {genres.length > 0 && (
                <div className="detail-genres" aria-label="Genre Film">
                  {genres.map((genre) => (
                    <span key={genre.id} className="genre-pill">
                      {genre.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="detail-synopsis-block">
                <h2>Sinopsis</h2>
                <p>
                  {movie.overview ||
                    'Sinopsis belum tersedia untuk film ini.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="main-content detail-body">
        <section
          className="detail-credits-section"
          id="credits-production"
          aria-label="Tim Kreatif dan Rumah Produksi"
        >
          <div className="section-heading detail-section-heading">
            <div>
              <span className="section-label">TIM &amp; STUDIO</span>
              <h2>Tim Kreatif &amp; Rumah Produksi</h2>
              <p>
                Sutradara, penulis skenario, produser, dan studio di balik film
                ini.
              </p>
            </div>

            <div
              className="detail-filter-tabs"
              role="tablist"
              aria-label="Filter Tim dan Studio"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                className={`detail-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                Semua
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'crew'}
                className={`detail-tab-btn ${activeTab === 'crew' ? 'active' : ''}`}
                onClick={() => setActiveTab('crew')}
              >
                Tim Kreatif
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'companies'}
                className={`detail-tab-btn ${activeTab === 'companies' ? 'active' : ''}`}
                onClick={() => setActiveTab('companies')}
              >
                Rumah Produksi
              </button>
            </div>
          </div>

          {showCrewSection && (
            <div className="detail-credits-grid">
              {creditCards.map((card) => (
                <CreditRoleCard
                  key={card.key}
                  roleLabel={card.roleLabel}
                  roleEnglish={card.roleEnglish}
                  members={card.members}
                  emptyText={card.emptyText}
                  isExpanded={Boolean(expandedRoles[card.key])}
                  onToggleExpand={() => handleToggleRole(card.key)}
                />
              ))}
            </div>
          )}

          {showCompaniesSection && (
            <div className="detail-companies-block">
              <div className="detail-subsection-header">
                <h3>Rumah Produksi</h3>
                <span className="detail-subsection-badge">
                  {`${productionCompanies.length} Studio`}
                </span>
              </div>

              {productionCompanies.length > 0 ? (
                <div className="production-companies-grid">
                  {productionCompanies.map((company) => {
                    const logoUrl = getImageUrl(company.logo_path, 'w200')
                    return (
                      <article
                        key={company.id || company.name}
                        className="company-card"
                      >
                        <div className="company-logo-box">
                          {logoUrl ? (
                            <img
                              src={logoUrl}
                              alt={company.name}
                              className="company-logo"
                              loading="lazy"
                            />
                          ) : (
                            <span
                              className="company-logo-fallback"
                              aria-hidden="true"
                            >
                              {getInitials(company.name)}
                            </span>
                          )}
                        </div>
                        <div className="company-info">
                          <h4>{company.name}</h4>
                          <span className="company-country">
                            {company.origin_country || 'Internasional'}
                          </span>
                        </div>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="detail-empty-panel">
                  <p>Informasi rumah produksi belum tersedia.</p>
                </div>
              )}
            </div>
          )}
        </section>

        <section
          className="detail-info-section"
          id="production-info"
          aria-label="Informasi Tambahan"
        >
          <div className="section-heading">
            <div>
              <span className="section-label">INFORMASI FILM</span>
              <h2>Detail Produksi</h2>
            </div>
          </div>

          <div className="detail-facts-grid">
            <div className="detail-fact-card">
              <span className="detail-fact-label">Tanggal Rilis</span>
              <strong>{formatReleaseDate(movie.release_date)}</strong>
            </div>

            <div className="detail-fact-card">
              <span className="detail-fact-label">Status</span>
              <strong>{movie.status || 'Tidak diketahui'}</strong>
            </div>

            <div className="detail-fact-card">
              <span className="detail-fact-label">Bahasa Asli</span>
              <strong>
                {movie.original_language
                  ? movie.original_language.toUpperCase()
                  : '-'}
              </strong>
            </div>

            <div className="detail-fact-card">
              <span className="detail-fact-label">Durasi</span>
              <strong>{runtimeLabel || 'Tidak tersedia'}</strong>
            </div>

            {productionCountries && (
              <div className="detail-fact-card detail-fact-wide">
                <span className="detail-fact-label">Negara Produksi</span>
                <strong>{productionCountries}</strong>
              </div>
            )}
          </div>
        </section>

        {/* Extension point untuk fitur Recommendations (FR-08 / Developer 4) */}
        <section
          className="detail-recommendations-slot"
          id="recommendations"
          data-movie-id={movie.id}
        >
          <div className="section-heading">
            <div>
              <span className="section-label">DISCOVERY</span>
              <h2>Rekomendasi Film</h2>
              <p>
                Bagian ini siap diintegrasikan dengan daftar rekomendasi film
                terkait.
              </p>
            </div>
            <a href="#/search" className="view-all">
              Cari Film Lain <span>→</span>
            </a>
          </div>
        </section>
      </main>
    </div>
  )
}

export default MovieDetail
