"""Load repository-root `.env` so DATABASE_URL matches Docker and osint-app."""

from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None  # type: ignore[misc, assignment]

_root = Path(__file__).resolve().parent.parent
if load_dotenv is not None:
    load_dotenv(_root / ".env", override=False)
