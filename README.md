# Svaa

A workspace for non-linear work. Start messy. Keep the thread.

The site is live at https://privacy47.github.io/Svaa/. [What works today](docs/handoff.md), [how the workspace is built](docs/workspace.md) and [how the public site tells its story](docs/landing-story.md) each have their own page.

- Work is saved in the browser you use. There are no accounts yet. **Settings** can save a copy and open it elsewhere.
- Svaa AI finds and quotes your own work. It isn't a language model yet.
- The Notetaker turns speech into text on your device, with a Whisper model downloaded from Hugging Face on first use.

The original demo is in [legacy](legacy); open `legacy/index.html` to use it.

## Run it

Needs Node 20.19 or newer.

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static files in dist/
npm run build:site # the same, in dist-site/, ready to publish
```

## Check it

```sh
npm test           # sorting, answers and cutting speech into pieces
npm run test:e2e   # flows and axe checks, using the installed Microsoft Edge

# Lighthouse (needs Chrome): build, then run `npm run preview -- --port 4173` in another terminal
node tests/lighthouse.mjs 3
```
