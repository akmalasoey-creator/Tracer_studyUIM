/**
 * SetupSheets.gs — Inisialisasi sheet dan data seed (idempotent)
 * Sumber kebenaran: blueprint_lengkap.md bagian 8
 */

/**
 * Membuat seluruh sheet yang dibutuhkan beserta header dan data seed.
 * Aman dijalankan berulang kali: sheet yang sudah ada tidak ditimpa,
 * dan hanya kode/kunci seed yang belum ada yang ditambahkan.
 */
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Pastikan seluruh sheet & header tersedia
  var skema = [
    {
      nama: SHEET_RESPONDEN,
      header: ['id', 'nim', 'nama', 'kode_prodi', 'tahun_lulus', 'email', 'hp', 'status_kerja', 'consent', 'consent_waktu', 'status', 'dibuat', 'diubah']
    },
    {
      nama: SHEET_JAWABAN,
      header: ['id_responden', 'kode_pertanyaan', 'jawaban']
    },
    {
      nama: SHEET_KUESIONER,
      header: ['kode', 'kategori', 'teks', 'tipe', 'opsi', 'wajib', 'urutan', 'kondisi', 'aktif']
    },
    {
      nama: SHEET_MASTER_PRODI,
      header: ['kode', 'nama_prodi', 'jenjang', 'aktif']
    },
    {
      nama: SHEET_PENGATURAN,
      header: ['kunci', 'nilai']
    },
    {
      nama: SHEET_ADMIN,
      header: ['email', 'nama', 'peran', 'aktif']
    },
    {
      nama: SHEET_LOG,
      header: ['waktu', 'email', 'aksi', 'detail']
    }
  ];

  skema.forEach(function(item) {
    var sheet = ss.getSheetByName(item.nama);
    if (!sheet) {
      sheet = ss.insertSheet(item.nama);
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, item.header.length).setValues([item.header]);
      sheet.setFrozenRows(1);
    }
  });

  // 2. Seed Master_Prodi (hanya 2 prodi aktif: Teknik Informatika & Sistem Informasi)
  var sheetProdi = ss.getSheetByName(SHEET_MASTER_PRODI);
  var seedProdi = [
    ['TI', 'Teknik Informatika', 'S1', true],
    ['SI', 'Sistem Informasi', 'S1', true]
  ];
  tambahSeedJikaBelumAda_(sheetProdi, 0, seedProdi);
  nonaktifkanProdiLama_(sheetProdi, ['TS', 'TE', 'TM', 'AR']);

  // 3. Seed Kuesioner (idempotent berdasarkan kolom kode, termasuk Q_MULAI_KERJA)
  var seedKuesioner = [
    ['Q_STATUS', 'status', 'Apa status Anda saat ini?', 'pilihan_tunggal', 'bekerja|wirausaha|studi|cari|belum', true, 1, '-', true],
    ['Q_INST', 'pekerjaan', 'Nama instansi tempat Anda bekerja', 'teks', '', true, 2, 'Q_STATUS=bekerja|wirausaha', true],
    ['Q_JENIS', 'pekerjaan', 'Jenis instansi', 'pilihan_tunggal', 'pemerintah|swasta|BUMN|wirausaha|lainnya', true, 3, 'Q_STATUS=bekerja|wirausaha', true],
    ['Q_BIDANG', 'pekerjaan', 'Bidang pekerjaan', 'pilihan_tunggal', 'teknologi informasi|konstruksi|manufaktur|pendidikan|jasa|lainnya', true, 4, 'Q_STATUS=bekerja|wirausaha', true],
    ['Q_POSISI', 'pekerjaan', 'Posisi atau jabatan', 'teks', '', true, 5, 'Q_STATUS=bekerja|wirausaha', true],
    ['Q_MULAI_KERJA', 'pekerjaan', 'Tahun mulai bekerja atau berwirausaha', 'angka', '', true, 6, 'Q_STATUS=bekerja|wirausaha', true],
    ['Q_GAJI', 'pekerjaan', 'Rentang pendapatan per bulan', 'pilihan_tunggal', 'di bawah 3 juta|3 sampai 5 juta|5 sampai 10 juta|di atas 10 juta|tidak ingin menjawab', true, 7, 'Q_STATUS=bekerja|wirausaha', true],
    ['Q_SESUAI', 'pekerjaan', 'Kesesuaian pekerjaan dengan bidang studi', 'skala', '', true, 8, 'Q_STATUS=bekerja|wirausaha', true],
    ['Q_LANJUT_JENJANG', 'lanjut', 'Jenjang studi lanjut', 'pilihan_tunggal', 'S2|S3|profesi|lainnya', true, 9, 'Q_STATUS=studi', true],
    ['Q_LANJUT_KAMPUS', 'lanjut', 'Nama kampus', 'teks', '', true, 10, 'Q_STATUS=studi', true],
    ['Q_KOMP', 'masukan', 'Penilaian kompetensi yang diperoleh', 'skala', '', true, 11, '-', true],
    ['Q_SARAN', 'masukan', 'Saran untuk fakultas', 'teks', '', false, 12, '-', true]
  ];
  tambahSeedJikaBelumAda_(ss.getSheetByName(SHEET_KUESIONER), 0, seedKuesioner);

  // 4. Seed Pengaturan (idempotent berdasarkan kolom kunci)
  var tahunIni = new Date().getFullYear();
  var seedPengaturan = [
    [KUNCI_PENGATURAN.PERIODE_BUKA, tahunIni + '-01-01'],
    [KUNCI_PENGATURAN.PERIODE_TUTUP, tahunIni + '-12-31'],
    [KUNCI_PENGATURAN.TRACER_AKTIF, 'TRUE'],
    [KUNCI_PENGATURAN.KONTAK_FAKULTAS, 'Fakultas Teknik Universitas Islam Madura, Jl. Pondok Pesantren Miftahul Ulum Bettet, Pamekasan']
  ];
  tambahSeedJikaBelumAda_(ss.getSheetByName(SHEET_PENGATURAN), 0, seedPengaturan);

  // 5. Seed Admin awal jika sheet Admin masih kosong (hanya header)
  var sheetAdmin = ss.getSheetByName(SHEET_ADMIN);
  if (sheetAdmin.getLastRow() <= 1) {
    var emailAktif = Session.getActiveUser().getEmail();
    if (emailAktif) {
      sheetAdmin.getRange(2, 1, 1, 4).setValues([[emailAktif, 'Super Admin', PERAN.SUPER_ADMIN, true]]);
    }
  }
}

