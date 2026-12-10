#!/usr/bin/env python3
import math
import struct
import wave
from pathlib import Path

path = Path(__file__).resolve().parents[1] / "assets" / "audio" / "click.wav"
with wave.open(str(path)) as w:
    n = w.getnframes()
    raw = w.readframes(n)
    samples = struct.unpack("<" + str(n) + "h", raw)
    peak = max(abs(s) for s in samples)
    print(
        {
            "rate": w.getframerate(),
            "frames": n,
            "dur": n / w.getframerate(),
            "peak": peak,
            "peak_db": 20 * math.log10(peak / 32767) if peak else None,
            "bytes": path.stat().st_size,
        }
    )
