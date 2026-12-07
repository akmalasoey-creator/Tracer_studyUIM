/**
 * Laporan.gs — Agregasi dan ekspor laporan
 * Sumber kebenaran: blueprint_lengkap.md bagian 6.4 P12
 */

/**
 * Buat laporan berdasarkan jenis dan filter
 * Jenis: 'prodi', 'tahun', 'masa_tunggu', 'kesesuaian'
 */
function buatLaporan(jenis, filter) {
  var akses = cekAkses(PERAN.PENGAMAT);
  if (!akses.ok) return akses;

  if (Array.isArray(jenis)) {
    filter = jenis[1];
    jenis = jenis[0];
  }

  try {
    var sheetR = getSheet_(SHEET_RESPONDEN);
    var rows = sheetR.getDataRange().getValues();

    // Filter hanya yang selesai
    var data = [];
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][10]) !== STATUS_SELESAI) continue;
      if (filter && filter.prodi && String(rows[i][3]) !== filter.prodi) continue;
      if (filter && filter.tahun && String(rows[i][4]) !== String(filter.tahun)) continue;
      data.push({
        nim: rows[i][1], nama: rows[i][2], kode_prodi: rows[i][3],
        tahun_lulus: rows[i][4], status_kerja: rows[i][7], id: rows[i][0]
      });
    }

    if (jenis === 'prodi') return resOk(laporanPerProdi_(data));
    if (jenis === 'tahun') return resOk(laporanPerTahun_(data));
    if (jenis === 'masa_tunggu') return laporanMasaTunggu_(data);
    if (jenis === 'kesesuaian') return resOk(laporanKesesuaian_(data));

    return resError(KODE_ERROR.VALIDASI, 'Jenis laporan tidak dikenali.');
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal membuat laporan: ' + e.message);
  }
}

/**
 * Ekspor laporan ke Sheet baru
 */
function eksporLaporan(jenis, filter) {
  var akses = cekAkses(PERAN.ADMIN);
  if (!akses.ok) return akses;

  if (Array.isArray(jenis)) {
    filter = jenis[1];
    jenis = jenis[0];
  }

  try {
    var laporan = buatLaporan(jenis, filter);
    if (!laporan.ok) return laporan;

    var ss = getSS_();
    var namaSheet = 'Laporan_' + jenis + '_' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss');
    var sheetBaru = ss.insertSheet(namaSheet);

    var d = laporan.data;
    var rowsEkspor = [];

    if (jenis === 'prodi') {
      rowsEkspor.push(['Kode Prodi', 'Jumlah', 'Bekerja', 'Wirausaha', 'Studi', 'Mencari Kerja', 'Belum Bekerja']);
      d.forEach(function(r) {
        rowsEkspor.push([escapeSheetValue(r.kode_prodi), r.jumlah, r.bekerja, r.wirausaha, r.studi, r.cari, r.belum]);
      });
    } else if (jenis === 'tahun') {
      rowsEkspor.push(['Tahun Lulus', 'Jumlah', 'Bekerja', 'Wirausaha', 'Studi', 'Mencari Kerja', 'Belum Bekerja']);
      d.forEach(function(r) {
        rowsEkspor.push([r.tahun, r.jumlah, r.bekerja, r.wirausaha, r.studi, r.cari, r.belum]);
      });
    } else if (jenis === 'masa_tunggu') {
      rowsEkspor.push(['Kode Prodi', 'Rata-rata Masa Tunggu (tahun)', 'Jumlah Sampel', 'Keterangan']);
      d.forEach(function(r) {
        rowsEkspor.push([
          escapeSheetValue(r.kode_prodi),
          r.rata_rata != null ? r.rata_rata : '-',
          r.sampel,
          escapeSheetValue(r.keterangan || '')
        ]);
      });
    } else if (jenis === 'kesesuaian') {
      rowsEkspor.push(['Kode Prodi', 'Rata-rata Kesesuaian (1-5)', 'Jumlah Sampel']);
      d.forEach(function(r) {
        rowsEkspor.push([escapeSheetValue(r.kode_prodi), r.rata_rata, r.sampel]);
      });
    }

    if (rowsEkspor.length > 0) {
      sheetBaru.getRange(1, 1, rowsEkspor.length, rowsEkspor[0].length).setValues(rowsEkspor);
      sheetBaru.setFrozenRows(1);
    }

    catatLog('ekspor_laporan', 'Ekspor laporan ' + jenis + ' ke sheet ' + namaSheet);
    return resOk({ url: ss.getUrl() + '#gid=' + sheetBaru.getSheetId(), nama: namaSheet });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal mengekspor laporan: ' + e.message);
  }
}

// ── Helper Laporan ──────────────────────────────────────

function laporanPerProdi_(data) {
  var map = {};
  data.forEach(function(r) {
    if (!map[r.kode_prodi]) {
      map[r.kode_prodi] = { kode_prodi: r.kode_prodi, jumlah: 0, bekerja: 0, wirausaha: 0, studi: 0, cari: 0, belum: 0 };
    }
    map[r.kode_prodi].jumlah++;
    if (map[r.kode_prodi].hasOwnProperty(r.status_kerja)) map[r.kode_prodi][r.status_kerja]++;
  });
  var hasil = [];
  for (var k in map) hasil.push(map[k]);
  return hasil;
}

