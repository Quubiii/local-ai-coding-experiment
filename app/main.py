"""Punkt wejścia aplikacji Task Management API."""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import Base, engine
from .exceptions import TaskNotFoundError
from .routers import tasks

logger = logging.getLogger("task_api")


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Tworzy tabele przy starcie aplikacji."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Task Management API",
    description=(
        "REST API do zarządzania zadaniami: statusy, priorytety i terminy "
        "realizacji, filtrowanie, sortowanie i paginacja."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    # Domyślnie dozwolony ruch z lokalnego frontendu deweloperskiego (Vite).
    # Listę można rozszerzyć zmienną środowiskową CORS_ORIGINS (po przecinku).
    allow_origins=os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tasks.router)


@app.exception_handler(TaskNotFoundError)
async def task_not_found_handler(_: Request, exc: TaskNotFoundError) -> JSONResponse:
    """Zadanie nie istnieje → spójna odpowiedź 404 z komunikatem."""
    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Niezobsłużony wyjątek → 500 w formacie JSON (bez HTML)."""
    logger.exception(
        "Unhandled error on %s %s", request.method, request.url.path, exc_info=exc
    )
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


@app.get("/health", tags=["health"], summary="Sprawdzenie stanu aplikacji")
def health_check() -> dict[str, str]:
    return {"status": "ok"}