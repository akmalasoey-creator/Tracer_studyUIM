/**
 * Database.gs — Fungsi baca/tulis sheet
 * Sumber kebenaran: blueprint_lengkap.md bagian 8, 10
 */

// ══════════════════════════════════════════════════════════
// PUBLIK
// ══════════════════════════════════════════════════════════

/**
 * Mendapatkan pengaturan sistem (periode, kontak, dll)
 */
function getPengaturan() {
  try {
    var sheet = getSheet_(SHEET_PENGATURAN);
    var rows = sheet.getDataRange().getValues();
    var pengaturan = {};
    for (var i = 1; i < rows.length; i++) {
      var val = rows[i][1];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, 'Asia/Jakarta', 'yyyy-MM-dd');
      }
      pengaturan[rows[i][0]] = val;
    }
    return resOk(pengaturan);
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat pengaturan: ' + e.message);
  }
}

/**
 * Mendapatkan daftar prodi aktif
 */
function getMasterProdi() {
  try {
    var sheet = getSheet_(SHEET_MASTER_PRODI);
    var rows = sheet.getDataRange().getValues();
    var prodi = [];
    for (var i = 1; i < rows.length; i++) {
      var aktif = rows[i][3] === true || String(rows[i][3]).toUpperCase() === 'TRUE';
      if (aktif) {
        prodi.push({ kode: rows[i][0], nama: rows[i][1], jenjang: rows[i][2] });
      }
    }
    return resOk(prodi);
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat data prodi: ' + e.message);
  }
}

/**
 * Mendapatkan daftar pertanyaan kuesioner aktif, terurut
 */
function getKuesionerPublik() {
  try {
    var sheet = getSheet_(SHEET_KUESIONER);
    var rows = sheet.getDataRange().getValues();
    var pertanyaan = [];
    // header: kode, kategori, teks, tipe, opsi, wajib, urutan, kondisi, aktif
    for (var i = 1; i < rows.length; i++) {
      var aktif = rows[i][8] === true || String(rows[i][8]).toUpperCase() === 'TRUE';
      if (aktif) {
        pertanyaan.push({
          kode: rows[i][0],
          kategori: rows[i][1],
          teks: rows[i][2],
          tipe: rows[i][3],
          opsi: rows[i][4] ? String(rows[i][4]).split('|') : [],
          wajib: rows[i][5] === true || String(rows[i][5]).toUpperCase() === 'TRUE',
          urutan: rows[i][6],
          kondisi: rows[i][7] ? String(rows[i][7]) : ''
        });
      }
    }
    pertanyaan.sort(function(a, b) { return a.urutan - b.urutan; });
    return resOk(pertanyaan);
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat kuesioner: ' + e.message);
  }
}

/**
 * Simpan draft jawaban
 */
function simpanDraft(data) {
  try {
    // Cek periode
    var periodeOk = cekPeriodeAktif_();
    if (!periodeOk.ok) return periodeOk;

    var nim = String(data.nim || '').trim();
    if (!nim) return resError(KODE_ERROR.VALIDASI, 'NIM wajib diisi untuk menyimpan draft');

    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();

    // Cari apakah sudah ada draft/selesai dengan NIM ini
    var barisIdx = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][1]) === nim) {
        if (String(rows[i][10]) === STATUS_SELESAI) {
          return resError(KODE_ERROR.DUPLIKAT, 'Anda sudah mengisi tracer study. Gunakan Cek Status untuk melihat.');
        }
        barisIdx = i;
        break;
      }
    }

    var sekarang = new Date();
    var id;

    if (barisIdx >= 0) {
      // Update draft yang sudah ada (batch kolom 3..8 + diubah kolom 13)
      id = rows[barisIdx][0];
      var baris = barisIdx + 1; // 1-indexed
      sheet.getRange(baris, 3, 1, 6).setValues([[
        escapeSheetValue(data.nama || ''),
        escapeSheetValue(data.kode_prodi || ''),
        data.tahun_lulus || '',
        escapeSheetValue(data.email || ''),
        escapeSheetValue(data.hp || ''),
        escapeSheetValue(data.status_kerja || '')
      ]]);
      sheet.getRange(baris, 13).setValue(sekarang);
    } else {
      // Buat draft baru
      id = Utilities.getUuid();
      sheet.appendRow([
        id,
        escapeSheetValue(nim),
        escapeSheetValue(data.nama || ''),
        escapeSheetValue(data.kode_prodi || ''),
        data.tahun_lulus || '',
        escapeSheetValue(data.email || ''),
        escapeSheetValue(data.hp || ''),
        escapeSheetValue(data.status_kerja || ''),
        false, // consent
        '',    // consent_waktu
        STATUS_DRAFT,
        sekarang,
        sekarang
      ]);
    }

    // Simpan jawaban ke sheet Jawaban
    if (data.jawaban) {
      simpanJawaban_(id, data.jawaban);
    }

    return resOk({ id: id });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal menyimpan draft: ' + e.message);
  }
}

