// The example workspace: the same week the site tells. Samira runs Openslot (raising a Series A),
// rebrands a hotel for Meera, and launches Mossgate in Singapore with Arjun. Dates follow today.
import { dayKey, DAY } from './time';
import type { Call, Card, CardType, FileRow, Hue, Idea, Join, Kept, Moment, Person, Phase, Project, SpokenLine } from './types';

/** A moment some working days ago, so nothing in the story happens at the weekend. */
function back(days: number, hour = 9, minute = 0) {
  const d = new Date();
  for (let left = days; left > 0;) { d.setTime(d.getTime() - DAY); if (d.getDay() % 6) left--; }
  d.setHours(hour, minute, 0, 0);
  return Math.min(d.getTime(), Date.now() - 5 * 60_000);
}
function ahead(days: number) {
  const d = new Date();
  for (let left = days; left > 0;) { d.setTime(d.getTime() + DAY); if (d.getDay() % 6) left--; }
  return dayKey(d.getTime());
}

const card = (id: string, type: CardType, title: string, text: string, x: number, y: number, more: Partial<Card> = {}): Card => ({ id, type, title, text, x, y, ...more });
const phase = (id: string, name: string, cards: Card[], lines: Join[] = [], ink: number[][][] = []): Phase => ({ id, name, cards, lines, ink });
const subs = (...names: [string, boolean?][]) => names.map(([name, done = false], i) => ({ id: `s${i}`, name, done }));
const file = (id: string, name: string, size: string, by: string, at: number, about = ''): FileRow => ({ id, name, size, by, at, about });

/** The second design, as Meera saw it. Drawn here so the example needs no picture file. */
const design = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 260"><rect width="480" height="260" fill="#1f3a33"/><g fill="none" stroke="#d9cfae" stroke-width="2.2" stroke-linecap="round"><path d="M96 168C88 108 118 74 176 66c6 60-24 98-80 102z"/><path d="M96 168c18-34 40-62 70-86M112 140l-6-26M128 118l-4-24M118 132l26 0M136 110l24 0"/></g><text x="212" y="122" font-family="Georgia,serif" font-size="42" fill="#f3ecd6">The Alder</text><text x="214" y="156" font-family="Georgia,serif" font-style="italic" font-size="20" fill="#b9c8b4">Forty-two quiet rooms</text></svg>`)}`;

export const samplePeople = (): Person[] => [
  { id: 'meera', name: 'Meera Nair', role: 'Owner, The Alder' },
  { id: 'arjun', name: 'Arjun Rao', role: 'Partner in Singapore, Mossgate' },
  { id: 'priya', name: 'Priya Shah', role: 'Investor, Fernhill' },
  { id: 'daniel', name: 'Daniel Osei', role: 'Co-founder, Openslot' },
  { id: 'lena', name: 'Lena Fischer', role: 'Designer' },
  { id: 'ruth', name: 'Ruth Bell', role: 'Director, Harbour Museum' },
];

const project = (id: string, name: string, company: string, kind: string, hue: Hue, about: string, here: string, phases: Phase[], more: Partial<Project>): Project =>
  ({ id, name, company, kind, hue, about, here, phases, files: [], history: [], people: [], opened: back(1, 17), changed: back(1, 17), ...more });
const history = (...rows: [string, number][]): Moment[] => rows.map(([what, at]) => ({ what, at }));

