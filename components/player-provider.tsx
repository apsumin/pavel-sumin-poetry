"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Song } from "@/lib/types";

export interface EndedInfo {
  songId: string;
  atQueueEnd: boolean;
  seq: number;
}

interface PlayerApi {
  current: Song | null;
  queue: Song[];
  playing: boolean;
  position: number;
  duration: number;
  volume: number;
  ended: EndedInfo | null;
  playSong: (song: Song, queue?: Song[]) => void;
  playAll: (songs: Song[]) => void;
  toggle: () => void;
  pause: () => void;
  stop: () => void;
  next: () => void;
  prev: () => void;
  seek: (fraction: number) => void;
  setVolume: (v: number) => void;
}

const Ctx = createContext<PlayerApi | null>(null);

export function usePlayer(): PlayerApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}

/**
 * One global HTMLAudioElement for the whole site, so that at most one song
 * plays at a time and every player UI stays in sync.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<Song | null>(null);
  const [queue, setQueue] = useState<Song[]>([]);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [ended, setEnded] = useState<EndedInfo | null>(null);
  const queueRef = useRef<Song[]>([]);
  const currentRef = useRef<Song | null>(null);
  const seqRef = useRef(0);

  currentRef.current = current;
  queueRef.current = queue;

  useEffect(() => {
    const a = new Audio();
    a.preload = "auto";
    audioRef.current = a;

    const onTime = () => setPosition(a.currentTime);
    const onMeta = () => setDuration(isFinite(a.duration) ? a.duration : 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    const onEnded = () => {
      const cur = currentRef.current;
      if (!cur) return;
      const q = queueRef.current;
      const idx = q.findIndex((s) => s.id === cur.id);
      const hasNext = idx >= 0 && idx + 1 < q.length;
      seqRef.current += 1;
      setEnded({ songId: cur.id, atQueueEnd: !hasNext, seq: seqRef.current });
      if (hasNext) {
        const nextSong = q[idx + 1];
        setCurrent(nextSong);
        a.src = nextSong.audioUrl;
        a.play().catch(() => setPlaying(false));
      } else {
        setPlaying(false);
      }
    };

    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("ended", onEnded);
    return () => {
      a.pause();
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("ended", onEnded);
    };
  }, []);

  const playSong = (song: Song, q?: Song[]) => {
    const a = audioRef.current;
    if (!a) return;
    const newQueue = q && q.length ? q : [song];
    setQueue(newQueue);
    setCurrent(song);
    setPosition(0);
    setDuration(song.duration ?? 0);
    a.src = song.audioUrl;
    a.play().catch(() => setPlaying(false));
  };

  const api: PlayerApi = {
    current,
    queue,
    playing,
    position,
    duration,
    volume,
    ended,
    playSong,
    playAll: (songs: Song[]) => {
      if (songs.length) playSong(songs[0], songs);
    },
    toggle: () => {
      const a = audioRef.current;
      if (!a || !current) return;
      if (a.paused) a.play().catch(() => setPlaying(false));
      else a.pause();
    },
    pause: () => audioRef.current?.pause(),
    stop: () => {
      const a = audioRef.current;
      if (!a) return;
      a.pause();
      a.currentTime = 0;
      setPosition(0);
    },
    next: () => {
      const cur = currentRef.current;
      const q = queueRef.current;
      if (!cur) return;
      const idx = q.findIndex((s) => s.id === cur.id);
      if (idx >= 0 && idx + 1 < q.length) playSong(q[idx + 1], q);
    },
    prev: () => {
      const cur = currentRef.current;
      const q = queueRef.current;
      if (!cur) return;
      const idx = q.findIndex((s) => s.id === cur.id);
      if (idx > 0) playSong(q[idx - 1], q);
    },
    seek: (fraction: number) => {
      const a = audioRef.current;
      if (!a) return;
      const d = a.duration || duration || 0;
      a.currentTime = Math.max(0, Math.min(1, fraction)) * d;
      setPosition(a.currentTime);
    },
    setVolume: (v: number) => {
      const a = audioRef.current;
      setVolumeState(v);
      if (a) a.volume = Math.max(0, Math.min(1, v));
    },
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
