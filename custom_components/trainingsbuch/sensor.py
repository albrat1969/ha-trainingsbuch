"""Sensoren je Benutzer."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
)
from homeassistant.const import UnitOfMass
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from . import TrainingsbuchEntry, calc
from .entity import TrainingsbuchEntity, async_per_user
from .log import Log, Profile


def _last(profile: Profile) -> datetime | None:
    rec = calc.last_workout(profile)
    return dt_util.utc_from_timestamp(rec["start"] / 1000) if rec else None


def _last_attributes(profile: Profile) -> dict[str, Any]:
    if not (rec := calc.last_workout(profile)):
        return {}
    return {
        "training": rec.get("name"),
        "dauer_minuten": calc.minutes(rec),
        "saetze": len(calc.work_sets(rec)),
        "bewegt_kg": round(calc.volume(rec)),
        "rekorde": int(calc.number(rec.get("pr"))),
    }


def _week(profile: Profile) -> list[dict[str, Any]]:
    return calc.this_week(profile, dt_util.utcnow(), dt_util.get_default_time_zone())


def _next(profile: Profile) -> str | None:
    found = calc.next_day(profile)
    return found[0][:250] if found else None


def _next_attributes(profile: Profile) -> dict[str, Any]:
    found = calc.next_day(profile)
    return {"plan": found[1]} if found else {}


def _weight(profile: Profile) -> float | None:
    found = calc.body_weight(profile)
    return found[0] if found else None


@dataclass(frozen=True, kw_only=True)
class TrainingsbuchSensorDescription(SensorEntityDescription):
    """Beschreibung mit Rechenfunktion."""

    value: Callable[[Profile], Any]
    attributes: Callable[[Profile], dict[str, Any]] | None = None


SENSORS = (
    TrainingsbuchSensorDescription(
        key="last_workout",
        device_class=SensorDeviceClass.TIMESTAMP,
        value=_last,
        attributes=_last_attributes,
    ),
    TrainingsbuchSensorDescription(
        key="next_workout", value=_next, attributes=_next_attributes
    ),
    TrainingsbuchSensorDescription(
        key="workouts_week",
        value=lambda profile: len(_week(profile)),
        attributes=lambda profile: {
            "ziel": int(
                calc.number((profile["settings"].get("main") or {}).get("goal")) or 3
            )
        },
    ),
    TrainingsbuchSensorDescription(
        key="volume_week",
        native_unit_of_measurement=UnitOfMass.KILOGRAMS,
        suggested_display_precision=0,
        value=lambda profile: round(sum(calc.volume(w) for w in _week(profile))),
    ),
    # Persönlich und für alle Benutzer sichtbar, daher erst nach dem Einschalten aktiv
    TrainingsbuchSensorDescription(
        key="body_weight",
        device_class=SensorDeviceClass.WEIGHT,
        native_unit_of_measurement=UnitOfMass.KILOGRAMS,
        suggested_display_precision=1,
        entity_registry_enabled_default=False,
        value=_weight,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TrainingsbuchEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Sensoren anlegen."""

    def build(log: Log, user_id: str, name: str) -> list[TrainingsbuchEntity]:
        return [TrainingsbuchSensor(log, user_id, name, d) for d in SENSORS]

    await async_per_user(hass, entry, async_add_entities, build)


class TrainingsbuchSensor(TrainingsbuchEntity, SensorEntity):
    """Ein Wert aus dem Trainingstagebuch."""

    entity_description: TrainingsbuchSensorDescription

    def __init__(
        self,
        log: Log,
        user_id: str,
        name: str,
        description: TrainingsbuchSensorDescription,
    ) -> None:
        """Beschreibung übernehmen."""
        super().__init__(log, user_id, name, description.key)
        self.entity_description = description

    async def async_added_to_hass(self) -> None:
        """Um Mitternacht neu rechnen, damit die Woche am Montag neu beginnt."""
        await super().async_added_to_hass()

        @callback
        def midnight(_now: datetime) -> None:
            self.async_write_ha_state()

        self.async_on_remove(async_track_time_change(self.hass, midnight, 0, 0, 5))

    @property
    def native_value(self) -> Any:
        """Aktueller Wert."""
        return self.entity_description.value(self.profile)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Zusätzliche Angaben."""
        describe = self.entity_description.attributes
        return describe(self.profile) if describe else None
