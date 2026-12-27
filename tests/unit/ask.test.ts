import { describe, expect, test } from 'vitest';
import { ask, bridges, isQuestion, suggestions, type World } from '../../src/lib/ask';
import { sampleCalls, sampleIdeas, samplePeople, sampleProjects } from '../../src/lib/sample';

const world: World = { projects: sampleProjects(), ideas: sampleIdeas(), calls: sampleCalls(), people: samplePeople() };
const say = (q: string, scope?: string) => ask(q, world, scope).claims.map((c) => (c.lead ?? '') + c.text).join('');

describe('Svaa AI answers from the work', () => {
  test.each([
    ['Why are we going with the second design?', 'Meera chose it because it feels quieter. 64% come back for the quiet. Second design: ready 12 May.'],
    ['Which deck is the latest?', 'It’s deck-v9.pdf, in Series A round. The latest one. Slide 6 still stops at last quarter’s revenue.'],
    ['What did we decide about the name?', 'Keep the name.'],
    ['What is our churn?', 'We lose 1.8% of clinics a month, mostly those with one doctor.'],
    ['When do we open the hotel?', 'The season opens 1 June.'],
  ])('%s', (q, answer) => expect(say(q)).toBe(answer));

  test('what next names a real step, with what was said on the call', () => {
    expect(say('What should I do next?')).toMatch(/^You could (add the churn slide|agree the price with Arjun) by /);
    expect(ask('What should I do next?', world).proofs.length).toBe(3);
  });
  test('who am I waiting for', () => {
    expect(say('Who am I waiting for?')).toMatch(/^You’re waiting for .*Lena to get the printer’s deadline/);
    expect(say('What is holding up the hotel?')).toContain('Lena');
  });
  test('what someone said', () => expect(say('What did Meera say about the printer?')).toContain('When does the printer need the files?'));
  test('open questions and dates', () => {
    expect(say('What is still open in the hotel rebrand?')).toContain('When does the printer need the files?');
    expect(say('When does the season open?')).toContain('The season opens 1 June.');
  });
  test('catch me up is about one project', () => {
    const text = say('Catch me up', 'hotel-rebrand');
    expect(text).toContain('in Design');
    expect(text).toContain('send Meera the final design');
  });
  test('records a decision, and says when it finds nothing', () => {
    expect(ask('We decided to print on recycled paper', world, 'hotel-rebrand').record).toEqual({ project: 'hotel-rebrand', title: 'Print on recycled paper' });
    expect(ask('What is the airspeed of a swallow?', world).empty).toBe(true);
  });
  test('every proof quotes its own mark and leads somewhere', () => {
    for (const q of [...suggestions(world), 'What did Priya ask?', 'price per room', 'Who holds the stock?', 'What do guests think?']) {
      const { proofs, claims } = ask(q, world);
      for (const p of proofs) { expect(p.quote, q).toContain(p.mark); expect(p.to).toMatch(/^\//); }
      for (const c of claims) if (c.proof) expect(proofs.some((p) => p.id === c.proof), `${q}: ${c.text}`).toBe(true);
    }
  });
});
test('finds what connects two projects', () => expect(bridges(world.projects).length).toBeGreaterThan(0));
test('tells a question from a thought', () => {
  expect(isQuestion('What did we decide?')).toBe(true);
  expect(isQuestion('Sell the silence, not the rooms')).toBe(false);
});

describe('what connects', () => {
  test('names the shared words the way they were written', () => {
    const all = bridges(world.projects, 5);
    expect(all.length).toBeGreaterThan(1);
    for (const { a, b, shared } of all) for (const w of shared) for (const c of [a.card, b.card]) expect(`${c.title} ${c.text}`.toLowerCase()).toContain(w.toLowerCase().slice(0, 4));
    expect(all.flatMap((x) => x.shared)).toContain('Leeds');
  });
});
