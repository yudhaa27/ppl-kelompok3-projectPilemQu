# Automated Testing — PilemQu

## 1. Deskripsi

PilemQu menggunakan automated testing untuk memastikan fitur aplikasi berjalan sesuai dengan kebutuhan fungsional. Pengujian diintegrasikan dengan GitHub Actions sebagai bagian dari Continuous Integration (CI).

## 2. Testing Tools

| Tools | Versi | Fungsi |
|---|---|---|
| Vitest | 5.1.2 | Test runner |
| React Testing Library | 16.3.3 | Pengujian komponen React |
| DOM Testing Library | 10.4.2 | Pengujian elemen DOM |
| User Event | 14.6.14 | Simulasi interaksi pengguna |
| Jest DOM | 8.0.0 | Assertion elemen DOM |
| jsdom | 29.1.0 | Simulasi lingkungan browser |
| ESLint | 10.15.0 | Static code analysis |
| GitHub Actions | - | Otomatisasi pengujian |

## 3. Prerequisites

- Node.js 22.20.0 (versi environment yang digunakan project)
- npm
- Git
- TMDB API Key untuk pengujian yang membutuhkan akses API secara langsung.

## 4. Instalasi Dependency

Pastikan menggunakan source code terbaru dari branch main.

```bash
git switch main
git pull origin main
npm ci
```

Seluruh dependency testing telah disediakan dalam package.json. Developer tidak perlu menginstal library testing secara terpisah.

## 5. Struktur Folder

```text
tests/
├── README.md
├── setup.js
├── search-detail.test.jsx
├── genre-recommendation.test.jsx
└── now-playing-upcoming.test.jsx
```

File setup.js digunakan untuk menginisialisasi Jest DOM dan membersihkan komponen React setelah setiap pengujian.

Ketiga file .test.jsx merupakan file pengujian yang akan dibuat oleh masing-masing developer.

## 6. Daftar Test Case

| ID | Test Case |
|---|---|
| TC-01 | Pengujian Fitur Movie Search |
| TC-02 | Pengujian Fitur Movie Detail Page |
| TC-03 | Genre Switching Validation |
| TC-04 | Recommendation Result Rendering Validation |
| TC-05 | Pengujian Halaman Now Playing |
| TC-06 | Pengujian Upcoming Movies |

## 7. Pembagian Branch

| Branch | Test Case |
|---|---|
| test/search-detail | TC-01 dan TC-02 |
| test/genre-recommendation | TC-03 dan TC-04 |
| test/now-playing-upcoming | TC-05 dan TC-06 |

## 8. Standar Penulisan Testing

- Gunakan ekstensi .test.jsx untuk pengujian komponen React.
- Simpan seluruh file pengujian di dalam folder tests.
- Import fungsi describe, it, expect, dan vi dari Vitest sesuai kebutuhan.
- Gunakan React Testing Library untuk melakukan rendering komponen.
- Gunakan User Event untuk melakukan simulasi interaksi pengguna.
- Gunakan mock API untuk pengujian komponen yang membutuhkan data konsisten.
- Gunakan assertion yang sesuai dengan expected result.
- Cantumkan ID test case pada nama pengujian.
- Pastikan setiap test case dapat dijalankan secara independen.
- Jangan melakukan hardcode API Key.
- Jangan mengubah konfigurasi testing bersama tanpa koordinasi dengan Maintainer.

## 9. Menjalankan Testing

Menjalankan seluruh test case:

```bash
npm test
```

Menjalankan testing dalam watch mode:

```bash
npm run test:watch
```

Menjalankan file pengujian tertentu:

```bash
npm test -- tests/search-detail.test.jsx
```

```bash
npm test -- tests/genre-recommendation.test.jsx
```

```bash
npm test -- tests/now-playing-upcoming.test.jsx
```

## 10. Validasi Sebelum Pull Request

Setiap developer wajib menjalankan:

```bash
npm audit
npm run lint
npm test
npm run build
```

Pastikan tidak terdapat error pada pengujian, linting, dan proses build sebelum membuat Pull Request.

## 11. GitHub Actions

Workflow Continuous Integration dijalankan secara otomatis ketika:

- Push dilakukan ke branch main.
- Pull Request dibuat atau diperbarui dengan target branch main.
- Workflow dijalankan secara manual jika tersedia.

Tahapan workflow meliputi:

1. Checkout Repository.
2. Setup Node.js.
3. Install Dependencies.
4. Security Audit.
5. Run ESLint.
6. Run Automated Tests.
7. Build Validation.

API Key yang diperlukan pada proses pengujian disediakan melalui GitHub Actions Secrets.

## 12. Dokumentasi Hasil Pengujian

Setiap developer wajib mendokumentasikan:

- Test Case ID.
- Test Case Name.
- Test Objective.
- Preconditions.
- Test Scenario.
- Test Data.
- Expected Result.
- Actual Result.
- Status (Passed/Failed).
- Screenshot hasil pengujian.

Actual Result dan status pengujian harus berdasarkan hasil eksekusi yang sebenarnya.

## 13. Git Workflow

Developer wajib menggunakan branch masing-masing, melakukan commit sesuai perubahan, melakukan push ke repository, dan membuat Pull Request menuju branch main.

Maintainer bertanggung jawab melakukan review, memeriksa hasil GitHub Actions, dan melakukan merge setelah seluruh persyaratan terpenuhi.