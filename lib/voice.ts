/**
 * Russian voice-command parser for the voice-first mode (/audio).
 * Works on the transcript produced by the Web Speech API and matches it to
 * songs / poems with fuzzy title matching, so partial pronunciations work.
 */

export interface VoiceItem {
  id: string;
  title: string;
}

export interface VoiceContext {
  songs: VoiceItem[];
  poems: VoiceItem[];
}

export type Intent =
  | "playAll"
  | "listSongs"
  | "listPoems"
  | "playSong"
  | "readPoem"
  | "pause"
  | "resume"
  | "stop"
  | "next"
  | "prev"
  | "volumeUp"
  | "volumeDown"
  | "help"
  | "select"
  | "unknown";

export interface VoiceCommand {
  intent: Intent;
  songId?: string;
  poemId?: string;
  index?: number;
  raw: string;
}

const NUMBERS: Record<string, number> = {
  один: 1, одна: 1, первое: 1, первую: 1, первый: 1,
  два: 2, две: 2, второе: 2, второй: 2, вторую: 2,
  три: 3, третье: 3, третий: 3, третью: 3,
  четыре: 4, четвёртое: 4, четвертое: 4, четвёртый: 4, четвертый: 4,
  пять: 5, пятое: 5, пятый: 5, пятую: 5,
  шесть: 6, шестое: 6, шестой: 6,
  семь: 7, седьмое: 7, седьмой: 7,
  восемь: 8, восьмое: 8, восьмой: 8,
  девять: 9, девятое: 9, девятый: 9,
  десять: 10, десятое: 10, десятый: 10,
  одиннадцать: 11, двенадцать: 12, тринадцать: 13,
  четырнадцать: 14, пятнадцать: 15, шестнадцать: 16,
  семнадцать: 17, восемнадцать: 18, девятнадцать: 19, двадцать: 20,
};

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + cost
      );
    }
  }
  return d[m][n];
}

function similarity(a: string, b: string): number {
  if (!a && !b) return 1;
  const dist = levenshtein(a, b);
  const maxLen = Math.max(a.length, b.length) || 1;
  return 1 - dist / maxLen;
}

function tokenScore(remainder: string, title: string): number {
  const rt = remainder.split(" ").filter(Boolean);
  const tt = new Set(title.split(" ").filter(Boolean));
  if (!tt.size) return 0;
  let hits = 0;
  for (const w of rt) {
    if (tt.has(w)) {
      hits += 1;
      continue;
    }
    // tolerate word endings ("светом" ≈ "свет")
    for (const t of tt) {
      const stem = Math.min(w.length, t.length, 5);
      if (stem >= 3 && w.slice(0, stem) === t.slice(0, stem)) {
        hits += 0.8;
        break;
      }
    }
  }
  return hits / Math.max(rt.length, 1);
}

function bestMatch(remainder: string, items: VoiceItem[]): VoiceItem | null {
  let best: VoiceItem | null = null;
  let bestScore = 0;
  for (const item of items) {
    const nTitle = normalize(item.title);
    const s = Math.max(
      tokenScore(remainder, nTitle),
      similarity(remainder, nTitle) * 0.9
    );
    if (s > bestScore) {
      bestScore = s;
      best = item;
    }
  }
  return bestScore >= 0.34 ? best : null;
}

const PLAY_RE = /^(играй|играть|играет|включи|включить|запусти|поставь|пусти)\b/;
const READ_RE = /^(читай|читать|прочитай|прочитать|прочти|расскажи|прочитайте)\b/;