/**
 * Muat draft berdasarkan NIM
 */
function muatDraft(nim) {
  try {
    nim = String(nim || '').trim();
    if (!nim) return resOk(null);

    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();

    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][1]) === nim) {
        if (String(rows[i][10]) === STATUS_SELESAI) {
          return resError(KODE_ERROR.DUPLIKAT, 'Anda sudah mengisi tracer study.');
        }
        if (String(rows[i][10]) === STATUS_DRAFT) {
          var id = rows[i][0];
          var jawaban = muatJawaban_(id);
          return resOk({
            id: id,
            nim: rows[i][1],
            nama: rows[i][2],
            kode_prodi: rows[i][3],
            tahun_lulus: rows[i][4],
            email: rows[i][5],
            hp: rows[i][6],
            status_kerja: rows[i][7],
            jawaban: jawaban
          });
        }
      }
    }
    return resOk(null);
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat draft: ' + e.message);
  }
}

/**
 * Simpan responden final (selesai)
 */
function simpanResponden(data) {
  try {
    // Rate limit
    var rateLimited = cekRateLimit_(data.nim);
    if (rateLimited) return rateLimited;

    // Cek periode
    var periodeOk = cekPeriodeAktif_();
    if (!periodeOk.ok) return periodeOk;

    // Validasi server
    data._final = true;
    var validasi = validasiInput(data);
    if (!validasi.ok) return validasi;

    // Consent wajib
    if (!data.consent) {
      return resError(KODE_ERROR.VALIDASI, 'Persetujuan data wajib diberikan sebelum mengirim.');
    }

    var emailBaru = String(data.email || '').toLowerCase().trim();

    // Verifikasi token sesi email jika ada
    if (data.token_sesi) {
      try {
        var emailTerverif = CacheService.getScriptCache().get('token_resp_' + data.token_sesi);
        if (emailTerverif && emailTerverif !== emailBaru) {
          return resError(KODE_ERROR.VALIDASI, 'Email tidak sesuai dengan sesi verifikasi OTP.');
        }
      } catch (errToken) {}
    }

    var nim = String(data.nim).trim();
    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();
    var sekarang = new Date();

    // Cek duplikat NIM selesai DAN duplikat email selesai
    var barisIdx = -1;
    for (var i = 1; i < rows.length; i++) {
      var rowNim   = String(rows[i][1]);
      var rowEmail = String(rows[i][5]).toLowerCase().trim();
      var rowStatus = String(rows[i][10]);

      // Duplikat NIM selesai
      if (rowNim === nim && rowStatus === STATUS_SELESAI) {
        return resError(KODE_ERROR.DUPLIKAT, 'NIM ini sudah mengisi tracer study.');
      }
      // Duplikat email selesai (email lain bisa mengisi dengan NIM berbeda → ditolak)
      if (rowEmail && emailBaru && rowEmail === emailBaru && rowStatus === STATUS_SELESAI) {
        return resError(KODE_ERROR.DUPLIKAT, 'Email ini sudah pernah digunakan untuk mengisi dan menyelesaikan tracer study.');
      }
      // Catat posisi draft NIM ini
      if (rowNim === nim && rowStatus === STATUS_DRAFT && barisIdx < 0) {
        barisIdx = i;
      }
    }

    var id;
    if (barisIdx >= 0) {
      // Update dari draft ke selesai (batch kolom 3..13; pertahankan dibuat di kolom 12)
      id = rows[barisIdx][0];
      var baris = barisIdx + 1;
      sheet.getRange(baris, 3, 1, 11).setValues([[
        escapeSheetValue(data.nama),
        escapeSheetValue(data.kode_prodi),
        data.tahun_lulus,
        escapeSheetValue(data.email),
        escapeSheetValue(data.hp),
        escapeSheetValue(data.status_kerja),
        true,
        sekarang,
        STATUS_SELESAI,
        rows[barisIdx][11] || sekarang,
        sekarang
      ]]);
    } else {
      // Baru langsung selesai
      id = Utilities.getUuid();
      sheet.appendRow([
        id,
        escapeSheetValue(nim),
        escapeSheetValue(data.nama),
        escapeSheetValue(data.kode_prodi),
        data.tahun_lulus,
        escapeSheetValue(data.email),
        escapeSheetValue(data.hp),
        escapeSheetValue(data.status_kerja),
        true,
        sekarang,
        STATUS_SELESAI,
        sekarang,
        sekarang
      ]);
    }

    // Simpan jawaban
    if (data.jawaban) {
      simpanJawaban_(id, data.jawaban);
    }

    return resOk({ id: id });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal menyimpan data: ' + e.message);
  }
}

