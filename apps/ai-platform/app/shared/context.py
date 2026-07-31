"""Ambient request context (tenant, correlation, permissions) for the AI platform."""

from dataclasses import dataclass, field


@dataclass(frozen=True, slots=True)
class PlatformContext:
    """Propagated from the ASP.NET Core API on every AI invocation."""

    tenant_id: str
    correlation_id: str
    workspace_id: str | None = None
    user_id: str | None = None
    permissions: frozenset[str] = field(default_factory=frozenset)

    def has(self, permission: str) -> bool:
        """Permission check mirroring IPermissionContext.Has."""
        return permission in self.permissions
