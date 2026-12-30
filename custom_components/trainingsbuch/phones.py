"""Handys mit der Home-Assistant-App, unter dem Namen aus der Geräteliste."""

from __future__ import annotations

from typing import Any

from homeassistant.auth.models import User
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.util import slugify


@callback
def async_phones(hass: HomeAssistant, user: User) -> list[dict[str, Any]]:
    """Eigene Handys zuerst; fremde sieht nur ein Administrator."""
    registry = dr.async_get(hass)
    found: list[dict[str, Any]] = []
    for entry in hass.config_entries.async_entries("mobile_app"):
        device_name = entry.data.get("device_name")
        own = entry.data.get("user_id") == user.id
        if not device_name or not (own or user.is_admin):
            continue
        service = slugify(f"mobile_app_{device_name}")
        if not hass.services.has_service("notify", service):
            continue
        devices = dr.async_entries_for_config_entry(registry, entry.entry_id)
        name = next((d.name_by_user or d.name for d in devices), None)
        found.append({"service": service, "name": name or device_name, "own": own})
    return sorted(found, key=lambda p: (not p["own"], p["name"].lower()))
