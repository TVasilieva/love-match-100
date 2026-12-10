#!/usr/bin/env python3
"""Download a better looping romantic piano track (CC-BY)."""
from __future__ import annotations

import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "audio" / "romance-piano.mp3"
PAGE = "https://opengameart.org/content/my-love-to-you"
UA = "Mozilla/5.0 (compatible; LoveMatch100/1.0; +local-dev)"


def main() -> None:
    req = urllib.request.Request(PAGE, headers={"User-Agent": UA})
    html = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "ignore")
    matches = re.findall(
        r'href="((?:https://opengameart\.org)?/sites/default/files/[^"]+\.mp3)"',
        html,
        flags=re.I,
    )
    if not matches:
        # Fallback known path patterns sometimes appear without quotes escaping
        matches = re.findall(r"(/sites/default/files/[^\s\"']+\.mp3)", html, flags=re.I)
    if not matches:
        raise SystemExit("No mp3 link found on page")

    path = matches[0]
    url = path if path.startswith("http") else f"https://opengameart.org{path}"
    print("downloading", url)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    data = urllib.request.urlopen(req, timeout=120).read()
    if len(data) < 50_000:
        raise SystemExit(f"File too small ({len(data)} bytes)")
    OUT.write_bytes(data)
    print(f"wrote {OUT} ({len(data)} bytes)")


if __name__ == "__main__":
    main()
