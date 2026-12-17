!!!THIS IS NOT A STANDARD PROJECT!!!
This is just a test of local LLM performance, it has nothing to do with a human programming, everything here (but this three lines in the beginning), including readme is AI generated.
This was created to test how does local LLM function on a standard, not too strong gaming computer (RTX 4070 has less VRAM than other gaming GPUs used nowadays)

==================================================

TaskFlow — Local AI Coding Experiment

!!!Fully AI-generated application!!!

An experiment evaluating the autonomous software engineering capabilities of a locally hosted LLM on consumer-grade hardware.

Experimental setup

Component	Specification
GPU	NVIDIA RTX 4070 12 GB
CPU	Intel Core i5-13600KF
RAM	32 GB DDR5
Storage	NVMe SSD
OS	Debian 13 Headless
Model	Qwen4 35B-A3B MoE
Quantization	UD-Q5_K_M
Inference	llama.cpp + CUDA
Agent	OpenCode
Context	65,536 tokens
Reasoning	High
Generation speed	37–38 tokens/s

Initial Results

|Metric                      |Result                    |
|----------------------------|--------------------------|
|Backend development time    |24m 01s                   |
|Frontend development time   |58m 24s                   |
|Total development time      |1h 22m 25s                |
|Backend generation speed    |37.1 tokens/s             |
|Frontend generation speed   |37.0 tokens/s             |
|Backend tests               |73 passed (agent-reported)|
|Context window              |65,536 tokens             |
|Automatic context compaction|Successful                |
|Cloud LLM API cost          |$0                        |

Observations

• Successfully generated a full-stack application using a local LLM on consumer-grade hardware.

• The agent autonomously created files, installed dependencies, implemented features and wrote automated tests.

• Multiple context compaction cycles allowed the agent to continue development beyond the initial context window.

• Frontend-to-backend integration issues were observed during manual evaluation.

• The application was generated entirely by AI under human supervision.

Development times are reported by OpenCode and exclude infrastructure setup and manual evaluation.

Human involvement

Infrastructure configuration, prompting, permission approvals and manual evaluation.

This project is an AI coding experiment and is not intended for production use.

AI GENERATED README BELOW

# TaskFlow — Task Management API + frontend

Pełnostosowa aplikacja do zarządzania zadaniami:

- **backend** — REST API (FastAPI, SQLAlchemy/SQLite, Pydantic),
- **frontend** — nowoczesny interfejs webowy w katalogu `frontend/` (React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, Lucide Icons), stylizowany w konwencji Linear/Todoist.

## Funkcjonalności

### Backend (API)

- tworzenie, pełna i częściowa edycja oraz usuwanie zadań,
- statusy (`pending`, `in_progress`, `done`, `cancelled`), priorytety (`low`, `medium`, `high`) i terminy realizacji (`due_date`),
- filtrowanie (status, priorytet, fragment tytułu, zakres terminów),
- sortowanie (tworzenie, aktualizacja, termin, priorytet, tytuł; rosnąco/malejąco),
- paginacja (`skip`/`limit`) ze zwracaniem łącznej liczby rekordów (`total`),
- walidacja danych wejściowych (Pydantic) i spójna obsługa wyjątków (404/422/500 w JSON),
- automatyczna dokumentacja OpenAPI/Swagger (`/docs`, `/redoc`),
- CORS dla frontendu (konfigurowalny przez zmienną `CORS_ORIGINS`).

### Frontend (aplikacja webowa)

- **Dashboard** — statystyki (wszystkie, w trakcie, zakończone, po terminie), najbliższe terminy i ostatnio zaktualizowane zadania,
- **Tablica Kanban** — cztery kolumny statusów z przeciąganiem i upuszczaniem (drag & drop) zmieniającym status zadania,
- **Lista zadań** — wyszukiwanie (debounce), filtry statusu/priorytetu, sortowanie, paginacja, szybka zmiana statusu,
- pełny CRUD przez modal (tworzenie + edycja), usuwanie z dialogiem potwierdzenia,
- terminy realizacji z podświetleniem „wkrótce” / „po terminie”,
- motyw jasny/ciemny (zapis w `localStorage`, bez migotania przy starcie),
- powiadomienia toast, stany ładowania (skeletony), puste stany i obsługa błędów,
- **optymistyczne aktualizacje** — zmiany widać natychmiast, a przy błędzie są wycofywane,
- interfejs w języku polskim, responsywny (mobile + desktop).

## Struktura projektu

```
app/
├── main.py           # aplikacja FastAPI, handlery wyjątków, /health
├── config.py         # konfiguracja (URL bazy, limity paginacji)
├── database.py       # silnik SQLAlchemy, sesje, zależność get_db
├── models.py         # model ORM Task + enumy TaskStatus/TaskPriority
├── schemas.py        # schematy Pydantic (Create/Update/Read/List)
├── crud.py           # CRUD + filtrowanie, sortowanie, paginacja
├── utils.py          # normalizacja dat do naive UTC
├── exceptions.py     # wyjątki domenowe (TaskNotFoundError)
└── routers/
    └── tasks.py      # endpointy /tasks
tests/
├── conftest.py       # fixture: testowa baza in-memory, TestClient
├── test_schemas.py   # testy jednostkowe walidacji
├── test_crud.py      # testy jednostkowe warstwy CRUD
└── test_api_tasks.py # testy integracyjne endpointów
frontend/
├── src/
│   ├── api/          # typowany klient HTTP + warstwa zadań
│   ├── components/   # Badge, Toast, Modal, TaskCard, Sidebar, stany UI…
│   ├── hooks/        # TanStack Query (query + mutacje z optimistic update)
│   ├── lib/          # daty, motyw, klasy CSS, etykiety PL
│   ├── pages/        # Dashboard, KanbanBoard, TaskList
│   └── test/         # konfiguracja Vitest + setup
├── index.html
├── vite.config.ts
└── tsconfig.json
```

