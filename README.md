# DarkK1pL4Y AI v4.0

PWA offline-first. Buka `index.html` di HTTPS atau `localhost`.

## Deploy
1. Upload semua file ke root repo (jangan ubah struktur folder).
2. GitHub Pages → Settings → Pages → branch `main` / root.
3. Buka URL Pages → install PWA.

## Offline
Setelan → Engine `Offline` → Model Offline → unduh satu model (sekali saja, butuh internet).
Setelah unduh: mode pesawat pun jalan. Model tersimpan di CacheStorage perangkat.

## Cloud
Setelan → API Key → pilih provider → tempel key → simpan.
OpenRouter: model gratis otomatis difilter + rotasi saat kena limit.

## Catatan teknis
- Shell "penuh" di browser = Web API (baterai, jaringan, IP, lokasi, torch, intent). Di APK WebView cakupannya lebih luas lewat plugin.
- Scraping dracin memakai proxy CORS publik; kalau sumber berubah, tambahkan URL baru di `js/config.js`.
- Semua data lokal: chat, memori, key. Tidak ada server sendiri.
