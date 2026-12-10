"""Vercel function for /api/analyse. The shared logic is in _palet.py."""
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(__file__))

from _palet import respond  # noqa: E402


# Vercel looks for a class named handler in each file
class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        respond(self, "analyse")

    def do_POST(self):
        respond(self, "analyse")
