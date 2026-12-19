/*
 * The blog. Every post is adapted from Shivangi's own LinkedIn drafts (June and July 2026):
 * shortened and edited for the page, with her facts and her point of view kept as they were.
 */

export type Block =
  | { p: string }
  | { h: string }
  | { list: string[] }
  | { quote: string }
  | { tip: string };

export type Post = {
  slug: string;
  title: string;
  dek: string;
  category: Category;
  date: string;
  blocks: Block[];
};

export const categories = ['Building Svaa', 'Non-linear work', 'Coming back to work', 'Guides'] as const;
export type Category = (typeof categories)[number];

export const author = { name: 'Shivangi Shrivastava', role: 'Founder and CEO', initials: 'SS' };

export const posts: Post[] = [
  {
    slug: 'client-strategy-in-four-steps',
    title: 'A client strategy system in four steps',
    dek: 'The real work of strategy isn’t writing a beautiful document. It’s holding enough context to make the right decisions.',
    category: 'Guides',
    date: '2026-07-21',
    blocks: [
      { p: 'I used to start client strategies with a blank doc. Then I would jump between call notes, websites, screenshots, old content, competitor tabs, voice notes, and ideas I had written down somewhere at 1 AM.' },
      { p: 'That worked, but it was exhausting. For a fractional consultant, every client is a different world: a different business, audience, offer, set of constraints and level of urgency. You can’t reuse one template and call it strategy. So this is the process I use now.' },
      { h: '1. Capture the raw context' },
      { p: 'Every strategy starts with scattered inputs:' },
      { list: ['Client call notes and founder voice notes', 'A website audit and old content', 'Sales objections and customer reviews', 'Competitor research and internal docs'] },
      { tip: 'Drop everything into one client project before you start thinking. No sorting yet.' },
      { h: '2. Find the real problem' },
      { p: 'Most consultants jump to ideas too early. Before building anything, ask what the client is actually struggling with, what is unclear in their positioning, where the audience drops off, what is missing from their content, and what you should not waste time on.' },
      { tip: 'Ask Svaa AI inside the project, so the answers come from the client’s own material instead of generic marketing advice.' },
      { h: '3. Sort the inputs into buckets' },
      { p: 'Once the problem is clear, organize the strategy: positioning, audience, offer, content pillars, distribution, the path to conversion, and a weekly plan for doing it.' },
      { tip: 'Turn scattered notes into cards you can actually work from, grouped by bucket.' },
      { h: '4. Write the strategy' },
      { p: 'Now you have enough context to write. Not from memory, not from a random prompt, and not from ten open tabs, but from one workspace that already understands the client.' },
      { tip: 'Ask for a first draft, then refine it section by section in the same project.' },
      { quote: 'Capture the inputs. Find the real problem. Organize the buckets. Then write.' },
    ],
  },
  {
    slug: 'you-need-to-see-what-you-started',
    title: 'You don’t need more motivation. You need to see what you started.',
    dek: 'Someone finished 60% of what they started this month. Not with more discipline: with a clearer view.',
    category: 'Coming back to work',
    date: '2026-06-25',
    blocks: [
      { p: 'Someone shared their Svaa dashboard with me last night, and I couldn’t help smiling. They had finished 60% of the things they started this month.' },
      { p: 'Not because they suddenly became more disciplined, and not because they wrote the perfect to-do list. Because they could finally see what they had started, what was still open, and what needed to move next.' },
      { h: 'The overwhelm loop' },
      { p: 'If I were struggling to finish projects, this is what I would not do:' },
      { list: ['Open the laptop', 'Stare at twelve different docs', 'Check random notes', 'Feel guilty about everything pending', 'Close the laptop and call it overwhelm'] },
      { h: 'What helps instead' },
      { p: 'What I would want is one view of:' },
      { list: ['What I started this month', 'What is already done', 'What is still open', 'What has gone cold', 'The one thing that needs attention next'] },
      { p: 'That is why we built a completion view into Svaa. It shows the work you started, the progress you made, and the loose ends still waiting for you. A project shouldn’t disappear just because your mind moved on to something else.' },
      { quote: 'Starting things is easy when your mind is full of ideas. Coming back to them is where you need a system.' },
    ],
  },
  {
    slug: 'catch-the-idea-before-it-disappears',
    title: 'Catch the idea before it disappears',
    dek: 'Seven founders in Ahmedabad, and what the best of them do differently with an idea.',
    category: 'Non-linear work',
    date: '2026-06-18',
    blocks: [
      { p: 'I recently met seven successful founders in Ahmedabad, and one thing stayed with me. The best of them don’t always have better ideas. They’re better at catching an idea before it disappears.' },
      { p: 'Every founder there had ideas: for products, hiring, content, partnerships, offers, and things to build someday. The difference was that they had trained themselves to act before an idea became another “I’ll think about this later.”' },
      { h: 'Where do ideas go?' },
      { p: 'I get ideas during client calls, while writing, while travelling, while talking to users, and sometimes right before sleeping, when my brain should ideally switch off. I have tried saving them everywhere:' },
      { list: ['Files on my laptop, which took hours to find again', 'Sticky notes, which are not exactly easy to carry everywhere', 'A diary, where good ideas got lost between 200 pages of meeting notes', 'Desktop sticky notes, which saved the thought and did nothing with it'] },
      { h: 'One click to keep it' },
      { p: 'That is why we built quick capture into Svaa. When an idea comes, I save it in one click. With another, Svaa can turn it into a project, so I can start working on it within minutes. And if I forget what I was thinking, I can ask Svaa AI what came to mind three weeks ago.' },
      { p: 'Honestly, if it wasn’t for Svaa, I don’t think I could have built Svaa.' },
      { quote: 'Most ideas don’t fail because they’re bad. They fail because we don’t hold them long enough to act on them.' },
    ],
  },
  {
    slug: 'we-forgot-to-cap-ai-credits',
    title: 'We forgot to cap AI credits',
    dek: 'A hundred people signed up for the alpha in a week. Then the usage bill arrived.',
    category: 'Building Svaa',
    date: '2026-06-15',
    blocks: [
      { p: 'When we opened Svaa to alpha testers, I genuinely thought it was too early to worry about AI usage limits. We didn’t have many users yet. We wanted people to explore freely.' },
      { p: 'So we didn’t put a proper cap on AI credits.' },
      { p: 'Within seven days, more than a hundred people had signed up. And they didn’t sign up and disappear. They created projects, added context, asked Svaa questions, tested the AI, and came back again. They used the product exactly the way we had hoped they would.' },
      { p: 'Watching that felt really good. Until the usage bill came.' },
      { h: 'Early doesn’t mean unlimited' },
      { p: 'That is when we learned that an early product is not a free, unlimited AI playground. AI usage adds up quickly once people use a product properly, and a workspace that reads your whole project uses a lot of it.' },
      { p: 'I didn’t know whether to be happy or sad. Happy, because people were finding real value in Svaa. Sad, because we had clearly underestimated what that value costs.' },
      { h: 'What we’re fixing' },
      { p: 'Now we’re doing the boring but very necessary founder things:' },
      { list: ['Usage limits', 'Caps on AI credits', 'Better onboarding', 'Plans that can keep Svaa running'] },
      { quote: 'Still learning. Still building. Still slightly scared to open the next bill.' },
    ],
  },
  {
    slug: 'no-two-projects-move-the-same-way',
    title: 'No two projects move the same way',
    dek: 'A client strategy, a content system and a product roadmap don’t need the same structure. So why do our tools insist?',
    category: 'Non-linear work',
    date: '2026-06-11',
    blocks: [
      { p: 'I handle five or six clients at any point as a fractional CMO. Along with that, I create content for myself, work on my own positioning, think about sales, build offers, and now I’m also building a software company.' },
      { p: 'The one thing I’ve realised is that no two projects in my life need the same structure. A client’s content strategy doesn’t move like my own content system. My content system doesn’t move like a product roadmap, and a roadmap doesn’t move like a launch plan.' },
      { h: 'The perfect system that never lasted' },
      { p: 'For the longest time I tried to fit everything into one perfect system: Notion, Trello, Sheets, trackers, docs, dashboards, and a few very ambitious second-brain setups. After a few days, I would always come back to Google Docs.' },
      { p: 'Not because Docs solved the problem, but because at least it gave me space to think without deciding the structure first. The problem was what happened later. The idea was somewhere. The meeting note was somewhere. The client insight and the product decision were somewhere. And the “this is important, I’ll come back to it” thought was definitely somewhere.' },
      { h: 'Let the shape appear' },
      { p: 'That frustration is a big part of why we started building Svaa. I didn’t want another tool where every project has to behave the same way.' },
      { list: ['Some projects need phases', 'Some need an open canvas', 'Some need tasks, files and links', 'Some just need a place for half-formed thoughts to sit until they become clear'] },
      { quote: 'Start with the mess, keep the context close, and let the structure emerge instead of forcing it too early.' },
    ],
  },
  {
    slug: 'we-stopped-trying-to-fix-our-brains',
    title: 'We stopped trying to fix our brains',
    dek: 'Years of rebuilt systems, and the question that became Svaa.',
    category: 'Building Svaa',
    date: '2026-06-05',
    blocks: [
      { p: 'For years I thought I just needed better discipline. Every few months I would rebuild my entire system: new dashboards, new planners, new task managers. It would feel productive for a week, and then my brain would stop wanting to return to it.' },
      { p: 'At first, I blamed myself. Over time, I started noticing something about the way I naturally think and work.' },
      { h: 'Not in neat sequences' },
      { p: 'I rarely think in neat sequences. My mind moves through connections, context, overlapping ideas and open loops. One unfinished task reminds me of three related thoughts. One client conversation turns into a content idea, a business strategy, and something I need to revisit later.' },
      { p: 'Most workspaces aren’t designed for that. They expect thinking to be separated into rigid folders, lists and step-by-step systems. The more I forced myself into those structures, the heavier the work felt.' },
      { h: 'A different question' },
      { p: 'A few months ago, I started thinking about this properly. Eventually I stopped trying to fix my brain and asked a different question: what would a workspace look like if it adapted to the way people naturally think?' },
      { p: 'That question became Svaa. When you join, a short setup learns how you take in ideas, focus and get things done, and the workspace shapes itself around you. Your notes, projects, mind maps, tasks and ideas stay connected in one place instead of being scattered across systems.' },
      { quote: 'It’s the first workspace that has felt lighter to me instead of more overwhelming.' },
    ],
  },
];

const words = (post: Post) => post.blocks.map((b) => ('p' in b ? b.p : 'h' in b ? b.h : 'quote' in b ? b.quote : 'tip' in b ? b.tip : b.list.join(' '))).join(' ').split(/\s+/).length;
export const readTime = (post: Post) => `${Math.max(1, Math.ceil(words(post) / 200))} min read`;
export const formatDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
