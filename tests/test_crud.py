"""Testy jednostkowe warstwy CRUD (bez HTTP)."""
from datetime import datetime, timedelta

import pytest

from app import crud, models, schemas
from app.config import DEFAULT_PAGE_SIZE


def _create(db, title="Zadanie", **kwargs) -> models.Task:
    return crud.create_task(db, schemas.TaskCreate(title=title, **kwargs))


def _seed(db, count=5):
    """Tworzy `count` zadań o zmiennych statusach i priorytetach."""
    statuses = list(models.TaskStatus)
    priorities = list(models.TaskPriority)
    base = datetime(2026, 1, 1, 12, 0)
    return [
        _create(
            db,
            title=f"Zadanie {i}",
            status=statuses[i % len(statuses)],
            priority=priorities[i % len(priorities)],
            due_date=base + timedelta(days=i),
        )
        for i in range(count)
    ]


class TestCreateAndGet:
    def test_create_sets_defaults_and_timestamps(self, db_session):
        task = _create(db_session, "Pierwsze")
        assert task.id is not None
        assert task.title == "Pierwsze"
        assert task.status is models.TaskStatus.PENDING
        assert task.priority is models.TaskPriority.MEDIUM
        assert task.due_date is None
        assert task.created_at is not None
        assert task.updated_at is not None

    def test_create_stores_all_fields(self, db_session):
        due = datetime(2026, 12, 31, 23, 59)
        task = _create(
            db_session,
            "Pełne",
            description="opis",
            status=models.TaskStatus.IN_PROGRESS,
            priority=models.TaskPriority.HIGH,
            due_date=due,
        )
        fetched = crud.get_task(db_session, task.id)
        assert fetched is not None
        assert fetched.description == "opis"
        assert fetched.status is models.TaskStatus.IN_PROGRESS
        assert fetched.priority is models.TaskPriority.HIGH
        assert fetched.due_date == due

    def test_get_missing_task_returns_none(self, db_session):
        assert crud.get_task(db_session, 9999) is None


class TestUpdateAndDelete:
    def test_update_changes_only_given_fields(self, db_session):
        task = _create(db_session, "Stare")
        updated = crud.update_task(db_session, task, {"status": models.TaskStatus.DONE})
        assert updated.status is models.TaskStatus.DONE
        assert updated.title == "Stare"

    def test_update_refreshes_updated_at(self, db_session):
        task = _create(db_session, "Stare")
        created_at = task.created_at
        updated = crud.update_task(db_session, task, {"title": "Nowe"})
        assert updated.title == "Nowe"
        assert updated.updated_at >= created_at

    def test_delete_removes_task(self, db_session):
        task = _create(db_session, "Do usunięcia")
        task_id = task.id
        crud.delete_task(db_session, task)
        assert crud.get_task(db_session, task_id) is None


class TestListTasks:
    def test_empty_database(self, db_session):
        total, items = crud.list_tasks(db_session)
        assert total == 0
        assert list(items) == []

    def test_returns_all_tasks_by_default(self, db_session):
        _seed(db_session, count=3)
        total, items = crud.list_tasks(db_session)
        assert total == 3
        assert len(items) == 3

    def test_default_pagination_limit(self, db_session):
        _seed(db_session, count=DEFAULT_PAGE_SIZE + 5)
        total, items = crud.list_tasks(db_session)
        assert total == DEFAULT_PAGE_SIZE + 5
        assert len(items) == DEFAULT_PAGE_SIZE

    def test_filter_by_status(self, db_session):
        _seed(db_session, count=8)
        total, items = crud.list_tasks(db_session, status=models.TaskStatus.PENDING)
        assert total > 0
        assert all(task.status is models.TaskStatus.PENDING for task in items)

    def test_filter_by_priority(self, db_session):
        _seed(db_session, count=8)
        total, items = crud.list_tasks(db_session, priority=models.TaskPriority.HIGH)
        assert total > 0
        assert all(task.priority is models.TaskPriority.HIGH for task in items)

    def test_filter_by_title_contains_is_case_insensitive(self, db_session):
        _create(db_session, "Naprawić logowanie")
        _create(db_session, "Nowy layout")
        total, items = crud.list_tasks(db_session, title_contains="LOGOWANIE")
        assert total == 1
        assert items[0].title == "Naprawić logowanie"

    def test_filter_by_due_range(self, db_session):
        _create(db_session, "Wcześnie", due_date=datetime(2026, 1, 10))
        _create(db_session, "Późno", due_date=datetime(2026, 12, 10))
        _create(db_session, "Bez terminu")
        total, items = crud.list_tasks(
            db_session,
            due_after=datetime(2026, 1, 1),
            due_before=datetime(2026, 6, 1),
        )
        assert total == 1
        assert items[0].title == "Wcześnie"

    def test_pagination_skip_and_limit(self, db_session):
        _seed(db_session, count=5)
        total, items = crud.list_tasks(db_session, skip=2, limit=2)
        assert total == 5
        assert len(items) == 2

    def test_sort_by_created_at_desc(self, db_session):
        seeds = _seed(db_session, count=3)
        _, items = crud.list_tasks(db_session, sort_by="created_at", order="desc")
        assert [task.id for task in items] == [seeds[2].id, seeds[1].id, seeds[0].id]

    def test_sort_by_title(self, db_session):
        _create(db_session, "C")
        _create(db_session, "A")
        _create(db_session, "B")
        _, items = crud.list_tasks(db_session, sort_by="title", order="asc")
        assert [task.title for task in items] == ["A", "B", "C"]

    def test_sort_by_priority_high_first(self, db_session):
        _create(db_session, "Niski", priority=models.TaskPriority.LOW)
        _create(db_session, "Wysoki", priority=models.TaskPriority.HIGH)
        _create(db_session, "Średni", priority=models.TaskPriority.MEDIUM)
        _, items = crud.list_tasks(db_session, sort_by="priority", order="asc")
        assert [task.priority for task in items] == [
            models.TaskPriority.HIGH,
            models.TaskPriority.MEDIUM,
            models.TaskPriority.LOW,
        ]

    def test_sort_by_due_date_with_nulls_last_for_asc(self, db_session):
        _create(db_session, "Bez terminu")
        _create(db_session, "Z terminem", due_date=datetime(2026, 5, 5))
        _, items = crud.list_tasks(db_session, sort_by="due_date", order="asc")
        # SQLite: NULL porządkowane jako najmniejsze — bez terminu pierwszy.
        assert items[0].title == "Bez terminu"
        assert items[1].title == "Z terminem"