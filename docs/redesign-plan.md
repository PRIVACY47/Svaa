# Svaa redesign plan

> This is the plan for the first rebuild, kept for reference. The workspace was built again in December 2026: see [workspace.md](workspace.md) for how it works now.

Branch: `redesign/classic-futuristic` (from `draft`, commit `8548be6`). Nothing is committed or pushed.

**Status: all stages built. Lighthouse targets met on the landing page, Home and canvas. Screen reader and real device checks remain.**

Goal: a classic, sharp, futuristic redesign with rich animation and strong accessibility, keeping the product idea: "Start messy. Keep the thread. Return with clarity."

---

## 1. Decisions needed

| # | Question | Recommendation |
|---|---|---|
| 1 | Some older screens still exist but have little or no way in (section 3). Keep them? | Keep Projects, Library, People and handoff, search and quick capture, and give each a visible entry point. Fold Steps into Checklist. Drop Overview, Activity, Notifications and the separate Svaa AI page (the Ask AI drawer covers it). |
| 2 | A refresh currently resets all work. Save it? | Yes, in browser storage, with a "Reset demo" button. "Where you left off" and undo mean little without it. |
| 3 | The new build will no longer open by double-clicking `index.html`. Acceptable? | Yes. Run it with `npm run dev`, and build static files for hosting. |

---

## 2. What exists today

Plain HTML, CSS and JavaScript, with no build step, backend or tests. Pages are built as HTML strings. Later scripts reassign earlier functions (`shell`, `home`, `thoughts`, `render`, `modalContent`, `drawerContent`, `projectPage`, `canvasTab`, `projectCard`, `stylePage`). All data is sample data in memory. Only the work style and theme are stored.

## 3. Parity checklist

### Setup quiz (`#/setup`, the default route)
- [x] 10 questions, 4 answers each, progress bar, Back and Continue
- [x] Live dashboard preview after the first answer; "Standard home" before it
- [x] Result with up to two quoted answers, "Review my answers", "Open my dashboard"
- [x] "Skip to workspace"
- [x] Scoring, ported exactly:
  - Each answer gives its style 2 points
  - Question 7, answers A and D, give 1 point instead of 2
  - 1 bonus point: Q1 A to Lightning, Q4 A to Lightning, Q7 A to Visual, Q8 A to Branching
  - Any tie for first place goes to Reluctant Organizer

### Shell
- [x] Sidebar: Home, Ideas, Modes, Preferences; mobile menu; toasts
- [x] Breadcrumb
- [x] Ctrl/Cmd+K search (projects, ideas, Modes, People); Ctrl/Cmd+J capture; Escape closes

### Home, one layout per work style
- [x] Lightning: counts, next step, quick wins, projects in motion
- [x] Deep Diver: resume session sheet, session details, other projects
- [x] Branching: ideas grouped by project, ideas to place, open a linked card (card highlight arrives in stage 4)
- [x] Visual Mapper: filters (Active, In progress, Gathering context, Waiting, All), progress tiles, resume rail
- [x] Organizer: one project, one small step, "View guidance", other projects

### Modes (`#/style`) and Preferences (`#/settings`)
- [x] Pick a mode, preview it, open Home, retake the quiz
- [x] Light and dark, following the system until chosen
- [x] Reduce motion (becomes Full / Calm / Off)
- [x] Canvas grid toggle (now works)

### Ideas (`#/thoughts`)
- [x] Write and save; simulated voice note
- [x] Filters: Inbox, Linked, All
- [x] Add to canvas: choose project and phase, or create a new project
- [x] Open a linked idea and highlight its card (in the read-only preview until stage 4)

### New project
- [x] Name, notes and links, type (Automatic, Editorial, Product development, Brand & design, Campaign, Custom)
- [x] Attach or drop files, remove them, pick saved ideas
- [x] Generate and regenerate a plan from keyword templates
- [x] Edit, reorder, add and remove phases; distinct names required
- [x] Creates note, link, file, image and idea cards, plus a next-step card per phase

### Project workspace
- [x] Views: Canvas, Mind map, Checklist, Document; completion carries across all four
- [x] Phase strip; rename and add phases
- [x] Card types: note, idea, decision, checklist, link, file, image, brand study, phase plan
- [x] Add, edit and delete cards; tick list items; edit and add next steps
- [x] Tools: select, pan, sketch, undo stroke, connect, attach (picker or drop)
- [x] Zoom out, fit, zoom in; drag cards; image previews
- [x] Share dialog (simulated): view-only toggle, allow copy, copy link

### Ask AI (simulated)
- [x] Ask tab with three suggested prompts
- [x] Answers about files, decisions, next step, recap and card titles
- [x] Source links that open and highlight the item
- [x] Teammate catch-up; record a decision

### Older screens (decision 1)

| Screen | How it can be reached today |
|---|---|
| Projects list (cards, list, filters, search) | URL only |
| Svaa AI full page | URL only |
| People and handoff, invite | Search (Ctrl+K) |
| Project Library and file preview | Ask AI source links, or URL |
| Project Overview, Steps, Activity | URL, or tabs once on one of these screens |
| Notifications drawer | No button |

