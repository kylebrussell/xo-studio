import * as Tone from "tone";
import type { Composition, Track } from "./composition";

type LoadedTrack = {
  track: Track;
  player: Tone.Player;
  /** Volume automation from composition.volumeDb. */
  autoGain: Tone.Gain;
  /** Mute/solo state. Independent of automation so they don't fight. */
  muteGain: Tone.Gain;
  muted: boolean;
  soloed: boolean;
};

export class Engine {
  private composition: Composition;
  private tracks: Map<string, LoadedTrack> = new Map();
  private started = false;
  private startedAtTransport = 0;
  private startedAtContextTime = 0;

  constructor(composition: Composition) {
    this.composition = composition;
  }

  async load() {
    const loaders = this.composition.tracks.map(async (track) => {
      const muteGain = new Tone.Gain(1).toDestination();
      const autoGain = new Tone.Gain(1).connect(muteGain);
      const player = new Tone.Player({ url: track.src }).connect(autoGain);
      await Tone.loaded();
      this.tracks.set(track.id, {
        track,
        player,
        autoGain,
        muteGain,
        muted: false,
        soloed: false,
      });
    });
    await Promise.all(loaders);
  }

  /** Returns current transport time in seconds (works while playing or paused). */
  now(): number {
    if (!this.started) return this.startedAtTransport;
    return this.startedAtTransport + (Tone.now() - this.startedAtContextTime);
  }

  async play(fromSec?: number) {
    await Tone.start();
    const startAt = fromSec ?? this.now();
    this.stopAllPlayers();
    this.startedAtTransport = startAt;
    this.startedAtContextTime = Tone.now() + 0.05;

    for (const lt of this.tracks.values()) {
      this.scheduleTrack(lt, startAt, this.startedAtContextTime);
    }
    this.started = true;
  }

  pause() {
    if (!this.started) return;
    const t = this.now();
    this.stopAllPlayers();
    this.startedAtTransport = t;
    this.started = false;
  }

  stop() {
    this.stopAllPlayers();
    this.startedAtTransport = 0;
    this.started = false;
  }

  seek(sec: number) {
    const wasPlaying = this.started;
    this.stopAllPlayers();
    this.startedAtTransport = sec;
    this.started = false;
    if (wasPlaying) this.play(sec);
  }

  setMute(trackId: string, muted: boolean) {
    const lt = this.tracks.get(trackId);
    if (!lt) return;
    lt.muted = muted;
    this.applyMuteSolo();
  }

  setSolo(trackId: string, soloed: boolean) {
    const lt = this.tracks.get(trackId);
    if (!lt) return;
    lt.soloed = soloed;
    this.applyMuteSolo();
  }

  isPlaying() {
    return this.started;
  }

  private applyMuteSolo() {
    const anySoloed = [...this.tracks.values()].some((lt) => lt.soloed);
    for (const lt of this.tracks.values()) {
      const audible = anySoloed ? lt.soloed && !lt.muted : !lt.muted;
      lt.muteGain.gain.rampTo(audible ? 1 : 0, 0.02);
    }
  }

  private stopAllPlayers() {
    for (const lt of this.tracks.values()) {
      try {
        lt.player.stop();
      } catch {
        // ignore
      }
    }
  }

  private scheduleTrack(lt: LoadedTrack, fromTransport: number, contextStart: number) {
    const { track, player, autoGain } = lt;
    for (const clip of track.clips) {
      if (clip.end <= fromTransport) continue;
      const clipStartTransport = Math.max(clip.start, fromTransport);
      const intoClip = clipStartTransport - clip.start;
      const sourceFrom = clip.sourceOffset + intoClip;
      const playDur = clip.end - clipStartTransport;
      const when = contextStart + (clipStartTransport - fromTransport);
      player.start(when, sourceFrom, playDur);
    }
    this.scheduleAutomation(track, autoGain, fromTransport, contextStart);
  }

  private scheduleAutomation(
    track: Track,
    gain: Tone.Gain,
    fromTransport: number,
    contextStart: number,
  ) {
    const points = track.volumeDb;
    if (points.length === 0) return;
    const startVal = this.dbToLinear(this.volumeAt(track, fromTransport));
    gain.gain.cancelScheduledValues(contextStart);
    gain.gain.setValueAtTime(startVal, contextStart);
    for (const pt of points) {
      if (pt.time <= fromTransport) continue;
      const when = contextStart + (pt.time - fromTransport);
      gain.gain.linearRampToValueAtTime(this.dbToLinear(pt.value), when);
    }
  }

  private volumeAt(track: Track, t: number): number {
    const pts = track.volumeDb;
    if (pts.length === 0) return 0;
    if (t <= pts[0].time) return pts[0].value;
    if (t >= pts[pts.length - 1].time) return pts[pts.length - 1].value;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (t >= a.time && t <= b.time) {
        const f = (t - a.time) / (b.time - a.time);
        return a.value + f * (b.value - a.value);
      }
    }
    return pts[pts.length - 1].value;
  }

  private dbToLinear(db: number): number {
    if (!isFinite(db)) return 0;
    return Math.pow(10, db / 20);
  }
}
