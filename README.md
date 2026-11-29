# Svaa

A workspace for non-linear work. Start messy. Keep the thread.

The app is being rebuilt in stages; see [the plan](docs/redesign-plan.md). All planned screens are built. In place: the app shell, themes and motion levels, search, quick capture, saved work, the work style quiz, the five Home layouts, Modes, Preferences, Ideas, new project, the project workspace (Canvas, Mind map, Checklist, Document), Ask AI, sharing, Library, Projects, People and the landing page. Performance work remains. The original demo is in [legacy](legacy); open `legacy/index.html` to use it.

AI, voice and sharing are simulated. Work is saved in this browser; use **Preferences → Reset demo** to restore the samples.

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
```