`suggestStages` and `personalHome` are never called and will not be ported.

## 4. Problems found, to fix in the rebuild

Observed in the running app or in the code:

- No skip link.
- Dialogs and the drawer do not trap focus or make the page behind them inert.
- Closing the drawer drops focus to the page body.
- Canvas cards cannot be moved with the keyboard.
- A lot of text is under 12px (18 of 36 visible text elements on the Aster canvas).
- The Canvas grid setting does nothing on the current canvas.
- The logo is very faint.
- The two switches in the Share dialog have no accessible name or switch role.

No horizontal page overflow at 320px on the six screens checked.

## 5. Design system

- **Type:** Fraunces for headings, Atkinson Hyperlegible Next for reading and controls, self-hosted as WOFF2. Body 16px, nothing under 12px.
- **Colour:** "Nebula" (violet, magenta, rose, coral) as semantic tokens in light and dark, with contrast tested in both.
- **Shape:** 1px rules, 2 to 6px radii, 12-column grid, 4px spacing scale.
- **Depth:** soft layered shadows and light; solid surfaces behind text.
- **Thread:** one reusable SVG component for the hero, transitions, progress, connections and loading.
- **Motion:** three levels. Full is choreography, Calm is short fades, Off is instant. The system reduced-motion setting starts the app in Off. Durations and easing are tokens.

## 6. Architecture

| Package | Used for |
|---|---|
| Vite, React, TypeScript | App foundation |
| Tailwind CSS | Tokens and styling |
| Motion | Page, layout and card transitions |
| GSAP with ScrollTrigger | Landing page scroll story only |
| @xyflow/react | Canvas |
| Radix UI | Dialogs, drawers, tabs, switches |
| Zustand | State and storage |
| Three.js | Landing hero only, lazy loaded |
| React Router (addition) | Routes; keeps today's `#/` links working |
| Vitest (addition) | Tests for scoring, plan templates and answers |
| Playwright, @axe-core/playwright | Flow and accessibility tests |

- Pure logic (scoring, plan templates, assistant answers) moves to typed modules first, with tests that match current behaviour.
- Sketching is an SVG layer inside the canvas, with no extra package.
- The old app moves to `legacy/` for side-by-side comparison and is removed after parity.
- GSAP is free to use under its own licence, which is not an open source licence. Check it fits your use.

## 7. Stages

Each stage ends with screenshots and waits for feedback.

| Stage | Work | Done when |
|---|---|---|
| 1. Foundation | Setup, tokens, thread, shell, motion setting, ported logic and data, accessible dialogs | Logic tests pass; shell passes axe in both themes |
| 2. Quiz, Home, Modes, Preferences | Quiz transitions and reveal; five Home layouts | All quiz and Home items checked off |
| 3. Ideas and new project | Capture, inbox, idea flight, files turning into stages | Create-project flow tested end to end |
| 4. Project workspace | Four views with card morphing, canvas tools, keyboard alternatives, Ask AI, older screens kept | Full parity checklist checked off |
| 5. Landing and polish | Scroll story, 3D hero, performance, README | Lighthouse 95+ accessibility and 90+ performance; no console errors |

New routes: `/` becomes the landing page and the quiz stays at `/setup`. Returning visitors get a "Continue where you left off" action.

## 8. Risks

- **Size:** this is a rebuild of every screen, not a restyle.
- **Motion and performance:** the 3D hero is the main threat to the Lighthouse target. If it misses, replace it with an SVG or CSS version.
- **Canvas accessibility:** keyboard move and connect need custom work, plus a list alternative.
- **Automated checks are limited:** axe does not replace a screen reader pass. Please do one before release, or ask for a checklist.

## 9. How this was reviewed

- All JavaScript was read. `theme.css` was read in full; the other stylesheets were only searched for breakpoints, motion, fonts and text sizes.
- Run locally: quiz, five Home modes, project creation, four views, Ask AI, search and capture shortcuts, dark theme, 320px width.
- Not tried: drawing, connecting, dragging, attaching files, share and catch-up dialogs, contrast, screen readers, Lighthouse.

## 10. Futuristic visual direction (added later)

Applied on top of the existing app, not as a rebuild.

- [x] Living background: drifting connected nodes, cursor light, ambient glows
- [x] Thread: draws on scroll, travelling light, interactive nodes
- [x] Magnetic buttons, 3D card tilt, selective glass
- [x] Cinematic landing page with a lazy-loaded Three.js scene and a still fallback
- [x] A visible pause-motion control
- [x] Spatial project workspace: glowing connections, contextual AI panel

## Free canvas (from user feedback)

- [x] Double-click to add and type; click card text to edit in place, no popup
- [x] Connect stays on until Esc; drop anywhere on a card to connect
- [x] Optional right-click, long-press and Shift+F10 menu
- [x] Icon tool rail on the right, with names on hover and focus
- [x] Solid canvas with nothing moving inside it (replaces the floating cards and travelling edge light)
- [x] AI optional: projects can start blank or with your own phases

Plain Three.js is used instead of React Three Fiber, to keep one dependency fewer.
