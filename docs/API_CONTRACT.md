# Kontrak API Layanan AI (Forza GYM - Tim A26-CS179)

Dokumen ini jadi acuan komunikasi antara `backend/` (FS), `ai-service/` (Gen AI), dan `data-science/` (DS). Update `v1.1` (Minggu 2): label kelompok otot diselaraskan dengan Data Dictionary DS (dataset permintaan aktif `dataset_permintaan_latihan_v2.csv`).

Catatan penting: `frontend/` tidak memanggil `ai-service/` atau API LLM secara langsung. Semua request lewat `backend/`.

## 1. Info Dasar

- Base URL lokal: `http://localhost:8000`
- Base URL deploy: `https://forza-gym-ai-service.vercel.app` (Swagger UI: `https://forza-gym-ai-service.vercel.app/docs`)
- Format body: `application/json`
- Swagger UI: `GET /docs`
- Header opsional (kalau `AI_SERVICE_API_KEY` diisi di env): `X-API-Key: <key>`

## 2. Kode Kelompok Otot Standar

Dipakai bareng oleh dataset DS, model di `ai-service/`, dan database di `backend/`:

| Kode (DS V2) | Label | Contoh Input |
| :--- | :--- | :--- |
| `quadriceps` | Kaki (Paha & Leg Day) | "leg day", "hari kaki", "latihan paha" |
| `chest` | Dada | "chest day", "latihan dada", "bench press" |
| `lats` | Punggung (Lats) | "back day", "latihan punggung", "lat pulldown" |
| `shoulders` | Bahu | "shoulder day", "latihan bahu" |
| `biceps` | Lengan (Bisep) | "bicep curl", "arm day" |
| `triceps` | Lengan (Trisep) | "tricep pushdown", "lengan belakang" |
| `abdominals` | Perut / Core | "latihan perut", "abs", "sixpack" |
| `full_body` | Full Body | "full body", "baru pertama gym" |
| `cardio` | Kardio | "kardio", "treadmill", "sepeda statis" |

Catatan: label `none` pada dataset DS dipetakan ke error `422 OUT_OF_SCOPE`. Alias lama (`legs`, `back`, `arms`, `core`) tetap dikenali di `recommender.py` supaya backward-compatible.

## 3. Endpoint

### `GET /health`
Buat cek status server (dipakai hosting dan backend).

```json
{
  "status": "ok",
  "service": "forza-gym-ai-service",
  "version": "0.2.0",
  "classifier_mode": "tfidf_linear_svc_tuned_aug_v2",
  "model_loaded": true,
  "llm_configured": false
}
```

### `POST /api/v1/predict-muscle`
Buat cek hasil preprocessing dan klasifikasi otot secara terpisah.

Request:
```json
{
  "query": "Saya member baru, hari ini mau hari kaki"
}
```

Response `200`:
```json
{
  "status": "success",
  "data": {
    "original_query": "Saya member baru, hari ini mau hari kaki",
    "cleaned_query": "member baru leg day",
    "tokens": ["member", "baru", "leg", "day"],
    "muscle_group": "quadriceps",
    "muscle_group_label": "Kaki (Paha & Leg Day)",
    "confidence": 0.68,
    "is_in_scope": true,
    "classifier_version": "tfidf_linear_svc_tuned_aug_v2"
  }
}
```

### `POST /api/v1/recommend-workout`
Endpoint utama yang dipanggil backend setelah ambil daftar alat dari database.

Request:
```json
{
  "query": "leg day untuk pemula",
  "available_equipment": [
    {
      "id": "eq-001",
      "name": "Leg Press Machine",
      "muscle_group": "legs",
      "status": "available"
    },
    {
      "id": "eq-002",
      "name": "Dumbbell",
      "muscle_group": "full_body",
      "status": "available"
    },
    {
      "id": "eq-003",
      "name": "Lat Pulldown Machine",
      "muscle_group": "back",
      "status": "maintenance"
    }
  ],
  "max_exercises": 4
}
```

Keterangan field:
- `query`: wajib, 2-300 karakter, tidak boleh kosong atau spasi saja.
- `available_equipment`: wajib berupa array. AI hanya memakai alat dengan `status: "available"`.
- `max_exercises`: opsional, default `4` (1-8).

Response `200`:
```json
{
  "status": "success",
  "data": {
    "muscle_group": "legs",
    "muscle_group_label": "Kaki",
    "confidence": 0.9,
    "cleaned_query": "leg day pemula",
    "generation_mode": "template_fallback",
    "generated_at": "2026-11-20T11:25:00+00:00",
    "summary": "Berikut 2 saran gerakan Kaki untuk pemula sesuai alat yang tersedia di Forza GYM.",
    "exercises": [
      {
        "name": "Leg Press",
        "equipment": "Leg Press Machine",
        "sets": 3,
        "reps": "10-12",
        "rest_seconds": 60,
        "notes": "Dorong beban pelan dan terkontrol, jangan kunci lutut waktu kaki lurus."
      },
      {
        "name": "Goblet Squat",
        "equipment": "Dumbbell",
        "sets": 3,
        "reps": "10-12",
        "rest_seconds": 60,
        "notes": "Pegang dumbbell di depan dada, jaga punggung tetap lurus waktu turun."
      }
    ],
    "disclaimer": "Catatan: Saran menu latihan ini cuma referensi umum buat awal latihan, bukan pengganti arahan Personal Trainer (PT). Kalau punya riwayat cedera atau kondisi kesehatan tertentu, sebaiknya tanya langsung ke PT Forza GYM atau dokter."
  }
}
```

## 4. Format Error

Semua error pakai bentuk JSON yang sama:

```json
{
  "status": "error",
  "error": {
    "code": "OUT_OF_SCOPE",
    "message": "Maaf, asisten ini khusus untuk saran menu latihan di Forza GYM.",
    "details": null
  }
}
```

| HTTP | Code | Keterangan |
| :---: | :--- | :--- |
| `400` | `INVALID_REQUEST` | Query kosong atau terlalu pendek |
| `401` | `UNAUTHORIZED` | `X-API-Key` salah (kalau fitur key diaktifkan) |
| `422` | `VALIDATION_ERROR` | Payload tidak sesuai skema |
| `422` | `OUT_OF_SCOPE` | Pertanyaan di luar topik gym |
| `422` | `MEDICAL_OUT_OF_SCOPE` | Pertanyaan cedera / medis |
| `404` | `NO_MATCHING_EQUIPMENT` | Tidak ada alat `available` yang cocok dengan otot diminta |
| `429` | `AI_QUOTA_EXCEEDED` | Kuota API LLM habis (kalau fallback dimatikan) |
| `502` | `AI_UPSTREAM_ERROR` | Koneksi ke API LLM gagal |
| `504` | `AI_SERVICE_TIMEOUT` | API LLM timeout |
| `500` | `INTERNAL_ERROR` | Error tak terduga di server |

Catatan Checkpoint 2: struktur respons dan HTTP code tetap sama. Pesan error menyertakan disclaimer PT; menu sukses tetap menyimpan disclaimer di `data.disclaimer`. HTTP 429/504 diteruskan jika fallback dinonaktifkan; dengan fallback aktif, respons menu 200 menggunakan `template_fallback_after_llm_error`.

## 5. Aturan Perubahan

Kalau ada perubahan kontrak setelah Minggu 1, kabari dulu di grup / papan tugas supaya integrasi FS, Gen AI, dan DS tidak putus.
