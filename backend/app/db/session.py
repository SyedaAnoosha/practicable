"""Async SQLAlchemy engine, session factory, and the FastAPI session dependency."""

from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.core.config import settings


def _asyncpg_url(database_url: str) -> str:
    """Force the asyncpg driver regardless of which postgres:// scheme was supplied."""
    if database_url.startswith("postgresql+asyncpg://"):
        return database_url
    if database_url.startswith("postgresql://"):
        return database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    if database_url.startswith("postgres://"):
        return database_url.replace("postgres://", "postgresql+asyncpg://", 1)
    raise ValueError(f"DATABASE_URL does not look like a Postgres connection string: {database_url!r}")


# Built from DATABASE_URL (the Postgres DSN), which must use Supabase's session pooler
# (port 5432). On the transaction pooler (6543), connections are shared between clients,
# so two workers can use the same statement name: DuplicatePreparedStatementError.
# Turning off both caches below isn't enough to prevent that, because SQLAlchemy still
# names every statement it prepares. To use 6543, also pass a `prepared_statement_name_func`
# that returns unique names, and use NullPool.
engine = create_async_engine(
    _asyncpg_url(settings.database_url),
    echo=False,
    connect_args={"statement_cache_size": 0, "prepared_statement_cache_size": 0},
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for getting async database sessions."""
    async with AsyncSessionLocal() as session:
        yield session
