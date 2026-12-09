# Catatan sumber `exercise_references`

Data awal berisi 12 referensi gerakan. Nama dan petunjuk gerakan diseleksi lalu diringkas dan diterjemahkan ke bahasa Indonesia dari dataset `free_exercises_flattened` yang dipakai tim. Sumber publik upstream: [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db) (dataset latihan berstatus public domain/Unlicense).

`equipment_name` di CSV adalah kunci pencocokan untuk import; seed mencari `equipments.name_normalized`, lalu menyimpan ID hasil lookup ke `equipment_id`. Tidak ada ID alat yang ditebak. Semua pasangan yang di-seed dicek kembali setelah insert.

| Gerakan | ID referensi di dataset | Alat inventaris | Kelompok otot tersimpan |
|---|---|---|---|
| Walking, Treadmill | `Walking_Treadmill` | Treadmill | CARDIO |
| Bicycling, Stationary | `Bicycling_Stationary` | Sepeda Statis | CARDIO |
| Dips - Triceps Version | `Dips_-_Triceps_Version` | Dip Station | TRICEPS |
| Dips - Chest Version | `Dips_-_Chest_Version` | Dip Station | CHEST |
| Wide-Grip Lat Pulldown | `Wide-Grip_Lat_Pulldown` | Lat Pulldown | LATS |
| Seated Cable Rows | `Seated_Cable_Rows` | Seated Cable Row | BACK |
| Smith Machine Squat | `Smith_Machine_Squat` | Smith Machine | QUADRICEPS |
| Machine Bicep Curl | `Machine_Bicep_Curl` | Bicep Curl Machine | BICEPS |
| Dumbbell Bicep Curl | `Dumbbell_Bicep_Curl` | Dumbbell 2.5 kg | BICEPS |
| Side Lateral Raise | `Side_Lateral_Raise` | Dumbbell 2.5 kg | SHOULDERS |
| Dumbbell Squat | `Dumbbell_Squat` | Dumbbell 2.5 kg | QUADRICEPS |
| Leg Press | `Leg_Press` | Seated Leg Press | QUADRICEPS |
| Calf Press On The Leg Press Machine | `Calf_Press_On_The_Leg_Press_Machine` | Leg Press 45 degree | LEGS |

## Batasan dan tindak lanjut

- Ini adalah starter dataset umum, bukan program personal dan bukan validasi medis.
- Belum ditinjau PT/PIC. Minta PT/PIC memeriksa teknik, tingkat pemula, dan pemetaan inventaris sebelum menyebut katalog ini tervalidasi.
- Barbell bench press tidak dimasukkan karena inventaris saat ini tidak mencantumkan barbell. Gerakan dengan kebutuhan aksesori yang tidak jelas juga tidak dimasukkan.
- Skema tabel saat ini tidak menyimpan kolom sumber. Simpan catatan ini bersama file seed agar sumber dan status kurasi tetap terlacak; jangan tampilkan metadata sumber sebagai instruksi latihan ke member.
