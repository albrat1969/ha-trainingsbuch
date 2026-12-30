"""Gemeinsame Grundlage: je Benutzer ein Gerät."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import TrainingsbuchEntry
from .const import DOMAIN
from .log import Log


class TrainingsbuchEntity(Entity):
    """Entität eines Benutzers."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, log: Log, user_id: str, user_name: str, key: str) -> None:
        """Benutzer zuordnen."""
        self.log = log
        self.user_id = user_id
        self._attr_translation_key = key
        self._attr_unique_id = f"{user_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, user_id)},
            name=f"Trainingsbuch {user_name}",
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def profile(self) -> dict[str, dict[str, Any]]:
        """Daten des Benutzers."""
        return self.log.profile(self.user_id)

    async def async_added_to_hass(self) -> None:
        """Auf Änderungen hören."""

        @callback
        def changed(user_id: str, *_: Any) -> None:
            if user_id == self.user_id:
                self.async_write_ha_state()

        self.async_on_remove(self.log.async_listen(changed))


async def async_per_user(
    hass: HomeAssistant,
    entry: TrainingsbuchEntry,
    add: AddConfigEntryEntitiesCallback,
    build: Callable[[Log, str, str], list[TrainingsbuchEntity]],
) -> None:
    """Entitäten für alle Benutzer anlegen, die Sensoren eingeschaltet haben."""
    log = entry.runtime_data.log
    known: set[str] = set()

    async def create(user_id: str) -> None:
        user = await hass.auth.async_get_user(user_id)
        if user is not None:
            add(build(log, user_id, user.name or "Benutzer"))

    @callback
    def changed(user_id: str, *_: Any) -> None:
        if not log.shows_sensors(user_id):
            known.discard(user_id)
        elif user_id not in known:
            known.add(user_id)
            entry.async_create_task(hass, create(user_id))

    for user_id in list(log.users):
        if not log.shows_sensors(user_id):
            continue
        known.add(user_id)
        await create(user_id)
    entry.async_on_unload(log.async_listen(changed))
