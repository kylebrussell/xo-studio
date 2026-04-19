import { useEffect, useRef } from "react";
import WaveSurfer from "wavesurfer.js";
import type { Composition, Track } from "./composition";

type Props = {
  composition: Composition;
  playheadSec: number;
  onSeek: (sec: number) => void;
  muted: Record<string, boolean>;
  soloed: Record<string, boolean>;
  onToggleMute: (id: string) => void;
  onToggleSolo: (id: string) => void;
};

const PX_PER_SEC = 4;

export function Timeline({
  composition,
  playheadSec,
  onSeek,
  muted,
  soloed,
  onToggleMute,
  onToggleSolo,
}: Props) {
  const totalWidth = composition.durationSec * PX_PER_SEC;

  return (
    <div className="timeline">
      <Ruler durationSec={composition.durationSec} pxPerSec={PX_PER_SEC} bpm={composition.bpm} />
      <div className="tracks-area" style={{ width: totalWidth }}>
        {composition.tracks.map((t) => (
          <TrackRow
            key={t.id}
            track={t}
            pxPerSec={PX_PER_SEC}
            durationSec={composition.durationSec}
            muted={!!muted[t.id]}
            soloed={!!soloed[t.id]}
            onToggleMute={() => onToggleMute(t.id)}
            onToggleSolo={() => onToggleSolo(t.id)}
          />
        ))}
        <Playhead sec={playheadSec} pxPerSec={PX_PER_SEC} totalSec={composition.durationSec} />
        <SeekOverlay
          totalSec={composition.durationSec}
          pxPerSec={PX_PER_SEC}
          onSeek={onSeek}
        />
      </div>
    </div>
  );
}

function Ruler({
  durationSec,
  pxPerSec,
  bpm,
}: {
  durationSec: number;
  pxPerSec: number;
  bpm: number;
}) {
  const marks: number[] = [];
  for (let s = 0; s <= durationSec; s += 10) marks.push(s);
  return (
    <div className="ruler" style={{ width: durationSec * pxPerSec }}>
      {marks.map((s) => (
        <div key={s} className="ruler-mark" style={{ left: s * pxPerSec }}>
          <span>{formatTime(s)}</span>
        </div>
      ))}
      <div className="ruler-label">{bpm} BPM</div>
    </div>
  );
}

function TrackRow({
  track,
  pxPerSec,
  durationSec,
  muted,
  soloed,
  onToggleMute,
  onToggleSolo,
}: {
  track: Track;
  pxPerSec: number;
  durationSec: number;
  muted: boolean;
  soloed: boolean;
  onToggleMute: () => void;
  onToggleSolo: () => void;
}) {
  const waveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!waveRef.current) return;
    const ws = WaveSurfer.create({
      container: waveRef.current,
      waveColor: track.color,
      progressColor: track.color,
      cursorColor: "transparent",
      height: 56,
      barWidth: 1,
      barGap: 0,
      interact: false,
      url: track.src,
      backend: "MediaElement",
    });
    // Mute the underlying audio element — Tone.js owns playback.
    ws.on("ready", () => {
      const media = (ws as unknown as { getMediaElement: () => HTMLMediaElement }).getMediaElement?.();
      if (media) media.muted = true;
    });
    return () => ws.destroy();
  }, [track.src, track.color]);

  return (
    <div className="track-row">
      <div className="track-controls">
        <div className="track-label" style={{ borderLeftColor: track.color }}>
          {track.label}
        </div>
        <div className="track-buttons">
          <button
            className={`btn-mute ${muted ? "active" : ""}`}
            onClick={onToggleMute}
          >
            M
          </button>
          <button
            className={`btn-solo ${soloed ? "active" : ""}`}
            onClick={onToggleSolo}
          >
            S
          </button>
        </div>
      </div>
      <div
        className="track-clips"
        style={{ width: durationSec * pxPerSec }}
      >
        {track.clips.map((clip, i) => (
          <div
            key={i}
            className="clip"
            style={{
              left: clip.start * pxPerSec,
              width: (clip.end - clip.start) * pxPerSec,
              borderColor: track.color,
            }}
          >
            <div ref={waveRef} className="clip-waveform" />
          </div>
        ))}
        <AutomationOverlay
          track={track}
          pxPerSec={pxPerSec}
          totalSec={durationSec}
        />
      </div>
    </div>
  );
}

function AutomationOverlay({
  track,
  pxPerSec,
  totalSec,
}: {
  track: Track;
  pxPerSec: number;
  totalSec: number;
}) {
  const width = totalSec * pxPerSec;
  const height = 56;
  // Map dB range [-40, +6] → y. 0dB at ~85% from top.
  const dbToY = (db: number) => {
    if (!isFinite(db)) return height;
    const minDb = -40;
    const maxDb = 6;
    const clamped = Math.max(minDb, Math.min(maxDb, db));
    const norm = (clamped - minDb) / (maxDb - minDb);
    return height - norm * height;
  };
  const points = track.volumeDb;
  if (points.length === 0) return null;
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.time * pxPerSec} ${dbToY(p.value)}`)
    .join(" ");
  return (
    <svg className="automation" width={width} height={height}>
      <path d={d} fill="none" stroke="#e0af68" strokeWidth={1.5} opacity={0.7} />
    </svg>
  );
}

function Playhead({
  sec,
  pxPerSec,
  totalSec,
}: {
  sec: number;
  pxPerSec: number;
  totalSec: number;
}) {
  const x = Math.min(sec, totalSec) * pxPerSec;
  return <div className="playhead" style={{ left: x }} />;
}

function SeekOverlay({
  totalSec,
  pxPerSec,
  onSeek,
}: {
  totalSec: number;
  pxPerSec: number;
  onSeek: (sec: number) => void;
}) {
  return (
    <div
      className="seek-overlay"
      style={{ width: totalSec * pxPerSec }}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        onSeek(x / pxPerSec);
      }}
    />
  );
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
