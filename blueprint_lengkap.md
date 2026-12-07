# BLUEPRINT PROYEK
## Perancangan UI/UX dan Implementasi Website Tracer Study Alumni Fakultas Teknik Universitas Islam Madura Berbasis Google Apps Script

**Versi:** 1.0
**Mata kuliah:** Interaksi Manusia dan Komputer (IMK)
**Tujuan dokumen:** menjadi sumber acuan tunggal (single source of truth) untuk perancangan, implementasi, dan pengujian sistem. Dokumen ini dibaca oleh mahasiswa dan oleh AI coding agent (Antigravity) saat membangun kode.

---

## 0. Cara Menggunakan Dokumen Ini

- Setiap bagian diberi nomor tetap. Saat meminta bantuan AI, cukup sebutkan nomornya, misalnya "implementasikan halaman P03 sesuai bagian 6.3".
- Istilah **wajib** berarti harus ada. **Sebaiknya** berarti dianjurkan. **Opsional** berarti boleh dikerjakan setelah bagian wajib selesai.
- Kode halaman (P01 sampai P16) konsisten dengan `blueprint.md` sebelumnya.

---

## 1. Ringkasan Proyek

### 1.1 Latar Belakang
Tracer study adalah survei untuk melacak keberadaan dan kondisi kerja alumni. Hasilnya dipakai untuk evaluasi kurikulum, pemenuhan standar akreditasi, dan pengembangan program studi. Pengisian yang masih manual menyulitkan pengumpulan dan pengolahan data.

### 1.2 Masalah
- Alumni sulit menyelesaikan kuesioner yang panjang, terutama di HP.
- Admin kesulitan memantau partisipasi dan menyiapkan laporan.
- Data alumni tersebar dan rawan tidak konsisten.

### 1.3 Tujuan Sistem
1. Menyediakan form tracer study yang mudah diisi di HP dan desktop.
2. Memberi admin dashboard pemantauan dan alat pengelolaan data.
3. Menyimpan data dengan aman dan konsisten di Google Sheets.
4. Mengimplementasikan sistem menggunakan Google Apps Script (GAS) tanpa server eksternal.

### 1.4 Ruang Lingkup
**Termasuk:** halaman publik untuk alumni, halaman admin, penyimpanan di Google Sheets, otentikasi admin via akun Google, laporan dasar, dan ekspor data.

**Tidak termasuk:** integrasi dengan sistem akademik kampus, notifikasi email massal, aplikasi mobile native, dan analisis statistik lanjutan.

### 1.5 Batasan
- Platform: Google Apps Script (HtmlService, SpreadsheetApp, Session, Utilities).
- Database: Google Sheets.
- Kuota GAS: waktu eksekusi maksimal sekitar 6 menit per eksekusi dan kuota harian sesuai akun.
- Tidak ada framework front-end berat (React, Vue). Front-end memakai HTML, CSS, dan JavaScript vanilla.

---

## 2. Pengguna dan Persona

| Peran | Deskripsi | Akses |
|---|---|---|
| Alumni | Lulusan Fakultas Teknik UIM | P01, P02, P03, P04, P05, P06, P16 |
| Admin | Staf pengelola tracer study | Semua halaman admin kecuali P14 dan P15 |
| Super Admin | Koordinator sistem | Semua halaman termasuk P14 dan P15 |
| Pimpinan (opsional) | Dekan atau kaprodi | Hanya P12 dalam mode baca |

### 2.1 Persona Alumni
- **Nama:** Andi Pratama
- **Usia:** 24 tahun
- **Lulusan:** Teknik Informatika, 2022
- **Pekerjaan:** karyawan swasta
- **Perangkat:** HP Android, sering mengakses internet dari HP dengan koneksi tidak stabil.
- **Kebutuhan:** mengisi cepat, tidak bingung, bisa berhenti dan melanjutkan lagi.
- **Frustrasi:** form panjang, tidak ada indikator progres, pesan error tidak jelas.

### 2.2 Persona Admin
- **Nama:** Ibu Siti Rahma
- **Peran:** staf BAA Fakultas Teknik
- **Perangkat:** laptop dengan layar 14 inci.
- **Kebutuhan:** melihat progres partisipasi per prodi, mencari data cepat, mengekspor laporan.
- **Frustrasi:** data sulit difilter, tidak ada ringkasan cepat.

---

## 3. User Journey

### 3.1 Journey Alumni (pengisian)
1. Membuka tautan tracer study dari undangan (P01).
2. Membaca informasi tujuan dan estimasi waktu.
3. Menekan "Isi Tracer Study", lalu membaca dan menyetujui persetujuan data (P02).
4. Mengisi identitas (P03 langkah 1).
5. Menjawab status kerja (P03 langkah 2), dan jawaban ini menentukan langkah berikutnya.
6. Mengisi bagian sesuai status (P03 langkah 3 atau 4).
7. Memberi masukan (P03 langkah 5).
8. Meninjau ulang jawaban dan mengirim (P03 langkah 6).
9. Melihat halaman sukses dan nomor referensi (P04).

**Skenario alternatif:** pengguna menutup browser di tengah pengisian, lalu kembali. Sistem menampilkan draft dan melanjutkan dari langkah terakhir.

### 3.2 Journey Admin
1. Membuka sistem dan login dengan akun Google (P07).
2. Melihat ringkasan di dashboard (P08).
3. Mencari alumni tertentu di data responden (P09).
4. Membuka detail untuk verifikasi (P10).
5. Membuat laporan per prodi dan mengekspor (P12).

---

## 4. Kebutuhan Fungsional

