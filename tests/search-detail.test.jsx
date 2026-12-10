import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MovieDetail from '../src/pages/MovieDetail'
import Search from '../src/pages/Search'
import { getMovieDetail, searchMovies } from '../src/services/tmdb'

vi.mock('../src/services/tmdb', async () => {
  const actual = await vi.importActual('../src/services/tmdb')
  return {
    ...actual,
    searchMovies: vi.fn(),
    getMovieDetail: vi.fn(),
  }
})

const MOCK_SEARCH_RESPONSE = {
  page: 1,
  total_pages: 3,
  total_results: 42,
  results: [
    {
      id: 27205,
      title: 'Inception',
      poster_path: '/inception-poster.jpg',
      release_date: '2010-07-16',
      vote_average: 8.4,
    },
    {
      id: 99999,
      title: 'Inception: Behind the Scenes',
      poster_path: null,
      release_date: '2011-01-10',
      vote_average: 0,
    },
  ],
}

const MOCK_MOVIE_DETAIL = {
  id: 27205,
  title: 'Inception',
  original_title: 'Inception: Original',
  tagline: 'Your mind is the scene of the crime.',
  overview: 'Seorang pencuri ahli memasuki alam bawah sadar targetnya melalui mimpi.',
  poster_path: '/inception-poster.jpg',
  backdrop_path: '/inception-backdrop.jpg',
  release_date: '2010-07-16',
  runtime: 148,
  vote_average: 8.4,
  vote_count: 12345,
  status: 'Released',
  original_language: 'en',
  genres: [
    { id: 28, name: 'Action' },
    { id: 878, name: 'Science Fiction' },
  ],
  production_countries: [{ iso_3166_1: 'US', name: 'United States of America' }],
}

describe('TC-01: Pengujian Fitur Movie Search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.scrollTo = vi.fn()
  })

  it('TC-01.1: menampilkan state awal dan memicu pencarian saat quick suggestion diklik', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()

    render(<Search query="" page={1} onSearch={onSearch} />)

    expect(
      screen.getByRole('heading', { name: /temukan film favoritmu/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/ketik judul film pada kolom pencarian di atas/i),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Inception' }))

    expect(onSearch).toHaveBeenCalledWith('Inception', 1)
    expect(searchMovies).not.toHaveBeenCalled()
  })

  it('TC-01.2: menampilkan pesan validasi saat form dikirim dengan input kosong tanpa memanggil API', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()

    render(<Search query="" page={1} onSearch={onSearch} />)

    const input = screen.getByRole('textbox', { name: /cari judul film/i })
    await user.type(input, '   ')
    await user.click(screen.getByRole('button', { name: /cari/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Masukkan judul film terlebih dahulu untuk memulai pencarian.',
    )
    expect(onSearch).not.toHaveBeenCalled()
    expect(searchMovies).not.toHaveBeenCalled()
  })

  it('TC-01.3: mengirim kata kunci valid lewat form pencarian', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()

    render(<Search query="" page={1} onSearch={onSearch} />)

    const input = screen.getByRole('textbox', { name: /cari judul film/i })
    await user.type(input, '  Interstellar  ')
    await user.click(screen.getByRole('button', { name: /cari/i }))

    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith('Interstellar', 1)
  })

  it('TC-01.4: menampilkan loading lalu merender daftar film hasil pencarian dan mendukung pagination', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    let resolveSearch

    searchMovies.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve
        }),
    )

    render(<Search query="Inception" page={1} onSearch={onSearch} />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'Mencari film "Inception"...',
    )
    expect(searchMovies).toHaveBeenCalledWith(
      'Inception',
      1,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )

    resolveSearch(MOCK_SEARCH_RESPONSE)

    expect(await screen.findByText('Inception')).toBeInTheDocument()
    expect(
      screen.getByText('Inception: Behind the Scenes'),
    ).toBeInTheDocument()
    expect(screen.getByText('No Poster Available')).toBeInTheDocument()

    const detailLink = screen
      .getByRole('heading', { level: 3, name: 'Inception' })
      .closest('a')
    expect(detailLink).toHaveAttribute('href', '#/movie/27205')

    const prevButton = screen.getByRole('button', { name: /sebelumnya/i })
    const nextButton = screen.getByRole('button', { name: /berikutnya/i })
    expect(prevButton).toBeDisabled()
    expect(nextButton).toBeEnabled()

    await user.click(nextButton)
    expect(onSearch).toHaveBeenCalledWith('Inception', 2)
  })

  it('TC-01.5: menampilkan empty state ketika hasil pencarian kosong dan bisa di-reset', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()

    searchMovies.mockResolvedValueOnce({
      page: 1,
      total_pages: 1,
      total_results: 0,
      results: [],
    })

    render(<Search query="FilmTidakAdaXYZ" page={1} onSearch={onSearch} />)

    expect(
      await screen.findByText(/tidak ada hasil untuk/i),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /reset pencarian/i }))
    expect(onSearch).toHaveBeenCalledWith('', 1)
  })

  it('TC-01.6: menampilkan pesan error saat API gagal dan dapat mencoba ulang (retry)', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()

    searchMovies
      .mockRejectedValueOnce(new Error('TMDB API Error: 500'))
      .mockResolvedValueOnce(MOCK_SEARCH_RESPONSE)

    render(<Search query="Inception" page={1} onSearch={onSearch} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'TMDB API Error: 500',
    )

    await user.click(screen.getByRole('button', { name: /coba lagi/i }))

    await waitFor(() => {
      expect(searchMovies).toHaveBeenCalledTimes(2)
    })
    expect(await screen.findByText('Inception')).toBeInTheDocument()
  })
})

