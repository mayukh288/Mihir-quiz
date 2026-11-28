# Mihir's Quiz Practice

A small Quizlet-style web app for building vocabulary/quiz sets and practising them.

The idea: a parent photographs a worksheet (for example a French vocabulary page),
the app uses AI to read the photos and turn them into term/definition cards, the
parent checks and fixes the cards, and the student practises.

The interface is in **French by default** — questions are phrased in French
(« Que signifie ce terme? », « Quel terme correspond à cette définition? »),
matching Mihir's school quizzes. A 🌐 toggle in the header switches the whole
interface between French and English; card content itself is never translated.

## Features

- **Practise (no login needed)**
  - 🃏 Flashcards — flip, shuffle, mark cards as known
  - ❓ Multiple choice — mixed directions (definition → term and term → definition), with a review list of missed cards at the end
  - ⌨️ Type the answer — accents and capitals don't have to be perfect
  - 🌐 **Translate button** on every question — shows the English translation of the term/definition being asked (handy for a parent following along). If a card has no translation saved yet, it's translated on demand with the AI key and saved into the set.
- **Admin (separate login, only for adding/editing)**
  - 📷 **From photos (AI)** — upload up to 6 photos of a worksheet; a vision model extracts the term/definition pairs, grouped by the page's section headings. You review and edit every card before saving.
  - 📋 **Paste text** — one `term - definition` pair per line; a line ending with `:` starts a new section. No AI needed.
  - ✏️ **Manual entry**, plus edit/delete for existing sets.
  - ✨ **French check (AI)** — in the card editor (and as its own button on each set): proofreads the French — spelling, accents, clear grammar slips — without rewriting the student's wording, highlights every card it corrected for your review, and fills in the English translations. Nothing is saved until you press Save.
- Sets are stored in a single JSON file (`data/sets.json`), so backups are trivial.
- Ships with one starter set: **Vocabulaire Religion** (Sciences humaines 8) — 42 cards in three sections (Judaïsme, Christianisme, Islam).

## Run it locally

```sh
npm install
ADMIN_PASSWORD='pick-a-password' OPENAI_API_KEY='sk-...' npm start
# open http://localhost:3000
```

## Configuration (environment variables)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port the app listens on |
| `ADMIN_USER` | `parent` | Admin username |
| `ADMIN_PASSWORD` | `changeme` | Admin password — **change this** |
| `OPENAI_API_KEY` | _(empty)_ | Enables the photo-parsing feature. Without it, paste/manual entry still work |
| `AI_MODEL` | `gpt-4o` | Vision model used for photo parsing |
| `DATA_DIR` | `./data` | Where `sets.json` lives |

See `.env.example`.

## Run it on a NAS (Docker)

```sh
docker compose up -d --build
```

Edit `docker-compose.yml` first to set `ADMIN_PASSWORD` and `OPENAI_API_KEY`.
Quiz data persists in the `quiz-data` volume. On TrueNAS, the same image can be
installed as a custom app with `/app/data` mounted to a dataset.

## How photo parsing works

Photos are sent from the server (never the browser) to the OpenAI vision API with
a prompt that asks for the term/definition pairs exactly as written, in the
original language, grouped by section heading. Nothing is saved until the admin
reviews the extracted cards and presses **Save set**.

## GitHub Pages edition (no server)

The `docs/` folder is a fully static version of the same app that GitHub Pages
can host for free — that's the version with a public web endpoint.

How it differs from the server version:

- Quiz sets are stored in the browser's local storage on each device (the
  starter set loads automatically on first visit). Use the admin panel's
  Export/Import buttons to back sets up or move them between devices.
- The admin login is a passcode you set on each device — it keeps the editing
  side separate from practice, but it is a device lock, not server security.
- Photo parsing calls the OpenAI API directly from the browser, using an API
  key you paste into the admin panel once per device. The key is stored only
  in that browser and never appears in this repository.

To publish it:

1. Create the repository on GitHub (it must be **Public** for free GitHub
   Pages) and push this code.
2. In the repo: **Settings → Pages → Build and deployment → Deploy from a
   branch**, choose branch `main` and folder `/docs`, then Save.
3. After a minute the app is live at `https://<username>.github.io/<repo>/`.

## Notes

- This is a home/family app: a single shared admin login, no user accounts,
  no tracking. Don't expose it to the public internet without putting a real
  reverse proxy / auth in front of it.
- The admin session lasts 7 days in the browser.
