# 📸 Sistem AI Image Analysis & Tagging Otomatis [I2]
### Platform Pemrosesan Citra Cerdas Berbasis Vision AI, Object-Oriented Programming (OOP), & ETLE Command Center

Sistem perangkat lunak modular yang dirancang secara presisi untuk memenuhi **seluruh 20 butir Rubrik Tugas Besar Pemrograman Berorientasi Objek (OOP) Topik [I2]**: Captioning naratif, Tagging kata kunci, Deteksi objek, Kategorisasi citra, Palet warna dominan, Ekstraksi teks OCR, Moderasi konten otomatis, dan Manajemen koleksi foto cerdas — dilengkapi **Backend FastAPI (`api.py`)** dan **Dashboard Web Modern React 19 + TypeScript + Tailwind CSS v4 (`frontend/`)**.

---

## 🏛️ Arsitektur Proyek: Modul Inti Rubrik vs Modul Ekstensi Web & ETLE

Struktur kode dipisahkan secara bersih agar mudah diuji dan dinilai:

### 📦 1. Modul Inti Rubrik [I2] (OOP, AI Vision, & Koleksi)
Seluruh 20 butir rubrik penilaian tugas besar diimplementasikan pada modul inti berikut:
- **`vision_client.py`**:
  - `VisionClient(ABC)`: Abstract Base Class dengan kontrak polimorfik `@abstractmethod def analyze()`.
  - `GeminiVisionClient`: Integrasi Google GenAI SDK (`google-genai`) dengan structured JSON response.
  - `GPT4VisionClient`: Integrasi OpenAI GPT-4o Vision API via HTTP payload dengan fallback simulasi cerdas.
  - `MockVisionClient`: Mode offline deterministik tanpa API key untuk demo dan unit testing.
  - `YOLOv8VisionClient`: Engine Computer Vision lokal berbasis YOLOv8 + EasyOCR.
  - `VisionAPIException`: Custom exception handling untuk kegagalan komunikasi, berkas tidak ditemukan, input tidak valid, dan error parsing JSON.
  - `PhotoAnalysisResult`: Pydantic data model terstruktur (`caption`, `tags`, `objects`, `kategori`, `is_safe`, `colors`, `ocr_text`).
  - `VisionClientFactory`: Penerapan **Factory Pattern** (`create("mock" | "gemini" | "gpt4" | "yolo")`, `register()` untuk provider baru).
  - `ImageAnalysisService`: Penerapan **Strategy Pattern** untuk penukaran engine AI secara dinamis saat runtime (`set_strategy`) dan komparasi hasil 2 provider (`compare_providers`).
- **`photo_collection.py`**:
  - `PhotoCollection`: Kelas agregat penyimpan koleksi foto, pencarian tag (`cari_by_tag`), filter kategori (`filter_kategori`), dan pemrosesan batch (`batch_analyze`).
  - `PhotoCollectionIterator`: Penerapan **Iterator Pattern** native (`__iter__` dan `__next__`).
  - `get_popular_tags()`: Statistik frekuensi tag terpopuler berbasis `collections.Counter`.
  - `ContentModerator`: Pengecekan kelayakan publik (`is_safe`), filter foto safe/unsafe, dan penyusunan laporan moderasi (`generate_moderation_report`).
  - `CollectionCSVExporter`: Penulisan berkas ekspor CSV yang terisolasi mematuhi prinsip **SOLID (Single Responsibility Principle)**.
- **`cli.py` & `main.py`**:
  - Antarmuka baris perintah (CLI) interaktif (Menu 1–10) dan flag otomatis.
  - Fungsi `display_photo_result(result, top_n_tags=5)` untuk menampilkan caption naratif dan top tag per foto sesuai spesifikasi rubrik.

