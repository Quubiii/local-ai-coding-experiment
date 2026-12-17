"""Testy jednostkowe schematów Pydantic (walidacja danych)."""
from datetime import datetime

import pytest
from pydantic import ValidationError

from app import schemas
from app.models import TaskPriority, TaskStatus


class TestTaskCreateValidation:
    def test_valid_payload_gets_defaults(self):
        data = schemas.TaskCreate(title="Test")
        assert data.title == "Test"
        assert data.status is TaskStatus.PENDING
        assert data.priority is TaskPriority.MEDIUM
        assert data.due_date is None
        assert data.description is None

    def test_valid_payload_with_all_fields(self):
        data = schemas.TaskCreate(
            title="Pełne",
            description="opis",
            status=TaskStatus.IN_PROGRESS,
            priority=TaskPriority.HIGH,
            due_date=datetime(2026, 12, 31, 23, 59),
        )
        assert data.status is TaskStatus.IN_PROGRESS
        assert data.priority is TaskPriority.HIGH
        assert data.due_date == datetime(2026, 12, 31, 23, 59)

    def test_title_too_long_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate(title="x" * 201)

    def test_empty_title_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate(title="")

    def test_blank_title_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate(title="   ")

    def test_title_is_stripped(self):
        data = schemas.TaskCreate(title="  hello  ")
        assert data.title == "hello"

    def test_missing_title_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate()

    def test_description_too_long_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate(title="x", description="x" * 2001)

    def test_invalid_status_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate(title="x", status="unknown")

    def test_invalid_priority_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate(title="x", priority="urgent")

    def test_invalid_due_date_format_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskCreate(title="x", due_date="not-a-date")

    def test_due_date_with_timezone_normalized_to_naive_utc(self):
        data = schemas.TaskCreate(title="x", due_date="2026-01-01T12:00:00+02:00")
        assert data.due_date == datetime(2026, 1, 1, 10, 0)
        assert data.due_date.tzinfo is None

    def test_due_date_utc_suffix_normalized(self):
        data = schemas.TaskCreate(title="x", due_date="2026-06-01T00:00:00Z")
        assert data.due_date == datetime(2026, 6, 1)
        assert data.due_date.tzinfo is None


class TestTaskUpdateValidation:
    def test_all_fields_optional(self):
        data = schemas.TaskUpdate()
        assert data.model_dump(exclude_unset=True) == {}

    def test_partial_update_reports_only_given_fields(self):
        data = schemas.TaskUpdate(status=TaskStatus.DONE)
        assert data.model_dump(exclude_unset=True) == {"status": TaskStatus.DONE}

    def test_blank_title_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskUpdate(title="   ")

    def test_title_too_long_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskUpdate(title="x" * 201)

    def test_invalid_status_rejected(self):
        with pytest.raises(ValidationError):
            schemas.TaskUpdate(status="nope")

    def test_due_date_timezone_normalized(self):
        data = schemas.TaskUpdate(due_date="2026-06-01T12:00:00+02:00")
        assert data.due_date == datetime(2026, 6, 1, 10, 0)

    def test_nullable_fields_set(self):
        assert "description" in schemas.NULLABLE_FIELDS
        assert "due_date" in schemas.NULLABLE_FIELDS
        assert "status" not in schemas.NULLABLE_FIELDS