"""Daten einer Zepp-Uhr lesen, ohne Home Assistant.

Aufbau wie in der Nachricht, die Zepp2Hass im Sensor „Raw Data“ ablegt.
"""

from __future__ import annotations

from typing import Any

from .calc import number

DAY = 86400
# Zeiten vor 2015 stammen nicht von einer echten Aufzeichnung
EARLIEST = 1_420_070_400


def _get(data: Any, path: str) -> float:
    """Zahl an einer Stelle wie „heart_rate.last“, sonst 0."""
    for key in path.split("."):
        data = data.get(key) if isinstance(data, dict) else None
    return number(data)


_VALUES = {
    "hr": "heart_rate.last",
    "rest_hr": "heart_rate.resting",
    "steps": "steps.current",
    "steps_goal": "steps.target",
    "kcal": "calorie.current",
    "sleep": "sleep.info.totalTime",
    "sleep_score": "sleep.info.score",
    "stress": "stress.current.value",
    "load": "workout.status.trainingLoad",
    "recovery": "workout.status.fullRecoveryTime",
    "vo2": "workout.status.vo2Max",
    "battery": "battery.current",
}


def values(payload: Any) -> dict[str, float]:
    """Aktuelle Werte; 0 heißt bei der Uhr „nicht gemessen“ und fällt weg."""
    return {k: v for k, path in _VALUES.items() if (v := _get(payload, path)) > 0}


def _sport(value: Any) -> int:
    """Kennzahl der Sportart; wie Zepp2Hass ohne die vorangestellte Gruppe."""
    text = str(int(number(value)))
    return int(text[1:]) if len(text) > 1 else int(text)


def workouts(payload: Any, now: float) -> dict[str, dict[str, int]]:
    """Aufgezeichnete Trainings, Schlüssel ist der Beginn in Sekunden."""
    found = payload.get("workout") if isinstance(payload, dict) else None
    history = found.get("history") if isinstance(found, dict) else None
    rows = (
        [r for r in history if isinstance(r, dict)] if isinstance(history, list) else []
    )
    # Je nach Uhr kommt die Dauer in Sekunden oder Millisekunden, aber nie gemischt
    scale = 1000 if any(number(r.get("duration")) > DAY for r in rows) else 1
    result: dict[str, dict[str, int]] = {}
    for row in rows:
        start = number(row.get("startTime"))
        if start > 1e11:
            start /= 1000
        seconds = number(row.get("duration")) / scale
        if not EARLIEST < start < now + DAY or not 0 < seconds <= 2 * DAY:
            continue
        result[str(int(start))] = {
            "start": int(start) * 1000,
            "end": int(start + seconds) * 1000,
            "sport": _sport(row.get("sportType")),
        }
    return result
