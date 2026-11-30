/* ==========================================================================
   config.js — Konfigurasi situs statis Pondok Pesantren Sirojul Ulum
   As-Sarqowi (migrasi Supabase + GitHub + Cloudflare Pages).
   DRAF — 30 Nov 2026. Menggantikan CFG yang dulu disuntik server oleh
   Code.gs (doGet) di Google Apps Script.

   TERISI 30 Nov 2026:
   - SUPABASE_URL dan SUPABASE_ANON_KEY dari dashboard proyek Supabase
     (Settings > API). Kunci ANON aman tampil di browser; JANGAN pernah
     menaruh service_role key di file ini.
   - URL di objek ASSETS sudah URL publik Storage (satu tempat saja —
     CFG di bawah otomatis ikut berubah karena dibangun dari ASSETS).
   ========================================================================== */

/* --- Kunci Supabase (placeholder — isi dari dashboard proyek) --- */
var SUPABASE_URL = 'https://prbnetgagviszdxqxlcw.supabase.co';
var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InByYm5ldGdhZ3Zpc3pkeHF4bGN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5OTIwNTEsImV4cCI6MjExMTU2ODA1MX0.Q1UYXbqMaWq83THURnqmuU-xrC5PRjij-XM_59PXF30';

/* --- ASSETS: semua URL media situs --------------------------------------
   URL publik Supabase Storage (bucket "site-assets", proyek
   prbnetgagviszdxqxlcw). Ke-17 file diunggah 30 Nov 2026; URL lh3
   Google Drive lama sudah tidak dipakai lagi di situs ini.
   ---------------------------------------------------------------------- */
var ASSETS = {
  /* Peran utama (dipakai juga sebagai entri galeri) */
  logo: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/logo/logo-pesantren-sirojul-ulum-as-sarqowi.jpg',
  hero: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/hero/gedung-pesantren.jpg',
  pengasuh: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/pengasuh/kh-chofi.jpg',
  papanNama: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/papan-nama/papan-nama-pesantren.jpg',

  /* Galeri: 11 foto asli (judul & kategori persis dari CONFIG Code.gs) */
  galeri: [
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/hero/gedung-pesantren.jpg', judul: 'Gedung Pesantren', kategori: 'Fasilitas' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/papan-nama/papan-nama-pesantren.jpg', judul: 'Papan Nama Pesantren', kategori: 'Fasilitas' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/kegiatan-belajar-madrasah-diniyah.jpg', judul: 'Kegiatan Belajar Madrasah Diniyah', kategori: 'Madrasah Diniyah' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/kegiatan-madrasah-diniyah-2.jpg', judul: 'Kegiatan Madrasah Diniyah', kategori: 'Madrasah Diniyah' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/kegiatan-membaca-salawat.jpg', judul: 'Kegiatan Membaca Salawat', kategori: 'Kegiatan Santri' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/pembelajaran-tpq.jpg', judul: 'Pembelajaran TPQ', kategori: 'TPQ' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/pembelajaran-tpq-2.jpg', judul: 'Pembelajaran TPQ', kategori: 'TPQ' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/pembelajaran-tpq-3.jpg', judul: 'Pembelajaran TPQ', kategori: 'TPQ' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/pembelajaran-tpq-4.jpg', judul: 'Pembelajaran TPQ', kategori: 'TPQ' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/wisuda-tpq-1.jpg', judul: 'Wisuda TPQ', kategori: 'TPQ' },
    { url: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/galeri/wisuda-tpq-2.jpg', judul: 'Wisuda TPQ', kategori: 'TPQ' }
  ],

  /* Sampul 4 berita (ID berita lama 1-4; URL persis dari kolom media
     Berita_Galeri). Dipakai sebagai cadangan bila kolom media_url di
     tabel berita_galeri masih kosong; sumber utama tetap tabel. */
  sampulBerita: {
    1: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/berita/tasheh-guru-yanbua.jpg',
    2: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/berita/khotmil-quran-wisuda-tahfidz-juz-30.jpg',
    3: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/berita/pensi-rtq-2026.jpg',
    4: 'https://prbnetgagviszdxqxlcw.supabase.co/storage/v1/object/public/site-assets/berita/muhadhoroh-kubro.jpg'
  }
};

/* --- CFG: bentuk yang sama persis seperti yang dulu dibuat doGet() --------
   app.js membaca CFG.galeri, CFG.waAdmin, dan CFG.rekening. Nilai statis
   di bawah ini diambil verbatim dari CONFIG Code.gs (audit 30 Nov 2026).
   ---------------------------------------------------------------------- */
var CFG = {
  nama: 'Pondok Pesantren Sirojul Ulum As-Sarqowi',
  singkat: 'Sirojul Ulum As-Sarqowi',
  yayasan: 'Yayasan Darul Ilmi Sonokembang',
  alamat: 'Dusun Sonokembang RT. 01 RW. 04, Desa Sepanjang, Kecamatan Gondanglegi, Kabupaten Malang, Jawa Timur 65174',
  waAdmin: '6282335356582',
  /* [ISI DULU] Rekening wakaf/infaq — jangan isi nomor karangan. */
  rekening: {
    bank: '[NAMA BANK]',
    nomor: '[NOMOR REKENING]',
    atasNama: '[ATAS NAMA]'
  },
  sosmed: {
    youtube: 'https://www.youtube.com/@darulilmi_sonokembang',
    instagram: 'https://www.instagram.com/ppsirojululumassarqowi/',
    tiktok: 'https://www.tiktok.com/@ppsirojululumassarqowi'
  },
  mapsEmbed: 'https://www.google.com/maps?q=Pondok%20Pesantren%20Sirojul%20Ulum%20As-Sarqowi%2C%20Sonokembang%2C%20Sepanjang%2C%20Gondanglegi%2C%20Kabupaten%20Malang%2C%20Jawa%20Timur%2065174&output=embed',
  logoUrl: ASSETS.logo,
  heroUrl: ASSETS.hero,
  pengasuhUrl: ASSETS.pengasuh,
  papanNamaUrl: ASSETS.papanNama,
  galeri: ASSETS.galeri
};