/**
 * Cek status pengisian berdasarkan NIM
 */
function cekStatus(nim) {
  try {
    nim = String(nim || '').trim();
    var nimRegex = new RegExp('^\\d{' + VALIDASI.NIM_PANJANG + '}$');
    if (!nim || !nimRegex.test(nim)) {
      return resError(KODE_ERROR.VALIDASI, 'NIM harus ' + VALIDASI.NIM_PANJANG + ' digit angka.');
    }

    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();

    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][1]) === nim) {
        // Hanya tampilkan status dan tanggal, bukan data pribadi
        return resOk({
          status: rows[i][10],
          tanggal: rows[i][12] ? Utilities.formatDate(new Date(rows[i][12]), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') : '-'
        });
      }
    }
    return resOk({ status: 'belum', tanggal: '-' });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memeriksa status: ' + e.message);
  }
}

// ══════════════════════════════════════════════════════════
// ADMIN
// ══════════════════════════════════════════════════════════

/**
 * Statistik dashboard (P08)
 */
function getStatistikDashboard() {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();

    var total = 0, selesai = 0, draft = 0;
    var statusKerja = { bekerja: 0, wirausaha: 0, studi: 0, cari: 0, belum: 0 };
    var perHari = {};
    var aktivitas = [];

    for (var i = 1; i < rows.length; i++) {
      total++;
      var st = String(rows[i][10]);
      if (st === STATUS_SELESAI) {
        selesai++;
        var sk = String(rows[i][7]);
        if (statusKerja.hasOwnProperty(sk)) statusKerja[sk]++;

        // Data per hari (30 hari terakhir)
        var tgl = rows[i][12] ? new Date(rows[i][12]) : null;
        if (tgl) {
          var tglStr = Utilities.formatDate(tgl, 'Asia/Jakarta', 'yyyy-MM-dd');
          perHari[tglStr] = (perHari[tglStr] || 0) + 1;
        }

        // Aktivitas terbaru
        aktivitas.push({
          nama: rows[i][2],
          prodi: rows[i][3],
          waktu: tgl ? Utilities.formatDate(tgl, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') : '-',
          _ts: tgl ? tgl.getTime() : 0
        });
      } else {
        draft++;
      }
    }

    // Urutkan aktivitas terbaru berdasarkan timestamp, ambil 5
    aktivitas.sort(function(a, b) { return b._ts - a._ts; });
    aktivitas = aktivitas.slice(0, 5).map(function(a) {
      return { nama: a.nama, prodi: a.prodi, waktu: a.waktu };
    });

    // Konversi perHari ke array, filter 30 hari terakhir
    var sekarang = new Date();
    var batas = new Date(sekarang.getTime() - 30 * 24 * 60 * 60 * 1000);
    var perHariArr = [];
    for (var key in perHari) {
      if (new Date(key) >= batas) {
        perHariArr.push({ tanggal: key, jumlah: perHari[key] });
      }
    }
    perHariArr.sort(function(a, b) { return a.tanggal > b.tanggal ? 1 : -1; });

    var partisipasi = total > 0 ? Math.round((selesai / total) * 1000) / 10 : 0;

    return resOk({
      total: total,
      selesai: selesai,
      draft: draft,
      partisipasi: partisipasi,
      perHari: perHariArr,
      statusKerja: statusKerja,
      aktivitas: aktivitas
    });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat statistik: ' + e.message);
  }
}

