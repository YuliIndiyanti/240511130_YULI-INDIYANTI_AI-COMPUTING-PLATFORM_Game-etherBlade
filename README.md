# AetherBlade — 3D Fantasy Action Platformer

Game platformer aksi 2D *side-scrolling* berbasis **HTML5 Canvas** dan **Vanilla ES Modules** tanpa framework eksternal.

## Cara Menjalankan
1. Buka terminal di folder project ini.
2. Jalankan server lokal (pilih salah satu):
   - Python no-cache server: `python tools/serve.py 8081` lalu buka `http://127.0.0.1:8081/`
   - Atau gunakan **VS Code Live Server** pada `index.html`.

## Konfigurasi Awal (`settings.json`)
Edit file `settings.json` di folder root untuk mengatur pilihan awal:
- `hero`: hero default saat membuka pemilihan karakter (`"kael"` | `"lyra"` | `"nyx"`)
- `startSpell`: sihir awal (`"auto"` mengikuti hero, atau `"arcane"` | `"ice"` | `"dagger"`)
- `music`: musik latar (`true` | `false`)
- `sound`: efek suara (`true` | `false`)

## Struktur Folder
- `index.html`, `style.css`: halaman web utama, HUD responsif, dan modal UI
- `settings.json`: konfigurasi hero, sihir, dan audio awal
- `js/main.js`: *game loop*, input combat/movement, kamera, dan state permainan
- `js/assets.js`: *loader* `assets/processed/manifest.json` & helper `buildFrames()`
- `js/sprites.js`: animasi sprite berbasis anchor & bayangan karakter (`drawGroundShadow`)
- `js/audio.js`: mesin *Web Audio API* prosedural untuk SFX dan BGM per arena
- `js/coins.js`: spawn & render koin (mengumpulkan semua koin membuka Exit Gate)
- `js/enemies.js`: factory musuh, spawn patroli/platform/boss, & render musuh
- `js/projectiles.js` + `js/projectiles/*.js`: registri mantra (`arcane`, `ice`, `dagger`)
- `js/heroes/*.js` + `js/styles.js`: konfigurasi 3 hero (`Kael`, `Lyra`, `Nyx`)
- `js/heroSelect.js`: UI pemilihan hero
- `js/potion.js`, `js/terrain.js`, `js/portal.js`, `js/effects.js`: potion, background/platform/tangga, Exit Gate, dan efek partikel
- `js/engine/entities.js`, `js/engine/physics.js`: *hitbox* aktor dan fisika platform
- `levels/<nama>.js` & `levels/<nama>.assets.js`: data koordinat lantai/platform/musuh & aset per arena
- `levels/index.js`: urutan arena (wajib dimainkan berurutan mulai Level 1)
- `assets/processed/`: sprite PNG siap pakai, GIF animasi (`gifs/`), dan background 1920×1080
- `assets/v2/`: sumber *sprite sheet* & background resolusi asli

## Pilihan Hero & Arena
- **3 Hero:** `Kael · Arcane Blade` (Arcane Orb), `Lyra · Frost Valkyrie` (Frost Bolt), `Nyx · Shadow Assassin` (Shadow Dagger). Semua sihir dapat diganti kapan saja dengan tombol `Q`.
- **5 Arena (berurutan dari Level 1):**
  1. **Forest** — Sunlit Emerald Forest (`Boss: Shadow Vanguard`)
  2. **Cave** — Crystal Cave (`Boss: Abyssal Crystal Knight`)
  3. **Dungeon** — Ancient Dungeon (`Boss: Obsidian Dreadlord`)
  4. **Sakura** — Enchanted Sakura Shrine (`Boss: Crimson Blossom Ronin`)
  5. **Sky** — Celestial Sky Sanctum (`Boss: Astral Eclipse Sovereign`)

## Kontrol
- `A` / `D` atau `←` / `→`: bergerak (`Shift` untuk jalan pelan)
- `Space` / `W` / `↑`: lompat, *double jump*, atau panjat tangga
- `K` / `Z` / Klik Kiri: tebasan pedang
- `F` / `J` / `X` / Klik Kanan: tembak sihir
- `Q`: ganti sihir (`Arcane Orb`, `Frost Bolt`, `Shadow Dagger`)
- `L`: bertahan / *shield block*
- `P` / `Esc`: jeda (*pause*) · `M`: bisu audio · `B`: bisu musik

## Menambah Level Baru
1. Siapkan background 16:9 lalu proses menjadi `1920×1080` di `assets/processed/backgrounds/<nama>.jpg`.
2. Buat `levels/<nama>.assets.js` dan `levels/<nama>.js` dengan menyalin `levels/sakura.assets.js` dan `levels/sakura.js`.
3. Daftarkan level baru pada `levels/index.js`.
