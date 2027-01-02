"""Smartwatch: Werte für die Startseite und aufgezeichnete Trainings.

Zwei Quellen: Zepp2Hass (Werte und Trainings) oder die Home-Assistant-App am
Handy mit Health Connect (nur Werte, die App kennt keine Trainings).
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.auth.models import User
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import Event, HomeAssistant, State, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.util import dt as dt_util

from . import zepp
from .calc import number
from .log import Log

ZEPP = "zepp2hass"
PHONE = "mobile_app"

# Kennungen der Health-Connect-Sensoren in der Android-App
HEALTH = {
    "hr": "health_connect_heart_rate",
    "rest_hr": "health_connect_resting_heart_rate",
    "steps": "health_connect_steps",
    "kcal": "health_connect_total_active_calories_burned",
    "sleep": "health_connect_sleep_duration",
    "vo2": "health_connect_vo2_max",
}


def _entry(hass: HomeAssistant, source: Any) -> ConfigEntry | None:
    entry = (
        hass.config_entries.async_get_entry(source) if isinstance(source, str) else None
    )
    return entry if entry and entry.domain in (ZEPP, PHONE) else None


@callback
def _entities(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, str]:
    """Eingeschaltete Entitäten einer Quelle."""
    registry = er.async_get(hass)
    if entry.domain == ZEPP:
        wanted = {"raw": f"{ZEPP}_{entry.entry_id}_raw_data"}
    else:
        webhook = entry.data.get("webhook_id")
        wanted = {key: f"{webhook}_{name}" for key, name in HEALTH.items()}
    found: dict[str, str] = {}
    for key, unique_id in wanted.items():
        entity_id = registry.async_get_entity_id("sensor", entry.domain, unique_id)
        rec = registry.async_get(entity_id) if entity_id else None
        if rec and not rec.disabled_by:
            found[key] = rec.entity_id
    return found


def _may_use(entry: ConfigEntry, user: User) -> bool:
    """Gesundheitswerte fremder Handys bleiben auch hier verborgen."""
    return entry.domain == ZEPP or entry.data.get("user_id") == user.id


@callback
def async_sources(hass: HomeAssistant, user: User) -> list[dict[str, Any]]:
    """Uhren und eigene Handys, die zur Auswahl stehen."""
    registry = dr.async_get(hass)
    result = []
    for domain in (ZEPP, PHONE):
        for entry in hass.config_entries.async_entries(domain, include_disabled=False):
            if not _may_use(entry, user) or not _entities(hass, entry):
                continue
            devices = dr.async_entries_for_config_entry(registry, entry.entry_id)
            name = next((d.name_by_user for d in devices if d.name_by_user), None)
            result.append(
                {
                    "id": entry.entry_id,
                    "name": name or entry.data.get("device_name") or entry.title,
                    "workouts": domain == ZEPP,
                }
            )
    return result


def _ok(state: State | None) -> State | None:
    return (
        state
        if state and state.state not in (STATE_UNAVAILABLE, STATE_UNKNOWN)
        else None
    )


def _payload(hass: HomeAssistant, entity_id: str) -> Any:
    state = _ok(hass.states.get(entity_id))
    return state.attributes.get("raw_payload") if state else None


@callback
def _snapshot(
    hass: HomeAssistant, entry: ConfigEntry, ids: dict[str, str]
) -> dict[str, Any]:
    """Aktuelle Werte und ihr Zeitpunkt."""
    states = {k: s for k, i in ids.items() if (s := _ok(hass.states.get(i)))}
    if entry.domain == ZEPP:
        data = zepp.values(_payload(hass, ids["raw"])) if states else {}
    else:
        data = {}
        for key, state in states.items():
            try:
                value = number(float(state.state))
            except ValueError:
                continue
            if value > 0:
                data[key] = value
    times = [s.last_updated_timestamp for s in states.values()]
    return {
        "values": data,
        "at": round(max(times) * 1000) if times and data else None,
        "workouts": entry.domain == ZEPP,
    }


@callback
def async_subscribe(
    hass: HomeAssistant, log: Log, user: User, send: Callable[[dict[str, Any]], None]
) -> Callable[[], None]:
    """Werte der gewählten Uhr senden, jetzt und bei jeder Änderung."""
    current: str | None = None
    untrack: Callable[[], None] | None = None

    @callback
    def select(force: bool = False) -> None:
        nonlocal current, untrack
        source = log.watch_source(user.id)
        if source == current and not force:
            return
        current = source
        if untrack:
            untrack()
            untrack = None
        entry = _entry(hass, source)
        ids = _entities(hass, entry) if entry and _may_use(entry, user) else {}
        if not entry or not ids:
            send({"missing": bool(source)})
            return

        @callback
        def update(_event: Event | None = None) -> None:
            send(_snapshot(hass, entry, ids))

        untrack = async_track_state_change_event(hass, list(ids.values()), update)
        update()

    @callback
    def changed(user_id: str, table: str, *_: Any) -> None:
        if user_id == user.id and table == "settings":
            select()

    unlisten = log.async_listen(changed)
    select(True)

    @callback
    def stop() -> None:
        unlisten()
        if untrack:
            untrack()

    return stop


class WatchSync:
    """Überträgt Trainings von der Uhr, auch wenn die Seite nicht offen ist."""

    def __init__(self, hass: HomeAssistant, log: Log) -> None:
        """Bereits gewählte Uhren verbinden."""
        self.hass = hass
        self.log = log
        self._tracked: dict[str, tuple[str, Callable[[], None]]] = {}
        for user_id in list(log.users):
            self.changed(user_id)

    @callback
    def changed(self, user_id: str) -> None:
        """Einstellungen eines Benutzers wurden geändert."""
        source = self.log.watch_source(user_id)
        if running := self._tracked.get(user_id):
            if running[0] == source:
                return
            running[1]()
            del self._tracked[user_id]
        entry = _entry(self.hass, source)
        if not entry or entry.domain != ZEPP:
            return
        if not (entity_id := _entities(self.hass, entry).get("raw")):
            return

        @callback
        def sync(_event: Event | None = None) -> None:
            self._store(user_id, _payload(self.hass, entity_id))

        self._tracked[user_id] = (
            entry.entry_id,
            async_track_state_change_event(self.hass, [entity_id], sync),
        )
        sync()

    @callback
    def _store(self, user_id: str, payload: Any) -> None:
        known = self.log.profile(user_id)["watch"]
        fresh = {}
        for key, rec in zepp.workouts(payload, dt_util.utcnow().timestamp()).items():
            old = known.get(key) or {}
            # „hide“ bleibt, damit ausgeblendete Trainings nicht zurückkommen
            if {**old, **rec} != old:
                fresh[key] = {**old, **rec}
        if fresh:
            self.log.async_write(user_id, "watch", fresh)

    @callback
    def stop(self) -> None:
        """Alle Verbindungen lösen."""
        for _, cancel in self._tracked.values():
            cancel()
        self._tracked.clear()
