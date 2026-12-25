"use client";

import { useRef, useState } from "react";

import { ghostBtnCls, inputCls, labelCls, primaryBtnCls } from "./ui";
import type { Settings } from "@/lib/types";

interface Props {
  settings: Settings;
  canUpload: boolean;
  onSave: (s: Settings) => void;
}

export default function SettingsForm({ settings, canUpload, onSave }: Props) {
  const [authorName, setAuthorName] = useState(settings.authorName);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [bio, setBio] = useState(settings.bio);
  const [portraitPath, setPortraitPath] = useState(settings.portraitPath ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const onPortrait = async (file: File) => {
    setUploadError("");
    if (!canUpload) return;
    setUploading(true);
    try {
      const { getFirebase } = await import("@/lib/firebase");
      const fb = getFirebase();
      if (!fb) throw new Error("no firebase");
      const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const storageRef = ref(fb.storage, `images/${Date.now()}-${safeName}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setPortraitPath(url);
    } catch (e) {
      setUploadError("Не удалось загрузить фото: " + String(e));
    } finally {
      setUploading(false);
    }
  };

  const submit = () => {
    onSave({
      authorName: authorName.trim() || "Автор",
      subtitle: subtitle.trim(),
      bio: bio.replace(/\r\n/g, "\n").trim(),
      portraitPath: portraitPath.trim() || undefined,
    });
  };

  return (
    <div className="space-y-5">
      <h2 className="font-serif text-xl text-ink dark:text-paper2">
        Страница «Об авторе» и портрет
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="st-name">
            Имя автора
          </label>
          <input
            id="st-name"
            className={inputCls}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="st-subtitle">
            Подпись под именем
          </label>
          <input
            id="st-subtitle"
            className={inputCls}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Стихи и песни"
          />
        </div>
      </div>

      <div className="rounded-xl border border-hairline p-4 dark:border-hairline2">
        <p className={labelCls + " mb-2"}>Портрет автора (фото)</p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="block w-full text-sm text-graphite file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-4 file:py-2 file:text-sm file:font-semibold file:text-paper dark:file:text-paper2"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPortrait(f);
          }}
        />
        {uploading && <p className="mt-2 text-xs text-faded">Загрузка фото…</p>}
        {uploadError && (
          <p className="mt-2 text-xs font-semibold text-accent">{uploadError}</p>
        )}
        {!canUpload && (
          <p className="mt-2 text-xs text-faded">
            Демо-режим: загрузка фото доступна после настройки Firebase.
          </p>
        )}
        <div className="mt-3">
          <label className={labelCls} htmlFor="st-portrait">
            Или адрес фото
          </label>
          <input
            id="st-portrait"
            className={inputCls + " font-mono text-xs"}
            value={portraitPath}
            onChange={(e) => setPortraitPath(e.target.value)}
            placeholder="https://…"
          />
        </div>
        <p className="mt-2 text-xs text-faded">
          Если фото нет, на сайте показывается монограмма «ПС».
        </p>
      </div>

      <div>
        <label className={labelCls} htmlFor="st-bio">
          Биография (абзацы разделяйте пустой строкой)
        </label>
        <textarea
          id="st-bio"
          className={inputCls + " min-h-[12rem] leading-relaxed"}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={submit} className={primaryBtnCls}>
          Сохранить
        </button>
        <button type="button" onClick={() => onSave(settings)} className={ghostBtnCls}>
          Отменить изменения
        </button>
      </div>
    </div>
  );
}
