# Impor CSV referensi gerakan

CSV diimpor dari halaman admin **Inventaris alat → Impor CSV**. Pilih file dari tim Data Science, tekan **Pratinjau**, cek baris valid/ditolak, lalu tekan **Impor baris valid**.

Header harus tepat dan berurutan:

```csv
exercise_name,muscle_group,equipment_name,description
```

Kelompok otot harus memakai enum database (misalnya `LEGS`, `CHEST`, `BACK`, `FULL_BODY`, `CARDIO`, `QUADRICEPS`, `LATS`, `SHOULDERS`, `BICEPS`, `TRICEPS`). `equipment_name` harus cocok dengan nama alat yang sudah terdaftar di inventaris. Backend mengubah nama itu menjadi `equipment_id`; jangan memasukkan kolom `equipment_id` ke file tim DS.

Ukuran maksimum 1 MB. Nama gerakan maksimum 100 karakter, deskripsi maksimum 1000 karakter. Baris tanpa alat yang cocok, field invalid, atau duplikat ditampilkan sebagai baris ditolak. Pratinjau tidak mengubah database. Saat impor, semua baris valid ditulis dalam satu transaksi; konflik database membatalkan transaksi dan meminta pratinjau ulang.

API: `POST /api/v1/equipments/import/preview` dan `POST /api/v1/equipments/import`. Keduanya memerlukan cookie admin dan token CSRF.
