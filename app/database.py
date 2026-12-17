"""Warstwa bazy danych: silnik SQLAlchemy, sesje i zależność FastAPI `get_db`."""
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import DATABASE_URL

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    """Deklaratywna baza wszystkich modeli ORM."""


def get_db() -> Generator[Session, None, None]:
    """Zależność FastAPI: udostępnia sesję bazy danych i zamyka ją po żądaniu."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()