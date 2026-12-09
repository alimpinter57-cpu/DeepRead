# DeepRead PWA

## Isi
- `index.html`: aplikasi DeepRead yang sudah ditambahkan metadata PWA dan tombol instalasi.
- `sw.js`: cache app shell dan pustaka PDF/EPUB untuk penggunaan offline.
- `manifest.webmanifest` dan `icons/`: identitas aplikasi saat dipasang.

## Deploy ke GitHub Pages / hosting HTTPS
1. Ekstrak seluruh isi folder ini.
2. Letakkan `index.html`, `sw.js`, `manifest.webmanifest`, dan folder `icons/` pada direktori yang sama di repository/hosting.
3. Aktifkan GitHub Pages (atau hosting HTTPS).
4. Buka URL aplikasi saat online satu kali dan tunggu service worker selesai terpasang.
5. Di Chrome Android, gunakan tombol **Pasang** jika muncul, atau menu browser → **Tambahkan ke layar utama**.
6. Setelah itu, buka aplikasi dari ikon saat offline.

## Catatan penting
- PWA tidak dapat diunduh dan disiapkan secara offline dari kunjungan pertama. Perangkat harus membuka URL online sekali agar file aplikasi dan pustaka pembaca tersimpan.
- Buku PDF/EPUB dan progres disimpan di IndexedDB perangkat/browser. Data tidak otomatis tersinkron ke perangkat lain.
- Jangan hapus data situs/browser jika ingin mempertahankan buku lokal. Gunakan fitur cadangan DeepRead secara berkala.
- Service worker hanya berjalan pada HTTPS (GitHub Pages mendukung HTTPS) atau localhost.
- Setelah memperbarui aplikasi, naikkan konstanta `VERSION` di `sw.js` agar cache lama diganti.
