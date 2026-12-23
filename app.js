
/* ==========================================================================
   app.js — Logika SPA, data dinamis, kompresi gambar, PSB, PDF, WA.
   Versi statis (migrasi Supabase): data dibaca dari Supabase, form PSB dan
   alumni dikirim lewat Supabase JS client. CFG dan kunci Supabase berasal
   dari config.js. Tidak ada lagi pemanggilan Apps Script.
   ========================================================================== */
var DATA = { stats: {}, berita: [], agenda: [], galeriFoto: null, rekening: null };
var PSB_TERAKHIR = null;
var FILTER_AKTIF = 'Semua';

/* ---------------- Supabase ----------------
   URL & anon key diisi di config.js. Bila masih placeholder, muatData()
   menampilkan keadaan kosong seperti saat layanan belum terhubung —
   situs statis tetap tampil normal. */
var supabaseClient = null;
if (typeof window.supabase !== 'undefined' && typeof SUPABASE_URL !== 'undefined'
    && SUPABASE_URL && SUPABASE_URL.indexOf('ISI_') !== 0) {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

function $(id){ return document.getElementById(id); }
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function toast(pesan){
  var t = $('toast'); t.textContent = pesan; t.classList.remove('hidden');
  clearTimeout(t._timer); t._timer = setTimeout(function(){ t.classList.add('hidden'); }, 3500);
}

/* ---------------- Navigasi SPA (hash routing) ---------------- */
var HALAMAN = ['beranda','profil','pendidikan','psb','informasi','galeri','alumni','kontak'];
function goPage(page){
  if (HALAMAN.indexOf(page) === -1) page = 'beranda';
  HALAMAN.forEach(function(p){
    var el = $('page-' + p); if (el) el.classList.toggle('aktif', p === page);
  });
  var navPage = page === 'galeri' ? 'informasi' : page; /* Galeri adalah sub menu Informasi */
  document.querySelectorAll('[data-nav]').forEach(function(a){
    a.classList.toggle('aktif', a.getAttribute('data-nav') === navPage);
  });
  if (location.hash !== '#' + page) history.replaceState(null, '', '#' + page);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function bukaTab(group, tab){
  document.querySelectorAll('[data-tabgroup="' + group + '"] .tab-btn').forEach(function(b){
    b.classList.toggle('aktif', b.getAttribute('data-tab') === tab);
  });
  document.querySelectorAll('[data-panel^="' + group + '-"]').forEach(function(p){
    p.classList.toggle('hidden', p.getAttribute('data-panel') !== group + '-' + tab);
  });
}
function scrollKe(id){ var el = $(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function toggleDrawer(buka){ $('drawer').classList.toggle('hidden', !buka); }
function toggleFaq(btn){ btn.closest('.faq-item').classList.toggle('terbuka'); }
function bukaModal(id){ $(id).classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
function tutupModal(id){ $(id).classList.add('hidden'); document.body.style.overflow = ''; }

/* Drawer HP: bangun tautan dari menu desktop */
(function isiDrawer(){
  var tautan = [
    ['Beranda','beranda'], ['Profil','profil'], ['Pendidikan','pendidikan'],
    ['Informasi','informasi'], ['Galeri','galeri',1], ['Alumni','alumni'], ['Kontak & Donasi','kontak']
  ];
  $('drawer-links').innerHTML = tautan.map(function(t){
    var sub = !!t[2];
    var cls = sub ? 'py-2 border-b border-slate-100 pl-5 text-sm text-slate-500' : 'py-2.5 border-b border-slate-100';
    var lbl = sub ? '└ ' + t[0] : t[0];
    return '<a href="#' + t[1] + '" class="' + cls + '" ' +
      'onclick="toggleDrawer(false);goPage(\'' + t[1] + '\')">' + lbl + '</a>';
  }).join('');
})();

/* ---------------- Muat data dinamis dari Supabase ---------------- */
/* Format tanggal ISO (YYYY-MM-DD) menjadi "8 Oktober 2026" tanpa
   pergeseran zona waktu (dipotong per komponen, bukan lewat Date). */
var BULAN_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function fmtTanggalID(iso){
  if (!iso) return '';
  var p = String(iso).slice(0, 10).split('-');
  if (p.length !== 3) return String(iso);
  return parseInt(p[2], 10) + ' ' + (BULAN_ID[parseInt(p[1], 10) - 1] || '') + ' ' + p[0];
}
function muatData(){
  if (!supabaseClient) {
    tampilkanKosong();
    return;
  }
  Promise.all([
    supabaseClient.from('berita_galeri')
      .select('id, tanggal_display, tanggal_sort, judul, kategori, ringkasan, isi_konten, media_url')
      .order('tanggal_sort', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false }),
    supabaseClient.from('agenda_kalender')
      .select('tanggal_mulai, tanggal_selesai, kategori, nama_kegiatan, keterangan')
      .order('tanggal_mulai', { ascending: true }),
    supabaseClient.from('pengaturan_statistik').select('kunci, nilai'),
    supabaseClient.from('galeri_assets')
      .select('storage_path, judul, kategori, urutan')
      .eq('peran', 'galeri').order('urutan', { ascending: true }),
    supabaseClient.from('site_config').select('kunci, nilai')
      .in('kunci', ['rekening_bank', 'rekening_nomor', 'rekening_atas_nama'])
  ]).then(function(hasil){
    var b = hasil[0], a = hasil[1], s = hasil[2], g = hasil[3], r = hasil[4];
    if (b.error) throw b.error;
    if (a.error) throw a.error;
    DATA.berita = (b.data || []).map(function(r){
      return { id: r.id, tanggal: r.tanggal_display || fmtTanggalID(r.tanggal_sort),
        judul: r.judul, kategori: r.kategori, ringkasan: r.ringkasan,
        isi: r.isi_konten, media: r.media_url };
    });
    DATA.agenda = (a.data || []).map(function(r){
      return { mulai: fmtTanggalID(r.tanggal_mulai), selesai: fmtTanggalID(r.tanggal_selesai),
        kategori: r.kategori, nama: r.nama_kegiatan, keterangan: r.keterangan };
    });
    DATA.stats = {};
    (s.data || []).forEach(function(r){ if (r.kunci) DATA.stats[r.kunci] = r.nilai; });
    /* Galeri & rekening dikelola lewat CMS (admin.html). Bila gagal dimuat,
       situs tetap memakai daftar foto bawaan config.js dan arahan WhatsApp. */
    if (!g.error && g.data && g.data.length) DATA.galeriFoto = g.data;
    if (!r.error && r.data) {
      var rek = {};
      r.data.forEach(function(x){ rek[x.kunci] = (x.nilai || '').trim(); });
      if (rek.rekening_bank && rek.rekening_nomor && rek.rekening_atas_nama &&
          rek.rekening_nomor.indexOf('[') !== 0) {
        DATA.rekening = { bank: rek.rekening_bank, nomor: rek.rekening_nomor, atasNama: rek.rekening_atas_nama };
      }
    }
    renderStatistik(); renderKabar(); renderInfo(); renderGaleriBeranda(); renderGaleri(); renderAgenda(); tampilkanRekening();
  }).catch(function(err){
    tampilkanKosong();
    console.error('muatData Supabase gagal:', err);
  });
}
function tampilkanKosong(){
  renderStatistik(); renderKabar(); renderInfo(); renderGaleri(); renderAgenda();
}

function renderStatistik(){
  // Bagian statistik dihapus dari situs 25 Nov 2026.
  // Data tetap di tabel pengaturan_statistik, hanya tidak ditampilkan.
  return;
}

/* ---------------- Berita / Kajian / Galeri ---------------- */
function chipKategori(k){
  var map = { 'Berita':'chip-berita', 'Kegiatan':'chip-berita', 'Kajian':'chip-kajian', 'Galeri':'chip-galeri',
    'Libur':'chip-libur', 'Sambangan':'chip-sambangan', 'Ujian':'chip-ujian', 'Umum':'chip-umum' };
  return '<span class="chip ' + (map[k] || 'chip-umum') + '">' + esc(k || 'Umum') + '</span>';
}
function youtubeId(url){
  if (!url) return null;
  var m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
function kartuBerita(b, i){
  var yid = youtubeId(b.media);
  var media = '';
  if (yid) {
    media = '<div class="aspect-video"><iframe class="w-full h-full" src="https://www.youtube.com/embed/' + yid +
      '" title="' + esc(b.judul) + '" loading="lazy" allowfullscreen></iframe></div>';
  } else if (b.media) {
    media = '<img src="' + esc(b.media) + '" alt="' + esc(b.judul) +
      '" class="w-full h-44 object-cover" loading="lazy">';
  } else {
    media = '<div class="w-full h-44 bg-hijau flex items-center justify-center">' +
      '<span class="font-arab text-3xl text-[#E7C766]">&#1587;&#1585;&#1575;&#1580; &#1575;&#1604;&#1593;&#1604;&#1608;&#1605;</span></div>';
  }
  return '<article class="kartu">' + media +
    '<div class="p-5"><div class="flex items-center gap-2">' + chipKategori(b.kategori) +
    '<span class="text-xs text-slate-500">' + esc(b.tanggal || '') + '</span></div>' +
    '<h3 class="font-bold text-lg text-hijau mt-2 leading-snug">' + esc(b.judul) + '</h3>' +
    '<p class="text-sm text-slate-600 mt-1 leading-relaxed">' + esc(b.ringkasan || '') + '</p>' +
    (b.isi ? '<button class="font-bold text-hijau text-sm mt-3 underline underline-offset-4" ' +
      'onclick="bukaArtikel(' + i + ')">Baca Selengkapnya &rarr;</button>' : '') +
    '</div></article>';
}
function tanggalSingkat(t){
  var map = { 'Januari':'Jan', 'Februari':'Feb', 'Maret':'Mar', 'April':'Apr', 'Mei':'Mei',
    'Juni':'Jun', 'Juli':'Jul', 'Agustus':'Agu', 'September':'Sep', 'Oktober':'Okt',
    'November':'Nov', 'Desember':'Des' };
  return String(t || '').replace(/Januari|Februari|Maret|April|Juni|Juli|Agustus|September|Oktober|November|Desember/g,
    function(m){ return map[m]; });
}
function ikonKalender(){
  return '<svg class="w-4 h-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
}
function gambarKabar(b, kelas){
  var yid = youtubeId(b.media);
  if (b.media && !yid) {
    return '<img src="' + esc(b.media) + '" alt="' + esc(b.judul) + '" class="' + kelas + '" loading="lazy">';
  }
  return '<div class="' + kelas + ' bg-hijau flex items-center justify-center">' +
    '<span class="font-arab text-2xl text-[#E7C766]">&#1587;&#1585;&#1575;&#1580; &#1575;&#1604;&#1593;&#1604;&#1608;&#1605;</span></div>';
}
function renderKabar(){
  var el = $('kabar-list');
  var semua = DATA.berita || [];
  var empat = semua.filter(function(b){ return b.kategori !== 'Galeri'; }).slice(0, 4);
  if (!empat.length) {
    el.innerHTML = '<div class="bg-white rounded-2xl p-6 text-center text-slate-500">' +
      '<p class="font-bold text-hijau">Belum ada kabar yang diterbitkan.</p>' +
      '<p class="text-sm mt-1">Kabar dan kegiatan terbaru pesantren akan tampil di halaman ini.</p></div>';
    return;
  }
  function idx(b){ return semua.indexOf(b); }
  function tanggal(b){
    return '<span class="inline-flex items-center gap-1.5 text-slate-500">' + ikonKalender() +
      esc(tanggalSingkat(b.tanggal)) + '</span>';
  }
  function baca(b){
    return b.isi ? '<span class="inline-flex items-center gap-2 font-bold text-[#9A7418]">Baca Selengkapnya <span aria-hidden="true">&rarr;</span></span>' : '';
  }

  /* --- Ponsel & tablet: kartu geser (carousel) dengan titik penanda --- */
  var kartuPonsel = empat.map(function(b){
    return '<article class="snap-center flex-none w-[94%] sm:w-[70%] bg-white rounded-2xl p-4 flex flex-col cursor-pointer shadow-sm" onclick="bukaArtikel(' + idx(b) + ')">' +
      gambarKabar(b, 'w-full aspect-[16/9] object-cover rounded-xl') +
      '<div class="min-w-0 flex flex-col flex-1 pt-4">' +
        '<div class="flex items-center gap-3 flex-wrap">' +
          '<span class="bg-hijau text-white text-xs font-bold px-3 py-1 rounded-full">' + esc(b.kategori || 'Umum') + '</span>' +
          '<span class="text-sm">' + tanggal(b) + '</span>' +
        '</div>' +
        '<h3 class="font-extrabold text-lg leading-snug text-[#123B2E] mt-2">' + esc(b.judul) + '</h3>' +
        '<p class="text-sm text-slate-600 leading-relaxed mt-1 line-clamp-3">' + esc(b.ringkasan || '') + '</p>' +
        '<div class="mt-auto pt-3">' + baca(b) + '</div>' +
      '</div></article>';
  }).join('');
  var titik = empat.map(function(_, i){
    return '<span class="kabar-dot' + (i === 0 ? ' aktif' : '') + '"></span>';
  }).join('');
  var ponsel = '<div class="md:hidden">' +
    '<div id="kabar-geser" class="kabar-scroll flex gap-4 overflow-x-auto snap-x snap-mandatory pb-1">' + kartuPonsel + '</div>' +
    '<div id="kabar-titik" class="flex justify-center gap-2 mt-4">' + titik + '</div></div>';

  /* --- Desktop: satu kabar utama besar + daftar kabar berikutnya --- */
  var utama = empat[0];
  var daftar = empat.slice(1).map(function(b){
    return '<article class="flex gap-4 cursor-pointer group" onclick="bukaArtikel(' + idx(b) + ')">' +
      gambarKabar(b, 'w-28 h-24 flex-none object-cover rounded-xl') +
      '<div class="min-w-0">' +
        '<div class="text-sm">' + tanggal(b) + '</div>' +
        '<h3 class="font-extrabold leading-snug text-[#123B2E] mt-1 group-hover:text-hijau">' + esc(b.judul) + '</h3>' +
      '</div></article>';
  }).join('');
  var desktop = '<div class="hidden md:block bg-white rounded-2xl p-7 shadow-sm">' +
    '<div class="grid grid-cols-5 gap-8">' +
      '<article class="col-span-3 cursor-pointer group" onclick="bukaArtikel(' + idx(utama) + ')">' +
        gambarKabar(utama, 'w-full aspect-[16/9] object-cover rounded-xl') +
        '<div class="text-sm mt-4">' + tanggal(utama) + '</div>' +
        '<h3 class="font-extrabold text-2xl leading-snug text-[#123B2E] mt-1 group-hover:text-hijau">' + esc(utama.judul) + '</h3>' +
        '<p class="text-slate-600 leading-relaxed mt-2">' + esc(utama.ringkasan || '') + '</p>' +
        '<div class="mt-4">' + baca(utama) + '</div>' +
      '</article>' +
      '<div class="col-span-2 flex flex-col gap-6">' + daftar + '</div>' +
    '</div></div>';

  el.innerHTML = ponsel + desktop;

  var geser = $('kabar-geser');
  if (geser) {
    geser.addEventListener('scroll', function(){
      var kartu = geser.children[0];
      if (!kartu) return;
      var langkah = kartu.offsetWidth + 16;
      var aktif = Math.round(geser.scrollLeft / langkah);
      var dots = document.querySelectorAll('#kabar-titik .kabar-dot');
      dots.forEach(function(d, i){ d.classList.toggle('aktif', i === aktif); });
    }, { passive: true });
  }
}
function renderInfo(){
  var el = $('info-list');
  /* Halaman Informasi hanya menampilkan berita (kategori Berita/Kegiatan).
     Video Kajian dan foto Galeri pindah ke halaman Galeri. */
  var semua = (DATA.berita || []).filter(function(b){ return b.kategori !== 'Kajian' && b.kategori !== 'Galeri'; });
  var tampil = FILTER_AKTIF === 'Semua' ? semua
    : semua.filter(function(b){ return b.kategori === 'Berita' || b.kategori === 'Kegiatan'; });
  if (!tampil.length) {
    el.innerHTML = '<div class="kartu p-6 sm:col-span-2 lg:col-span-3 text-center text-slate-500">' +
      '<p class="font-bold text-hijau">Belum ada konten pada filter ini.</p>' +
      '<p class="text-sm mt-1">Kabar pada kategori ini akan tampil di halaman ini.</p></div>';
    return;
  }
  el.innerHTML = tampil.map(function(b){
    var idx = (DATA.berita || []).indexOf(b);
    return kartuBerita(b, idx < 0 ? 0 : idx);
  }).join('');
}
function filterInfo(f, btn){
  FILTER_AKTIF = f;
  document.querySelectorAll('#filter-info .tab-btn').forEach(function(b){
    b.classList.toggle('aktif', b === btn);
  });
  renderInfo();
}
function bukaArtikel(i){
  var b = (DATA.berita || [])[i]; if (!b) return;
  var yid = youtubeId(b.media);
  $('artikel-isi').innerHTML =
    '<div class="flex items-center gap-2 flex-wrap">' + chipKategori(b.kategori) +
    '<span class="text-xs text-slate-500">' + esc(b.tanggal || '') + '</span></div>' +
    '<h2 class="text-2xl font-bold text-hijau mt-2 leading-snug">' + esc(b.judul) + '</h2>' +
    (yid ? '<div class="aspect-video mt-4 rounded-xl overflow-hidden"><iframe class="w-full h-full" src="https://www.youtube.com/embed/' + yid + '" allowfullscreen></iframe></div>'
      : (b.media ? '<img src="' + esc(b.media) + '" class="w-full rounded-xl mt-4" alt="">' : '')) +
    '<div class="leading-relaxed text-slate-700 mt-4 whitespace-pre-line">' + esc(b.isi || b.ringkasan || '') + '</div>';
  bukaModal('modal-artikel');
}
function bukaLightbox(src, cap){
  $('lightbox-img').src = src; $('lightbox-img').alt = cap;
  $('lightbox-cap').textContent = cap; bukaModal('modal-lightbox');
}

/* Galeri di Beranda (6 foto pertama dari aset asli) */
function sumberGaleri(){
  if (DATA.galeriFoto && DATA.galeriFoto.length) {
    return DATA.galeriFoto.map(function(g){
      return { url: SUPABASE_URL + '/storage/v1/object/public/site-assets/' + g.storage_path,
        judul: g.judul || '', kategori: g.kategori || '' };
    });
  }
  return CFG.galeri || [];
}
function renderGaleriBeranda(){
  var semua = sumberGaleri();
  function figur(x, kelas){
    return '<figure class="galeri-item ' + kelas + '" onclick="bukaLightbox(\'' + x.url + '\',\'' + esc(x.judul).replace(/'/g, "\\'") + '\')">' +
      '<img src="' + esc(x.url) + '" alt="' + esc(x.judul) + '" loading="lazy">' +
      '<figcaption>' + esc(x.judul) + '</figcaption></figure>';
  }
  /* Ponsel: 5 foto terbaru digeser menyamping dengan titik penanda */
  var lima = semua.slice(0, 5);
  var ponsel = '<div class="md:hidden">' +
    '<div id="galeri-geser" class="kabar-scroll flex gap-4 overflow-x-auto snap-x snap-mandatory pb-1">' +
    lima.map(function(x){ return figur(x, 'snap-center flex-none w-[86%]'); }).join('') +
    '</div><div id="galeri-titik" class="flex justify-center gap-2 mt-4">' +
    lima.map(function(_, i){ return '<span class="kabar-dot' + (i === 0 ? ' aktif' : '') + '"></span>'; }).join('') +
    '</div></div>';
  /* Desktop: kisi 6 foto seperti semula */
  var desktop = '<div class="hidden md:grid md:grid-cols-3 gap-4">' +
    semua.slice(0, 6).map(function(x){ return figur(x, ''); }).join('') + '</div>';
  $('galeri-beranda').innerHTML = ponsel + desktop;
  var geser = $('galeri-geser');
  if (geser) {
    geser.addEventListener('scroll', function(){
      var kartu = geser.children[0];
      if (!kartu) return;
      var aktif = Math.round(geser.scrollLeft / (kartu.offsetWidth + 16));
      document.querySelectorAll('#galeri-titik .kabar-dot').forEach(function(d, i){
        d.classList.toggle('aktif', i === aktif);
      });
    }, { passive: true });
  }
}
renderGaleriBeranda();

/* Galeri foto + video Kajian (halaman Galeri) */
var FILTER_GALERI = 'Semua';
function filterGaleri(f, btn){
  FILTER_GALERI = f;
  document.querySelectorAll('#filter-galeri .tab-btn').forEach(function(b){
    b.classList.toggle('aktif', b === btn);
  });
  renderGaleri();
}
function renderGaleri(){
  var el = $('galeri-list'); if (!el) return;
  var foto = sumberGaleri().map(function(g){
    return { jenis: 'Foto', judul: g.judul, media: g.url };
  });
  var fotoBerita = (DATA.berita || []).filter(function(b){ return b.kategori === 'Galeri'; }).map(function(b){
    return { jenis: 'Foto', judul: b.judul, media: b.media };
  });
  var video = (DATA.berita || []).filter(function(b){ return b.kategori === 'Kajian'; }).map(function(b){
    return { jenis: 'Video', berita: b, idx: (DATA.berita || []).indexOf(b) };
  });
  var semua = foto.concat(fotoBerita).concat(video);
  var tampil = FILTER_GALERI === 'Semua' ? semua
    : semua.filter(function(x){ return x.jenis === FILTER_GALERI; });
  if (!tampil.length) {
    el.innerHTML = '<div class="kartu p-6 col-span-full text-center text-slate-500">' +
      '<p class="font-bold text-hijau">Belum ada konten pada filter ini.</p>' +
      '<p class="text-sm mt-1">Foto dan video kegiatan pesantren akan tampil di halaman ini.</p></div>';
    return;
  }
  el.innerHTML = tampil.map(function(x){
    if (x.jenis === 'Foto') {
      return '<figure class="galeri-item" onclick="bukaLightbox(\'' + x.media + '\',\'' + esc(x.judul).replace(/'/g, "\\'") + '\')">' +
        '<img src="' + esc(x.media) + '" alt="' + esc(x.judul) + '" loading="lazy">' +
        '<figcaption>' + esc(x.judul) + '</figcaption></figure>';
    }
    return kartuBerita(x.berita, x.idx < 0 ? 0 : x.idx);
  }).join('');
}
(function(){ renderGaleri(); })();

/* ---------------- Agenda / Kalender ---------------- */
function renderAgenda(){
  var tb = $('agenda-body');
  var a = DATA.agenda || [];
  if (!a.length) {
    tb.innerHTML = '<tr><td colspan="4" class="text-slate-500">Belum ada agenda yang diterbitkan.</td></tr>';
    return;
  }
  tb.innerHTML = a.map(function(x){
    var tgl = esc(x.mulai || '');
    if (x.selesai && x.selesai !== x.mulai) tgl += ' &ndash; ' + esc(x.selesai);
    return '<tr><td class="font-bold whitespace-nowrap">' + tgl + '</td><td>' + esc(x.nama) +
      '</td><td>' + chipKategori(x.kategori) + '</td><td>' + esc(x.keterangan || '') + '</td></tr>';
  }).join('');
}

/* ---------------- Kompresi gambar (client-side, HTML5 Canvas) ----------------
   Foto dari HP dikompres dulu: lebar maks. 1200px, kualitas JPEG 0.7,
   baru diubah ke Base64 dan dikirim. File PDF dilewatkan tanpa kompresi. */
function bacaFileSebagaiBase64(file){
  return new Promise(function(res, rej){
    var r = new FileReader();
    r.onload = function(){ res(String(r.result).split(',')[1]); };
    r.onerror = function(){ rej(new Error('Gagal membaca file ' + file.name)); };
    r.readAsDataURL(file);
  });
}
function kompresGambar(file){
  return new Promise(function(resolve, reject){
    if (file.type === 'application/pdf') {
      bacaFileSebagaiBase64(file).then(function(data){
        resolve({ name: file.name, mime: file.type, data: data, terkompres: false });
      }, reject);
      return;
    }
    var img = new Image();
    var url = URL.createObjectURL(file);
    img.onload = function(){
      try {
        var skala = Math.min(1, 1200 / img.width);
        var w = Math.round(img.width * skala), h = Math.round(img.height * skala);
        var kanvas = document.createElement('canvas');
        kanvas.width = w; kanvas.height = h;
        kanvas.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        var dataUrl = kanvas.toDataURL('image/jpeg', 0.7);
        resolve({ name: file.name.replace(/\.[^.]+$/, '') + '.jpg',
          mime: 'image/jpeg', data: dataUrl.split(',')[1], terkompres: true,
          asal: Math.round(file.size / 1024), hasil: Math.round(dataUrl.length * 0.75 / 1024) });
      } catch (e) { URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = function(){ URL.revokeObjectURL(url); reject(new Error('File gambar tidak dapat dibaca: ' + file.name)); };
    img.src = url;
  });
}
/* Info ukuran file di bawah tiap input berkas PSB */
['psb-kk', 'psb-akta', 'psb-foto'].forEach(function(id){
  var input = $(id);
  if (!input) return;
  input.addEventListener('change', function(){
    var info = input.closest('div').querySelector('[data-kompres-info]');
    var f = input.files && input.files[0];
    if (!f || !info) return;
    if (f.type === 'application/pdf') { info.textContent = 'PDF ' + Math.round(f.size / 1024) + ' KB — dikirim apa adanya.'; return; }
    info.textContent = 'Dipilih: ' + Math.round(f.size / 1024) + ' KB — akan dikompres (maks. 1200px, JPEG 0.7) sebelum dikirim.';
  });
});

/* ---------------- Formulir PSB ---------------- */
/* ---------------- PSB via Supabase ----------------
   Alur: (1) minta nomor pendaftaran dari sequence Postgres
   (fungsi next_psb_no), (2) unggah 3 berkas ke bucket PRIVAT
   psb-documents, (3) simpan baris ke psb_registrations.
   Berkas TIDAK bisa dibaca publik (bucket privat, tanpa policy SELECT).
   Catatan: bila insert gagal setelah berkas terunggah, berkas menjadi
   yatim di bucket — Edge Function adalah pengerasan berikutnya. */
function slugNama(nama){
  return String(nama).toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 40) || 'santri';
}
function extDariMime(mime, name){
  if (name && /\.(jpe?g|png|pdf)$/i.test(name)) {
    return name.match(/\.(jpe?g|png|pdf)$/i)[0].toLowerCase();
  }
  if (mime === 'image/png') return '.png';
  if (mime === 'application/pdf') return '.pdf';
  return '.jpg';
}
function base64KeBlob(b64, mime){
  var bin = atob(b64);
  var arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime || 'image/jpeg' });
}
function kirimPSBKeSupabase(form, berkas){
  if (!supabaseClient) {
    return Promise.reject(new Error('Layanan pendaftaran belum terhubung. Silakan hubungi panitia PSB.'));
  }
  var wajib = ['nama', 'nik', 'tempatLahir', 'tanggalLahir', 'jenisKelamin',
    'jenjang', 'namaAyah', 'namaIbu', 'noWa', 'alamat'];
  for (var i = 0; i < wajib.length; i++) {
    if (!form[wajib[i]] || String(form[wajib[i]]).trim() === '') {
      return Promise.reject(new Error('Kolom wajib belum lengkap: ' + wajib[i]));
    }
  }
  if (!/^[0-9]{16}$/.test(String(form.nik))) {
    return Promise.reject(new Error('NIK harus 16 digit angka.'));
  }
  return supabaseClient.rpc('next_psb_no').then(function(r){
    if (r.error) throw r.error;
    var no = r.data;
    var prefix = no + '_' + slugNama(form.nama);
    var daftar = [
      { berkas: berkas[0], akhir: '_KK' },
      { berkas: berkas[1], akhir: '_Akta' },
      { berkas: berkas[2], akhir: '_Foto' }
    ];
    var janjiUnggah = daftar.map(function(item){
      var namaFile = prefix + item.akhir + extDariMime(item.berkas.mime, item.berkas.name);
      return supabaseClient.storage.from('psb-documents')
        .upload(namaFile, base64KeBlob(item.berkas.data, item.berkas.mime),
          { contentType: item.berkas.mime || 'image/jpeg', upsert: false })
        .then(function(u){
          if (u.error) throw u.error;
          return u.data.path;
        });
    });
    return Promise.all(janjiUnggah).then(function(paths){
      return supabaseClient.from('psb_registrations').insert([{
        no_pendaftaran: no,
        nama_santri: form.nama,
        nik: String(form.nik),
        tempat_lahir: form.tempatLahir,
        tanggal_lahir: form.tanggalLahir,
        jenis_kelamin: form.jenisKelamin,
        jenjang: form.jenjang,
        nama_ayah: form.namaAyah,
        nama_ibu: form.namaIbu,
        no_wa: String(form.noWa),
        alamat: form.alamat,
        file_kk_path: paths[0],
        file_akta_path: paths[1],
        file_foto_path: paths[2],
        status_verifikasi: 'Belum Diverifikasi'
      }]).then(function(ins){
        if (ins.error) throw ins.error;
        return { ok: true, noPendaftaran: no };
      });
    });
  });
}

function kirimPSB(e){
  e.preventDefault();
  var btn = $('psb-submit'), status = $('psb-status');
  btn.disabled = true; btn.textContent = 'Mengompres & mengirim...';
  status.textContent = 'Mohon tunggu — foto berkas sedang dikompres di HP Anda.';
  status.className = 'text-sm font-semibold mt-4 text-hijau';

  var ambil = function(id){ return $(id).value.trim(); };
  var form = {
    nama: ambil('psb-nama'), nik: ambil('psb-nik'), tempatLahir: ambil('psb-tempat'),
    tanggalLahir: ambil('psb-tgl'), jenisKelamin: ambil('psb-jk'), jenjang: ambil('psb-jenjang'),
    namaAyah: ambil('psb-ayah'), namaIbu: ambil('psb-ibu'),
    noWa: ambil('psb-wa'), alamat: ambil('psb-alamat')
  };
  Promise.all([
    kompresGambar($('psb-kk').files[0]),
    kompresGambar($('psb-akta').files[0]),
    kompresGambar($('psb-foto').files[0])
  ]).then(function(berkas){
    return kirimPSBKeSupabase(form, berkas);
  }).then(function(res){
    selesaiPSB(res, form, btn, status);
  }).catch(function(err){ gagalPSB(err && err.message, btn, status); });
  return false;
}
function gagalPSB(pesan, btn, status){
  btn.disabled = false; btn.textContent = 'Kirim Pendaftaran';
  status.textContent = 'Gagal: ' + (pesan || 'Terjadi kesalahan. Coba lagi atau hubungi panitia via WhatsApp.');
  status.className = 'text-sm font-semibold mt-4 text-red-600';
}
function selesaiPSB(res, form, btn, status){
  btn.disabled = false; btn.textContent = 'Kirim Pendaftaran';
  if (!res || !res.ok) { gagalPSB(res && res.pesan, btn, status); return; }
  PSB_TERAKHIR = { no: res.noPendaftaran, form: form,
    tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) };
  $('cetak-no').textContent = res.noPendaftaran;
  $('cetak-nama').textContent = form.nama;
  $('cetak-ttl').textContent = form.tempatLahir + ', ' +
    new Date(form.tanggalLahir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  $('cetak-jk').textContent = form.jenisKelamin;
  $('cetak-jenjang').textContent = form.jenjang;
  $('cetak-ortu').textContent = form.namaAyah + ' & ' + form.namaIbu;
  $('cetak-wa').textContent = form.noWa;
  $('cetak-tgl').textContent = PSB_TERAKHIR.tanggal;
  var pesanWA = 'Assalamu\'alaikum, saya mengonfirmasi pendaftaran santri baru.%0A%0A' +
    'No. Pendaftaran: ' + encodeURIComponent(res.noPendaftaran) + '%0A' +
    'Nama Santri: ' + encodeURIComponent(form.nama) + '%0A' +
    'Jenjang: ' + encodeURIComponent(form.jenjang) + '%0A' +
    'Orang Tua: ' + encodeURIComponent(form.namaAyah + ' & ' + form.namaIbu) + '%0A' +
    'No. WA: ' + encodeURIComponent(form.noWa) + '%0A' +
    'Tanggal Daftar: ' + encodeURIComponent(PSB_TERAKHIR.tanggal);
  $('btn-wa-konfirmasi').href = 'https://wa.me/' + CFG.waAdmin + '?text=' + pesanWA;
  status.textContent = 'Berhasil! Nomor pendaftaran: ' + res.noPendaftaran;
  status.className = 'text-sm font-semibold mt-4 text-hijau';
  $('form-psb').reset();
  document.querySelectorAll('[data-kompres-info]').forEach(function(el){ el.textContent = ''; });
  bukaModal('modal-sukses');
}

/* ---------------- Kartu Bukti PDF (jsPDF, client-side) ---------------- */
function unduhKartuPDF(){
  if (!PSB_TERAKHIR) { toast('Isi dan kirim formulir PSB dulu.'); return; }
  try {
    var doc = new window.jspdf.jsPDF();
    var f = PSB_TERAKHIR.form, x = 20, y = 22;
    doc.setFillColor(15, 76, 58); doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
    doc.text('Kartu Bukti Pendaftaran Santri Baru', x, 13);
    doc.setFontSize(10); doc.setFont('helvetica', 'normal');
    doc.text('Pondok Pesantren Sirojul Ulum As-Sarqowi - Gondanglegi, Malang', x, 21);
    doc.setDrawColor(197, 155, 39); doc.setLineWidth(1); doc.line(x, 36, 190, 36);
    doc.setTextColor(30, 41, 59); doc.setFontSize(11);
    var baris = [
      ['No. Pendaftaran', PSB_TERAKHIR.no],
      ['Nama Santri', f.nama],
      ['Tempat, Tgl. Lahir', f.tempatLahir + ', ' + new Date(f.tanggalLahir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })],
      ['Jenis Kelamin', f.jenisKelamin],
      ['Jenjang', f.jenjang],
      ['Nama Ayah', f.namaAyah],
      ['Nama Ibu', f.namaIbu],
      ['No. WhatsApp', f.noWa],
      ['Alamat', f.alamat],
      ['Tanggal Daftar', PSB_TERAKHIR.tanggal],
      ['Status', 'Belum Diverifikasi']
    ];
    y = 48;
    baris.forEach(function(b){
      doc.setFont('helvetica', 'bold'); doc.text(b[0] + ':', x, y);
      doc.setFont('helvetica', 'normal');
      doc.text(doc.splitTextToSize(String(b[1]), 110), 75, y);
      y += 10;
    });
    doc.setFontSize(9); doc.setTextColor(100, 116, 139);
    doc.text('Tunjukkan kartu ini saat verifikasi berkas ke panitia PSB.', x, y + 8);
    doc.save('Kartu-PSB-' + PSB_TERAKHIR.no + '.pdf');
  } catch (err) {
    toast('Gagal membuat PDF: ' + err.message);
  }
}

/* ---------------- Formulir Alumni ---------------- */
function kirimAlumni(e){
  e.preventDefault();
  var btn = $('alumni-submit'), status = $('alumni-status');
  btn.disabled = true; btn.textContent = 'Menyimpan...';
  var form = { nama: $('al-nama').value.trim(), tahunLulus: $('al-tahun').value.trim(),
    jenjang: $('al-jenjang').value, domisili: $('al-domisili').value.trim(),
    profesi: $('al-profesi').value.trim(), noWa: $('al-wa').value.trim() };
  if (!supabaseClient) {
    btn.disabled = false; btn.textContent = 'Simpan Data Alumni';
    status.textContent = 'Layanan belum terhubung. Silakan hubungi panitia.';
    status.className = 'text-sm font-semibold mt-4 text-red-600';
    return false;
  }
  var tahun = parseInt(form.tahunLulus, 10);
  if (!/^[0-9]{4}$/.test(String(form.tahunLulus)) || isNaN(tahun)) {
    btn.disabled = false; btn.textContent = 'Simpan Data Alumni';
    status.textContent = 'Gagal: Tahun lulus harus 4 digit angka (contoh: 2015).';
    status.className = 'text-sm font-semibold mt-4 text-red-600';
    return false;
  }
  supabaseClient.from('alumni').insert([{
    nama_lengkap: form.nama,
    tahun_lulus: tahun,
    jenjang_terakhir: form.jenjang,
    domisili: form.domisili,
    profesi: form.profesi || null,
    no_wa: form.noWa || null
  }]).then(function(res){
    btn.disabled = false; btn.textContent = 'Simpan Data Alumni';
    if (res.error) {
      status.textContent = 'Gagal: ' + (res.error.message || 'Terjadi kesalahan.');
      status.className = 'text-sm font-semibold mt-4 text-red-600';
    } else {
      status.textContent = 'Terima kasih! Data alumni Anda sudah tersimpan.';
      status.className = 'text-sm font-semibold mt-4 text-hijau';
      $('form-alumni').reset();
    }
  }).catch(function(err){
    btn.disabled = false; btn.textContent = 'Simpan Data Alumni';
    status.textContent = 'Gagal: ' + (err && err.message);
    status.className = 'text-sm font-semibold mt-4 text-red-600';
  });
  return false;
}

/* ---------------- Rekening wakaf (diisi admin lewat CMS) ---------------- */
function tampilkanRekening(){
  var box = $('rekening-box'), wa = $('wakaf-wa');
  if (!box || !wa) return;
  if (DATA.rekening) {
    $('rek-bank').textContent = DATA.rekening.bank;
    $('rek-nomor').textContent = DATA.rekening.nomor;
    $('rek-nama').textContent = DATA.rekening.atasNama;
    box.classList.remove('hidden');
    wa.classList.add('hidden');
  } else {
    box.classList.add('hidden');
    wa.classList.remove('hidden');
  }
}
function salinRekening(){
  var nomor = (DATA.rekening && DATA.rekening.nomor) ||
    (CFG.rekening && CFG.rekening.nomor) || '';
  if (!nomor || nomor.indexOf('[') === 0) {
    toast('Nomor rekening belum diisi pengurus.');
    return;
  }
  var bersih = nomor.replace(/[^0-9]/g, '');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(bersih).then(function(){ toast('Nomor rekening disalin: ' + bersih); });
  } else {
    var ta = document.createElement('textarea'); ta.value = bersih; document.body.appendChild(ta);
    ta.select(); try { document.execCommand('copy'); toast('Nomor rekening disalin: ' + bersih); }
    catch (e) { toast('Gagal menyalin — catat manual: ' + bersih); }
    document.body.removeChild(ta);
  }
}

/* ---------------- Inisialisasi ---------------- */
(function init(){
  $('tahun-footer').textContent = new Date().getFullYear();
  var hash = (location.hash || '#beranda').replace('#', '');
  goPage(HALAMAN.indexOf(hash) === -1 ? 'beranda' : hash);
  window.addEventListener('hashchange', function(){
    var h = location.hash.replace('#', '');
    if (HALAMAN.indexOf(h) !== -1) goPage(h);
  });
  muatData();
})();
