"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { usePlayer } from "./player-provider";
import {
  HELP_TEXT,
  parseVoiceCommand,
  type VoiceCommand,
  type VoiceItem,
} from "@/lib/voice";
import { fmtDuration } from "@/lib/utils";
import type { Poem, Song } from "@/lib/types";

/* ───────────────────────────── helpers ───────────────────────────── */

function splitForTTS(text: string, maxLen = 220): string[] {
  const parts = text.split(/(?<=[.!?;:…])\s+|\n+/);
  const chunks: string[] = [];
  let buf = "";
  for (const part of parts) {
    if ((buf + " " + part).trim().length > maxLen && buf) {
      chunks.push(buf.trim());
      buf = part;
    } else {
      buf = buf ? buf + " " + part : part;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

function pickRuVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang?.toLowerCase().startsWith("ru")) ?? null
  );
}

type Mode = "menu" | "songs" | "poems" | "poem";
type ListKind = "song" | "poem";

interface LastList {
  kind: ListKind;
  items: VoiceItem[];
}

/* ───────────────────────────── component ───────────────────────────── */

export default function VoiceConsole({
  songs,
  poems,
}: {
  songs: Song[];
  poems: Poem[];
}) {
  const player = usePlayer();
  const [started, setStarted] = useState(false);
  const [mode, setMode] = useState<Mode>("menu");
  const [shownPoem, setShownPoem] = useState<Poem | null>(null);
  const [logText, setLogText] = useState("");
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);

  const recRef = useRef<{ stop: () => void; start: () => void } | null>(null);
  const listeningRef = useRef(false);
  const lastListRef = useRef<LastList | null>(null);
  const ctxRef = useRef({
    songs: songs.map((s) => ({ id: s.id, title: s.title })),
    poems: poems.map((p) => ({ id: p.id, title: p.title })),
  });

  /* ── speech synthesis ── */
  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const chunks = splitForTTS(text);
    const voice = pickRuVoice();
    for (const chunk of chunks) {
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = "ru-RU";
      if (voice) u.voice = voice;
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const say = useCallback(
    (text: string, display?: string) => {
      speak(text);
      setLogText(display ?? text);
    },
    [speak]
  );

  /* ── actions ── */
  const playSongById = useCallback(
    (id: string, announce = true) => {
      const song = songs.find((s) => s.id === id);
      if (!song) return;
      stopSpeaking();
      player.playSong(song, songs);
      if (announce) {
        say(
          `Играет песня: «${song.title}». Скажите: стоп, или дальше.`,
          `Играет: «${song.title}»`
        );
      }
    },
    [songs, player, say, stopSpeaking]
  );

  const readPoemById = useCallback(
    (id: string) => {
      const poem = poems.find((p) => p.id === id);
      if (!poem) return;
      player.pause();
      setMode("poem");
      setShownPoem(poem);
      say(`Читаю стих: «${poem.title}».`, `Читаю: «${poem.title}»`);
      // slight delay so the title announcement is not cut by the text
      setTimeout(() => {
        if (typeof window !== "undefined" && window.speechSynthesis) {
          const u = new SpeechSynthesisUtterance(poem.title);
          u.lang = "ru-RU";
          const v = pickRuVoice();
          if (v) u.voice = v;
          u.rate = 0.95;
          window.speechSynthesis.speak(u);
          const textUtterances = splitForTTS(poem.text);
          for (const chunk of textUtterances) {
            const uu = new SpeechSynthesisUtterance(chunk);
            uu.lang = "ru-RU";
            if (v) uu.voice = v;
            uu.rate = 0.95;
            window.speechSynthesis.speak(uu);
          }
        }
      }, 300);
    },
    [poems, player, say]
  );

  const announceList = useCallback(
    (kind: ListKind, items: VoiceItem[]) => {
      lastListRef.current = { kind, items };
      const MAX = 12;
      const shown = items.slice(0, MAX);
      const names = shown
        .map((it, i) => `${i + 1} — ${it.title}`)
        .join(". ");
      const tail =
        items.length > MAX
          ? ` и ещё ${items.length - MAX}.`
          : "";
      const head =
        kind === "song" ? "Песни." : "Стихи. Назовите номер или название.";
      say(`${head} ${names}${tail}`, `${head} ${shown.length} шт.`);
    },
    [say]
  );

  const handleCommand = useCallback(
    (cmd: VoiceCommand) => {
      switch (cmd.intent) {
        case "playAll":
          if (songs.length === 0) {
            say("Песен пока нет.", "Песен нет");
            return;
          }
          stopSpeaking();
          player.playAll(songs);
          say(
            `Играю все песни. Первая: «${songs[0].title}».`,
            "Играю все песни"
          );
          return;
        case "listSongs":
          setMode("songs");
          announceList(
            "song",
            songs.map((s) => ({ id: s.id, title: s.title }))
          );
          return;
        case "listPoems":
          setMode("poems");
          announceList(
            "poem",
            poems.map((p) => ({ id: p.id, title: p.title }))
          );
          return;
        case "playSong":
          if (cmd.songId) playSongById(cmd.songId);
          return;
        case "readPoem":
          if (cmd.poemId) readPoemById(cmd.poemId);
          return;
        case "select": {
          const list = lastListRef.current;
          if (!list || !cmd.index || cmd.index < 1 || cmd.index > list.items.length) {
            say("Такого номера нет. Повторите список.", "Неверный номер");
            return;
          }
          const item = list.items[cmd.index - 1];
          if (list.kind === "song") playSongById(item.id);
          else readPoemById(item.id);
          return;
        }
        case "pause":
          player.pause();
          say("Пауза.", "Пауза");
          return;
        case "resume":
          if (player.current) player.toggle();
          else if (songs.length) playSongById(songs[0].id);
          say("Продолжаю.", "Продолжаю");
          return;
        case "stop":
          player.stop();
          stopSpeaking();
          say("Остановлено.", "Стоп");
          return;
        case "next": {
          const q = player.queue;
          const cur = player.current;
          const idx = cur ? q.findIndex((s) => s.id === cur.id) : -1;
          if (idx >= 0 && idx + 1 < q.length) {
            player.next();
            const nxt = q[idx + 1];
            say(`Дальше: «${nxt.title}».`, `Дальше: «${nxt.title}»`);
          } else {
            say("Это последняя песня.", "Последняя песня");
          }
          return;
        }
        case "prev": {
          const q = player.queue;
          const cur = player.current;
          const idx = cur ? q.findIndex((s) => s.id === cur.id) : -1;
          if (idx > 0) {
            player.prev();
            say(`Возвращаюсь: «${q[idx - 1].title}».`, "Назад");
          } else {
            say("Это первая песня.", "Первая песня");
          }
          return;
        }
        case "volumeUp":
          player.setVolume(Math.min(1, player.volume + 0.2));
          say("Громче.", "Громче");
          return;
        case "volumeDown":
          player.setVolume(Math.max(0, player.volume - 0.2));
          say("Тише.", "Тише");
          return;
        case "help":
          say(HELP_TEXT, "Команды");
          return;
        case "unknown":
        default:
          say(
            "Не понял. Скажите: помощь.",
            `Не понял: «${cmd.raw.slice(0, 40)}»`
          );
      }
    },
    [songs, poems, player, say, stopSpeaking, playSongById, readPoemById, announceList]
  );

  /* ── speech recognition ── */
  useEffect(() => {
    if (!started) return;
    const SR =
      typeof window !== "undefined" &&
      ((window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition);
    if (!SR) {
      setSupported(false);
      return;
    }
    type SREvents = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: ((e: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
      onerror: ((e: { error: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const rec = new (SR as new () => SREvents)();
    rec.lang = "ru-RU";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i] as { 0: { transcript: string }; isFinal?: boolean };
        if (res.isFinal !== false) {
          const transcript = res[0].transcript.trim();
          if (!transcript) continue;
          const cmd = parseVoiceCommand(transcript, ctxRef.current, lastListRef.current?.items ?? []);
          handleCommand(cmd);
        }
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        listeningRef.current = false;
        setListening(false);
        say(
          "Разрешите доступ к микрофону в настройках браузера.",
          "Нет доступа к микрофону"
        );
      }
    };
    rec.onend = () => {
      if (listeningRef.current) {
        // Chrome stops after silence — restart to keep listening
        try {
          rec.start();
        } catch {
          /* already started */
        }
      }
    };
    recRef.current = rec as unknown as { stop: () => void; start: () => void };
    return () => {
      listeningRef.current = false;
      rec.onend = null;
      try {
        rec.stop();
      } catch {}
    };
  }, [started, handleCommand, say]);

  const toggleMic = () => {
    if (!supported) return;
    if (listening) {
      listeningRef.current = false;
      setListening(false);
      recRef.current?.stop();
      setLogText("Микрофон выключен");
    } else {
      listeningRef.current = true;
      setListening(true);
      try {
        recRef.current?.start();
      } catch {}
      say("Слушаю. Скажите, например: все песни.", "Микрофон включён");
    }
  };

  /* ── auto-advance announcements ── */
  useEffect(() => {
    if (!player.ended) return;
    const { songId, atQueueEnd } = player.ended;
    const finished = songs.find((s) => s.id === songId);
    if (atQueueEnd) {
      say(
        `Песня «${finished?.title ?? ""}» закончилась. Все песни прослушаны. Скажите: читать стих, или помощь.`,
        "Все песни прослушаны"
      );
    } else {
      const q = player.queue;
      const idx = q.findIndex((s) => s.id === songId);
      const next = idx >= 0 ? q[idx + 1] : undefined;
      if (next) {
        say(`Дальше: «${next.title}».`, `Играет: «${next.title}»`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.ended?.seq]);

  /* ── keyboard shortcuts ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!started) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "BUTTON" ||
          target.tagName === "A")
      ) {
        return; // let focused controls handle their own keys
      }
      switch (e.code) {
        case "Space":
          e.preventDefault();
          if (player.playing) player.pause();
          else if (player.current) player.toggle();
          else if (songs.length) player.playAll(songs);
          break;
        case "ArrowRight":
          player.next();
          break;
        case "ArrowLeft":
          player.prev();
          break;
        case "KeyH":
          say(HELP_TEXT, "Команды");
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, player, songs, say]);

  const start = () => {
    setStarted(true);
    say(
      "Голосовой режим включён. Большими кнопками можно слушать все песни, выбрать песню или стих. Если включить микрофон, скажите: все песни, или: помощь.",
      "Голосовой режим включён"
    );
  };

  /* ───────────────────────────── render ───────────────────────────── */

  if (!started) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8 text-center">
        <h1 className="font-serif text-2xl text-paper2">
          Голосовой режим · стихи и песни Павла Сумина
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-[#a6a29b]">
          Этот экран предназначен для незрячих слушателей: крупными кнопками и
          голосом можно слушать песни и стихи, не глядя на экран.
        </p>
        <button
          type="button"
          onClick={start}
          className="h-20 w-80 max-w-full rounded-2xl bg-paper text-xl font-bold text-ink transition-transform hover:scale-[1.02]"
        >
          Начать
        </button>
        <Link
          href="/"
          className="text-sm text-[#a6a29b] underline underline-offset-4 hover:text-paper2"
        >
          Обычная версия сайта
        </Link>
      </div>
    );
  }

  const bigBtn =
    "flex min-h-[5.5rem] items-center justify-center gap-3 rounded-2xl border-2 px-6 text-left text-lg font-semibold transition-colors";
  const bigBtnPrimary = `${bigBtn} border-paper bg-paper text-ink hover:bg-[#e9e6df]`;
  const bigBtnSecondary = `${bigBtn} border-[#4a4741] text-paper2 hover:border-paper`;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-xl text-paper2">
          Голосовой режим
        </h1>
        <Link
          href="/"
          className="rounded-md text-xs text-[#a6a29b] underline underline-offset-4 hover:text-paper2"
        >
          Обычная версия
        </Link>
      </div>

      {!supported && (
        <p
          role="note"
          className="mt-4 rounded-lg border border-[#4a4741] px-4 py-3 text-sm leading-relaxed text-[#a6a29b]"
        >
          Ваш браузер не поддерживает голосовой ввод. Кнопки по-прежнему
          работают: песни и стихи можно слушать, не пользуясь микрофоном.
          Голосовой ввод есть в Chrome и Edge на компьютере и в Chrome на
          Android.
        </p>
      )}

      {mode === "menu" && (
        <div className="mt-8 flex flex-col gap-4">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              player.playAll(songs);
              say(`Играю все песни. Первая: «${songs[0]?.title ?? ""}».`, "Играю все песни");
            }}
            disabled={songs.length === 0}
            className={bigBtnPrimary}
          >
            Слушать все песни
            <span className="text-sm font-normal text-graphite">
              ({songs.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("songs");
              announceList("song", songs.map((s) => ({ id: s.id, title: s.title })));
            }}
            className={bigBtnSecondary}
          >
            Выбрать песню
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("poems");
              announceList("poem", poems.map((p) => ({ id: p.id, title: p.title })));
            }}
            className={bigBtnSecondary}
          >
            Слушать стихи
          </button>
        </div>
      )}

      {mode === "songs" && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setMode("menu")}
            className="mb-4 rounded-md text-sm text-[#a6a29b] underline underline-offset-4 hover:text-paper2"
          >
            ← В начало
          </button>
          <ol className="flex flex-col gap-2">
            {songs.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => playSongById(s.id)}
                  className="flex w-full items-center gap-4 rounded-xl border border-[#4a4741] px-5 py-4 text-left transition-colors hover:border-paper"
                >
                  <span className="w-6 shrink-0 text-right text-sm tabular-nums text-[#a6a29b]">
                    {i + 1}.
                  </span>
                  <span className="flex-1 font-serif text-lg text-paper2">
                    {s.title}
                  </span>
                  <span className="text-xs tabular-nums text-[#a6a29b]">
                    {fmtDuration(s.duration)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs leading-relaxed text-[#a6a29b]">
            Скажите: «играй номер три» или «играй» и название песни.
          </p>
        </div>
      )}

      {mode === "poems" && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setMode("menu")}
            className="mb-4 rounded-md text-sm text-[#a6a29b] underline underline-offset-4 hover:text-paper2"
          >
            ← В начало
          </button>
          <ol className="flex flex-col gap-2">
            {poems.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => readPoemById(p.id)}
                  className="flex w-full items-center gap-4 rounded-xl border border-[#4a4741] px-5 py-4 text-left transition-colors hover:border-paper"
                >
                  <span className="w-6 shrink-0 text-right text-sm tabular-nums text-[#a6a29b]">
                    {i + 1}.
                  </span>
                  <span className="flex-1 font-serif text-lg text-paper2">
                    {p.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs leading-relaxed text-[#a6a29b]">
            Скажите: «читай номер два» или «читай» и название стиха.
          </p>
        </div>
      )}

      {mode === "poem" && shownPoem && (
        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-2xl text-paper2">
              {shownPoem.title}
            </h2>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setMode("poems");
                say("Остановлено. Назовите следующий стих или скажите: стоп.", "Остановлено");
              }}
              className="rounded-md text-sm text-[#a6a29b] underline underline-offset-4 hover:text-paper2"
            >
              Остановить чтение
            </button>
          </div>
          <div className="poem-body mt-6 max-w-none text-[1.1rem] text-[#c8c4bc]">
            {shownPoem.text}
          </div>
          <button
            type="button"
            onClick={() => setMode("poems")}
            className="mt-8 rounded-md text-sm text-[#a6a29b] underline underline-offset-4 hover:text-paper2"
          >
            ← К списку стихов
          </button>
        </div>
      )}

      {/* microphone + status */}
      <div className="mt-10 flex items-center gap-4">
        <button
          type="button"
          onClick={toggleMic}
          disabled={!supported}
          aria-pressed={listening}
          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            listening
              ? "border-[#c9968f] bg-[#6e2b26] text-paper2"
              : "border-[#4a4741] text-paper2 hover:border-paper"
          }`}
          aria-label="Микрофон — говорить командами"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 1 0-8 0v5a4 4 0 0 0 4 4z" />
            <path d="M19 11a7 7 0 0 1-14 0H3a9 9 0 0 0 8 8.94V22h2v-2.06A9 9 0 0 0 21 11h-2z" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <p
            className="text-xs font-bold uppercase tracking-wider text-[#a6a29b]"
            aria-hidden="true"
          >
            {listening ? "Слушаю…" : "Микрофон"}
          </p>
          <p
            role="log"
            aria-live="polite"
            className="mt-1 truncate text-sm text-paper2"
          >
            {logText || "Скажите: помощь"}
          </p>
        </div>
      </div>

      <p className="mt-8 text-center text-xs leading-relaxed text-[#7a766e]">
        Команды: «все песни» · «играй» + название · «читай» + название ·
        «список стихов» · «пауза» · «стоп» · «дальше» · «назад» · «громче» ·
        «тише» · «помощь». Клавиатура: пробел — пауза, стрелки — по песням, H —
        команды.
      </p>
    </div>
  );
}
