import {
  Background, BackgroundVariant, BaseEdge, getBezierPath, Handle, Position, ReactFlow, ReactFlowProvider,
  useNodesState, useReactFlow, useViewport, ViewportPortal,
  type EdgeProps, type Node, type NodeProps, type OnNodesChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from 'react';
import { useMotionLevel } from '../lib/appearance';
import { connect, setBoard, type Board } from '../lib/board';
import { useStore } from '../lib/store';
import type { Card } from '../lib/types';
import { CardBody } from './CardBody';
import { cardLabels, morphName, useWorkspace } from './context';

type CardNode = Node<{ card: Card; linking: boolean }, 'card'>;

function CardNodeView({ data }: NodeProps<CardNode>) {
  const { editCard, editPlan, highlight } = useWorkspace();
  const { card, linking } = data;
  const lit = highlight === card.id;
  return (
    <article className={`paper type-${card.type} ${lit ? 'highlight' : ''} ${linking ? 'linking' : ''}`}
      data-card={card.id} tabIndex={lit ? -1 : undefined} style={{ viewTransitionName: morphName(card.id) }}>
      <Handle type="target" position={Position.Left} />
      <header>
        <span className="eyebrow">{cardLabels[card.type] ?? 'Note'}</span>
        <button type="button" className="more nodrag" aria-label={`Edit ${card.title}`}
          onClick={() => (card.type === 'plan' ? editPlan() : editCard(card))}>•••</button>
      </header>
      <h3>{card.title}</h3>
      <CardBody card={card} />
      <Handle type="source" position={Position.Right} />
    </article>
  );
}

/** A glowing connection with a light travelling along it. */
function ThreadEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition }: EdgeProps) {
  const [path] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  return (
    <>
      <BaseEdge id={id} path={path} className="edge-line" />
      <path d={path} pathLength={100} className="edge-light" fill="none" />
    </>
  );
}

const nodeTypes = { card: CardNodeView };
const edgeTypes = { thread: ThreadEdge };
export type Tool = 'select' | 'pan' | 'draw' | 'connect';

