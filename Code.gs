// =====================================================================
// Isi Kulkas — Code.gs (Backend utama)
// =====================================================================

// -----------------------------------------------------------------------
// KONFIGURASI — ganti sesuai milikmu
// -----------------------------------------------------------------------
var SPOONACULAR_API_KEY = '48ec7592931742b1958f03d4dd4be1cf';
var SPREADSHEET_ID      = '19bqfIuvLVnNQOI-Ngr3FEg-KPxYOryvbkUpjaFX3hYk';
var SHEET_NAME          = 'Resep Tersimpan';

// -----------------------------------------------------------------------
// doGet — entry point web app
// -----------------------------------------------------------------------
function doGet(e) {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Isi Kulkas — Masak dari Apa yang Ada')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// -----------------------------------------------------------------------
// include — helper include file HTML ke Index.html
// -----------------------------------------------------------------------
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// -----------------------------------------------------------------------
// cariResep — cari resep berdasarkan bahan + filter
// -----------------------------------------------------------------------
function cariResep(bahan, filter) {
  try {
    if (!bahan || bahan.length === 0) {
      return { error: true, tipe: 'input_kosong', pesan: 'Isi minimal 1 bahan dulu ya' };
    }

    // Daftar bumbu dasar yang akan diabaikan agar tidak mendominasi pencarian
    var bumbuDasar = [
      'garam', 'gula', 'air', 'minyak', 'minyak goreng', 'merica', 'lada', 
      'kecap', 'kecap manis', 'kecap asin', 'penyedap', 'penyedap rasa', 'kaldu', 'kaldu bubuk', 
      'msg', 'micin', 'ketumbar', 'kunyit', 'jahe', 'lengkuas', 'daun salam', 'daun jeruk', 'sereh', 'serai'
    ];
    
    // Filter bahan untuk membuang bumbu dasar
    var bahanUtama = bahan.filter(function(b) {
      return bumbuDasar.indexOf(b.toLowerCase().trim()) === -1;
    });

    // Jika semua bahan ternyata bumbu dasar, fallback gunakan bahan asli
    if (bahanUtama.length === 0) {
      bahanUtama = bahan; 
    }

    var cacheKey = 'cari_' + bahanUtama.slice().sort().join(',') + '_' + JSON.stringify(filter);
    var cache    = CacheService.getScriptCache();
    var cached   = cache.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // -------------------------------------------------------------
    // FIX UTAMA: Spoonacular cuma ngerti nama bahan Bahasa Inggris.
    // Bahan yang diinput user (Bahasa Indonesia) HARUS diterjemahkan
    // dulu, kalau tidak, matching-nya ngaco dan hasil jadi random.
    // -------------------------------------------------------------
    var bahanInggris = bahanUtama.map(function (b) {
      return terjemahkanTeks(b, 'id', 'en');
    });
    var bahanStr = bahanInggris.join(',');

    var url = 'https://api.spoonacular.com/recipes/findByIngredients'
      + '?ingredients=' + encodeURIComponent(bahanStr)
      + '&number=20'
      + '&ranking=1'
      + '&ignorePantry=true'
      + '&apiKey=' + SPOONACULAR_API_KEY;

    var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    var code     = response.getResponseCode();

    if (code === 402) {
      return { error: true, tipe: 'quota_habis', pesan: 'Kuota pencarian resep hari ini udah habis. Coba lagi besok ya!' };
    }
    if (code !== 200) {
      return { error: true, tipe: 'network_error', pesan: 'Gagal terhubung, coba lagi.' };
    }

    var data  = JSON.parse(response.getContentText());
    var hasil = [];

    // Batas maksimal bahan tambahan yang boleh kurang dari yang dimiliki user.
    // Sudah menggunakan ignorePantry=true, jadi missing count lebih akurat.
    var MAX_BAHAN_KURANG = 5;

    // Bulk translation for used and missed ingredients to avoid timeout
    var validRecipes = [];
    var textsToTranslate = [];
    
    for (var i = 0; i < data.length; i++) {
      var item = data[i];
      var missingCount = item.missedIngredientCount || 0;
      if (missingCount > MAX_BAHAN_KURANG) continue;
      
      validRecipes.push(item);
      
      var used = (item.usedIngredients || []).map(function(b){return b.name;}).join(', ');
      var missed = (item.missedIngredients || []).map(function(b){return b.name;}).join(', ');
      textsToTranslate.push((used || '-') + ' | ' + (missed || '-'));
    }
    
    var translatedTexts = [];
    if (textsToTranslate.length > 0) {
      var bulkText = textsToTranslate.join(' || ');
      var bulkTranslated = terjemahkanTeks(bulkText, 'en', 'id');
      translatedTexts = bulkTranslated.split(/\s*\|\|\s*/);
    }

    for (var i = 0; i < validRecipes.length; i++) {
      var item = validRecipes[i];
      var missingCount = item.missedIngredientCount || 0;

      var badge = missingCount === 0
        ? 'Bisa dimasak tanpa bahan ekstra'
        : 'Perlu beli ' + missingCount + ' bahan';
        
      var transParts = (translatedTexts[i] || '- | -').split(/\s*\|\s*/);
      var usedIndo = (transParts[0] && transParts[0] !== '-') ? transParts[0] : '';
      var missedIndo = (transParts[1] && transParts[1] !== '-') ? transParts[1] : '';

      var usedIds = (item.usedIngredients || []).map(function(b){return b.id;});

      hasil.push({
        id       : item.id,
        judul    : item.title,
        gambar   : item.image || '',
        badge    : badge,
        missing  : missingCount,
        usedCount: item.usedIngredientCount || 0,
        usedIndo : usedIndo,
        missedIndo: missedIndo,
        usedIds  : usedIds
      });
    }

    // Urutkan: bahan lengkap dulu (paling sedikit kurang di atas)
    hasil.sort(function (a, b) { return a.missing - b.missing; });

    var output = { error: false, data: hasil };
    cache.put(cacheKey, JSON.stringify(output), 3600); // cache 1 jam
    return output;

  } catch (err) {
    Logger.log('cariResep error: ' + err.message);
    return { error: true, tipe: 'network_error', pesan: 'Gagal terhubung, coba lagi.' };
  }
}

// -----------------------------------------------------------------------
// cariResepByNama — cari resep dari nama makanan
// -----------------------------------------------------------------------
function cariResepByNama(namaMakanan) {
  try {
    if (!namaMakanan || namaMakanan.trim() === '') {
      return { error: true, tipe: 'input_kosong', pesan: 'Ketik nama masakan dulu ya' };
    }

    var cacheKey = 'cari_nama_' + namaMakanan.trim().toLowerCase();
    var cache    = CacheService.getScriptCache();
    var cached   = cache.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Translate ke Inggris
    var queryInggris = terjemahkanTeks(namaMakanan, 'id', 'en');

    var url = 'https://api.spoonacular.com/recipes/complexSearch'
      + '?query=' + encodeURIComponent(queryInggris)
      + '&number=20'
      + '&apiKey=' + SPOONACULAR_API_KEY;

    var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    var code     = response.getResponseCode();

    if (code === 402) {
      return { error: true, tipe: 'quota_habis', pesan: 'Kuota pencarian resep hari ini udah habis. Coba lagi besok ya!' };
    }
    if (code !== 200) {
      return { error: true, tipe: 'network_error', pesan: 'Gagal terhubung, coba lagi.' };
    }

    var data  = JSON.parse(response.getContentText());
    var hasil = [];
    var validRecipes = data.results || [];

    // Translate judul secara bulk (opsional, tapi baik untuk UI)
    var titlesToTranslate = [];
    for (var i = 0; i < validRecipes.length; i++) {
      titlesToTranslate.push(validRecipes[i].title || '');
    }
    
    var translatedTitles = [];
    if (titlesToTranslate.length > 0) {
      var bulkText = titlesToTranslate.join(' || ');
      var bulkTranslated = terjemahkanTeks(bulkText, 'en', 'id');
      translatedTitles = bulkTranslated.split(/\s*\|\|\s*/);
    }
    
    for (var i = 0; i < validRecipes.length; i++) {
      var item = validRecipes[i];
      var judulIndo = translatedTitles[i] && translatedTitles[i] !== '-' ? translatedTitles[i] : item.title;

      hasil.push({
        id       : item.id,
        judul    : judulIndo,
        gambar   : item.image || '',
        badge    : '',
        missing  : 0,
        usedCount: 0,
        usedIndo : '',
        missedIndo: '',
        usedIds  : []
      });
    }

    var output = { error: false, data: hasil };
    cache.put(cacheKey, JSON.stringify(output), 3600); // cache 1 jam
    return output;

  } catch (err) {
    Logger.log('cariResepByNama error: ' + err.message);
    return { error: true, tipe: 'network_error', pesan: 'Gagal terhubung, coba lagi.' };
  }
}


// -----------------------------------------------------------------------
// ambilDetailResep — ambil detail lengkap satu resep
// -----------------------------------------------------------------------
function ambilDetailResep(id) {
  try {
    var cacheKey = 'detail_' + id;
    var cache    = CacheService.getScriptCache();
    var cached   = cache.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    var url = 'https://api.spoonacular.com/recipes/' + id + '/information'
      + '?includeNutrition=true'
      + '&apiKey=' + SPOONACULAR_API_KEY;

    var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    var code     = response.getResponseCode();

    if (code === 402) {
      return { error: true, tipe: 'quota_habis', pesan: 'Kuota pencarian resep hari ini udah habis. Coba lagi besok ya!' };
    }
    if (code !== 200) {
      return { error: true, tipe: 'network_error', pesan: 'Gagal terhubung, coba lagi.' };
    }

    var d = JSON.parse(response.getContentText());

    // Nutrisi — ambil angka saja, jangan translate
    var nutrisi = { kalori: 0, protein: 0, lemak: 0, karbo: 0 };
    if (d.nutrition && d.nutrition.nutrients) {
      d.nutrition.nutrients.forEach(function (n) {
        var nama = n.name.toLowerCase();
        if (nama === 'calories')             nutrisi.kalori  = Math.round(n.amount);
        else if (nama === 'protein')         nutrisi.protein = Math.round(n.amount);
        else if (nama === 'fat')             nutrisi.lemak   = Math.round(n.amount);
        else if (nama === 'carbohydrates')   nutrisi.karbo   = Math.round(n.amount);
      });
    }

    // Bahan
    var bahan = (d.extendedIngredients || []).map(function (b) {
      return {
        id       : b.id,
        nama     : terjemahkanTeks(b.original || b.name),
        namaAsli : b.original || b.name
      };
    });

    // Instruksi
    var instruksiRaw = '';
    if (d.analyzedInstructions && d.analyzedInstructions.length > 0) {
      instruksiRaw = d.analyzedInstructions[0].steps
        .map(function (s) { return s.step; })
        .join('\n');
    } else {
      instruksiRaw = d.instructions || '';
    }
    // Hapus tag HTML jika ada
    instruksiRaw = instruksiRaw.replace(/<[^>]+>/g, '');

    var instruksiTeks  = instruksiRaw ? terjemahkanTeks(instruksiRaw) : '';
    var instruksiArray = instruksiTeks
      ? instruksiTeks.split('\n').filter(function (s) { return s.trim() !== ''; })
      : [];

    var judulIndo = terjemahkanTeks(d.title || '');

    var detail = {
      error      : false,
      id         : d.id,
      judul      : judulIndo,
      judulAsli  : d.title,
      gambar     : d.image || '',
      nutrisi    : nutrisi,
      bahan      : bahan,
      instruksi  : instruksiArray,
      vegetarian : d.vegetarian || false,
      vegan      : d.vegan || false,
      glutenFree : d.glutenFree || false
    };

    cache.put(cacheKey, JSON.stringify(detail), 3600);
    return detail;

  } catch (err) {
    Logger.log('ambilDetailResep error: ' + err.message);
    return { error: true, tipe: 'network_error', pesan: 'Gagal terhubung, coba lagi.' };
  }
}

// -----------------------------------------------------------------------
// terjemahkanTeks — translate EN → ID (hanya dipanggil dari backend)
// -----------------------------------------------------------------------
function terjemahkanTeks(teks, dari, ke) {
  dari = dari || 'en';
  ke   = ke   || 'id';
  if (!teks || teks.trim() === '') return teks;
  try {
    return LanguageApp.translate(teks, dari, ke);
  } catch (err) {
    Logger.log('terjemahkanTeks error: ' + err.message);
    return teks; // fallback ke teks asli jika gagal
  }
}

// -----------------------------------------------------------------------
// simpanResep — simpan resep ke Google Sheet
// -----------------------------------------------------------------------
function simpanResep(dataResep, deviceId) {
  try {
    var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    var data  = sheet.getDataRange().getValues();

    // Cek duplikat (id resep + deviceId)
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(dataResep.id) && data[i][8] === deviceId) {
        return { sukses: false, pesan: 'Resep ini sudah kamu simpan sebelumnya.' };
      }
    }

    sheet.appendRow([
      dataResep.id,
      dataResep.judul,
      dataResep.gambar,
      JSON.stringify(dataResep.bahan),
      JSON.stringify(dataResep.nutrisi),
      JSON.stringify(dataResep.instruksi),
      JSON.stringify(dataResep.filter || {}),
      new Date().toISOString(),
      deviceId
    ]);

    return { sukses: true, pesan: 'Resep berhasil disimpan!' };

  } catch (err) {
    Logger.log('simpanResep error: ' + err.message);
    return { sukses: false, pesan: 'Gagal menyimpan resep. Coba lagi.' };
  }
}