/**
 * Daftar responden dengan filter dan paginasi (P09)
 */
function getResponden(filter) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    filter = filter || {};
    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();
    var hasil = [];

    for (var i = 1; i < rows.length; i++) {
      var r = {
        id: rows[i][0], nim: rows[i][1], nama: rows[i][2],
        kode_prodi: rows[i][3], tahun_lulus: rows[i][4],
        status_kerja: rows[i][7], status: rows[i][10],
        diubah: rows[i][12] ? Utilities.formatDate(new Date(rows[i][12]), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') : '-'
      };

      // Filter pencarian
      if (filter.cari) {
        var q = filter.cari.toLowerCase();
        if (String(r.nim).toLowerCase().indexOf(q) === -1 &&
            String(r.nama).toLowerCase().indexOf(q) === -1) continue;
      }
      if (filter.prodi && r.kode_prodi !== filter.prodi) continue;
      if (filter.tahun && String(r.tahun_lulus) !== String(filter.tahun)) continue;
      if (filter.status && r.status !== filter.status) continue;

      hasil.push(r);
    }

    // Paginasi
    var halaman = parseInt(filter.halaman, 10) || 1;
    var perHal = VALIDASI.PAGINASI_DEFAULT;
    var totalData = hasil.length;
    var mulai = (halaman - 1) * perHal;
    var dataPaginated = hasil.slice(mulai, mulai + perHal);

    return resOk({
      data: dataPaginated,
      total: totalData,
      halaman: halaman,
      totalHalaman: Math.ceil(totalData / perHal)
    });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat data responden: ' + e.message);
  }
}

/**
 * Detail responden (P10)
 */
function getDetailResponden(id) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();

    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) {
        var jawaban = muatJawaban_(id);
        return resOk({
          id: rows[i][0], nim: rows[i][1], nama: rows[i][2],
          kode_prodi: rows[i][3], tahun_lulus: rows[i][4],
          email: rows[i][5], hp: rows[i][6],
          status_kerja: rows[i][7],
          consent: rows[i][8],
          consent_waktu: rows[i][9] instanceof Date ? Utilities.formatDate(rows[i][9], 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') : (rows[i][9] || '-'),
          status: rows[i][10],
          dibuat: rows[i][11] ? Utilities.formatDate(new Date(rows[i][11]), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') : '-',
          diubah: rows[i][12] ? Utilities.formatDate(new Date(rows[i][12]), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') : '-',
          jawaban: jawaban
        });
      }
    }
    return resError(KODE_ERROR.SERVER, 'Responden tidak ditemukan.');
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat detail: ' + e.message);
  }
}

/**
 * Hapus responden dan jawaban terkait (P09)
 */
function hapusResponden(id) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    // Hapus dari Responden
    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();
    var namaResponden = '';

    for (var i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0]) === String(id)) {
        namaResponden = rows[i][2];
        sheet.deleteRow(i + 1);
        break;
      }
    }

    // Hapus jawaban terkait
    var sheetJawaban = getSheet_(SHEET_JAWABAN);
    var rowsJ = sheetJawaban.getDataRange().getValues();
    for (var j = rowsJ.length - 1; j >= 1; j--) {
      if (String(rowsJ[j][0]) === String(id)) {
        sheetJawaban.deleteRow(j + 1);
      }
    }

    catatLog('hapus_responden', 'Menghapus responden: ' + namaResponden + ' (ID: ' + id + ')');
    return resOk({ dihapus: true });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal menghapus: ' + e.message);
  }
}

/**
 * Kelola kuesioner — mendapatkan semua pertanyaan termasuk nonaktif (admin)
 */
