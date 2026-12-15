# Panduan Penggunaan Asisten Latihan Forza GYM

Aplikasi ini membantu member mencari rekomendasi menu latihan dari fokus yang ditulis dan data alat serta referensi gerakan yang sudah dicatat admin. Halaman member dapat digunakan tanpa membuat akun. Halaman admin hanya untuk pengelola yang memiliki akses admin.

**Buka aplikasi:** [https://asisten-latihan.vercel.app/](https://asisten-latihan.vercel.app/)

## Untuk member: minta rekomendasi latihan

1. Buka aplikasi, lalu pilih **Area member** atau buka [halaman latihan](https://asisten-latihan.vercel.app/latihan).
2. Lihat bagian **Alat yang tersedia** untuk mengetahui alat dan kelompok otot yang tercatat. Jika ingin melihat semua kelompok, pilih **Lihat semua kelompok otot**.
3. Di kotak **Permintaan latihan**, tulis fokus yang diinginkan. Contoh: `leg day untuk pemula`. Tidak perlu menulis nama, email, atau data pribadi.
4. Pilih **Buat menu**. Tunggu sampai rekomendasi ditampilkan.
5. Baca gerakan dan alat yang disarankan. Rekomendasi mengikuti data alat dan gerakan yang tersedia di aplikasi. Jika suatu gerakan menampilkan nama alat, gunakan alat tersebut; jumlah “tersedia” menunjukkan jumlah unit yang tercatat.
6. Untuk permintaan lain, ubah teks lalu pilih **Buat menu baru**.

Gunakan rekomendasi sebagai panduan awal dan utamakan teknik yang benar. Minta bantuan pelatih saat mencoba alat atau gerakan baru. Jika memiliki cedera atau kondisi kesehatan, konsultasikan latihan dengan tenaga yang sesuai.

## Untuk admin: mencatat alat dan gerakan

1. Dari halaman utama pilih **Area admin**, atau buka [login admin](https://asisten-latihan.vercel.app/admin/login).
2. Masuk memakai akun admin yang sudah didaftarkan. Akun Google biasa tidak otomatis menjadi akun admin; jika akses ditolak, minta pengelola sistem memeriksa pendaftaran akses admin.
3. Pada halaman **Inventaris alat**, isi **Nama alat** dan pilih **Kelompok otot**, lalu tekan **Tambah alat**. Alat yang tersimpan tampil pada daftar.
4. Untuk menambahkan gerakan yang menggunakan alat itu, isi bagian **Tambah gerakan manual**: nama gerakan, kelompok otot yang dilatih, alat dari inventaris, dan keterangan gerakan. Tekan **Tambah gerakan**.
5. Periksa daftar alat. Keterangan **0 referensi gerakan** berarti belum ada gerakan yang dihubungkan ke alat tersebut. Alatnya tetap tercatat, tetapi belum memiliki referensi gerakan untuk rekomendasi. Pilih **Lihat gerakan** pada alat yang sudah memiliki referensi.
6. Untuk memperbarui data alat, pilih **Ubah**, edit lalu simpan. Sebelum menghapus alat, perhatikan bahwa alat yang masih dipakai referensi gerakan tidak dapat dihapus sampai referensinya dibereskan.

### Impor daftar gerakan dari file

Impor file digunakan untuk memasukkan banyak referensi gerakan sekaligus, biasanya disiapkan oleh tim data. Admin cukup memilih file yang diberikan tim, lalu menekan **Periksa isi file**. Pratinjau menunjukkan jumlah baris yang valid atau ditolak serta kesalahan yang perlu diperbaiki. Setelah memeriksa hasilnya, pilih **Impor ... baris valid** untuk menyimpan baris yang valid. Jika admin belum memiliki file dari tim data, gunakan formulir **Tambah gerakan manual**; tidak perlu membuat file sendiri.

## Jika data atau rekomendasi tidak muncul

- Jika daftar alat menampilkan **Daftar alat belum dapat dimuat dari server**, tekan **Coba lagi**. Jika masih gagal, hubungi pengelola aplikasi.
- Jika inventaris kosong, admin perlu mencatat alat terlebih dahulu.
- Jika alat menunjukkan **0 referensi gerakan**, admin perlu menghubungkan gerakan melalui formulir manual atau mengimpor file dari tim data.
- Jika rekomendasi gagal dibuat, coba lagi setelah beberapa saat. Jika masalah berlanjut, hubungi pengelola aplikasi.

## Batas penggunaan

Fitur rekomendasi saat ini menyusun menu dari permintaan latihan dan data referensi yang tersedia. Aplikasi ini tidak menggantikan arahan pelatih dan bukan alat diagnosis kesehatan. Ikuti aturan keselamatan gym saat menggunakan alat.
