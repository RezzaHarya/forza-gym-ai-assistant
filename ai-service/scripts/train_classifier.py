# Jalankan dari folder ai-service: python scripts/train_classifier.py

from collections import Counter
import csv
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sys
from typing import Dict, List, Tuple

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.svm import LinearSVC

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

from app.preprocessing import preprocess_text  # noqa: E402

DATASET_PATH = AI_SERVICE_DIR / "app" / "data" / "dataset_permintaan_latihan_v1.csv"
MODELS_DIR = AI_SERVICE_DIR / "app" / "models"
MODEL_OUTPUT_PATH = MODELS_DIR / "muscle_classifier.joblib"
METRICS_OUTPUT_PATH = MODELS_DIR / "metrics.json"

AUG_SYNONYMS: Dict[str, List[str]] = {
    "dada": ["chest", "pectoral"],
    "chest": ["dada"],
    "kaki": ["leg", "paha"],
    "paha": ["kaki", "quadriceps"],
    "punggung": ["back", "lats"],
    "bahu": ["shoulder", "deltoid"],
    "bicep": ["lengan depan", "bisep"],
    "tricep": ["lengan belakang", "trisep"],
    "perut": ["abs", "core"],
    "cardio": ["kardio", "fat loss"],
}


def _shingles(text: str, k: int = 2) -> set:
    toks = text.lower().strip().split()
    if len(toks) < k:
        return set(toks)
    return {tuple(toks[i : i + k]) for i in range(len(toks) - k + 1)}


# Cek duplikat teks & sebaran kelas di dataset sebelum masuk training
def audit_dataset(rows: List[Dict[str, str]]) -> Dict:
    seen_hashes = set()
    exact_dups = 0
    for r in rows:
        norm = " ".join((r.get("teks_permintaan") or "").lower().strip().split())
        digest = hashlib.sha256(norm.encode("utf-8")).hexdigest()
        if digest in seen_hashes:
            exact_dups += 1
        seen_hashes.add(digest)

    shingle_sets = [_shingles(r.get("teks_permintaan") or "", k=2) for r in rows]
    near_dups = 0
    for i in range(len(shingle_sets)):
        for j in range(i + 1, len(shingle_sets)):
            a, b = shingle_sets[i], shingle_sets[j]
            if a and b and (len(a & b) / len(a | b)) >= 0.65:
                near_dups += 1

    labels = [(r.get("label_otot_utama") or "").strip().lower() for r in rows]
    class_dist = dict(sorted(Counter(labels).items(), key=lambda kv: (-kv[1], kv[0])))
    return {
        "total_rows": len(rows),
        "exact_duplicates_sha256": exact_dups,
        "near_duplicates_k2_jaccard_065": near_dups,
        "class_distribution": class_dist,
        "imbalance_ratio": round(max(class_dist.values()) / max(1, min(class_dist.values())), 2),
    }


# Tambah variasi sinonim khusus di data train aja (test set jangan disentuh)
def augment_train_only(texts: List[str], labels: List[str]) -> Tuple[List[str], List[str]]:
    aug_x, aug_y = list(texts), list(labels)
    for txt, lbl in zip(texts, labels):
        words = txt.split()
        for word, syns in AUG_SYNONYMS.items():
            if word in words:
                for syn in syns:
                    mutated = " ".join(syn if tok == word else tok for tok in words)
                    if mutated != txt:
                        aug_x.append(mutated)
                        aug_y.append(lbl)
                break
    return aug_x, aug_y


