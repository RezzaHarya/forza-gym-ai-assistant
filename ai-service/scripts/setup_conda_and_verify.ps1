# Skrip setup conda env forza-ai, resolve dependency pakai pip-compile, latih model, dan cek unit test
$ErrorActionPreference = "Stop"

$AiServiceDir = Split-Path -Parent $PSScriptRoot
Set-Location $AiServiceDir

$EnvName = "forza-ai"
$TempIn = Join-Path $AiServiceDir "requirements.in"
$TempLock = Join-Path $AiServiceDir "requirements.compiled.tmp"

# Buat conda env kosong secara normal kalau belum ada
$ExistingEnv = conda env list | Select-String -Pattern "^\s*$EnvName\s"
if (-not $ExistingEnv) {
    Write-Host "[1/4] Membuat conda env '$EnvName' (Python 3.11)..." -ForegroundColor Cyan
    conda create -n $EnvName python=3.11 -y
} else {
    Write-Host "[1/4] Conda env '$EnvName' sudah ada, lanjut install via pip..." -ForegroundColor Cyan
}

# Resolve dependency pakai pip-compile biar tidak tabrakan, lalu bersihkan file sementaranya
try {
    Write-Host "[2/4] Install lewat pip..." -ForegroundColor Cyan
    conda run -n $EnvName python -m pip install --upgrade pip pip-tools
    Copy-Item -Path (Join-Path $AiServiceDir "requirements.txt") -Destination $TempIn -Force
    conda run -n $EnvName python -m piptools compile $TempIn --output-file $TempLock --quiet
    conda run -n $EnvName python -m pip install -r $TempLock
} finally {
    if (Test-Path $TempIn) { Remove-Item $TempIn -Force }
    if (Test-Path $TempLock) { Remove-Item $TempLock -Force }
}

# Latih model classifier untuk generate muscle_classifier.joblib
Write-Host "[3/4] Melatih model classifier & generate app/models/muscle_classifier.joblib..." -ForegroundColor Cyan
conda run -n $EnvName python scripts/train_classifier.py

# Jalankan unit test preprocessing & API
Write-Host "[4/4] Menjalankan unit test preprocessing & API..." -ForegroundColor Cyan
conda run -n $EnvName python -m unittest tests/test_preprocessing.py tests/test_api.py -v

Write-Host "`nSelesai! File sementara (.in / .tmp) sudah dibersihkan. Untuk jalankan server lokal:" -ForegroundColor Green
Write-Host "  conda activate $EnvName"
Write-Host "  uvicorn app.main:app --reload"
