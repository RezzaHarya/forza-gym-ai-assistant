# Forza GYM Front End

Prototype Next.js yang mengikuti alur PRD dan komposisi visual PDF Forza GYM. Front end berjalan dengan adapter mock terlebih dahulu; halaman member, login admin, inventaris, dan 403 sudah memiliki state interaktif.

Foto hero di `public/gym-hero.png` diambil dari PDF UI yang diberikan agar tampilan login dan halaman member mengikuti referensi tanpa memuat gambar dari internet.

## Jalankan di komputer lokal

1. Pasang Node.js 20.9 atau yang lebih baru beserta npm.
2. Buka terminal di folder `forza-gym-frontend`.
3. Pasang paket dengan `npm install`.
4. Salin `.env.example` menjadi `.env.local`.
5. Set `NEXT_PUBLIC_MOCK_MODE=true` hanya untuk demo tanpa backend. Jika variabel ini kosong atau bernilai selain `true`, front end memakai Express.
6. Jalankan `npm run dev`.
7. Buka `http://localhost:3000`.

Rute yang tersedia: `/latihan`, `/admin/login`, `/admin/daftar`, `/admin/lupa-password`, `/admin/alat`, dan `/403`. Halaman `/` otomatis menuju `/latihan`.

## Cara mencoba alur

- Di `/latihan`, ketik prompt atau pilih chip lalu tekan **Buat menu**. Prompt contoh seperti `leg day untuk pemula` menampilkan hasil. Prompt yang menyebut `politik`, `cuaca`, `presiden`, atau `resep` menampilkan state di luar topik. Untuk melihat state batas permintaan, masukkan `simulate-429`; untuk gangguan layanan gunakan `simulate-503`.
- Di `/admin/login`, isi identifier dan password apa saja untuk simulasi login. Ini hanya mock lokal, bukan validasi kredensial sungguhan.
- Di `/admin/alat`, tambah alat, klik **Ubah**, lalu simpan perubahan. Nama duplikat menghasilkan pesan validasi. Data demo disimpan di localStorage supaya bertahan setelah reload.
- Pada header dashboard, buka menu profil untuk melihat ringkasan akun atau keluar. Tautan **Lupa password?** pada login membuka halaman pemulihan mock.
- Dari menu profil, pilih **Tambah akun admin** untuk menambahkan akun demo. Akun baru tersimpan di browser dan bisa dipakai login dengan username/email serta password yang dibuat.
- Logout mock menghapus sesi dari sessionStorage. Akses dashboard langsung tanpa sesi menuju `/403`.

## Beralih ke Express API

1. Isi `NEXT_PUBLIC_API_BASE_URL` dengan origin Express, misalnya `http://localhost:4000`.
2. Ubah `NEXT_PUBLIC_MOCK_MODE=false`.
3. Service adapter di `services/` menggunakan endpoint berikut:
   - `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`
   - `GET /api/v1/equipments`, `POST /api/v1/equipments`, `PUT /api/v1/equipments/:id`
   - `POST /api/v1/workouts/recommend`
4. Pastikan Express mengizinkan origin front end melalui CORS dengan credentials. Browser hanya memanggil Express; FastAPI tetap dipanggil oleh Express.

Mode mock sengaja tidak aman untuk dipakai sebagai autentikasi produksi: nilai sesi demo ada di sessionStorage dan form login menerima input apa pun. Mode ini hanya aktif jika `NEXT_PUBLIC_MOCK_MODE=true`; untuk integrasi/produksi gunakan `false` atau kosong agar login memakai sesi HttpOnly yang diverifikasi backend. Jangan menaruh JWT, password, atau secret di variabel `NEXT_PUBLIC_*`.

Alur lupa password saat ini hanya simulasi tampilan. PRD belum mencantumkan endpoint pemulihan akun; sebelum fitur ini diaktifkan, backend perlu menyediakan endpoint permintaan reset dan proses token/email yang aman.

Pengelolaan akun admin juga masih mock: akun dan password demo disimpan lokal di browser, bukan di database. Jangan gunakan password sungguhan. Saat backend siap, sediakan endpoint admin yang terlindungi dan simpan password hanya sebagai hash di server.

## Interaksi yang disiapkan

Tombol, chip, input, daftar alat, toast, dan modal mempunyai hover, focus-visible, pressed, dan disabled state. Dialog simpan dapat ditutup dengan Escape dan mempertahankan fokus keyboard. Layout inventaris berubah menjadi kartu pada layar kecil, dan animasi mengikuti `prefers-reduced-motion`.
