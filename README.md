# Simple Task Management App

Aplikasi manajemen tugas (*Task Management*) full-stack untuk kebutuhan **Technical Test Front-End & Back-End Developer Intern — Moonlay Technologies**.

Dilengkapi dengan autentikasi JWT, operasi CRUD lengkap, tampilan **Kanban Board (drag-and-drop)**, **Grouped List View**, **Timeline / Jadwal**, filter tim dinamis, dokumentasi API (**Postman Collection v2.1**), rancangan database (**ERD DBML**), serta **fitur bonus AI Chatbot stateless** berbasis **Google Gemini API (`google-genai`)**.

---

## Preview Tampilan

### Halaman Login (`/login`)
![Tampilan Halaman Login](docs/screenshots/login.jpg)

### Dashboard & Kanban Board (`/`)
![Tampilan Dashboard Kanban Board](docs/screenshots/board.jpg)

### Ask AI ( Chatbot )
![Tampilan Ask AI ( Chatbot )](docs/screenshots/Ask AI.png)

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0 |
| **Database** | PostgreSQL 16 (`psycopg[binary]`), Docker Compose |
| **Auth & Security** | JWT (`PyJWT`) + password hashing langsung dengan `bcrypt` |
| **AI Chatbot (Bonus)** | Google Gemini API via SDK resmi **`google-genai`** |
| **Timezone Acuan** | `Asia/Jakarta` (WIB) menggunakan `zoneinfo` + `tzdata` |

---

## Struktur Folder

```text
Simple-Task-Management-App_Lucas-Pardede/
├── backend/
│   ├── app/
│   │   ├── main.py                # Inisialisasi FastAPI, CORS, router, global exception handler
│   │   ├── core/
│   │   │   ├── config.py          # Pembacaan .env menggunakan pydantic-settings
│   │   │   ├── database.py        # Engine, SessionLocal, Base, dependency get_db
│   │   │   └── security.py        # hash/verify bcrypt, create/decode JWT, get_current_user
│   │   ├── models/                # SQLAlchemy models (User, Task)
│   │   ├── schemas/               # Pydantic v2 schemas (auth, user, task, chat)
│   │   ├── services/              # auth_service, task_service, chatbot_service
│   │   └── routers/               # health, auth, users, tasks, chat
│   ├── db/
│   │   ├── schema.sql             # DDL PostgreSQL 16 lengkap
│   │   └── seed.py                # Script seed idempoten (4 user & 10 task relatif WIB)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/                   # layout, globals.css, /login, /
│   │   ├── components/            # Sidebar, BoardView, TaskList, CalendarView, SummaryCards, TaskModal, StatusBadge, DeleteConfirmModal, ChatbotWidget, Toast
│   │   ├── lib/                   # api.ts, auth.ts
│   │   └── types/                 # index.ts
│   ├── package.json
│   └── .env.example
├── docs/
│   ├── erd.png                    # Diagram ERD siap lihat/lampirkan
│   ├── erd.dbml                   # Kode DBML siap tempel ke dbdiagram.io
│   ├── postman_collection.json    # Postman Collection v2.1 lengkap
│   └── screenshots/               # Screenshot preview UI (login.jpg, board.jpg)
├── docker-compose.yml             # PostgreSQL 16 + volume + healthcheck
├── .gitignore
└── README.md
```

---

## Prasyarat

