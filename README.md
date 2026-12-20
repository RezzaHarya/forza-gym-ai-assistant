# Asisten Latihan Forza GYM

Aplikasi web untuk rekomendasi menu latihan berdasarkan permintaan member dan inventaris alat. Admin mengelola inventaris serta referensi gerakan.

## Struktur

- `forza-gym-frontend/` — aplikasi Next.js versi deployment.
- `forza-gym-backend/` — API Express, Prisma dan PostgreSQL versi deployment.
- `ai-service/` — FastAPI, classifier, artefak model, skrip pelatihan dan tes.
- `data-science/` — dataset dan notebook analisis.
- `docs/panduan-penggunaan.md` — panduan member dan admin.
- `frontend/` dan `backend/` — kode dari branch pengembangan sebelumnya, dipertahankan untuk riwayat proyek. Gunakan folder versi deployment untuk menjalankan aplikasi.

## Persiapan lokal

Siapkan Node.js yang kompatibel dengan Next.js dan Prisma 7, Python 3.11 atau versi yang kompatibel dengan scikit-learn 1.8.0, serta PostgreSQL/Supabase.

1. Di `ai-service`, salin `.env.example` ke `.env` jika diperlukan. Buat virtual environment dan instal `python -m pip install -r requirements-dev.txt`. Jalankan `python -m uvicorn app.main:app --reload --port 8000`. Untuk variabel environment, ekspor dari shell atau gunakan konfigurasi environment server.
2. Di `forza-gym-backend`, salin `.env.example` ke `.env`. Isi koneksi database, JWT secret dan konfigurasi lain sesuai kebutuhan. Jalankan `npm ci`, `npx prisma generate`, lalu `npx prisma migrate deploy` pada database pengembangan yang telah disiapkan. Jalankan `npm run dev`.
3. Di `forza-gym-frontend`, salin `.env.example` ke `.env.local`, jalankan `npm ci` dan `npm run dev`. Buka http://localhost:3000.
4. Bila mengaktifkan API key AI, samakan `AI_SERVICE_API_KEY` pada layanan AI dengan `GEN_AI_API_KEY` pada backend. Konfigurasi Google SSO dan LLM memerlukan kredensial masing-masing.

Jangan commit kredensial atau berkas `.env` asli.

## Model ML

[Unduh model AI melalui Google Drive](https://drive.google.com/drive/folders/1nMgtDBlLXRkRR60c6Er642JfmiLj8ADN?usp=sharing). Unduh `muscle_classifier.joblib` dan simpan di `ai-service/app/models/muscle_classifier.joblib`.

Artefak classifier tersedia di [ai-service/app/models/muscle_classifier.joblib](ai-service/app/models/muscle_classifier.joblib). Unduh melalui GitHub atau gunakan berkas dalam ZIP. Model dimuat otomatis oleh layanan AI. Untuk pelatihan ulang, jalankan `python scripts/train_classifier.py` dari folder `ai-service`. Lihat [README AI](ai-service/README.md) untuk metrik, batasan dan evaluasi. Muat hanya artefak tepercaya.

## Pengujian

Dari `ai-service`, jalankan `python -m pytest -q` setelah menginstal dependensi pengembangan. Integrasi aplikasi memerlukan database dan konfigurasi layanan yang sesuai.
