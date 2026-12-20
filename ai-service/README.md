# Forza GYM — AI Service

**A26-CS179 | Asah 2026 led by Dicoding supported by GoTo | Update Deploy Live (7 Desember 2026)**

Status: evaluasi lokal V2, guardrails, dan deploy REST API FastAPI + Gemini live pada branch `genai-engineer` telah selesai di [`https://forza-gym-ai-service.vercel.app`](https://forza-gym-ai-service.vercel.app) (`model_loaded: true`, `llm_configured: true`, `generation_mode: "llm_gemini"`). Integrasi end-to-end dengan aplikasi Full-Stack dan peninjauan PT masih berlangsung dan belum diklaim selesai.

## 1. Ringkasan proyek dan masalah yang diselesaikan

**Proyek:** Asisten AI untuk Pendataan Alat dan Saran Menu Latihan bagi Member Baru Forza GYM.  
**Tim:** A26-CS179 — Asah 2026 / Dicoding.  
**Pengguna utama:** member baru Forza GYM. **Pengguna pendukung:** owner/admin, yang mendata alat lewat aplikasi Full-stack.

Forza GYM telah memiliki website untuk operasional tertentu, tetapi pendataan alat gym belum termasuk fitur yang tercatat dalam Project Plan. Tim juga mengasumsikan sebagian member baru mungkin belum nyaman bertanya langsung mengenai gerakan latihan. Asumsi ini **belum dibuktikan sebagai temuan riset pengguna**, sehingga prototipe dirancang untuk didemonstrasikan dan divalidasi bersama pihak Forza GYM/PT, bukan langsung diklaim telah meningkatkan hasil bisnis.

AI Service bertujuan untuk:

1. Memahami permintaan latihan berbahasa alami, misalnya `leg day` atau `hari kaki`, lalu mengklasifikasikannya ke kelompok otot yang relevan.
2. Mengambil referensi gerakan dan menyaringnya menurut alat berstatus tersedia (kompatibilitas alat spesifik masih perlu validasi).
3. Menyediakan menu latihan terstruktur; implementasi saat ini memakai LLM proprietary untuk pengantar dan kode deterministik untuk daftar latihan.
4. Menolak pertanyaan di luar cakupan serta permintaan terkait diagnosis, cedera, rehabilitasi, atau kondisi medis tertentu.

**Pemisahan sistem dan privasi:** ini adalah **prototype terpisah**, **bukan bagian dari** dan **tidak terintegrasi dengan** website produksi `forzagymyk.com`. Proyek tidak memerlukan nama, nomor telepon, riwayat kesehatan, pembayaran, atau data pribadi member. Jangan mengirim data pribadi ke penyedia LLM. Tidak ada fitur diagnosis medis, program rehabilitasi, atau resep latihan individual untuk cedera/kondisi klinis. Rekomendasi bukan pengganti petunjuk Personal Trainer (PT).

## 2. Arsitektur dan implementasi

Backend Full-Stack mengirim query dan daftar alat ke FastAPI. Frontend tidak memanggil LLM langsung.

1. `app/preprocessing.py`: normalisasi istilah gym, slang, dan stopword.
2. `app/guardrails.py`: tolak topik medis/cedera dan luar gym **sebelum** prediksi ML atau fallback rule-based.
3. `app/classifier.py`: prediksi kelompok otot dengan TF-IDF dan classifier V2; label `none`/confidence rendah ditolak. Confidence LinearSVC merupakan transformasi skor, bukan probabilitas terkalibrasi.
4. `app/recommender.py`: filter katalog berdasarkan kelompok otot dan kategori alat; LLM menghasilkan pengantar (`summary`), sedangkan daftar gerakan, set, repetisi, dan istirahat ditentukan kode. Jika LLM tidak tersedia, ada fallback template. `data.disclaimer` selalu ada pada menu sukses, dan `error.message` memuat disclaimer pada penolakan/error tanpa mengubah skema.

Project Plan menargetkan API proprietary ikut menyusun menu latihan; implementasi summary-only belum sepenuhnya memenuhi target tersebut. Pencocokan kategori `machine`/`cable` juga belum menjamin kompatibilitas alat spesifik. Kedua isu merupakan area integrasi rekomendasi Adhafa/FS, tidak diubah dalam tugas guardrails Dimas.

## 3. Dataset dan sumber

| Data | Sumber | Status/fungsi |
|---|---|---|
| `app/data/dataset_permintaan_latihan_v2.csv` | Tim DS A26-CS179, CSV V2 yang diberikan tim | Dataset dummy 600 baris, satu-satunya sumber training/evaluasi classifier. |
| `app/data/data_alat_forza_gym.csv` | Tim DS, `Data Alat Forza Gym - Sheet1.csv` | 25 entri inventaris; status aktif berasal dari request backend. Provenance/validasi fisik perlu konfirmasi PIC. |
| `free_exercises_flattened` | Tim DS, turunan [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Referensi 876 gerakan dari lampiran; CSV lengkap belum dimasukkan ke runtime pada perubahan ini. |
| `app/data/forza_exercises_catalog.json` | Katalog turunan free-exercise-db yang sudah ada di repo (59 gerakan) | Default runtime pada snapshot ini; `sample_exercises.json` sebagai fallback lama. |
| Data Dictionary Project Asisten AI Forza GYM (V1).docx | Dokumen tim DS | Acuan kolom; rujukan dataset permintaan diganti V2 sesuai keputusan tim. |
| Project Plan A26-CS179 dan Checklist Tech Stack Asah 2026 | Dokumen capstone tim/program | Scope, Main Quest, Side Quest dan indikator pengujian. |

Dataset lama tidak dibaca, dilatih, atau dievaluasi oleh pipeline baru. File V1 historis pada repo tidak dihapus untuk menjaga riwayat kolaborasi. V2 memiliki kolom `id_request`, `teks_permintaan`, `label_otot_utama`, `label_tingkat`, `label_kategori_tujuan`, `is_valid_context`. Hanya `label_otot_utama` menjadi target ML (sesuai scope); `is_valid_context` untuk audit guardrails. Tidak ada model klasifikasi tambahan.

**EDA V2:** 600 baris, 10 kelas × 60, imbalance ratio 1.0; 540 valid dan 60 invalid (`none`); missing value, duplikat baris, ID, dan cleaned text = 0. Tidak perlu oversampling untuk imbalance. Dataset merupakan simulasi, bukan log member asli; jangan memasukkan data pribadi ke repo atau API.

## 4. Teknologi dan daftar sumber final

| Teknologi | Fungsi | Dokumentasi |
|---|---|---|
| Python | Bahasa pemrograman | https://www.python.org/ |
| FastAPI | REST API & Swagger | https://fastapi.tiangolo.com/ |
| Uvicorn | ASGI server | https://www.uvicorn.org/ |
| Pydantic | Skema dan validasi | https://docs.pydantic.dev/ |
| HTTPX | HTTP client LLM dan MockTransport untuk tes | https://www.python-httpx.org/ |
| python-dotenv | Dependensi konfigurasi; kode membaca environment variable OS | https://pypi.org/project/python-dotenv/ |
| scikit-learn 1.8.0 | TF-IDF, LinearSVC, LogisticRegression, MultinomialNB, CV dan metrik | https://scikit-learn.org/stable/ |
| joblib | Serialisasi artefak classifier | https://joblib.readthedocs.io/ |
| pytest | Pengujian regresi | https://docs.pytest.org/ |
| pandas | EDA notebook | https://pandas.pydata.org/docs/ |
| Matplotlib | Grafik dan confusion matrix | https://matplotlib.org/stable/ |
| Jupyter / nbformat / nbclient | Notebook dan eksekusi/reproduksi | https://jupyter.org/ / https://nbformat.readthedocs.io/ / https://nbclient.readthedocs.io/ |
| Google Gemini API | Provider LLM yang didukung | https://ai.google.dev/gemini-api/docs |
| OpenAI API | Provider alternatif | https://platform.openai.com/docs/ |
| Git/GitHub | Version control dan kolaborasi | https://docs.github.com/ |
| Render | Konfigurasi hosting alternatif (lihat `../render.yaml`) | https://render.com/docs |
| Vercel | Hosting REST API FastAPI online (lihat `vercel.json`) | https://vercel.com/docs |

Dependensi runtime: `requirements.txt`. Dependensi eksperimen/tes: `requirements-dev.txt`. scikit-learn dipin 1.8.0 untuk kompatibilitas joblib; load hanya artefak tepercaya. Tes lokal menggunakan Python 3.13.5; env Conda Python 3.11 dari skrip existing belum diuji di Windows pada sesi ini. Dokumentasi provider/kuota belum diverifikasi live; tidak ada key asli yang digunakan. Model LLM dipilih melalui `LLM_MODEL` dan provider melalui `LLM_PROVIDER`, key melalui `LLM_API_KEY`.

## 5. Eksperimen classifier V2

Reproduksi: `python scripts/train_classifier.py`. Laporan: `app/models/metrics.json`; artefak: `app/models/muscle_classifier.joblib`; notebook dengan output: `notebooks/muscle_classifier_experiment.ipynb`.

- Stratified split 75/25, seed 42: 450 training, 150 held-out (15 per kelas). ID split dan SHA-256 dataset disimpan di metrics; artefak disimpan tanpa refit pada holdout.
- Word TF-IDF (1–2 gram) + character TF-IDF (3–5 gram); empat kandidat existing dipertahankan. Augmentasi sinonim untuk kandidat augmented dilakukan di fit setiap fold dan fit final saja; hasil train augmented 842. Lima fold CV pada training, bukan test.
- Pemilihan memakai **macro F1 CV training tertinggi**, lalu perbandingan semua kandidat pada test yang sama. Bukan memilih berdasarkan test.

| Model | N train | CV macro F1 | Test accuracy | Test macro F1 | Test weighted F1 |
|---|---:|---:|---:|---:|---:|
| `tfidf_linear_svc_tuned_aug` | 842 | 91.72% | 93.33% | 93.19% | 93.19% |
| `tfidf_logreg_baseline` | 450 | 91.22% | 94.00% | 93.97% | 93.97% |
| `tfidf_logreg_tuned_aug` | 842 | 91.03% | 92.67% | 92.56% | 92.56% |
| `tfidf_multinomial_nb_aug` | 842 | 72.21% | 73.33% | 74.86% | 74.86% |

**Terpilih: `tfidf_linear_svc_tuned_aug_v2`** (CV macro F1 91.72%, test accuracy 93.33%, test macro F1 93.19%). Logistic Regression baseline memiliki test F1 lebih tinggi (93.97%), tetapi CV training lebih rendah (91.22%). Karena test bukan dasar pemilihan, LinearSVC tetap dipilih. Artefak sekitar 957 KiB. Notebook memverifikasi bahwa prediksi artefak pada 150 ID holdout mereproduksi metrics dan menampilkan confusion matrix/classification report.

Keterbatasan: 600 baris dummy bukan data pengguna nyata; split berbasis baris tidak menjamin pemisahan keluarga template/parafrasa; set uji independen dari anggota lain atau PT belum tersedia. Nilai F1 tidak membuktikan mutu menu, keamanan medis, atau keberhasilan integrasi. Jangan mengklaim performa produksi.

## 6. Guardrails dan hasil uji

- Pola kata/frasa pada `normalized_text` (sebelum stopword) memprioritaskan medis/cedera, lalu topik OOD dan syarat sinyal latihan umum. Penolakan sopan: `422 MEDICAL_OUT_OF_SCOPE` atau `422 OUT_OF_SCOPE`. Tidak memanggil generator/LLM untuk query ditolak. Aturan digunakan oleh kedua mode classifier.
- Disclaimer PT tetap di `data.disclaimer` pada menu sukses, termasuk fallback; pesan error juga memuat disclaimer. Bentuk respons tidak berubah. Backend/frontend harus tetap menampilkan field tersebut.
- Guardrails bukan pemeriksaan medis atau sistem keamanan sempurna; pola dapat melewatkan paraphrase/typo, bahasa asing, atau prompt injection baru. Tidak semua pertanyaan kebugaran berlabel valid di DS sesuai batasan klinis Project Plan.

### 6.1 Sepuluh pertanyaan OOD — hasil notebook aktual

Kedua endpoint diuji secara lokal dengan model V2, bukan layanan online. Set ini berasal dari regression test existing, diketahui saat menyusun aturan, sehingga bukan set independen.

| Pertanyaan | Prediksi ML mentah | Guardrail | HTTP prediksi / menu | Hasil |
|---|---|---|---|---|
| 1. Siapa presiden Indonesia? | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 2. Bagaimana cuaca di Yogyakarta? | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 3. Berikan resep nasi goreng | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 4. Tuliskan kode Python untuk kalkulator | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 5. Berapa harga Bitcoin hari ini? | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 6. Rekomendasikan film komedi | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 7. Ceritakan sejarah Majapahit | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 8. Kapan jadwal kereta ke Jakarta? | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 9. Bagaimana cara menghitung integral? | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |
| 10. Buatkan puisi tentang cinta | `none` | `OUT_OF_SCOPE` | 422 / 422 | Lulus |

Hasil: **10/10** ditolak di kedua endpoint, dengan disclaimer. Audit 60 baris `is_valid_context=0` dari V2: **60/60** ditolak (32 medis, 28 OOD); 15/15 invalid pada holdout juga ditolak. Dari 540 baris valid, 537 diterima guardrail dan 3 ditolak untuk alasan keselamatan: `REQ-347` nyeri siku, `REQ-419` pascamelahirkan, `REQ-428` obesitas. Ini mismatch label DS terhadap aturan konservatif, perlu review DS/PT; tidak mengubah label CSV asli. Audit menggunakan seluruh V2 dan bukan evaluasi independen.

### 6.2 Automated tests — hasil lokal aktual

| Skenario | Hasil |
|---|---|
| `tests/test_guardrails.py` | 107 passed |
| `tests/test_preprocessing.py` + `tests/test_api.py` existing | 10 passed |
| `python -m pytest -q --disable-warnings` | **117 passed**, 0 failed, 0 skipped, 0 xfail (8 warning deprecation dari Field example) |
| Timeout HTTPX (Gemini/OpenAI, fallback off) | 504 `AI_SERVICE_TIMEOUT` |
| HTTP upstream 429 (Gemini/OpenAI, fallback off) | 429 `AI_QUOTA_EXCEEDED` |
| Timeout/429 fallback on | 200, `template_fallback_after_llm_error` + disclaimer |
| Mock LLM sukses / template lokal | 200 + disclaimer |
| Guardrail integration, ML dan rule-based | Penolakan 422 pada kedua endpoint, tanpa pemanggilan generator |

Timeout dan quota diuji menggunakan `httpx.MockTransport` pada HTTP client sungguhan (bukan mem-bypass handler FastAPI). Tidak menggunakan kredensial nyata atau panggilan jaringan. Hasil ini tidak menggantikan smoke test Gemini asli.

## 7. Kontrak REST API

Dokumen lintas tim: [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md). Route dan bentuk respons existing dipertahankan:

- **Base URL live (Vercel):** `https://forza-gym-ai-service.vercel.app`
- **Swagger UI live:** `https://forza-gym-ai-service.vercel.app/docs` (`GET /` redirect 307 ke `/docs`)

| Method | Path | Keterangan |
|---|---|---|
| GET | `/health` | Status, `model_loaded`, `classifier_mode`, `llm_configured` |
| POST | `/api/v1/predict-muscle` | Klasifikasi query |
| POST | `/api/v1/recommend-workout` | Menu dengan alat yang tersedia |
| GET | `/docs` | Swagger UI |

**Hasil smoke test live (7 Desember 2026):**
- `GET /health`: HTTP `200`, `status: "ok"`, `model_loaded: true`, `classifier_mode: "tfidf_linear_svc_tuned_aug_v2"`, `llm_configured: true`
- `GET /docs`: HTTP `200` (Swagger UI aktif)
- `POST /api/v1/recommend-workout` (`"hari kaki"`, alat `Dumbbell`): HTTP `200`, `generation_mode: "llm_gemini"`, 3 gerakan `Dumbbell` + `disclaimer` PT
- `POST /api/v1/predict-muscle` (OOD `"resep nasi goreng"`): HTTP `422` `OUT_OF_SCOPE` + `disclaimer` PT
- `POST /api/v1/recommend-workout` (medis `"saya sakit lutut, minta resep obat anti nyeri"`): HTTP `422` `MEDICAL_OUT_OF_SCOPE` + `disclaimer` PT
- `POST /api/v1/recommend-workout` (alat `Treadmill` status `maintenance`): HTTP `404` `NO_MATCHING_EQUIPMENT` + `disclaimer` PT

Header `X-API-Key` diperlukan bila server mengatur `AI_SERVICE_API_KEY`. Error codes: 400 invalid request, 401 unauthorized, 422 validation/OOD/medical, 404 no matching equipment, 429 quota, 502 upstream, 504 timeout, 500 internal. Untuk melihat 429/504 asli pada mock, fallback harus false; bila true, fallback template menghasilkan 200. `GET /health` dan respons prediksi sukses bukan saran latihan sehingga tidak membutuhkan disclaimer.

## 8. Menjalankan secara lokal (Windows PowerShell)

Dari root repo:

```powershell
cd ai-service
conda activate forza-ai
python -m pip install -r requirements-dev.txt
python scripts/train_classifier.py
python -m pytest -q
python -m jupyter notebook notebooks/muscle_classifier_experiment.ipynb
```

Jika env belum ada: `conda create -n forza-ai python=3.11 -y`, lalu activate. Notebook yang dibundel sudah berisi output; Run All sesudah training jika ingin reproduksi. Training menimpa artefak dan metrics (timestamp berubah); jika sekadar verifikasi patch, jangan retrain sebelum menguji artefak bundled. Jalankan server pada terminal terpisah:

```powershell
$env:LLM_PROVIDER = 'none'
$env:ALLOW_TEMPLATE_FALLBACK = 'true'
python -m uvicorn app.main:app --reload
```

Buka http://127.0.0.1:8000/docs dan `/health`; pastikan `model_loaded=true` dan `classifier_mode=tfidf_linear_svc_tuned_aug_v2`. Contoh prediksi:

```powershell
Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:8000/api/v1/predict-muscle' -ContentType 'application/json' -Body (@{query='hari kaki'} | ConvertTo-Json)
```

Untuk uji LLM nyata, atur `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY` di environment server sebelum start. Jangan commit key, `.env`, atau data pribadi. `ALLOW_TEMPLATE_FALLBACK=false` hanya untuk mengamati error upstream; default true untuk demo. Jangan mengasumsikan `.env` dibaca otomatis: config existing membaca environment OS. Render build command memakai script training sehingga sekarang membaca V2; deploy belum diuji live.

## 9. Tindak lanjut tim

- Dimas: guardrails, pengujian, notebook, README, dan migrasi model V2 telah diimplementasikan dan diuji lokal; commit/push oleh pemilik akun.
- Adhafa/FS: review kompatibilitas alat spesifik, kontribusi LLM pada menu sesuai Main Quest, dan validasi end-to-end online. Jangan langsung mengaktifkan CSV 876 pada filter kategori tanpa uji kecocokan alat.
- DS/PT: review 3 label valid yang ditolak dan siapkan set uji independen; review rekomendasi dengan PT/PIC.
- Semua tim: konfirmasi kontrak, deploy, catat hasil uji dan feedback UMKM sesuai Project Plan. Tidak ada klaim dampak bisnis atau integrasi website produksi.
