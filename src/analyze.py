"""Analyze XO source: tempo, key, section boundaries.

Writes scratch/analysis.json for the arrangement script to consume.
"""
import json
from pathlib import Path

import librosa
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "audio" / "source" / "xo.wav"
OUT = ROOT / "scratch" / "analysis.json"

PITCH_CLASSES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# Krumhansl-Schmuckler key profiles
MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


def estimate_key(y, sr):
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr).mean(axis=1)
    scores = []
    for i in range(12):
        maj = np.corrcoef(np.roll(MAJOR_PROFILE, i), chroma)[0, 1]
        minr = np.corrcoef(np.roll(MINOR_PROFILE, i), chroma)[0, 1]
        scores.append((maj, f"{PITCH_CLASSES[i]} major"))
        scores.append((minr, f"{PITCH_CLASSES[i]} minor"))
    scores.sort(reverse=True)
    return scores[0][1], [(round(s, 3), n) for s, n in scores[:5]]


def main():
    print(f"loading {SRC}")
    y, sr = librosa.load(SRC, sr=None, mono=False)
    y_mono = librosa.to_mono(y) if y.ndim > 1 else y

    tempo, beats = librosa.beat.beat_track(y=y_mono, sr=sr)
    tempo = float(np.atleast_1d(tempo)[0])
    beat_times = librosa.frames_to_time(beats, sr=sr).tolist()

    key, top5 = estimate_key(y_mono, sr)

    bounds = librosa.segment.agglomerative(
        librosa.feature.mfcc(y=y_mono, sr=sr), k=8
    )
    bound_times = librosa.frames_to_time(bounds, sr=sr).tolist()

    duration = librosa.get_duration(y=y_mono, sr=sr)

    out = {
        "source": str(SRC),
        "sample_rate": sr,
        "duration_s": round(duration, 3),
        "tempo_bpm": round(tempo, 2),
        "estimated_key": key,
        "key_candidates": top5,
        "section_boundaries_s": [round(t, 3) for t in bound_times],
        "n_beats": len(beat_times),
        "first_beats_s": [round(t, 3) for t in beat_times[:16]],
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=2))
    print(f"wrote {OUT}")
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
