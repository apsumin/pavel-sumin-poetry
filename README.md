# Pavel Sumin — Poems & Songs

A web site that presents the poems of **Pavel Sumin** and the songs generated
from them with **Suno**, designed as a calm, dignified family archive.

Three experiences, one application:

| URL | Audience |
| --- | --- |
| `/` (home, `/poems`, `/songs`, `/about`) | Everyone — elegant visual reading and listening |
| `/audio` | Blind and visually impaired listeners — giant buttons, voice commands in Russian, text-to-speech |
| `/admin-x7k2` *(secret path, see below)* | The administrator (you) — add poems, publish songs with their full Suno recipe |

The interface is in Russian (the audience) with an EN toggle. Poems stay in
Russian. The design is deliberately quiet: paper-white background, ink-black
serif typography, one restrained burgundy accent, dark mode, adjustable text
size.

The site is a Next.js app served by **Firebase Hosting on your Google Cloud
project `pavel-sumin-poetry`**, with Firestore as the content database,
Firebase Storage for audio files, and Firebase Auth protecting the admin
panel.

---

## 1. What is in this repository

```
app/                        pages: /, /poems, /poems/[slug], /songs, /about,
                            /audio (voice mode), /admin (hidden, served only
                            through the secret path), /rss.xml (podcast),
                            robots.txt, sitemap.xml
components/                 audio player, Suno recipe card, voice console,
                            admin panel (login, poem/song/settings forms)
lib/                        data layer (Firestore + demo fallback), i18n,
                            voice-command parser, types, helpers
scripts/import-data.mjs     bulk import of poems + audio (firebase-admin)
scripts/set-admin-claim.mjs marks your login as site administrator
content/import.example.json example manifest for the import script
firestore.rules             security rules (public reads of published content)
storage.rules               audio/images: public read, admin-only writes
firebase.json, .firebaserc Firebase deploy configuration (project pavel-sumin-poetry)
.github/workflows/deploy.yml optional auto-deploy on push to main
```

**Demo mode.** Without Firebase configuration the site runs on three sample
poems and two sample songs so you can see and test the design before any
setup. A small banner explains this. All demo content is a placeholder —
replace it through the admin panel or the import script.

**Note on audio files:** Suno exports `.m4a` (sometimes named `.mp4a` — same
MPEG-4 audio, browsers play both; the import script normalises the name).

---

## 2. Run locally (2 minutes)

```bash
npm install
npm run dev
# open http://localhost:3000
```

The admin panel in demo mode: open `http://localhost:3000/admin-x7k2` and
press **«Войти в демо-режиме»** — you will see the full admin interface
operating on in-memory copies (edits are not stored).

---

## 3. Put the project on GitHub

From the project folder:

```bash
git add .
git commit -m "Switch to GCP project pavel-sumin-poetry"
git push
```

(The initial upload `git init … git push -u origin main` is already done.)
Recommended repository name: `pavel-sumin-poetry`. A **private** repository is
recommended (family content); public also works — the configuration values in
`.env` are public identifiers, not secrets. `service-account.json` (used only
for the import scripts) is gitignored — never commit it.

---

## 4. Deploy to Google Cloud (Firebase)

Firebase runs **inside your existing GCP project `pavel-sumin-poetry`**.
Expected real-world cost: **$0–1 per month** (free daily quotas cover
thousands of visits; audio storage of ~100 MB costs fractions of a cent).

> **You created `pavel-sumin-poetry` in the Google Cloud Console and it is
> not visible in the Firebase Console? That is normal.** The Firebase Console
> only lists projects that already have Firebase added to them — a plain GCP
> project does not appear there automatically. Fix it once (Step 2 below):
> <https://console.firebase.google.com> → **Add project** → `pavel-sumin-poetry`
> appears in the list of *existing* Google Cloud projects → select it →
> **Continue**. No second project is created; Firebase is simply enabled
> inside your existing project, on the same billing account.

### Step 1 — Find your exact Project ID (do this first)

