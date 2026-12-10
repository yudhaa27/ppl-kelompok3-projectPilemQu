# PilemQu — Automated Testing

Folder ini digunakan untuk menyimpan seluruh kode pengujian otomatis pada project PilemQu.

## Testing Framework

- Vitest
- ESLint
- GitHub Actions

## Ketentuan Pengujian

1. Setiap developer bertanggung jawab membuat minimal dua test case.
2. Setiap test case harus memiliki tujuan dan expected result yang jelas.
3. File pengujian menggunakan ekstensi `.test.js` atau `.test.jsx`.
4. Seluruh file pengujian disimpan di dalam folder `tests`.
5. API Key tidak boleh ditulis secara langsung di dalam kode pengujian.
6. Pengujian harus dijalankan secara lokal sebelum membuat Pull Request.
7. Gunakan mock untuk unit testing yang tidak membutuhkan koneksi API secara langsung.
8. Dokumentasikan hasil pengujian sesuai hasil eksekusi aktual.

## Menjalankan Pengujian

Instalasi dependency:

`npm ci`

Menjalankan seluruh pengujian:

`npm test`

Menjalankan pengujian dalam watch mode:

`npm run test:watch`

Menjalankan pengujian pada file tertentu:

`npm test -- tests/nama-fitur.test.js`

Pemeriksaan kualitas kode:

`npm run lint`

Pemeriksaan build:

`npm run build`

## Automatic Testing

Seluruh test case akan diintegrasikan dengan GitHub Actions untuk menjalankan pengujian otomatis saat push dan Pull Request ke branch main setelah workflow CI dikonfigurasi.