function Flow({ board, onAttach, onAdd }: { board: Board; onAttach: (files: Iterable<File>) => void; onAdd: (type: string) => void }) {
  const { project, stage, highlight } = useWorkspace();
  const level = useMotionLevel();
  const grid = useStore((s) => s.canvasGrid);
  const { updateProject, notify } = useStore.getState();
  const flow = useReactFlow();
  const { zoom } = useViewport();
  const [tool, setTool] = useState<Tool>('select');
  const [first, setFirst] = useState<string | null>(null);
  // The ref holds the stroke being drawn, so fast pointer events never read a stale copy.
  const drawing = useRef<number[][] | null>(null);
  const [stroke, setStroke] = useState<number[][] | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<CardNode>([]);
  const save = (next: Board, note?: string) => updateProject(project.id, (p) => setBoard(p, stage, next, note));

  // The store is the source of truth; keep what React Flow measured and selected.
  const signature = JSON.stringify([board.cards, first]);
  useEffect(() => {
    setNodes((previous) => board.cards.map((card) => ({
      ...previous.find((n) => n.id === card.id),
      id: card.id,
      type: 'card' as const,
      position: { x: card.x, y: card.y },
      data: { card, linking: first === card.id },
      ariaRole: 'group' as const,
      ariaLabel: `${cardLabels[card.type] ?? 'Note'}: ${card.title}`,
    })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, setNodes]);

  const edges = board.edges.map(([source, target]) => ({ id: `${source}>${target}`, source, target, type: 'thread', focusable: false }));

  const place = (moved: { id: string; x: number; y: number }[]) => {
    if (!moved.length) return;
    save({
      ...board,
      cards: board.cards.map((card) => {
        const at = moved.find((m) => m.id === card.id);
        return at ? { ...card, x: Math.round(at.x), y: Math.round(at.y) } : card;
      }),
    });
  };
  // Arrow-key moves arrive as changes; drags are saved when they stop.
  const changed: OnNodesChange<CardNode> = (changes) => {
    onNodesChange(changes);
    place(changes.toArray().flatMap((c) => (c.type === 'position' && c.position && !c.dragging ? [{ id: c.id, ...c.position }] : [])));
  };

  const link = (a: string, b: string) => { save(connect(board, a, b), 'You connected two cards'); notify('Cards connected'); };
  const clicked = (id: string) => {
    if (tool !== 'connect') return;
    if (!first) { setFirst(id); notify('Choose the other card'); return; }
    if (first !== id) link(first, id);
    setFirst(null);
    setTool('select');
  };

  const point = (e: PointerEvent) => {
    const p = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    return [Math.round(p.x), Math.round(p.y)];
  };
  const endStroke = () => {
    const points = drawing.current;
    drawing.current = null;
    if (points && points.length > 1) save({ ...board, ink: [...board.ink, points] });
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

  const toolButton = (key: Tool, label: string) => (
    <button type="button" className="tool" aria-pressed={tool === key} onClick={() => { setTool(key); setFirst(null); if (key === 'connect') notify('Select two cards to connect them'); }}>{label}</button>
  );

  return (
    <div className={`board tool-${tool}`} onDragOver={(e) => e.preventDefault()} onDrop={drop}>
      <div className="flow-frame">
      <ReactFlow<CardNode>
        nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        onNodesChange={changed}
        onNodeDragStop={(_, __, dragged) => place(dragged.map((n) => ({ id: n.id, ...n.position })))}
        onNodeClick={(_, node) => clicked(node.id)}
        onConnect={(c) => link(c.source, c.target)}
        nodesDraggable={tool === 'select'}
        nodesFocusable edgesFocusable={false}
        deleteKeyCode={null}
        zoomOnScroll={false} preventScrolling={false}
        minZoom={0.3} maxZoom={1.75}
        fitView fitViewOptions={{ padding: 0.08, minZoom: 0.86, maxZoom: 1 }} 
        /* Never opens below 86%, so checkboxes on cards stay at least 24px. */
        aria-label={`${project.stages[stage].name} canvas`}
      >
        {grid && <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} />}
        <ViewportPortal>
          <svg className="ink" aria-hidden="true">
            {strokes.map((points, i) => <polyline key={i} points={points.map((p) => p.join(',')).join(' ')} />)}
          </svg>
        </ViewportPortal>
      </ReactFlow>
      </div>

      {tool === 'draw' && (
        <div className="sketch-layer" aria-label="Sketch area" role="application"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = [point(e)]; setStroke(drawing.current); }}
          onPointerMove={(e) => { if (drawing.current) { drawing.current = [...drawing.current, point(e)]; setStroke(drawing.current); } }}
          onPointerUp={endStroke} onPointerCancel={endStroke} />
      )}
      {!board.cards.length && <p className="board-empty">This phase is empty. Add a card or drop a file here.</p>}

      <div className="dock" role="toolbar" aria-label="Canvas tools">
        {toolButton('select', 'Select')}
        {toolButton('pan', 'Pan')}
        {toolButton('draw', 'Sketch')}
        <button type="button" className="tool" disabled={!board.ink.length} onClick={() => save({ ...board, ink: board.ink.slice(0, -1) })}>Undo stroke</button>
        {toolButton('connect', 'Connect')}
        <span className="dock-split" aria-hidden="true" />
        {['note', 'idea', 'list', 'link'].map((type) => (
          <button key={type} type="button" className="tool" aria-label={`Add ${type}`} onClick={() => onAdd(type)}>+ {type}</button>
        ))}
        <button type="button" className="tool" onClick={() => fileInput.current?.click()}>Attach file</button>
        <span className="dock-split" aria-hidden="true" />
        <button type="button" className="tool" aria-label="Zoom out" onClick={() => flow.zoomOut(animate)}>−</button>
        <button type="button" className="tool" onClick={() => flow.fitView({ padding: 0.15, maxZoom: 1, ...animate })}>Fit {Math.round(zoom * 100)}%</button>
        <button type="button" className="tool" aria-label="Zoom in" onClick={() => flow.zoomIn(animate)}>+</button>
      </div>
      <p className="m-0 px-4 pb-3 text-sm text-muted">Keyboard: Tab to a card, Enter to select it, arrow keys to move. Edit a card to change its connections.</p>
      <input ref={fileInput} type="file" multiple hidden data-testid="canvas-files" onChange={(e) => { if (e.target.files) onAttach(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

export function Canvas(props: Parameters<typeof Flow>[0]) {
  return <ReactFlowProvider><Flow {...props} /></ReactFlowProvider>;
}
