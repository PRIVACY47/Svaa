import { describe, expect, it } from 'vitest';
import { connect, getBoard, removeCard, renameStages, setBoard, setConnections, stageNamesError, toggleStep, finishCard, freeSpot } from '../../src/lib/board';
import { seedProjects } from '../../src/lib/seed';

const ledgerly = () => seedProjects()[0];

describe('canvas board', () => {
  it('adds a next-step card to a phase with steps, once', () => {
    const p = ledgerly();
    const board = getBoard(p, 1);
    expect(board.cards.filter((c) => c.type === 'plan')).toHaveLength(1);
    expect(getBoard(setBoard(p, 1, board), 1).cards).toEqual(board.cards);
  });
  it('keeps saved connections, and defaults to hanging cards off the first', () => {
    const p = ledgerly();
    expect(getBoard(p, 1).edges).toEqual(p.relationships![1]);
    const fresh = getBoard(seedProjects()[1], 0);
    expect(fresh.edges.every(([from]) => from === fresh.cards[0].id)).toBe(true);
  });
  it('connects once, replaces connections, and drops them with the card', () => {
    const board = { ...getBoard(ledgerly(), 1), edges: [] as string[][] };
    const [a, b, c] = board.cards.map((x) => x.id);
    const one = connect(connect(board, a, b), b, a);
    expect(one.edges).toEqual([[a, b]]);
    expect(setConnections(one, a, [c]).edges).toEqual([[a, c]]);
    expect(removeCard(one, b).edges).toEqual([]);
  });
  it('records step completion', () => {
    const p = toggleStep(ledgerly(), 1);
    expect(p.steps[1].done).toBe(true);
    expect(p.activity[0][0]).toBe('Completed Pick the launch headline');
  });
  it('renames phases so that steps follow, and rejects duplicates', () => {
    const names = ledgerly().stages.map((s) => s.name);
    const p = renameStages(ledgerly(), ['Learn', ...names.slice(1), 'Aftercare']);
    expect(p.steps[0].stage).toBe('Learn');
    expect(p.stages.at(-1)).toEqual({ name: 'Aftercare', state: 'Later' });
    expect(stageNamesError(['A', 'a '])).not.toBeNull();
    expect(stageNamesError(['A', ''])).not.toBeNull();
    expect(stageNamesError(['A', 'B'])).toBeNull();
  });
});

describe('typing on the canvas', () => {
  const start = { cards: [{ id: 'a', type: 'note', title: 'Kept', content: '', x: 0, y: 0 }, { id: 'b', type: 'note', title: '', content: '', x: 0, y: 0 }], edges: [['a', 'b']], ink: [] };

  it('drops a new card left empty, and its connections', () => {
    const next = finishCard(start, 'b', '  ', '', true);
    expect(next.cards.map((c) => c.id)).toEqual(['a']);
    expect(next.edges).toEqual([]);
  });

  it('never deletes an existing card, and keeps its title if cleared', () => {
    expect(finishCard(start, 'a', '', '', false).cards[0].title).toBe('Kept');
    expect(finishCard(start, 'b', '', 'Only text', true).cards[1]).toMatchObject({ title: 'Untitled', content: 'Only text' });
  });

  it('does not stack new cards on top of each other', () => {
    expect(freeSpot([{ x: 0, y: 0 }], 0, 0)).toEqual({ x: 36, y: 36 });
  });
});
