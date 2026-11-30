# Svaa

A workspace for non-linear work. Start messy. Keep the thread.

The app is being rebuilt in stages; see [the plan](docs/redesign-plan.md). All planned screens are built. In place: the app shell, themes and motion levels, search, quick capture, saved work, the work style quiz, the five Home layouts, Modes, Preferences, Ideas, new project, the project workspace (Canvas, Mind map, Checklist, Document), Ask AI, sharing, Library, Projects, People and the landing page. Screens load on demand to keep first visits fast. The original demo is in [legacy](legacy); open `legacy/index.html` to use it.

AI, voice notes on Ideas, and sharing are simulated. The Notetaker is real: it transcribes in the browser with a Whisper model downloaded from Hugging Face on first use. Work is saved in this browser; use **Preferences → Reset demo** to restore the samples.

## Run it

Needs Node 20.19 or newer.

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static files in dist/
```

## Check it

```sh
npm test           # logic compared with the original app
npm run test:e2e   # flows and axe checks, using the installed Microsoft Edge

# Lighthouse (needs Chrome): build, then run `npm run preview -- --port 4173` in another terminal
node tests/lighthouse.mjs 3
```
