/**
 * Validasi.gs — Aturan validasi input (server-side, sumber kebenaran)
 * Sumber kebenaran: blueprint_lengkap.md bagian 6.3, 10.1
 */

/**
 * Validasi semua input responden.
 * @param {Object} data - Objek jawaban dari client
 * @return {{ok: boolean, data?: Object}} data.errors = {field: pesan}
 */
function validasiInput(data) {
  try {
    var errors = {};

    // ── Identitas (Langkah 1) ──
    var nimRegex = new RegExp('^\\d{' + VALIDASI.NIM_PANJANG + '}$');
    if (!data.nim) {
      errors.nim = 'NIM wajib diisi';
    } else if (!nimRegex.test(String(data.nim).trim())) {
      errors.nim = 'NIM harus ' + VALIDASI.NIM_PANJANG + ' digit angka';
    }

    if (!data.nama) {
      errors.nama = 'Nama wajib diisi';
    } else if (String(data.nama).length > VALIDASI.NAMA_MAKS) {
      errors.nama = 'Nama maksimal ' + VALIDASI.NAMA_MAKS + ' karakter';
    }

    if (!data.kode_prodi) {
      errors.kode_prodi = 'Program studi wajib dipilih';
    }

    if (!data.tahun_lulus) {
      errors.tahun_lulus = 'Tahun lulus wajib diisi';
    } else {
      var thn = parseInt(data.tahun_lulus, 10);
      if (isNaN(thn) || thn < VALIDASI.TAHUN_MIN || thn > VALIDASI.TAHUN_MAKS) {
        errors.tahun_lulus = 'Tahun lulus harus antara ' + VALIDASI.TAHUN_MIN + ' dan ' + VALIDASI.TAHUN_MAKS;
      }
    }

    if (!data.email) {
      errors.email = 'Email wajib diisi';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))) {
      errors.email = 'Format email tidak valid';
    }

    if (!data.hp) {
      errors.hp = 'Nomor HP wajib diisi';
    } else {
      var hp = String(data.hp);
      if (!/^08\d+$/.test(hp)) {
        errors.hp = 'Nomor HP harus diawali 08 dan hanya berisi angka';
      } else if (hp.length < VALIDASI.HP_MIN || hp.length > VALIDASI.HP_MAKS) {
        errors.hp = 'Nomor HP harus ' + VALIDASI.HP_MIN + ' sampai ' + VALIDASI.HP_MAKS + ' digit';
      }
    }

    // ── Status (Langkah 2) ──
    var statusValid = [STATUS_KERJA.BEKERJA, STATUS_KERJA.WIRAUSAHA, STATUS_KERJA.STUDI, STATUS_KERJA.CARI, STATUS_KERJA.BELUM];
    if (!data.status_kerja) {
      errors.status_kerja = 'Status saat ini wajib dipilih';
    } else if (statusValid.indexOf(data.status_kerja) === -1) {
      errors.status_kerja = 'Status tidak valid';
    }

    // ── Pekerjaan (Langkah 3, kondisi: Q_STATUS=bekerja|wirausaha) ──
    if (cekKondisiTampil_('Q_STATUS=bekerja|wirausaha', data)) {
      if (!data.jawaban || !data.jawaban.Q_INST) errors.Q_INST = 'Nama instansi wajib diisi';
      if (!data.jawaban || !data.jawaban.Q_JENIS) errors.Q_JENIS = 'Jenis instansi wajib dipilih';
      if (!data.jawaban || !data.jawaban.Q_BIDANG) errors.Q_BIDANG = 'Bidang pekerjaan wajib dipilih';
      if (!data.jawaban || !data.jawaban.Q_POSISI) errors.Q_POSISI = 'Posisi/jabatan wajib diisi';
      if (!data.jawaban || !data.jawaban.Q_MULAI_KERJA) {
        errors.Q_MULAI_KERJA = 'Tahun mulai bekerja/berwirausaha wajib diisi';
      } else {
        var mulaiStr = String(data.jawaban.Q_MULAI_KERJA).trim();
        var mulaiThn = parseInt(mulaiStr, 10);
        if (!/^\d{4}$/.test(mulaiStr) || isNaN(mulaiThn) || mulaiThn < VALIDASI.TAHUN_MIN || mulaiThn > VALIDASI.TAHUN_MAKS) {
          errors.Q_MULAI_KERJA = 'Tahun mulai bekerja harus 4 digit antara ' + VALIDASI.TAHUN_MIN + ' dan ' + VALIDASI.TAHUN_MAKS;
        }
      }
      if (!data.jawaban || !data.jawaban.Q_GAJI) errors.Q_GAJI = 'Rentang pendapatan wajib dipilih';
      if (!data.jawaban || !data.jawaban.Q_SESUAI) errors.Q_SESUAI = 'Kesesuaian pekerjaan wajib diisi';
    }

    // ── Pendidikan Lanjutan (Langkah 4, kondisi: Q_STATUS=studi) ──
    if (cekKondisiTampil_('Q_STATUS=studi', data)) {
      if (!data.jawaban || !data.jawaban.Q_LANJUT_JENJANG) errors.Q_LANJUT_JENJANG = 'Jenjang studi lanjut wajib dipilih';
      if (!data.jawaban || !data.jawaban.Q_LANJUT_KAMPUS) errors.Q_LANJUT_KAMPUS = 'Nama kampus wajib diisi';
    }

    // ── Masukan (Langkah 5) ──
    // Q_KOMP dan Q_SARAN — Q_KOMP wajib (skala), Q_SARAN opsional
    if (!data.jawaban || !data.jawaban.Q_KOMP) {
      errors.Q_KOMP = 'Penilaian kompetensi wajib diisi';
    } else {
      var komp = parseInt(data.jawaban.Q_KOMP, 10);
      if (isNaN(komp) || komp < 1 || komp > 5) {
        errors.Q_KOMP = 'Penilaian kompetensi harus antara 1 dan 5';
      }
    }

    // ── Consent (hanya untuk simpan final) ──
    if (data._final && !data.consent) {
      errors.consent = 'Persetujuan data wajib diberikan';
    }

    var adaError = Object.keys(errors).length > 0;
    return adaError ? resError(KODE_ERROR.VALIDASI, errors) : resOk({});
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memvalidasi: ' + e.message);
  }
}

