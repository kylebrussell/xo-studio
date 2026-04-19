import { useEffect, useRef, useState } from "react";
import { Engine } from "./engine";
import { composition } from "./composition";
import { Timeline } from "./Timeline";

export function App() {
  const engineRef = useRef<Engine | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [muted, setMuted] = useState<Record<string, boolean>>({});
  const [soloed, setSoloed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const e = new Engine(composition);
    engineRef.current = e;
    e.load().then(() => setReady(true));
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const e = engineRef.current;
      if (e) {
        setPlayhead(e.now());
        if (e.now() >= composition.durationSec && e.isPlaying()) {
          e.stop();
          setPlaying(false);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handlePlayPause = async () => {
    const e = engineRef.current;
    if (!e) return;
    if (playing) {
      e.pause();
      setPlaying(false);
    } else {
      await e.play();
      setPlaying(true);
    }
  };

  const handleStop = () => {
    engineRef.current?.stop();
    setPlaying(false);
  };

  const handleSeek = (sec: number) => {
    engineRef.current?.seek(sec);
  };

  const toggleMute = (id: string) => {
    setMuted((m) => {
      const next = { ...m, [id]: !m[id] };
      engineRef.current?.setMute(id, next[id]);
      return next;
    });
  };

  const toggleSolo = (id: string) => {
    setSoloed((s) => {
      const next = { ...s, [id]: !s[id] };
      engineRef.current?.setSolo(id, next[id]);
      return next;
    });
  };

  return (
    <div className="app">
      <header>
        <h1>XO Studio</h1>
        <div className="transport">
          <button onClick={handlePlayPause} disabled={!ready}>
            {playing ? "Pause" : "Play"}
          </button>
          <button onClick={handleStop} disabled={!ready}>
            Stop
          </button>
          <span className="time">{formatTime(playhead)} / {formatTime(composition.durationSec)}</span>
          {!ready && <span className="loading">loading stems…</span>}
        </div>
      </header>
      <Timeline
        composition={composition}
        playheadSec={playhead}
        onSeek={handleSeek}
        muted={muted}
        soloed={soloed}
        onToggleMute={toggleMute}
        onToggleSolo={toggleSolo}
      />
    </div>
  );
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1);
  return `${m}:${s.padStart(4, "0")}`;
}
