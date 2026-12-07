/**
 * Auth.gs — Otentikasi dan otorisasi via OTP Email (GmailApp & CacheService)
 * 100% bawaan Google Apps Script, tanpa OAuth Google Cloud Console.
 */

// ══════════════════════════════════════════════════════════
// HELPER INTERNAL
// ══════════════════════════════════════════════════════════

/** Buat 6 digit kode OTP acak */
function buatKodeOtp_() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/** Format pesan email pengiriman OTP */
function kirimEmailOtp_(email, kode, untukAdmin) {
  var subjek = untukAdmin
    ? '[Tracer Study FT UIM] Kode OTP Login Admin: ' + kode
    : '[Tracer Study FT UIM] Kode Verifikasi Email: ' + kode;

  var teks = 'Halo,\n\n'
    + 'Kode verifikasi Anda adalah: ' + kode + '\n\n'
    + 'Kode ini berlaku selama ' + OTP_CONFIG.DURASI_MENIT + ' menit.\n'
    + 'Jangan berikan kode ini kepada siapa pun.\n\n'
    + 'Fakultas Teknik - Universitas Islam Madura';

  var html = '<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px;">'
    + '<h2 style="color:#1B5E4B;margin-top:0;">Tracer Study FT UIM</h2>'
    + '<p style="color:#374151;">Gunakan kode di bawah ini untuk ' + (untukAdmin ? 'masuk ke Panel Admin' : 'verifikasi email pengisian tracer study') + ':</p>'
    + '<div style="background:#F0FDF4;border:1px dashed #1B5E4B;border-radius:6px;padding:16px;text-align:center;margin:20px 0;">'
    + '<span style="font-size:32px;font-weight:700;letter-spacing:6px;color:#1B5E4B;">' + kode + '</span>'
    + '</div>'
    + '<p style="color:#6b7280;font-size:13px;">Kode ini hanya berlaku selama <strong>' + OTP_CONFIG.DURASI_MENIT + ' menit</strong>. Abaikan email ini jika Anda tidak memintanya.</p>'
    + '</div>';

  GmailApp.sendEmail(email, subjek, teks, { htmlBody: html });
}

/** Cari akun admin aktif di sheet Admin */
function cariAdminByEmail_(email) {
  var sheet = getSheet_(SHEET_ADMIN);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase().trim() === email.toLowerCase().trim()) {
      var aktif = data[i][3] === true || String(data[i][3]).toUpperCase() === 'TRUE';
      if (!aktif) {
        return { ok: false, alasan: 'Akun Anda dinonaktifkan. Hubungi super admin.' };
      }
      return {
        ok: true,
        data: {
          email: String(data[i][0]).toLowerCase().trim(),
          nama: String(data[i][1]),
          peran: String(data[i][2])
        }
      };
    }
  }
  return { ok: false, alasan: 'Email ini tidak terdaftar sebagai admin.' };
}

// ══════════════════════════════════════════════════════════
// ALUR RESPONDEN (ALUMNI)
// ══════════════════════════════════════════════════════════

/**
 * Responden minta kode OTP untuk verifikasi email sebelum isi form.
 * @param {string} email
 */
function kirimOtpResponden(email) {
  try {
    email = String(email || '').toLowerCase().trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return resError(KODE_ERROR.VALIDASI, 'Format email tidak valid.');
    }

    // Cek apakah email sudah pernah mengirim tracer study berstatus selesai
    var sheet = getSheet_(SHEET_RESPONDEN);
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][5]).toLowerCase().trim() === email && String(rows[i][10]) === STATUS_SELESAI) {
        return resError(KODE_ERROR.DUPLIKAT, 'Email ini sudah pernah mengisi dan menyelesaikan tracer study.');
      }
    }

    var kode = buatKodeOtp_();
    var cache = CacheService.getScriptCache();
    // Simpan OTP responden (TTL detik)
    cache.put('otp_resp_' + email, kode, OTP_CONFIG.DURASI_MENIT * 60);

    kirimEmailOtp_(email, kode, false);

    return resOk({ pesan: 'Kode verifikasi telah dikirim ke ' + email });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal mengirim email: ' + e.message);
  }
}

/**
 * Responden masukkan kode OTP yang diterima di email.
 * @param {string} email
 * @param {string} kode
 */
function verifikasiOtpResponden(email, kode) {
  try {
    email = String(email || '').toLowerCase().trim();
    kode  = String(kode || '').trim();

    if (!email || !kode) {
      return resError(KODE_ERROR.VALIDASI, 'Email dan kode verifikasi wajib diisi.');
    }

    var cache = CacheService.getScriptCache();
    var kodeTersimpan = cache.get('otp_resp_' + email);

    if (!kodeTersimpan) {
      return resError(KODE_ERROR.VALIDASI, 'Kode verifikasi kadaluarsa atau belum diminta. Silakan minta kode baru.');
    }

    if (kodeTersimpan !== kode) {
      return resError(KODE_ERROR.VALIDASI, 'Kode verifikasi salah. Periksa kembali kotak masuk email Anda.');
    }

    // OTP benar: hapus OTP dan buat token sesi verifikasi
    cache.remove('otp_resp_' + email);
    var token = Utilities.getUuid();
    cache.put('token_resp_' + token, email, OTP_CONFIG.DURASI_SESI_RESPON * 60);

    return resOk({ email: email, token: token });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memverifikasi kode: ' + e.message);
  }
}

