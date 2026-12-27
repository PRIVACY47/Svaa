# The Svaa workspace: what each screen is for and how it is built

The app behind "Open Svaa". It keeps every promise made on the Features and Pricing pages, follows the founder's requirement documents, and shares the look of the site: space by night, porcelain by day, one light source (the thread), Instrument Serif for titles.

## Rules

- **Who it's for.** People who run several projects, often across several companies. Every example comes from that life.
- **The example workspace is the site's week.** Samira runs Openslot (raising a Series A), rebrands a hotel for a client (Meera) and launches Mossgate in Singapore (with Arjun). It lives in `src/lib/sample.ts`, with dates worked out from today so it never goes stale.
- **A work style changes the arrangement, never what you can use.** Everything it sets is listed in Settings, and can be changed there.
- **Never shame anyone.** No "overdue", "behind", "missed" or "failed". A quiet project can be parked, and that is a good outcome.
- **Nothing pretends.** If something can't be done without a server (sending an email, editing together), the screen says so in one plain line and offers what does work.

## How the work is stored

Everything on a canvas is a card: note, idea, decision, question, step, list, link, file or picture. A step is a card too, so canvas, mind map, steps and document really are the same things seen four ways. A project has phases, and each phase has its own canvas (cards, lines and pen strokes). Times are saved as real moments and shown as "Yesterday" or "9 Dec". It is all saved in the browser (`svaa.v2`, version 2).

## The parts that think

They run on the device. There is no language model yet: answers and suggestions are built from the person's own words, and always show where they came from. `ask()` in `src/lib/ask.ts` is the one place to put a model behind later.

- `sort.ts` suggests the project a thought or a call belongs to, and picks the decisions, next steps, ideas and open questions out of a call.
- `ask.ts` answers questions about one project or all of them, as claims with sources. Lines on the canvas carry meaning: "Why did we choose this?" follows the lines from the decision.
- `plan.ts` turns a messy brief into phases, using the person's own sentences as first steps.
- `share.ts` packs a project into its own link, with a password if wanted, so a view-only link works without a server.

## Screens

| Screen | The one job |
|---|---|
| Home | Come back and know where to begin. Five arrangements, one for each work style. |
| The bar (bottom, every screen) | Catch a thought, ask a question or start recording, without choosing where it goes. |
| Notetaker | Record, read what was said beside what was kept, and put each note in its project. |
| Ideas | Loose pieces waiting for a home, with a suggestion for each. |
| Projects | Every project with its phase, its next step and who it is waiting on. |
| Project | Canvas, mind map, steps, document and files, with Svaa AI beside them. |
| Ask | One question across everything. |
| People | Who is in what, what you owe each other, and what they last said. |
| Setup and Settings | Ten questions, what they set, and how to change it. |
| Shared link | A project someone can read, and copy if you allow it. |

## Files and old work

- Attached files are kept in this browser (IndexedDB, up to 50 MB each). When the app starts, files no project mentions any more are cleared.
- Work saved by the version before this one can't be opened here. It is set aside untouched under `svaa.v1.copy` in the browser's storage, and the example opens instead.

## Checks

- `npm test` covers sorting, answers and cutting speech into pieces.
- `npm run test:e2e` walks through the app in Edge: `shell` (every screen, both themes, accessibility and 320px), `workspace`, `canvas`, `notes`, `notes-offline`, `theme` and `landing`.
- The speech model is replaced by a stand-in there, except in `notes-offline`.