export function parseVoiceCommand(
  transcript: string,
  ctx: VoiceContext,
  lastList: VoiceItem[]
): VoiceCommand {
  const raw = transcript;
  const text = normalize(transcript)
    .replace(/^(пожалуйста|маш|сай|алло)\s+/, "")
    .replace(/(пожалуйста|прикажи)$/, "")
    .trim();

  // bare number → select from the last spoken list
  const numMatch = text.match(/(?:^|\s)(?:номер\s+)?(\d+)(?:\s+(?:песню|песня|стих|стихотворение|стихотворение))?$/);
  if (numMatch) {
    const n = parseInt(numMatch[1], 10);
    if (n >= 1 && n <= 99) {
      return { intent: "select", index: n, raw };
    }
  }
  const numWordMatch = text.match(/(?:^|\s)(?:номер\s+)?([а-я\s]+?)\s+(?:песню|песня|стих|стихотворение)$/);
  if (numWordMatch && NUMBERS[numWordMatch[1].trim()]) {
    return { intent: "select", index: NUMBERS[numWordMatch[1].trim()], raw };
  }

  if (/^(все песни|все песню|играть все|сначала|начни сначала|играй все)$/.test(text)) {
    return { intent: "playAll", raw };
  }
  if (/(список песен|какие песни|песни список|перечисли песни|какие есть песни)/.test(text)) {
    return { intent: "listSongs", raw };
  }
  if (/(список стихов|какие стихи|стихи список|перечисли стихи|какие есть стихи|список стихотворений)/.test(text)) {
    return { intent: "listPoems", raw };
  }
  if (/^(пауза|стоп на|подожди|приостанови)\b/.test(text)) {
    return { intent: "pause", raw };
  }
  if (/^(продолжи|дальше играй|играй дальше|вернись)\b/.test(text) && !/дальше|следующ/.test(text)) {
    return { intent: "resume", raw };
  }
  if (/^(стоп|останови всё|останови все|выключи)\b/.test(text)) {
    return { intent: "stop", raw };
  }
  if (/^(дальше|следующая|следущий|вперёд|вперед|дальше играй)/.test(text)) {
    return { intent: "next", raw };
  }
  if (/^(назад|предыдущая|предыдущую|вернись назад|обратно)/.test(text)) {
    return { intent: "prev", raw };
  }
  if (/^громче\b/.test(text)) {
    return { intent: "volumeUp", raw };
  }
  if (/^тише\b/.test(text)) {
    return { intent: "volumeDown", raw };
  }
  if (/^(помощь|команды|что ты умеешь|помоги|как пользоваться)/.test(text)) {
    return { intent: "help", raw };
  }

  // play a specific song
  if (PLAY_RE.test(text) || /^номер\s/.test(text)) {
    if (/^номер\s/.test(text)) {
      const rest = text.replace(/^номер\s+/, "");
      const n = parseInt(rest, 10);
      if (!isNaN(n)) return { intent: "select", index: n, raw };
    }
    const remainder = text.replace(PLAY_RE, "").replace(/\b(песню|песня|под названием|этот|эту|мне|спой)\b/g, "").trim();
    const song = bestMatch(remainder, ctx.songs);
    if (song) return { intent: "playSong", songId: song.id, raw };
    return { intent: "unknown", raw };
  }

  // read a specific poem
  if (READ_RE.test(text)) {
    const remainder = text.replace(READ_RE, "").replace(/(стих|стихи|стихотворение|мне|про|под названием|это)/g, "").trim();
    const poem = bestMatch(remainder, ctx.poems);
    if (poem) return { intent: "readPoem", poemId: poem.id, raw };
    return { intent: "unknown", raw };
  }

  // fallback: maybe just the title was said
  const asSong = bestMatch(text, ctx.songs);
  const asPoem = bestMatch(text, ctx.poems);
  if (asSong && asPoem) {
    const sSong = Math.max(tokenScore(text, normalize(asSong.title)), similarity(text, normalize(asSong.title)));
    const sPoem = Math.max(tokenScore(text, normalize(asPoem.title)), similarity(text, normalize(asPoem.title)));
    return sSong >= sPoem
      ? { intent: "playSong", songId: asSong.id, raw }
      : { intent: "readPoem", poemId: asPoem.id, raw };
  }
  if (asSong) return { intent: "playSong", songId: asSong.id, raw };
  if (asPoem) return { intent: "readPoem", poemId: asPoem.id, raw };

  return { intent: "unknown", raw };
}

export const HELP_TEXT =
  "Команды: все песни. Играй, и название песни. Читай, и название стиха. Список песен. Список стихов. Пауза. Стоп. Дальше. Назад. Громче. Тише. Помощь.";
