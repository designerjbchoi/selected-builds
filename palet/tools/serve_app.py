"""Runs the Palet app on this computer, with the same AI helper the Vercel functions use.

    python3 tools/serve_app.py            then open http://localhost:8000
    python3 tools/serve_app.py --port 8100

The app files come from the folder above this one. The AI key stays on this computer and never goes to the phone.
If there is no GROQ_API_KEY in .env, the app uses its pretend AI instead.
If PALET_ACCESS_CODE is in .env, people must type that code before they start.
"""
import argparse
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "api"))

from _palet import API_KEY, answer, read_json, send_json  # noqa: E402


def is_private(path):
    """Hidden files (like .env with the AI key) and the server code are never served.
    The path is decoded first, so "/%2eenv" is caught like "/.env"."""
    path = unquote(path)
    return path.endswith(".py") or any(part.startswith(".") for part in path.split("/"))


class Handler(SimpleHTTPRequestHandler):
    def log_request(self, *args):
        # one line per file is noise while building. Errors still print
        pass

    def end_headers(self):
        # always load the newest files while building
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def api(self, method):
        path = urlsplit(self.path).path
        if not path.startswith("/api/"):
            return False
        send_json(self, *answer(path.removeprefix("/api/"), method, self.headers, lambda: read_json(self)))
        return True

    def do_GET(self):
        if is_private(urlsplit(self.path).path):
            return self.send_error(404)
        if not self.api("GET"):
            super().do_GET()

    def do_HEAD(self):
        if is_private(urlsplit(self.path).path):
            return self.send_error(404)
        super().do_HEAD()

    def do_POST(self):
        if not self.api("POST"):
            self.send_error(404)


def main():
    parser = argparse.ArgumentParser(description="Run the Palet app on this computer.")
    parser.add_argument("--port", type=int, default=8000)
    port = parser.parse_args().port
    server = ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(ROOT)))
    print(f"Palet is running at http://localhost:{port}  (AI: {'Groq' if API_KEY else 'pretend'})")
    server.serve_forever()


if __name__ == "__main__":
    main()
