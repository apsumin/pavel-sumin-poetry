"use client";

import { useRef, useState } from "react";

import CopyButton from "../copy-button";
import {
  SUNO_PRESETS,
  ghostBtnCls,
  inputCls,
  labelCls,
  primaryBtnCls,
  tagLyrics,
} from "./ui";
import { fmtDuration } from "@/lib/utils";
import type { Poem, Song } from "@/lib/types";

interface Props {
  song: Song | null;
  isNew: boolean;
  poems: Poem[];
  canUpload: boolean; // Firebase mode
  onSave: (s: Song, isNew: boolean) => void;
  onDelete: (id: string) => void;
  onCancel: () => void;
}

export default function SongForm({
  song,
  isNew,
  poems,
  canUpload,
  onSave,
  onDelete,
  onCancel,
}: Props) {
  const [title, setTitle] = useState(song?.title ?? "");
  const [poemId, setPoemId] = useState(song?.poemId ?? "");
  const [audioUrl, setAudioUrl] = useState(song?.audioUrl ?? "");
  const [sizeBytes, setSizeBytes] = useState<number | undefined>(song?.sizeBytes);
  const [duration, setDuration] = useState<number | undefined>(song?.duration);
  const [sunoStyle, setSunoStyle] = useState(song?.sunoStyle ?? "");
  const [sunoLyrics, setSunoLyrics] = useState(song?.sunoLyrics ?? "");
  const [published, setPublished] = useState(song?.published ?? true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedPoem = poems.find((p) => p.id === poemId) ?? null;

  /* read duration locally from the chosen file / URL */
  const probeDuration = (url: string) => {
    const a = document.createElement("audio");
    a.preload = "metadata";
    a.src = url;
    a.addEventListener("loadedmetadata", () => {
      if (isFinite(a.duration)) setDuration(Math.round(a.duration));
    });
  };

  const onFile = async (file: File) => {
    setUploadError("");
    const objectUrl = URL.createObjectURL(file);
    probeDuration(objectUrl);
    setSizeBytes(file.size);

    if (!canUpload) {
      // demo mode: no storage; keep the object URL only for probing
      setAudioUrl(song?.audioUrl ?? "");
      return;
    }

    setUploading(true);
    try {
      const { getFirebase } = await import("@/lib/firebase");
      const fb = getFirebase();
      if (!fb) throw new Error("no firebase");
      const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const storageRef = ref(fb.storage, `audio/${Date.now()}-${safeName}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setAudioUrl(url);
    } catch (e) {
      setUploadError(
        "Не удалось загрузить файл в Firebase Storage: " + String(e)
      );
    } finally {
      setUploading(false);
    }
  };

  const insertTaggedLyrics = () => {
    if (!selectedPoem) return;
    setSunoLyrics(tagLyrics(selectedPoem.text));
  };

  const submit = () => {
    if (!title.trim()) {
      setError("Введите название песни.");
      return;
    }
    if (!audioUrl.trim()) {
      setError("Загрузите аудиофайл или укажите его адрес.");
      return;
    }
    const now = Date.now();
    const s: Song = {
      id: song?.id ?? `song-${now}`,
      title: title.trim(),
      poemId: poemId || undefined,
      audioUrl: audioUrl.trim(),
      sizeBytes,
      duration,
      sunoStyle: sunoStyle.trim(),
      sunoLyrics: sunoLyrics.replace(/\r\n/g, "\n").trim(),
      published,
      createdAt: song?.createdAt ?? now,
      updatedAt: now,
    };
    onSave(s, isNew);
  };

  return (
    <div className="space-y-5">
      <h2 className="font-serif text-xl text-ink dark:text-paper2">
        {isNew ? "Новая песня" : `Редактирование: ${song?.title}`}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="song-title">
            Название песни
          </label>
          <input
            id="song-title"
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="song-poem">
            Стих, по которому создана
          </label>
          <select
            id="song-poem"
            className={inputCls}
            value={poemId}
            onChange={(e) => setPoemId(e.target.value)}
          >
            <option value="">— не выбран —</option>
            {poems.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* audio */}
      <div className="rounded-xl border border-hairline p-4 dark:border-hairline2">
        <p className={labelCls + " mb-2"}>Аудиофайл (.m4a / .mp3)</p>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*,.m4a,.mp4a,.mp3,.wav,.ogg"
          className="block w-full text-sm text-graphite file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-4 file:py-2 file:text-sm file:font-semibold file:text-paper dark:file:text-paper2"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
        {uploading && <p className="mt-2 text-xs text-faded">Загрузка файла…</p>}
        {uploadError && (
          <p className="mt-2 text-xs font-semibold text-accent">{uploadError}</p>
        )}
        {!canUpload && (
          <p className="mt-2 text-xs text-faded">
            Демо-режим: файл не загружается на сервер. Настройте Firebase — и
            кнопка загрузит файлы в Firebase Storage.
          </p>
        )}
        <div className="mt-3">
          <label className={labelCls} htmlFor="song-url">
            Адрес аудио (можно указать вручную)
          </label>
          <input
            id="song-url"
            className={inputCls + " font-mono text-xs"}
            value={audioUrl}
            onChange={(e) => {
              setAudioUrl(e.target.value);
            }}
            placeholder="https://… или /demo-audio/…"
          />
        </div>
        <p className="mt-2 text-xs text-faded">
          {sizeBytes ? `${(sizeBytes / 1024 / 1024).toFixed(1)} МБ · ` : ""}
          {duration ? `длительность ${fmtDuration(duration)}` : "длительность определится автоматически"}
        </p>
      </div>

      {/* Suno recipe */}
      <div className="rounded-xl border border-hairline p-4 dark:border-hairline2">
        <p className="mb-3 font-serif text-sm text-ink dark:text-paper2">
          Рецепт Suno — стиль и текст с тегами
        </p>

        <label className={labelCls} htmlFor="song-style-preset">
          Готовые стили
        </label>
        <select
          id="song-style-preset"
          className={inputCls}
          value=""
          onChange={(e) => {
            const preset = SUNO_PRESETS.find((p) => p.style === e.target.value);
            if (preset) setSunoStyle(preset.style);
          }}
        >
          <option value="">— выбрать стиль —</option>
          {SUNO_PRESETS.map((p) => (
            <option key={p.label} value={p.style}>
              {p.label}
            </option>
          ))}
        </select>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <label className={labelCls + " mb-0"} htmlFor="song-style">
              Стиль (Suno — Style of Music)
            </label>
            {sunoStyle && <CopyButton text={sunoStyle} label="стиль" />}
          </div>
          <textarea
            id="song-style"
            className={inputCls}
            rows={2}
            value={sunoStyle}
            onChange={(e) => setSunoStyle(e.target.value)}
            placeholder="например: русский романс, фортепиано, мужской баритон…"
          />
        </div>

        <div className="mt-3">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <label className={labelCls + " mb-0"} htmlFor="song-lyrics">
              Текст с тегами Suno
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={insertTaggedLyrics}
                disabled={!selectedPoem}
                className="rounded-md border border-hairline px-3 py-1 text-xs font-semibold text-graphite disabled:opacity-40 dark:border-hairline2 dark:text-graphite2"
                title={
                  selectedPoem
                    ? "Вставить текст выбранного стиха, разбив строфы тегами [Verse] / [Chorus]"
                    : "Сначала выберите стих выше"
                }
              >
                Вставить текст стиха с тегами
              </button>
              {sunoLyrics && <CopyButton text={sunoLyrics} label="текст" />}
            </div>
          </div>
          <textarea
            id="song-lyrics"
            className={inputCls + " min-h-[14rem] font-serif leading-[1.8]"}
            value={sunoLyrics}
            onChange={(e) => setSunoLyrics(e.target.value)}
            placeholder={"[Verse]\nПервая строфа…\n\n[Chorus]\nПрипев…"}
          />
          <p className="mt-1 text-xs leading-relaxed text-faded">
            Кнопка «Скопировать» рядом с каждым полем переносит рецепт в
            Suno: вставьте стиль в «Style of Music», текст — в «Lyrics»
            (Custom Mode). Сгенерируйте песню в Suno, затем загрузите
            полученный файл выше.
          </p>
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={published}
          onChange={(e) => setPublished(e.target.checked)}
          className="h-4 w-4 accent-[#6e2b26]"
        />
        Опубликована
      </label>

      {error && (
        <p role="alert" className="text-sm font-semibold text-accent">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={submit} className={primaryBtnCls}>
          Сохранить
        </button>
        <button type="button" onClick={onCancel} className={ghostBtnCls}>
          Отмена
        </button>
        {!isNew && song && (
          <button
            type="button"
            onClick={() => {
              if (confirm(`Удалить песню «${song.title}»?`)) {
                onDelete(song.id);
              }
            }}
            className="ml-auto rounded-lg px-4 py-2 text-sm font-semibold text-accent underline underline-offset-4 hover:opacity-80"
          >
            Удалить
          </button>
        )}
      </div>
    </div>
  );
}
