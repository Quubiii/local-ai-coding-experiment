"""Konfiguracja aplikacji."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# Adres bazy danych (domyślnie plik SQLite w katalogu projektu).
# Może zostać nadpisany zmienną środowiskową DATABASE_URL.
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'tasks.db'}")

# Domyślny i maksymalny rozmiar strony przy paginacji.
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100