"""Schematy Pydantic — walidacja danych wejściowych i odpowiedzi API."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .models import TaskPriority, TaskStatus
from .utils import to_naive_utc

TITLE_MAX_LENGTH = 200
DESCRIPTION_MAX_LENGTH = 2000

# Pola, które w PATCH-u można jawnie ustawić na null (inaczej 422).
NULLABLE_FIELDS = frozenset({"description", "due_date"})


class TaskBase(BaseModel):
    """Wspólne pola schematów tworzenia i odczytu."""

    title: str = Field(
        min_length=1,
        max_length=TITLE_MAX_LENGTH,
        description="Tytuł zadania (1-200 znaków).",
        examples=["Naprawić logowanie"],
    )
    description: str | None = Field(
        default=None,
        max_length=DESCRIPTION_MAX_LENGTH,
        description="Szczegóły zadania (opcjonalne).",
    )
    status: TaskStatus = Field(default=TaskStatus.PENDING, description="Status zadania.")
    priority: TaskPriority = Field(default=TaskPriority.MEDIUM, description="Priorytet zadania.")
    due_date: datetime | None = Field(
        default=None,
        description="Termin realizacji w formacie ISO 8601 (UTC).",
    )

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("title cannot be empty")
        return cleaned

    @field_validator("due_date")
    @classmethod
    def due_date_must_be_naive_utc(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        return to_naive_utc(value)


class TaskCreate(TaskBase):
    """Dane przy tworzeniu zadania (POST /tasks, PUT /tasks/{id})."""


class TaskUpdate(BaseModel):
    """Dane przy częściowej aktualizacji (PATCH /tasks/{id}).

    Tylko wskazane pola są zmieniane; `null` jest dozwolony wyłącznie
    dla pól z listy `NULLABLE_FIELDS`.
    """

    title: str | None = Field(default=None, min_length=1, max_length=TITLE_MAX_LENGTH)
    description: str | None = Field(default=None, max_length=DESCRIPTION_MAX_LENGTH)
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    due_date: datetime | None = None

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("title cannot be empty")
        return cleaned

    @field_validator("due_date")
    @classmethod
    def due_date_must_be_naive_utc(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        return to_naive_utc(value)


class TaskRead(TaskBase):
    """Zadanie zwracane przez API."""

    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskListResponse(BaseModel):
    """Znormalizowana, paginowana lista zadań."""

    total: int = Field(description="Łączna liczba zadań spełniających filtry.")
    skip: int = Field(description="Liczba pominiętych rekordów (ofset).")
    limit: int = Field(description="Maksymalna liczba zwróconych rekordów.")
    items: list[TaskRead]