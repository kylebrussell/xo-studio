/**
 * Source-of-truth arrangement for the XO "Letter Read Aloud" remix.
 *
 * Edit this file to change the mix. The engine reads it; the timeline draws it.
 * A separate render.py will consume the same shape to produce the master WAV.
 */

export type AutomationPoint = { time: number; value: number };

export type Clip = {
  /** Where on the master timeline this clip starts (seconds) */
  start: number;
  /** Where on the master timeline this clip ends (seconds) */
  end: number;
  /** Offset into the source file to begin playback from (seconds) */
  sourceOffset: number;
};

export type Track = {
  id: string;
  label: string;
  /** URL to stem WAV, served from public/ */
  src: string;
  /** Color hex for waveform display */
  color: string;
  clips: Clip[];
  /** Linear-ramp volume automation in dB. -Infinity = mute. */
  volumeDb: AutomationPoint[];
};

export type Composition = {
  /** Project tempo in BPM (informational, does not affect playback rate) */
  bpm: number;
  /** Total master timeline duration in seconds */
  durationSec: number;
  tracks: Track[];
};

/** Source duration: 220.66s. We'll mirror that for v1, then re-arrange. */
const SOURCE_DUR = 220.66;

/** Intro prototype timings (half-time at 66 BPM, ~3.636s/bar). */
const INTRO_BAR = 60 / 66 * 4;
const PIANO_INTRO_DUR = 58.18;
const VOCAL_SLOW_START = 0;
const VOCAL_SLOW_DUR = 294.21;

export const composition: Composition = {
  bpm: 132.5,
  durationSec: Math.max(SOURCE_DUR, VOCAL_SLOW_DUR),
  tracks: [
    {
      id: "piano-intro",
      label: "Piano Intro (synth)",
      src: "/synth/piano_intro.wav",
      color: "#e0af68",
      clips: [{ start: 0, end: PIANO_INTRO_DUR, sourceOffset: 0 }],
      volumeDb: [
        { time: 0, value: 0 },
        { time: PIANO_INTRO_DUR, value: 0 },
      ],
    },
    {
      id: "vocals-slow",
      label: "Vocals (½-time)",
      src: "/synth/vocals_slow.wav",
      color: "#ff9e64",
      clips: [
        {
          start: VOCAL_SLOW_START,
          end: VOCAL_SLOW_START + VOCAL_SLOW_DUR,
          sourceOffset: 0,
        },
      ],
      volumeDb: [
        { time: 0, value: 0 },
        { time: SOURCE_DUR, value: 0 },
      ],
    },
    {
      id: "vocals",
      label: "Vocals",
      src: "/stems/vocals.wav",
      color: "#f7768e",
      clips: [{ start: 0, end: SOURCE_DUR, sourceOffset: 0 }],
      volumeDb: [
        { time: 0, value: 0 },
        { time: SOURCE_DUR, value: 0 },
      ],
    },
    {
      id: "drums",
      label: "Drums",
      src: "/stems/drums.wav",
      color: "#9ece6a",
      clips: [{ start: 0, end: SOURCE_DUR, sourceOffset: 0 }],
      volumeDb: [
        { time: 0, value: 0 },
        { time: SOURCE_DUR, value: 0 },
      ],
    },
    {
      id: "bass",
      label: "Bass",
      src: "/stems/bass.wav",
      color: "#7aa2f7",
      clips: [{ start: 0, end: SOURCE_DUR, sourceOffset: 0 }],
      volumeDb: [
        { time: 0, value: 0 },
        { time: SOURCE_DUR, value: 0 },
      ],
    },
    {
      id: "other",
      label: "Other (gtr/keys)",
      src: "/stems/other.wav",
      color: "#bb9af7",
      clips: [{ start: 0, end: SOURCE_DUR, sourceOffset: 0 }],
      volumeDb: [
        { time: 0, value: 0 },
        { time: SOURCE_DUR, value: 0 },
      ],
    },
  ],
};
