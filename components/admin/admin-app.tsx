"use client";

import { useCallback, useEffect, useState } from "react";

import PoemForm from "./poem-form";
import SettingsForm from "./settings-form";
import SongForm from "./song-form";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";
import { toPoem, toSettings, toSong, poemToData, songToData, settingsToData } from "@/lib/convert";
import { DEMO_POEMS, DEMO_SETTINGS, DEMO_SONGS } from "@/lib/demo-data";
import type { Poem, Settings, Song } from "@/lib/types";

const isDemo = !isFirebaseConfigured();

type Tab = "poems" | "songs" | "settings";

export default function AdminApp() {
  const [signedIn, setSignedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(isDemo);
  const [loginError, setLoginError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<Tab>("poems");
  const [poems, setPoems] = useState<Poem[]>(isDemo ? DEMO_POEMS : []);
  const [songs, setSongs] = useState<Song[]>(isDemo ? DEMO_SONGS : []);
  const [settings, setSettings] = useState<Settings>(DEMO_SETTINGS);
  const [editingPoem, setEditingPoem] = useState<Poem | "new" | null>(null);
  const [editingSong, setEditingSong] = useState<Song | "new" | null>(null);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }, []);

  /* Ask the server to refresh the cached public pages right after an edit,
     so the change is visible to the next visitor within seconds. */
  const notifyRevalidate = (slug?: string) => {
    if (isDemo) return;
    fetch("/api/revalidate", {
      method: "POST",
      headers: { "x-admin-path": window.location.pathname.replace(/^\/+/, "") },
      body: JSON.stringify(slug ? { slug } : {}),
    }).catch(() => {});
  };

  /* ── auth ── */
  useEffect(() => {
    if (isDemo) return;
    let unsub: (() => void) | null = null;
    let cancelled = false;
    (async () => {
      const fb = getFirebase();
      if (!fb) {
        setAuthChecked(true);
        return;
      }
      const { onAuthStateChanged } = await import("firebase/auth");
      if (cancelled) return;
      unsub = onAuthStateChanged(fb.auth, (user) => {
        setSignedIn(Boolean(user));
        setAuthChecked(true);
      });
    })();
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  /* ── load all content (admin sees unpublished too) ── */
  const loadAll = useCallback(async () => {
    const fb = getFirebase();
    if (!fb) return;
    setLoading(true);
    try {
      const { collection, doc, getDoc, getDocs } = await import("firebase/firestore");
      const [poemSnap, songSnap, settingsSnap] = await Promise.all([
        getDocs(collection(fb.db, "poems")),
        getDocs(collection(fb.db, "songs")),
        getDoc(doc(fb.db, "settings", "about")),
      ]);
      setPoems(poemSnap.docs.map((d) => toPoem(d.id, d.data())).sort((a, b) => b.createdAt - a.createdAt));
      setSongs(songSnap.docs.map((d) => toSong(d.id, d.data())).sort((a, b) => b.createdAt - a.createdAt));
      if (settingsSnap.exists()) {
        const s = toSettings(settingsSnap.data());
        setSettings({
          authorName: s.authorName || DEMO_SETTINGS.authorName,
          subtitle: s.subtitle || DEMO_SETTINGS.subtitle,
          bio: s.bio || DEMO_SETTINGS.bio,
          portraitPath: s.portraitPath,
        });
      }
    } catch (e) {
      setLoginError("Не удалось прочитать данные: " + String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (signedIn && !isDemo) loadAll();
  }, [signedIn, loadAll]);

  const login = async () => {
    setLoginError("");
    if (isDemo) {
      // demo login — full UI on in-memory copies
      setSignedIn(true);
      return;
    }
    const fb = getFirebase();
    if (!fb) return;
    try {
      const { signInWithEmailAndPassword } = await import("firebase/auth");
      await signInWithEmailAndPassword(fb.auth, email, password);
    } catch (e) {
      const code = String(e);
      if (code.includes("auth/invalid-credential") || code.includes("auth/wrong-password") || code.includes("auth/user-not-found")) {
        setLoginError("Неверный email или пароль.");
      } else if (code.includes("auth/operation-not-allowed")) {
        setLoginError("В Firebase Console включите вход по email/паролю (Authentication → Sign-in method).");
      } else if (code.includes("auth/too-many-requests")) {
        setLoginError("Слишком много попыток. Подождите немного и попробуйте снова.");
      } else {
        setLoginError("Не удалось войти: " + code);
      }
    }
  };

  const logout = async () => {
    if (isDemo) {
      setSignedIn(false);
      return;
    }
    const fb = getFirebase();
    if (!fb) return;
    const { signOut } = await import("firebase/auth");
    await signOut(fb.auth);
  };

  /* ── CRUD ── */
  const upsertPoem = (list: Poem[], p: Poem) =>
    list.some((x) => x.id === p.id)
      ? list.map((x) => (x.id === p.id ? p : x))
      : [p, ...list];

  const upsertSong = (list: Song[], s: Song) =>
    list.some((x) => x.id === s.id)
      ? list.map((x) => (x.id === s.id ? s : x))
      : [s, ...list];

  const savePoem = async (p: Poem, isNew: boolean) => {
    setPoems((list) => upsertPoem(list, p));
    setEditingPoem(null);
    flash("Стих сохранён");
    if (isDemo) return;
    const fb = getFirebase()!;
    const { addDoc, collection, doc, updateDoc } = await import("firebase/firestore");
    if (isNew) await addDoc(collection(fb.db, "poems"), poemToData(p));
    else await updateDoc(doc(fb.db, "poems", p.id), poemToData(p));
    notifyRevalidate(p.slug);
  };

  const deletePoem = async (id: string) => {
    setPoems((list) => list.filter((p) => p.id !== id));
    setEditingPoem(null);
    flash("Стих удалён");
    if (isDemo) return;
    const fb = getFirebase()!;
    const { collection, deleteDoc, doc } = await import("firebase/firestore");
    await deleteDoc(doc(fb.db, "poems", id));
    notifyRevalidate();
  };

  const saveSong = async (s: Song, isNew: boolean) => {
    setSongs((list) => upsertSong(list, s));
    setEditingSong(null);
    flash("Песня сохранена");
    if (isDemo) return;
    const fb = getFirebase()!;
    const { addDoc, collection, doc, updateDoc } = await import("firebase/firestore");
    if (isNew) await addDoc(collection(fb.db, "songs"), songToData(s));
    else await updateDoc(doc(fb.db, "songs", s.id), songToData(s));
    notifyRevalidate(s.poemId);
  };

  const deleteSong = async (id: string) => {
    setSongs((list) => list.filter((s) => s.id !== id));
    setEditingSong(null);
    flash("Песня удалена");
    if (isDemo) return;
    const fb = getFirebase()!;
    const { collection, deleteDoc, doc } = await import("firebase/firestore");
    await deleteDoc(doc(fb.db, "songs", id));
    notifyRevalidate();
  };

  const saveSettings = async (s: Settings) => {
    setSettings(s);
    flash("Настройки сохранены");
    if (isDemo) return;
    const fb = getFirebase()!;
    const { doc, setDoc } = await import("firebase/firestore");
    await setDoc(doc(fb.db, "settings", "about"), settingsToData(s), { merge: true });
    notifyRevalidate();
  };

  /* ── render ── */
  if (!authChecked) {
    return <p className="py-20 text-center text-sm text-faded">Проверка входа…</p>;
  }

  if (!signedIn) {
    return (
      <div className="mx-auto max-w-sm py-16">
        <h1 className="text-center font-serif text-2xl text-ink dark:text-paper2">
          Панель управления
        </h1>
        <p className="mt-2 text-center text-xs text-faded">
          {isDemo
            ? "Демо-режим без Firebase: нажмите кнопку, чтобы посмотреть интерфейс."
            : "Войдите с email и паролем (администратор)."}
        </p>

        {isDemo ? (
          <div className="mt-8 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={login}
              className="w-full rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-paper hover:opacity-90 dark:text-paper2"
            >
              Войти в демо-режиме
            </button>
            <p className="text-center text-xs leading-relaxed text-faded">
              Изменения не сохраняются. Настройте Firebase по README, чтобы
              редактировать настоящие стихи и песни.
            </p>
          </div>
        ) : (
          <form
            className="mt-8 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              login();
            }}
          >
            <div>
              <label htmlFor="adm-email" className="mb-1 block text-xs font-bold uppercase tracking-wider text-faded">
                Email
              </label>
              <input
                id="adm-email"
                type="email"
                autoComplete="username"
                className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm outline-none focus:border-accent dark:border-hairline2 dark:bg-night dark:text-paper2"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="adm-pass" className="mb-1 block text-xs font-bold uppercase tracking-wider text-faded">
                Пароль
              </label>
              <input
                id="adm-pass"
                type="password"
                autoComplete="current-password"
                className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm outline-none focus:border-accent dark:border-hairline2 dark:bg-night dark:text-paper2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {loginError && (
              <p role="alert" className="text-sm font-semibold text-accent">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-paper hover:opacity-90 dark:text-paper2"
            >
              Войти
            </button>
          </form>
        )}
      </div>
    );
  }

  const tabBtn = (id: Tab, label: string, count: number) => (
    <button
      type="button"
      onClick={() => {
        setTab(id);
        setEditingPoem(null);
        setEditingSong(null);
      }}
      aria-current={tab === id}
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
        tab === id
          ? "bg-accent text-paper dark:text-paper2"
          : "text-graphite hover:bg-paper2 dark:text-graphite2 dark:hover:bg-night"
      }`}
    >
      {label} <span className="tabular-nums opacity-70">({count})</span>
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl text-ink dark:text-paper2">
          Панель управления
        </h1>
        <div className="flex items-center gap-3">
          {isDemo && (
            <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
              демо-режим: правки не сохраняются
            </span>
          )}
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-hairline px-4 py-1.5 text-sm font-semibold text-graphite hover:border-accent/50 dark:border-hairline2 dark:text-graphite2"
          >
            Выйти
          </button>
        </div>
      </div>

      {loading && <p className="mt-4 text-sm text-faded">Загрузка данных…</p>}
      {toast && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent"
        >
          {toast}
        </p>
      )}

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Разделы управления">
        {tabBtn("poems", "Стихи", poems.length)}
        {tabBtn("songs", "Песни", songs.length)}
        {tabBtn("settings", "О сайте", 0)}
      </nav>

      <div className="mt-6">
        {tab === "poems" && (
          <div>
            {editingPoem === null && (
              <div>
                <button
                  type="button"
                  onClick={() => setEditingPoem("new")}
                  className="mb-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-paper hover:opacity-90 dark:text-paper2"
                >
                  + Новый стих
                </button>
                <ul className="divide-y divide-hairline rounded-xl border border-hairline dark:divide-hairline2 dark:border-hairline2">
                  {poems.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setEditingPoem(p)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-paper2 dark:hover:bg-night"
                      >
                        <span className="flex-1 font-serif text-base text-ink dark:text-paper2">
                          {p.title}
                        </span>
                        <span className="text-xs text-faded">{p.year}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[0.65rem] font-bold ${
                            p.published
                              ? "bg-[#8a6d3b]/15 text-[#8a6d3b]"
                              : "bg-faded/20 text-faded"
                          }`}
                        >
                          {p.published ? "опубликован" : "черновик"}
                        </span>
                      </button>
                    </li>
                  ))}
                  {poems.length === 0 && (
                    <li className="px-4 py-6 text-center text-sm text-faded">
                      Пока нет ни одного стиха.
                    </li>
                  )}
                </ul>
              </div>
            )}
            {editingPoem !== null && (
              <PoemForm
                poem={editingPoem === "new" ? null : editingPoem}
                isNew={editingPoem === "new"}
                onSave={savePoem}
                onDelete={deletePoem}
                onCancel={() => setEditingPoem(null)}
              />
            )}
          </div>
        )}

        {tab === "songs" && (
          <div>
            {editingSong === null && (
              <div>
                <button
                  type="button"
                  onClick={() => setEditingSong("new")}
                  className="mb-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-paper hover:opacity-90 dark:text-paper2"
                >
                  + Новая песня
                </button>
                <ul className="divide-y divide-hairline rounded-xl border border-hairline dark:divide-hairline2 dark:border-hairline2">
                  {songs.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setEditingSong(s)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-paper2 dark:hover:bg-night"
                      >
                        <span className="flex-1 font-serif text-base text-ink dark:text-paper2">
                          {s.title}
                        </span>
                        {s.poemId && (
                          <span className="hidden text-xs text-faded sm:inline">
                            стих:{" "}
                            {poems.find((p) => p.id === s.poemId)?.title ?? "—"}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[0.65rem] font-bold ${
                            s.published
                              ? "bg-[#8a6d3b]/15 text-[#8a6d3b]"
                              : "bg-faded/20 text-faded"
                          }`}
                        >
                          {s.published ? "опубликована" : "черновик"}
                        </span>
                      </button>
                    </li>
                  ))}
                  {songs.length === 0 && (
                    <li className="px-4 py-6 text-center text-sm text-faded">
                      Пока нет ни одной песни.
                    </li>
                  )}
                </ul>
              </div>
            )}
            {editingSong !== null && (
              <SongForm
                song={editingSong === "new" ? null : editingSong}
                isNew={editingSong === "new"}
                poems={poems}
                canUpload={!isDemo}
                onSave={saveSong}
                onDelete={deleteSong}
                onCancel={() => setEditingSong(null)}
              />
            )}
          </div>
        )}

        {tab === "settings" && (
          <SettingsForm settings={settings} canUpload={!isDemo} onSave={saveSettings} />
        )}
      </div>
    </div>
  );
}