The **project name** (`pavel-sumin-poetry`) and the **project ID** are not
the same thing. If the plain ID was already taken globally, Google appended a
suffix — e.g. `pavel-sumin-poetry-428901`. Everything below (`.firebaserc`,
`.env`, your `web.app` URL, the Storage bucket) uses the **ID**.

Find yours — any one of these:

- Google Cloud Console (<https://console.cloud.google.com>) → project picker
  at the top → the ID is the second line, under the project name;
- Firebase Console (after Step 2) → Project settings (⚙) → General →
  *Project ID*;
- or `gcloud projects list` if you have the gcloud CLI.

**If your ID is exactly `pavel-sumin-poetry`** — nothing to change, the
repository is already configured. **If it has a suffix**, fix two files and
one value:

```bash
# .firebaserc — replace "pavel-sumin-poetry" with your full ID
# .env        — same ID in PROJECT_ID, AUTH_DOMAIN, STORAGE_BUCKET
firebase use <your-full-project-id>   # alternative to editing .firebaserc
```

### Step 2 — Add Firebase to the GCP project (+ billing, + Blaze)

1. Go to <https://console.firebase.google.com> — signed in with the **same
   Google account** that owns the project (check the avatar, top right).
2. Click **Add project** → select **`pavel-sumin-poetry`** from the list of
   your existing Google Cloud projects → **Continue** → Google Analytics is
   optional (you can disable it) → **Create project / Continue**.
3. **Billing.** The project must be linked to your billing account
   `018FF8-E01243-2DEE4A` (linked automatically if you chose it when creating
   the project; otherwise Google Cloud Console → **Billing** → *Link billing
   account* → select it).
4. You will be asked to upgrade to the **Blaze (pay-as-you-go) plan** —
   required since October 2024 for Cloud Storage. It keeps the same free
   daily quotas; you only pay beyond them, which this site will not.

### Step 3 — Create Firestore, Storage, Authentication

In the Firebase console for `pavel-sumin-poetry`:

1. **Build → Firestore Database** → Create database → Production mode →
   region `europe-west` (closest to the audience).
2. **Build → Storage** → Get started → same region. This creates the bucket
   (for projects created after October 2024 it is named
   `pavel-sumin-poetry.firebasestorage.app`; the console shows the exact name
   — use that value in `.env`).
3. **Build → Authentication** → Get started → enable sign-in provider
   **Email/Password**. Then **Users → Add user** → your email + a strong
   password (this is the admin login).

### Step 4 — Register a Web app and fill .env

1. **Project settings (⚙) → General → Your apps → Web (`</>`)** → register
   (name: *poetry site*). Copy the **config** values shown.
2. In the project folder:

   ```bash
   cp .env.example .env
   ```

   Fill `NEXT_PUBLIC_FIREBASE_API_KEY`,
   `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` and
   `NEXT_PUBLIC_FIREBASE_APP_ID`; verify the three pre-filled lines — they
   already say `pavel-sumin-poetry` (adjust if your Project ID has a suffix,
   and match the exact bucket name from the config snippet).
                                             
   Optionally set `ADMIN_SECRET_PATH` — the secret admin URL segment (default
   `admin-x7k2`). **Set it before the first deploy and keep it private.**

### Step 5 — Install the Firebase CLI and deploy the security rules

```bash
npm install -g firebase-tools@latest
firebase login            # opens a browser, log in with the Google account
firebase deploy --only firestore:rules,firestore.indexes,storage
```

The project is pre-selected (`.firebaserc` → `pavel-sumin-poetry`). If the
CLI cannot find it or your ID has a suffix, run `firebase use --add` and
pick the project from the list — do **not** create a new one.

### Step 6 — Make your login the administrator

1. **Project settings → Service accounts → Generate new private key** → save
   the file as `service-account.json` **in the project root** (gitignored).
2. In the project folder:

   ```bash
   node scripts/set-admin-claim.mjs your@email.com
   ```

3. Delete `service-account.json` afterwards (or keep it only for the import
   script — never commit it).

This sets the `admin: true` claim that the Firestore and Storage rules check.

### Step 7 — Deploy the site

```bash
firebase deploy
```

The first deploy builds the Next.js app and creates a Cloud Run service in
`europe-west1` behind Firebase Hosting (this is the officially supported
Next.js deployment on Firebase). If the CLI asks to enable APIs
(Cloud Run / Cloud Build / Artifact Registry), agree — or run
`gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com`.

When finished the CLI prints your live URL:

- `https://pavel-sumin-poetry.web.app` (and `…firebaseapp.com`) — your site,
  served over Google's CDN with automatic SSL. *(If your Project ID has a
  suffix, the URL uses the full ID, e.g.
  `https://pavel-sumin-poetry-428901.web.app`.)*