### 🚀 2. Modul Ekstensi ETLE & Web Dashboard (FastAPI + React TS)
- **`pipeline.py`**, **`detector.py`**, **`ocr_engine.py`**, **`visualizer.py`**, **`database.py`**: Pipeline Computer Vision (YOLOv8 + ByteTrack + EasyOCR), validasi dokumen SIM/STNK multimodal, serta basis data SQLite multi-tabel (`traffic_logs`, `violations`, `document_validations`).
- **`api.py`**: Server **FastAPI** (REST API, MJPEG video streaming, SSE live-alerts, validasi upload & CORS, serta ekspor CSV/Excel) yang membungkus seluruh modul OOP di atas.
- **`frontend/`**: Dashboard Web modern berbasis **React 19 + TypeScript + Tailwind CSS v4 + Motion (`motion/react`) + Zustand + Zod + Recharts** dengan 5 Tab utama (lihat [frontend/README.md](frontend/README.md)).

---

## 📋 Pemetaan 20 Fitur Rubrik [I2] ke Kode Sumber

### A. Fitur Dasar & Analisis (1–10)
| No | Kebutuhan Rubrik | Lokasi Implementasi | Penjelasan Teknis |
|:---:|:---|:---|:---|
| **1** | **Definisi `VisionClient` (ABC)** | `vision_client.py` (`VisionClient`) | Kelas abstrak berbasis `abc.ABC` dengan `@abstractmethod analyze()`. |
| **2** | **`GeminiVisionClient extends VisionClient`** | `vision_client.py` (`GeminiVisionClient`) | Mengirim gambar ke Google GenAI SDK (`google-genai`), parse JSON ke skema terstruktur. |
| **3** | **`MockVisionClient` (Mode Offline)** | `vision_client.py` (`MockVisionClient`) | Mode demo tanpa API key dan tanpa internet, deterministik & cepat. |
| **4** | **Raise `VisionAPIException` saat error / parse gagal** | `vision_client.py` (`VisionAPIException`) | Custom exception saat terjadi kegagalan jaringan, parsing JSON rusak (422), berkas hilang, atau input tidak didukung. |
| **5** | **`_encode_image()` (Base64)** | `vision_client.py` (`VisionClient._encode_image`) | Mengonversi file path, bytes, atau objek `PIL.Image` menjadi string base64 UTF-8. |
| **6** | **`PhotoAnalysisResult`** | `vision_client.py` (`PhotoAnalysisResult`) | Pydantic Model: `caption`, `tags`, `objects`, `kategori`, `is_safe`, `colors`, `ocr_text`. |
| **7** | **`analyze() -> PhotoAnalysisResult`** | Seluruh turunan `VisionClient` | Kontrak metode polimorfik yang mengembalikan objek `PhotoAnalysisResult`. |
| **8** | **`ContentModerator` (Cek `is_safe` & filter unsafe)** | `photo_collection.py` (`ContentModerator`) | Evaluasi kelayakan publik dan filter foto safe/unsafe (tersedia juga di Tab 4 Web UI). |
| **9** | **`PhotoCollection.tambah()`** | `photo_collection.py` (`PhotoCollection.tambah`) | Menambahkan objek hasil analisis ke dalam koleksi internal dengan validasi tipe. |
| **10**| **Tampilkan caption & top tags per foto (CLI)** | `cli.py` / `main.py` (`display_photo_result`) | Menampilkan format rapi caption naratif dan top-N tag teratas di terminal. |

