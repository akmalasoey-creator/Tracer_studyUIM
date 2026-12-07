/**
 * Konstanta.gs — Nama sheet, kode status, batas validasi
 * Sumber kebenaran: blueprint_lengkap.md bagian 8 & 9
 */

// ── Nama Sheet ──────────────────────────────────────────
var SHEET_RESPONDEN   = 'Responden';
var SHEET_JAWABAN     = 'Jawaban';
var SHEET_KUESIONER   = 'Kuesioner';
var SHEET_MASTER_PRODI= 'Master_Prodi';
var SHEET_PENGATURAN  = 'Pengaturan';
var SHEET_ADMIN       = 'Admin';
var SHEET_LOG         = 'Log';

// ── Status Pengisian ────────────────────────────────────
var STATUS_DRAFT   = 'draft';
var STATUS_SELESAI = 'selesai';

// ── Status Kerja ────────────────────────────────────────
var STATUS_KERJA = {
  BEKERJA:    'bekerja',
  WIRAUSAHA:  'wirausaha',
  STUDI:      'studi',
  CARI:       'cari',
  BELUM:      'belum'
};

// ── Peran Admin ─────────────────────────────────────────
var PERAN = {
  SUPER_ADMIN: 'super_admin',
  ADMIN:       'admin',
  PENGAMAT:    'pengamat'
};

// Urutan hierarki peran (index lebih kecil = lebih tinggi)
var HIERARKI_PERAN = [PERAN.SUPER_ADMIN, PERAN.ADMIN, PERAN.PENGAMAT];

// ── Kode Kesalahan ──────────────────────────────────────
var KODE_ERROR = {
  VALIDASI: 'VALIDASI',
  AKSES:    'AKSES',
  DUPLIKAT: 'DUPLIKAT',
  PERIODE:  'PERIODE',
  SERVER:   'SERVER'
};

// ── Batas Validasi ──────────────────────────────────────
var VALIDASI = {
  NIM_PANJANG:    11,
  NAMA_MAKS:      100,
  HP_MIN:         10,
  HP_MAKS:        13,
  TAHUN_MIN:      2000,
  TAHUN_MAKS:     new Date().getFullYear(),
  PAGINASI_DEFAULT: 20,
  DRAFT_KADALUARSA_HARI: 90
};

// ── Rate Limit ──────────────────────────────────────────
var RATE_LIMIT = {
  MAKS_PER_MENIT: 5,
  DURASI_DETIK:   60
};

// ── Konfigurasi Verifikasi Email OTP ─────────────────────
var OTP_CONFIG = {
  DURASI_MENIT:       10,   // Masa berlaku kode OTP
  DURASI_SESI_RESPON: 120,  // Masa berlaku sesi responden (menit)
  DURASI_SESI_ADMIN:  360   // Masa berlaku sesi admin (menit / 6 jam)
};

// ── Kunci Pengaturan ────────────────────────────────────
var KUNCI_PENGATURAN = {
  PERIODE_BUKA:      'periode_buka',
  PERIODE_TUTUP:     'periode_tutup',
  TRACER_AKTIF:      'tracer_aktif',
  KONTAK_FAKULTAS:   'kontak_fakultas'
};