Every future content change (new poem, new song) happens **through the admin
panel — no redeploy needed**. `firebase deploy` is only needed for code
changes. Data updates appear on the public pages within ~60 seconds
(cache revalidation).


https://pavel-sumin-poetry.web.app/admin-x7k2



git add . && git commit -m "Faster content refresh + backup tooling" && git push
firebase deploy


---

## 5. Using the admin panel (daily workflow)

Open **`https://pavel-sumin-poetry.web.app/admin-x7k2`** (or your
`ADMIN_SECRET_PATH`) and log in with the email/password from Step 3.

### Add a poem

Tab **Стихи → + Новый стих** → fill title, theme (Философия / Любовь /
Дочерям / Сыновьям / Юмор / Другое), dedication, year, text (stanzas
separated by an empty line) → **Сохранить**. It is live immediately.

### Publish a song (the Suno workflow)

Tab **Песни → + Новая песня**:

1. **Select the poem** this song is based on (needed for the helper below).
2. **Style**: pick a preset (романс, бардовская, классика, духовная,
   инструментал) and edit freely — the exact string is preserved verbatim.
3. **Lyrics**: press **«Вставить текст стиха с тегами»** — the poem text is
   wrapped into `[Verse]` / `[Chorus]` / `[Outro]` sections; adjust as you
   like.
4. **Copy** the style and the lyrics with the copy buttons → paste them into
   Suno (Custom mode: "Style of Music" and "Lyrics").
5. Generate the song in Suno, download the audio (`.m4a`/`.mp4a`).
6. **Upload the file** in the same form (goes to Firebase Storage; duration
   is detected automatically).
7. Save and publish. The song appears on the poem page, in the song list, in
   the podcast feed — together with its preserved Suno recipe.

### Change the About page and portrait

Tab **О сайте**: author name, subtitle, biography, and portrait photo
(upload or URL; without a photo a «ПС» monogram is shown).

### Change the secret admin path later

Change `ADMIN_SECRET_PATH` in `.env` → `firebase deploy`. The old URL stops
working.

---

## 6. Voice mode for visually impaired listeners (`/audio`)

Designed for an elderly blind listener on a phone:

- Three giant buttons: **Слушать все песни / Выбрать песню / Слушать стихи**.
- A big round microphone button enables Russian voice commands:
  *«все песни» · «играй <название>» · «читай <название>» · «список
  стихов» · «играй номер три» · «пауза» · «стоп» · «дальше» · «назад» ·
  «громче» · «тише» · «помощь»*. Titles are matched fuzzily, partial
  pronunciations work.
- Every action is confirmed aloud via text-to-speech; poems are read aloud
  in full.
- Keyboard-only control also works (Space = play/pause, arrows = next/prev,
  H = help) — important for deaf-blind users.
- The whole public site is screen-reader accessible (landmarks, ARIA labels,
  visible focus, contrast ≥ 4.5:1), so VoiceOver/TalkBack/NVDA users get a
  full experience on every page, not only in voice mode.

**Voice recognition browser support:** Chrome and Edge on desktop and Chrome
on Android — fully supported. Safari (iOS/macOS) supports the Web Speech API
with known limitations. In unsupported browsers the buttons and TTS reading
keep working — the microphone is simply disabled with an explanation.

---

## 7. Podcast feed