| Kode | Kebutuhan | Prioritas | Halaman |
|---|---|---|---|
| F01 | Menampilkan informasi tracer study dan periode aktif | Wajib | P01 |
| F02 | Menampilkan persetujuan data dan mencatat persetujuan | Wajib | P02 |
| F03 | Form multi-langkah dengan progress bar | Wajib | P03 |
| F04 | Logika kondisional berdasarkan status kerja | Wajib | P03 |
| F05 | Validasi input di sisi klien dan server | Wajib | P03 |
| F06 | Simpan draft dan lanjutkan pengisian | Sebaiknya | P03 |
| F07 | Mencegah NIM ganda untuk pengisian selesai | Wajib | P03 |
| F08 | Menampilkan halaman sukses dengan nomor referensi | Wajib | P04 |
| F09 | Cek status pengisian berdasarkan NIM | Opsional | P05 |
| F10 | Halaman error dan periode tutup | Wajib | P06 |
| F11 | Login admin dengan akun Google dan whitelist | Wajib | P07 |
| F12 | Dashboard statistik partisipasi | Wajib | P08 |
| F13 | Tabel data responden dengan cari, filter, paginasi | Wajib | P09 |
| F14 | Hapus responden dengan konfirmasi | Wajib | P09 |
| F15 | Detail jawaban responden | Wajib | P10 |
| F16 | Kelola pertanyaan kuesioner tanpa ubah kode | Sebaiknya | P11 |
| F17 | Laporan rekap dan ekspor | Wajib | P12 |
| F18 | Kelola master prodi dan periode pengisian | Wajib | P13 |
| F19 | Kelola akun admin dan peran | Opsional | P14 |
| F20 | Log aktivitas admin | Opsional | P15 |
| F21 | Halaman bantuan | Opsional | P16 |

---

## 5. Kebutuhan Nonfungsional

| Kode | Kategori | Kebutuhan |
|---|---|---|
| N01 | Usability | Tugas utama (mengisi form) selesai tanpa bantuan pada percobaan pertama oleh minimal 70% peserta uji |
| N02 | Usability | Skor SUS minimal 68 (rata-rata) setelah iterasi |
| N03 | Responsivitas | Layout berfungsi pada lebar 360px sampai 1440px |
| N04 | Aksesibilitas | Kontras teks minimal WCAG AA (4.5:1), target sentuh minimal 44px |
| N05 | Performa | Setiap aksi server menampilkan indikator loading dalam 0,3 detik |
| N06 | Keamanan | Semua fungsi admin memverifikasi peran di server |
| N07 | Keamanan | Data pribadi tidak tampil di halaman publik |
| N08 | Keandalan | Pengisian draft tidak hilang jika koneksi terputus sesaat |
| N09 | Privasi | Persetujuan data tercatat sebelum data pribadi disimpan |
| N10 | Maintainability | Pertanyaan kuesioner disimpan sebagai data, bukan kode |

---

## 6. Desain Halaman dan Spesifikasi

Setiap halaman dijelaskan dengan: tujuan, komponen, state, validasi, file, dan fungsi server.

### 6.1 Peta Navigasi

```
PUBLIK
P01 Beranda ──► P02 Persetujuan ──► P03 Form (6 langkah) ──► P04 Sukses
  │                                      │
  ├──► P05 Cek Status                    └──► (error) P06
  └──► P16 Bantuan

ADMIN
P07 Login ──► P08 Dashboard
                ├──► P09 Responden ──► P10 Detail
                ├──► P11 Kuesioner
                ├──► P12 Laporan
                └──► P13 Master Data
                         ├──► P14 Admin (super admin)
                         └──► P15 Log (super admin)
```

### 6.2 Routing

Routing dilakukan di `doGet(e)` dengan parameter `?page=`. Daftar route:

| Parameter page | File | Akses |
|---|---|---|
| `index` (default) | Index.html | Publik |
| `consent` | Consent.html | Publik |
| `form` | Form.html | Publik |
| `success` | Success.html | Publik |
| `status` | Status.html | Publik |
| `error` | Error.html | Publik |
| `help` | Help.html | Publik |
| `login` | Login.html | Publik |
| `admin` | Admin.html | Admin |
| `responden` | AdminResponden.html | Admin |
| `detail` | AdminDetail.html | Admin |
| `kuesioner` | AdminKuesioner.html | Admin |
| `laporan` | AdminLaporan.html | Admin |
| `master` | AdminMaster.html | Admin |
| `users` | AdminUsers.html | Super admin |
| `log` | AdminLog.html | Super admin |

Aturan routing: jika halaman admin diakses tanpa login, redirect ke `login`. Jika login berhasil tetapi peran tidak sesuai, tampilkan `error` dengan pesan akses ditolak.

### 6.3 Spesifikasi Halaman Alumni

#### P01 — Beranda
- **Tujuan:** memperkenalkan tracer study dan mengarahkan alumni mengisi.
- **Komponen:** header (logo, nama sistem, tautan Cek Status), hero (judul, deskripsi, tombol utama "Isi Tracer Study", tombol sekunder "Cek Status Pengisian"), kartu informasi (estimasi waktu, periode, keamanan data), bagian "Mengapa Penting?", footer (kontak fakultas).
- **State:** periode aktif (tombol utama aktif), periode belum dibuka (tombol nonaktif dengan keterangan), periode ditutup (diarahkan ke P06).
- **Data:** `getPengaturan()` untuk periode.
- **File:** Index.html.

#### P02 — Persetujuan Data
- **Tujuan:** persetujuan sadar sebelum data pribadi dikumpulkan (N09).
- **Komponen:** stepper (langkah 1 dari 3), kartu ringkasan tujuan, daftar data yang dikumpulkan, checkbox persetujuan, tombol "Batal" dan "Setuju dan Lanjutkan".
- **Aturan:** tombol lanjut nonaktif sampai checkbox dicentang. Persetujuan disimpan ke `sessionStorage`-alternatif berupa variabel di server saat draft dibuat, dan dikirim ulang di `simpanResponden`.
- **Validasi:** checkbox wajib.
- **File:** Consent.html, Script.html.

