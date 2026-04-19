"""Stretch the full vocal stem to 0.75x speed for arrangement material.

Rubberband is formant-preserving, so pitch is held and only time changes.
We stretch the whole stem so there's ample material to cut up for the intro.

Output:
  audio/synth/vocals_slow.wav
"""

from __future__ import annotations

from pathlib import Path

import pyrubberband as pyrb
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
VOCALS_IN = ROOT / "audio" / "stems" / "htdemucs_ft" / "xo" / "vocals.wav"
OUT = ROOT / "audio" / "synth" / "vocals_slow.wav"

STRETCH_FACTOR = 0.75  # rubberband: time_stretch(y, sr, rate) — rate<1 slows down


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)

    y, sr = sf.read(str(VOCALS_IN))
    stretched = pyrb.time_stretch(y, sr, STRETCH_FACTOR)

    sf.write(str(OUT), stretched, sr)
    print(f"Stretched full vocal at {STRETCH_FACTOR}x speed ({1/STRETCH_FACTOR:.3f}x duration)")
    print(f"  In:  {len(y)/sr:.2f}s")
    print(f"  Out: {len(stretched)/sr:.2f}s @ {sr}Hz")
    print(f"  File: {OUT}")


if __name__ == "__main__":
    main()