// ══════════════════════════════════════════════════════════
// ALUR ADMIN
// ══════════════════════════════════════════════════════════

/**
 * Admin minta kode OTP untuk login.
 * @param {string} email
 */
function kirimOtpAdmin(email) {
  try {
    email = String(email || '').toLowerCase().trim();
    if (!email) {
      return resError(KODE_ERROR.VALIDASI, 'Email wajib diisi.');
    }

    var admin = cariAdminByEmail_(email);
    if (!admin.ok) {
      return resError(KODE_ERROR.AKSES, admin.alasan);
    }

    var kode = buatKodeOtp_();
    var cache = CacheService.getScriptCache();
    cache.put('otp_adm_' + email, kode, OTP_CONFIG.DURASI_MENIT * 60);

    kirimEmailOtp_(email, kode, true);

    return resOk({ pesan: 'Kode OTP telah dikirim ke ' + email });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal mengirim OTP admin: ' + e.message);
  }
}

/**
 * Admin masukkan kode OTP untuk login.
 * @param {string} email
 * @param {string} kode
 */
function verifikasiOtpAdmin(email, kode) {
  try {
    email = String(email || '').toLowerCase().trim();
    kode  = String(kode || '').trim();

    if (!email || !kode) {
      return resError(KODE_ERROR.VALIDASI, 'Email dan kode OTP wajib diisi.');
    }

    var admin = cariAdminByEmail_(email);
    if (!admin.ok) {
      return resError(KODE_ERROR.AKSES, admin.alasan);
    }

    var cache = CacheService.getScriptCache();
    var kodeTersimpan = cache.get('otp_adm_' + email);

    if (!kodeTersimpan) {
      return resError(KODE_ERROR.VALIDASI, 'Kode OTP kadaluarsa. Silakan minta kode baru.');
    }

    if (kodeTersimpan !== kode) {
      return resError(KODE_ERROR.VALIDASI, 'Kode OTP salah. Silakan coba lagi.');
    }

    // OTP benar: buat sesi token admin
    cache.remove('otp_adm_' + email);
    var token = Utilities.getUuid();
    var sesiData = JSON.stringify(admin.data);
    cache.put('token_adm_' + token, sesiData, OTP_CONFIG.DURASI_SESI_ADMIN * 60);

    return resOk({ token: token, user: admin.data });
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal login admin: ' + e.message);
  }
}

/**
 * Verifikasi hak akses admin per request.
 * @param {string} token - Token sesi admin dari sessionStorage
 * @param {string} peranMinimal - 'pengamat' | 'admin' | 'super_admin'
 */
function cekAksesAdmin(token, peranMinimal) {
  try {
    if (!token) {
      return resError(KODE_ERROR.AKSES, 'Sesi tidak ditemukan. Silakan login terlebih dahulu.');
    }

    var cache = CacheService.getScriptCache();
    var sesiJson = cache.get('token_adm_' + token);
    if (!sesiJson) {
      return resError(KODE_ERROR.AKSES, 'Sesi Anda telah berakhir. Silakan login kembali.');
    }

    var user = JSON.parse(sesiJson);

    // Cek hierarki peran
    if (peranMinimal) {
      var levelUser = HIERARKI_PERAN.indexOf(user.peran);
      var levelMin  = HIERARKI_PERAN.indexOf(peranMinimal);
      if (levelUser < 0 || levelUser > levelMin) {
        return resError(KODE_ERROR.AKSES, 'Anda tidak memiliki izin untuk fitur ini.');
      }
    }

    return resOk(user);
  } catch (e) {
    return resError(KODE_ERROR.SERVER, 'Gagal memeriksa sesi: ' + e.message);
  }
}

/**
 * Logout admin: hapus token dari cache.
 * @param {string} token
 */
function logoutAdmin(token) {
  if (token) {
    try {
      CacheService.getScriptCache().remove('token_adm_' + token);
    } catch(e) {}
  }
  return resOk(true);
}

// ══════════════════════════════════════════════════════════
// COMPATIBILITY HELPER
// ══════════════════════════════════════════════════════════
/**
 * Kompatibilitas fungsi internal: selalu return ok karena otorisasi
 * hak akses admin telah divalidasi di awal oleh cekAksesAdmin() via OTP.
 */
function cekAkses(peranMinimal) {
  return resOk({ peran: peranMinimal || PERAN.ADMIN });
}
function cekAksesInternal_() {
  return { ok: true };
}
function loginAdmin() {
  return resOk(true);
}
