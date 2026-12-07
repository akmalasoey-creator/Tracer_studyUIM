# Tracer Study Alumni — Fakultas Teknik Universitas Islam Madura

Sistem survei pelacakan lulusan berbasis **Google Apps Script** (GAS).
Dibangun sesuai [`blueprint_lengkap.md`](blueprint_lengkap.md) sebagai sumber kebenaran tunggal.

---

## Daftar File

### Server-side (`.gs`)

| File | Fungsi |
|------|--------|
| `Konstanta.gs` | Nama sheet, kode status, batas validasi, rate limit |
| `Code.gs` | Routing (`doGet`), `include()`, helper response & keamanan |
| `Auth.gs` | Otentikasi & otorisasi admin (`cekAkses`, `loginAdmin`) |
| `Validasi.gs` | Validasi input server-side (sumber kebenaran) |
| `Database.gs` | Semua fungsi CRUD: publik & admin |
| `SetupSheets.gs` | Inisialisasi idempotent 7 sheet + data seed (termasuk `Q_MULAI_KERJA`) |
| `Laporan.gs` | Agregasi & ekspor laporan (per prodi, tahun, masa tunggu, kesesuaian) |
| `Log.gs` | Pencatatan & pembacaan log aktivitas admin |

### Client-side (`.html`)

| File | Halaman | Kode |
|------|---------|------|
| `Style.html` | CSS global — design tokens (bagian 7) + komponen | — |
| `Script.html` | JS publik — toast, validasi klien, draft lokal, helper | — |
| `AdminScript.html` | JS admin — init, sidebar, paginasi | — |
| `Index.html` | Beranda | P01 |
| `Consent.html` | Persetujuan data | P02 |
| `Form.html` | Form multi-langkah | P03 |
| `Success.html` | Halaman sukses | P04 |
| `Status.html` | Cek status pengisian | P05 |
| `Error.html` | Error & periode | P06 |
| `Help.html` | Bantuan / FAQ | P16 |
| `Login.html` | Login admin | P07 |
| `Admin.html` | Dashboard admin | P08 |
| `AdminResponden.html` | Data responden | P09 |
| `AdminDetail.html` | Detail responden | P10 |
| `AdminKuesioner.html` | Kelola kuesioner | P11 |
| `AdminLaporan.html` | Laporan & ekspor | P12 |
| `AdminMaster.html` | Master data & pengaturan | P13 |
| `AdminUsers.html` | Manajemen admin | P14 |
| `AdminLog.html` | Log aktivitas | P15 |

---

## Cara Deploy

1. **Buat Google Spreadsheet** baru: "Tracer Study FTUIM - Data".
2. **Buat 7 sheet** sesuai bagian 8 blueprint:
   - `Responden` — header: `id | nim | nama | kode_prodi | tahun_lulus | email | hp | status_kerja | consent | consent_waktu | status | dibuat | diubah`
   - `Jawaban` — header: `id_responden | kode_pertanyaan | jawaban`
   - `Kuesioner` — header: `kode | kategori | teks | tipe | opsi | wajib | urutan | kondisi | aktif`
   - `Master_Prodi` — header: `kode | nama_prodi | jenjang | aktif`
   - `Pengaturan` — header: `kunci | nilai`
   - `Admin` — header: `email | nama | peran | aktif`
   - `Log` — header: `waktu | email | aksi | detail`
3. **Jalankan setup otomatis (idempotent)** atau isi seed manual:
   - Di Apps Script editor, pilih fungsi `setupSheets` di `SetupSheets.gs` lalu klik **Run**.
   - Fungsi ini membuat 7 sheet jika belum ada, dan hanya menambahkan kode/kunci seed yang belum ada tanpa menimpa data yang sudah masuk.
   - Seed `Master_Prodi`: hanya `TI` (Teknik Informatika, `S1`) dan `SI` (Sistem Informasi, `S1`). Jika sebelumnya sudah terisi prodi lain (`TS`, `TE`, `TM`, `AR`), `setupSheets()` otomatis menonaktifkannya.
   - Seed `Kuesioner`: 12 pertanyaan inti (termasuk `Q_MULAI_KERJA` dengan kondisi `Q_STATUS=bekerja|wirausaha`).
   - Seed `Pengaturan`: `periode_buka`, `periode_tutup`, `tracer_aktif`=TRUE, `kontak_fakultas`.
   - Seed `Admin`: pastikan email super admin terdaftar dengan peran `super_admin`, aktif=TRUE.
4. **Buka Apps Script** (Extensions → Apps Script).
5. **Tempel semua file** `.gs` dan `.html` sesuai nama.
6. **Deploy**: Deploy → New deployment → Web app.
   - Execute as: **User accessing the web app**
   - Who has access: **Anyone with Google account** (atau domain kampus)
7. **Buka URL deployment** dan uji.

---

## Keputusan Desain

| Keputusan | Alasan |
|-----------|--------|
| `buatLaporan` dan `eksporLaporan` menerima array `[jenis, filter]` atau 2 parameter `(jenis, filter)` | `google.script.run` via `panggilServer` mengirim argumen tunggal `[jenis, filter]`, server mendukung keduanya |
| Masa tunggu (`laporanMasaTunggu_`) memakai `Q_MULAI_KERJA` dan validasi ketersediaan | Jika `Q_MULAI_KERJA` belum ada di sheet `Kuesioner` atau belum ada jawaban valid, server mengembalikan pesan jelas (bukan angka `0`) |
| Kondisi multi-nilai (`Q_STATUS=bekerja|wirausaha`) didukung di P03 (`Form.html`) dan `Validasi.gs` | Pertanyaan pekerjaan berlaku untuk status `bekerja` maupun `wirausaha` secara konsisten di klien dan server |
| Validasi NIM diubah dari 10 digit ke 11 digit dan hint `SIAKAD` diubah ke `PDDIKTI` | Menyesuaikan format NIM resmi kampus (11 digit) tanpa panggilan API eksternal ke PDDIKTI |
| Pilihan prodi dibatasi menjadi `TI` (Teknik Informatika) dan `SI` (Sistem Informasi) | Menyesuaikan program studi aktif yang tersedia di fakultas |
| `localStorage` hanya digunakan sebagai cadangan draft offline | Blueprint bagian 12 mengizinkan `localStorage` untuk draft saat koneksi putus; draft utama selalu di server |
| Grafik menggunakan Chart.js CDN dengan fallback SVG sederhana | Blueprint bagian 6.4 P08 mengizinkan Chart.js dari CDN, SVG fallback jika CDN gagal |
| `cekAksesInternal_()` digunakan di `doGet` untuk routing tanpa format standar | Routing server-side perlu cek cepat sebelum render, bukan response JSON |
| `simpanMaster` dan `eksporLaporan` menerima dua argumen sebagai array | Keterbatasan `google.script.run` untuk multiple args; client mengirim `[jenis, data]` |

---

## Catatan Teknis

- **Rate limit**: Maks 5 pengiriman per NIM per menit via `CacheService` (blueprint 11.3)
- **Formula injection**: Semua input teks yang diawali `=`, `+`, `-`, `@` diberi awalan apostrof sebelum masuk Sheets
- **XSS**: Output user di-escape via `esc()` di client dan `escapeHtml()` di server
- **Kuota GAS**: Operasi batch `getValues()`/`setValues()` digunakan untuk jawaban; hindari loop per-cell
- **Draft retensi**: Draft >90 hari bisa dihapus admin (kebijakan di blueprint 11.4)