describe('TC-02: Pengujian Fitur Movie Detail Page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('TC-02.1: menampilkan indikator loading lalu detail film lengkap beserta tombol kembali', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    let resolveDetail

    getMovieDetail.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDetail = resolve
        }),
    )

    render(<MovieDetail movieId="27205" onBack={onBack} />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'Memuat detail film...',
    )
    expect(getMovieDetail).toHaveBeenCalledWith(
      '27205',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )

    resolveDetail(MOCK_MOVIE_DETAIL)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Inception' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/judul asli: inception: original/i)).toBeInTheDocument()
    expect(
      screen.getByText(/your mind is the scene of the crime/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/★ 8\.4/)).toBeInTheDocument()
    expect(screen.getByText('Action')).toBeInTheDocument()
    expect(screen.getByText('Science Fiction')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Seorang pencuri ahli memasuki alam bawah sadar targetnya melalui mimpi.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Released')).toBeInTheDocument()
    expect(screen.getByText('EN')).toBeInTheDocument()
    expect(screen.getAllByText('2j 28m').length).toBeGreaterThan(0)
    expect(screen.getByText('United States of America')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /rekomendasi film/i }),
    ).toBeInTheDocument()

    const posterImg = screen.getByRole('img', { name: 'Inception' })
    expect(posterImg).toHaveAttribute(
      'src',
      'https://image.tmdb.org/t/p/w500/inception-poster.jpg',
    )

    await user.click(screen.getByRole('button', { name: /kembali/i }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('TC-02.2: menampilkan fallback saat poster, backdrop, sinopsis, dan durasi tidak tersedia', async () => {
    getMovieDetail.mockResolvedValueOnce({
      id: 101,
      title: 'Film Tanpa Aset',
      overview: '',
      poster_path: null,
      backdrop_path: null,
      release_date: '',
      runtime: 0,
      vote_average: 0,
      vote_count: 0,
      status: '',
      original_language: '',
      genres: [],
      production_countries: [],
    })

    render(<MovieDetail movieId="101" onBack={vi.fn()} />)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Film Tanpa Aset' }),
    ).toBeInTheDocument()
    expect(screen.getByText('No Poster Available')).toBeInTheDocument()
    expect(
      screen.getByText('Sinopsis belum tersedia untuk film ini.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Belum tersedia')).toBeInTheDocument()
    expect(screen.getByText('Tidak diketahui')).toBeInTheDocument()
    expect(screen.getByText('Tidak tersedia')).toBeInTheDocument()
  })

  it('TC-02.3: menampilkan error state saat gagal mengambil detail film dan mendukung retry', async () => {
    const user = userEvent.setup()

    getMovieDetail
      .mockRejectedValueOnce(new Error('Data film tidak ditemukan di TMDB.'))
      .mockResolvedValueOnce(MOCK_MOVIE_DETAIL)

    render(<MovieDetail movieId="999999" onBack={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Data film tidak ditemukan di TMDB.',
    )
    expect(
      screen.getByRole('link', { name: /kembali ke beranda/i }),
    ).toHaveAttribute('href', '#/')

    await user.click(screen.getByRole('button', { name: /coba lagi/i }))

    await waitFor(() => {
      expect(getMovieDetail).toHaveBeenCalledTimes(2)
    })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Inception' }),
    ).toBeInTheDocument()
  })
})