function laporanPerTahun_(data) {
  var map = {};
  data.forEach(function(r) {
    var t = String(r.tahun_lulus);
    if (!map[t]) {
      map[t] = { tahun: t, jumlah: 0, bekerja: 0, wirausaha: 0, studi: 0, cari: 0, belum: 0 };
    }
    map[t].jumlah++;
    if (map[t].hasOwnProperty(r.status_kerja)) map[t][r.status_kerja]++;
  });
  var hasil = [];
  for (var k in map) hasil.push(map[k]);
  hasil.sort(function(a, b) { return parseInt(a.tahun, 10) - parseInt(b.tahun, 10); });
  return hasil;
}

function laporanMasaTunggu_(data) {
  // Pastikan pertanyaan Q_MULAI_KERJA sudah terdaftar di sheet Kuesioner
  var sheetK = getSheet_(SHEET_KUESIONER);
  var rowsK = sheetK.getDataRange().getValues();
  var qMulaiAda = false;
  for (var kIdx = 1; kIdx < rowsK.length; kIdx++) {
    var aktifK = rowsK[kIdx][8] === true || String(rowsK[kIdx][8]).toUpperCase() === 'TRUE';
    if (String(rowsK[kIdx][0]).trim() === 'Q_MULAI_KERJA' && aktifK) {
      qMulaiAda = true;
      break;
    }
  }
  if (!qMulaiAda) {
    return resError(
      KODE_ERROR.VALIDASI,
      'Data masa tunggu belum tersedia karena pertanyaan Q_MULAI_KERJA belum ada atau tidak aktif di sheet Kuesioner. Jalankan setupSheets() untuk menambahkannya.'
    );
  }

  var sheetJ = getSheet_(SHEET_JAWABAN);
  var rowsJ = sheetJ.getDataRange().getValues();
  var jawabanMap = {};
  for (var i = 1; i < rowsJ.length; i++) {
    var idR = String(rowsJ[i][0]);
    if (!jawabanMap[idR]) jawabanMap[idR] = {};
    jawabanMap[idR][String(rowsJ[i][1])] = rowsJ[i][2];
  }

  var map = {};
  var totalSampelSemua = 0;
  data.forEach(function(r) {
    if (r.status_kerja !== STATUS_KERJA.BEKERJA && r.status_kerja !== STATUS_KERJA.WIRAUSAHA) return;
    var prodi = r.kode_prodi;
    if (!map[prodi]) map[prodi] = { kode_prodi: prodi, total: 0, jumlah: 0 };
    var j = jawabanMap[String(r.id)] || {};
    var mulai = parseInt(j['Q_MULAI_KERJA'], 10);
    var lulus = parseInt(r.tahun_lulus, 10);
    if (!isNaN(mulai) && !isNaN(lulus) && mulai >= lulus) {
      map[prodi].total += (mulai - lulus);
      map[prodi].jumlah++;
      totalSampelSemua++;
    }
  });

  if (totalSampelSemua === 0) {
    return resError(
      KODE_ERROR.VALIDASI,
      'Belum ada responden bekerja/wirausaha yang memiliki jawaban tahun mulai bekerja (Q_MULAI_KERJA) yang valid.'
    );
  }

  var hasil = [];
  for (var k in map) {
    var adaSampel = map[k].jumlah > 0;
    hasil.push({
      kode_prodi: map[k].kode_prodi,
      rata_rata: adaSampel ? Math.round(map[k].total / map[k].jumlah * 10) / 10 : null,
      sampel: map[k].jumlah,
      keterangan: adaSampel ? '' : 'Belum ada data Q_MULAI_KERJA untuk prodi ini'
    });
  }
  return resOk(hasil);
}

function laporanKesesuaian_(data) {
  var sheetJ = getSheet_(SHEET_JAWABAN);
  var rowsJ = sheetJ.getDataRange().getValues();
  var jawabanMap = {};
  for (var i = 1; i < rowsJ.length; i++) {
    if (String(rowsJ[i][1]) === 'Q_SESUAI') {
      jawabanMap[String(rowsJ[i][0])] = parseInt(rowsJ[i][2], 10);
    }
  }

  var map = {};
  data.forEach(function(r) {
    if (r.status_kerja !== STATUS_KERJA.BEKERJA && r.status_kerja !== STATUS_KERJA.WIRAUSAHA) return;
    var prodi = r.kode_prodi;
    if (!map[prodi]) map[prodi] = { kode_prodi: prodi, total: 0, jumlah: 0 };
    var val = jawabanMap[String(r.id)];
    if (!isNaN(val) && val >= 1 && val <= 5) {
      map[prodi].total += val;
      map[prodi].jumlah++;
    }
  });

  var hasil = [];
  for (var k in map) {
    hasil.push({
      kode_prodi: map[k].kode_prodi,
      rata_rata: map[k].jumlah > 0 ? Math.round(map[k].total / map[k].jumlah * 10) / 10 : 0,
      sampel: map[k].jumlah
    });
  }
  return hasil;
}
