"""Rechnen mit Trainings, ohne Home Assistant."""

from __future__ import annotations

from datetime import datetime, timedelta, tzinfo
from typing import Any


def number(value: Any) -> float:
    """Zahl aus gespeicherten Daten, sonst 0."""
    ok = isinstance(value, (int, float)) and not isinstance(value, bool)
    return value if ok and value == value and abs(value) < 1e15 else 0


def _list(value: Any) -> list[dict[str, Any]]:
    return [x for x in value if isinstance(x, dict)] if isinstance(value, list) else []


def work_sets(workout: dict[str, Any]) -> list[dict[str, Any]]:
    """Erledigte Sätze ohne Aufwärmen."""
    return [
        s
        for item in _list(workout.get("items"))
        for s in _list(item.get("sets"))
        if s.get("ok") and s.get("k") != "w"
    ]


def volume(workout: dict[str, Any]) -> float:
    """Bewegtes Gewicht in kg."""
    return sum(number(s.get("kg")) * number(s.get("reps")) for s in work_sets(workout))


def minutes(workout: dict[str, Any]) -> int:
    """Dauer in Minuten."""
    return max(
        0, round((number(workout.get("end")) - number(workout.get("start"))) / 60000)
    )


def last_workout(profile: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    """Jüngstes Training."""
    rows = [w for w in profile["workouts"].values() if number(w.get("start")) > 0]
    return max(rows, key=lambda w: w["start"], default=None)


def this_week(
    profile: dict[str, dict[str, Any]], now: datetime, zone: tzinfo
) -> list[dict[str, Any]]:
    """Trainings seit Montag, 0 Uhr."""
    local = now.astimezone(zone)
    day = local.replace(hour=0, minute=0, second=0, microsecond=0)
    monday = (day - timedelta(days=day.weekday())).timestamp() * 1000
    return [w for w in profile["workouts"].values() if number(w.get("start")) >= monday]


def next_day(profile: dict[str, dict[str, Any]]) -> tuple[str, str] | None:
    """Name des nächsten Trainingstags und des Plans."""
    main = profile["settings"].get("main") or {}
    plan = profile["plans"].get(str(main.get("plan"))) or {}
    if not (days := _list(plan.get("days"))):
        return None
    day = days[int(number(main.get("pos"))) % len(days)]
    return str(day.get("name") or "Training"), str(plan.get("name") or "")


def body_weight(profile: dict[str, dict[str, Any]]) -> tuple[float, str] | None:
    """Letztes eingetragenes Körpergewicht mit Datum."""
    rows = [b for b in profile["body"].values() if number(b.get("kg")) > 0]
    if not rows:
        return None
    rec = max(rows, key=lambda b: str(b.get("date")))
    return rec["kg"], str(rec.get("date"))
