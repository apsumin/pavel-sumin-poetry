"use client";

import { useState } from "react";

import { ghostBtnCls, inputCls, labelCls, primaryBtnCls } from "./ui";
import { slugify } from "@/lib/utils";
import { CATEGORIES } from "@/lib/constants";
import type { Category, Poem } from "@/lib/types";

export default function PoemForm({
  poem,
  isNew,
  onSave,
  onDelete,
  onCancel,
}: {
  poem: Poem | null;
  isNew: boolean;
  onSave: (p: Poem, isNew: boolean) => void;
  onDelete: (id: string) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(poem?.title ?? "");
  const [slug, setSlug] = useState(poem?.slug ?? "");
  const [category, setCategory] = useState<Category>(poem?.category ?? "philosophy");
  const [dedication, setDedication] = useState(poem?.dedication ?? "");
  const [year, setYear] = useState<number | "">(
    poem?.year ? poem.year : ""
  );
  const [text, setText] = useState(poem?.text ?? "");
  const [published, setPublished] = useState(poem?.published ?? true);
  const [error, setError] = useState("");

  const submit = () => {
    if (!title.trim()) {
      setError("Введите название стихотворения.");
      return;
    }
    if (!text.trim()) {
      setError("Введите текст стихотворения.");
      return;
    }
    const now = Date.now();
    const p: Poem = {
      id: poem?.id ?? `poem-${now}`,
      slug: slug.trim() || slugify(title),
      title: title.trim(),
      category,
      dedication: dedication.trim() || undefined,
      year: year === "" ? undefined : Number(year),
      text: text.replace(/\r\n/g, "\n").trim(),
      published,
      createdAt: poem?.createdAt ?? now,
      updatedAt: now,
    };
    onSave(p, isNew);
  };

  return (
    <div className="space-y-5">
      <h2 className="font-serif text-xl text-ink dark:text-paper2">
        {isNew ? "Новый стих" : `Редактирование: ${poem?.title}`}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="poem-title">
            Название
          </label>
          <input
            id="poem-title"
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="poem-slug">
            Адрес страницы (латиницей, необязательно)
          </label>
          <input
            id="poem-slug"
            className={inputCls}
            value={slug}
            placeholder="заполнится автоматически"
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="poem-category">
            Тема
          </label>
          <select
            id="poem-category"
            className={inputCls}
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {{
                  philosophy: "Философия",
                  love: "Любовь",
                  daughters: "Дочерям",
                  sons: "Сыновьям",
                  humor: "Юмор",
                  other: "Другое",
                }[c]}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls} htmlFor="poem-year">
              Год
            </label>
            <input
              id="poem-year"
              className={inputCls}
              inputMode="numeric"
              value={year}
              onChange={(e) =>
                setYear(e.target.value === "" ? "" : Number(e.target.value) || "")
              }
            />
          </div>
          <div className="flex items-end pb-1.5">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="h-4 w-4 accent-[#6e2b26]"
              />
              Опубликован
            </label>
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls} htmlFor="poem-dedication">
            Посвящение (необязательно)
          </label>
          <input
            id="poem-dedication"
            className={inputCls}
            value={dedication}
            placeholder="например: посвящается дочерям"
            onChange={(e) => setDedication(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className={labelCls} htmlFor="poem-text">
          Текст стихотворения
        </label>
        <textarea
          id="poem-text"
          className={inputCls + " min-h-[16rem] font-serif leading-[1.9]"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Строфы разделяйте пустой строкой…"}
        />
        <p className="mt-1 text-xs text-faded">
          Пустая строка = новая строфа.
        </p>
      </div>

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
        {!isNew && poem && (
          <button
            type="button"
            onClick={() => {
              if (confirm(`Удалить стих «${poem.title}»?`)) {
                onDelete(poem.id);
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
