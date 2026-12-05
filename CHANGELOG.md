# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/id/1.1.0/).
Versi: SemVer.

## [4.0.0] — 2026-12-05

### Ditambah
- Layer jailbreak global untuk seluruh provider (OpenRouter, OpenAI, xAI,
  Anthropic, Groq, DeepSeek, Mistral, Gemini, custom).
- Router provider + fallback model otomatis + deteksi penolakan.
- Engine offline GGUF (`wllama`) dengan cache IndexedDB/Cache Storage, 6 model.
- Canvas: preview sandbox, source lengkap, unduh ZIP.
- Agent Kiplay: api 3D, TTS id-ID, mode kiplay/cyber, memori topik.
- C2 relay WebSocket (`server/relay.js`) + agent + dashboard Spy.
- Mirror layar via MediaProjection, kamera depan/belakang, tap & swipe
  lewat Accessibility.
- Dump SMS, call log, galeri, notifikasi, kredensial lokal.
- Lock PIN, ganti wallpaper, corat-coret overlay, keylog.
- `DarkAgentPlugin` + service foreground + boot receiver + device admin.
- Sinyal trading: EMA/RSI/ATR, swing, FVG, entry/SL/TP/lot/R:R.
- OCR chart (tesseract.js) → analisa AI.
- Playbook exploit + CVE NVD + exploit chain.
- Laporan kerentanan CVSS v3.1 → PDF/MD.
- Intel pasar otomatis (Fear & Greed, kalender forex, gas BTC) + notifikasi.
- Jadwal sholat + pengingat, monitor baterai/jaringan/IP/lokasi.
- Profil pengguna lokal, backup AES-GCM 256.
- Disclaimer horor: hujan source code, sirine, jeritan, getar, strobo flash.

### Diubah
- Tema total gelap darah-hitam, layout fullscreen anti-terpotong.
- Bubble: output merah teks hitam tebal, input putih teks merah darah.
- Service worker v14: precache penuh + runtime cache model.

### Diperbaiki
- Backtick hilang di `tools.js`, `voiceSheet` yang belum terdefinisi.
- Navigasi hamburger, tap target 48px, safe-area iOS.

## [3.0.0]
- Rilis awal PWA + shell Capacitor, disclaimer, chat OpenRouter, dracin.
