"""Wyjątki domenowe aplikacji."""


class TaskNotFoundError(Exception):
    """Rzucany, gdy zadanie o podanym identyfikatorze nie istnieje."""

    def __init__(self, task_id: int) -> None:
        self.task_id = task_id
        super().__init__(f"Task with id {task_id} was not found.")