# Wisata Parfum POS 2.0

Aplikasi kasir dan inventaris parfum untuk Vercel dan Supabase. Repositori berisi kode web, skrip migrasi, dan workflow untuk membangun aplikasi desktop, Android, serta iOS.

## Update GitHub dan Vercel

1. Cadangkan database dan uji versi ini di branch serta proyek Supabase staging. Ekstrak ZIP ke akar repositori GitHub yang sudah terhubung ke Vercel. Sertakan folder tersembunyi `.github` dan kedua `package-lock.json`. Simpan ZIP lama sebagai cadangan privat.
2. Untuk **Supabase lama**, jalankan `supabase/migrations/20261201_pos_security.sql` melalui SQL Editor. Untuk **Supabase baru**, jalankan `supabase/schema.sql`. Migrasi menambah kolom transaksi dan memperbarui fungsi tanpa menyalin atau menghapus tabel lama. Terapkan kode baru dan migrasi dalam satu jendela pemeliharaan karena kontrak checkout berubah.
3. Atur `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `JWT_SECRET` di Vercel. Pilih Node.js 22.x dan root repositori sebagai Project Root. Buat JWT secret acak, misalnya `openssl rand -hex 32`. Simpan key layanan Supabase hanya di lingkungan server. Env SMTP serta gateway WA bersifat opsional.
4. Ganti sandi semua akun bawaan sebelum membuka deploy. Perintah berikut memperbarui satu akun, menetapkan peran, dan mengosongkan PIN lama. Jalankan di Bash dengan konfigurasi dari `.env.example` di file lokal `.env`.

   ```bash
   npm ci
   read -rs -p 'Sandi baru: ' POS_NEW_PASSWORD
   printf '%s' "$POS_NEW_PASSWORD" | node scripts/set-account.cjs pemilik Pemilik "Pemilik Toko"
   unset POS_NEW_PASSWORD
   ```

   Gunakan username akun lama jika ingin mempertahankan akunnya. Bila membuat username baru, nonaktifkan atau hapus akun lama dari tabel `admin_users` setelah akses Pemilik baru teruji. Login Pemilik memakai password. Untuk Kasir, PIN opsional 6–12 digit.

5. Deploy branch, buka `/health`, lalu uji login Pemilik dan Kasir, transaksi tunai, pembayaran non-tunai, piutang, dan cetak. QRIS dan rekening tujuan harus berasal dari konfigurasi resmi toko. Status non-tunai menunggu konfirmasi manual oleh Pemilik. Webhook otomatis dinonaktifkan sampai ada verifikasi dari penyedia pembayaran.

Jalankan secara lokal dengan `npm ci`, lalu `npm start`. Buka `http://localhost:3000`. Gunakan HTTPS untuk penggunaan di perangkat kasir, PWA dan akses printer langsung.

## Pemulihan data bawaan lama

Utamakan backup Supabase atau ekspor terverifikasi. Jika katalog serta kontak hanya tersedia dalam `public/index.html` pada ZIP lama, ekstrak file tersebut secara lokal. Jalankan perintah ini untuk membuat workbook privat. Skrip membaca data JSON tanpa menjalankan kode HTML lama.

```bash
node scripts/recover-legacy.cjs /path/index-lama.html /path/master-pribadi.xlsx
```

Tinjau stok fisik dan nomor kontak sebelum memasukkan workbook di menu Pemilik → Ekspor/Impor. Workbook berisi katalog dan kontak dasar. Stok dari template lama berupa angka contoh sehingga workbook memakai nol. Cadangan transaksi, arsip, pemasok, dan biaya dari Supabase tetap menjadi sumber untuk data lainnya. Simpan workbook di luar repositori.

## Printer EPPOS 58 mm dan printer lain

Buka struk transaksi, pilih **58 mm** atau **80 mm**, pilih koneksi, lalu jalankan **Uji cetak**.

| Koneksi | Cara pakai |
| --- | --- |
| Driver / dialog cetak | Pasang driver model printer di OS. Pilih printer dan ukuran roll yang sama di dialog OS. Gunakan skala 100% dan matikan header/footer. Untuk desktop, jalur ini mencakup printer USB, LAN atau Bluetooth yang tampil di daftar printer sistem. |
| ESC/POS serial | Buka web kasir lewat Chrome atau Edge desktop. Printer harus tampil sebagai port COM atau port serial, termasuk Bluetooth Classic yang menyediakan COM. Pilih baud rate sesuai manual printer, lalu klik **Sambungkan printer**. |
| ESC/POS USB | Buka web kasir lewat Chrome atau Edge desktop. Pilih printer yang mengiklankan antarmuka USB printer class 7 dan menyediakan bulk OUT. Kalau OS menahan antarmuka atau perangkat tidak tampil, pakai driver atau mode serial sesuai model. |
| Android dan iOS | Gunakan layanan cetak Android atau AirPrint dari aplikasi native. Printer Bluetooth termal tanpa layanan cetak OS membutuhkan SDK atau integrasi khusus model. |

Lebar teks langsung adalah 32 kolom untuk 58 mm dan 48 kolom untuk 80 mm. Struk dikirim tanpa perintah pemotong, sehingga juga cocok untuk printer yang disobek manual. Periksa uji cetak pada unit EPPOS yang dipakai. Nomor model, antarmuka, baud rate, dan driver berbeda antarperangkat.

## Build desktop, APK, dan iOS

Di GitHub buka **Actions → Build aplikasi → Run workflow**. Isi URL HTTPS produksi, misalnya `https://kasir.example.com`. Alternatifnya, isi variable repositori `POS_URL` di **Settings → Secrets and variables → Actions → Variables**.

- **Desktop** menghasilkan target Windows NSIS `.exe`, macOS `.dmg`, serta Linux `.AppImage`. Build standar tanpa tanda tangan distribusi. Paket memuat URL produksi dengan sandbox Electron dan memakai dialog printer OS.
- **Android** menghasilkan APK debug untuk uji perangkat dan AAB release tanpa tanda tangan. Untuk distribusi, gunakan keystore milik toko dan pertahankan key yang sama pada tiap update.
- **iOS** menghasilkan proyek Xcode dan mengompilasi target simulator. Buka proyek di Xcode, pilih Team dan bundle ID yang terdaftar, lalu Archive untuk build yang ditandatangani. IPA untuk iPhone membutuhkan akun Apple Developer dan signing. Distribusi melalui TestFlight atau metode Apple yang sesuai.
- **PWA** dapat dipasang lewat Chrome/Edge atau menu Bagikan di Safari iOS. Login dan penyimpanan transaksi memerlukan koneksi ke server.

Build native membawa URL produksi saja. Vercel tetap menangani aplikasi web dan Supabase menyimpan data. Uji gabungan printer, OS, dan model perangkat sebelum digunakan di kasir.
