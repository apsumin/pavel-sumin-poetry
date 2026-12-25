"use client";

import { usePlayer } from "./player-provider";
import { useT } from "./providers";
import { fmtDuration } from "@/lib/utils";
import type { Song } from "@/lib/types";

function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5L8 5.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="7" y="5" width="4" height="14" rx="1" />
      <rect x="13" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

export default function AudioPlayer({
  song,
  variant = "full",
  className = "",
}: {
  song: Song;
  variant?: "full" | "row";
  className?: string;
}) {
  const player = usePlayer();
  const t = useT();
  const isCurrent = player.current?.id === song.id;
  const playing = isCurrent && player.playing;
  const duration = player.duration || song.duration || 0;
  const position = isCurrent ? player.position : 0;
  const fraction = duration > 0 ? position / duration : 0;

  const handlePlay = () => {
    if (isCurrent) {
      player.toggle();
    } else {
      player.playSong(song);
    }
  };

  const btnClass =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-paper transition-opacity hover:opacity-90 dark:text-paper2";

  const label = playing
    ? `${t("player.pause")} «${song.title}»`
    : `${t("player.play")} «${song.title}»`;

  if (variant === "row") {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <button
          type="button"
          onClick={handlePlay}
          aria-label={label}
          className={btnClass}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        {isCurrent && (
          <span className="hidden text-xs tabular-nums text-graphite dark:text-graphite2 sm:inline">
            {fmtDuration(position)} / {fmtDuration(duration)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-hairline2 bg-night px-5 py-4 text-paper2 dark:border-hairline dark:bg-[#0e0d0c] ${className}`}
    >
      <div className="flex items-center gap-4">
        <button type="button" onClick={handlePlay} aria-label={label} className={btnClass}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-base text-paper">{song.title}</p>
          {song.sunoStyle && (
            <p className="truncate text-xs text-[#a6a29b]">{song.sunoStyle}</p>
          )}
        </div>
        <span className="shrink-0 text-xs tabular-nums text-[#a6a29b]">
          {fmtDuration(isCurrent ? position : 0)} / {fmtDuration(duration)}
        </span>
      </div>
      <div className="mt-3">
        <input
          type="range"
          className="player-range"
          min={0}
          max={1}
          step={0.001}
          value={isCurrent ? fraction : 0}
          onChange={(e) => player.seek(Number(e.target.value))}
          aria-label={t("player.progress")}
          disabled={!isCurrent}
        />
      </div>
    </div>
  );
}
