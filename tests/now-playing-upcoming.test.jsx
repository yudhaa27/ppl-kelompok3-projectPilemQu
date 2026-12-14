import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NowPlaying from '../src/pages/NowPlaying'
import Upcoming from '../src/pages/Upcoming'
import {
  getNowPlayingMovies,
  getUpcomingMovies,
} from '../src/services/tmdb'

vi.mock('../src/services/tmdb', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    getNowPlayingMovies: vi.fn(),
    getUpcomingMovies: vi.fn(),
  }
})

function formatExpectedDate(dateString) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${dateString}T00:00:00`))
}

const mockNowPlayingPage1 = {
  page: 1,
  total_pages: 2,
  dates: {
    minimum: '2026-11-20',
    maximum: '2026-12-15',
  },
  results: [
    {
      id: 101,
      title: 'Action Horizon',
      poster_path: '/action-horizon.jpg',
      release_date: '2026-12-01',
      vote_average: 8.4,
    },
    {
      id: 102,
      title: 'Midnight Drama',
      poster_path: null,
      release_date: '',
      vote_average: 0,
    },
  ],
}

const mockNowPlayingPage2 = {
  page: 2,
  total_pages: 2,
  dates: {
    minimum: '2026-11-20',
    maximum: '2026-12-15',
  },
  results: [
    {
      id: 103,
      title: 'Second Wave',
      poster_path: '/second-wave.jpg',
      release_date: '2026-11-25',
      vote_average: 7.2,
    },
  ],
}

const mockUpcomingPage1 = {
  page: 1,
  total_pages: 3,
  dates: {
    minimum: '2026-12-15',
    maximum: '2027-01-10',
  },
  results: [
    {
      id: 201,
      title: 'Future Odyssey',
      poster_path: '/future-odyssey.jpg',
      release_date: '2026-12-25',
      vote_average: 7.8,
    },
    {
      id: 202,
      title: 'Mystery Untold',
      poster_path: null,
      release_date: '',
      vote_average: 0,
    },
  ],
}

const mockUpcomingPage2 = {
  page: 2,
  total_pages: 3,
  dates: {
    minimum: '2026-12-15',
    maximum: '2027-01-10',
  },
  results: [
    {
      id: 203,
      title: 'New Year Premiere',
      poster_path: '/new-year-premiere.jpg',
      release_date: '2027-01-05',
      vote_average: 8.1,
    },
  ],
}

describe('TC-05: Pengujian Halaman Now Playing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getNowPlayingMovies.mockReset()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('TC-05.1 - menampilkan indikator loading saat daftar film Now Playing sedang dimuat', () => {
    getNowPlayingMovies.mockReturnValue(new Promise(() => {}))

    render(<NowPlaying onSelectMovie={vi.fn()} />)

    expect(screen.getByText('IN THEATERS')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Now Playing Movies' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Memuat film yang sedang tayang...',
    )
  })

  it('TC-05.2 - mengambil dan menampilkan daftar film Now Playing beserta poster, fallback, rating, dan periode', async () => {
    getNowPlayingMovies.mockResolvedValue(mockNowPlayingPage1)

    render(<NowPlaying onSelectMovie={vi.fn()} />)

    const firstCardHeading = await screen.findByRole('heading', {
      level: 3,
      name: 'Action Horizon',
    })
    const movieGrid = within(firstCardHeading.closest('.movie-grid'))

    expect(movieGrid.getByText('Action Horizon')).toBeInTheDocument()
    expect(movieGrid.getByText('Midnight Drama')).toBeInTheDocument()
    expect(getNowPlayingMovies).toHaveBeenCalledTimes(1)
    expect(getNowPlayingMovies).toHaveBeenCalledWith(1)

    const posterImg = movieGrid.getByAltText('Action Horizon')
    expect(posterImg).toHaveAttribute(
      'src',
      'https://image.tmdb.org/t/p/w500/action-horizon.jpg',
    )
    expect(movieGrid.getByText('No Poster Available')).toBeInTheDocument()

    expect(movieGrid.getByText('2026')).toBeInTheDocument()
    expect(movieGrid.getByText('Unknown')).toBeInTheDocument()
    expect(movieGrid.getByText('8.4')).toBeInTheDocument()
    expect(movieGrid.getByText('TBA')).toBeInTheDocument()

    const expectedPeriod = `${formatExpectedDate('2026-11-20')} – ${formatExpectedDate('2026-12-15')}`
    expect(screen.getByText(`Periode: ${expectedPeriod}`)).toBeInTheDocument()
    expect(screen.getByText('Halaman 1 dari 2')).toBeInTheDocument()
  })

  it('TC-05.3 - memanggil onSelectMovie ketika kartu film Now Playing diklik', async () => {
    const user = userEvent.setup()
    const handleSelectMovie = vi.fn()
    getNowPlayingMovies.mockResolvedValue(mockNowPlayingPage1)

    render(<NowPlaying onSelectMovie={handleSelectMovie} />)

    const movieTitle = await screen.findByRole('heading', {
      level: 3,
      name: 'Action Horizon',
    })
    await user.click(movieTitle.closest('a'))

    expect(handleSelectMovie).toHaveBeenCalledTimes(1)
    expect(handleSelectMovie).toHaveBeenCalledWith(mockNowPlayingPage1.results[0])
  })

  it('TC-05.4 - mendukung navigasi pagination ke halaman berikutnya dan sebelumnya', async () => {
    const user = userEvent.setup()
    getNowPlayingMovies
      .mockResolvedValueOnce(mockNowPlayingPage1)
      .mockResolvedValueOnce(mockNowPlayingPage2)
      .mockResolvedValueOnce(mockNowPlayingPage1)

    render(<NowPlaying onSelectMovie={vi.fn()} />)

    await screen.findByRole('heading', { level: 3, name: 'Action Horizon' })

    const prevButton = screen.getByRole('button', { name: /Sebelumnya/i })
    const nextButton = screen.getByRole('button', { name: /Berikutnya/i })

    expect(prevButton).toBeDisabled()
    expect(nextButton).toBeEnabled()

    await user.click(nextButton)

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Second Wave' }),
    ).toBeInTheDocument()
    expect(getNowPlayingMovies).toHaveBeenNthCalledWith(2, 2)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(screen.getByRole('button', { name: /Sebelumnya/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Berikutnya/i })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /Sebelumnya/i }))

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Action Horizon' }),
    ).toBeInTheDocument()
    expect(getNowPlayingMovies).toHaveBeenNthCalledWith(3, 1)
  })

  it('TC-05.5 - menampilkan empty state ketika tidak ada film yang sedang tayang', async () => {
    getNowPlayingMovies.mockResolvedValue({
      page: 1,
      total_pages: 1,
      results: [],
    })

    render(<NowPlaying onSelectMovie={vi.fn()} />)

    expect(
      await screen.findByText('Belum ada film yang sedang tayang saat ini.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Pagination' }),
    ).not.toBeInTheDocument()
  })

  it('TC-05.6 - menampilkan pesan error dan dapat mencoba ulang saat request API Now Playing gagal', async () => {
    const user = userEvent.setup()
    getNowPlayingMovies
      .mockRejectedValueOnce(new Error('Gagal terhubung ke TMDB'))
      .mockResolvedValueOnce(mockNowPlayingPage1)

    render(<NowPlaying onSelectMovie={vi.fn()} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Gagal terhubung ke TMDB')

    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    await waitFor(() => {
      expect(getNowPlayingMovies).toHaveBeenCalledTimes(2)
    })
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Action Horizon' }),
    ).toBeInTheDocument()
  })

  it('TC-05.7 - mendukung filter rating, pengurutan judul, pencarian lokal, dan tautan ke Upcoming', async () => {
    const user = userEvent.setup()
    getNowPlayingMovies.mockResolvedValue({
      ...mockNowPlayingPage1,
      results: [
        {
          id: 102,
          title: 'Zebra Drama',
          poster_path: null,
          release_date: '2026-12-01',
          vote_average: 6.2,
        },
        {
          id: 101,
          title: 'Action Horizon',
          poster_path: '/action-horizon.jpg',
          release_date: '2026-12-01',
          vote_average: 8.4,
        },
        {
          id: 103,
          title: 'Alpha Cinema',
          poster_path: '/alpha.jpg',
          release_date: '2026-12-02',
          vote_average: 7.5,
        },
      ],
    })

    render(<NowPlaying onSelectMovie={vi.fn()} />)

    await screen.findByRole('heading', { level: 3, name: 'Zebra Drama' })

    await user.click(screen.getByRole('button', { name: /Rating ≥ 7\.0/i }))
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Zebra Drama' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Judul A–Z' }))
    const sortedHeadings = screen.getAllByRole('heading', { level: 3 })
    expect(sortedHeadings.map((el) => el.textContent)).toEqual([
      'Action Horizon',
      'Alpha Cinema',
    ])

    await user.type(
      screen.getByPlaceholderText('Cari judul di Now Playing...'),
      'Alpha',
    )
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Action Horizon' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Alpha Cinema' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reset Filter' }))
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)

    expect(
      screen.getByRole('link', { name: /Lihat Upcoming/i }),
    ).toHaveAttribute('href', '#/upcoming')
  })

  it('TC-05.8 - mendukung filter genre, bahasa, kombinasi multi-filter, sort Z–A, dan mode tampilan Daftar', async () => {
    const user = userEvent.setup()
    getNowPlayingMovies.mockResolvedValue({
      ...mockNowPlayingPage1,
      results: [
        {
          id: 101,
          title: 'Action Horizon',
          poster_path: '/action-horizon.jpg',
          release_date: '2026-12-01',
          vote_average: 8.4,
          popularity: 120,
          genre_ids: [28, 12],
          original_language: 'en',
          overview: 'Film aksi penuh petualangan.',
        },
        {
          id: 102,
          title: 'Drama Nusantara',
          poster_path: null,
          release_date: '2026-12-03',
          vote_average: 7.8,
          popularity: 65,
          genre_ids: [18],
          original_language: 'id',
          overview: 'Kisah drama Indonesia.',
        },
        {
          id: 103,
          title: 'Sci-Fi Pulse',
          poster_path: '/scifi.jpg',
          release_date: '2026-12-05',
          vote_average: 7.4,
          popularity: 30,
          genre_ids: [28, 878],
          original_language: 'en',
          overview: '',
        },
      ],
    })

    render(<NowPlaying onSelectMovie={vi.fn()} />)

    await screen.findByRole('heading', { level: 3, name: 'Action Horizon' })

    await user.selectOptions(screen.getByLabelText('Filter Genre'), '28')
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Drama Nusantara' }),
    ).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Urutkan Film'), 'title-desc')
    expect(
      screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent),
    ).toEqual(['Sci-Fi Pulse', 'Action Horizon'])

    await user.click(screen.getByRole('button', { name: '🔥 Populer' }))
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Sci-Fi Pulse' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Action Horizon' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Daftar/i }))
    const showcaseList = screen.getByLabelText('Daftar film mode showcase')
    expect(showcaseList).toBeInTheDocument()
    expect(
      within(showcaseList).getByText('Film aksi penuh petualangan.'),
    ).toBeInTheDocument()
  })
})

describe('TC-06: Pengujian Upcoming Movies', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUpcomingMovies.mockReset()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('TC-06.1 - menampilkan indikator loading saat daftar Upcoming Movies sedang dimuat', () => {
    getUpcomingMovies.mockReturnValue(new Promise(() => {}))

    render(<Upcoming onSelectMovie={vi.fn()} />)

    expect(screen.getByText('COMING SOON')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Upcoming Movies' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Memuat daftar film yang akan datang...',
    )
  })

  it('TC-06.2 - mengambil dan menampilkan daftar Upcoming Movies beserta tanggal rilis lengkap dan periode', async () => {
    getUpcomingMovies.mockResolvedValue(mockUpcomingPage1)

    render(<Upcoming onSelectMovie={vi.fn()} />)

    const firstCardHeading = await screen.findByRole('heading', {
      level: 3,
      name: 'Future Odyssey',
    })
    const movieGrid = within(firstCardHeading.closest('.movie-grid'))

    expect(movieGrid.getByText('Future Odyssey')).toBeInTheDocument()
    expect(movieGrid.getByText('Mystery Untold')).toBeInTheDocument()
    expect(getUpcomingMovies).toHaveBeenCalledTimes(1)
    expect(getUpcomingMovies).toHaveBeenCalledWith(1)

    const posterImg = movieGrid.getByAltText('Future Odyssey')
    expect(posterImg).toHaveAttribute(
      'src',
      'https://image.tmdb.org/t/p/w500/future-odyssey.jpg',
    )
    expect(movieGrid.getByText('No Poster Available')).toBeInTheDocument()

    expect(
      movieGrid.getByText(formatExpectedDate('2026-12-25')),
    ).toBeInTheDocument()
    expect(movieGrid.getByText('Tanggal belum tersedia')).toBeInTheDocument()
    expect(movieGrid.getByText('7.8')).toBeInTheDocument()
    expect(movieGrid.getByText('TBA')).toBeInTheDocument()

    const expectedPeriod = `${formatExpectedDate('2026-12-15')} – ${formatExpectedDate('2027-01-10')}`
    expect(screen.getByText(`Periode: ${expectedPeriod}`)).toBeInTheDocument()
    expect(screen.getByText('Halaman 1 dari 3')).toBeInTheDocument()
  })

  it('TC-06.3 - memanggil onSelectMovie ketika kartu film Upcoming diklik', async () => {
    const user = userEvent.setup()
    const handleSelectMovie = vi.fn()
    getUpcomingMovies.mockResolvedValue(mockUpcomingPage1)

    render(<Upcoming onSelectMovie={handleSelectMovie} />)

    const movieTitle = await screen.findByRole('heading', {
      level: 3,
      name: 'Future Odyssey',
    })
    await user.click(movieTitle.closest('a'))

    expect(handleSelectMovie).toHaveBeenCalledTimes(1)
    expect(handleSelectMovie).toHaveBeenCalledWith(mockUpcomingPage1.results[0])
  })

  it('TC-06.4 - mendukung navigasi pagination pada halaman Upcoming Movies', async () => {
    const user = userEvent.setup()
    getUpcomingMovies
      .mockResolvedValueOnce(mockUpcomingPage1)
      .mockResolvedValueOnce(mockUpcomingPage2)
      .mockResolvedValueOnce(mockUpcomingPage1)

    render(<Upcoming onSelectMovie={vi.fn()} />)

    await screen.findByRole('heading', { level: 3, name: 'Future Odyssey' })

    await user.click(screen.getByRole('button', { name: /Berikutnya/i }))

    expect(
      await screen.findByRole('heading', { level: 3, name: 'New Year Premiere' }),
    ).toBeInTheDocument()
    expect(getUpcomingMovies).toHaveBeenNthCalledWith(2, 2)
    expect(screen.getByText('Halaman 2 dari 3')).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(screen.getByRole('button', { name: /Sebelumnya/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Berikutnya/i })).toBeEnabled()

    await user.click(screen.getByRole('button', { name: /Sebelumnya/i }))

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Future Odyssey' }),
    ).toBeInTheDocument()
    expect(getUpcomingMovies).toHaveBeenNthCalledWith(3, 1)
  })

  it('TC-06.5 - menampilkan empty state ketika tidak ada film yang akan datang', async () => {
    getUpcomingMovies.mockResolvedValue({
      page: 1,
      total_pages: 1,
      results: [],
    })

    render(<Upcoming onSelectMovie={vi.fn()} />)

    expect(
      await screen.findByText('Belum ada film yang akan datang untuk ditampilkan.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Pagination' }),
    ).not.toBeInTheDocument()
  })

  it('TC-06.6 - menampilkan pesan error dan memulihkan data saat tombol Coba Lagi diklik', async () => {
    const user = userEvent.setup()
    getUpcomingMovies
      .mockRejectedValueOnce(new Error('Request timeout'))
      .mockResolvedValueOnce(mockUpcomingPage1)

    render(<Upcoming onSelectMovie={vi.fn()} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Request timeout')

    await user.click(screen.getByRole('button', { name: /Coba Lagi/i }))

    await waitFor(() => {
      expect(getUpcomingMovies).toHaveBeenCalledTimes(2)
    })
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Future Odyssey' }),
    ).toBeInTheDocument()
  })

  it('TC-06.7 - mendukung filter jadwal rilis pasti, pengurutan rilis terdekat, dan tautan ke Now Playing', async () => {
    const user = userEvent.setup()
    getUpcomingMovies.mockResolvedValue({
      ...mockUpcomingPage1,
      results: [
        {
          id: 201,
          title: 'Later Release',
          poster_path: '/later.jpg',
          release_date: '2027-01-10',
          vote_average: 7.0,
        },
        {
          id: 202,
          title: 'Mystery Untold',
          poster_path: null,
          release_date: '',
          vote_average: 0,
        },
        {
          id: 203,
          title: 'Soonest Release',
          poster_path: '/soonest.jpg',
          release_date: '2026-12-20',
          vote_average: 8.2,
        },
      ],
    })

    render(<Upcoming onSelectMovie={vi.fn()} />)

    await screen.findByRole('heading', { level: 3, name: 'Mystery Untold' })

    await user.click(
      screen.getByRole('button', { name: 'Jadwal Rilis Pasti' }),
    )
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Mystery Untold' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Rilis Terdekat' }))
    const sortedHeadings = screen.getAllByRole('heading', { level: 3 })
    expect(sortedHeadings.map((el) => el.textContent)).toEqual([
      'Soonest Release',
      'Later Release',
    ])

    expect(
      screen.getByRole('link', { name: /Lihat Now Playing/i }),
    ).toHaveAttribute('href', '#/now-playing')
  })

  it('TC-06.8 - mendukung kombinasi filter Upcoming, sort Rilis Terjauh, filter bahasa, dan mode tampilan Daftar', async () => {
    const user = userEvent.setup()
    getUpcomingMovies.mockResolvedValue({
      ...mockUpcomingPage1,
      results: [
        {
          id: 201,
          title: 'Early Korean Thriller',
          poster_path: '/ko.jpg',
          backdrop_path: '/ko-bg.jpg',
          release_date: '2026-12-22',
          vote_average: 7.9,
          popularity: 95,
          genre_ids: [53],
          original_language: 'ko',
          overview: 'Ketegangan dari Seoul.',
        },
        {
          id: 202,
          title: 'Late Global Sci-Fi',
          poster_path: '/en.jpg',
          backdrop_path: null,
          release_date: '2027-02-14',
          vote_average: 7.4,
          popularity: 80,
          genre_ids: [878],
          original_language: 'en',
          overview: 'Eksplorasi luar angkasa.',
        },
        {
          id: 203,
          title: 'Mid Global Drama',
          poster_path: '/en2.jpg',
          backdrop_path: '/en2-bg.jpg',
          release_date: '2027-01-18',
          vote_average: 8.1,
          popularity: 110,
          genre_ids: [18],
          original_language: 'en',
          overview: 'Drama keluarga modern.',
        },
      ],
    })

    render(<Upcoming onSelectMovie={vi.fn()} />)

    await screen.findByRole('heading', {
      level: 3,
      name: 'Early Korean Thriller',
    })

    await user.selectOptions(screen.getByLabelText('Filter Bahasa'), 'en')
    expect(
      screen.queryByRole('heading', {
        level: 3,
        name: 'Early Korean Thriller',
      }),
    ).not.toBeInTheDocument()

    await user.selectOptions(
      screen.getByLabelText('Urutkan Film'),
      'release-desc',
    )
    expect(
      screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent),
    ).toEqual(['Late Global Sci-Fi', 'Mid Global Drama'])

    await user.click(screen.getByRole('button', { name: /Punya Backdrop/i }))
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Late Global Sci-Fi' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Mid Global Drama' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Daftar/i }))
    expect(
      screen.getByLabelText('Daftar film mode showcase'),
    ).toBeInTheDocument()
    expect(screen.getByText('Drama keluarga modern.')).toBeInTheDocument()
  })
})
