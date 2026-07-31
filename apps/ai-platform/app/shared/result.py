"""Result and error primitives mirroring the .NET shared kernel."""

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Generic, TypeVar

T = TypeVar("T")


class ErrorCode(StrEnum):
    """Canonical error codes, identical to packages/contracts/common/errors.ts."""

    VALIDATION_FAILED = "validation_failed"
    NOT_FOUND = "not_found"
    UNAUTHORIZED = "unauthorized"
    FORBIDDEN = "forbidden"
    CONFLICT = "conflict"
    RATE_LIMITED = "rate_limited"
    INTERNAL_ERROR = "internal_error"
    DEPENDENCY_FAILURE = "dependency_failure"


@dataclass(frozen=True, slots=True)
class Error:
    """Transport-agnostic error descriptor."""

    code: ErrorCode
    message: str
    details: dict[str, list[str]] = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class Result(Generic[T]):
    """Success/failure envelope. AI code never raises for expected failures."""

    value: T | None = None
    error: Error | None = None

    @property
    def is_success(self) -> bool:
        """True when no error is attached."""
        return self.error is None

    @staticmethod
    def ok(value: T) -> "Result[T]":
        """Create a successful result."""
        return Result(value=value)

    @staticmethod
    def fail(error: Error) -> "Result[T]":
        """Create a failed result."""
        return Result(error=error)