// -----------------------------------------------------------------------
// ambilResepTersimpan — baca resep milik device tertentu
// -----------------------------------------------------------------------
function ambilResepTersimpan(deviceId) {
  try {
    var sheet  = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    var data   = sheet.getDataRange().getValues();
    var hasil  = [];
    var sekarang = new Date();

    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      if (row[8] !== deviceId) continue;

      var tanggalSave = new Date(row[7]);
      var selisihMs   = sekarang - tanggalSave;
      var selisihHari = Math.floor(selisihMs / (1000 * 60 * 60 * 24));
      var keteranganWaktu = selisihHari === 0
        ? 'disimpan hari ini'
        : 'disimpan ' + selisihHari + ' hari lalu';

      hasil.push({
        rowIndex       : i + 1, // 1-indexed, dipakai saat hapus
        id             : row[0],
        judul          : row[1],
        gambar         : row[2],
        bahan          : safeParseJSON(row[3], []),
        nutrisi        : safeParseJSON(row[4], {}),
        instruksi      : safeParseJSON(row[5], []),
        filter         : safeParseJSON(row[6], {}),
        tanggalSave    : row[7],
        keteranganWaktu: keteranganWaktu
      });
    }

    return { error: false, data: hasil };

  } catch (err) {
    Logger.log('ambilResepTersimpan error: ' + err.message);
    return { error: true, pesan: 'Gagal memuat resep tersimpan.' };
  }
}