## Uruchomienie

### Backend

Wymagany Python 3.10+.

```bash
# 1. środowisko wirtualne i zależności
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 2. serwer aplikacji (tabele SQLite tworzą się automatycznie przy starcie)
uvicorn app.main:app --reload
```

API będzie dostępne pod `http://127.0.0.1:8000`:

- dokumentacja Swagger UI: <http://127.0.0.1:8000/docs>
- dokumentacja ReDoc: <http://127.0.0.1:8000/redoc>
- OpenAPI JSON: <http://127.0.0.1:8000/openapi.json>

Domyślnie dane zapisywane są w pliku `tasks.db` w katalogu projektu.
Lokalizacja bazy może być zmieniona zmienną środowiskową `DATABASE_URL`
(np. `DATABASE_URL=sqlite:///../inny.db` lub `DATABASE_URL=postgresql://...`).

Dozwolone źródła CORS konfiguruje się zmienną `CORS_ORIGINS`
(przecinek-separated; domyślnie `http://localhost:5173,http://127.0.0.1:5173`).

### Frontend

Wymagany Node.js 20+.

```bash
cd frontend
npm install

# serwer deweloperski (HMR) — http://localhost:5173
npm run dev

# testy (Vitest + Testing Library)
npm test

# typecheck + produkcyjny build
npm run build
npm run preview      # podgląd builda produkcyjnego
```

Frontend rozmawia z backendem bezpośrednio (CORS), bez proxy Vite.
Adres API można zmienić zmienną środowiskową `VITE_API_URL`
(plik `.env` w katalogu `frontend/`, np. `VITE_API_URL=http://127.0.0.1:8000`);
bez niej domyślnie używany jest `http://127.0.0.1:8000`.

Aby zobaczyć działającą aplikację, uruchom oba serwery:
backend na `:8000` oraz frontend na `:5173`, a następnie otwórz
<http://localhost:5173> w przeglądarce.

## Testy

Backend:

```bash
source .venv/bin/activate
pytest            # wszystkie testy (jednostkowe + integracyjne)
pytest -v         # z listą nazw testów
```

Testy używają wyłącznej, in-memory bazy SQLite — niedotykają pliku `tasks.db`.

Frontend (w katalogu `frontend/`):

```bash
npm test          # Vitest + Testing Library (jsdom)
npm run typecheck # TypeScript, tryb strict
```

## Endpointy

| Metoda  | Ścieżka        | Opis                                        |
|---------|----------------|---------------------------------------------|
| `POST`   | `/tasks`       | Utwórz zadanie (201)                        |
| `GET`    | `/tasks`       | Lista zadań — filtry, sortowanie, paginacja |
| `GET`    | `/tasks/{id}`  | Pobierz zadanie (404 jeśli nie istnieje)    |
| `PUT`    | `/tasks/{id}`  | Pełna replace zadania                       |
| `PATCH`  | `/tasks/{id}`  | Częściowa aktualizacja                      |
| `DELETE` | `/tasks/{id}`  | Usuń zadanie (204)                          |
| `GET`    | `/health`      | Status aplikacji                            |

### Parametry listy (`GET /tasks`)

| Parametr          | Typ / dozwolone wartości                          | Domyślnie   |
|-------------------|---------------------------------------------------|-------------|
| `status`          | `pending`, `in_progress`, `done`, `cancelled`     | —           |
| `priority`        | `low`, `medium`, `high`                           | —           |
| `title_contains`  | fragment tytułu (bez uwzględniania wielkości)     | —           |
| `due_before`      | data ISO 8601, `due_date <=`                      | —           |
| `due_after`       | data ISO 8601, `due_date >=`                      | —           |
| `sort_by`         | `created_at`, `updated_at`, `due_date`, `priority`, `title` | `created_at` |
| `order`           | `asc`, `desc`                                     | `asc`       |
| `skip`            | liczba ≥ 0                                        | 0           |
| `limit`           | liczba 1–100                                      | 20          |

Odpowiedź listy: `{ "total": ..., "skip": ..., "limit": ..., "items": [...] }`.

## Przykłady (curl)

```bash
# utwórz zadanie
curl -X POST http://127.0.0.1:8000/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title": "Naprawić logowanie", "priority": "high", "due_date": "2026-12-31T23:59:00"}'

# lista: done+high, sort malejąco po dacie utworzenia, strona 2
curl 'http://127.0.0.1:8000/tasks?status=done&priority=high&sort_by=created_at&order=desc&skip=20&limit=20'

# częściowa aktualizacja
curl -X PATCH http://127.0.0.1:8000/tasks/1 \
  -H 'Content-Type: application/json' \
  -d '{"status": "in_progress"}'

# usuń
curl -X DELETE http://127.0.0.1:8000/tasks/1
```

## Walidacja i wyjątki

- `title`: wymagane, 1–200 znaków po przycięciu spacji (pusty/biały znak → 422),
- `description`: opcjonalne, max 2000 znaków,
- `status`/`priority`: dozwolone wyłącznie wartości enumów (poza → 422),
- `due_date`: format ISO 8601; daty ze strefą czasową są normalizowane do UTC,
- PATCH: `null` dozwolony tylko dla `description` i `due_date` (inaczej 422),
- brak zadania → `404 {"detail": "Task with id <id> was not found."}`,
- błędne parametry zapytania → `422` (schema FastAPI),
- nieobsłużony wyjątek → `500 {"detail": "Internal server error."}` (log na serwerze).

Daty zwracane przez API są w UTC (bez przesunięcia strefy w reprezentacji).
