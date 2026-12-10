#!/usr/bin/env python3
"""Generate one short UI click: a single fixed sine, no second tone."""
import math
import os
import struct
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "assets", "audio", "click.wav")

SR = 44100
DUR = 0.02
N = int(SR * DUR)
FREQ = 1800


def main() -> None:
    frames: list[bytes] = []
    for i in range(N):
        t = i / SR
        env = (t / 0.001) if t < 0.001 else math.exp(-(t - 0.001) * 220)
        sample = math.sin(2 * math.pi * FREQ * t) * env * 0.5
        value = max(-1.0, min(1.0, sample))
        frames.append(struct.pack("<h", int(value * 32767)))

    with wave.open(PATH, "w") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes(b"".join(frames))

    print(f"wrote {PATH} ({os.path.getsize(PATH)} bytes)")


if __name__ == "__main__":
    main()
