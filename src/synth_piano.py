"""Render the 16-bar piano intro for "Letter Read Aloud."

Bm–G–D–A (i–VI–III–VII in B minor), half-time feel at 66 BPM,
arpeggiated eighth notes with root held in the bass.

Outputs:
  audio/synth/piano_intro.mid
  audio/synth/piano_intro.wav
"""

from __future__ import annotations

import subprocess
from pathlib import Path

import pretty_midi

ROOT = Path(__file__).resolve().parent.parent
SOUNDFONT = ROOT / "audio" / "soundfonts" / "FluidR3Mono_GM.sf3"
OUT_DIR = ROOT / "audio" / "synth"
MID_PATH = OUT_DIR / "piano_intro.mid"
WAV_PATH = OUT_DIR / "piano_intro.wav"

BPM = 66.0
BEATS_PER_BAR = 4
BARS = 16
SEC_PER_BEAT = 60.0 / BPM
SEC_PER_BAR = SEC_PER_BEAT * BEATS_PER_BAR

# Chord tones as MIDI notes. Bass root, then a six-note rolling arpeggio
# in the right hand that outlines the triad with an added octave.
CHORDS = [
    # Bm: B D F#
    {"bass": 47, "arp": [59, 62, 66, 71, 66, 62]},
    # G:  G B D
    {"bass": 43, "arp": [55, 59, 62, 67, 62, 59]},
    # D:  D F# A
    {"bass": 50, "arp": [62, 66, 69, 74, 69, 66]},
    # A:  A C# E
    {"bass": 45, "arp": [57, 61, 64, 69, 64, 61]},
]

# Dynamics: soft and intimate. Bass a touch louder so the harmonic floor reads.
BASS_VEL = 62
ARP_VEL = 48


def build_midi() -> pretty_midi.PrettyMIDI:
    pm = pretty_midi.PrettyMIDI(initial_tempo=BPM)
    piano = pretty_midi.Instrument(program=0, name="Acoustic Grand Piano")

    for bar in range(BARS):
        chord = CHORDS[bar % len(CHORDS)]
        bar_start = bar * SEC_PER_BAR

        # Bass root rings the whole bar.
        piano.notes.append(
            pretty_midi.Note(
                velocity=BASS_VEL,
                pitch=chord["bass"],
                start=bar_start,
                end=bar_start + SEC_PER_BAR,
            )
        )

        # Six-note arpeggio spans the bar (quarter-note triplet-ish spacing).
        arp = chord["arp"]
        step = SEC_PER_BAR / len(arp)
        for i, pitch in enumerate(arp):
            note_start = bar_start + i * step
            piano.notes.append(
                pretty_midi.Note(
                    velocity=ARP_VEL,
                    pitch=pitch,
                    # Let each note ring slightly past the next to pedal-blur.
                    start=note_start,
                    end=note_start + step * 1.6,
                )
            )

    pm.instruments.append(piano)
    return pm


def render_wav(mid_path: Path, wav_path: Path) -> None:
    # fluidsynth CLI: -ni (no interactive), -F (render to file), -r (sample rate)
    subprocess.run(
        [
            "fluidsynth",
            "-ni",
            "-g", "0.9",
            "-r", "44100",
            "-F", str(wav_path),
            str(SOUNDFONT),
            str(mid_path),
        ],
        check=True,
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pm = build_midi()
    pm.write(str(MID_PATH))
    render_wav(MID_PATH, WAV_PATH)
    total = BARS * SEC_PER_BAR
    print(f"Rendered {BARS} bars @ {BPM} BPM → {total:.2f}s")
    print(f"  MIDI: {MID_PATH}")
    print(f"  WAV:  {WAV_PATH}")


if __name__ == "__main__":
    main()