#### P03 — Form Tracer Study
- **Tujuan:** mengumpulkan data alumni dengan pengalaman bertahap.
- **Struktur langkah:**

| Langkah | Nama | Muncul | Isi |
|---|---|---|---|
| 1 | Identitas | Selalu | NIM, nama, prodi, tahun lulus, email, HP |
| 2 | Status Saat Ini | Selalu | Pilihan status kerja (5 opsi kartu) |
| 3 | Pekerjaan | Jika Bekerja atau Wirausaha | Instansi, jenis, bidang, posisi, pendapatan, kesesuaian |
| 4 | Pendidikan Lanjutan | Jika Melanjutkan studi | Jenjang, kampus, bidang |
| 5 | Masukan | Selalu | Penilaian kompetensi (skala 1 sampai 5), saran |
| 6 | Tinjau Ulang | Selalu | Ringkasan dan checkbox kebenaran data |

- **Logika kondisional:**
  - Status "Bekerja" atau "Wirausaha" → tampilkan langkah 3.
  - Status "Melanjutkan studi" → tampilkan langkah 4.
  - Status "Sedang mencari kerja" atau "Belum memungkinkan bekerja" → lewati langkah 3 dan 4.
  - Langkah tinjau ulang menampilkan hanya langkah yang aktif.
- **Komponen:** progress bar dengan teks "Langkah X dari Y", tombol Kembali, Lanjut, dan Simpan Sementara, kartu pilihan untuk status, dropdown prodi dan tahun.
- **Validasi klien:** wajib diisi, NIM 10 digit angka, email format valid, HP diawali 08 dengan panjang 10 sampai 13 digit, pendapatan angka tanpa huruf.
- **Validasi server:** semua aturan di atas diulang di `validasiInput()`. Jangan pernah mempercayai validasi klien saja.
- **Draft:** `simpanDraft()` dipanggil saat tombol Simpan Sementara ditekan dan otomatis setiap 60 detik jika ada perubahan. Draft ditandai status "draft".
- **Pengiriman:** `simpanResponden()` mengubah status menjadi "selesai" dan menulis jawaban ke sheet Jawaban.
- **Duplikasi:** jika NIM sudah berstatus "selesai", tampilkan pesan "Anda sudah mengisi tracer study" dan tawarkan Cek Status.
- **State:** loading saat kirim, error jaringan dengan tombol "Coba Lagi", draft dimuat ulang jika NIM sudah ada dan berstatus draft.
- **File:** Form.html, Script.html, Style.html.

#### P04 — Halaman Sukses
- **Tujuan:** kepastian data terkirim.
- **Komponen:** ikon centang, pesan terima kasih, nomor referensi dengan tombol salin, tombol "Kembali ke Beranda" dan "Unduh Ringkasan" (ringkasan teks sederhana).
- **Data:** ID responden dari `withSuccessHandler`.
- **Catatan:** halaman ini tidak punya tombol kembali ke form agar tidak terjadi pengiriman ganda.
- **File:** Success.html.

#### P05 — Cek Status Pengisian (opsional)
- **Komponen:** input NIM, tombol Cek, kartu status (Belum mengisi, Draft, Selesai).
- **Keamanan:** hanya menampilkan status dan tanggal, tidak menampilkan nama atau jawaban.
- **Data:** `cekStatus(nim)`.
- **File:** Status.html.

#### P06 — Halaman Error dan Periode
- **Varian:** periode belum dibuka (menampilkan tanggal buka), periode ditutup, kesalahan server (tombol Coba Lagi), halaman tidak ditemukan, akses ditolak.
- **Aturan:** setiap varian menjelaskan penyebab dan langkah berikutnya.
- **File:** Error.html.

#### P16 — Bantuan (opsional)
- **Komponen:** FAQ dengan accordion, panduan pengisian, kontak admin.
- **File:** Help.html.

### 6.4 Spesifikasi Halaman Admin

Semua halaman admin wajib memanggil `cekAkses(peranMinimal)` di awal setiap fungsi server.

#### P07 — Login Admin
- **Komponen:** tombol "Masuk dengan Akun Google", pesan jika akun tidak terdaftar, pesan jika akun nonaktif.
- **Logika:** `Session.getActiveUser().getEmail()` dicocokkan dengan sheet Admin yang kolom `aktif` bernilai TRUE.
- **Setelah login:** redirect ke `admin`.
- **File:** Login.html, Auth.gs.

#### P08 — Dashboard
- **Komponen:** sidebar navigasi, top bar (judul, pencarian, avatar), empat kartu statistik (total, selesai, draft, partisipasi), grafik garis pengisian 30 hari, grafik donat status kerja, daftar aktivitas terbaru (5 data).
- **Data:** `getStatistikDashboard()` mengembalikan objek:
```javascript
{
  total: 245, selesai: 180, draft: 30,
  partisipasi: 73.5,
  perHari: [{tanggal:'2026-11-01', jumlah:12}, ...],
  statusKerja: {bekerja:120, wirausaha:15, studi:20, cari:18, belum:7},
  aktivitas: [{nama, prodi, waktu}, ...]
}
```
- **Catatan:** grafik dibuat dengan Chart.js dari CDN yang diizinkan GAS, atau SVG sederhana jika CDN tidak tersedia.
- **File:** Admin.html, AdminScript.html.

