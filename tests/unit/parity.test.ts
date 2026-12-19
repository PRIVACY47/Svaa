// Compares the ported logic with the original functions in legacy/.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { projectAnswer } from '../../src/lib/assistant';
import { planFor, projectTypes } from '../../src/lib/plan';
import { currentStage, shorten } from '../../src/lib/project';
import { rankedStyle } from '../../src/lib/scoring';
import { questions, seedProjects, seedThoughts } from '../../src/lib/seed';

const read = (file: string) => readFileSync(`legacy/${file}`, 'utf8');
const between = (src: string, from: string, to: string) => src.slice(src.indexOf(from), src.indexOf(to));
const run = (code: string, globals: Record<string, unknown>, expression: string) =>
  JSON.parse(vm.runInNewContext(`${code}\nJSON.stringify(${expression})`, { ...globals }));

describe('work style scoring', () => {
  const code = between(read('onboarding.js'), 'function rankedStyle', 'function setupResult');
  const check = (answers: number[]) =>
    expect(rankedStyle(answers), answers.join('')).toBe(run(code, { state: { answers }, questions }, 'rankedStyle()'));

  it('matches the original for every single answer', () => {
    for (let q = 0; q < 10; q++) for (let c = 0; c < 4; c++) {
      const answers: number[] = [];
      answers[q] = c;
      check(answers);
    }
  });
  it('matches the original for 2000 answer sets', () => {
    let seed = 7;
    const next = () => (seed = (seed * 48271) % 2147483647) % 4;
    for (let n = 0; n < 2000; n++) check(Array.from({ length: 10 }, next));
  }, 30_000); // slow: runs the original 2000 times in a sandbox
  it('sends a tie to the organizer', () => {
    expect(rankedStyle([])).toBe('organizer');
  });
});

describe('plan templates', () => {
  const source = read('workspace.js');
  const code = between(source, 'const templates', 'let builder') + between(source, 'function planFor', 'function rememberBuilder');

  it('matches the original for each type and keyword group', () => {
    const thoughts = seedThoughts();
    const contexts = ['interview notes', 'a mobile app prototype', 'new logo', 'spring event', 'something else'];
    for (const type of projectTypes) for (const context of contexts)
      for (const ideas of [[], ['t2']]) for (const files of [[], [{ name: 'a.pdf' }, { name: 'b.pdf' }]]) {
        const draft = { name: 'Test', context, type, custom: '', ideas, files };
        expect(planFor(draft, thoughts)).toEqual(run(code, { state: { thoughts }, shorten, draft }, 'planFor(draft)'));
      }
  });
});

describe('assistant answers', () => {
  const code = 'const shorten = ' + shorten.toString() + ';\n' +
    between(read('project-assistant.js'), 'function readNotebook', 'function sourceButtons');
  const prompts = ['What has been decided?', 'Where are the project files?', 'What should I do next?',
    'catch me up', 'find storyboard-v2.jpg', 'tell me about Opening line', 'hello'];
  const currentStageSource = (p: Parameters<typeof currentStage>[0]) =>
    Math.min(p.lastStage ?? Math.max(0, p.stages.findIndex((s) => s.state === 'In motion')), p.stages.length - 1);

  it('matches the original for every sample project', () => {
    for (const p of seedProjects()) for (const question of prompts) {
      const expected = run(code.replace(/^const shorten[\s\S]*?\n(?=function)/, ''),
        { currentStage: currentStageSource, shorten, p, question }, 'projectAnswer(p,question)');
      expect(JSON.parse(JSON.stringify(projectAnswer(p, question))), `${p.id}: ${question}`).toEqual(expected);
    }
  });
});
