# PLAN — Task Management REST API

## Wymagania
REST API do zarządzania zadaniami: Python 3 + FastAPI + SQLite + SQLAlchemy + Pydantic + Pytest.
CRUD, statusy, priorytety, terminy, filtrowanie/sortowanie/paginacja, walidacja, obsługa wyjątków,
dokumentacja API (OpenAPI), testy jednostkowe i integracyjne, README.

## Architektura

```
.
├── PLAN.md               # ten plik (śledzenie postępów)
├── README.md             # instrukcja uruchomienia
├── requirements.txt
├── app/
│   ├── __init__.py
│   ├── main.py           # aplikacja FastAPI, handlery wyjątków, router
│   ├── config.py         # konfiguracja (URL bazy, paginacja domyślna)
│   ├── database.py       # silnik SQLAlchemy, sesje, Base, get_db
│   ├── models.py         # model ORM Task + enumy Status/Priority
│   ├── schemas.py        # schematy Pydantic (Create/Update/Read/List)
│   ├── crud.py           # logika CRUD + filtrowanie, sortowanie, paginacja
│   └── routers/
│       ├── __init__.py
│       └── tasks.py      # endpointy /tasks
└── tests/
    ├── __init__.py
    ├── conftest.py       # fixture: testowa baza SQLite, TestClient
    ├── test_schemas.py   # testy jednostkowe walidacji (Pydantic)
    ├── test_crud.py      # testy jednostkowe warstwy CRUD
    └── test_api_tasks.py # testy integracyjne endpointów HTTP
```

## Decyzje projektowe
- Model `Task`: id, title, description?, status (pending|in_progress|done|cancelled),
  priority (low|medium|high), due_date?, created_at, updated_at.
- Endpointy: POST /tasks, GET /tasks (filtry: status, priority, title_contains,
  due_before/due_after; sortowanie: sort_by + order; paginacja: skip/limit → odpowiedź
  z total/items), GET/PATCH/PUT/DELETE /tasks/{id}, GET /health.
- Wyjątki: `TaskNotFoundError` (404), globalny handler; walidacja 422 z FastAPI.
- Reguła domenowa: nie można ustawić statusu `done` bez tytułu… (uproszczone: tylko enumy + daty).
- Testy: in-memory SQLite per sesja testowa przez dependency_overrides.

## Etapy i status
- [x] 1. PLAN.md + struktura katalogów
- [x] 2. requirements.txt, venv, instalacja zależności
- [x] 3. app/config.py, database.py, models.py (+ utils.py, exceptions.py)
- [x] 4. schemas.py, crud.py
- [x] 5. routers/tasks.py, main.py
- [x] 6. Testy (conftest, schemas, crud, api)
- [x] 7. Uruchomienie pytest — 73/73 zielone (bez błędów do naprawy)
- [x] 8. README.md (+ .gitignore, pytest.ini)
- [x] 9. Weryfikacja końcowa — smoke test uvicorn: /health, POST/GET /tasks,
      filtry, /docs, /openapi.json, 404 dla nieistniejącego zadania — OK

## Wyniki
- `pytest`: **73 passed** (test_schemas: 20, test_crud: 16, test_api_tasks: 37).
- Smoke test serwera (uvicorn + curl): tworzenie/zapis w SQLite, filtrowanie,
  sortowanie, dokumentacja (/docs, /redoc, /openapi.json), obsługa 404 — działa.
- Uwagi implementacyjne:
  - daty normalizowane do naive UTC (SQLite nie przechowuje stref),
  - handler `TaskNotFoundError` → 404 JSON; globalny handler → 500 JSON,
  - testy integracyjne używają in-memory SQLite (`DATABASE_URL` override w conftest),
  - TestClient w nowszym Starlette preferuje `httpx2` (requirements zaktualizowane).