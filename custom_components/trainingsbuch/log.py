"""Datenhaltung: je Benutzer ein eigenes Trainingstagebuch in .storage."""

from __future__ import annotations

import json
import re
from collections.abc import Callable
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.storage import Store

from .const import DOMAIN, MAX_RECORD, TABLES

ID = re.compile(r"[\w.:~@+-]{1,120}", re.ASCII)

type Profile = dict[str, dict[str, Any]]
type Listener = Callable[[str, str, dict[str, Any], dict[str, Any]], None]


class Log:
    """Trainingstagebücher aller Benutzer."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Speicher vorbereiten."""
        self.users: dict[str, Profile] = {}
        self._store: Store[dict[str, Any]] = Store(hass, 1, DOMAIN, private=True)
        self._listeners: list[Listener] = []

    async def async_load(self) -> None:
        """Daten von der Platte lesen."""
        stored = await self._store.async_load() or {}
        for user_id, profile in stored.get("users", {}).items():
            self.users[user_id] = {t: profile.get(t, {}) for t in TABLES}

    def _content(self) -> dict[str, Any]:
        return {"users": self.users}

    async def async_flush(self) -> None:
        """Ausstehende Änderungen sofort schreiben."""
        await self._store.async_save(self._content())

    def profile(self, user_id: str) -> Profile:
        """Daten eines Benutzers, leer wenn er noch nichts eingetragen hat."""
        return self.users.get(user_id) or {table: {} for table in TABLES}

    @callback
    def async_listen(self, listener: Listener) -> CALLBACK_TYPE:
        """Bei jeder Änderung benachrichtigen."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    @callback
    def async_write(self, user_id: str, table: str, items: dict[str, Any]) -> None:
        """Datensätze schreiben; None löscht."""
        if table not in TABLES:
            raise HomeAssistantError(f"Unbekannte Tabelle: {table}")
        for key, rec in items.items():
            if not ID.fullmatch(key) or not (rec is None or isinstance(rec, dict)):
                raise HomeAssistantError(f"Ungültiger Datensatz: {key[:40]}")
            if rec is not None and len(json.dumps(rec)) > MAX_RECORD:
                raise HomeAssistantError(f"Datensatz ist zu groß: {key}")
        profile = self.users.setdefault(user_id, {t: {} for t in TABLES})
        target = profile[table]
        before = {key: target.get(key) for key in items}
        for key, rec in items.items():
            if rec is None:
                target.pop(key, None)
            else:
                target[key] = rec
        self._store.async_delay_save(self._content, 2)
        for listener in list(self._listeners):
            listener(user_id, table, items, before)