function getKuesioner() {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    var sheet = getSheet_(SHEET_KUESIONER);
    var rows = sheet.getDataRange().getValues();
    var pertanyaan = [];
    for (var i = 1; i < rows.length; i++) {
      pertanyaan.push({
        kode: rows[i][0],
        kategori: rows[i][1],
        teks: rows[i][2],
        tipe: rows[i][3],
        opsi: rows[i][4] ? String(rows[i][4]).split('|') : [],
        wajib: rows[i][5] === true || String(rows[i][5]).toUpperCase() === 'TRUE',
        urutan: rows[i][6],
        kondisi: rows[i][7] ? String(rows[i][7]) : '',
        aktif: rows[i][8] === true || String(rows[i][8]).toUpperCase() === 'TRUE'
      });
    }
    pertanyaan.sort(function(a, b) { return a.urutan - b.urutan; });
    return resOk(pertanyaan);
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat kuesioner: ' + e.message);
  }
}

/**
 * Simpan/ubah pertanyaan kuesioner
 */
function simpanPertanyaan(data) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    if (!data.kode || !data.teks || !data.tipe || !data.kategori) {
      return resError(KODE_ERROR.VALIDASI, 'Kode, teks, tipe, dan kategori wajib diisi.');
    }

    var sheet = getSheet_(SHEET_KUESIONER);
    var rows = sheet.getDataRange().getValues();

    // Cari apakah kode sudah ada
    var barisIdx = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.kode)) {
        barisIdx = i;
        break;
      }
    }

    var opsiStr = Array.isArray(data.opsi) ? data.opsi.join('|') : (data.opsi || '');

    if (barisIdx >= 0) {
      // Update — kode tidak bisa diubah
      var baris = barisIdx + 1;
      sheet.getRange(baris, 2).setValue(escapeSheetValue(data.kategori));
      sheet.getRange(baris, 3).setValue(escapeSheetValue(data.teks));
      sheet.getRange(baris, 4).setValue(data.tipe);
      sheet.getRange(baris, 5).setValue(escapeSheetValue(opsiStr));
      sheet.getRange(baris, 6).setValue(data.wajib === true);
      sheet.getRange(baris, 7).setValue(data.urutan || 0);
      sheet.getRange(baris, 8).setValue(escapeSheetValue(data.kondisi || ''));
      sheet.getRange(baris, 9).setValue(data.aktif !== false);
    } else {
      // Tambah baru
      sheet.appendRow([
        escapeSheetValue(data.kode),
        escapeSheetValue(data.kategori),
        escapeSheetValue(data.teks),
        data.tipe,
        escapeSheetValue(opsiStr),
        data.wajib === true,
        data.urutan || 0,
        escapeSheetValue(data.kondisi || ''),
        data.aktif !== false
      ]);
    }

    catatLog('simpan_pertanyaan', 'Menyimpan pertanyaan: ' + data.kode);
    return resOk({ kode: data.kode });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal menyimpan pertanyaan: ' + e.message);
  }
}

/**
 * Ubah urutan pertanyaan
 */
function ubahUrutan(daftarKode) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    var sheet = getSheet_(SHEET_KUESIONER);
    var rows = sheet.getDataRange().getValues();

    for (var i = 1; i < rows.length; i++) {
      var kode = String(rows[i][0]);
      var idx = daftarKode.indexOf(kode);
      if (idx >= 0) {
        sheet.getRange(i + 1, 7).setValue(idx + 1);
      }
    }
    return resOk({ diubah: true });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal mengubah urutan: ' + e.message);
  }
}

/**
 * Master data (prodi, tahun akademik, dll)
 */
function getMaster(jenis) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    if (jenis === 'prodi') {
      var sheet = getSheet_(SHEET_MASTER_PRODI);
      var rows = sheet.getDataRange().getValues();
      var data = [];
      for (var i = 1; i < rows.length; i++) {
        data.push({ kode: rows[i][0], nama: rows[i][1], jenjang: rows[i][2],
                     aktif: rows[i][3] === true || String(rows[i][3]).toUpperCase() === 'TRUE' });
      }
      return resOk(data);
    }
    if (jenis === 'pengaturan') {
      return getPengaturan();
    }
    return resError(KODE_ERROR.VALIDASI, 'Jenis master tidak dikenali.');
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat master data: ' + e.message);
  }
}

/**
 * Simpan master data (prodi)
 */
