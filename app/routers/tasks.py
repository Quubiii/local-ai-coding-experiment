"""Endpointy CRUD dla zadań: /tasks."""
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..config import DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE
from ..database import get_db
from ..exceptions import TaskNotFoundError
from ..utils import to_naive_utc

router = APIRouter(prefix="/tasks", tags=["tasks"])

SortBy = Literal["created_at", "updated_at", "due_date", "priority", "title"]
SortOrder = Literal["asc", "desc"]

DbSession = Annotated[Session, Depends(get_db)]


def _get_task_or_404(db: Session, task_id: int) -> models.Task:
    task = crud.get_task(db, task_id)
    if task is None:
        raise TaskNotFoundError(task_id)
    return task


@router.post(
    "",
    response_model=schemas.TaskRead,
    status_code=201,
    summary="Utwórz zadanie",
)
def create_task(payload: schemas.TaskCreate, db: DbSession) -> models.Task:
    return crud.create_task(db, payload)


@router.get(
    "",
    response_model=schemas.TaskListResponse,
    summary="Lista zadań (filtrowanie, sortowanie, paginacja)",
)
def list_tasks(
    db: DbSession,
    status: Annotated[
        models.TaskStatus | None,
        Query(description="Filtruj po statusie."),
    ] = None,
    priority: Annotated[
        models.TaskPriority | None,
        Query(description="Filtruj po priorytecie."),
    ] = None,
    title_contains: Annotated[
        str | None,
        Query(description="Filtruj po fragmencie tytułu (wielkość liter bez znaczenia)."),
    ] = None,
    due_before: Annotated[
        datetime | None,
        Query(description="Tylko zadania z terminem <= podanej datzie (ISO 8601)."),
    ] = None,
    due_after: Annotated[
        datetime | None,
        Query(description="Tylko zadania z terminem >= podanej datzie (ISO 8601)."),
    ] = None,
    sort_by: Annotated[
        SortBy,
        Query(description="Kolumna sortowania."),
    ] = "created_at",
    order: Annotated[
        SortOrder,
        Query(description="Kierunek sortowania."),
    ] = "asc",
    skip: Annotated[int, Query(ge=0, description="Liczba pominiętych rekordów.")] = 0,
    limit: Annotated[
        int,
        Query(ge=1, le=MAX_PAGE_SIZE, description="Rozmiar strony (1-100)."),
    ] = DEFAULT_PAGE_SIZE,
) -> schemas.TaskListResponse:
    if (
        due_before is not None
        and due_after is not None
        and to_naive_utc(due_after) > to_naive_utc(due_before)
    ):
        raise HTTPException(
            status_code=422,
            detail="'due_after' cannot be later than 'due_before'.",
        )
    total, items = crud.list_tasks(
        db,
        status=status,
        priority=priority,
        title_contains=title_contains,
        due_before=due_before,
        due_after=due_after,
        sort_by=sort_by,
        order=order,
        skip=skip,
        limit=limit,
    )
    return schemas.TaskListResponse(total=total, skip=skip, limit=limit, items=items)


@router.get(
    "/{task_id}",
    response_model=schemas.TaskRead,
    summary="Pobierz zadanie po identyfikatorze",
)
def get_task(task_id: int, db: DbSession) -> models.Task:
    return _get_task_or_404(db, task_id)


@router.put(
    "/{task_id}",
    response_model=schemas.TaskRead,
    summary="Zastąp zadanie (pełna aktualizacja)",
)
def replace_task(task_id: int, payload: schemas.TaskCreate, db: DbSession) -> models.Task:
    task = _get_task_or_404(db, task_id)
    return crud.update_task(db, task, payload.model_dump())


@router.patch(
    "/{task_id}",
    response_model=schemas.TaskRead,
    summary="Częściowo zaktualizuj zadanie",
)
def patch_task(task_id: int, payload: schemas.TaskUpdate, db: DbSession) -> models.Task:
    task = _get_task_or_404(db, task_id)
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        if value is None and field not in schemas.NULLABLE_FIELDS:
            raise HTTPException(
                status_code=422,
                detail=f"Field '{field}' cannot be null.",
            )
    return crud.update_task(db, task, changes)


@router.delete(
    "/{task_id}",
    status_code=204,
    summary="Usuń zadanie",
)
def delete_task(task_id: int, db: DbSession) -> None:
    task = _get_task_or_404(db, task_id)
    crud.delete_task(db, task)