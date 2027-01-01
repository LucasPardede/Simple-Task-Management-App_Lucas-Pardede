from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskOut, TaskStatus, TaskUpdate


def _serialize_task_row(task: Task, assignee_name: str | None) -> TaskOut:
    return TaskOut(
        id=task.id,
        title=task.title,
        description=task.description or "",
        status=task.status,  # type: ignore[arg-type]
        deadline=task.deadline,
        assignee_id=task.assignee_id,
        assignee_name=assignee_name,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def _ensure_assignee_exists(db: Session, assignee_id: int | None) -> None:
    if assignee_id is None:
        return
    exists = db.scalar(select(User.id).where(User.id == assignee_id))
    if exists is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Assignee dengan id {assignee_id} tidak ditemukan.",
        )


def list_tasks(
    db: Session,
    status_filter: TaskStatus | None = None,
    assignee_id: int | None = None,
    search: str | None = None,
) -> list[TaskOut]:
    stmt = (
        select(Task, User.name.label("assignee_name"))
        .outerjoin(User, Task.assignee_id == User.id)
    )

    if status_filter is not None:
        stmt = stmt.where(Task.status == status_filter)
    if assignee_id is not None:
        stmt = stmt.where(Task.assignee_id == assignee_id)
    if search is not None and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(Task.title.ilike(pattern))

    stmt = stmt.order_by(Task.deadline.asc(), Task.id.desc())
    rows = db.execute(stmt).all()
    return [_serialize_task_row(task, assignee_name) for task, assignee_name in rows]


def get_task_by_id(db: Session, task_id: int) -> TaskOut:
    stmt = (
        select(Task, User.name.label("assignee_name"))
        .outerjoin(User, Task.assignee_id == User.id)
        .where(Task.id == task_id)
    )
    row = db.execute(stmt).first()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task dengan id {task_id} tidak ditemukan.",
        )
    task, assignee_name = row
    return _serialize_task_row(task, assignee_name)


def create_task(db: Session, payload: TaskCreate) -> TaskOut:
    _ensure_assignee_exists(db, payload.assignee_id)

    now = datetime.now(timezone.utc)
    task = Task(
        title=payload.title,
        description=payload.description or "",
        status=payload.status,
        deadline=payload.deadline,
        assignee_id=payload.assignee_id,
        created_at=now,
        updated_at=now,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return get_task_by_id(db, task.id)


def update_task(db: Session, task_id: int, payload: TaskUpdate) -> TaskOut:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task dengan id {task_id} tidak ditemukan.",
        )

    updates = payload.model_dump(exclude_unset=True)
    if "assignee_id" in updates:
        _ensure_assignee_exists(db, updates["assignee_id"])

    for field, value in updates.items():
        setattr(task, field, value)

    # Always refresh updated_at on every update or status change
    task.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(task)
    return get_task_by_id(db, task.id)


def delete_task(db: Session, task_id: int) -> None:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task dengan id {task_id} tidak ditemukan.",
        )
    db.delete(task)
    db.commit()


def list_users(db: Session) -> list[User]:
    stmt = select(User).order_by(func.lower(User.name).asc(), User.id.asc())
    return list(db.scalars(stmt).all())
