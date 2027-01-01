from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.task import TaskCreate, TaskOut, TaskStatus, TaskUpdate
from app.services import task_service

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


@router.get("", response_model=list[TaskOut])
def get_tasks(
    status_filter: TaskStatus | None = Query(default=None, alias="status"),
    assignee_id: int | None = Query(default=None, gt=0),
    search: str | None = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return task_service.list_tasks(
        db,
        status_filter=status_filter,
        assignee_id=assignee_id,
        search=search,
    )


@router.get("/{task_id}", response_model=TaskOut)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return task_service.get_task_by_id(db, task_id)


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return task_service.create_task(db, payload)


@router.put("/{task_id}", response_model=TaskOut)
def replace_task(
    task_id: int,
    payload: TaskCreate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    update_payload = TaskUpdate(**payload.model_dump())
    return task_service.update_task(db, task_id, update_payload)


@router.patch("/{task_id}", response_model=TaskOut)
def patch_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    return task_service.update_task(db, task_id, payload)


@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    task_service.delete_task(db, task_id)
    return {"detail": "Task berhasil dihapus"}