#### P09 — Data Responden
- **Komponen:** toolbar (pencarian, filter prodi, tahun lulus, status kerja, tombol Ekspor), tabel (NIM, Nama, Prodi, Tahun, Status Kerja, Status Pengisian, Aksi), paginasi (20 baris per halaman), modal konfirmasi hapus.
- **Responsif:** di layar di bawah 768px, tabel berubah menjadi kartu.
- **Data:** `getResponden({cari, prodi, tahun, status, halaman})` mengembalikan `{data:[...], total, halaman}`.
- **Hapus:** `hapusResponden(id)` menghapus baris Responden dan seluruh baris Jawaban dengan `id_responden` yang sama, lalu mencatat log.
- **Empty state:** "Belum ada data responden" dengan penjelasan singkat.
- **File:** AdminResponden.html.

#### P10 — Detail Responden
- **Komponen:** breadcrumb, kartu identitas, tab (Identitas, Pekerjaan, Pendidikan Lanjutan, Masukan), panel metadata (waktu kirim, terakhir diubah), tombol Cetak.
- **Data:** `getDetailResponden(id)`.
- **Catatan:** tab yang tidak relevan dengan status kerja tetap tampil dengan keterangan "Tidak berlaku".
- **File:** AdminDetail.html.

#### P11 — Kelola Kuesioner
- **Komponen:** daftar pertanyaan per kategori (accordion), drag handle untuk urutan, badge tipe, toggle wajib dan aktif, panel edit (teks, tipe, wajib, kondisi tampil, opsi jawaban), pratinjau.
- **Aturan:** pertanyaan yang sudah punya jawaban tidak boleh dihapus, hanya dinonaktifkan. Kode pertanyaan bersifat unik dan tidak boleh diubah setelah dibuat.
- **Data:** `getKuesioner()`, `simpanPertanyaan(data)`, `ubahUrutan(daftarKode)`.
- **File:** AdminKuesioner.html.

#### P12 — Laporan dan Ekspor
- **Jenis laporan:** rekap per prodi (jumlah, persentase, status kerja), rekap per tahun lulus, rata-rata masa tunggu (selisih tahun lulus dan mulai kerja), kesesuaian pekerjaan dengan bidang studi.
- **Komponen:** kartu pilihan jenis laporan, filter periode dan prodi, pratinjau tabel dan grafik batang, tombol Ekspor (ke Sheet baru atau CSV), tampilan cetak.
- **Data:** `buatLaporan(jenis, filter)`, `eksporLaporan(jenis, filter)` yang mengembalikan URL atau data CSV.
- **Akses:** Pimpinan hanya mode baca.
- **File:** AdminLaporan.html, Laporan.gs.

#### P13 — Master Data dan Pengaturan Periode
- **Tab:** Program Studi (tabel, tambah, ubah, aktif/nonaktif), Tahun Akademik, Pengaturan Periode (tanggal buka, tanggal tutup, toggle aktifkan tracer study).
- **Validasi:** tanggal tutup harus setelah tanggal buka. Kode prodi unik.
- **Data:** `getMaster(jenis)`, `simpanMaster(jenis, data)`, `simpanPengaturan(data)`.
- **File:** AdminMaster.html.

#### P14 — Manajemen Admin (opsional)
- **Komponen:** tabel admin (email, nama, peran, status aktif), tambah admin, ubah peran, nonaktifkan.
- **Aturan:** super admin tidak bisa menonaktifkan dirinya sendiri. Minimal harus ada satu super admin aktif.
- **Data:** `getDaftarAdmin()`, `simpanAdmin(data)`.
- **File:** AdminUsers.html.

#### P15 — Log Aktivitas (opsional)
- **Komponen:** tabel log (waktu, email, aksi, detail), filter tanggal dan email.
- **Data:** `getLog(filter)`. Fungsi `catatLog(aksi, detail)` dipanggil setiap aksi tulis.
- **File:** AdminLog.html, Log.gs.

---

## 7. Desain Visual (Design Tokens)

Nilai ini wajib sama dengan yang digunakan di Figma agar hasil implementasi sesuai desain.

### 7.1 Warna

| Token | Nilai | Pemakaian |
|---|---|---|
| `--color-primary` | #1B5E4B | Tombol utama, header aktif |
| `--color-primary-light` | #E8F3EF | Latar bagian highlight |
| `--color-accent` | #C9A227 | Aksen kecil, ikon penghargaan |
| `--color-text` | #1F2937 | Teks utama |
| `--color-text-muted` | #6B7280 | Teks sekunder |
| `--color-bg` | #F9FAFB | Latar halaman |
| `--color-surface` | #FFFFFF | Kartu |
| `--color-border` | #E5E7EB | Garis pemisah |
| `--color-success` | #16A34A | Status selesai |
| `--color-warning` | #D97706 | Status draft |
| `--color-error` | #DC2626 | Pesan error |
| `--color-info` | #2563EB | Informasi |

### 7.2 Tipografi
- Font: Inter, fallback `system-ui, -apple-system, Segoe UI, Roboto, sans-serif`.
- Ukuran: teks isi 16px (mobile), 15px (desktop). Judul halaman 24px. Label 14px.
- Bobot: 400 (isi), 600 (label), 700 (judul).

### 7.3 Spasi dan Bentuk
- Grid spasi 8px: 4, 8, 16, 24, 32, 48.
- Radius: kartu 12px, input dan tombol 8px, badge 999px.
- Bayangan kartu: `0 1px 2px rgba(0,0,0,0.06)`.

### 7.4 Breakpoint
- Mobile: 0 sampai 767px
- Tablet: 768px sampai 1023px
- Desktop: 1024px ke atas

### 7.5 Komponen Dasar