function simpanMaster(jenis, data) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  if (Array.isArray(jenis)) {
    data = jenis[1];
    jenis = jenis[0];
  }

  try {
    if (jenis === 'prodi') {
      if (!data.kode || !data.nama) {
        return resError(KODE_ERROR.VALIDASI, 'Kode dan nama prodi wajib diisi.');
      }
      var sheet = getSheet_(SHEET_MASTER_PRODI);
      var rows = sheet.getDataRange().getValues();

      var barisIdx = -1;
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(data.kode)) {
          barisIdx = i;
          break;
        }
      }

      if (barisIdx >= 0) {
        var baris = barisIdx + 1;
        sheet.getRange(baris, 2).setValue(escapeSheetValue(data.nama));
        sheet.getRange(baris, 3).setValue(escapeSheetValue(data.jenjang || 'S1'));
        sheet.getRange(baris, 4).setValue(data.aktif !== false);
      } else {
        sheet.appendRow([
          escapeSheetValue(data.kode),
          escapeSheetValue(data.nama),
          escapeSheetValue(data.jenjang || 'S1'),
          data.aktif !== false
        ]);
      }
      catatLog('simpan_prodi', 'Menyimpan prodi: ' + data.kode + ' - ' + data.nama);
      return resOk({ kode: data.kode });
    }
    return resError(KODE_ERROR.VALIDASI, 'Jenis master tidak dikenali.');
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal menyimpan master data: ' + e.message);
  }
}

/**
 * Simpan pengaturan periode
 */
function simpanPengaturan(data) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  try {
    var errPeriode = validasiPengaturan_(data);
    if (errPeriode) return resError(KODE_ERROR.VALIDASI, errPeriode.periode_tutup || 'Pengaturan periode tidak valid.');

    var sheet = getSheet_(SHEET_PENGATURAN);
    var rows = sheet.getDataRange().getValues();

    var kunciMap = {};
    for (var i = 1; i < rows.length; i++) {
      kunciMap[rows[i][0]] = i + 1; // baris 1-indexed
    }

    for (var kunci in data) {
      if (data.hasOwnProperty(kunci)) {
        var val = escapeSheetValue(data[kunci]);
        if (kunciMap[kunci]) {
          sheet.getRange(kunciMap[kunci], 2).setValue(val);
        } else {
          sheet.appendRow([kunci, val]);
        }
      }
    }
    catatLog('simpan_pengaturan', 'Memperbarui pengaturan');
    return resOk({ disimpan: true });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal menyimpan pengaturan: ' + e.message);
  }
}

/**
 * Admin management (P14)
 */
function getDaftarAdmin() {
  var akses = cekAkses(PERAN.SUPER_ADMIN);
  if (!akses.ok) return akses;

  try {
    var sheet = getSheet_(SHEET_ADMIN);
    var rows = sheet.getDataRange().getValues();
    var data = [];
    for (var i = 1; i < rows.length; i++) {
      data.push({
        email: rows[i][0], nama: rows[i][1], peran: rows[i][2],
        aktif: rows[i][3] === true || String(rows[i][3]).toUpperCase() === 'TRUE'
      });
    }
    return resOk(data);
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat daftar admin: ' + e.message);
  }
}

function simpanAdmin(data) {
  var akses = cekAkses(PERAN.SUPER_ADMIN);
  if (!akses.ok) return akses;

  try {
    if (!data.email || !data.nama || !data.peran) {
      return resError(KODE_ERROR.VALIDASI, 'Email, nama, dan peran wajib diisi.');
    }

    var sheet = getSheet_(SHEET_ADMIN);
    var rows = sheet.getDataRange().getValues();
    var emailUser = Session.getActiveUser().getEmail().toLowerCase();

    // Cari apakah sudah ada
    var barisIdx = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).toLowerCase() === String(data.email).toLowerCase()) {
        barisIdx = i;
        break;
      }
    }

    // Cegah super admin menonaktifkan dirinya sendiri
    if (barisIdx >= 0 && String(data.email).toLowerCase() === emailUser && data.aktif === false) {
      return resError(KODE_ERROR.VALIDASI, 'Anda tidak dapat menonaktifkan akun Anda sendiri.');
    }

    // Pastikan minimal satu super admin aktif
    if (barisIdx >= 0 && String(rows[barisIdx][2]) === PERAN.SUPER_ADMIN &&
        (data.peran !== PERAN.SUPER_ADMIN || data.aktif === false)) {
      var superAdminAktif = 0;
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][2]) === PERAN.SUPER_ADMIN &&
            (rows[i][3] === true || String(rows[i][3]).toUpperCase() === 'TRUE') &&
            i !== barisIdx) {
          superAdminAktif++;
        }
      }
      if (superAdminAktif === 0) {
        return resError(KODE_ERROR.VALIDASI, 'Minimal harus ada satu super admin aktif.');
      }
    }

    if (barisIdx >= 0) {
      var baris = barisIdx + 1;
      sheet.getRange(baris, 2).setValue(escapeSheetValue(data.nama));
      sheet.getRange(baris, 3).setValue(data.peran);
      sheet.getRange(baris, 4).setValue(data.aktif !== false);
    } else {
      sheet.appendRow([
        escapeSheetValue(data.email),
        escapeSheetValue(data.nama),
        data.peran,
        data.aktif !== false
      ]);
    }
    catatLog('simpan_admin', 'Menyimpan admin: ' + data.email);
    return resOk({ email: data.email });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal menyimpan admin: ' + e.message);
  }
}

