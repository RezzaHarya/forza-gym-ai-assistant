# Akses endpoint API

| Method | Path | Akses | Validasi/keamanan |

| GET | `/health` | Publik | Status layanan saja; tidak mengembalikan rahasia. |
| POST | `/api/v1/auth/login` | Publik (wajib kredensial valid) | Joi, batas 10 percobaan/15 menit/IP, password bcrypt, cookie HttpOnly. |
| GET | `/api/v1/auth/me` | Privat | Cookie JWT valid dan akun masih ber role ADMIN. |
| POST | `/api/v1/auth/logout` | Publik untuk menghapus cookie; aman dipanggil tanpa sesi | Menghapus cookie sesi. |
| GET | `/api/v1/admins` | Privat | Cookie JWT valid dan role ADMIN. |
| POST | `/api/v1/admins` | Privat | Joi, username/email unik, password kuat dihash bcrypt. |
| PATCH | `/api/v1/admins/:id` | Privat | Joi, ID valid, konflik username/email ditolak, password baru dihash. |
| DELETE | `/api/v1/admins/:id` | Privat | Tidak dapat menghapus diri sendiri atau admin terakhir. |

"Publik" berarti route dapat dijangkau tanpa sesi; endpoint login tetap menolak akun yang tidak terdaftar atau password salah dengan respons generik 401. Jangan pernah mengembalikan `passwordHash`.

| GET | `/api/v1/equipments` | Privat, sesi admin | Mengembalikan inventaris dan jumlah total. |
| POST | `/api/v1/equipments` | Privat, sesi admin | Joi, nama 1-60 karakter, enum kelompok otot, duplikat 409. |
| PUT | `/api/v1/equipments/:id` | Privat, sesi admin | Validasi ID dan field; duplikat 409, tidak ditemukan 404. |
| POST | `/api/v1/workouts/recommend` | Publik, dibatasi 10 request/menit/IP | Joi prompt 2-300 karakter; backend mengambil inventaris aktif dari Supabase dan meneruskan request ke GenAI; error dikembalikan sebagai JSON. |
