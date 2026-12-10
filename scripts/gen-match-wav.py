#!/usr/bin/env python3
"""Generate a short soft chime for pair-cross feedback."""
import math
import struct
import wave
from pathlib import Path

path = Path(__file__).resolve().parents[1] / "assets" / "audio" / "match.wav"
rate = 44100
dur = 0.22
n = int(rate * dur)
# Soft two-tone chime: C6 -> E6
tones = [(1046.5, 0.0, 0.14), (1318.5, 0.05, 0.17)]
samples: list[int] = []
for i in range(n):
    t = i / rate
    v = 0.0
    for freq, start, length in tones:
        if t < start or t > start + length:
            continue
        local = (t - start) / length
        env = math.sin(math.pi * min(1.0, local * 1.15)) ** 1.4
        env *= math.exp(-2.8 * local)
        v += 0.38 * env * math.sin(2 * math.pi * freq * (t - start))
    v = max(-1.0, min(1.0, v))
    samples.append(int(v * 28000))

with wave.open(str(path), "w") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(rate)
    w.writeframes(b"".join(struct.pack("<h", s) for s in samples))

print(f"wrote {path} ({path.stat().st_size} bytes)")
