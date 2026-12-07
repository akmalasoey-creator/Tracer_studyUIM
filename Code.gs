/**
 * Code.gs — Routing (doGet), include helper
 * Sumber kebenaran: blueprint_lengkap.md bagian 6.2, 9, 13.3
 */

// ── Routing ─────────────────────────────────────────────

function doGet(e) {
  var page = (e && e.parameter && e.parameter.page) ? e.parameter.page : 'index';

  // Peta route → file HTML
  var ROUTES = {
    'index':      { file: 'Index',           akses: 'publik' },
    'consent':    { file: 'Consent',         akses: 'publik' },
    'form':       { file: 'Form',            akses: 'publik' },
    'success':    { file: 'Success',         akses: 'publik' },
    'status':     { file: 'Status',          akses: 'publik' },
    'error':      { file: 'Error',           akses: 'publik' },
    'help':       { file: 'Help',            akses: 'publik' },
    'login':      { file: 'Login',           akses: 'publik' },
    'admin':      { file: 'Admin',           akses: 'admin' },
    'responden':  { file: 'AdminResponden',  akses: 'admin' },
    'detail':     { file: 'AdminDetail',     akses: 'admin' },
    'kuesioner':  { file: 'AdminKuesioner',  akses: 'admin' },
    'laporan':    { file: 'AdminLaporan',    akses: 'admin' },
    'master':     { file: 'AdminMaster',     akses: 'admin' },
    'users':      { file: 'AdminUsers',      akses: 'super_admin' },
    'log':        { file: 'AdminLog',        akses: 'super_admin' }
  };

  var route = ROUTES[page];
  if (!route) {
    // Halaman tidak ditemukan → error
    return buatHalaman_('Error', { page: 'error', tipeError: 'tidak_ditemukan' });
  }

  // Cek akses untuk halaman admin:
  // Karena autentikasi menggunakan Google Identity Services (GIS) berbasis client token di sessionStorage,
  // verifikasi hak akses dilakukan di sisi klien oleh initAdmin() via cekAksesAdmin(credential, peran).
  // Halaman admin tetap dirender agar skrip klien dapat memverifikasi sesi login.

  var params = {};
  if (e && e.parameter) {
    for (var k in e.parameter) {
      if (e.parameter.hasOwnProperty(k)) params[k] = e.parameter[k];
    }
  }
  params.page = page;
  return buatHalaman_(route.file, params);
}

// ── Helper Halaman ──────────────────────────────────────

function buatHalaman_(namaFile, params) {
  var template = HtmlService.createTemplateFromFile(namaFile);
  template.params = params || {};

  var baseUrl = '';
  try {
    baseUrl = ScriptApp.getService().getUrl() || '';
  } catch (err) {
    baseUrl = '';
  }
  template.baseUrl = baseUrl;

  var html = template.evaluate().getContent();
  var configJson = JSON.stringify({ baseUrl: baseUrl, params: template.params })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e');
  var inject = '<base target="_top"><script>window.APP_CONFIG=' + configJson + ';</script>';
  html = html.replace(/<head([^>]*)>/i, '<head$1>' + inject);

  return HtmlService.createHtmlOutput(html)
    .setTitle('Tracer Study - Fakultas Teknik UIM')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Include helper untuk template — <?!= include('Style'); ?>
 */
function include(nama) {
  return HtmlService.createHtmlOutputFromFile(nama).getContent();
}

// ── Helper Spreadsheet ──────────────────────────────────

/**
 * Mendapatkan spreadsheet aktif (script terikat sheet)
 */
function getSS_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * Mendapatkan sheet berdasarkan nama
 */
function getSheet_(nama) {
  var sheet = getSS_().getSheetByName(nama);
  if (!sheet) {
    throw new Error('Sheet "' + nama + '" tidak ditemukan. Pastikan sheet sudah dibuat.');
  }
  return sheet;
}

// ── Helper Response ─────────────────────────────────────

function resOk(data) {
  return { ok: true, data: data };
}

function resError(kode, pesan) {
  return { ok: false, kode: kode, pesan: pesan };
}

// ── Helper Keamanan ─────────────────────────────────────

/**
 * Escape teks untuk mencegah formula injection di Sheets
 * Awali apostrof jika diawali =, +, -, @
 */
function escapeSheetValue(val) {
  if (typeof val !== 'string') return val;
  if (/^[=+\-@]/.test(val)) return "'" + val;
  return val;
}

/**
 * Escape HTML untuk mencegah XSS
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