| Komponen | Varian | State |
|---|---|---|
| Tombol | Primary, Secondary, Text, Danger | Normal, hover, fokus, disabled, loading |
| Input | Teks, Email, Angka, Telepon, Dropdown | Normal, fokus, error, disabled |
| Kartu pilihan | Status kerja, jenis laporan | Normal, terpilih |
| Checkbox dan radio | Standar | Normal, terpilih, error |
| Progress bar | Linear | Berjalan |
| Stepper | 3 atau 6 langkah | Aktif, selesai, belum |
| Badge | Selesai, Draft, Belum, Aktif, Nonaktif | Warna sesuai status |
| Tabel | Dengan paginasi | Kosong, memuat, berisi |
| Modal | Konfirmasi | Terbuka, tertutup |
| Toast | Sukses, error, info | Tampil 4 detik |
| Sidebar | Desktop tetap, mobile hamburger | Terbuka, tertutup |
| Empty state | Ilustrasi sederhana dan teks | Tampil saat data kosong |

### 7.6 Aksesibilitas
- Setiap input memiliki `<label>` yang terhubung dengan `for`.
- Pesan error memakai `aria-live="polite"`.
- Fokus keyboard terlihat dengan outline 2px warna primary.
- Ikon tanpa teks wajib memiliki `aria-label`.
- Informasi status tidak hanya dibedakan dengan warna, juga dengan teks atau ikon.

---

## 8. Model Data (Google Sheets)

### 8.1 Daftar Sheet

| Sheet | Fungsi |
|---|---|
| Responden | Data identitas dan status pengisian |
| Jawaban | Jawaban per pertanyaan (format panjang) |
| Kuesioner | Definisi pertanyaan |
| Master_Prodi | Daftar program studi |
| Pengaturan | Konfigurasi sistem (key-value) |
| Admin | Daftar akun admin dan peran |
| Log | Catatan aktivitas |

### 8.2 Skema Detail

**Responden**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | string (UUID) | Unik, dibuat server |
| nim | string | 10 digit, unik untuk status selesai |
| nama | string | Wajib, maks 100 karakter |
| kode_prodi | string | Harus ada di Master_Prodi |
| tahun_lulus | number | 4 digit |
| email | string | Format email valid |
| hp | string | Diawali 08, 10 sampai 13 digit |
| status_kerja | string | bekerja, wirausaha, studi, cari, belum |
| consent | boolean | Wajib TRUE saat selesai |
| consent_waktu | datetime | Waktu persetujuan |
| status | string | draft atau selesai |
| dibuat | datetime | Waktu pertama kali disimpan |
| diubah | datetime | Waktu terakhir diubah |

**Jawaban**

| Kolom | Tipe | Keterangan |
|---|---|---|
| id_responden | string | Relasi ke Responden.id |
| kode_pertanyaan | string | Relasi ke Kuesioner.kode |
| jawaban | string | Nilai jawaban (JSON untuk pilihan ganda) |

**Kuesioner**

| Kolom | Tipe | Keterangan |
|---|---|---|
| kode | string | Unik, contoh Q_STATUS |
| kategori | string | identitas, status, pekerjaan, lanjut, masukan |
| teks | string | Teks pertanyaan |
| tipe | string | teks, pilihan_tunggal, pilihan_ganda, angka, skala |
| opsi | string | Opsi dipisah dengan tanda `|` |
| wajib | boolean | |
| urutan | number | |
| kondisi | string | Contoh: `Q_STATUS=bekerja` |
| aktif | boolean | |

**Master_Prodi**: kode, nama_prodi, jenjang, aktif.

**Pengaturan**: kunci, nilai. Kunci wajib: `periode_buka`, `periode_tutup`, `tracer_aktif`, `kontak_fakultas`.

**Admin**: email, nama, peran (super_admin, admin, pengamat), aktif.

**Log**: waktu, email, aksi, detail.

### 8.3 Aturan Integritas
- Tidak ada baris Jawaban tanpa id_responden yang valid.
- Penghapusan responden menghapus juga baris Jawaban terkait.
- Setiap sheet memiliki baris header di baris pertama yang tidak boleh diubah.

### 8.4 Data Awal (Seed)

**Master_Prodi:** Teknik Informatika (S1), Teknik Sipil (S1), Teknik Elektro (S1), Teknik Mesin (S1), Arsitektur (S1).

**Kuesioner awal (contoh inti):**

| Kode | Kategori | Teks | Tipe | Kondisi |
|---|---|---|---|---|
| Q_STATUS | status | Apa status Anda saat ini? | pilihan_tunggal | - |
| Q_INST | pekerjaan | Nama instansi tempat Anda bekerja | teks | Q_STATUS=bekerja |
| Q_JENIS | pekerjaan | Jenis instansi | pilihan_tunggal | Q_STATUS=bekerja |
| Q_BIDANG | pekerjaan | Bidang pekerjaan | pilihan_tunggal | Q_STATUS=bekerja |
| Q_POSISI | pekerjaan | Posisi atau jabatan | teks | Q_STATUS=bekerja |
| Q_GAJI | pekerjaan | Rentang pendapatan per bulan | pilihan_tunggal | Q_STATUS=bekerja |
| Q_SESUAI | pekerjaan | Kesesuaian pekerjaan dengan bidang studi | skala | Q_STATUS=bekerja |
| Q_LANJUT_JENJANG | lanjut | Jenjang studi lanjut | pilihan_tunggal | Q_STATUS=studi |
| Q_LANJUT_KAMPUS | lanjut | Nama kampus | teks | Q_STATUS=studi |
| Q_KOMP | masukan | Penilaian kompetensi yang diperoleh | skala | - |
| Q_SARAN | masukan | Saran untuk fakultas | teks | - |

**Opsi Q_STATUS:** bekerja | wirausaha | studi | cari | belum
**Opsi Q_JENIS:** pemerintah | swasta | BUMN | wirausaha | lainnya
**Opsi Q_BIDANG:** teknologi informasi | konstruksi | manufaktur | pendidikan | jasa | lainnya
**Opsi Q_GAJI:** di bawah 3 juta | 3 sampai 5 juta | 5 sampai 10 juta | di atas 10 juta | tidak ingin menjawab
**Opsi Q_JENJANG:** S2 | S3 | profesi | lainnya

