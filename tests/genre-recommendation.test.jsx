import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Genre from '../src/pages/Genre'
import {
  getGenres,
  getMoviesByGenre,
  getMovieRecommendations,
  getImageUrl,
} from '../src/services/tmdb'

vi.mock('../src/services/tmdb', () => ({
  getGenres: vi.fn(),
  getMoviesByGenre: vi.fn(),
  getMovieRecommendations: vi.fn(),
  getImageUrl: vi.fn(),
}))

const MOCK_GENRES = [
  { id: 28, name: 'Action' },
  { id: 35, name: 'Comedy' },
]

const ACTION_MOVIES = [
  {
    id: 101,
    title: 'Film Action A',
    poster_path: '/action-a.jpg',
    vote_average: 7.8,
    release_date: '2024-05-01',
    genre_ids: [28],
    overview: 'Sinopsis Film Action A.',
  },
  {
    id: 102,
    title: 'Film Action Pilihan',
    poster_path: '/action-pilihan.jpg',
    vote_average: 8.0,
    release_date: '2024-06-15',
    genre_ids: [28],
    overview: 'Sinopsis Film Action Pilihan.',
  },
]

const COMEDY_MOVIES = [
  {
    id: 201,
    title: 'Film Comedy B',
    poster_path: '/comedy-b.jpg',
    vote_average: 7.4,
    release_date: '2024-08-12',
    genre_ids: [35],
    overview: 'Sinopsis Film Comedy B.',
  },
]

const RECOMMENDATIONS_BY_MOVIE_ID = {
  101: [
    {
      id: 901,
      title: 'Rekomendasi Awal',
      poster_path: '/rek-awal.jpg',
      vote_average: 7.1,
      release_date: '2022-02-10',
    },
  ],
  102: [
    {
      id: 202,
      title: 'Film Rekomendasi A',
      poster_path: '/poster-a.jpg',
      vote_average: 8.1,
      release_date: '2023-03-10',
    },
    {
      id: 303,
      title: 'Film Rekomendasi B',
      poster_path: '/poster-b.jpg',
      vote_average: 7.6,
      release_date: '2024-01-15',
    },
  ],
  201: [
    {
      id: 404,
      title: 'Film Rekomendasi Comedy',
      poster_path: '/poster-comedy.jpg',
      vote_average: 7.5,
      release_date: '2023-11-20',
    },
  ],
}

describe('Fitur Genre & Recommendations — PilemQu', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()

    getImageUrl.mockImplementation((path, size = 'w500') =>
      path ? `https://image.tmdb.org/t/p/${size}${path}` : null,
    )

    getGenres.mockResolvedValue({ genres: MOCK_GENRES })

    getMoviesByGenre.mockImplementation((genreId) => {
      if (genreId === 28) {
        return Promise.resolve({ results: ACTION_MOVIES })
      }
      if (genreId === 35) {
        return Promise.resolve({ results: COMEDY_MOVIES })
      }
      return Promise.resolve({ results: [] })
    })

    getMovieRecommendations.mockImplementation((movieId) => {
      return Promise.resolve({
        results: RECOMMENDATIONS_BY_MOVIE_ID[movieId] || [],
      })
    })
  })

  it('TC-03 — Genre Switching Validation: memperbarui daftar film dan menghapus hasil genre sebelumnya saat berpindah genre', async () => {
    const user = userEvent.setup()
    const { container } = render(<Genre />)

    const genreSection = container.querySelector('.genre-content-section')
    expect(genreSection).not.toBeNull()

    // 1. Pastikan daftar genre berhasil dimuat dan Genre A (Action, ID 28) terpilih awal
    const actionButton = await screen.findByRole('button', { name: 'Action' })
    const comedyButton = screen.getByRole('button', { name: 'Comedy' })

    expect(actionButton).toHaveClass('active')
    expect(comedyButton).not.toHaveClass('active')

    // 2. Pastikan API dipanggil dengan ID genre 28 dan daftar film Genre A tampil
    await waitFor(() => {
      expect(getMoviesByGenre).toHaveBeenCalledWith(
        28,
        1,
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      )
    })

    expect(
      await within(genreSection).findByText('Film Action A'),
    ).toBeInTheDocument()
    expect(
      within(genreSection).getByRole('heading', { level: 3, name: /Film Genre:/i }),
    ).toHaveTextContent('Film Genre: Action')

    // 3. Simulasikan perpindahan ke Genre B (Comedy, ID 35)
    await user.click(comedyButton)

    // 4. Validator pemilihan genre & request API dengan ID genre baru (35)
    expect(comedyButton).toHaveClass('active')
    expect(actionButton).not.toHaveClass('active')

    await waitFor(() => {
      expect(getMoviesByGenre).toHaveBeenCalledWith(
        35,
        1,
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      )
    })

    // 5. Validator pembaruan daftar film & hilangnya data genre sebelumnya
    expect(
      await within(genreSection).findByText('Film Comedy B'),
    ).toBeInTheDocument()
    expect(
      within(genreSection).getByRole('heading', { level: 3, name: /Film Genre:/i }),
    ).toHaveTextContent('Film Genre: Comedy')
    expect(
      within(genreSection).queryByText('Film Action A'),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('TC-04 — Recommendation Result Rendering Validation: menampilkan judul dan poster film rekomendasi sesuai respons TMDB API', async () => {
    const user = userEvent.setup()
    const { container } = render(<Genre />)

    const genreSection = container.querySelector('.genre-content-section')
    const recsSection = container.querySelector('#recommendations')
    expect(genreSection).not.toBeNull()
    expect(recsSection).not.toBeNull()

    // 1. Pilih salah satu film dari katalog genre (ID 102: Film Action Pilihan)
    const targetMovieLink = await within(genreSection).findByRole('link', {
      name: /Film Action Pilihan/i,
    })
    await user.click(targetMovieLink)

    // 2. Validator pemanggilan API rekomendasi berdasarkan ID film utama (102)
    await waitFor(() => {
      expect(getMovieRecommendations).toHaveBeenCalledWith(
        102,
        1,
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      )
    })

    // 3. Pastikan film sumber rekomendasi diperbarui ke film yang dipilih
    expect(
      await within(recsSection).findByText('Film Rekomendasi A'),
    ).toBeInTheDocument()
    expect(
      within(recsSection).getByText('Film Action Pilihan', { selector: 'strong' }),
    ).toBeInTheDocument()

    // 4. Validator rendering daftar rekomendasi (jumlah, judul, poster, dan tanpa data asing)
    const recsGrid = recsSection.querySelector('.movie-grid')
    expect(recsGrid).not.toBeNull()

    const expectedRecommendations = RECOMMENDATIONS_BY_MOVIE_ID[102]
    const renderedCards = recsGrid.querySelectorAll('article.movie-card')
    expect(renderedCards).toHaveLength(expectedRecommendations.length)

    for (const recMovie of expectedRecommendations) {
      expect(within(recsGrid).getByText(recMovie.title)).toBeInTheDocument()
      const posterImg = within(recsGrid).getByRole('img', {
        name: recMovie.title,
      })
      expect(posterImg).toHaveAttribute(
        'src',
        `https://image.tmdb.org/t/p/w500${recMovie.poster_path}`,
      )
    }

    expect(
      within(recsGrid).queryByText('Film Action A'),
    ).not.toBeInTheDocument()
    expect(
      within(recsGrid).queryByText('Rekomendasi Awal'),
    ).not.toBeInTheDocument()
    expect(within(recsSection).queryByRole('alert')).not.toBeInTheDocument()
  })
})
