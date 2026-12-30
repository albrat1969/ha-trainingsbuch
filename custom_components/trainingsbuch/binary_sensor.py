"""Läuft gerade ein Training?"""

from __future__ import annotations

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import TrainingsbuchEntry
from .entity import TrainingsbuchEntity, async_per_user


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TrainingsbuchEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Sensor je Benutzer anlegen."""
    await async_per_user(
        hass,
        entry,
        async_add_entities,
        lambda log, user_id, name: [TrainingRunning(log, user_id, name, "running")],
    )


class TrainingRunning(TrainingsbuchEntity, BinarySensorEntity):
    """Ein, solange ein Training läuft."""

    _attr_device_class = BinarySensorDeviceClass.RUNNING

    @property
    def is_on(self) -> bool:
        """Bearbeiten eines alten Trainings zählt nicht."""
        active = self.profile["active"].get("main")
        return bool(active) and not active.get("edit")
