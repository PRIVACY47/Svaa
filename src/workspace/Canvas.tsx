import {
  Background, BackgroundVariant, BaseEdge, ConnectionMode, getBezierPath, Handle, Position, ReactFlow, ReactFlowProvider,
  useNodesInitialized, useNodesState, useReactFlow, useViewport, ViewportPortal,
  type EdgeProps, type Node, type NodeProps, type OnConnectEnd, type OnNodesChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ContextMenu } from 'radix-ui';
import { createContext, useContext, useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '../components/Icon';
import { useMotionLevel } from '../lib/appearance';
import { connect, finishCard, freeSpot, getBoard, removeCard, setBoard, type Board } from '../lib/board';
import { useStore } from '../lib/store';
import type { Card } from '../lib/types';
import { CanvasMenu } from './CanvasMenu';
import { CardBody } from './CardBody';
import { CardEditor, type EditField } from './CardEditor';
import { cardLabels, cardTone, morphName, useWorkspace } from './context';
import { ToolRail, type Tool } from './ToolRail';

type CardNode = Node<{ card: Card; linking: boolean; editing: EditField | null }, 'card'>;
type Editing = { id: string; field: EditField; fresh: boolean } | null;

const FinishEdit = createContext<(id: string, title: string, content: string, refocus: boolean) => void>(() => {});
const nodeElement = (id: string) => document.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(id)}"]`);

function CardNodeView({ data }: NodeProps<CardNode>) {
  const { editCard, editPlan, highlight } = useWorkspace();
  const finish = useContext(FinishEdit);
  const { card, linking, editing } = data;
  const lit = highlight === card.id;
  return (
    <article className={`paper tone-${cardTone(card.type)} ${lit ? 'highlight' : ''} ${linking ? 'linking' : ''}`}
      data-card={card.id} tabIndex={lit ? -1 : undefined} style={{ viewTransitionName: morphName(card.id) }}>
      <Handle type="target" position={Position.Left} />
      <header className="paper-head">
        <span className="paper-type"><i aria-hidden="true" />{cardLabels[card.type] ?? 'Note'}</span>
        <button type="button" className="paper-more nodrag" aria-label={`Edit ${card.title || 'new card'}`}
          onClick={() => (card.type === 'plan' ? editPlan() : editCard(card))}><Icon name="more" size={16} /></button>
      </header>
      {editing
        ? <CardEditor card={card} field={editing} onDone={(title, content, refocus) => finish(card.id, title, content, refocus)} />
        : (
          <>
            {card.type !== 'plan' && <h3 data-edit="title">{card.title || 'Untitled'}</h3>}
            <CardBody card={card} />
          </>
        )}
      <Handle type="source" position={Position.Right} />
    </article>
  );
}

/** A quiet connection. It stays still: nothing on the canvas moves by itself. */
function ThreadEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition }: EdgeProps) {
  const [path] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  return <BaseEdge id={id} path={path} className="edge-line" />;
}

const nodeTypes = { card: CardNodeView };
/** Room for the tool rail on the left and Svaa AI's dock at the bottom. */
const fitPadding = { top: '32px', right: '32px', bottom: '96px', left: '84px' } as const;
/** Never opens below 86%, so checkboxes on cards stay at least 24px. */
const READABLE = 0.86;
const edgeTypes = { thread: ThreadEdge };

