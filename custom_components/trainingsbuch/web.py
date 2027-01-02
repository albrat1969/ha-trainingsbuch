"""HTTP- und WebSocket-Schnittstelle. Jeder Benutzer erreicht nur seine eigenen Daten."""

from __future__ import annotations

import uuid
from collections import OrderedDict
from http import HTTPStatus
from typing import TYPE_CHECKING, Any
from urllib.parse import quote

import voluptuous as vol
from aiohttp import web
from homeassistant.components import websocket_api
from homeassistant.components.http import KEY_HASS_USER, HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError

from .const import DOMAIN, MAX_EXPORT, TABLES
from .images import GymDayView, ServeView, UploadView
from .log import Log
from .phones import async_phones
from .watch import async_sources, async_subscribe

if TYPE_CHECKING:
    from . import TrainingsbuchEntry

_MIME = {"json": "application/json", "csv": "text/csv"}
_TEMP: OrderedDict[str, tuple[str, str, bytes]] = OrderedDict()


def _log(hass: HomeAssistant) -> Log:
    entries: list[TrainingsbuchEntry] = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise HomeAssistantError("Das Trainingsbuch ist nicht geladen")
    return entries[0].runtime_data.log


class TempView(HomeAssistantView):
    """Im Browser erzeugte Dateien (Sicherung, CSV) zum Herunterladen anbieten.

    Die Home-Assistant-App am Handy lädt nur echte Adressen zuverlässig herunter.
    """

    url = "/api/trainingsbuch/temp/{filename}"
    name = "api:trainingsbuch:temp"

    async def post(self, request: web.Request, filename: str) -> web.Response:
        """Datei kurz im Arbeitsspeicher ablegen."""
        body = bytearray()
        async for chunk in request.content.iter_chunked(256 * 1024):
            body.extend(chunk)
            if len(body) > MAX_EXPORT:
                return self.json_message(
                    "Die Datei ist zu groß.", HTTPStatus.REQUEST_ENTITY_TOO_LARGE
                )
        key = uuid.uuid4().hex
        _TEMP[key] = (request[KEY_HASS_USER].id, filename, bytes(body))
        while len(_TEMP) > 4:
            _TEMP.popitem(last=False)
        return self.json({"path": f"/api/trainingsbuch/temp/{key}"})

    async def get(self, request: web.Request, filename: str) -> web.Response:
        """Abgelegte Datei senden."""
        found = _TEMP.get(filename)
        if found is None or found[0] != request[KEY_HASS_USER].id:
            raise web.HTTPNotFound
        _, name, body = found
        return web.Response(
            body=body,
            headers={
                "Content-Type": _MIME.get(
                    name.rpartition(".")[2], "application/octet-stream"
                ),
                "Content-Disposition": f"attachment; filename*=UTF-8''{quote(name, safe='')}",
                "X-Content-Type-Options": "nosniff",
            },
        )


@websocket_api.websocket_command({vol.Required("type"): "trainingsbuch/subscribe"})
@callback
def ws_subscribe(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Eigenen Stand senden, danach nur noch Änderungen."""
    log = _log(hass)
    me = connection.user.id

    @callback
    def forward(
        user_id: str, table: str, items: dict[str, Any], _before: dict[str, Any]
    ) -> None:
        # Fremde Einträge nie weitergeben, nur die gemeinsamen Übungen
        if user_id == me or table == "custom":
            connection.send_event(msg["id"], {"table": table, "items": items})

    connection.subscriptions[msg["id"]] = log.async_listen(forward)
    connection.send_result(msg["id"])
    connection.send_event(msg["id"], {"full": log.profile(me)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "trainingsbuch/write",
        vol.Required("table"): vol.In(TABLES),
        vol.Required("items"): dict,
    }
)
@callback
def ws_write(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Eigene Datensätze speichern oder löschen."""
    _log(hass).async_write(
        connection.user.id, msg["table"], msg["items"], connection.user.is_admin
    )
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "trainingsbuch/phones"})
@callback
def ws_phones(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Handys für die Nachricht am Pausenende."""
    connection.send_result(msg["id"], async_phones(hass, connection.user))


@websocket_api.websocket_command({vol.Required("type"): "trainingsbuch/watches"})
@callback
def ws_watches(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Uhren und Handys mit Gesundheitswerten."""
    connection.send_result(msg["id"], async_sources(hass, connection.user))


@websocket_api.websocket_command({vol.Required("type"): "trainingsbuch/watch"})
@callback
def ws_watch(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Werte der eigenen Uhr, laufend."""
    connection.send_result(msg["id"])
    connection.subscriptions[msg["id"]] = async_subscribe(
        hass,
        _log(hass),
        connection.user,
        lambda data: connection.send_event(msg["id"], data),
    )


@callback
def async_register(hass: HomeAssistant) -> None:
    """Schnittstellen einmal je Start anmelden."""
    hass.http.register_view(TempView)
    hass.http.register_view(UploadView)
    hass.http.register_view(ServeView)
    hass.http.register_view(GymDayView)
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_write)
    websocket_api.async_register_command(hass, ws_phones)
    websocket_api.async_register_command(hass, ws_watches)
    websocket_api.async_register_command(hass, ws_watch)
