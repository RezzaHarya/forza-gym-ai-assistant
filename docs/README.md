# AI Service — Forza GYM Assistant

**Capstone Project Asah 2026 — A26-CS179**  
**Status dokumen:** Draf Minggu 1 (22 November 2026). Teknologi yang diberi status *direkomendasikan* atau *direncanakan* **belum berarti sudah diimplementasikan**.

## 1. Masalah yang ingin diselesaikan

Forza GYM merupakan pusat kebugaran di Babarsari, Yogyakarta. Berdasarkan [Project Plan A26-CS179](https://docs.google.com/document/d/1vOSKlZrEnrRFeESqHwhz4LP9lggDwZ5Ysumw2y3PH3M/edit?tab=t.dt3ov0qga5qj), website yang telah ada belum menyediakan fitur pendataan alat gym. Tim juga berasumsi bahwa sebagian member baru membutuhkan bantuan untuk memilih gerakan latihan dan mungkin belum nyaman bertanya langsung kepada personal trainer (PT). Asumsi mengenai kebutuhan member masih harus divalidasi pada demo/umpan balik UMKM; ini bukan hasil survei yang sudah terbukti.

Proyek mengembangkan **prototipe asisten AI** yang membantu:

1. **Admin/owner** mencatat nama alat gym dan kelompok otot terkait.
2. **Member baru** menuliskan kebutuhan latihan menggunakan bahasa sehari-hari, misalnya “hari kaki” atau “leg day”.
3. **Model klasifikasi teks** mengenali kelompok otot dari permintaan tersebut.
4. **Model AI generatif** menyusun menu latihan dengan mengacu pada referensi gerakan dan **hanya** alat yang tersedia dalam database aplikasi. Backend melakukan pemeriksaan akhir sebelum menu ditampilkan.

Saran latihan ditujukan sebagai informasi umum bagi pemula, **bukan pengganti arahan PT**, bukan diagnosis, dan bukan rekomendasi latihan khusus cedera atau kondisi medis.

### Batasan prototipe

- Prototipe **berdiri terpisah** dari website produksi `forzagymyk.com` dan tidak terhubung dengan sistem produksi, akun member, pembayaran, atau subscription.
- **Tidak menggunakan data pribadi member** untuk pelatihan, pengujian, atau rekomendasi.
- Daftar alat riil belum dikonfirmasi pada draf ini. Selama data dari PIC belum diterima, aplikasi boleh diuji dengan **data dummy yang diberi label jelas** dan tidak boleh dianggap sebagai inventaris alat Forza GYM yang sebenarnya.
- Referensi gerakan harus diperiksa sumber dan hak penggunaannya; menu yang dihasilkan perlu ditinjau PT/PIC bila memungkinkan.
- Keberhasilan bisnis belum diklaim; hasil yang ditargetkan adalah prototipe dan pengujian alur utama.

## 2. Data: kebutuhan, asal, status, dan keterbatasan

| Jenis data | Isi dan kegunaan | Sumber / asal | Status Minggu 1 | Keterbatasan / tindak lanjut |
|---|---|---|---|---|
| **Daftar alat gym (primer)** | Nama alat dan kelompok otot; membatasi menu agar sesuai alat tersedia | Forza GYM, diminta melalui PIC (Betty), sesuai Project Plan | **Belum diterima/terverifikasi** | Jangan mengklaim alat tertentu benar-benar tersedia sebelum dikonfirmasi |
| **Daftar alat dummy** | Data simulasi untuk uji database, filter, dan menu | Dibuat internal tim A26-CS179; tandai setiap record/sumber sebagai `dummy` | **Direncanakan jika data primer belum tersedia** | Tidak menggambarkan kondisi riil dan tidak boleh digunakan untuk klaim bisnis |
| **Dataset permintaan latihan berlabel** | Pasangan `text` dan `muscle_group` untuk melatih model supervised NLP | Dibuat dan dilabeli tim Data Science (DS) A26-CS179; pedoman label dan versi data disertakan | **Belum diterima pada draf ini** | Teks buatan tim dapat terlalu mirip; evaluasi pada data uji terpisah dan variasi kalimat independen |
| **Referensi gerakan latihan** | Nama gerakan, target otot, alat yang dibutuhkan, petunjuk umum | Referensi publik yang dikurasi tim DS; **kandidat**: [wger Exercise API](https://wger.de/en/software/api), [ExRx Exercise Directory](https://exrx.net/Lists/Directory) | **Sumber final belum dipilih** | Periksa akurasi, lisensi, persyaratan API, dan izin penggunaan ulang konten/gambar tiap sumber |
| **Permintaan member saat demo** | Teks yang dikirim melalui form untuk prediksi langsung | Pengguna demo; tidak dipakai sebagai dataset pelatihan tanpa keputusan dan izin yang sesuai | **Direncanakan** | Hindari pengumpulan identitas pribadi; batasi pencatatan log dan jangan menyalin informasi sensitif ke layanan AI |

**Prinsip pengelolaan data:** dokumentasikan versi dataset, tanggal penerimaan, sumber, penanggung jawab, jumlah sampel, label, proses pembersihan, serta pemisahan train/test. Jika dataset dummy dibuat menggunakan referensi publik, catat sumber acuan dan metode pembuatannya; jangan menuliskan “dataset publik” untuk data yang sebenarnya dibuat sendiri.

Contoh struktur data berlabel (ilustrasi, bukan dataset asli):

```csv
text,muscle_group
"aku mau leg day",legs
"latihan dada hari ini",chest
"ingin melatih punggung",back
```

## 3. Cara kerja layanan AI (empat langkah)

**Alur sistem:** Frontend member → backend Full-stack → `ai-service` → backend (validasi keluaran) → frontend.

1. **Preprocessing:** membersihkan dan menyeragamkan teks permintaan menggunakan pipeline yang konsisten antara training dan inference.
2. **Klasifikasi:** model machine learning (dilatih dari data berlabel tim DS) memprediksi kelompok otot, misalnya `legs`.
3. **Pengambilan dan penyaringan referensi:** sistem mengambil gerakan yang relevan dari dataset referensi, lalu menyaring berdasarkan daftar alat yang tersedia. Ini **bukan RAG berbasis vector database**.
4. **Generasi menu:** API model bahasa generatif menerima kategori, gerakan valid, daftar alat, dan instruksi batasan; lalu menghasilkan menu terstruktur. Backend memvalidasi output, memastikan tidak ada alat di luar daftar, dan menampilkan catatan bukan pengganti PT.

**Keamanan:** akses dan API key model generatif harus dilakukan dari server/backend; jangan menyimpan API key di kode frontend atau repository Git. Pertanyaan di luar topik latihan dan permintaan medis/cedera harus dibatasi.

## 4. Daftar library, framework, dan tools

Semua library utama yang diusulkan di bawah ini memiliki distribusi open-source dan dapat digunakan tanpa biaya lisensi software, dengan tetap mengikuti ketentuan masing-masing proyek. **Biaya komputasi/hosting tetap dapat muncul.** Versi final yang benar-benar dipakai perlu dicatat setelah dependensi dikunci (`requirements.txt`).

| Teknologi | Fungsi di proyek | Sumber resmi | Status |
|---|---|---|---|
| **Python** | Bahasa untuk pemrosesan teks, training, dan layanan AI | https://www.python.org/ | Direncanakan |
| **FastAPI** | Framework REST API untuk endpoint prediksi dan generasi | https://fastapi.tiangolo.com/ | **Direkomendasikan** (Project Plan mengizinkan FastAPI/Flask) |
| **Uvicorn** | ASGI server untuk menjalankan aplikasi FastAPI | https://www.uvicorn.org/ | Direkomendasikan |
| **Pydantic** | Validasi dan skema request/response API | https://docs.pydantic.dev/ | Direkomendasikan |
| **HTTPX** | HTTP client untuk menghubungi API LLM dan menangani respons/timeout | https://www.python-httpx.org/ | Direkomendasikan |
| **scikit-learn** | TF-IDF, model klasifikasi, train/test split, dan metrik F1-score | https://scikit-learn.org/stable/ | Direncanakan untuk pelatihan Minggu 2 |
| **pandas** | Membaca dan memeriksa CSV dataset dari tim DS | https://pandas.pydata.org/ | Direkomendasikan |
| **joblib** | Menyimpan/memuat pipeline model scikit-learn | https://joblib.readthedocs.io/ | Direkomendasikan |
| **pytest** | Unit test untuk preprocessing, guardrails, dan API | https://docs.pytest.org/ | Direkomendasikan |
| **python-dotenv** | Memuat variabel lingkungan lokal dari `.env` (file rahasia tidak di-commit) | https://github.com/theskumar/python-dotenv | Opsional |
| **Git / GitHub** | Version control dan kolaborasi; Git open-source, GitHub menyediakan layanan gratis dengan batas tertentu | https://git-scm.com/ / https://github.com/ | Repository kolaborasi telah ditentukan |

**Usulan model pembanding yang tidak memerlukan API berbayar:** `TfidfVectorizer + LogisticRegression` dan `TfidfVectorizer + MultinomialNB` dari scikit-learn. Pilihan akhir ditentukan setelah melihat dataset dan F1-score pada data uji yang sama; belum ada hasil eksperimen yang diklaim di README ini.

## 5. Daftar API dan layanan eksternal

| API / layanan | Tujuan | Biaya / lisensi dan catatan | Referensi | Status |
|---|---|---|---|---|
| **REST API internal FastAPI** | Melayani prediksi kategori dan generasi menu untuk backend Full-stack | Framework open-source; biaya tergantung hosting | https://fastapi.tiangolo.com/ | Direncanakan; kontrak akhir disepakati di `docs/API_CONTRACT.md` |
| **Gemini API (Google AI Studio)** | **Opsi utama yang direkomendasikan** untuk API model generatif proprietary yang disyaratkan Main Quest | Dapat mempunyai *free tier* untuk model/region/kuota tertentu; **tidak dijamin gratis tanpa batas**. Periksa harga, kebijakan data, dan limit sebelum dipakai | https://ai.google.dev/gemini-api/docs dan https://ai.google.dev/gemini-api/docs/pricing | **Kandidat; belum dipilih/diaktifkan** |
| **wger Exercise API** | Kandidat mengambil metadata referensi gerakan dan kelompok otot | API/proyek open-source; penggunaan konten/atribusi serta limit endpoint tetap harus diperiksa | https://wger.de/en/software/api dan https://github.com/wger-project/wger | **Opsional, bukan ketergantungan MVP** |
| **Ollama (API lokal)** | Alternatif eksperimen menjalankan model bahasa pada komputer/server sendiri | Runtime open-source tanpa biaya per panggilan API; perlu hardware; **lisensi model yang diunduh dapat berbeda**. Bukan pengganti otomatis syarat API proprietary Main Quest | https://ollama.com/ dan https://github.com/ollama/ollama | Alternatif opsional, tidak direncanakan untuk MVP |
| **Render** | Kandidat deploy layanan Python/FastAPI | Lihat paket dan batas layanan gratis yang berlaku (sleep, resource, kuota); ketersediaan dapat berubah | https://render.com/docs | Kandidat hosting, belum ditetapkan |

**Keputusan biaya yang disarankan:** gunakan **Python + FastAPI + scikit-learn** (open-source) untuk klasifikasi; coba **Gemini API hanya jika akun/proyek memenuhi kuota gratis yang tersedia** untuk generasi; gunakan **template menu dari referensi lokal** sebagai fallback ketika API generatif tidak tersedia. Jangan menganggap penggunaan ChatGPT/Gemini lewat situs web otomatis memberikan akses API gratis.

## 6. Daftar referensi proyek dan pencatatan penggunaan aktual

### Dokumen internal

- **Project Plan (sumber kebutuhan, ruang lingkup, dan alur AI):** [Asah 2026 — Project Plan A26-CS179](https://docs.google.com/document/d/1vOSKlZrEnrRFeESqHwhz4LP9lggDwZ5Ysumw2y3PH3M/edit?tab=t.dt3ov0qga5qj).
- **Use case asal (tercantum pada Project Plan):** [Dokumen Use Case A26-CS179](https://docs.google.com/document/d/1yt65mjNWhH1TeQbBiQjOj3323Lzx74UGQDgS-VMJWqI/edit?usp=sharing).
- **Kontrak integrasi internal:** `docs/API_CONTRACT.md` (isi dan status persetujuan harus dicek di repository).
- **Dataset internal dan referensi:** tambahkan nama file, versi, tanggal, siapa yang membuat, serta URL/path resmi setelah diserahkan oleh tim DS/PIC.

### Status pemilihan sumber

Dokumen ini adalah **draf**, bukan inventaris dependensi yang sudah terinstal. Sebelum pengumpulan final:

1. Ganti setiap penanda **kandidat/direkomendasikan** menjadi **dipakai** atau **tidak dipakai** berdasarkan implementasi nyata.
2. Cantumkan model Gemini yang benar-benar dipakai, metode autentikasi (tanpa menampilkan kunci), serta tautan halaman harga/ketentuan yang dicek.
3. Tuliskan daftar library dan versi aktual dari `requirements.txt`.
4. Catat sumber dan hak penggunaan setiap data/teks referensi yang benar-benar dimasukkan ke aplikasi.
5. Cantumkan batasan data dummy dan hasil validasi PT/PIC bila sudah tersedia.
