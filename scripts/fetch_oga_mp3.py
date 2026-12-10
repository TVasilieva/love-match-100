#!/usr/bin/env python3
"""Download an OGA page's first .mp3 file."""
from __future__ import annotations

import re
import sys
import urllib.request
from pathlib import Path

UA = "Mozilla/5.0 (compatible; LoveMatch100/1.0; +local-dev)"


def download(page_url: str, out: Path) -> None:
    req = urllib.request.Request(page_url, headers={"User-Agent": UA})
    html = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "ignore")
    matches = re.findall(
        r'href="((?:https://opengameart\.org)?/sites/default/files/[^"]+\.mp3)"',
        html,
        flags=re.I,
    )
    if not matches:
        matches = re.findall(r"(/sites/default/files/[^\s\"']+\.mp3)", html, flags=re.I)
    if not matches:
        raise SystemExit(f"No mp3 on {page_url}")
    path = matches[0]
    url = path if path.startswith("http") else f"https://opengameart.org{path}"
    print("downloading", url)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    data = urllib.request.urlopen(req, timeout=180).read()
    if len(data) < 50_000:
        raise SystemExit(f"File too small ({len(data)} bytes): {url}")
    out.write_bytes(data)
    print(f"wrote {out} ({len(data)} bytes)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: fetch_oga_mp3.py PAGE_URL OUT_PATH")
    download(sys.argv[1], Path(sys.argv[2]))
