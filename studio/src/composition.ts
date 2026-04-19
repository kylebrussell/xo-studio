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

export const composition: Composition = {
  bpm: 132.5,
  durationSec: SOURCE_DUR,
  tracks: [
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
