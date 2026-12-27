# Svaa: what is built

Svaa is a workspace for people who run several projects at once and don't think in straight lines. This page lists what works today. [workspace.md](workspace.md) says how the app is built, and [landing-story.md](landing-story.md) covers the public site.

## Look and feel

- **Style:** space by night, porcelain by day. Titles in Instrument Serif, everything else in Inter.
- **Signature:** threads that join a claim to its proof, a note to the words it came from, and one project to another.
- **Movement:** Full, Softer or None. It follows the device unless someone chooses.

## What works

**Setup.** A name, then ten questions, or skip them. The result shows what it will set and lets you change it. Start with an empty desk or the example.

**Home, arranged for each work style**

| Work style | What Home shows first |
|---|---|
| Lightning Starter | One step to start with, and two more to pick from |
| Deep Diver | The project you were in, with your note to yourself |
| Branching Thinker | Where your projects touch each other |
| Visual Mapper | Every canvas on one wall |
| Gentle Organizer | One small step, with everything else out of the way |

**The bar.** On every screen: catch a thought, ask a question, or start recording. Svaa suggests where a thought belongs.

**Notetaker.** Records a call or a room, turns speech into text on the device in about 100 languages, and carries on while you work elsewhere. Afterwards it picks out decisions, next steps, ideas and open questions beside the words they came from, and suggests a project for each. Calls can be renamed, corrected, downloaded and copied.

**Ideas.** Paper notes with labels. Drag one into a project, or take the suggestion. "Review my week" groups them, and "Bring in old notes" sorts a pasted page.

**Projects.** A list or a wall of canvases, for one company or all. A new project can start from a name alone, or from notes and files, which become phases with first steps. Quiet projects can be parked.

**Inside a project.** The same work as a canvas, mind map, steps, document and files. The canvas has cards, lines, a pen, undo, and full keyboard control. A focus view hides everything else.

**Svaa AI.** Answers from your projects, calls and files, and shows the source of every claim. Catches you up, finds what you're waiting for, and writes down a decision when you state one.

**Sharing and people.** A view-only link, with a password or a copy if you want. A page for each person: what they have, and what they're waiting for.

**Settings.** Everything a work style sets, light or dark, movement, larger text, stronger contrast, a saved copy of all your work, and starting again.

## What needs a server

These can't be finished in the browser alone. The app says so where it matters.

- **A language model for Svaa AI.** Today it finds and quotes; it doesn't write. `ask()` in `src/lib/ask.ts` is the one place to connect one.
- **Accounts and syncing.** Work is saved in one browser. "Save a copy" moves it to another.
- **Working together live.** A shared link is a picture of the project at that moment. Roles are recorded but not enforced.
- **Email, invitations and payments.**

## Still to do

- Try the Notetaker on real calls in several languages, and with a screen reader and real phones.
