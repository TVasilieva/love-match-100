#!/usr/bin/env python3
"""Generate a short, clearly audible key-click WAV."""
import math
import os
import random
import struct
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "assets", "audio", "click.wav")

SR = 44100
DUR = 0.16
N = int(SR * DUR)


def main() -> None:
    frames: list[bytes] = []
    for i in range(N):
        t = i / SR
        # Fast attack, audible body, short tail.
        env = math.exp(-t * 22)
        if t < 0.004:
            env *= t / 0.004
        sample = (
            0.78 * math.sin(2 * math.pi * 980 * t)
            + 0.42 * math.sin(2 * math.pi * 1470 * t)
            + 0.22 * math.sin(2 * math.pi * 1960 * t)
            + 0.10 * (random.random() * 2 - 1) * math.exp(-t * 40)
        )
        value = max(-1.0, min(1.0, sample * env))
        frames.append(struct.pack("<h", int(value * 32767)))

    with wave.open(PATH, "w") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes(b"".join(frames))

    print(f"wrote {PATH} ({os.path.getsize(PATH)} bytes)")


if __name__ == "__main__":
    main()
