from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.user import UserOut
from app.services.task_service import list_users

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=list[UserOut])
def get_users(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    users = list_users(db)
    return [UserOut.model_validate(user) for user in users]
