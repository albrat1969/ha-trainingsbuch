"""Trainingsbuch: Trainingstagebuch in Home Assistant."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration
from homeassistant.util import dt as dt_util

from . import calc, images, web
from .const import DOMAIN, EVENT_FINISHED, PANEL_URL
from .log import Log
from .rest import RestTimer
from .watch import WatchSync

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.BINARY_SENSOR, Platform.SENSOR]
JUST_NOW = 15 * 60


@dataclass
class Runtime:
    """Laufzeitdaten."""

    log: Log


type TrainingsbuchEntry = ConfigEntry[Runtime]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Schnittstellen und Dateien der Oberfläche bereitstellen."""
    web.async_register(hass)
    version = (await async_get_integration(hass, DOMAIN)).version
    # Die Version im Pfad sorgt dafür, dass der Browser nach einem Update neu lädt
    base = f"/trainingsbuch_static/{version}"
    hass.data[DOMAIN] = base
    await hass.http.async_register_static_paths(
        [StaticPathConfig(base, str(Path(__file__).parent / "frontend"), True)]
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: TrainingsbuchEntry) -> bool:
    """Trainingsbuch laden."""
    log = Log(hass)
    await log.async_load()
    entry.runtime_data = Runtime(log)
    timer = RestTimer(hass, log)
    entry.async_on_unload(timer.stop)
    watch = WatchSync(hass, log)
    entry.async_on_unload(watch.stop)

    @callback
    def changed(
        user_id: str, table: str, items: dict[str, Any], before: dict[str, Any]
    ) -> None:
        if table == "active":
            timer.changed(user_id)
        if table == "settings":
            watch.changed(user_id)
            if not log.shows_sensors(user_id):
                _remove_device(hass, user_id)
        if table == "custom":
            used = {rec.get("img") for rec in log.custom.values()}
            for old in before.values():
                if old and (image := old.get("img")) and image not in used:
                    hass.async_create_task(images.async_delete(hass, str(image)))
        if table != "workouts":
            return
        now = dt_util.utcnow().timestamp()
        for key, rec in items.items():
            # Nur gerade beendete Trainings melden, keine Nachträge oder Korrekturen
            if rec is None or before[key] is not None:
                continue
            if abs(now - calc.number(rec.get("end")) / 1000) > JUST_NOW:
                continue
            hass.bus.async_fire(
                EVENT_FINISHED,
                {
                    "user_id": user_id,
                    "name": str(rec.get("name") or "Training"),
                    "minutes": calc.minutes(rec),
                    "sets": len(calc.work_sets(rec)),
                    "volume": round(calc.volume(rec)),
                    "records": int(calc.number(rec.get("pr"))),
                },
            )

    entry.async_on_unload(log.async_listen(changed))
    for user_id in log.users:
        if not log.shows_sensors(user_id):
            _remove_device(hass, user_id)

    frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name="trainingsbuch-panel",
        sidebar_title="Trainingsbuch",
        sidebar_icon="mdi:dumbbell",
        module_url=f"{hass.data[DOMAIN]}/panel.js",
        require_admin=False,
        config={"base": hass.data[DOMAIN]},
    )
    entry.async_on_unload(lambda: frontend.async_remove_panel(hass, PANEL_URL))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


@callback
def _remove_device(hass: HomeAssistant, user_id: str) -> None:
    """Gerät und Sensoren eines Benutzers entfernen, falls vorhanden."""
    registry = dr.async_get(hass)
    if device := registry.async_get_device(identifiers={(DOMAIN, user_id)}):
        registry.async_remove_device(device.id)


async def async_unload_entry(hass: HomeAssistant, entry: TrainingsbuchEntry) -> bool:
    """Entladen. Die Daten bleiben auch beim Löschen der Integration erhalten."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    await entry.runtime_data.log.async_flush()
    return True