// -----------------------------------------------------------------------
// hapusResepTersimpan — hapus satu baris resep milik device
// -----------------------------------------------------------------------
function hapusResepTersimpan(id, deviceId) {
  try {
    var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    var data  = sheet.getDataRange().getValues();

    for (var i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0]) === String(id) && data[i][8] === deviceId) {
        sheet.deleteRow(i + 1);
        return { sukses: true };
      }
    }

    return { sukses: false, pesan: 'Resep tidak ditemukan.' };

  } catch (err) {
    Logger.log('hapusResepTersimpan error: ' + err.message);
    return { sukses: false, pesan: 'Gagal menghapus resep.' };
  }
}

// -----------------------------------------------------------------------
// setupSheet — buat header Sheet jika belum ada (jalankan sekali manual)
// -----------------------------------------------------------------------
function setupSheet() {
  var ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  var headers = sheet.getRange(1, 1, 1, 9).getValues()[0];
  if (headers[0] === '') {
    sheet.getRange(1, 1, 1, 9).setValues([[
      'id', 'judul', 'gambar', 'bahan', 'nutrisi', 'instruksi', 'filter', 'tanggal_save', 'device_id'
    ]]);
    sheet.setFrozenRows(1);
  }
  Logger.log('Sheet siap.');
}

// -----------------------------------------------------------------------
// Helper internal
// -----------------------------------------------------------------------
function safeParseJSON(str, fallback) {
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
}
