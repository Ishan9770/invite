#!/usr/bin/env python3
"""Serve the invitation and fill its photo slots from images/."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from urllib.parse import quote, urlsplit
import webbrowser

from customize_invite import SITE_IMAGES


ROOT = Path(__file__).resolve().parent
PHOTO_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}
PHOTO_SLOTS = json.loads((ROOT / "photo-slots.json").read_text(encoding="utf-8"))
PHOTO_ROUTES = {}
for index, slot in enumerate(PHOTO_SLOTS):
    photo = Path(slot)
    for suffix in ("", "-1", "-2"):
        PHOTO_ROUTES[f"/{SITE_IMAGES}/{photo.stem}{suffix}{photo.suffix}"] = index


class InvitationHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".webp": "image/webp",
        ".avif": "image/avif",
        ".woff2": "font/woff2",
    }

    def __init__(self, *args, directory=ROOT, **kwargs):
        super().__init__(*args, directory=directory, **kwargs)

    def send_head(self):
        slot = PHOTO_ROUTES.get(urlsplit(self.path).path)
        if slot is None:
            return super().send_head()

        photo_dir = Path(self.directory) / "images"
        photos = sorted(
            (path for path in photo_dir.glob("*")
             if not path.name.startswith(".") and path.suffix.lower() in PHOTO_EXTENSIONS
             and path.is_file()),
            key=lambda path: (path.name.casefold(), path.name),
        )
        if photos:
            photo = photos[slot % len(photos)]
            self.path = f"/images/{quote(photo.name)}"

        # A new file may have an older timestamp than the photo it replaced.
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        self.send_photo = True
        return super().send_head()

    def end_headers(self):
        if getattr(self, "send_photo", False):
            self.send_header("Cache-Control", "no-store")
            self.send_photo = False
        super().end_headers()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8000), InvitationHandler) as server:
        url = "http://localhost:8000/"
        print(f"Open {url} (Ctrl+C to stop)")
        webbrowser.open(url)
        server.serve_forever()
