"""Einrichtung über die Oberfläche."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN


class TrainingsbuchFlow(ConfigFlow, domain=DOMAIN):
    """Einmalige Einrichtung ohne Angaben."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Bestätigen und anlegen."""
        if user_input is not None:
            return self.async_create_entry(title="Trainingsbuch", data={})
        return self.async_show_form(step_id="user")
