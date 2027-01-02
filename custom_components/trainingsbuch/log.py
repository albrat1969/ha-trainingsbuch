"""Datenhaltung: je Benutzer ein Trainingstagebuch, dazu gemeinsame Übungen."""

from __future__ import annotations

import json
import re
from collections.abc import Callable
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.storage import Store

from .const import DOMAIN, MAX_RECORD, PRIVATE, TABLES

ID = re.compile(r"[\w.:~@+-]{1,120}", re.ASCII)

type Profile = dict[str, dict[str, Any]]
type Listener = Callable[[str, str, dict[str, Any], dict[str, Any]], None]


class Log:
    """Trainingstagebücher aller Benutzer."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Speicher vorbereiten."""
        self.users: dict[str, Profile] = {}
        # Selbst angelegte Übungen gelten für alle; „by“ nennt den Ersteller
        self.custom: dict[str, dict[str, Any]] = {}
        self._store: Store[dict[str, Any]] = Store(hass, 1, DOMAIN, private=True)
        self._listeners: list[Listener] = []

    async def async_load(self) -> None:
        """Daten von der Platte lesen."""
        stored = await self._store.async_load() or {}
        for user_id, profile in stored.get("users", {}).items():
            # Bis Version 1.0 lagen eigene Übungen beim Benutzer
            for key, rec in profile.get("custom", {}).items():
                self.custom.setdefault(key, {**rec, "by": user_id})
            self.users[user_id] = {t: profile.get(t, {}) for t in PRIVATE}
        self.custom.update(stored.get("custom", {}))

    def _content(self) -> dict[str, Any]:
        return {"users": self.users, "custom": self.custom}

    async def async_flush(self) -> None:
        """Ausstehende Änderungen sofort schreiben."""
        await self._store.async_save(self._content())

    def profile(self, user_id: str) -> Profile:
        """Daten eines Benutzers samt den gemeinsamen Übungen."""
        own = self.users.get(user_id) or {table: {} for table in PRIVATE}
        return {**own, "custom": self.custom}

    def shows_sensors(self, user_id: str) -> bool:
        """Sensoren sieht jeder in Home Assistant, daher nur auf Wunsch."""
        main = self.profile(user_id)["settings"].get("main") or {}
        return main.get("sensors") is True

    def watch_source(self, user_id: str) -> str | None:
        """Gewählte Uhr oder gewähltes Handy mit Health Connect."""
        main = self.profile(user_id)["settings"].get("main") or {}
        source = main.get("watch")
        return source if isinstance(source, str) and source else None

    @callback
    def async_listen(self, listener: Listener) -> CALLBACK_TYPE:
        """Bei jeder Änderung benachrichtigen."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    @callback
    def async_write(
        self, user_id: str, table: str, items: dict[str, Any], admin: bool = False
    ) -> None:
        """Datensätze schreiben; None löscht."""
        if table not in TABLES:
            raise HomeAssistantError(f"Unbekannte Tabelle: {table}")
        for key, rec in items.items():
            if not ID.fullmatch(key) or not (rec is None or isinstance(rec, dict)):
                raise HomeAssistantError(f"Ungültiger Datensatz: {key[:40]}")
            if rec is not None and len(json.dumps(rec)) > MAX_RECORD:
                raise HomeAssistantError(f"Datensatz ist zu groß: {key}")
        if table == "custom":
            target = self.custom
            items = self._allowed(user_id, items, admin)
        else:
            target = self.users.setdefault(user_id, {t: {} for t in PRIVATE})[table]
        before = {key: target.get(key) for key in items}
        for key, rec in items.items():
            if rec is None:
                target.pop(key, None)
            else:
                target[key] = rec
        self._store.async_delay_save(self._content, 2)
        for listener in list(self._listeners):
            listener(user_id, table, items, before)

    def _allowed(
        self, user_id: str, items: dict[str, Any], admin: bool
    ) -> dict[str, Any]:
        """Gemeinsame Übungen ändert nur, wer sie angelegt hat, oder ein Administrator."""
        result: dict[str, Any] = {}
        for key, rec in items.items():
            old = self.custom.get(key)
            if old is not None and old.get("by") != user_id and not admin:
                continue
            if rec is not None:
                result[key] = {**rec, "by": old.get("by") if old else user_id}
            elif old is not None:
                # Nur ausblenden, damit alte Trainings aller Benutzer den Namen behalten
                result[key] = {**old, "del": True}
        return result
