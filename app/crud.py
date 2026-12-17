"""Operacje CRUD oraz logika zapytań: filtrowanie, sortowanie, paginacja."""
from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import Select, case, func, select
from sqlalchemy.orm import Session

from . import models, schemas
from .config import DEFAULT_PAGE_SIZE
from .utils import to_naive_utc

# Kolejność priorytetów przy sortowaniu: high > medium > low.
_PRIORITY_RANK = case(
    (models.Task.priority == models.TaskPriority.HIGH, 0),
    (models.Task.priority == models.TaskPriority.MEDIUM, 1),
    else_=2,
)

# Dozwolone kolumny sortowania mapowane na wyrażenia SQLAlchemy.
SORTABLE_FIELDS = {
    "created_at": models.Task.created_at,
    "updated_at": models.Task.updated_at,
    "due_date": models.Task.due_date,
    "priority": _PRIORITY_RANK,
    "title": models.Task.title,
}


def create_task(db: Session, task_in: schemas.TaskCreate) -> models.Task:
    """Tworzy nowe zadanie i zwraca je z ustawionym `id`."""
    task = models.Task(**task_in.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def get_task(db: Session, task_id: int) -> models.Task | None:
    """Zwraca zadanie o podanym `id` albo `None`."""
    return db.get(models.Task, task_id)


def update_task(db: Session, task: models.Task, changes: dict) -> models.Task:
    """Aktualizuje wskazane pola zadania i odświeża `updated_at`."""
    for field, value in changes.items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task: models.Task) -> None:
    """Usuwa zadanie z bazy."""
    db.delete(task)
    db.commit()


def list_tasks(
    db: Session,
    *,
    status: models.TaskStatus | None = None,
    priority: models.TaskPriority | None = None,
    title_contains: str | None = None,
    due_before: datetime | None = None,
    due_after: datetime | None = None,
    sort_by: str = "created_at",
    order: str = "asc",
    skip: int = 0,
    limit: int = DEFAULT_PAGE_SIZE,
) -> tuple[int, Sequence[models.Task]]:
    """Zwraca parę `(total, items)` dla zadań fulfilujących filtry.

    `total` to liczba wszystkich zadań spełniających filtry (niezależna
    od paginacji), a `items` to fragment posortowanej listy
    (od `skip`, maksymalnie `limit` rekordów).
    """
    conditions = []
    if status is not None:
        conditions.append(models.Task.status == status)
    if priority is not None:
        conditions.append(models.Task.priority == priority)
    if title_contains:
        conditions.append(models.Task.title.ilike(f"%{title_contains}%"))
    if due_before is not None:
        conditions.append(models.Task.due_date <= to_naive_utc(due_before))
    if due_after is not None:
        conditions.append(models.Task.due_date >= to_naive_utc(due_after))

    count_stmt: Select = select(func.count()).select_from(models.Task)
    if conditions:
        count_stmt = count_stmt.where(*conditions)
    total = db.scalar(count_stmt) or 0

    sort_column = SORTABLE_FIELDS.get(sort_by, models.Task.created_at)
    ordering = sort_column.asc() if order == "asc" else sort_column.desc()

    stmt = select(models.Task)
    if conditions:
        stmt = stmt.where(*conditions)
    stmt = stmt.order_by(ordering, models.Task.id.asc()).offset(skip).limit(limit)

    items = db.scalars(stmt).all()
    return total, items