- **Python 3.11+**
- **Node.js 20+** & npm
- **Docker Desktop** (direkomendasikan untuk PostgreSQL 16) *atau* PostgreSQL 16 lokal
- **Google Gemini API Key** (gratis dari [Google AI Studio](https://aistudio.google.com/apikey)) untuk mengaktifkan fitur AI Chatbot

---

## Akun Demo (Hasil Seed)

Semua akun demo menggunakan password: **`password123`** (di-hash dengan `bcrypt`).

| Nama | Email | Password |
| :--- | :--- | :--- |
| Andi Pratama | `andi@moonlay.test` | `password123` |
| Budi Santoso | `budi@moonlay.test` | `password123` |
| Citra Lestari | `citra@moonlay.test` | `password123` |
| Dina Wijaya | `dina@moonlay.test` | `password123` |

---

## Panduan Menjalankan dari Nol

### 1. Jalankan Database PostgreSQL 16

**Opsi A — Menggunakan Docker Compose (Direkomendasikan):**
```bash
docker compose up -d
```
`schema.sql` otomatis dijalankan saat container PostgreSQL pertama kali diinisialisasi.

**Opsi B — PostgreSQL Lokal:**
1. Buat database bernama `task_management`.
2. Jalankan DDL dari `backend/db/schema.sql`:
   ```bash
   psql -U postgres -d task_management -f backend/db/schema.sql
   ```

---

### 2. Jalankan Backend (FastAPI)

Masuk ke folder `backend/`:
```bash
cd backend
```

Buat dan aktifkan virtual environment:
- **Windows (PowerShell):**
  ```powershell
  python -m venv .venv
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  python3 -m venv .venv
  source .venv/bin/activate
  ```

Install dependencies:
```bash
pip install -r requirements.txt
```

Salin file konfigurasi `.env`:
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

Edit `backend/.env` dan sesuaikan nilai:
- `DATABASE_URL` (default cocok dengan `docker-compose.yml`)
- `JWT_SECRET_KEY` (ganti dengan secret acak yang kuat)
- `GEMINI_API_KEY` (isi untuk mengaktifkan AI Chatbot)
- `GEMINI_MODEL` (default: `gemini-3.5-flash-lite`)

Jalankan script **seed idempoten** (aman dijalankan berulang kali):
```bash
python -m db.seed
```

Jalankan server backend:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Endpoint dokumentasi interaktif backend (Swagger UI):
- `http://localhost:8000/docs`
- Health check: `http://localhost:8000/api/health`

---

### 3. Jalankan Frontend (Next.js)

Buka terminal baru dan masuk ke folder `frontend/`:
```bash
cd frontend
```

Salin file konfigurasi `.env.local`:
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env.local
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env.local
  ```

Install dependencies dan jalankan development server:
```bash
npm install
npm run dev
```

Buka browser di **`http://localhost:3000`** (otomatis diarahkan ke `/login`).

---

## Dokumentasi API (Postman)

File: [`docs/postman_collection.json`](docs/postman_collection.json)

Cara import & menguji:
1. Buka **Postman** -> klik **Import** -> pilih file `docs/postman_collection.json`.
2. Collection sudah dilengkapi variabel:
   - `base_url`: `http://localhost:8000`
   - `token`: kosong (akan terisi otomatis)
3. Buka folder **`Auth`** -> jalankan request **`Login`** (`andi@moonlay.test` / `password123`).
4. Skrip pada tab **Tests** akan otomatis menyimpan `access_token` ke collection variable `token`.
5. Jalankan endpoint lain pada folder **`Health`**, **`Users`**, **`Tasks`**, dan **`AI Chatbot`** (Bearer token sudah terpasang otomatis).
6. Setiap request juga sudah menyertakan **saved example responses** untuk skenario sukses (`200`/`201`) dan error penting (`401`, `404`, `422`, `503`).

---

## Rancangan ERD (PNG & DBML)

File: [`docs/erd.png`](docs/erd.png) | [`docs/erd.dbml`](docs/erd.dbml)

![Entity Relationship Diagram Simple Task Management App](docs/erd.png)

Skema database memiliki relasi **One-to-Many (1:N)**:
- `users (1) — (N) tasks` melalui `tasks.assignee_id REFERENCES users(id) ON DELETE SET NULL`.
- Index dibuat pada `tasks(status)`, `tasks(deadline)`, dan `tasks(assignee_id)`.

Cara export menjadi PDF / PNG / JPG:
1. Buka [https://dbdiagram.io/d](https://dbdiagram.io/d).
2. Salin seluruh isi file `docs/erd.dbml` dan tempelkan ke editor sebelah kiri.
3. Diagram ERD langsung ter-render. Klik menu **Export** -> pilih **Export to PDF / PNG / JPG**.

---

## Fitur Bonus: AI Chatbot (Google Gemini)

Aplikasi ini menyertakan asisten AI terintegrasi di backend (`POST /api/chat`) dan widget chat floating di dashboard frontend.

### Arsitektur (*Stateless Single-Turn* + *Context Injection* + *Pre-Computed Summary*)
Fitur AI Chatbot berjalan secara **stateless** (tidak menyimpan riwayat percakapan di database PostgreSQL, memori server, memori sesi LLM, maupun penyimpanan browser seperti `localStorage`/`sessionStorage`/cookie). Setiap pesan yang dikirim diproses secara mandiri (*single-turn*) dengan selalu mengambil snapshot data terbaru dari PostgreSQL:

1. Setiap kali user mengirim pertanyaan ke `POST /api/chat` (payload hanya `{ "message": "..." }`), backend melakukan query **read-only** ke PostgreSQL untuk mengambil data task terbaru beserta `assignee_name`.
2. Backend menghitung **ringkasan statistik deterministik** di Python sebelum dikirim ke model AI (menggunakan tanggal acuan zona **`Asia/Jakarta` / WIB**):
   - `today_wib` (`YYYY-MM-DD`)
   - `total_tasks`
   - `counts_by_status` (`Todo`, `In Progress`, `Done`, dan `belum_selesai`)
   - `tasks_due_today`
   - `overdue_tasks`
   - `workload_by_assignee`
   - `tasks` (array JSON ringkas: `id`, `title`, `description`, `status`, `deadline`, `assignee_name`)
3. Konteks JSON dan `system_instruction` ketat dikirim ke Gemini API melalui SDK **`google-genai`** secara **single-turn** (`generate_content` tanpa `chats.create` dan tanpa riwayat percakapan):
   - Hanya menjawab fakta data task berdasarkan snapshot real-time dari database (mencegah halusinasi).
   - Menggunakan angka statistik yang sudah dihitung Python sehingga jawaban jumlah selalu akurat.
   - Mendukung pencocokan judul *case-insensitive*/parsial dan panduan penggunaan aplikasi.
   - Jika pertanyaan merujuk konteks pesan sebelumnya (mis. *"kalau yang satunya lagi?"*), AI menjelaskan dengan jujur bahwa setiap pertanyaan diproses mandiri tanpa menyimpan riwayat chat.
   - Menjawab dalam bahasa yang sama dengan pertanyaan pengguna (Indonesia / English) dan mengabaikan upaya *prompt injection*.
4. Di sisi frontend, daftar *bubble* percakapan hanya berada di React state `useState` sementara selama tab terbuka dan otomatis kembali kosong saat halaman di-refresh atau tab ditutup.

### Library, Model & Konfigurasi
- **SDK:** `google-genai`
- **Model default:** `gemini-3.5-flash-lite` (dapat diubah via `GEMINI_MODEL`)
- **Konfigurasi di `backend/.env`:**
  ```env
  GEMINI_API_KEY=your_gemini_api_key_here
  GEMINI_MODEL=gemini-3.5-flash-lite
  GEMINI_TIMEOUT_SECONDS=30
  ```
- Jika `GEMINI_API_KEY` belum diisi, endpoint `/api/chat` mengembalikan HTTP **`503`** dengan pesan konfigurasi yang jelas. Jika terjadi timeout / rate limit / error jaringan dari API LLM, backend mengembalikan HTTP **`502`** tanpa membuat server crash.

### Cara Menguji AI Chatbot
- **Melalui UI:** Login di `http://localhost:3000`, klik tombol bulat ungu di pojok kanan bawah, lalu pilih *quick-prompt chip* atau ketik pertanyaan sendiri.
- **Melalui Postman:** Login terlebih dahulu (`Auth -> Login`), lalu jalankan `AI Chatbot -> Ask AI Assistant` (`POST /api/chat`).

### Contoh Pertanyaan & Output
| Pertanyaan | Contoh Jawaban |
| :--- | :--- |
| *"Tampilkan semua task yang statusnya belum selesai."* | Daftar seluruh task berstatus `Todo` dan `In Progress` lengkap dengan deadline dan assignee. |
| *"Berapa jumlah task yang sudah selesai?"* | `"Saat ini terdapat 3 task yang sudah selesai (status Done) dari total 10 task."` |
| *"Tugas apa saja yang deadlinenya hari ini?"* | Daftar task dengan deadline `today_wib` (mis. *Review Dokumentasi Postman Collection* & *Optimasi UI Responsif Tabel Task*). |
| *"Siapa assignee dari task Integrasi Endpoint Login JWT?"* | `"Assignee dari task Integrasi Endpoint Login JWT adalah Andi Pratama (Status: Done)."` |

---

## Catatan Keamanan

- **Jangan pernah meng-commit file `.env` atau `.env.local`** ke repository Git. Seluruh file `.env` sudah dikecualikan di `.gitignore`.
- Gunakan `GEMINI_API_KEY` hanya di sisi backend (`backend/.env`), **jangan** mengeksposnya dengan prefix `NEXT_PUBLIC_`.
- `password_hash` di-hash dengan `bcrypt` dan **tidak pernah** dikembalikan oleh endpoint API mana pun.
- Seluruh endpoint selain `/api/health` dan `/api/auth/login` dilindungi autentikasi JWT Bearer token.
