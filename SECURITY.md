# Hasil tinjauan keamanan

| Temuan versi lama | Penanganan versi 2.0 |
| --- | --- |
| Data katalog, kontak pelanggan, formula, dan log dikirim di HTML. Browser juga menyimpan snapshot data lengkap. | Hapus snapshot publik dan bersihkan penyimpanan versi lama ketika halaman dibuka. Endpoint bootstrap memerlukan login dan membatasi data Pemilik. Browser menyimpan preferensi tema saja. |
| Ada akun contoh dengan sandi tetap, JWT fallback yang diketahui, dan login plaintext untuk data lama. | Hapus seed akun, wajibkan JWT secret minimal 32 byte, matikan plaintext, batasi percobaan login, dan batasi PIN ke Kasir. Ganti sandi akun database lama saat migrasi. |
| Query paginasi menerima nama tabel di luar daftar. | Gunakan daftar tabel eksplisit dan batasi endpoint query untuk Pemilik. |
| Checkout mempercayai nilai dari browser dan bisa menyatakan sukses sebelum database menulis. | Hitung harga dan jumlah di PostgreSQL, validasi stok, simpan nota dan piutang dalam transaksi SQL yang sama, lalu tampilkan struk setelah sukses. ID permintaan mencegah pencatatan ganda saat retry untuk transaksi aktif. |
| Endpoint webhook publik bisa mengubah status tanpa verifikasi penyedia. | Nonaktifkan webhook dan gunakan verifikasi manual oleh Pemilik. |
| URL WhatsApp dapat berasal dari permintaan kasir. Banyak tampilan merender HTML data mentah. | Pindahkan URL WhatsApp ke env server, blokir redirect, batasi waktu tunggu, sanitasi markup dengan DOMPurify, dan aktifkan CSP untuk Vercel serta Express. |
| Dependensi frontend dimuat dari CDN lama. | Simpan versi pustaka yang digunakan di repo, perbarui SheetJS, dan kunci dependensi Node/Electron. |

## Hal yang masih perlu diperiksa saat rilis

- Jika ZIP atau HTML lama sudah pernah dipublikasikan, penggantian file sekarang tidak menghapus versi itu dari histori Git, deploy Vercel lama, atau salinan browser. Tinjau akses ke histori/artifak lama dan tangani data pelanggan sesuai kebijakan toko.
- Pembatasan login saat ini per proses. Vercel dapat menjalankan beberapa instance. Untuk batas lintas instance gunakan penyimpanan bersama atau pembatasan di tingkat platform.
- Beberapa menu CRUD lama masih memakai pembaruan UI optimistis. Uji kegagalan jaringan dan rekonsiliasi setelah memuat ulang. Pencatatan transaksi POS sudah menunggu konfirmasi server.
- Aplikasi ditujukan untuk satu toko. Data pelanggan dan transaksi yang diperlukan pekerjaan kasir tetap terlihat oleh staf yang login. Audit role, kebijakan RLS kustom dan daftar akun pada Supabase produksi sebelum membuka akses.
- Kebijakan CSP masih mengizinkan handler inline yang dipakai antarmuka lama. Markup yang dibuat dinamis disanitasi dan handler-nya dibatasi ke pola yang ada di UI. Input yang tampil sebagai markup sebaiknya terus dipindahkan ke DOM berbasis teks.
- Audit npm mencakup paket lockfile. Pustaka browser yang disimpan sebagai file perlu dipantau terpisah. Uji lokal tidak mencakup kredensial, gateway, data produksi, review App Store atau printer fisik.

## Pemeriksaan lokal

- Chromium desktop dan layar 390 px. Login dengan respons API simulasi, pembatalan struk saat server putus, retry dengan ID yang sama, pratinjau kertas 80 mm, dan aliran byte ESC/POS serial 58 mm dengan port simulasi.
- PostgreSQL lokal melalui PGlite. Skema dan migrasi, transaksi tunai dan piutang, stok, retry, validasi harga, serta penolakan akses fungsi transaksi oleh peran anonim.
- Audit npm untuk dependensi produksi server dan lockfile builder desktop melaporkan nol temuan pada pemeriksaan ini. Packaging Linux x64 AppImage berhasil dengan URL contoh. Build Windows, macOS, Android dan iOS menunggu runner masing-masing.