---

## 9. Arsitektur Sistem

### 9.1 Diagram

```
┌─────────────────────────────────────────────┐
│ Browser (HtmlService)                       │
│  Index · Form · Admin · ... (HTML/CSS/JS)   │
└──────────────────┬──────────────────────────┘
                   │ google.script.run (async)
┌──────────────────▼──────────────────────────┐
│ Google Apps Script                          │
│  Code.gs    → routing, include              │
│  Auth.gs    → cekAkses, login admin         │
│  Validasi.gs→ aturan input                  │
│  Database.gs→ baca/tulis sheet              │
│  Laporan.gs → agregasi, ekspor              │
│  Log.gs     → catatLog                      │
└──────────────────┬──────────────────────────┘
                   │ SpreadsheetApp
┌──────────────────▼──────────────────────────┐
│ Google Sheets                               │
│  Responden · Jawaban · Kuesioner · ...      │
└─────────────────────────────────────────────┘
```

### 9.2 Struktur Folder Proyek

```
tracer-study-ftuim/
├── Code.gs
├── Auth.gs
├── Validasi.gs
├── Database.gs
├── Laporan.gs
├── Log.gs
├── Konstanta.gs          → nama sheet, kode status, batas validasi
├── Index.html
├── Consent.html
├── Form.html
├── Success.html
├── Status.html
├── Error.html
├── Help.html
├── Login.html
├── Admin.html
├── AdminResponden.html
├── AdminDetail.html
├── AdminKuesioner.html
├── AdminLaporan.html
├── AdminMaster.html
├── AdminUsers.html
├── AdminLog.html
├── Style.html           → CSS global (token, komponen)
├── Script.html          → JS publik
└── AdminScript.html     → JS admin
```

### 9.3 Konvensi Penamaan
- Fungsi server: kata kerja camelCase (`simpanResponden`, `getMaster`).
- Konstanta: huruf besar dengan garis bawah (`SHEET_RESPONDEN`).
- Kelas CSS: prefix komponen (`.btn-primary`, `.card-pilihan`, `.tabel-data`).
- ID elemen: kebab-case (`#form-nim`, `#btn-lanjut`).

---

## 10. Kontrak Fungsi Server (API)

Semua fungsi dipanggil dari client lewat `google.script.run`. Setiap fungsi mengembalikan objek dengan format standar:

```javascript
// Berhasil
{ ok: true, data: ... }
// Gagal
{ ok: false, kode: 'VALIDASI' | 'AKSES' | 'DUPLIKAT' | 'SERVER', pesan: 'teks untuk pengguna' }
```

### 10.1 Publik

| Fungsi | Parameter | Mengembalikan | Keterangan |
|---|---|---|---|
| getPengaturan() | - | periode, status tracer, kontak | Untuk P01 dan P06 |
| getMasterProdi() | - | daftar prodi aktif | Untuk dropdown P03 |
| getKuesioner() | - | daftar pertanyaan aktif terurut | Untuk P03 |
| validasiInput(data) | objek jawaban | daftar error per field | Dipanggil sebelum simpan |
| simpanDraft(data) | objek jawaban | id draft | Tanpa consent wajib |
| muatDraft(nim) | nim | objek jawaban atau null | |
| simpanResponden(data) | objek jawaban lengkap | id referensi | Wajib consent TRUE |
| cekStatus(nim) | nim | status dan tanggal | Tanpa data pribadi |

### 10.2 Admin

| Fungsi | Peran minimal | Keterangan |
|---|---|---|
| cekAkses() | admin | Mengembalikan email dan peran |
| getStatistikDashboard() | admin | Lihat 6.4 P08 |
| getResponden(filter) | admin | Dengan paginasi |
| getDetailResponden(id) | admin | |
| hapusResponden(id) | admin | Dengan log |
| getKuesioner() | admin | Termasuk nonaktif |
| simpanPertanyaan(data) | admin | Validasi kode unik |
| ubahUrutan(daftarKode) | admin | |
| buatLaporan(jenis, filter) | pengamat | |
| eksporLaporan(jenis, filter) | admin | Mengembalikan URL Sheet |
| getMaster(jenis) | admin | |
| simpanMaster(jenis, data) | admin | |
| simpanPengaturan(data) | admin | Validasi tanggal |
| getDaftarAdmin() | super_admin | |
| simpanAdmin(data) | super_admin | |
| getLog(filter) | super_admin | |

### 10.3 Kode Kesalahan

| Kode | Arti | Tampilan ke pengguna |
|---|---|---|
| VALIDASI | Input tidak sesuai aturan | Pesan di dekat field |
| AKSES | Tidak punya izin | Halaman akses ditolak |
| DUPLIKAT | NIM sudah selesai | Pesan dan tawaran Cek Status |
| PERIODE | Di luar periode | Redirect P06 |
| SERVER | Error tak terduga | Toast dan tombol Coba Lagi |

---

## 11. Keamanan dan Privasi

### 11.1 Otentikasi dan Otorisasi
- Deployment web app menggunakan **Execute as: User accessing the web app** agar `Session.getActiveUser()` berfungsi.
- Akses deployment: untuk admin, gunakan "Anyone with Google account" atau batasi ke domain kampus jika tersedia.
- Setiap fungsi admin memanggil `cekAkses(peranMinimal)` di baris pertama. Pengecekan di front-end hanya untuk tampilan.
- Daftar admin dibaca dari sheet Admin dan dicek setiap pemanggilan.

