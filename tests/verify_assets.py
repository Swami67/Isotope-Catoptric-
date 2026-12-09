"""Smoke checks for Cyclotron Catoptric static assets and HTTP server."""

import os
import threading
import time
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler
from socketserver import TCPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

REQUIRED_FILES = [
    "index.html",
    "styles.css",
    "server.py",
    "README.md",
    "src/constants.js",
    "src/math.js",
    "src/audio.js",
    "src/levels.js",
    "src/physics.js",
    "src/renderer.js",
    "src/main.js",
    "tests/physics.test.mjs",
]


def verify_files_exist():
    for rel in REQUIRED_FILES:
        full = os.path.join(ROOT, rel)
        assert os.path.isfile(full), f"Missing required file: {rel}"
        assert os.path.getsize(full) > 0, f"File is empty: {rel}"


def verify_html_wiring():
    with open(os.path.join(ROOT, "index.html"), "r", encoding="utf-8") as fh:
        html = fh.read()
    assert 'id="gameCanvas"' in html
    assert 'src="src/main.js"' in html
    assert 'href="styles.css"' in html


def verify_http_serve():
    handler = partial(SimpleHTTPRequestHandler, directory=ROOT)
    with TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            time.sleep(0.1)
            for path in ("/index.html", "/styles.css", "/src/main.js"):
                with urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=3) as resp:
                    assert resp.status == 200, f"Unexpected status {resp.status} for {path}"
        finally:
            httpd.shutdown()


if __name__ == "__main__":
    import sys

    verify_files_exist()
    verify_html_wiring()
    if "--offline" not in sys.argv:
        verify_http_serve()
    print("All asset and server smoke checks passed.")
