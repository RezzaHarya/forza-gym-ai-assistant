**Data Labeling Proyek Asisten AI Forza GYM (V2)**

Dokumen ini menjadi pedoman baku bagi tim *Data Science* (DS) dalam memberi label pada dataset permintaan latihan member serta memvalidasi label inventaris alat fisik agar selaras dengan model klasifikasi NLP dan aturan keamanan AI (*guardrails*) 

**Pelabelan Dataset Permintaan Latihan** ([dataset\_permintaan\_latihan (dummy)](https://docs.google.com/spreadsheets/d/1Gw-7f1M00vIm1bIyWfco3OpaosX4Gf8VpFkiMDSFHQQ/edit?usp=sharing))  
Dataset berjumlah **600 baris** (Req-001 s.d. Req-600) yang merupakan data contoh (*dummy*) buatan tim tanpa memuat data pribadi member, Setiap kalimat pada kolom teks\_permintaan wajib diberi 4 label berikut secara berurutan: 

1. **Is\_valid\_context (Validasi Topik Kebugaran / *Guardrails*)**  
* 1 (valid \- 540 baris): permintaan menu latihan, cara penggunaan alat, target otot, repetisi/set, pemanasan, atau kebugaran umum di gym  
* 0 (tidak valid \- 60 baris):  
1. **Topik medis, cedera, atau kondisi kesehatan khusus (REQ-541 s.d. REQ-570):** pertanyaan soal nyeri sendi tajam, saraf kejepit, patah tulang, pasca operasi, obat nyeri/steroid, fisioterapi, asma, dll.  
2. **Topik umum di luar gym (** **REQ-571** **s.d.** **REQ-600** **)**: resep makanan, cuaca, investasi, sejarah, pemrograman, harga tiket, atau hal lain yang tidak berkaitan dengan latihan fisik 

**B.  label\_otot\_utama**   
Pilih satu target kelompok otot utama yang paling dominan dari maksud kalimat pengguna: 

| Label | Kriteria & Cakupan Kalimat | Contoh Kalimat dari Dataset |
| ----- | ----- | ----- |
| chest | Latihan dada (chest day, upper/lower/inner chest, bench press, incline press) | "mau latihan dada buat pemula" (REQ-001) |
| quadriceps | Latihan kaki/paha (leg day, squat, leg press, v-squat, belt squat, lunges) | "ada rekomendasi latihan kaki yang aman buat lutut?" (REQ-061) |
| lats | Latihan punggung (back day, lat pulldown, seated cable row, sayap punggung, V-taper) | "alat lat pulldown cara pakainya gimana?" (REQ-121) |
| shoulders | Latihan bahu (shoulder day, shoulder press, lateral raise, rear delt, face pull) | "latihan bahu depan sama samping pake dumbbell" (REQ-181) |
| biceps | Latihan lengan depan (bicep curl, hammer curl, arm day fokus bisep) | "mau latihan bicep curl pake bicep machine" (REQ-241) |
| triceps | Latihan lengan belakang (tricep pushdown, dip station, skull crusher, extension) | "gerakan buat ngebentuk lengan belakang (tricep)" (REQ-301) |
| abdominals | Latihan perut dan core (sit up, plank, crunch, leg raise, sixpack, obliques) | "gimana cara kecilin perut pake alat gym?" (REQ-361) |
| cardio | Latihan jantung/pembakaran kalori (treadmill, sepeda statis, HIIT, LISS, endurance) | "treadmill sama sepeda statis durasi berapa menit buat fat loss?" (REQ-421) |
| full\_body | Latihan seluruh tubuh, gabungan beberapa kelompok otot (upper-lower, circuit), atau pemula yang meminta panduan umum hari pertama | "hari pertama gym enaknya latihan full body apa ya?" (REQ-481) |
| none | Seluruh kalimat dengan **is\_valid\_context \= 0** (medis/cedera dan topik umum) | "mas lutut saya bunyi dan nyeri tajam pas habis jatuh..." (REQ-541)\ |

Aturan Kasus Batas : 

* Jika kalimat menyebut dua otot sekaligus dengan satu otot sebagai fokus utama (misal *"*latihan dada biar gak sakit bahu*"*, REQ-009), beri label sesuai **otot target latihan** (chest).  
* Jika kalimat meminta kombinasi atas-bawah atau beberapa bagian besar sekaligus (*"*gabungan dada sama kaki*"*, REQ-483), beri label **full\_body** 

**C. label\_tingkat (Tingkat Pengalaman Tersirat)**

* Beginner (180 baris): Menyebut kata *"pemula"*, *"baru mulai"*, *"pertama kali"*, *"minggu pertama"*, *"beban awal"*, atau menanyakan cara dasar memakai alat   
* **intermediate** **(180 baris)**: Menyebut teknik lanjutan (*superset*, *drop set*, *pause rep*, *progressive overload*, *HIIT*, *split*), target bagian otot spesifik (*upper chest*, *rear delt*, *long head*), atau langsung menyebut kata *"intermediate"* / *"menengah"*   
* **Unspecified (240 baris)**:Tidak menyiratkan tingkat pengalaman secara jelas (pertanyaan umum soal alat, jumlah unit, atau menu harian), serta seluruh baris berlabel none. 

**D. label\_kategori\_tujuan (Orientasi Tujuan Latihan)**

* strength (304 baris): Meminta menu latihan beban, pembentukan/penguatan otot, hipertrofi, atau kombinasi gerakan beban  
* cardio (50 baris): Fokus pembakaran lemak (fat loss), cutting, pengecilan perut berbasis kardio, stamina, atau heart rate  
* unspecified (186 baris): Hanya bertanya soal ketersediaan alat, jumlah unit, fungsi alat, perbandingan alat, pemanasan, atau durasi istirahat tanpa tujuan latihan spesifik   
* None (60 baris): khusus untuk baris dengan is\_valid\_context \= 0


**Pelabelan & Validasi Inventari Alat ([Data Alat Forza Gym](https://docs.google.com/spreadsheets/d/1jJ520g3rV3r6JyW7qN7bUYMP3EOiAZdCMK0IV-T_tZU/edit?usp=sharing))**  
Setiap baris alat fisik (25 baris dari 16 jenis alat unik) wajib memiliki dua kolom label terstandar yang mengikuti data sumber tanpa ditimpa kamus lama: 

* **Kategori\_equipment :** Gunakan huruf kecil sesuai taksonomi referensi gerakan (barbell, dumbbell, cable, machine, other). Khusus kategori other (Dip Station), sistem hanya boleh mengizinkan gerakan *dip* yang sesuai di daftar gerakan.   
    
* **Target\_otot\_utama :** Gunakan istilah otot baku (**chest, quadriceps, lats, middle back, shoulders, biceps, triceps, cardio, full body**). Nilai full body dinormalisasi menjadi full\_body, sedangkan middle back (*Seated Cable Row*) dipetakan sebagai alias untuk permintaan lats. 

**Kontrol Kualitas (Quality Control) & Pembagian Data**

1. **Pemeriksaan Kebersihan Label:** Pastikan 0 duplikat teks\_permintaan (mengabaikan tanda baca dan spasi ganda), 0 nilai kosong pada kolom label wajib, dan seluruh label menggunakan huruf kecil konsisten 

2. **Mitigasi Bias Data Dummy:** Karena dataset dibuat oleh tim dan berisiko menghasilkan metrik evaluasi yang terlalu optimistis, tambahkan set uji terpisah berisi kalimat permintaan alami dari anggota tim non-DS atau PT 