function Flow({ board, onAttach }: { board: Board; onAttach: (files: Iterable<File>) => void }) {
  const { project, stage, highlight, editCard, editPlan } = useWorkspace();
  const level = useMotionLevel();
  const grid = useStore((s) => s.canvasGrid);
  const { updateProject, notify } = useStore.getState();
  const flow = useReactFlow();
  const frame = useRef<HTMLDivElement>(null);
  const measured = useNodesInitialized();
  const opened = useRef(false);
  // Fit the board on arrival. When it cannot fit at a readable size, start at the top left, where the
  // work begins, rather than centring it and cutting off the first cards.
  useEffect(() => {
    if (!measured || opened.current) return;
    opened.current = true;
    const all = flow.getNodes();
    if (!all.length) return;
    const { clientWidth: width, clientHeight: height } = frame.current!;
    const bounds = flow.getNodesBounds(all);
    const room = { w: width - 84 - 32, h: height - 32 - 96 };
    if (Math.min(room.w / bounds.width, room.h / bounds.height) >= READABLE) {
      flow.fitView({ padding: fitPadding, maxZoom: 1 });
      return;
    }
    const wide = bounds.width * READABLE;
    const left = wide <= room.w ? 84 + (room.w - wide) / 2 : 84;
    flow.setViewport({ x: left - bounds.x * READABLE, y: 32 - bounds.y * READABLE, zoom: READABLE });
  }, [measured, flow]);
  const { zoom } = useViewport();
  const [tool, setTool] = useState<Tool>('select');
  const [tips, setTips] = useState(false);
  const [first, setFirst] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [target, setTarget] = useState<{ id: string | null; x: number; y: number }>({ id: null, x: 0, y: 0 });
  // Set when a menu action hands focus to something else, so the menu does not take it back.
  const handedOn = useRef(false);
  // The ref holds the stroke being drawn, so fast pointer events never read a stale copy.
  const drawing = useRef<number[][] | null>(null);
  const [stroke, setStroke] = useState<number[][] | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<CardNode>([]);
  // Always starts from the latest saved board, so quick successive actions never overwrite each other.
  const change = (next: (current: Board) => Board, note?: string) =>
    updateProject(project.id, (p) => setBoard(p, stage, next(getBoard(p, stage)), note));

  // The store is the source of truth; keep what React Flow measured and selected.
  const signature = JSON.stringify([board.cards, first, editing]);
  useEffect(() => {
    setNodes((previous) => board.cards.map((card) => ({
      ...previous.find((n) => n.id === card.id),
      id: card.id,
      type: 'card' as const,
      position: { x: card.x, y: card.y },
      data: { card, linking: first === card.id, editing: editing?.id === card.id ? editing.field : null },
      draggable: editing?.id === card.id ? false : undefined,
      ariaRole: 'group' as const,
      ariaLabel: `${cardLabels[card.type] ?? 'Note'}: ${card.title || 'Untitled'}`,
    })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, setNodes]);

  const edges = board.edges.map(([source, to]) => ({ id: `${source}>${to}`, source, target: to, type: 'thread', focusable: false }));

  const place = (moved: { id: string; x: number; y: number }[]) => {
    if (!moved.length) return;
    change((current) => ({
      ...current,
      cards: current.cards.map((card) => {
        const at = moved.find((m) => m.id === card.id);
        return at ? { ...card, x: Math.round(at.x), y: Math.round(at.y) } : card;
      }),
    }));
  };
  // Arrow-key moves arrive as changes; drags are saved when they stop.
  const changed: OnNodesChange<CardNode> = (changes) => {
    onNodesChange(changes);
    place(changes.toArray().flatMap((c) => (c.type === 'position' && c.position && !c.dragging ? [{ id: c.id, ...c.position }] : [])));
  };

  /* ---------- Creating and typing ---------- */
  const createAt = (type: string, x: number, y: number) => {
    const id = crypto.randomUUID();
    change((current) => ({ ...current, cards: [...current.cards, { id, type, title: '', content: '', ...freeSpot(current.cards, x, y) }] }));
    setTool('select');
    setFirst(null);
    setEditing({ id, field: 'title', fresh: true });
  };
  /** Adds under the pointer, with the title roughly where the click landed. */
  const createAtScreen = (type: string, clientX: number, clientY: number) => {
    const at = flow.screenToFlowPosition({ x: clientX, y: clientY });
    createAt(type, at.x - 40, at.y - 50);
  };
  const createInView = (type: string) => {
    const box = frame.current!.getBoundingClientRect();
    createAtScreen(type, box.left + box.width / 2 - 70, box.top + box.height / 2 - 30);
  };
  const startEdit = (id: string, field: EditField = 'title') => {
    const card = board.cards.find((c) => c.id === id);
    if (!card) return;
    if (card.type === 'plan') editPlan();
    else setEditing({ id, field, fresh: false });
  };
  const finish = (id: string, title: string, content: string, refocus: boolean) => {
    const fresh = editing?.id === id && editing.fresh;
    setEditing((now) => (now?.id === id ? null : now));
    const saved = useStore.getState().projects.find((p) => p.id === project.id);
    const card = saved && getBoard(saved, stage).cards.find((c) => c.id === id);
    if (!card) return;
    const note = fresh
      ? (title.trim() || content.trim() ? 'You added a canvas card' : undefined)
      : (title.trim() !== card.title || content.trim() !== card.content ? 'You updated a canvas card' : undefined);
    change((current) => finishCard(current, id, title, content, fresh), note);
    if (refocus) requestAnimationFrame(() => nodeElement(id)?.focus({ preventScroll: true }));
  };
  const stopTyping = () => {
    const active = document.activeElement as HTMLElement | null;
    if (active?.closest('.card-editor')) active.blur();
  };

  /* ---------- Connecting ---------- */
  const link = (a: string, b: string) => { change((current) => connect(current, a, b), 'You connected two cards'); notify('Cards connected'); };
  const chooseTool = (next: Tool) => {
    setTool(next);
    setFirst(null);
    if (next === 'connect') notify('Click cards one after another. Press Esc to stop.');
  };
  const clicked = (id: string, element: Element) => {
    if (editing?.id === id) return;
    stopTyping();
    if (tool === 'connect') {
      if (!first) { setFirst(id); return; }
      if (first !== id) link(first, id);
      // Stay on, ready to chain from the card just clicked; clicking it again lets go.
      setFirst(first === id ? null : id);
      return;
    }
    const part = element.closest<HTMLElement>('[data-edit]')?.dataset.edit as EditField | undefined;
    if (tool === 'select' && part) startEdit(id, part);
  };
  // Letting go anywhere on a card connects to it, not only on its small dot.
  const connectEnd: OnConnectEnd = (event, state) => {
    if (state.isValid || !state.fromNode) return;
    const at = 'changedTouches' in event ? event.changedTouches[0] : event;
    const over = document.elementFromPoint(at.clientX, at.clientY)?.closest<HTMLElement>('.react-flow__node')?.dataset.id;
    if (over && over !== state.fromNode.id) link(state.fromNode.id, over);
  };

  const keys = (e: KeyboardEvent) => {
    const id = (e.target as Element).closest<HTMLElement>('.react-flow__node')?.dataset.id;
    if (e.key === 'F2' && id) { e.preventDefault(); startEdit(id); }
  };
  // Esc puts a tool down, wherever focus is.
  useEffect(() => {
    if (tool === 'select') return;
    const leave = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { setTool('select'); setFirst(null); } };
    addEventListener('keydown', leave);
    return () => removeEventListener('keydown', leave);
  }, [tool]);

  /* ---------- Menu ---------- */
  /** Remembers what was under the pointer. Text fields keep the browser's own menu, for copy and paste. */
  const aim = (e: { target: EventTarget; clientX: number; clientY: number; stopPropagation: () => void }) => {
    const element = e.target as Element;
    if (element.closest('input, textarea')) { e.stopPropagation(); return; }
    setTarget({ id: element.closest<HTMLElement>('.react-flow__node')?.dataset.id ?? null, x: e.clientX, y: e.clientY });
  };
  const menuCard = board.cards.find((c) => c.id === target.id) ?? null;
  const actions = {
    edit: () => { handedOn.current = true; startEdit(menuCard!.id); },
    connect: () => { setTool('connect'); setFirst(menuCard!.id); notify('Click the cards to connect. Press Esc to stop.'); },
    form: () => { handedOn.current = true; if (menuCard!.type === 'plan') editPlan(); else editCard(menuCard!); },
    retype: (type: string) => change((current) => ({ ...current, cards: current.cards.map((c) => (c.id === target.id ? { ...c, type } : c)) }), 'You updated a canvas card'),
    remove: () => {
      const before = project;
      change((current) => removeCard(current, menuCard!.id), 'You removed a canvas card');
      notify('Card removed', () => updateProject(before.id, () => before));
    },
  };
  const pickFile = () => fileInput.current?.click();

  const point = (e: PointerEvent) => {
    const p = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    return [Math.round(p.x), Math.round(p.y)];
  };
  const endStroke = () => {
    const points = drawing.current;
    drawing.current = null;
    if (points && points.length > 1) change((current) => ({ ...current, ink: [...current.ink, points] }));
    setStroke(null);
  };

  // Bring a linked card into view.
  useEffect(() => {
    const card = board.cards.find((c) => c.id === highlight);
    if (!card) return;
    const timer = setTimeout(() => {
      flow.setCenter(card.x + 120, card.y + 80, { zoom: 1, duration: level === 'full' ? 600 : 0 });
      setTimeout(() => document.querySelector<HTMLElement>(`[data-card="${CSS.escape(card.id)}"]`)?.focus({ preventScroll: true }), 100);
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight, stage]);

  const drop = (e: DragEvent) => {
    e.preventDefault();
    onAttach(e.dataTransfer.files);
  };
  const animate = { duration: level === 'full' ? 300 : 0 };
  const strokes = stroke ? [...board.ink, stroke] : board.ink;
  const percent = Math.round(zoom * 100);

  return (
    <div className={`board tool-${tool}`} onDragOver={(e) => e.preventDefault()} onDrop={drop} onKeyDown={keys}>
      <ContextMenu.Root>
        <ContextMenu.Trigger asChild>
          <div ref={frame} className="flow-frame" aria-describedby="canvas-help" onContextMenuCapture={aim} onPointerDownCapture={aim}
            onDoubleClick={(e) => { if ((e.target as Element).classList.contains('react-flow__pane')) createAtScreen('note', e.clientX, e.clientY); }}>
            <FinishEdit.Provider value={finish}>
              <ReactFlow<CardNode>
                nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
                onNodesChange={changed}
                onNodeDragStop={(_, __, dragged) => place(dragged.map((n) => ({ id: n.id, ...n.position })))}
                onNodeClick={(e, node) => clicked(node.id, e.target as Element)}
                onPaneClick={stopTyping}
                onConnect={(c) => link(c.source, c.target)}
                onConnectEnd={connectEnd}
                connectionMode={ConnectionMode.Loose} connectionRadius={36}
                nodesDraggable={tool === 'select'}
                nodesFocusable edgesFocusable={false}
                deleteKeyCode={null}
                /* The canvas fills the screen: scrolling pans, pinch or Ctrl+scroll zooms. */
                panOnScroll zoomOnScroll={false} zoomOnDoubleClick={false}
                minZoom={0.3} maxZoom={1.75}
                attributionPosition="top-right"
                aria-label={`${project.stages[stage].name} canvas`}
              >
                {grid && <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} />}
                <ViewportPortal>
                  <svg className="ink" aria-hidden="true">
                    {strokes.map((points, i) => <polyline key={i} points={points.map((p) => p.join(',')).join(' ')} />)}
                  </svg>
                </ViewportPortal>
              </ReactFlow>
            </FinishEdit.Provider>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Content className="menu" aria-label={menuCard ? `Actions for ${menuCard.title || 'Untitled'}` : 'Add to canvas'}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              if (!handedOn.current && target.id) nodeElement(target.id)?.focus({ preventScroll: true });
              handedOn.current = false;
            }}>
            <CanvasMenu card={menuCard} actions={actions} onAttach={pickFile}
              onAdd={(type) => { handedOn.current = true; createAtScreen(type, target.x, target.y); }} />
          </ContextMenu.Content>
        </ContextMenu.Portal>
      </ContextMenu.Root>

      {tool === 'draw' && (
        <div className="sketch-layer" aria-label="Sketch area" role="application"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = [point(e)]; setStroke(drawing.current); }}
          onPointerMove={(e) => { if (drawing.current) { drawing.current = [...drawing.current, point(e)]; setStroke(drawing.current); } }}
          onPointerUp={endStroke} onPointerCancel={endStroke} />
      )}
      {!board.cards.length && (
        <div className="board-empty">
          <span className="board-empty-icon"><Icon name="feather" /></span>
          <p className="font-medium text-ink">This canvas is waiting</p>
          <p>Double-click anywhere to write, or drop a file here.</p>
        </div>
      )}

      <ToolRail tool={tool} onTool={chooseTool} onAdd={createInView} onAttach={pickFile}
        canUndoStroke={board.ink.length > 0}
        onUndoStroke={() => change((current) => ({ ...current, ink: current.ink.slice(0, -1) }))} />

      <div className="canvas-corner canvas-help">
        <button type="button" className="tool" aria-expanded={tips} aria-controls="canvas-tips" onClick={() => setTips(!tips)}>
          <Icon name="help" size={17} /><span className="sr-only">Canvas tips</span>
        </button>
        {tips && (
          <div id="canvas-tips" className="canvas-tips">
            <p className="eyebrow">Mouse and touch</p>
            <ul>
              <li><b>Double-click</b> empty space to add a note</li>
              <li><b>Click</b> a card’s text to edit it</li>
              <li><b>Drag</b> a card’s side dot to another card to connect</li>
              <li><b>Right-click</b> or hold for more</li>
            </ul>
            <p className="eyebrow mt-3">Keyboard</p>
            <ul>
              <li><kbd className="kbd">F2</kbd> type on a card · <kbd className="kbd">Esc</kbd> finish</li>
              <li><kbd className="kbd">Enter</kbd> then arrows to move a card</li>
              <li><kbd className="kbd">Shift F10</kbd> card menu</li>
            </ul>
          </div>
        )}
      </div>
      <p id="canvas-help" className="sr-only">Double-click to add, click text to edit, drag a dot to connect, right-click or hold for more. Keys: F2 type, Enter then arrows move, Shift+F10 menu, Esc finish.</p>

      <div className="canvas-corner zoom" role="toolbar" aria-label="Zoom">
        <button type="button" className="tool" aria-label="Zoom out" onClick={() => flow.zoomOut(animate)}><Icon name="minus" size={16} /></button>
        <button type="button" className="tool tool-text" aria-label={`Fit to screen, now ${percent}%`} onClick={() => flow.fitView({ padding: fitPadding, maxZoom: 1, ...animate })}>{percent}%</button>
        <button type="button" className="tool" aria-label="Zoom in" onClick={() => flow.zoomIn(animate)}><Icon name="plus" size={16} /></button>
      </div>
      <input ref={fileInput} type="file" multiple hidden data-testid="canvas-files" onChange={(e) => { if (e.target.files) onAttach(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

export function Canvas(props: Parameters<typeof Flow>[0]) {
  return <ReactFlowProvider><Flow {...props} /></ReactFlowProvider>;
}