export const sampleProjects = (): Project[] => [
  project('hotel-rebrand', 'Hotel rebrand', 'The Alder', 'Client', 'amber',
    'A new sign, website and print for The Alder, a 42-room hotel that guests return to for the quiet. It has to be ready before the season opens on 1 June.', 'design', [
      phase('research', 'Research', [
        card('h-want', 'note', 'What Meera wants', 'A look that feels like the building: calm, old and a little wild. Nothing that shouts.', 60, 60),
        card('h-said', 'note', 'What guests said', '“I slept eleven hours.”\n“The only place my phone stays in my bag.”', 360, 120),
        card('h-name', 'decision', 'Keep the name', 'Regulars already say The Alder. The new look carries the change.', 660, 60),
        card('h-ask', 'step', 'Ask past guests why they return', '214 answered.', 360, 330, { done: true }),
        card('h-walk', 'step', 'Walk the hotel with Meera', '', 60, 290, { done: true }),
      ], [['h-want', 'h-said'], ['h-said', 'h-name'], ['h-said', 'h-ask']]),
      phase('design', 'Design', [
        card('h-survey', 'file', 'guest-survey.pdf', '64% come back for the quiet, 21% for the location, 15% for the breakfast.', 60, 70),
        card('h-dates', 'note', 'Launch dates', 'Second design: ready 12 May.\nThe season opens 1 June.\nFirst design: ready 3 July.', 60, 300),
        card('h-second', 'decision', 'Going with the second design', 'Meera chose it because it feels quieter.', 380, 60, { from: { call: 'call-meera', line: 'm4' } }),
        card('h-look', 'image', 'The second design', 'Sign, menu and web page, version 4.', 380, 270, { preview: design }),
        card('h-send', 'step', 'Send Meera the final design', '', 700, 80, { by: ahead(2), subs: subs(['Export the sign, menu and web page', true], ['Write Meera a short note']), from: { call: 'call-meera', line: 'm8' } }),
        card('h-silence', 'idea', 'Sell the silence, not the rooms', 'The homepage could open with what you don’t hear.', 1020, 60),
        card('h-line', 'step', 'Write the first line of the homepage', '', 1020, 270),
        card('h-match', 'idea', 'Match the menus and door signs', 'The same pattern, only smaller.', 700, 330, { from: { call: 'call-meera', line: 'm11' } }),
        card('h-printer', 'question', 'When does the printer need the files?', 'Meera asked. Lena knows the printer.', 1020, 460, { from: { call: 'call-meera', line: 'm13' } }),
      ], [['h-survey', 'h-second'], ['h-dates', 'h-second'], ['h-second', 'h-look'], ['h-second', 'h-send'], ['h-silence', 'h-line'], ['h-look', 'h-match'], ['h-match', 'h-printer']]),
      phase('print', 'Print', [
        card('h-what', 'list', 'What needs printing', 'The main sign\nMenus\nDoor signs for 42 rooms\nKey sleeves', 60, 60),
        card('h-paper', 'note', 'Paper', 'Heavy and uncoated. Meera wants menus that feel like the old guest book.', 360, 60),
        card('h-deadline', 'step', 'Get the printer’s deadline', '', 660, 60, { who: 'lena', by: ahead(3) }),
        card('h-quotes', 'step', 'Get two prices for the door signs', '', 660, 230, { quick: true }),
      ], [['h-what', 'h-paper'], ['h-what', 'h-quotes']]),
      phase('opening', 'Opening', [
        card('h-switch', 'step', 'Switch the website over on a Tuesday', 'The quietest day for bookings.', 60, 60),
        card('h-regulars', 'step', 'Invite twelve regulars for the first weekend', '', 360, 60),
        card('h-phones', 'idea', 'A night with no phones', 'Guests leave them at the desk for one evening, to open the season.', 360, 250),
      ], [['h-regulars', 'h-phones']]),
    ], {
      people: [{ id: 'meera', can: 'view' }, { id: 'lena', can: 'edit' }],
      opened: back(1, 17, 40), changed: back(1, 17, 40),
      note: { text: 'I was on the first line of the homepage. “Sleep in silence” is close, but a bit sleepy.', at: back(1, 17, 40) },
      files: [file('hf1', 'guest-survey.pdf', '2.4 MB', 'Meera', back(9, 10), 'Why 214 guests come back'), file('hf2', 'second-design-v4.pdf', '8.1 MB', 'Lena', back(3, 16), 'Sign, menu and web page'), file('hf3', 'door-signs.xlsx', '38 KB', 'Meera', back(5, 12), 'Every room name and number')],
      history: history(['You left a note for next time', back(1, 17, 40)], ['You added 4 notes from the call with Meera', back(2, 11, 40)], ['Lena added second-design-v4.pdf', back(3, 16)], ['You decided to keep the name', back(8, 15)]),
    }),
  project('series-a', 'Series A round', 'Openslot', 'My company', 'indigo',
    'Raise four million dollars to take Openslot, our booking software, from 140 clinics to 500.', 'deck', [
      phase('story', 'Story', [
        card('a-why', 'note', 'Why now', 'One appointment in eleven is a no-show. Staff spend their mornings on the phone filling gaps. Openslot fills them by text.', 60, 60),
        card('a-four', 'decision', 'Raise four million dollars', 'Eighteen months to go from 140 clinics to 500.', 360, 60),
        card('a-page', 'step', 'Write the story on one page', '', 360, 240, { done: true }),
        card('a-test', 'step', 'Test it on two other founders', '', 660, 240, { done: true }),
      ], [['a-why', 'a-four'], ['a-four', 'a-page'], ['a-page', 'a-test']]),
      phase('deck', 'Deck', [
        card('a-churn', 'note', 'Investors will ask about churn', 'Priya asked first. We lose 1.8% of clinics a month, mostly those with one doctor.', 60, 70, { from: { call: 'call-priya', line: 'p2' } }),
        card('a-slide', 'step', 'Add the churn slide', 'Priya wants to see it by clinic size.', 380, 60, { by: ahead(1), subs: subs(['Ask Daniel for the numbers', true], ['Draw one simple chart']), from: { call: 'call-priya', line: 'p4' } }),
        card('a-size', 'step', 'Send churn by clinic size', '', 380, 330, { who: 'daniel', by: ahead(1) }),
        card('a-open', 'idea', 'Open with a customer’s story', 'The Leeds clinic: nine empty slots a week, now one.', 1020, 70),
        card('a-deck', 'file', 'deck-v9.pdf', 'The latest one. Slide 6 still stops at last quarter’s revenue.', 700, 60),
        card('a-six', 'step', 'Bring slide 6 up to date', '', 700, 280, { quick: true }),
        card('a-twelve', 'decision', 'Twelve slides, no appendix', 'Anything else goes in the data room.', 1020, 280),
        card('a-yes', 'question', 'What would Priya need to say yes?', '', 60, 320),
      ], [['a-churn', 'a-slide'], ['a-slide', 'a-size'], ['a-slide', 'a-deck'], ['a-deck', 'a-six'], ['a-deck', 'a-open'], ['a-deck', 'a-twelve'], ['a-churn', 'a-yes']]),
      phase('meetings', 'Meetings', [
        card('a-first', 'list', 'The first six meetings', 'Priya at Fernhill\nOur seed investors\nNorthbank\nTwo Rivers\nThe health fund in Berlin\nThe angel group in Leeds', 60, 60, { ticks: [0, 1] }),
        card('a-book', 'step', 'Book the next four meetings', '', 360, 60),
        card('a-intro', 'step', 'Ask our seed investors for introductions', '', 360, 230, { quick: true }),
        card('a-start', 'idea', 'Start with a clinic, not the market', 'Priya said it too.', 660, 60, { from: { call: 'call-priya', line: 'p6' } }),
      ], [['a-first', 'a-book'], ['a-book', 'a-intro']]),
      phase('close', 'Close', [
        card('a-lawyer', 'step', 'Choose a lawyer for the round', '', 60, 60),
        card('a-seat', 'question', 'Who takes the board seat?', 'Someone who has sold to clinics and hospitals. We don’t have that yet.', 360, 60, { from: { call: 'call-priya', line: 'p9' } }),
        card('a-check', 'link', 'How other founders prepared', 'https://www.ycombinator.com/library', 660, 60),
      ], [['a-lawyer', 'a-check']]),
    ], {
      people: [{ id: 'priya', can: 'view' }, { id: 'daniel', can: 'edit' }],
      opened: back(2, 16, 20), changed: back(2, 16, 20),
      files: [file('af1', 'deck-v9.pdf', '6.2 MB', 'You', back(4, 18), 'Twelve slides'), file('af2', 'clinics-by-month.xlsx', '210 KB', 'Daniel', back(6, 9), 'Every clinic since the start')],
      history: history(['You added 3 notes from the investor call', back(2, 16, 20)], ['You added deck-v9.pdf', back(4, 18)], ['Daniel added clinics-by-month.xlsx', back(6, 9)]),
    }),
  project('singapore-launch', 'Singapore launch', 'Mossgate', 'My company', 'aqua',
    'Open Mossgate’s refill service for hotels in Singapore, with Arjun as our partner there. It replaces the small plastic bottles in every bathroom.', 'partners', [
      phase('price', 'Price', [
        card('s-pay', 'note', 'What hotels pay today', 'About $1.90 a room each night on small bottles. A refill costs us $0.70.', 60, 60),
        card('s-room', 'idea', 'One price per room, per night', 'Hotels already plan their budgets this way.', 360, 60, { from: { call: 'call-arjun', line: 'r3' } }),
        card('s-agree', 'step', 'Agree the price with Arjun', 'Nothing can be printed before this.', 660, 60, { by: ahead(1), from: { call: 'call-arjun', line: 'r2' } }),
        card('s-pumps', 'question', 'Do we charge for the dispensers?', '', 360, 250),
      ], [['s-pay', 's-room'], ['s-room', 's-agree'], ['s-room', 's-pumps']]),
      phase('partners', 'Partners', [
        card('s-contract', 'file', 'partner-contract.pdf', 'Arjun has signed. You haven’t yet.', 60, 70),
        card('s-sign', 'step', 'Sign the partner contract', '', 380, 60, { quick: true, from: { call: 'call-arjun', line: 'r6' } }),
        card('s-does', 'note', 'What Arjun looks after', 'Deliveries, refills and the first call with each hotel. We look after the product and the bills.', 60, 290),
        card('s-sheet', 'step', 'Print the price sheet', 'Waiting for the price.', 700, 70, { who: 'arjun' }),
        card('s-stock', 'question', 'Who holds the stock after twenty hotels?', 'Arjun has room for two months.', 380, 290, { from: { call: 'call-arjun', line: 'r7' } }),
        card('s-rules', 'link', 'Hiring rules for Singapore', 'The ministry’s own page, instead of sixteen other tabs. https://www.mom.gov.sg', 700, 290),
      ], [['s-contract', 's-sign'], ['s-contract', 's-does'], ['s-sign', 's-sheet'], ['s-does', 's-stock']]),
      phase('customers', 'First customers', [
        card('s-ten', 'list', 'The first ten hotels', 'Harbour Lane\nThe Orchid House\nHotel Meridian East\nLittle Quay\nThe Banyan\nKeong Street Rooms\nThe Fig Tree\nSouth Pier Hotel\nPearl Hill Lodge\nThe Lantern', 60, 60, { ticks: [0, 1, 2, 3, 4, 5] }),
        card('s-near', 'note', 'Start with ten', 'Ten hotels we can visit in two days, not a hundred we can’t.', 360, 60),
        card('s-call', 'step', 'Call the last four hotels', '', 360, 250, { by: ahead(4) }),
      ], [['s-near', 's-ten'], ['s-ten', 's-call']]),
      phase('launch', 'Launch', [
        card('s-invite', 'step', 'Invite the first three hotels', '', 60, 60),
        card('s-photo', 'step', 'Photograph a finished bathroom', '', 360, 60, { who: 'arjun' }),
      ], [['s-invite', 's-photo']]),
    ], {
      people: [{ id: 'arjun', can: 'edit' }],
      opened: back(4, 12), changed: back(4, 12),
      files: [file('sf1', 'partner-contract.pdf', '340 KB', 'Arjun', back(4, 11), 'Signed by Arjun'), file('sf2', 'whiteboard.jpg', '3.1 MB', 'You', back(7, 15), 'The first ten customers')],
      history: history(['You added 4 notes from the call with Arjun', back(4, 12)], ['Arjun added partner-contract.pdf', back(4, 11)], ['You ticked six hotels', back(5, 16)]),
    }),
  project('head-of-sales', 'Head of sales', 'Openslot', 'My company', 'violet',
    'Hire the person who takes sales off my desk before the round closes.', 'shortlist', [
      phase('role', 'Role', [
        card('w-over', 'note', 'What they take over', 'Every first call with a clinic. I do eleven a week.', 60, 60),
        card('w-who', 'decision', 'Someone who has sold to clinics', 'Knowing the industry matters more than a big company name.', 360, 60),
        card('w-brief', 'step', 'Write the brief on one page', '', 660, 60, { done: true }),
      ], [['w-over', 'w-who'], ['w-who', 'w-brief']]),
      phase('shortlist', 'Shortlist', [
        card('w-five', 'list', 'Five people to meet', 'Ines, six years in practice software\nTom, built a team of eight\nJo, sold to dentists\nKarim, two start-ups\nBeth, from our biggest rival', 60, 60, { ticks: [0, 1] }),
        card('w-read', 'step', 'Read the last three CVs', '', 380, 60, { quick: true }),
        card('w-two', 'step', 'Send Daniel two names', '', 700, 60, { by: ahead(5) }),
        card('w-pay', 'question', 'What can we pay before the round closes?', '', 380, 230),
      ], [['w-five', 'w-read'], ['w-read', 'w-two'], ['w-read', 'w-pay']]),
      phase('interviews', 'Interviews', [
        card('w-ask', 'list', 'Ask everyone', 'Tell me about a clinic that said no\nHow would you open a first call?\nWhat would you stop me doing?', 60, 60),
        card('w-book', 'step', 'Book three interviews', '', 360, 60),
      ], [['w-ask', 'w-book']]),
      phase('offer', 'Offer', [card('w-options', 'step', 'Agree the share options with the lawyer', '', 60, 60)]),
    ], { people: [{ id: 'daniel', can: 'edit' }], opened: back(3, 10), changed: back(3, 10), history: history(['You moved Ines and Tom to the top', back(3, 10)], ['You wrote the brief', back(10, 14)]) }),
  project('clinic-summit-talk', 'Clinic summit talk', 'Speaking', 'Talk', 'rose',
    'Twenty minutes for 600 clinic managers on why patients don’t turn up, and what helps.', 'outline', [
      phase('idea', 'Idea', [
        card('t-one', 'note', 'The one thing to remember', 'People don’t forget the appointment. They forget why they booked it.', 60, 60),
        card('t-pick', 'step', 'Choose one idea, not five', '', 360, 60, { done: true }),
      ], [['t-one', 't-pick']]),
      phase('outline', 'Outline', [
        card('t-three', 'list', 'Three parts', 'The empty chair\nWhy reminders fail\nWhat the Leeds clinic did', 60, 60),
        card('t-hands', 'idea', 'Ask for a show of hands', '“Who has missed an appointment this year?” Most hands will go up.', 380, 60),
        card('t-first', 'step', 'Write the first two minutes', '', 380, 270),
        card('t-chair', 'question', 'Slides, or just the chair?', 'One empty chair on stage might be enough.', 700, 60),
      ], [['t-three', 't-hands'], ['t-hands', 't-first'], ['t-three', 't-chair']]),
      phase('rehearse', 'Rehearse', [card('t-loud', 'step', 'Say it out loud three times, with a timer', '', 60, 60)]),
      phase('stage', 'On stage', [card('t-day', 'list', 'On the day', 'Clicker\nWater\nThe chair', 60, 60)]),
    ], { opened: back(7, 20), changed: back(7, 20), history: history(['You wrote the three parts', back(7, 20)]) }),
  project('museum-membership', 'Museum membership', 'Harbour Museum', 'Client', 'moss',
    'A campaign to bring the Harbour Museum 2,000 new members. Parked until their board agrees the budget.', 'brief', [
      phase('brief', 'Brief', [
        card('u-ask', 'note', 'What they asked for', '2,000 new members by September. They have 3,400 today.', 60, 60),
        card('u-budget', 'question', 'What is the budget?', 'Ruth will know after the board meets.', 360, 60),
        card('u-line', 'step', 'Write the brief back to Ruth in one line', '', 360, 240),
      ], [['u-ask', 'u-budget'], ['u-ask', 'u-line']]),
      phase('concept', 'Concept', [card('u-gift', 'idea', 'A membership for grandparents', 'Half of today’s members joined with a grandchild.', 60, 60)]),
      phase('campaign', 'Campaign', []),
      phase('results', 'Results', []),
    ], { parked: true, people: [{ id: 'ruth', can: 'view' }], opened: back(12, 11), changed: back(12, 11), history: history(['You parked this project', back(12, 11)]) }),
];

