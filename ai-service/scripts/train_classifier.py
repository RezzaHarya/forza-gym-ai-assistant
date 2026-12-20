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
import sklearn
from sklearn.base import clone
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.svm import LinearSVC

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

from app.preprocessing import preprocess_text  # noqa: E402

DATASET_PATH = AI_SERVICE_DIR / "app" / "data" / "dataset_permintaan_latihan_v2.csv"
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
    if len(set(texts)) != len(texts):
        raise ValueError("Duplicate preprocessed text: resolve before splitting")
    indices = list(range(len(rows)))
    train_idx, test_idx = train_test_split(indices, test_size=0.25, random_state=42, stratify=labels)
    x_train = [texts[i] for i in train_idx]
    y_train = [labels[i] for i in train_idx]
    x_test = [texts[i] for i in test_idx]
    y_test = [labels[i] for i in test_idx]
    x_train_aug, y_train_aug = augment_train_only(x_train, y_train)
    cv_splitter = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    results, pipelines = [], {}
    for key, desc, use_aug, pipe in build_candidates():
        fold_scores = []
        for fit_idx, val_idx in cv_splitter.split(x_train, y_train):
            fx, fy = [x_train[i] for i in fit_idx], [y_train[i] for i in fit_idx]
            if use_aug:
                fx, fy = augment_train_only(fx, fy)
            fold_model = clone(pipe).fit(fx, fy)
            fold_scores.append(float(f1_score([y_train[i] for i in val_idx],
                fold_model.predict([x_train[i] for i in val_idx]), average="macro", zero_division=0)))
        xt, yt = (x_train_aug, y_train_aug) if use_aug else (x_train, y_train)
        pipe.fit(xt, yt)
        pipelines[key] = pipe
        results.append({"model_key": key, "description": desc, "train_samples": len(xt),
                        "test_samples": len(x_test), "cv5_macro_f1": sum(fold_scores)/5})
    # Selection uses training CV only; the untouched test set is for reporting.
    results.sort(key=lambda r: r["cv5_macro_f1"], reverse=True)
    best = results[0]
    for result in results:
        pred = pipelines[result["model_key"]].predict(x_test)
        result.update(test_accuracy=round(float(accuracy_score(y_test,pred)), 4),
                      test_macro_f1=round(float(f1_score(y_test,pred,average="macro",zero_division=0)),4),
                      test_weighted_f1=round(float(f1_score(y_test,pred,average="weighted",zero_division=0)),4))
        result["cv5_macro_f1"] = round(result["cv5_macro_f1"], 6)
    # Export the evaluated pipeline itself, not a refit on test examples.
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(DATASET_PATH.read_bytes()).hexdigest()
    stamp = datetime.now(timezone.utc).isoformat()
    split = {"random_state":42,"test_size":0.25,"train_ids":[rows[i]["id_request"] for i in train_idx],
             "test_ids":[rows[i]["id_request"] for i in test_idx]}
    joblib.dump({"pipeline":pipelines[best["model_key"]],"model_version":f"{best['model_key']}_v2",
                 "trained_at":stamp,"dataset_version":DATASET_PATH.name,"dataset_sha256":digest,
                 "sklearn_version":sklearn.__version__,"test_ids":split["test_ids"]},MODEL_OUTPUT_PATH)
    audit.update(train_split_rows=len(x_train),train_augmented_rows=len(x_train_aug),test_split_rows=len(x_test),
                 imbalance_handling="Balanced classes; existing class_weight and train-only augmentation retained as candidate settings.")
    payload={"generated_at":stamp,"dataset_version":DATASET_PATH.name,"dataset_sha256":digest,
             "sklearn_version":sklearn.__version__,"dataset_audit":audit,"split":split,
             "best_model":best["model_key"],"selection_reason":f"Highest training-only 5-fold CV macro F1: {best['cv5_macro_f1']:.6f}; holdout excluded from selection.",
             "comparison_table":results,"known_limitations":["600 synthetic rows, not real member requests.",
             "Stratified row split; similar templates may cross folds or holdout. No source-family grouping available.",
             "Scores describe raw classifier, not guardrails or end-to-end recommendation quality."]}
    METRICS_OUTPUT_PATH.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(results,indent=2)); print("Selected:",best["model_key"])


if __name__ == "__main__":
    main()