### 11.2 Perlindungan Data
- Consent wajib sebelum data pribadi disimpan.
- Data pribadi tidak dikirim ke halaman publik kecuali pemilik datanya.
- Halaman Cek Status hanya menampilkan status.
- Sheet tidak dibagikan ke publik. Hanya admin yang diberi akses editor.
- Dokumen laporan ekspor tidak disimpan di folder publik.

### 11.3 Pencegahan Serangan Umum
- Semua input diperiksa ulang di server.
- Output ke HTML di-escape dengan `HtmlService` atau fungsi escape manual agar tidak terjadi XSS.
- Fungsi server tidak menerima formula Sheet dari input pengguna (cegah formula injection dengan awalan apostrof untuk teks yang diawali `=`, `+`, `-`, `@`).
- Rate sederhana: tolak lebih dari 5 pengiriman dari NIM yang sama dalam satu menit (menggunakan `CacheService`).

### 11.4 Retensi
- Draft yang tidak diselesaikan lebih dari 90 hari dapat dihapus oleh admin.
- Dokumentasikan kebijakan ini di laporan.

---

## 12. Penanganan Error dan Status

| Situasi | Perilaku sistem |
|---|---|
| Periode belum buka | P06 dengan tanggal buka |
| Periode tutup | P06 dengan informasi kontak |
| Jaringan putus saat draft | Draft tersimpan lokal sementara, dikirim ulang saat koneksi kembali |
| Server gagal | Toast error dan tombol Coba Lagi, data form tidak hilang |
| Validasi gagal | Pesan di dekat field, fokus ke field pertama yang salah |
| NIM duplikat | Pesan dan tautan Cek Status |
| Sesi admin habis | Redirect ke P07 |
| Quota GAS habis | Pesan "Layanan sedang sibuk, coba beberapa saat lagi" |

Catatan: "draft lokal sementara" dapat memakai `localStorage` karena halaman dijalankan sebagai web app GAS, tetapi pastikan diuji karena beberapa browser membatasi penyimpanan di iframe.

---

## 13. Alur Teknis Utama

### 13.1 Pengisian Form
1. `doGet` memuat Form.html dengan `page=form`.
2. Front-end memanggil `getPengaturan()` untuk cek periode.
3. Front-end memanggil `getMasterProdi()` dan `getKuesioner()`.
4. Pengguna mengisi langkah, validasi klien berjalan per langkah.
5. Setiap langkah selesai memanggil `simpanDraft()`.
6. Saat kirim: `validasiInput()` lalu `simpanResponden()`.
7. Server menulis baris Responden (status selesai) dan baris Jawaban.
8. Client menerima ID dan menampilkan P04.

### 13.2 Login Admin
1. Pengguna membuka `?page=admin`.
2. `doGet` memanggil `cekAkses()`. Jika email tidak terdaftar, redirect ke `login`.
3. Setelah login Google, halaman memanggil `cekAkses()` ulang.
4. Dashboard dimuat dengan `getStatistikDashboard()`.

### 13.3 Include Template
Gunakan `HtmlService.createTemplateFromFile` dan `<?!= include('Style'); ?>` di setiap halaman agar CSS dan JS tidak diduplikasi.

```javascript
// Code.gs
function include(nama) {
  return HtmlService.createHtmlOutputFromFile(nama).getContent();
}
```

---

## 14. Pengujian

### 14.1 Pengujian Fungsional

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| T01 | Buka beranda saat periode aktif | Tombol utama aktif |
| T02 | Buka form tanpa centang consent | Tombol lanjut nonaktif |
| T03 | Isi NIM 9 digit | Pesan error di field NIM |
| T04 | Pilih status "Bekerja" | Langkah 3 muncul, langkah 4 tidak |
| T05 | Pilih status "Melanjutkan studi" | Langkah 4 muncul, langkah 3 tidak |
| T06 | Pilih status "Belum memungkinkan bekerja" | Langkah 3 dan 4 dilewati |
| T07 | Tutup browser lalu buka lagi dengan NIM sama | Draft dimuat |
| T08 | Kirim dengan NIM yang sudah selesai | Pesan DUPLIKAT |
| T09 | Kirim dengan request dimodifikasi (tanpa consent) | Server menolak |
| T10 | Akses `?page=admin` tanpa login | Redirect ke login |
| T11 | Login dengan email tidak terdaftar | Pesan akses ditolak |
| T12 | Admin biasa membuka `?page=users` | Akses ditolak |
| T13 | Hapus responden | Baris Responden dan Jawaban terhapus, log tercatat |
| T14 | Ekspor laporan per prodi | Sheet hasil atau CSV dibuat |
| T15 | Periode tutup tanggal sebelum buka | Validasi menolak |

### 14.2 Pengujian Responsivitas
Uji pada lebar 360px, 390px, 768px, 1024px, dan 1440px. Cek tidak ada scroll horizontal dan semua tombol mudah ditekan.

### 14.3 Usability Testing
- Peserta: 3 sampai 5 alumni dan 1 sampai 2 staf admin.
- Tugas alumni: (1) isi tracer study sampai selesai, (2) cek status pengisian.
- Tugas admin: (1) login, (2) cari responden tertentu, (3) ekspor laporan prodi.
- Ukur: tingkat keberhasilan, waktu penyelesaian, jumlah bantuan yang diminta, skor SUS.
- Catat setiap temuan dan perbaikan sebagai bukti iterasi di laporan.

### 14.4 Kriteria Lulus
- Semua tes T01 sampai T15 berhasil.
- Skor SUS minimal 68 setelah iterasi.
- Tidak ada temuan kritis yang belum diperbaiki.

---

## 15. Deployment