// ══════════════════════════════════════════════════════════
// HELPER INTERNAL
// ══════════════════════════════════════════════════════════

/**
 * Simpan jawaban ke sheet Jawaban (batch)
 */
function simpanJawaban_(idResponden, jawaban) {
  var sheet = getSheet_(SHEET_JAWABAN);
  var rows = sheet.getDataRange().getValues();

  // Hapus jawaban lama untuk responden ini
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === String(idResponden)) {
      sheet.deleteRow(i + 1);
    }
  }

  // Tulis jawaban baru (batch)
  var batchData = [];
  for (var kode in jawaban) {
    if (jawaban.hasOwnProperty(kode)) {
      var val = jawaban[kode];
      if (typeof val === 'object') val = JSON.stringify(val);
      batchData.push([idResponden, kode, escapeSheetValue(String(val))]);
    }
  }
  if (batchData.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, batchData.length, 3).setValues(batchData);
  }
}

/**
 * Muat jawaban dari sheet Jawaban
 */
function muatJawaban_(idResponden) {
  var sheet = getSheet_(SHEET_JAWABAN);
  var rows = sheet.getDataRange().getValues();
  var jawaban = {};
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(idResponden)) {
      jawaban[rows[i][1]] = rows[i][2];
    }
  }
  return jawaban;
}

/**
 * Cek apakah periode pengisian aktif
 */
function cekPeriodeAktif_() {
  var pengaturan = getPengaturan();
  if (!pengaturan.ok) return pengaturan;

  var d = pengaturan.data;
  if (String(d[KUNCI_PENGATURAN.TRACER_AKTIF]).toUpperCase() !== 'TRUE') {
    return resError(KODE_ERROR.PERIODE, 'Tracer study belum dibuka.');
  }

  var sekarang = new Date();
  if (d[KUNCI_PENGATURAN.PERIODE_BUKA]) {
    var buka = new Date(d[KUNCI_PENGATURAN.PERIODE_BUKA]);
    if (sekarang < buka) {
      return resError(KODE_ERROR.PERIODE, 'Periode pengisian belum dibuka. Dibuka pada ' +
        Utilities.formatDate(buka, 'Asia/Jakarta', 'dd MMMM yyyy'));
    }
  }
  if (d[KUNCI_PENGATURAN.PERIODE_TUTUP]) {
    var tutup = new Date(d[KUNCI_PENGATURAN.PERIODE_TUTUP]);
    tutup.setHours(23, 59, 59, 999);
    if (sekarang > tutup) {
      return resError(KODE_ERROR.PERIODE, 'Periode pengisian sudah ditutup.');
    }
  }
  return resOk(true);
}

/**
 * Rate limit sederhana — maks 5 pengiriman per NIM per menit
 */
function cekRateLimit_(nim) {
  if (!nim) return null;
  var cache = CacheService.getScriptCache();
  var key = 'rate_' + nim;
  var count = cache.get(key);
  if (count && parseInt(count, 10) >= RATE_LIMIT.MAKS_PER_MENIT) {
    return resError(KODE_ERROR.SERVER, 'Terlalu banyak permintaan. Coba lagi dalam satu menit.');
  }
  cache.put(key, String((parseInt(count, 10) || 0) + 1), RATE_LIMIT.DURASI_DETIK);
  return null;
}
