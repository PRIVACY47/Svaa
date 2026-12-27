import { describe, expect, test } from 'vitest';
import { planFrom, stepsInText } from '../../src/lib/plan';
import { sampleCalls, sampleIdeas, samplePeople, sampleProjects } from '../../src/lib/sample';
import { isLocked, pack, unpack } from '../../src/lib/share';
import { dayIn, pickOut, splitNotes, suggest } from '../../src/lib/sort';

const projects = sampleProjects(), people = samplePeople(), calls = sampleCalls();

describe('suggests where something belongs', () => {
  test.each([
    ['Ask Meera if guests could book the quietest room by name', 'hotel-rebrand'],
    ['Priya wants the churn numbers before her partners meet', 'series-a'],
    ['Arjun says the dispensers need a bigger box', 'singapore-launch'],
    ['Buy milk', undefined],
  ])('%s', (text, id) => expect(suggest(text, projects, people)?.project.id).toBe(id));
  test('every saved idea that has a home was put where Svaa would put it', () => {
    for (const idea of sampleIdeas().filter((i) => i.home)) expect(suggest(idea.text, projects, people)?.project.id, idea.text).toBe(idea.home!.project);
  });
  test('a whole call finds its project', () => {
    for (const call of calls) expect(suggest(call.lines.map((l) => l.text).join(' '), projects, people)?.project.id, call.title).toBe(call.project);
  });
});

describe('picks out what is worth keeping', () => {
  const kinds = (id: string) => pickOut(calls.find((c) => c.id === id)!, people).map((k) => `${k.kind}: ${k.title}`);
  test('the call with Meera', () => {
    const found = kinds('call-meera');
    expect(found).toContain('step: Send Meera the final design early next week');
    expect(found).toContain('idea: Could the menus and door signs match it too?');
    expect(found.some((f) => f.startsWith('question: When does the printer need the files'))).toBe(true);
  });
  test('small talk is left out', () => {
    expect(pickOut({ other: '', at: Date.now(), project: null, lines: [{ id: '1', speaker: 'me', at: 0, text: 'Can you hear me? Let me share my screen.' }] }, people)).toEqual([]);
  });
  test('someone else’s promise is theirs', () => {
    const [kept] = pickOut({ other: 'Arjun', at: Date.now(), project: null, lines: [{ id: '1', speaker: 'others', at: 0, text: 'I’ll print the sheet tomorrow.' }] }, people);
    expect(kept).toMatchObject({ kind: 'step', who: 'arjun', title: 'Print the sheet tomorrow' });
    expect(kept.by).toBeTruthy();
  });
  test('reads the day', () => {
    const wednesday = new Date('2026-12-23T10:00').getTime();
    expect(dayIn('by Friday', wednesday)).toBe('2026-12-25');
    expect(dayIn('early next week', wednesday)).toBe('2026-12-28');
    expect(dayIn('some day', wednesday)).toBeUndefined();
  });
});

test('old notes become separate thoughts', () => expect(splitNotes('- one thing\n- [ ] another thing\n\n3. a third')).toEqual(['one thing', 'another thing', 'a third']));

test('a brief becomes phases that use its own words', () => {
  const text = 'We want to open in Singapore with a local partner.\n- Agree the price with Arjun\n- Sign the partner contract\n- Call the first ten hotels';
  expect(stepsInText(text)).toEqual(['Agree the price with Arjun', 'Sign the partner contract', 'Call the first ten hotels']);
  expect(planFrom({ name: 'Singapore launch', text, shape: 'suggest' }).map((r) => [r.name, r.first])).toEqual([
    ['Price', 'Agree the price with Arjun'], ['Partners', 'Sign the partner contract'], ['First customers', 'Call the first ten hotels'], ['Launch', 'Pick the launch date']]);
});

describe('a shared link holds the project', () => {
  test('open to anyone with the link, without private notes', async () => {
    const shared = await unpack(await pack(projects[0], people, { from: 'Samira', copy: true }));
    expect(shared.project.name).toBe('Hotel rebrand');
    expect(shared.copy).toBe(true);
    expect(JSON.stringify(shared)).not.toContain('Sleep in silence');
    expect(shared.project.history).toEqual([]);
  });
  test('locked with a password', async () => {
    const link = await pack(projects[0], people, { from: 'Samira', copy: false, password: 'quiet rooms' });
    expect(isLocked(link)).toBe(true);
    await expect(unpack(link, 'wrong')).rejects.toThrow();
    expect((await unpack(link, 'quiet rooms')).project.id).toBe('hotel-rebrand');
  });
});
