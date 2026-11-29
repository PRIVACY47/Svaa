// Compares project creation with the original functions in legacy/workspace.js.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { buildProject, planError, type ProjectDraft } from '../../src/lib/build';
import { shorten, slug } from '../../src/lib/project';
import { seedThoughts } from '../../src/lib/seed';

const source = readFileSync('legacy/workspace.js', 'utf8');
const code = source.slice(source.indexOf('function placeCard'), source.indexOf('function addBuildFiles'));

const counter = () => {
  let n = 0;
  return () => `id${++n}`;
};

function original(draft: ProjectDraft, takenIds: string[]) {
  const state = { thoughts: seedThoughts(), projects: takenIds.map((id) => ({ id })) as unknown[] };
  const context = {
    builder: structuredClone(draft), state, shorten, slug, uid: counter(), studio: {}, go: () => {}, toast: () => {},
    projectPath: () => '', $: () => ({ focus() {} }), URL: { createObjectURL: () => 'thumb' }, result: '',
  };
  vm.runInNewContext(`${code}\ncreateFromBuilder();\nresult = JSON.stringify({ project: state.projects[0], thoughts: state.thoughts });`, context);
  return JSON.parse(context.result);
}

const draft = (extra: Partial<ProjectDraft> = {}): ProjectDraft => ({
  name: 'Founders newsletter', context: '', type: 'Automatic', custom: '', ideas: [], files: [],
  plan: [{ id: 'a', phase: 'Collect', task: 'Gather' }, { id: 'b', phase: 'Draft', task: 'Write' }],
  ...extra,
});

describe('project creation', () => {
  const cases: [string, ProjectDraft, string[]][] = [
    ['plain', draft(), []],
    ['notes with repeated links', draft({ context: 'See https://a.example/x, and https://a.example/x, also http://b.example.' }), []],
    ['files and an image', draft({ files: [
      { name: 'brief.pdf', size: 5000, type: 'application/pdf', lastModified: 1 },
      { name: 'mood.png', size: 10, type: 'image/png', lastModified: 2, preview: 'thumb' },
    ] }), []],
    ['saved ideas', draft({ ideas: ['t1', 't3'], type: 'Editorial' }), []],
    ['custom type', draft({ type: 'Custom', custom: ' Workshop ' }), []],
    ['a name already in use', draft(), ['founders-newsletter']],
  ];
  it.each(cases)('matches the original: %s', (_, d, taken) => {
    const result = buildProject(d, seedThoughts(), taken, counter());
    expect(JSON.parse(JSON.stringify(result))).toEqual(original(d, taken));
  });

  it('requires a name, and distinct phases that each have a step', () => {
    expect(planError(draft())).toBeNull();
    expect(planError(draft({ name: ' ' }))?.field).toBe('name');
    expect(planError(draft({ plan: [] }))?.field).toBe('plan');
    expect(planError(draft({ plan: [{ id: 'a', phase: 'Draft', task: 'x' }, { id: 'b', phase: 'draft ', task: 'y' }] }))?.field).toBe('plan');
    expect(planError(draft({ plan: [{ id: 'a', phase: 'Draft', task: ' ' }] }))?.field).toBe('plan');
  });
});