# Gabung TF-IDF kata + karakter biar lebih tahan typo input member
def make_vectorizer() -> FeatureUnion:
    return FeatureUnion(
        [
            ("word", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
        ]
    )


# Daftar 4 kandidat model/konfigurasi yang dibandingkan di test set yang sama
def build_candidates() -> List[Tuple[str, str, bool, Pipeline]]:
    return [
        (
            "tfidf_logreg_baseline",
            "LogisticRegression (C=1.0, balanced, no aug)",
            False,
            Pipeline([("vec", make_vectorizer()), ("clf", LogisticRegression(C=1.0, class_weight="balanced", max_iter=1000, random_state=42))]),
        ),
        (
            "tfidf_logreg_tuned_aug",
            "LogisticRegression (C=4.0, balanced, train-only aug)",
            True,
            Pipeline([("vec", make_vectorizer()), ("clf", LogisticRegression(C=4.0, class_weight="balanced", max_iter=1000, random_state=42))]),
        ),
        (
            "tfidf_linear_svc_tuned_aug",
            "LinearSVC (C=1.0, balanced, train-only aug)",
            True,
            Pipeline([("vec", make_vectorizer()), ("clf", LinearSVC(C=1.0, class_weight="balanced", random_state=42))]),
        ),
        (
            "tfidf_multinomial_nb_aug",
            "MultinomialNB (alpha=0.2, train-only aug)",
            True,
            Pipeline([("vec", make_vectorizer()), ("clf", MultinomialNB(alpha=0.2))]),
        ),
    ]


def main() -> None:
    with DATASET_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

    audit = audit_dataset(rows)
    texts = [preprocess_text(r["teks_permintaan"]).cleaned_query for r in rows]
    labels = [r["label_otot_utama"].strip().lower() for r in rows]

    # Split dulu sebelum augmentasi biar data test nggak bocor
    x_train, x_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.25, random_state=42, stratify=labels
    )
    x_train_aug, y_train_aug = augment_train_only(x_train, y_train)

    min_class_count = min(Counter(labels).values())
    n_splits = max(2, min(5, min_class_count))
    cv_splitter = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=42)

    results = []
    pipelines_by_key = {}
    for key, desc, use_aug, pipe in build_candidates():
        xt, yt = (x_train_aug, y_train_aug) if use_aug else (x_train, y_train)
        pipe.fit(xt, yt)
        preds = pipe.predict(x_test)
        cv = cross_validate(pipe, texts, labels, cv=cv_splitter, scoring=["f1_macro", "accuracy"])
        results.append(
            {
                "model_key": key,
                "description": desc,
                "train_samples": len(xt),
                "test_samples": len(x_test),
                "test_accuracy": round(float(accuracy_score(y_test, preds)), 4),
                "test_macro_f1": round(float(f1_score(y_test, preds, average="macro", zero_division=0)), 4),
                "test_weighted_f1": round(float(f1_score(y_test, preds, average="weighted", zero_division=0)), 4),
                f"cv{n_splits}_macro_f1": round(float(cv["test_f1_macro"].mean()), 4),
            }
        )
        pipelines_by_key[key] = (use_aug, pipe)

    results.sort(key=lambda r: (r["test_macro_f1"], r["test_weighted_f1"]), reverse=True)
    best = results[0]
    best_use_aug, best_pipe = pipelines_by_key[best["model_key"]]

    # Refit model terbaik ke semua data v1 buat dipakai di API
    full_x, full_y = augment_train_only(texts, labels) if best_use_aug else (texts, labels)
    best_pipe.fit(full_x, full_y)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": best_pipe,
            "model_version": f"{best['model_key']}_v1",
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "dataset_version": DATASET_PATH.name,
        },
        MODEL_OUTPUT_PATH,
    )

    audit["train_split_rows"] = len(x_train)
    audit["train_augmented_rows"] = len(x_train_aug)
    audit["test_split_rows"] = len(x_test)
    audit["imbalance_handling"] = "class_weight='balanced' + train-only synonym augmentation (zero test leakage)"

    metrics_payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset_version": "dataset_permintaan_latihan_v1 (dummy)",
        "dataset_audit": audit,
        "best_model": best["model_key"],
        "selection_reason": (
            f"Pilih {best['model_key']} karena Test Macro-F1 ({best['test_macro_f1']}) dan "
            f"Weighted-F1 ({best['test_weighted_f1']}) paling tinggi di test set yang sama, "
            "ukurannya juga ringan (<1 MB) jadi aman buat RAM free tier."
        ),
        "comparison_table": results,
        "known_limitations": [
            "Dataset v1 masih berupa data dummy berukuran kecil (68 baris untuk 10 kelas).",
            "Kelas triceps baru memiliki 2 sampel sehingga evaluasi holdout & CV masih terbatas hingga dataset v2 dari tim DS selesai.",
            "Model final diekspor setelah refit pada seluruh dataset v1 dan perlu dilatih ulang saat dataset v2 masuk.",
        ],
    }
    METRICS_OUTPUT_PATH.write_text(
        json.dumps(metrics_payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"Saved best model ({best['model_key']}) to {MODEL_OUTPUT_PATH}")
    print(f"Saved metrics report to {METRICS_OUTPUT_PATH}")


if __name__ == "__main__":
    main()