/**
 * Evaluasi kondisi tampil pertanyaan (format: FIELD=nilai1|nilai2|...).
 * Kondisi kosong atau '-' selalu bernilai true.
 */
function cekKondisiTampil_(kondisi, data) {
  var k = String(kondisi || '').trim();
  if (!k || k === '-') return true;

  var idx = k.indexOf('=');
  if (idx <= 0) return true;

  var field = k.slice(0, idx).trim();
  var nilaiDiizinkan = k.slice(idx + 1).split('|').map(function(v) { return v.trim(); });

  var jawaban = (data && data.jawaban) ? data.jawaban : {};
  var nilaiSaatIni = '';
  if (field === 'Q_STATUS') {
    nilaiSaatIni = String(jawaban.Q_STATUS || (data ? data.status_kerja : '') || '').trim();
  } else {
    nilaiSaatIni = String(jawaban[field] || (data ? data[field] : '') || '').trim();
  }

  return nilaiDiizinkan.indexOf(nilaiSaatIni) !== -1;
}

/**
 * Validasi pengaturan periode
 */
function validasiPengaturan_(data) {
  var errors = {};
  if (data.periode_buka && data.periode_tutup) {
    var buka = new Date(data.periode_buka);
    var tutup = new Date(data.periode_tutup);
    if (tutup <= buka) {
      errors.periode_tutup = 'Tanggal tutup harus setelah tanggal buka';
    }
  }
  return Object.keys(errors).length > 0 ? errors : null;
}
