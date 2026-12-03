"""Vercel function for /api/check-code. The shared logic is in _palet.py."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from _palet import make  # noqa: E402

handler = make("check-code")