/* ---------- Calls ---------- */
/** A believable sound for a call: louder where someone is speaking. */
function soundOf(lines: SpokenLine[], seconds: number, bars = 140) {
  return Array.from({ length: bars }, (_, i) => {
    const at = ((i + 0.5) / bars) * seconds;
    const near = Math.min(...lines.map((l) => Math.abs(l.at + 6 - at)));
    const sway = Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43));
    return Math.min(1, 0.16 + sway * 0.42 + (near < seconds / bars ? 0.34 : 0));
  });
}
const talk = (prefix: string, rows: [at: number, who: 'me' | 'others', text: string][]): SpokenLine[] => rows.map(([at, speaker, text], i) => ({ id: `${prefix}${i + 1}`, speaker, at, text }));
const call = (c: Omit<Call, 'sound' | 'language' | 'notes'> & { notes?: string }): Call => ({ language: 'en', notes: '', ...c, sound: soundOf(c.lines, c.seconds) });
const kept = (line: string, kind: Kept['kind'], title: string, project: string | null, cardId?: string): Kept => ({ id: `k-${line}`, line, kind, title, project, ...(cardId && { placed: { project, card: cardId } }) });

export const sampleCalls = (): Call[] => [
  call({
    id: 'call-taxi', title: 'Voice note from a taxi', at: back(1, 18, 10), seconds: 178, other: '', project: 'singapore-launch',
    lines: talk('v', [
      [3, 'me', 'Thinking out loud before I lose it.'],
      [14, 'me', 'Let’s open with hotels first. Gyms and offices can wait until the refills run smoothly.'],
      [57, 'me', 'I need to ask Arjun which hotels near the airport are changing supplier this year.'],
      [98, 'me', 'Maybe we could show how many small bottles one hotel stops throwing away.'],
      [141, 'me', 'Separate thought. I could write about running two companies at once, people keep asking me how.'],
    ]),
    kept: [
      kept('v2', 'decision', 'Open with hotels first', 'singapore-launch'),
      kept('v3', 'step', 'Ask Arjun which airport hotels are changing supplier', 'singapore-launch'),
      kept('v4', 'idea', 'Show how many small bottles one hotel saves', 'singapore-launch'),
      kept('v5', 'idea', 'Write about running two companies at once', null),
    ],
  }),
  call({
    id: 'call-priya', title: 'Investor call', at: back(2, 15, 30), seconds: 32 * 60, other: 'Priya', project: 'series-a', notes: 'Priya was warmer than last time. The yearly contracts landed well.',
    lines: talk('p', [
      [22, 'others', 'I’ve read the deck twice. I like the numbers.'],
      [242, 'others', 'Clinics pay yearly, which is good. What’s your churn?'],
      [251, 'me', '1.8 percent a month, and most of that is clinics with one doctor.'],
      [326, 'others', 'Show me churn by customer size. If the big ones stay, that is the story.'],
      [348, 'me', 'I’ll add that slide and send it to you this week.'],
      [700, 'others', 'Why does it open with the market? Start with a clinic.'],
      [715, 'me', 'I had the same thought at one in the morning.'],
      [1152, 'others', 'Who takes the board seat?'],
      [1170, 'me', 'Someone who has sold to hospitals. We don’t have that yet.'],
      [1806, 'others', 'Send me the slide and I’ll set up a call with my partners.'],
    ]),
    kept: [
      kept('p2', 'question', 'Investors will ask about churn', 'series-a', 'a-churn'),
      kept('p4', 'step', 'Add the churn slide', 'series-a', 'a-slide'),
      kept('p6', 'idea', 'Start with a clinic, not the market', 'series-a', 'a-start'),
      kept('p9', 'question', 'Who takes the board seat?', 'series-a', 'a-seat'),
    ],
  }),
  call({
    id: 'call-meera', title: 'Call with Meera', at: back(2, 11, 0), seconds: 24 * 60, other: 'Meera', project: 'hotel-rebrand', notes: 'Meera laughed at the old sign. Send the leaf drawing on its own, too.',
    lines: talk('m', [
      [12, 'me', 'Morning, Meera. Both designs are in front of you. Take your time.'],
      [62, 'others', 'The first one is lovely, but it looks like a city hotel. We are forty minutes from the nearest city.'],
      [128, 'me', 'So, which of the two feels right to you?'],
      [136, 'others', 'The second one. It feels quieter.'],
      [160, 'others', 'My father would have said the same, and he hated everything.'],
      [211, 'me', 'It’s also the one we can finish before the summer.'],
      [380, 'others', 'Good, because we open on the first of June whatever happens.'],
      [581, 'me', 'Great. I’ll send you the final design early next week.'],
      [738, 'others', 'What do guests see first, the sign or the website?'],
      [750, 'me', 'The website, nine times out of ten.'],
      [845, 'others', 'Could the menus and door signs match it too?'],
      [862, 'me', 'They could. The same pattern, only smaller.'],
      [1290, 'others', 'One more thing. When does the printer need the files?'],
      [1304, 'me', 'Lena knows the printer, so I’ll find out.'],
      [1390, 'others', 'Then we’re done. This is the first call this week I’ve enjoyed.'],
    ]),
    kept: [
      kept('m4', 'decision', 'Going with the second design', 'hotel-rebrand', 'h-second'),
      kept('m8', 'step', 'Send Meera the final design', 'hotel-rebrand', 'h-send'),
      kept('m11', 'idea', 'Match the menus and door signs', 'hotel-rebrand', 'h-match'),
      kept('m13', 'question', 'When does the printer need the files?', 'hotel-rebrand', 'h-printer'),
    ],
  }),
  call({
    id: 'call-arjun', title: 'Call with Arjun', at: back(4, 9, 30), seconds: 18 * 60, other: 'Arjun', project: 'singapore-launch',
    lines: talk('r', [
      [31, 'others', 'Six hotels have said yes to a visit. Four still need a call.'],
      [192, 'others', 'I can’t print anything until we agree the price.'],
      [220, 'me', 'What if it’s one price per room, per night? Hotels already plan that way.'],
      [365, 'others', 'Then give me the number this week and I’ll print it the next day.'],
      [570, 'others', 'I’ve signed the contract. Yours is still open.'],
      [577, 'me', 'I’ll sign it tonight.'],
      [830, 'others', 'Who holds the stock once we pass twenty hotels?'],
      [846, 'me', 'I don’t know yet. You have room for two months, so we have two months to work it out.'],
    ]),
    kept: [
      kept('r2', 'step', 'Agree the price with Arjun', 'singapore-launch', 's-agree'),
      kept('r3', 'idea', 'One price per room, per night', 'singapore-launch', 's-room'),
      kept('r6', 'step', 'Sign the partner contract', 'singapore-launch', 's-sign'),
      kept('r7', 'question', 'Who holds the stock after twenty hotels?', 'singapore-launch', 's-stock'),
    ],
  }),
];

export const sampleIdeas = (): Idea[] => [
  { id: 'i-room', text: 'Ask Meera if guests could book the quietest room by name.', tag: 'Client work', at: back(0, 8, 52), how: 'typed' },
  { id: 'i-stayed', text: 'Churn looks scary as a number. Drawn as the clinics that stayed, it looks like loyalty.', tag: 'Loose idea', at: back(1, 1, 17), how: 'spoken' },
  { id: 'i-post', text: 'Write about the week I stopped apologising for having six projects.', tag: 'Post', at: back(1, 13, 5), how: 'typed' },
  { id: 'i-menus', text: 'Arjun’s printer also does menus. Could they print the hotel’s?', tag: 'Tangent', at: back(4, 10, 2), how: 'typed' },
  { id: 'i-silence', text: 'Sell the silence, not the rooms. The homepage could open with what you don’t hear.', tag: 'Client work', at: back(3, 14, 35), how: 'spoken', home: { project: 'hotel-rebrand', card: 'h-silence' } },
  { id: 'i-open', text: 'Start the pitch with a customer. The Leeds clinic had nine empty slots a week, now it has one.', tag: 'Loose idea', at: back(3, 1, 17), how: 'typed', home: { project: 'series-a', card: 'a-open' } },
];