/**
 * Helper internal: menambahkan baris seed jika key pada kolom `kolomKunci`
 * belum ada di sheet. Penulisan dilakukan secara batch (setValues).
 */
function tambahSeedJikaBelumAda_(sheet, kolomKunci, daftarSeed) {
  if (!sheet || !daftarSeed || daftarSeed.length === 0) return;

  var rows = sheet.getDataRange().getValues();
  var kunciAda = {};
  for (var i = 1; i < rows.length; i++) {
    var k = String(rows[i][kolomKunci] || '').trim();
    if (k) kunciAda[k] = true;
  }

  var barisBaru = [];
  for (var j = 0; j < daftarSeed.length; j++) {
    var keySeed = String(daftarSeed[j][kolomKunci] || '').trim();
    if (keySeed && !kunciAda[keySeed]) {
      barisBaru.push(daftarSeed[j]);
      kunciAda[keySeed] = true;
    }
  }

  if (barisBaru.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, barisBaru.length, barisBaru[0].length).setValues(barisBaru);
  }
}

/**
 * Helper internal: menonaktifkan kode prodi lama yang tidak lagi dipakai
 * tanpa menghapus baris agar integritas data lama tetap terjaga.
 */
function nonaktifkanProdiLama_(sheet, kodeNonaktif) {
  if (!sheet || sheet.getLastRow() <= 1 || !kodeNonaktif || !kodeNonaktif.length) return;

  var range = sheet.getDataRange();
  var rows = range.getValues();
  var berubah = false;

  for (var i = 1; i < rows.length; i++) {
    var kode = String(rows[i][0] || '').trim();
    if (kodeNonaktif.indexOf(kode) !== -1 && rows[i][3] !== false) {
      rows[i][3] = false;
      berubah = true;
    }
  }

  if (berubah) {
    range.setValues(rows);
  }
}

/**
 * Jalankan fungsi ini 1x dari editor Apps Script untuk memicu
 * popup izin akses Spreadsheet dan Gmail.
 */
function mintaIzin() {
  SpreadsheetApp.getActiveSpreadsheet().getName();
  GmailApp.getAliases();
  Logger.log('Izin Spreadsheet dan Gmail berhasil diberikan!');
}
