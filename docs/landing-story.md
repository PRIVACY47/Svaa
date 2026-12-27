# The Svaa site: pages, story and look

The public site has five pages: Home, Features, Pricing, About and Blog. Each works in light and dark. It reads like a real product site: there is no demo wording, and the header offers **Log in** and **Get started**, or **Open Svaa** once someone has set up. The words come from the founder's own material in Svaa-drive and are not copied from svaa.app.

## The look

- **Space by night, porcelain by day.** Dark is deep space, near black. Light is a cool porcelain. The header switch moves between them, and the app follows the same choice.
- **One light source.** The thread, the Svaa mark, is the only thing that glows: an indigo-to-aqua gradient. Everything else is quiet: thin lines, frosted panels, plenty of space.
- **Type.** Instrument Serif for headlines, Inter for everything else.
- **The product.** Home and Features are drawn from the theme, so every picture is sharp, readable on a phone and right in light and dark. There are no screenshots on the site.
- **Motion that breathes, and stops when asked.** Fades and None in Preferences are respected. With None nothing moves and everything is shown at once.

## Home

Only the opening follows the scroll. After it the page scrolls like any other, and the visitor leads by choosing and clicking. Every example comes from one busy week, described below.

1. **The opening.** "Your thoughts don't move in straight lines. Your workspace shouldn't either." Nine pieces of a busy week float around the promise: an investor's question, an overdue invoice, a note from 1:17 AM. As you scroll, each one turns into a Svaa card and settles into its project, and every project shows its next step.
2. **You hang up. The notes are already in the right project.** Notetaker. Three recordings from one day (an investor call, a call with Meera, a voice note from a taxi), and each finds its own project. A row holds one line that was said, its sound settling into a thread, and the project with the note it became. Nothing else, so it is light to look at.
3. **You saved it somewhere. Svaa knows where.** Three questions someone running several projects really asks: why we chose something, what is missing, and what is holding a launch up. The answer is one large sentence of three claims. A thread runs from each claim to its source, and the source shows, highlighted, the words that prove it. Every source is needed, and every source lives inside Svaa (a call, a note, a message, an added file), never on the visitor's computer.
4. **The same work, shaped for your mind.** Five panels, each saying what that mind asks for. They open one after another by themselves, with a Pause button, and stop when someone chooses one. On a phone they sit in a row to swipe through.
5. **Shivangi.** A photo, and "I don't struggle with starting. I struggle with returning."
6. **Questions**, then the way in.

**Who it's for.** People who run several projects, often across several companies. Examples are always from that life, never hobbies, errands or beginner questions.

Every part follows the same week, so nothing has to be explained twice: a Series A round for your own company, a hotel rebrand for a client and a Singapore launch for a second company. It lives in `week.tsx`. The kinds of pieces come from the founder's own list of where things get lost: a message, a decision made in a call, a file saved somewhere, a voice note, open tabs, and a thought at 1:17 AM. Each part has its own file: `Gather.tsx`, `Talk.tsx`, `Ask.tsx`, `Minds.tsx` and `Founder.tsx`.

**One call is about one project, and several calls reach several projects.** Never one call that covers everything, and never only one call under a title about the right project.

**The app now does what the page shows.** After a call, Notetaker picks out decisions, next steps, ideas and open questions, and suggests the project each belongs to. Svaa AI answers from every project, call and file, with its sources. Both work by rules on the device, not with a language model, so they find and quote what was said but don't write anything new. See [workspace.md](workspace.md).

There is no separate section about coming back after three weeks. The app has "Catch me up" and shows where you left off on Home, but it doesn't notice how long you've been away, so the page doesn't claim it does.

With motion off nothing is pinned or moving: the opening is a finished picture, and the rest simply changes when you choose.

An earlier version, the night sky, is kept at `#/v2` to compare. To remove it, delete `HomeSky.tsx`, `Sky.tsx`, `Moments.tsx`, `Shaped()` in `Shaped.tsx`, their parts of `home.css`, and the route in `main.tsx`.

