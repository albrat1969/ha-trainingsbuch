"""Fotos zu selbst angelegten Übungen, abgelegt unter /config/trainingsbuch."""

from __future__ import annotations

import re
import uuid
from http import HTTPStatus
from pathlib import Path

from aiohttp import web
from homeassistant.components.http import KEY_HASS, HomeAssistantView
from homeassistant.core import HomeAssistant

from .const import DOMAIN

IMAGE_ID = re.compile(r"[0-9a-f]{32}")
MAX_IMAGE = 2 * 1024 * 1024
JPEG = b"\xff\xd8\xff"


def _file(hass: HomeAssistant, image_id: str) -> Path:
    return Path(hass.config.path(DOMAIN)) / f"{image_id}.jpg"


async def async_delete(hass: HomeAssistant, image_id: str) -> None:
    """Nicht mehr gebrauchtes Foto löschen."""
    if IMAGE_ID.fullmatch(image_id):
        await hass.async_add_executor_job(_file(hass, image_id).unlink, True)


class UploadView(HomeAssistantView):
    """Foto speichern. Der Browser hat es bereits verkleinert."""

    url = "/api/trainingsbuch/image"
    name = "api:trainingsbuch:image"

    async def post(self, request: web.Request) -> web.Response:
        """JPEG entgegennehmen."""
        body = bytearray()
        async for chunk in request.content.iter_chunked(64 * 1024):
            body.extend(chunk)
            if len(body) > MAX_IMAGE:
                return self.json_message(
                    "Das Bild ist zu groß.", HTTPStatus.REQUEST_ENTITY_TOO_LARGE
                )
        if not body.startswith(JPEG):
            return self.json_message("Nur JPEG-Bilder.", HTTPStatus.BAD_REQUEST)
        image_id = uuid.uuid4().hex
        target = _file(request.app[KEY_HASS], image_id)

        def write() -> None:
            target.parent.mkdir(exist_ok=True)
            target.write_bytes(body)

        await request.app[KEY_HASS].async_add_executor_job(write)
        return self.json({"id": image_id})


class ServeView(HomeAssistantView):
    """Foto ausliefern.

    Ein <img> kann sich nicht anmelden. Wie bei den Profilbildern von Home Assistant
    schützt daher die zufällige, nicht erratbare Kennung.
    """

    url = "/api/trainingsbuch/image/{image_id}"
    name = "api:trainingsbuch:image:serve"
    requires_auth = False

    async def get(self, request: web.Request, image_id: str) -> web.Response:
        """JPEG senden."""
        if not IMAGE_ID.fullmatch(image_id):
            raise web.HTTPNotFound
        try:
            body = await request.app[KEY_HASS].async_add_executor_job(
                _file(request.app[KEY_HASS], image_id).read_bytes
            )
        except FileNotFoundError as err:
            raise web.HTTPNotFound from err
        return web.Response(
            body=body,
            headers={
                "Content-Type": "image/jpeg",
                "Cache-Control": "private, max-age=31536000, immutable",
                "X-Content-Type-Options": "nosniff",
            },
        )