`https://pavel-sumin-poetry.web.app/rss.xml` is a podcast RSS feed of all
published songs. Subscribe to it in any podcast app (Apple Podcasts → add
show by URL, Pocket Casts, Podcast Addict…) — new songs appear automatically.

---

## 8. Bulk import of many poems and songs

For the initial 40+ poems (faster than the admin panel):

1. `cp content/import.example.json content/import.json` and fill it in:
   poems (title/category/text…), songs (title, `poemSlug`, audio file,
   Suno style, Suno lyrics), about.
2. Put the audio files into `content/audio/`.
3. Have `service-account.json` in the project root (Step 6.1).
4. Run:

   ```bash
   node scripts/import-data.mjs          # real import
   node scripts/import-data.mjs --dry    # dry run: prints what would happen
   ```

Poems are keyed by slug; re-running updates rather than duplicates.

---

## 9. Optional: auto-deploy from GitHub on every push

`.github/workflows/deploy.yml` deploys on push to `main` when configured:

1. `firebase login:ci` on your computer → copy the token.
2. In GitHub → repo → Settings → Secrets and variables → Actions, add
   secrets: `FIREBASE_TOKEN`, all six `NEXT_PUBLIC_FIREBASE_*` values,
   `ADMIN_SECRET_PATH`.
3. Push to `main` — the site redeploys automatically.
   (If your Project ID has a suffix, also update `--project` in
   `.github/workflows/deploy.yml`.)

---

## 10. Costs, quotas, budget alert

| Item | Free quota | This site's expected use |
| --- | --- | --- |
| Firebase Hosting | 10 GB storage, 360 MB/day transfer | ~1 MB per visit |
| Firestore reads | 50 000/day | ~10 per visit |
| Cloud Storage | 5 GB storage, 1 GB/day download | ~100 MB audio total |
| Cloud Run (SSR) | 2 M requests/mo, scales to zero | cold start ~1–2 s occasionally |

**Set a budget alert (recommended):** GCP Console → Billing
(`018FF8-E01243-2DEE4A`) → **Budgets & alerts → Create budget** → select the
`pavel-sumin-poetry` project → budget amount **$1** with an alert at 100 %
(and optionally $5 as a hard notification). The site should stay far below
these numbers.

---

## 11. Troubleshooting

| Symptom | Fix |
| --- | --- |
| **`pavel-sumin-poetry` is not visible in the Firebase Console** | Normal for a project created in the Google Cloud Console. Firebase Console → **Add project** → select it (see the note at the top of §4). Also check you are signed in with the same Google account |
| Deploy fails with a Storage / 403 permission error | The project must be on the **Blaze** plan (Step 2.4) and Storage created (Step 3.2) |
| `firebase deploy` asks about APIs | Enable Cloud Run / Cloud Build / Artifact Registry when prompted |
| CLI says the project in `.firebaserc` does not exist | Your Project ID has a suffix — run `firebase use --add` and pick the real one (Step 1) |
| Admin panel says wrong email/password | Authentication → Email/Password provider must be enabled and the user created (Step 3.3) |
| Admin panel shows demo banner after setup | `.env` values missing or dev server not restarted; re-run `npm run dev` / `firebase deploy` |
| Rules reject admin writes | Run `scripts/set-admin-claim.mjs your@email.com`, then log out and back in |
| First page load takes ~2 s | Cloud Run cold start — normal, disappears under any traffic; set `minInstances` in `firebase.json` if desired |
| Voice commands do nothing | Check microphone permission; use Chrome/Edge (see §6); say «помощь» |
| Audio does not play | The file must be a real audio file (`.m4a`/`.mp3`); check the URL in the song form |

---

## 12. Custom domain (optional)

Firebase Console → Hosting → Add custom domain → follow the DNS verification.
SSL is provisioned automatically. Domain cost (~$10–15/yr at a registrar)
is the only extra expense.

---

## Stack

Next.js 15 (App Router, TypeScript) · Tailwind CSS · Firebase (Firestore,
Storage, Auth, Hosting) · Web Speech API (SpeechRecognition +
speechSynthesis). No other backend; everything runs on your Google Cloud
project.
