from typing import Optional
"""PBKDF2 password hashing and opaque SQLite-backed session authentication."""

import hashlib
import hmac
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Iterator
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


class UserRegister(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    email: str = Field(min_length=5, max_length=160, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    name: str = Field(min_length=2, max_length=80)
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: str
    email: str
    name: str
    created_at: datetime


class AuthResponse(BaseModel):
    user: UserPublic
    token: Optional[str] = None


@contextmanager
def _connect(database_path: Path) -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(database_path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def _hash_password(password: str, salt: bytes | None = None) -> str:
    salt_bytes = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_bytes, 200_000)
    return f"pbkdf2_sha256${salt_bytes.hex()}${digest.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, salt_hex, digest_hex = stored_hash.split("$", 2)
        if scheme != "pbkdf2_sha256":
            return False
        candidate = _hash_password(password, bytes.fromhex(salt_hex))
        return hmac.compare_digest(candidate, stored_hash)
    except Exception:
        return False


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _create_session(user_id: str, database_path: Path) -> str:
    raw_token = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    expires = now + timedelta(days=7)
    with _connect(database_path) as connection:
        connection.execute(
            "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (_hash_token(raw_token), user_id, now.isoformat(), expires.isoformat()),
        )
    return raw_token


def register_user(payload: UserRegister, database_path: Path) -> AuthResponse:
    """Create a new user account and issue a session token."""
    user_id = str(uuid4())
    email = payload.email.lower()
    now = datetime.now(UTC).isoformat()
    password_hash = _hash_password(payload.password)
    with _connect(database_path) as connection:
        existing = connection.execute(
            "SELECT id FROM users WHERE email = ?", (email,)
        ).fetchone()
        if existing is not None:
            raise ValueError("An account with this email already exists.")
        connection.execute(
            "INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
            (user_id, email, payload.name, password_hash, now),
        )
    token = _create_session(user_id, database_path)
    return AuthResponse(
        user=UserPublic(
            id=user_id,
            email=email,
            name=payload.name,
            created_at=datetime.fromisoformat(now),
        ),
        token=token,
    )


def authenticate_user(payload: UserLogin, database_path: Path) -> AuthResponse | None:
    """Verify credentials and issue a new session token."""
    email = payload.email.lower()
    with _connect(database_path) as connection:
        row = connection.execute(
            "SELECT id, email, name, password_hash, created_at FROM users WHERE email = ?",
            (email,),
        ).fetchone()
    if row is None or not _verify_password(payload.password, row["password_hash"]):
        return None
    token = _create_session(row["id"], database_path)
    return AuthResponse(
        user=UserPublic(
            id=row["id"],
            email=row["email"],
            name=row["name"],
            created_at=datetime.fromisoformat(row["created_at"]),
        ),
        token=token,
    )


def get_user_by_token(raw_token: str, database_path: Path) -> UserPublic | None:
    """Resolve an active, non-expired session token to its user."""
    if not raw_token:
        return None
    token_hash = _hash_token(raw_token)
    with _connect(database_path) as connection:
        row = connection.execute(
            """
            SELECT u.id, u.email, u.name, u.created_at, s.expires_at
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ?
            """,
            (token_hash,),
        ).fetchone()
        if row is None:
            return None
        if datetime.fromisoformat(row["expires_at"]) <= datetime.now(UTC):
            connection.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))
            return None
    return UserPublic(
        id=row["id"],
        email=row["email"],
        name=row["name"],
        created_at=datetime.fromisoformat(row["created_at"]),
    )


def revoke_session(raw_token: str, database_path: Path) -> None:
    """Delete an active session token on logout."""
    if not raw_token:
        return
    with _connect(database_path) as connection:
        connection.execute(
            "DELETE FROM sessions WHERE token_hash = ?",
            (_hash_token(raw_token),),
        )
