"""Vercel function for /api/followup. The shared logic is in _palet.py."""
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(__file__))

from _palet import respond  # noqa: E402


# Vercel looks for a class named handler in each file
class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        respond(self, "followup")

    def do_POST(self):
        respond(self, "followup")