### B. Fitur Koleksi & Manajemen Lanjutan (11–20)
| No | Kebutuhan Rubrik | Lokasi Implementasi | Penjelasan Teknis |
|:---:|:---|:---|:---|
| **11**| **`PhotoCollection.cari_by_tag()`** | `photo_collection.py`, Tab 4 Web UI | Pencarian foto berdasarkan tag kata kunci secara *case-insensitive*. |
| **12**| **`PhotoCollection.filter_kategori()`** | `photo_collection.py`, Tab 4 Web UI | Memfilter daftar foto berdasarkan kategori (Alam, Makanan, Dokumen, Kendaraan, dll). |
| **13**| **Iterator pada `PhotoCollection`** | `photo_collection.py` (`PhotoCollectionIterator`) | Implementasi murni **Iterator Pattern** (`__iter__` dan `__next__`), mendukung loop native `for p in collection`. |
| **14**| **Statistik tag terpopuler (`Counter`)** | `photo_collection.py`, Tab 4 Web UI | Menggunakan `collections.Counter` untuk menghitung frekuensi tag terbanyak. |
| **15**| **Batch analysis (Banyak foto)** | `photo_collection.py`, `api.py`, Tab 5 `AI Lab` | Memproses sekumpulan foto sekaligus dengan penanganan error per-berkas yang *graceful*. |
| **16**| **`GPT4VisionClient extends VisionClient`** | `vision_client.py`, `api.py`, Sidebar & Tab 5 | Provider OpenAI GPT-4o Vision API via HTTP payload JSON dengan fallback simulasi cerdas. |
| **17**| **Komparasi hasil 2 provider / engine** | `vision_client.py`, `cli.py`, `api.py`, Tab 5 `AI Lab` | Membandingkan caption, tag bersama (*shared tags*), dan tingkat keselarasan antar 2 engine. |
| **18**| **Laporan moderasi (Safe vs Unsafe)** | `photo_collection.py`, `cli.py`, Tab 4 Web UI | Rekapitulasi jumlah foto aman, foto tidak aman (unsafe), dan persentase kepatuhan kelayakan publik. |
| **19**| **Ekspor koleksi ke CSV (SOLID: SRP)** | `photo_collection.py` (`CollectionCSVExporter`) | Kelas terpisah khusus penulisan file CSV agar mematuhi *Single Responsibility Principle*. |
| **20**| **Design Pattern: Strategy** | `vision_client.py` (`ImageAnalysisService`) | Menukar engine Vision AI aktif secara dinamis saat runtime (`set_strategy`). |

---

## 🏛️ Konsep OOP yang Diterapkan

1. **Inheritance & Abstraction (ABC)**: `VisionClient(ABC)` diturunkan oleh `GeminiVisionClient`, `GPT4VisionClient`, `YOLOv8VisionClient`, dan `MockVisionClient`.
2. **Polymorphism**: Pemanggilan `client.analyze(image)` berjalan seragam untuk seluruh subclass tanpa membedakan implementasi internalnya.
3. **Exception Handling**: `VisionAPIException` menangani error jaringan, API error, parsing JSON rusak, dan input tidak valid.
4. **3 Design Patterns**: **Strategy Pattern** (`ImageAnalysisService`), **Iterator Pattern** (`PhotoCollectionIterator`), dan **Factory Pattern** (`VisionClientFactory`).
5. **4 Prinsip SOLID**: **SRP** (`PhotoCollection` / `ContentModerator` / `CollectionCSVExporter`), **OCP** (`VisionClientFactory.register()` & subclass baru), **LSP** (substitusi subclass `VisionClient`), dan **DIP** (`ImageAnalysisService` bergantung pada abstraksi `VisionClient`).

---

## 🚀 Panduan Instalasi & Persiapan

### 1. Prasyarat
- **Python 3.10+** (direkomendasikan menggunakan `uv` atau virtual environment `.venv`)
- **Node.js 20+ & pnpm** (untuk frontend React TS)

### 2. Instalasi Dependensi
- **Backend Python:**
  ```powershell
  uv sync
  # atau via pip: pip install -r requirements.txt
  ```
- **Frontend React:**
  ```powershell
  cd frontend
  pnpm install
  cd ..
  ```