1. Buat Google Spreadsheet baru, beri nama "Tracer Study FTUIM - Data". Salin ID dari URL.
2. Buat sheet sesuai bagian 8, termasuk baris header dan data seed.
3. Isi sheet Admin dengan email super admin.
4. Buka Apps Script dari spreadsheet (Extensions > Apps Script) dan tempel semua file.
5. Simpan `SPREADSHEET_ID` di `Konstanta.gs` atau gunakan `SpreadsheetApp.getActiveSpreadsheet()` jika script terikat sheet.
6. Deploy: Deploy > New deployment > Web app. Execute as: User accessing the web app. Who has access: sesuai bagian 11.1.
7. Salin URL deployment dan uji semua halaman publik.
8. Setiap perubahan kode memerlukan Deploy > Manage deployments > Edit > New version.

---

## 16. Panduan untuk AI Coding Agent (Antigravity)

Bagian ini ditujukan untuk agent yang membangun kode dari blueprint ini.

### 16.1 Aturan Umum
- Ikuti struktur file di bagian 9.2 dan penamaan di 9.3.
- Jangan menggunakan framework front-end seperti React atau Vue. Gunakan HTML, CSS, dan JavaScript vanilla.
- Jangan menggunakan `localStorage` kecuali untuk draft lokal yang dijelaskan di bagian 12.
- Semua fungsi server mengembalikan format `{ok, data}` atau `{ok, kode, pesan}` sesuai bagian 10.
- Setiap fungsi admin wajib memanggil `cekAkses(peranMinimal)` sebagai baris pertama.
- Gunakan design token dari bagian 7 sebagai CSS variables di `Style.html`.

### 16.2 Urutan Implementasi
1. Konstanta.gs, Code.gs (routing dan include), Database.gs (fungsi baca dan tulis sheet).
2. Style.html (token, komponen dasar).
3. Index.html dan Consent.html (P01 dan P02).
4. Validasi.gs dan Form.html dengan Script.html (P03, logika langkah, draft).
5. Success.html dan Error.html (P04 dan P06).
6. Auth.gs, Login.html (P07).
7. Admin.html, AdminScript.html, dan P08.
8. AdminResponden.html dan AdminDetail.html (P09 dan P10).
9. AdminMaster.html dan AdminKuesioner.html (P13 dan P11).
10. Laporan.gs dan AdminLaporan.html (P12).
11. Log.gs, AdminUsers.html, AdminLog.html (P14 dan P15).
12. Status.html dan Help.html (P05 dan P16).

Setelah setiap langkah, uji fungsi terkait sebelum lanjut.

### 16.3 Prompt Contoh
```
Baca blueprint_lengkap.md. Implementasikan halaman P03 Form Tracer Study sesuai bagian 6.3,
termasuk logika kondisional (bagian 6.3 tabel langkah), validasi klien dan server (bagian 6.3 dan 10),
dan draft (simpanDraft, muatDraft). Gunakan design token bagian 7.
Buat file Form.html, Script.html, dan Validasi.gs. Jangan ubah file lain.
```

---

## 17. Integrasi Figma (Opsional)

Desain Figma dapat dijadikan acuan visual. Dua cara:

1. **Dengan Figma MCP:** agent dapat membaca frame, warna, dan variabel langsung dari Figma. Hubungkan MCP Figma di Antigravity sebelum meminta agent membuat tampilan.
2. **Tanpa MCP:** ekspor setiap frame sebagai gambar PNG, lampirkan ke prompt, dan tetap gunakan design token di bagian 7 sebagai sumber utama.

Pastikan nama layer di Figma sama dengan kode halaman (misalnya `P03-Step1-Identitas`).

---

## 18. Kriteria Penerimaan (Definition of Done)

Sebuah halaman dianggap selesai jika:
- Sesuai spesifikasi di bagian 6 (komponen, state, validasi).
- Menggunakan design token bagian 7.
- Lolos pengujian fungsional terkait di bagian 14.
- Responsif pada lebar 360px dan 1024px.
- Pesan error dan loading tampil.
- Tidak ada log error di Apps Script.

Untuk tugas secara keseluruhan:
- Minimal P01, P02, P03, P04, P07, P08, P09 berfungsi penuh.
- Halaman admin tidak bisa diakses tanpa login.
- Persetujuan data tercatat sebelum data pribadi disimpan.
- Dokumentasi iterasi desain dan hasil usability testing tersedia.

---

## 19. Rencana Pengerjaan (Timeline Saran)

| Minggu | Kegiatan |
|---|---|
| 1 | Riset pengguna, persona, user journey, sketsa |
| 2 | Desain di Stitch, konversi ke Figma, prototipe |
| 3 | Kerangka GAS, Database.gs, routing, Style.html |
| 4 | Form alumni (P02 sampai P04), draft, validasi |
| 5 | Login admin dan dashboard (P07, P08) |
| 6 | Data responden, detail, master data (P09, P10, P13) |
| 7 | Kuesioner, laporan, ekspor (P11, P12) |
| 8 | Usability testing, perbaikan, SUS |
| 9 | Penulisan laporan dan dokumentasi |
| 10 | Finalisasi, demo, pengumpulan |

---

## 20. Glosarium

| Istilah | Arti |
|---|---|
| Tracer Study | Survei pelacakan lulusan |
| GAS | Google Apps Script |
| HtmlService | Layanan GAS untuk membuat halaman web |
| google.script.run | Pemanggilan fungsi server dari client |
| Consent | Persetujuan penggunaan data |
| Draft | Data yang belum dikirim final |
| SUS | System Usability Scale, skala kegunaan 10 pernyataan |
| Design Token | Nilai desain yang disimpan sebagai variabel |
| MCP | Model Context Protocol, penghubung AI dengan alat eksternal |

---

*Blueprint ini dapat diperbarui seiring perkembangan desain dan implementasi. Setiap perubahan besar sebaiknya dicatat di bagian versi.*
