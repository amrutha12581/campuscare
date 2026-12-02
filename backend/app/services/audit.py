"""Write structured audit events without secrets or personal profile values."""
from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from app.models import AuditLog


def record_audit(
    session: Session,
    action: str,
    entity_type: str,
    *,
    entity_id: int | str | None = None,
    actor_user_id: int | None = None,
    details: dict[str, Any] | None = None,
) -> AuditLog:
    """Stage one audit record containing identifiers and non-sensitive metadata only."""
    row = AuditLog(
        actor_user_id=actor_user_id,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details_json=details or {},
    )
    session.add(row)
    return row
