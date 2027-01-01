"""Idempotent database seed script for Simple Task Management App.

Menambahkan 4 user demo (password: password123) dan 10 task realistis
dengan deadline relatif terhadap tanggal hari ini di zona waktu Asia/Jakarta (WIB).

Cara menjalankan dari folder backend/:
    python -m db.seed
"""

from datetime import datetime, timedelta
from pathlib import Path
import sys

# Ensure backend root is importable when executed directly as `python db/seed.py`
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.task import Task
from app.models.user import User

DEMO_PASSWORD = "password123"

SEED_USERS = [
    {"name": "Andi Pratama", "email": "andi@moonlay.test"},
    {"name": "Budi Santoso", "email": "budi@moonlay.test"},
    {"name": "Citra Lestari", "email": "citra@moonlay.test"},
    {"name": "Dina Wijaya", "email": "dina@moonlay.test"},
]


def build_seed_tasks(today):
    return [
        {
            "title": "Integrasi Endpoint Login JWT",
            "description": "Hubungkan form login frontend dengan endpoint POST /api/auth/login dan simpan token secara aman.",
            "status": "Done",
            "deadline": today - timedelta(days=3),
            "assignee_email": "andi@moonlay.test",
        },
        {
            "title": "Desain Skema Database PostgreSQL",
            "description": "Finalisasi tabel users dan tasks beserta index serta file ERD DBML.",
            "status": "Done",
            "deadline": today - timedelta(days=2),
            "assignee_email": "budi@moonlay.test",
        },
        {
            "title": "Perbaiki Bug Validasi Tanggal Deadline",
            "description": "Pastikan input deadline menolak format selain YYYY-MM-DD dan menampilkan pesan error yang jelas.",
            "status": "In Progress",
            "deadline": today - timedelta(days=1),  # Overdue
            "assignee_email": "citra@moonlay.test",
        },
        {
            "title": "Review Dokumentasi Postman Collection",
            "description": "Lengkapi saved example responses untuk skenario sukses dan error (401, 404, 422).",
            "status": "Todo",
            "deadline": today,  # Due today
            "assignee_email": "dina@moonlay.test",
        },
        {
            "title": "Optimasi UI Responsif Tabel Task",
            "description": "Pastikan tampilan kartu pada layar mobile mudah digunakan dan tombol aksi tidak bertumpuk.",
            "status": "In Progress",
            "deadline": today,  # Due today
            "assignee_email": "andi@moonlay.test",
        },
        {
            "title": "Implementasi Widget AI Chatbot Gemini",
            "description": "Integrasikan tombol floating chat di dashboard dengan endpoint POST /api/chat dan quick-prompt chips.",
            "status": "In Progress",
            "deadline": today + timedelta(days=1),
            "assignee_email": "budi@moonlay.test",
        },
        {
            "title": "Tambahkan Filter Pencarian Judul Task",
            "description": "Dukung pencarian judul case-insensitive dan kombinasi dengan filter status.",
            "status": "Todo",
            "deadline": today + timedelta(days=2),
            "assignee_email": "citra@moonlay.test",
        },
        {
            "title": "Siapkan Skrip Seed Data Idempoten",
            "description": "Verifikasi seed.py dapat dijalankan berulang kali tanpa menghasilkan duplikasi data.",
            "status": "Done",
            "deadline": today - timedelta(days=1),
            "assignee_email": "dina@moonlay.test",
        },
        {
            "title": "Uji Coba End-to-End CRUD Task",
            "description": "Lakukan pengujian penuh Create, Read, Update status, Edit modal, dan Delete dengan konfirmasi.",
            "status": "Todo",
            "deadline": today + timedelta(days=4),
            "assignee_email": "andi@moonlay.test",
        },
        {
            "title": "Finalisasi README & Panduan Setup",
            "description": "Tambahkan instruksi menjalankan Docker Compose, backend, frontend, Postman, ERD, dan AI Chatbot.",
            "status": "Todo",
            "deadline": today + timedelta(days=5),
            "assignee_email": "budi@moonlay.test",
        },
    ]


def seed() -> None:
    settings = get_settings()
    today_wib = datetime.now(settings.timezone).date()

    # Ensure tables exist if schema.sql was not executed manually yet
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        users_by_email: dict[str, User] = {}
        created_users = 0

        for item in SEED_USERS:
            existing = db.scalar(select(User).where(User.email == item["email"]))
            if existing is None:
                user = User(
                    name=item["name"],
                    email=item["email"],
                    password_hash=hash_password(DEMO_PASSWORD),
                )
                db.add(user)
                db.flush()
                users_by_email[user.email] = user
                created_users += 1
            else:
                users_by_email[existing.email] = existing

        created_tasks = 0
        for item in build_seed_tasks(today_wib):
            existing_task = db.scalar(select(Task).where(Task.title == item["title"]))
            if existing_task is None:
                assignee = users_by_email.get(item["assignee_email"])
                task = Task(
                    title=item["title"],
                    description=item["description"],
                    status=item["status"],
                    deadline=item["deadline"],
                    assignee_id=assignee.id if assignee else None,
                )
                db.add(task)
                created_tasks += 1

        db.commit()

    print(
        f"Seed selesai (acuan WIB: {today_wib.isoformat()}). "
        f"User baru: {created_users}, Task baru: {created_tasks}."
    )


if __name__ == "__main__":
    seed()
