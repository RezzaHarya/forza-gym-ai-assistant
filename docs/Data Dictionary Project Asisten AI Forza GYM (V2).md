**Data Dictionary Project Asisten AI Forza GYM (V2)**

Dokumen ini digunakan untuk memberikan spesifikasi teknis dan kamus data resmi untuk project pengembangan prototype Asisten AI Forza GYM. Kamus data ini dirancang sebagai acuan baku lintas jalur (*learning path*) yang menghubungkan alur pemrosesan data oleh tim Data Science (DS), penyimpanan basis data dan REST API oleh tim Full-Stack (FS), serta modul klasifikasi dan inferensi oleh tim AI Engineer (Gen AI)

**Arsitektur dan Alur Pemrosesan Dataset**    
Dalam arsitektur prototype Asisten AI Forza GYM, data terbagi menjadi tiga dataset utama yang saling terintegrasi melalui REST API: 

1. Dataset Inventaris Alat Forza GYM ([Data Alat Forza Gym](https://docs.google.com/spreadsheets/d/1jJ520g3rV3r6JyW7qN7bUYMP3EOiAZdCMK0IV-T_tZU/edit?usp=sharing))  
   25 jenis peralatan fisik yang ada di lokasi Forza GYM. Data ini akan digunakan Admin melalui Dashboard Admin yang kemudian dikelola dan disimpan di basis data relasional

2. Dataset Master Referensi Gerakan Latihan ([free\_exercises\_flattened ](https://docs.google.com/spreadsheets/d/13hOSgQxKNluBSTxDVNBEHWgSLb3rSZk4wvI5A1RHhdc/edit?usp=sharing))  
   Berisi 876 pustaka gerakan gym. Modul Gen AI menyaring gerakan dari dataset ini berdasarkan kelompok otot yang terklasifikasi dan alat gym yang tersedia  
     
3. Dataset Permintaan Latihan Member V2 ([dataset\_permintaan\_latihan (dummy)](https://docs.google.com/spreadsheets/d/1Gw-7f1M00vIm1bIyWfco3OpaosX4Gf8VpFkiMDSFHQQ/edit?usp=sharing))  
   Berisi sampel kalimat permintaan member bahasa Indonesia berlabel kelompok otot untuk melatih dan menguji model klasifikasi teks (NLP).  
   

**Kamus Data Inventaris Alat Forza GYM**

| Nama Kolom | Tipe Data | Nullability | Deskripsi & Definisi | Contoh Nilai |
| :---- | :---- | :---- | :---- | :---- |
| no | Integer | Non-Null | Nomor urut entri alat fisik di gym | 1, 15, 25 |
| foto | String | Nullable | URL alamat foto dokumentasi fisik alat di gym | “/assets/picture/dumbbell.png” |
| nama\_alat | String | Non-Null | Sebutan fisik alat di area Forza GYM | “Benchpress”, “Dumbbell” |
| kegunaan | String | Nullable  | Catatan deskriptif kegunaan alat (Data Wrangling) | “Melatih otot dada”, “Melatih kaki” |
| keterangan | String | Nullable | Detail Spesifikasi fisik, variasi beban, atau sudut alat | “2.5 kg”, “15 kg”, ”45 degree” |
| jumlah | Integer | Non-Null | Total fisik unit alat yang tersedia di lokasi gym | 1, 2, 3 |
| kategori\_equipment | String (Enum) | Non-Null | Pemetaan nama alat ke taksonomi equipment di dataset gerakan untuk menghasilkan relasi  | ‘barbel’, ‘dumbbell’, ‘cable’, ‘machine’, ‘other’ |
| target\_otot\_utama | String | Non-Null | Pemetaan target otot utama ke istilah PrimaryMuscles | ‘chest’, ‘quadriceps’, ‘lats’, ‘middle back’, ‘shoulders’, ‘biceps’, ‘triceps’, ‘cardio’, ‘full body’ |

**Kamus Data Master Referensi Gerakan**

| Nama Kolom | Tipe Data | Nullability | Deskripsi & Definisi Operasional | Contoh Nilai |
| :---- | :---- | :---- | :---- | :---- |
| Id (Primary) | String | Non-Null  | Identifier unik untuk setiap gerakan latihan | 3\_4\_Sit\_Up, 90\_90\_Hamstring |
| name | String | Non-Null  | Nama gerakan latihan dalam bahasa Inggris  | 3 / 4 Sit-Up, bench Press |
| force | String (Enum) | Nullable | Arah gaya mekanis eksekusi gerakan  | Pull, push, static |
| level | String (Enum) | Non-Null  | Tingkat kesulitan pelaksanaan gerakan  | Beginner, intermediate, expert |
| Mechanic | String (Enum) | Nullable | Sifat sendi yang terlibat  | Compound, isolation |
| equipment | String (Enum) | Nullable | Alat yang dibutuhkan. Jika NaN, diartikan body only  | Body only, barbell, dumbbell, cable |
| primaryMuscles (Taksonomi) | String (Enum) | Non-Null  | Target otot utama yang dilatih oleh gerakan ini | Abdominals, chest, quadriceps, lats, middle back |
| secondaryMuscles | String (Text) | Nullable | Otot pendukung yang ikut aktif | Calves, triceps, shoulders |
| instructions  | Text | Non-Null  | Langkah-langkah detail urutan eksekusi gerakan | 1.Lie down on the floor, 2.Flex your hips |
| category  | String (Enum) | Non-Null  | Kategori latihan | Strength, stretching, cardio |
| images  | Text (URL) | Nullable | Tautan URL gambar ilustrasi gerakan | https\://raw.github.../0.jpg  |

**Dataset Permintaan Latihan Member & Label**

| Nama\_kolom | Tipe Data | Nullability | Deskripsi & Definisi Operasional | Contoh Nilai |
| :---- | :---- | :---- | :---- | :---- |
| id\_request | String (PK) | Non-Null | Kode identifikasi unik per kalimat permintaan sampel | REQ-001, REQ-002 |
| teks\_permintaan | Text | Non-Null | Kalimat mentah masukan dari pengguna/member baru dalam bahasa indonesia | "ada rekomendasi leg day?", "mas mau latihan dada buat pemula"  |
| Label\_otot\_utama | String (Enum) | Non-Null | Target label kelompok otot utama hasil anotasi tim DS | Chest, quadriceps, lats, shoulders, biceps, triceps, abdominals, cardio, full\_body, none |
| label\_tingkat | String (Enum) | Non-Null | Label estimasi tingkat pengalaman member yang tersirat dari masukan | Beginner, intermediate, unspecified |
| label\_kategori\_tujuan | String (Enum) | Non-Null | Label orientasi tujuan latihan member yang teridentifikasi | Strength, unspecified, cardio |
| is\_valid\_context | Integer / boolean | Non-Null | Penanda validasi topik kebugaran untuk pengujian *guardrails* AI | 1 \= true, 0 \= false |

**Skema Relasi Antar-Dataset**  
Agar sistem AI dapat memfilter gerakan yang hanya bisa dilakukan dengan alat yang ada di Forza GYM, kedua dataset ini dihubungkan melalui pemetaan relasi berikut: 

| Field Data Alat Gym | Field Data Gerakan | Relasi |
| ----- | ----- | ----- |
| Kategori\_equipment (misal: dumbbell) | equipment (misal: dumbbell, body only, other) | Sistem AI hanya mengambil gerakan dari referensi gerakan yang nilai equipment-nya cocok dengan daftar alat fisik yang bernilai tersedia di gym. Gerakan “body only” selalu dianggap tersedia. Untuk kategori “other” (Dip Station), sistem membatasi hanya pada gerakan dip yang sesuai (“Dips \- Chest Version”), bukan seluruh gerakan “other” |
| Target\_otot\_utama (misal: chest) | primaryMuscles  (misal: chest) | Mengelompokkan gerakan berdasarkan permintaan member (misal member minta latihan dada, maka sistem menfilter gerakan dada aja,  primaryMuscles \== “chest”) Nilai “full body” dinormalisasi, nilai “middle back” dipetakan sebagai alias untuk permintaan “lats”, dan permintaan “full\_body” disaring dengan aturan mechanic \== “compound” dan category \== “strength”  |
| Is\_valid\_context (0) / label\_otot\_utama (“none”) | Batasan Jawaban AI (Guardrails) | Permintaan di luar konteks kebugaran atau pertanyaan medis/cedera (is\_valid\_context \== 0\) wajib ditolak secara sopan tanpa memberikan saran medis, dan setiap rekomendasi latihan valid wajib menyertakan catatan bahwa saran AI bukan pengganti arahan Personal Trainer (PT) |

