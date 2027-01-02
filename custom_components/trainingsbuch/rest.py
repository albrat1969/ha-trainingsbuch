"""Pausentimer: Nachricht ans Handy, auch wenn dort der Bildschirm aus ist."""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

from . import calc
from .log import Log
from .phones import async_phones

LONGEST = 3600


class RestTimer:
    """Läuft für jeden Benutzer getrennt."""

    def __init__(self, hass: HomeAssistant, log: Log) -> None:
        """Timer vorbereiten."""
        self.hass = hass
        self.log = log
        self._running: dict[str, tuple[float, Callable[[], None]]] = {}

    @callback
    def changed(self, user_id: str) -> None:
        """Laufendes Training wurde geändert: Timer stellen oder abbrechen."""
        active = self.log.profile(user_id)["active"].get("main") or {}
        rest = active.get("rest")
        end = calc.number(rest.get("end")) if isinstance(rest, dict) else 0
        if running := self._running.get(user_id):
            if running[0] == end:
                return
            running[1]()
            del self._running[user_id]
        delay = (
            end / 1000 + self.log.skew.get(user_id, 0) - dt_util.utcnow().timestamp()
        )
        if not 0 < delay <= LONGEST:
            return

        async def over(_now: datetime) -> None:
            self._running.pop(user_id, None)
            await self._notify(user_id)

        self._running[user_id] = (end, async_call_later(self.hass, delay, over))

    async def _notify(self, user_id: str) -> None:
        settings: dict[str, Any] = (
            self.log.profile(user_id)["settings"].get("main") or {}
        )
        service = str(settings.get("notify") or "")
        user = await self.hass.auth.async_get_user(user_id)
        if user is None or service not in {
            phone["service"] for phone in async_phones(self.hass, user)
        }:
            return
        await self.hass.services.async_call(
            "notify",
            service,
            {
                "title": "Pause vorbei",
                "message": "Weiter mit dem nächsten Satz.",
                "data": {
                    "tag": "trainingsbuch-pause",
                    "channel": "Trainingsbuch Pause",
                    "importance": "high",
                    # Bei 0 verwirft Google die Nachricht, wenn das Handy gerade
                    # nicht erreichbar ist
                    "ttl": 30,
                    "priority": "high",
                    "timeout": 60,
                    "clickAction": "/trainingsbuch",
                    "url": "/trainingsbuch",
                },
            },
        )

    @callback
    def stop(self) -> None:
        """Alle Timer abbrechen."""
        for _, cancel in self._running.values():
            cancel()
        self._running.clear()