### 3. Konfigurasi Environment Variable (Opsional)
Salin `.env.example` menjadi `.env` dan isi API Key sesuai kebutuhan (tanpa API key, sistem tetap berjalan menggunakan engine lokal YOLOv8 & Mock offline):
```env
GEMINI_API_KEY=AIzaSy...
GEMINI_MODEL=gemini-3.1-flash-lite
OPENAI_API_KEY=
GPT4_MODEL=gpt-4o
BACKEND_PORT=8000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

---

## 💻 Cara Menjalankan Program

### A. Menjalankan Dashboard Web (FastAPI + React TS) — Rekomendasi
1. **Cara Cepat (Windows PowerShell — membuka 2 jendela otomatis):**
   ```powershell
   .\start-dev.ps1
   ```
   Script otomatis membaca `BACKEND_PORT` dari `.env` (default `8000`), mengecek apakah port sudah dipakai, dan meneruskan `VITE_BACKEND_URL` ke proxy Vite. Jika port sedang bentrok, ubah `BACKEND_PORT` di `.env` atau override langsung:
   ```powershell
   .\start-dev.ps1 -Port 8002
   ```
2. **Atau manual di 2 terminal terpisah:**
   - **Terminal 1 (Backend FastAPI `:8000`):**
     ```powershell
     .venv\Scripts\python.exe -m uvicorn api:app --reload --port 8000
     ```
   - **Terminal 2 (Frontend Vite `:5173`):**
     ```powershell
     cd frontend; pnpm dev
     ```
     *(Jika backend memakai port selain `8000`, set `$env:VITE_BACKEND_URL="http://127.0.0.1:<port>"` sebelum menjalankan `pnpm dev`.)*

Buka **`http://localhost:5173`** di browser (Swagger API Docs tersedia di `http://127.0.0.1:8000/docs`).

**5 Tab Utama Dashboard:**
1. **🎥 Live Stream & Monitoring**: Pemantauan video demo / unggahan / webcam (`getUserMedia`) dengan MJPEG & SSE live alerts, serta inspeksi foto ETLE instan.
2. **🚨 Log Pelanggaran & Bukti**: Register pelanggaran SQLite, peninjauan bukti forensik (crop pengendara & plat nomor + payload JSON), dan ekspor CSV/Excel.
3. **📄 Validasi Dokumen (SIM/STNK)**: Verifikasi dokumen SIM/STNK dan *cross-check* kecocokan nomor polisi dengan tangkapan kamera.
4. **📊 Statistik & Galeri Koleksi**: Grafik arus lalu lintas (Recharts), galeri `PhotoCollection` (pencarian tag, filter kategori, filter `Safe Only / Unsafe Only`, top tags `Counter`), laporan moderasi (`ContentModerator`), dan ekspor koleksi CSV.
5. **🧪 AI Lab (Batch & Komparasi)**: Pemrosesan multi-foto (`PhotoCollection.batch_analyze`) dan komparasi 2 provider Vision AI (`YOLOv8`, `Gemini`, `GPT-4o`, `Mock`) secara berdampingan.

### B. Menjalankan via Baris Perintah (CLI)
1. **Menu Interaktif Lengkap (Menu 1–10):**
   ```powershell
   .venv\Scripts\python.exe cli.py
   ```
2. **Analisis Foto Tunggal (Caption & Top Tags — Rubrik Item 10):**
   ```powershell
   .venv\Scripts\python.exe cli.py --file "data/samples/kopi_dan_roti.jpg" --provider mock
   ```
3. **Komparasi 2 Engine Vision AI (Rubrik Item 17):**
   ```powershell
   .venv\Scripts\python.exe cli.py --compare "data/samples/kopi_dan_roti.jpg"
   ```
4. **Pemantauan Video Real-Time:**
   ```powershell
   .venv\Scripts\python.exe cli.py --demo
   ```

---

## 🧪 Rangkaian Pengujian Otomatis (Pytest & Vitest)

Seluruh fungsionalitas inti, kasus negatif (`pytest.raises`), endpoint FastAPI, skema Zod, store Zustand, dan komponen UI React telah diuji secara otomatis:

```powershell
# Backend (Pytest — 66 tests, 0 warnings)
.venv\Scripts\python.exe -m pytest -v

# Frontend (ESLint + Vitest 16 tests + TypeScript Build)
cd frontend; pnpm run lint; pnpm run test:run; pnpm run build
```

> **Catatan dependensi:** engine `mock`, `gemini`, dan `gpt4` tidak membutuhkan OpenCV/YOLO. Paket Computer Vision (`opencv-python`, `ultralytics`, `easyocr`, `torch`) hanya dimuat saat memakai `--provider yolo`, mode video, atau backend `api.py`.
