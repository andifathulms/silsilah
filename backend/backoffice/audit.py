from .models import StaffAction


def record(actor, action, summary, target=None, reason=""):
    """Write one audit line. `target` is a model instance (its type and pk are
    kept) or a (type, id) pair."""
    if target is None:
        ttype, tid = "", ""
    elif isinstance(target, tuple):
        ttype, tid = target
    else:
        ttype, tid = target._meta.model_name, target.pk
    return StaffAction.objects.create(
        actor=actor if getattr(actor, "pk", None) else None,
        action=action,
        summary=str(summary)[:300],
        target_type=str(ttype)[:30],
        target_id=str(tid)[:40],
        reason=str(reason or "")[:300],
    )
