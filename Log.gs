/**
 * Log.gs — Pencatatan aktivitas admin
 * Sumber kebenaran: blueprint_lengkap.md bagian 6.4 P15, 8.2
 */

/**
 * Catat log aktivitas admin
 */
function catatLog(aksi, detail) {
  try {
    var email = Session.getActiveUser().getEmail() || 'sistem';
    var sheet = getSheet_(SHEET_LOG);
    sheet.appendRow([
      new Date(),
      email,
      aksi,
      detail || ''
    ]);
  } catch (e) {
    // Jangan gagalkan operasi utama hanya karena log gagal
    Logger.log('Gagal mencatat log: ' + e.message);
  }
}

/**
 * Mendapatkan log aktivitas dengan filter (P15)
 */
function getLog(filter) {
  var akses = cekAkses(PERAN.SUPER_ADMIN);
  if (!akses.ok) return akses;

  try {
    filter = filter || {};
    var sheet = getSheet_(SHEET_LOG);
    var rows = sheet.getDataRange().getValues();
    var hasil = [];

    for (var i = 1; i < rows.length; i++) {
      var r = {
        waktu: rows[i][0] ? Utilities.formatDate(new Date(rows[i][0]), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss') : '-',
        email: rows[i][1],
        aksi: rows[i][2],
        detail: rows[i][3]
      };

      // Filter tanggal
      if (filter.dari) {
        var dari = new Date(filter.dari);
        if (new Date(rows[i][0]) < dari) continue;
      }
      if (filter.sampai) {
        var sampai = new Date(filter.sampai);
        sampai.setHours(23, 59, 59);
        if (new Date(rows[i][0]) > sampai) continue;
      }
      // Filter email
      if (filter.email && String(r.email).toLowerCase().indexOf(filter.email.toLowerCase()) === -1) continue;

      hasil.push(r);
    }

    // Urut terbaru dulu
    hasil.reverse();

    // Paginasi
    var halaman = parseInt(filter.halaman, 10) || 1;
    var perHal = 50;
    var totalData = hasil.length;
    var mulai = (halaman - 1) * perHal;

    return resOk({
      data: hasil.slice(mulai, mulai + perHal),
      total: totalData,
      halaman: halaman,
      totalHalaman: Math.ceil(totalData / perHal)
    });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memuat log: ' + e.message);
  }
}
