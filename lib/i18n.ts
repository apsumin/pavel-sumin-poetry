export type Lang = "ru" | "en";

type Dict = Record<string, string>;

const ru: Dict = {
  "nav.poems": "Стихи",
  "nav.songs": "Песни",
  "nav.about": "Об авторе",
  "nav.voice": "Голосом",
  "nav.voiceFull": "Версия для незрячих",

  "skip.toContent": "Перейти к содержанию",

  "home.kicker": "Архив стихов и песен",
  "home.cta": "Послушать все песни",
  "home.voiceHint": "Для незрячих слушателей — управление голосом",
  "home.recent": "Новые стихи",
  "home.allPoems": "Все стихи",
  "home.stats": "{poems} стихов · {songs} песен",

  "category.all": "Все",
  "category.philosophy": "Философия",
  "category.love": "Любовь",
  "category.daughters": "Дочерям",
  "category.sons": "Сыновьям",
  "category.humor": "Юмор",
  "category.other": "Другое",
  "poems.filterLabel": "Темы",

  "poem.back": "Все стихи",
  "poem.hasSong": "Песня на этот стих",
  "poem.noSongYet": "Песни пока нет",
  "poem.recipe": "Как создана эта песня",
  "poem.recipe.style": "Стиль (Suno)",
  "poem.recipe.lyrics": "Текст с тегами Suno",
  "poem.recipe.copy": "Скопировать",
  "poem.recipe.copied": "Скопировано",
  "poem.recipe.note":
    "Рецепт сохранён в том виде, в каком он был задан в Suno. Скопируйте стиль и текст — и создайте свою версию этой песни.",

  "songs.title": "Песни",
  "songs.playAll": "Слушать всё",
  "songs.basedOn": "по стихам",
  "songs.download": "Скачать",
  "songs.podcastHint": "Подписка как на подкаст:",
  "songs.rss": "RSS-лента",
  "songs.empty": "Песен пока нет — они появятся здесь.",

  "player.play": "Слушать",
  "player.pause": "Пауза",
  "player.progress": "Позиция воспроизведения",

  "about.title": "Об авторе",
  "about.readPoems": "Читать стихи",

  "footer.tagline": "Семейный архив · сделано с любовью",
  "footer.voice": "Голосовая версия сайта",

  "demo.banner":
    "Демонстрационный режим: показаны образцы стихов и песен. Настройте Firebase (см. README) и добавьте настоящие стихи через панель управления.",

  "notFound.title": "Страница не найдена",
  "notFound.back": "На главную",

  "common.more": "далее",
};

const en: Dict = {
  "nav.poems": "Poems",
  "nav.songs": "Songs",
  "nav.about": "About the author",
  "nav.voice": "By voice",
  "nav.voiceFull": "Voice-first version for blind listeners",

  "skip.toContent": "Skip to content",

  "home.kicker": "An archive of poems and songs",
  "home.cta": "Listen to all songs",
  "home.voiceHint": "For blind listeners — controlled by voice",
  "home.recent": "Recent poems",
  "home.allPoems": "All poems",
  "home.stats": "{poems} poems · {songs} songs",

  "category.all": "All",
  "category.philosophy": "Philosophy",
  "category.love": "Love",
  "category.daughters": "For daughters",
  "category.sons": "For sons",
  "category.humor": "Humour",
  "category.other": "Other",
  "poems.filterLabel": "Themes",

  "poem.back": "All poems",
  "poem.hasSong": "A song to this poem",
  "poem.noSongYet": "No song yet",
  "poem.recipe": "How this song was made",
  "poem.recipe.style": "Style (Suno)",
  "poem.recipe.lyrics": "Lyrics with Suno tags",
  "poem.recipe.copy": "Copy",
  "poem.recipe.copied": "Copied",
  "poem.recipe.note":
    "This recipe is preserved exactly as it was given to Suno. Copy the style and the lyrics and create your own version of the song.",

  "songs.title": "Songs",
  "songs.playAll": "Play all",
  "songs.basedOn": "to the poem",
  "songs.download": "Download",
  "songs.podcastHint": "Subscribe as a podcast:",
  "songs.rss": "RSS feed",
  "songs.empty": "No songs yet — they will appear here.",

  "player.play": "Listen",
  "player.pause": "Pause",
  "player.progress": "Playback position",

  "about.title": "About the author",
  "about.readPoems": "Read the poems",

  "footer.tagline": "A family archive · made with love",
  "footer.voice": "Voice version of this site",

  "demo.banner":
    "Demo mode: sample poems and songs are shown. Set up Firebase (see README) and add the real poems through the admin panel.",

  "notFound.title": "Page not found",
  "notFound.back": "Home",

  "common.more": "more",
};

export const DICTS: Record<Lang, Dict> = { ru, en };

export type TKey = keyof typeof ru;

export function translate(
  lang: Lang,
  key: TKey,
  params?: Record<string, string | number>
): string {
  let s = DICTS[lang][key] ?? DICTS.ru[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      s = s.replace(`{${k}}`, String(v));
    }
  }
  return s;
}

export function categoryLabel(lang: Lang, category: string): string {
  const key = `category.${category}` as TKey;
  return translate(lang, key);
}