## Features

What Svaa does, one job at a time, with Notetaker first and biggest. It follows the same three projects as Home. The user rejected the earlier version, a thread running down the page with small boxes beside it, because it hid Notetaker and left a lot out.

1. **Notetaker.** One call, written up. On the left is what was said, on the right what you keep (a decision, a next step, an idea, an open question), and each note sits beside the words it came from. It plays once, when it comes into view. Six plain facts follow.
2. **Ideas.** Say it with Ctrl J, label it or don't, and place it later.
3. **Planning.** Loose pieces become suggested phases, each with a first step. One name is being edited, to show they can change.
4. **Canvas and views.** The same six things move between a canvas, a mind map, steps and a document.
5. **Svaa AI.** Four questions to press, each with its answer and its sources.
6. **Home and sharing**, side by side.
7. **The full list.** Every feature in eight plain groups. On a phone the groups fold, and the shorter lines above are left out because the list says them.

A row of names stays under the header to jump between parts. The page is `Features.tsx` and `features.css`. Only list what the app has. When a feature is added to the app, add it to the list.

## The way in, and the public build

The app is open. **Get started** and the Starter plan lead to setup, and someone who already has a workspace sees **Open Svaa**, which opens their Home. The link lives in one place, `appDoor` in `parts.tsx`.

Accounts and payments don't exist yet, so **Log in** and the two paid plans lead to `#/coming-soon`. That page says so and offers the free workspace.

`npm run build:site` builds the site and the app into `dist-site/`. Publishing means pushing that folder to the `gh-pages` branch.

## Pricing, About, Blog

- **Pricing.** Title, three plans, what changes on Pro, five questions, and the way in. There is no calculator and no sentence under the title: the user had both removed. Each plan has a drawn thread for its limit: three projects, no limit, or pay once. Monthly and yearly prices are both on the Pro card, so there is nothing to switch, and the founding price can be read against a year of Pro. "What changes when you move to Pro" lists only the six limits that differ, each with the reason it would matter, as Starter's value, a thread, and the Pro value. It fits a phone without sideways scrolling.
- **About.** It opens with "Every system we tried": a planner, a dashboard, a board, a sheet, a second brain, a diary, sticky notes and files, each stamped with why it was given up. On a wide screen with motion on, this plays as a scroll scene. On phones, tablets and with motion off, it is ordinary reading. Then comes Shivangi Shrivastava, the founder, with a photo, the Svaa mark running behind the card, and one week drawn as one line, what they believe, the journey so far and the name.
- **Blog.** Posts with topic filters.

## The example workspace

The app opens on the same week the site describes. Samira runs Openslot and Mossgate, and takes on client work.

- **Hotel rebrand** (client, The Alder): Meera chose the second design because it feels quieter.
- **Series A round** (Openslot): Priya wants churn by customer size before the next meeting.
- **Singapore launch** (Mossgate): Arjun can't print anything until the price is agreed.
- **Head of sales**, **Clinic summit talk** and **Museum membership** (parked) fill out the rest.

It lives in `src/lib/sample.ts`, and dates are counted from today so it never looks old.

## Screenshots of the app

The site no longer shows any. The old pictures are in `screenshots/site/`, which is not committed or published.

With the dev server running, `npm run shots:site` photographs the app in both themes on a desktop (1440 by 900) and a phone (390 by 844) and writes WebP files to `screenshots/site/`. Add a name to re-take only some of them, for example `npm run shots:site -- ask`. The clock is fixed to a Monday morning, so Home always says "Good morning".

## To confirm before launch

- The figures on Home and About: 100+ people in the alpha's first week, and about 90 seconds to set up.
- Shivangi's role reads "Founder and CEO".
- Shivangi should approve the blog posts, the quote on Home and the two photos (`shivangi-podcast.webp` on Home, `shivangi-event.webp` on About).
