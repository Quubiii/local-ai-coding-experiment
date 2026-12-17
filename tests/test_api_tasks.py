"""Testy integracyjne endpointów HTTP /tasks."""


def _create_task(client, **payload):
    response = client.post("/tasks", json={"title": "Zadanie", **payload})
    assert response.status_code == 201, response.text
    return response.json()


class TestHealthAndDocs:
    def test_health_check(self, client):
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}

    def test_openapi_schema_available(self, client):
        response = client.get("/openapi.json")
        assert response.status_code == 200
        schema = response.json()
        assert schema["info"]["title"] == "Task Management API"
        assert "/tasks" in schema["paths"]

    def test_docs_ui_available(self, client):
        assert client.get("/docs").status_code == 200


class TestCreateTask:
    def test_create_returns_201_with_defaults(self, client):
        response = client.post("/tasks", json={"title": "Kupić mleko"})
        assert response.status_code == 201
        body = response.json()
        assert body["id"] == 1
        assert body["title"] == "Kupić mleko"
        assert body["status"] == "pending"
        assert body["priority"] == "medium"
        assert body["description"] is None
        assert body["due_date"] is None
        assert body["created_at"] is not None
        assert body["updated_at"] is not None

    def test_create_with_all_fields(self, client):
        body = _create_task(
            client,
            description="opis",
            status="in_progress",
            priority="high",
            due_date="2026-12-31T23:59:00",
        )
        assert body["status"] == "in_progress"
        assert body["priority"] == "high"
        assert body["due_date"] == "2026-12-31T23:59:00"

    def test_created_task_is_retrievable(self, client):
        created = _create_task(client)
        response = client.get(f"/tasks/{created['id']}")
        assert response.status_code == 200
        assert response.json() == created

    def test_create_with_missing_title_returns_422(self, client):
        response = client.post("/tasks", json={})
        assert response.status_code == 422

    def test_create_with_empty_title_returns_422(self, client):
        response = client.post("/tasks", json={"title": "  "})
        assert response.status_code == 422

    def test_create_with_invalid_status_returns_422(self, client):
        response = client.post("/tasks", json={"title": "x", "status": "unknown"})
        assert response.status_code == 422

    def test_create_with_invalid_priority_returns_422(self, client):
        response = client.post("/tasks", json={"title": "x", "priority": "urgent"})
        assert response.status_code == 422

    def test_create_with_invalid_due_date_returns_422(self, client):
        response = client.post("/tasks", json={"title": "x", "due_date": "wczoraj"})
        assert response.status_code == 422


class TestListTasks:
    def test_empty_list(self, client):
        response = client.get("/tasks")
        assert response.status_code == 200
        assert response.json() == {"total": 0, "skip": 0, "limit": 20, "items": []}

    def test_filter_by_status(self, client):
        _create_task(client, title="A", status="done")
        _create_task(client, title="B", status="pending")
        _create_task(client, title="C", status="done")
        body = client.get("/tasks", params={"status": "done"}).json()
        assert body["total"] == 2
        assert {item["title"] for item in body["items"]} == {"A", "C"}

    def test_filter_by_priority(self, client):
        _create_task(client, title="A", priority="low")
        _create_task(client, title="B", priority="high")
        body = client.get("/tasks", params={"priority": "high"}).json()
        assert body["total"] == 1
        assert body["items"][0]["title"] == "B"

    def test_filter_by_title_contains(self, client):
        _create_task(client, title="Naprawić logowanie")
        _create_task(client, title="Nowy layout")
        body = client.get("/tasks", params={"title_contains": "log"}).json()
        assert body["total"] == 1
        assert body["items"][0]["title"] == "Naprawić logowanie"

    def test_filter_by_due_range(self, client):
        _create_task(client, title="Wcześnie", due_date="2026-01-10T00:00:00")
        _create_task(client, title="Późno", due_date="2026-12-10T00:00:00")
        _create_task(client, title="Bez terminu")
        body = client.get(
            "/tasks",
            params={"due_after": "2026-01-01T00:00:00", "due_before": "2026-06-01T00:00:00"},
        ).json()
        assert body["total"] == 1
        assert body["items"][0]["title"] == "Wcześnie"

    def test_pagination(self, client):
        for i in range(5):
            _create_task(client, title=f"Zadanie {i}")
        body = client.get("/tasks", params={"skip": 2, "limit": 2}).json()
        assert body["total"] == 5
        assert body["skip"] == 2
        assert body["limit"] == 2
        assert len(body["items"]) == 2

    def test_sorting_by_title_asc_and_desc(self, client):
        for title in ["C", "A", "B"]:
            _create_task(client, title=title)
        asc = client.get("/tasks", params={"sort_by": "title", "order": "asc"}).json()
        desc = client.get("/tasks", params={"sort_by": "title", "order": "desc"}).json()
        assert [item["title"] for item in asc["items"]] == ["A", "B", "C"]
        assert [item["title"] for item in desc["items"]] == ["C", "B", "A"]

    def test_sorting_by_priority(self, client):
        _create_task(client, title="Niski", priority="low")
        _create_task(client, title="Wysoki", priority="high")
        _create_task(client, title="Średni", priority="medium")
        body = client.get("/tasks", params={"sort_by": "priority"}).json()
        assert [item["title"] for item in body["items"]] == ["Wysoki", "Średni", "Niski"]

    def test_invalid_status_filter_returns_422(self, client):
        assert client.get("/tasks", params={"status": "unknown"}).status_code == 422

    def test_invalid_sort_by_returns_422(self, client):
        assert client.get("/tasks", params={"sort_by": "nieznane"}).status_code == 422

    def test_negative_skip_returns_422(self, client):
        assert client.get("/tasks", params={"skip": -1}).status_code == 422

    def test_limit_above_max_returns_422(self, client):
        assert client.get("/tasks", params={"limit": 1000}).status_code == 422

    def test_due_after_later_than_due_before_returns_422(self, client):
        response = client.get(
            "/tasks",
            params={"due_after": "2026-06-01T00:00:00", "due_before": "2026-01-01T00:00:00"},
        )
        assert response.status_code == 422


