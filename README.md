# DeepRead — revisi PWA offline v4

## Masalah yang diperbaiki
Service worker sebelumnya membatalkan seluruh proses instalasi jika satu saja CDN library gagal diunduh. Akibatnya, walaupun halaman sempat dibuka dan buku sudah diimpor, service worker bisa tidak pernah aktif sehingga aplikasi gagal diluncurkan saat perangkat sudah offline.

## Perubahan v4
- Service worker tetap aktif dan menyimpan app shell meskipun salah satu CDN library gagal sementara.
- Lima library pembaca (Dexie, JSZip, PDF.js, PDF.js Worker, EPUB.js) dimirror ke URL same-origin di Cache Storage.
- Tag script menggunakan URL lokal terlebih dahulu dan fallback CDN ketika salinan lokal belum ada saat kunjungan online pertama.
- PDF.js menggunakan worker same-origin setelah halaman dikendalikan Service Worker.
- Cache versi dinaikkan ke `deepread-pwa-v4`.
- Pengaturan `Aa` pada pembaca EPUB menyediakan tombol miringkan teks dan menyimpan preferensi pengguna.
- Tidak menghapus IndexedDB, buku, catatan, atau progres membaca.

## Prosedur tes
1. Deploy commit/PR ini ke GitHub Pages.
2. Buka aplikasi saat online dan tunggu beberapa detik.
3. Muat ulang satu kali agar halaman berada di bawah kendali Service Worker terbaru.
4. Di Chrome Android, buka info situs > penyimpanan dan pastikan jangan menghapus data situs.
5. Aktifkan mode pesawat lalu buka URL atau ikon DeepRead.
6. Pastikan halaman tampil, daftar buku lama muncul, PDF dapat dibaca, dan progres tetap tersimpan.

## Catatan
Service Worker hanya dapat dipasang setelah situs dibuka setidaknya sekali dalam keadaan online. Jika sebuah CDN tidak dapat diakses selama persiapan, app shell tetap dapat dipasang; library yang belum tersimpan akan dicoba lagi saat permintaan berikutnya ketika online. Pengujian mode pesawat pada perangkat nyata tetap diperlukan.
