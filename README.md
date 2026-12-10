# DeepRead — perbaikan akses saat dibuka offline

Paket ini memperbaiki jalur utama yang bermasalah: **membuka DeepRead ketika perangkat sudah offline**, bukan hanya membaca buku setelah aplikasi terbuka.

## Perubahan
- Service worker didaftarkan lebih awal di bagian `<head>`, sehingga pemasangan cache dimulai sebelum script pembaca eksternal diminta.
- Cache app shell menggunakan URL absolut berdasarkan `serviceWorker.scope`, sehingga mendukung GitHub Pages pada alamat root maupun subfolder.
- Fallback navigasi offline mencocokkan URL aplikasi tanpa bergantung pada query string.
- Dexie, JSZip, PDF.js, PDF.js worker, dan EPUB.js diperlakukan sebagai dependensi wajib. Service worker tidak mengaktifkan versi baru sebagai siap-offline bila salah satu gagal diunduh.
- Versi cache dinaikkan ke `deepread-pwa-v3` agar cache versi sebelumnya tidak menutupi perbaikan.
- Referensi ikon disesuaikan dengan folder `icon/` yang memang ada di repository.
- Database IndexedDB dan data buku tidak dihapus atau diubah oleh service worker.

## Cara memasang
1. Deploy perubahan ini ke GitHub Pages / hosting HTTPS.
2. Saat masih online, buka DeepRead dan tunggu instalasi service worker selesai. Muat ulang satu kali.
3. Tutup tab/aplikasi, aktifkan mode pesawat, lalu buka kembali dari URL atau ikon aplikasi.

## Tes yang menentukan
- Dengan mode pesawat aktif, DeepRead harus menampilkan halaman aplikasi, bukan halaman error browser.
- Perpustakaan harus menampilkan buku yang sudah tersimpan di perangkat tersebut.
- Buka PDF lama dan pindah halaman; lakukan juga untuk EPUB bila ada.
- Periksa catatan dan progres membaca.

## Batasan penting
- Service worker tidak dapat menyiapkan aplikasi dari kunjungan pertama yang benar-benar offline. Perangkat harus mengunjungi versi baru saat online setidaknya sekali agar cache v3 dapat dipasang.
- Data PDF/EPUB tetap lokal di IndexedDB browser/origin. Jangan hapus data situs atau penyimpanan browser; hal itu dapat menghapus buku.
- Jika service worker v3 gagal dipasang karena CDN gagal diakses saat persiapan, versi lama tetap aktif. Sambungkan internet dan muat ulang untuk mencoba lagi.
- Pengujian nyata mode pesawat tetap harus dilakukan pada perangkat dan hosting pengguna.