class TestTaskOperations:
    def test_get_missing_task_returns_404(self, client):
        response = client.get("/tasks/9999")
        assert response.status_code == 404
        assert response.json() == {"detail": "Task with id 9999 was not found."}

    def test_get_with_non_integer_id_returns_422(self, client):
        assert client.get("/tasks/abc").status_code == 422

    def test_patch_updates_only_given_fields(self, client):
        created = _create_task(client, title="Stare", description="opis")
        response = client.patch(f"/tasks/{created['id']}", json={"title": "Nowe"})
        assert response.status_code == 200
        body = response.json()
        assert body["title"] == "Nowe"
        assert body["description"] == "opis"  # nienaruszone
        assert body["status"] == "pending"

    def test_patch_can_clear_description_and_due_date(self, client):
        created = _create_task(client, description="opis", due_date="2026-05-05T00:00:00")
        body = client.patch(
            f"/tasks/{created['id']}", json={"description": None, "due_date": None}
        ).json()
        assert body["description"] is None
        assert body["due_date"] is None

    def test_patch_with_null_status_returns_422(self, client):
        created = _create_task(client)
        response = client.patch(f"/tasks/{created['id']}", json={"status": None})
        assert response.status_code == 422

    def test_patch_missing_task_returns_404(self, client):
        assert client.patch("/tasks/9999", json={"title": "x"}).status_code == 404

    def test_put_replaces_task_with_defaults(self, client):
        created = _create_task(
            client,
            description="stary opis",
            status="in_progress",
            priority="high",
            due_date="2026-05-05T00:00:00",
        )
        body = client.put(f"/tasks/{created['id']}", json={"title": "Zastąpione"}).json()
        assert body["title"] == "Zastąpione"
        assert body["description"] is None
        assert body["status"] == "pending"
        assert body["priority"] == "medium"
        assert body["due_date"] is None

    def test_put_missing_task_returns_404(self, client):
        assert client.put("/tasks/9999", json={"title": "x"}).status_code == 404

    def test_delete_returns_204_and_removes_task(self, client):
        created = _create_task(client)
        response = client.delete(f"/tasks/{created['id']}")
        assert response.status_code == 204
        assert client.get(f"/tasks/{created['id']}").status_code == 404

    def test_delete_missing_task_returns_404(self, client):
        assert client.delete("/tasks/9999").status_code == 404


class TestErrorHandling:
    def test_unhandled_exception_returns_json_500(self, error_client, monkeypatch):
        from app.routers import tasks as tasks_module

        def boom(*args, **kwargs):
            raise RuntimeError("awaria")

        monkeypatch.setattr(tasks_module.crud, "create_task", boom)
        response = error_client.post("/tasks", json={"title": "x"})
        assert response.status_code == 500
        assert response.json() == {"detail": "Internal server error."}