import {
  Background, BackgroundVariant, BaseEdge, ConnectionMode, EdgeLabelRenderer, getBezierPath, Handle, NodeToolbar, Position, ReactFlow, ReactFlowProvider,
  useInternalNode, useNodesInitialized, useNodesState, useReactFlow, useViewport, ViewportPortal,
  type EdgeProps, type Node, type NodeProps, type OnConnectEnd, type OnNodesChange, type Viewport,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ContextMenu, Tooltip } from 'radix-ui';
import { createContext, useContext, useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { Menu, MenuRows, type MenuList } from '../components/Parts';
import { useMotionLevel } from '../lib/appearance';
import { fileRow, IMAGE_TYPE, readFiles } from '../lib/files';
import { useStore } from '../lib/store';
import { cardLabels, editCard, editPhase, finishCard, freeSpot, join, makeCard, moveToPhase, neighbours, phaseOf, removeCards, roomNear, toneOf, uid, unjoin } from '../lib/work';
import type { Card, CardType, Phase } from '../lib/types';
import { CardEditor, type EditField } from './CardEditor';
import { CardBody, From } from './CardView';
import { StepFields, useWorkspace } from './project';

type CardNode = Node<{ card: Card; linking: boolean; editing: EditField | null }, 'card'>;
type Tool = 'select' | 'draw' | 'connect';
interface Acts { finish: (id: string, title: string, text: string, refocus: boolean) => void; rows: (card: Card) => MenuList; copy: (ids: string[]) => void; remove: (ids: string[]) => void; connect: (id: string) => void; unlink: (a: string, b: string) => void }
const ActsContext = createContext<Acts>(null!);
const nodeElement = (id: string) => document.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(id)}"]`);
const addable: [CardType, string, IconName][] = [['step', 'step', 'check'], ['note', 'note', 'note'], ['idea', 'idea', 'bulb'], ['decision', 'decision', 'flag'], ['question', 'open question', 'help'], ['list', 'list', 'checklist'], ['link', 'link', 'globe']];
const tints: [string, string][] = [['note', 'Paper'], ['idea', 'Sand'], ['decision', 'Mint'], ['list', 'Sky'], ['link', 'Lilac'], ['file', 'Stone']];
/** Where each canvas was left, so going away and coming back doesn't lose your place. */
const places = new Map<string, Viewport>();

function CardNodeView({ data, selected, dragging }: NodeProps<CardNode>) {
  const { edit, lit } = useWorkspace();
  const acts = useContext(ActsContext);
  const { card, linking, editing } = data;
  const change = (next: Partial<Card>) => edit!((p) => editCard(p, card.id, next));
  return (
    <article className={`paper paper-${card.type} tone-${toneOf(card)} ${lit === card.id ? 'highlight' : ''} ${linking ? 'linking' : ''}`} data-card={card.id} data-wide={card.wide || undefined} tabIndex={lit === card.id ? -1 : undefined}>
      <Handle type="target" position={Position.Left} isConnectable={!!edit} />
      {edit && (
        <NodeToolbar isVisible={selected && !dragging} offset={10} className={`card-tools tone-${toneOf(card)}`} role="toolbar" aria-label={`Tools for ${card.title || 'new card'}`}>
          {card.type === 'step' && <StepFields card={card} onChange={change} />}
          <Menu label="Colour" className="tool" align="start" rows={[...tints.map(([id, name]) => ({ label: name, checked: toneOf(card) === id, onSelect: () => change({ tint: id }) })), null, { label: 'Usual colour', onSelect: () => change({ tint: undefined }) }]}><i className="tint" aria-hidden="true" /></Menu>
          <button type="button" className="tool" aria-label="Connect" title="Connect" onClick={() => acts.connect(card.id)}><Icon name="link2" size={16} /></button>
          <button type="button" className="tool" aria-label="Duplicate" title="Duplicate (Ctrl D)" onClick={() => acts.copy([card.id])}><Icon name="copy" size={16} /></button>
          <button type="button" className="tool" aria-label="Delete" title="Delete" onClick={() => acts.remove([card.id])}><Icon name="trash" size={16} /></button>
          <Menu label="More for this card" className="tool" rows={acts.rows(card)} />
        </NodeToolbar>
      )}
      {card.type !== 'step' && !card.preview && card.type !== 'file' && <header className="paper-type">{cardLabels[card.type]}</header>}
      {editing ? <CardEditor card={card} field={editing} onDone={(title, text, refocus) => acts.finish(card.id, title, text, refocus)} /> : <CardBody card={card} busy={selected} />}
      {card.from && !editing && <From card={card} />}
      <Handle type="source" position={Position.Right} isConnectable={!!edit} />
    </article>
  );
}

/** A quiet line between two cards. Pick it to take it away. */
function ThreadEdge({ id, source, target, data }: EdgeProps) {
  const acts = useContext(ActsContext);
  const a = useInternalNode(source), b = useInternalNode(target);
  if (!a?.measured.width || !b?.measured.width) return null;
  // The line leaves from whichever side faces the other card, so it never loops back on itself.
  const box = (n: typeof a) => ({ x: n.internals.positionAbsolute.x, y: n.internals.positionAbsolute.y, w: n.measured.width!, h: n.measured.height! });
  const p = box(a), q = box(b);
  const right = q.x >= p.x + p.w, left = q.x + q.w <= p.x, below = q.y + q.h / 2 >= p.y + p.h / 2;
  const side = (n: typeof p, to: Position) => ({ x: n.x + (to === Position.Left ? 0 : to === Position.Right ? n.w : n.w / 2), y: n.y + (to === Position.Top ? 0 : to === Position.Bottom ? n.h : n.h / 2) });
  const [from, into] = right ? [Position.Right, Position.Left] : left ? [Position.Left, Position.Right] : below ? [Position.Bottom, Position.Top] : [Position.Top, Position.Bottom];
  const s = side(p, from), t = side(q, into);
  const [path, x, y] = getBezierPath({ sourceX: s.x, sourceY: s.y, targetX: t.x, targetY: t.y, sourcePosition: from, targetPosition: into });
  const on = !!data?.on;
  return (
    <>
      <BaseEdge id={id} path={path} className={`edge-line ${on ? 'edge-on' : ''}`} interactionWidth={22} />
      {on && <EdgeLabelRenderer><button type="button" className="edge-cut nodrag nopan" style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }} aria-label="Remove this line" onClick={() => acts.unlink(source, target)}><Icon name="x" size={14} /></button></EdgeLabelRenderer>}
    </>
  );
}
const nodeTypes = { card: CardNodeView };
const edgeTypes = { thread: ThreadEdge };

/** An icon button whose name shows on hover and keyboard focus. */
function RailButton({ label, icon, pressed, disabled, side = 'right', onClick }: { label: string; icon: IconName; pressed?: boolean; disabled?: boolean; side?: 'right' | 'top'; onClick?: () => void }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild><button type="button" className="tool" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}><Icon name={icon} size={18} /></button></Tooltip.Trigger>
      <Tooltip.Portal><Tooltip.Content className="tool-tip" side={side} sideOffset={8}>{label}</Tooltip.Content></Tooltip.Portal>
    </Tooltip.Root>
  );
}

function Flow({ phase }: { phase: Phase }) {
  const { project, edit, undo, redo, lit } = useWorkspace();
  const level = useMotionLevel();
  const grid = useStore((s) => s.grid);
  const { notify, mark } = useStore.getState();
  const flow = useReactFlow();
  const frame = useRef<HTMLDivElement>(null);
  const measured = useNodesInitialized();
  const opened = useRef(false);
  const spot = `${project.id}/${phase.id}`;
  const [tool, setTool] = useState<Tool>('select');
  const [first, setFirst] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; field: EditField; fresh: boolean } | null>(null);
  const [line, setLine] = useState<string | null>(null);
  const [target, setTarget] = useState<{ id: string | null; x: number; y: number }>({ id: null, x: 0, y: 0 });
  // Set when a menu action hands focus to something else, so the menu does not take it back.
  const handedOn = useRef(false);
  // The ref holds the stroke being drawn, so fast pointer events never read a stale copy.
  const drawing = useRef<number[][] | null>(null);
  const [stroke, setStroke] = useState<number[][] | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<CardNode>([]);
  const change = (next: (now: Phase) => Phase, what?: string) => edit?.((p) => editPhase(p, phase.id, next), what);

  /* ---------- Where you're looking ---------- */
  /** Room for the tools on the left and the bar at the bottom. On a phone the tools sit above. */
  const edges = () => (frame.current!.clientWidth < 640 ? { left: 18, right: 18, top: 64, bottom: 96 } : { left: 84, right: 32, top: 32, bottom: 104 });
  const fit = (duration = 0, least = 0.3) => {
    const all = flow.getNodes();
    if (!all.length || !frame.current) return;
    const pad = edges(), box = flow.getNodesBounds(all);
    const w = frame.current.clientWidth - pad.left - pad.right, h = frame.current.clientHeight - pad.top - pad.bottom;
    const zoom = Math.max(least, Math.min(1, w / box.width, h / box.height));
    // When it can't all fit at a readable size, start at the top left, where the work begins.
    const x = pad.left + Math.max(0, (w - box.width * zoom) / 2), y = pad.top + Math.max(0, (h - box.height * zoom) / 2);
    void flow.setViewport({ x: x - box.x * zoom, y: y - box.y * zoom, zoom }, { duration });
  };
  useEffect(() => {
    if (!measured || opened.current) return;
    opened.current = true;
    const left = places.get(spot);
    if (left) void flow.setViewport(left); else fit(0, 0.78);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured]);
  // Bring a linked card into view.
  useEffect(() => {
    const card = phase.cards.find((c) => c.id === lit);
    if (!card) return;
    const timer = setTimeout(() => {
      void flow.setCenter(card.x + 124, card.y + 80, { zoom: 1, duration: level === 'full' ? 600 : 0 });
      setTimeout(() => document.querySelector<HTMLElement>(`[data-card="${CSS.escape(card.id)}"]`)?.focus({ preventScroll: true }), 100);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit]);

  // The store is the source of truth; keep what React Flow measured and selected.
  const signature = JSON.stringify([phase.cards, first, editing]);
  useEffect(() => {
    setNodes((previous) => phase.cards.map((card) => ({
      ...previous.find((n) => n.id === card.id),
      id: card.id, type: 'card' as const, position: { x: card.x, y: card.y },
      data: { card, linking: first === card.id, editing: editing?.id === card.id ? editing.field : null },
      draggable: editing?.id === card.id ? false : undefined,
      ariaRole: 'group' as const, ariaLabel: `${cardLabels[card.type]}: ${card.title || 'Untitled'}`,
    })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, setNodes]);
  const place = (moved: { id: string; x: number; y: number }[]) => {
    const real = moved.filter((m) => { const c = phase.cards.find((x) => x.id === m.id); return c && (Math.round(m.x) !== c.x || Math.round(m.y) !== c.y); });
    if (real.length) change((now) => ({ ...now, cards: now.cards.map((card) => { const at = real.find((m) => m.id === card.id); return at ? { ...card, x: Math.round(at.x), y: Math.round(at.y) } : card; }) }));
  };
  // Arrow-key moves arrive as changes; drags are saved when they stop.
  const changed: OnNodesChange<CardNode> = (changes) => {
    onNodesChange(changes);
    place(changes.toArray().flatMap((c) => (c.type === 'position' && c.position && !c.dragging ? [{ id: c.id, ...c.position }] : [])));
  };

  /* ---------- Creating and typing ---------- */
  const createAt = (type: CardType, clientX: number, clientY: number, apart = false) => {
    const at = flow.screenToFlowPosition({ x: clientX, y: clientY });
    const card = makeCard({ type, title: '' });
    const spot = apart ? roomNear(phase.cards, { ...card, text: 'x'.repeat(60) }, at.x, at.y) : freeSpot(phase.cards, at.x - 40, at.y - 40);
    change((now) => ({ ...now, cards: [...now.cards, { ...card, ...spot }] }));
    if (apart && frame.current) {
      // Follow the new card when the nearest free place is off the screen.
      const seen = flow.flowToScreenPosition(spot), box = frame.current.getBoundingClientRect();
      if (seen.x < box.left + 70 || seen.y < box.top + 40 || seen.x + 250 > box.right || seen.y + 220 > box.bottom) void flow.setCenter(spot.x + 124, spot.y + 60, { zoom: flow.getZoom(), duration: level === 'full' ? 300 : 0 });
    }
    setTool('select');
    setFirst(null);
    setEditing({ id: card.id, field: 'title', fresh: true });
  };
  const createInView = (type: CardType) => {
    const box = frame.current!.getBoundingClientRect();
    createAt(type, box.left + box.width / 2 - 70, box.top + box.height / 2 - 60, true);
  };
  const startEdit = (id: string, field: EditField = 'title') => { if (edit) setEditing({ id, field, fresh: false }); };
  const finish = (id: string, title: string, text: string, refocus: boolean) => {
    const fresh = editing?.id === id && editing.fresh;
    setEditing((now) => (now?.id === id ? null : now));
    const now = useStore.getState().projects.find((p) => p.id === project.id);
    const card = now && phaseOf(now, phase.id).cards.find((c) => c.id === id);
    if (!card) return;
    if (fresh || title.trim() !== card.title || text.trim() !== card.text) edit!((p) => finishCard(p, id, title, text, fresh), fresh && (title.trim() || text.trim()) ? `You added “${(title.trim() || text.trim()).slice(0, 60)}”` : undefined);
    if (refocus) requestAnimationFrame(() => nodeElement(id)?.focus({ preventScroll: true }));
  };
  const stopTyping = () => { const active = document.activeElement as HTMLElement | null; if (active?.closest('.card-editor')) active.blur(); };
  const attach = async (files: Iterable<File>, at?: { x: number; y: number }) => {
    const added = await readFiles(files);
    if (!added.length) return;
    const box = frame.current!.getBoundingClientRect();
    const from = flow.screenToFlowPosition(at ?? { x: box.left + box.width / 2 - 120, y: box.top + 90 });
    edit!((p) => added.reduce((now, f, i) => {
      const row = fileRow(f);
      const card = makeCard({ type: IMAGE_TYPE.test(f.type) ? 'image' : 'file', title: f.name, id: uid(), ...(f.preview && { preview: f.preview }) });
      return editPhase({ ...now, files: [row, ...now.files] }, phase.id, (x) => ({ ...x, cards: [...x.cards, { ...card, ...freeSpot(x.cards, from.x + i * 270, from.y) }] }));
    }, p), added.length === 1 ? `You added ${added[0].name}` : `You added ${added.length} files`);
    const big = added.filter((f) => !f.source).length;
    notify(big ? 'Files over 50 MB are listed, but not kept in Svaa' : added.length === 1 ? 'File added' : `${added.length} files added`);
  };

  /* ---------- Connecting, copying, removing ---------- */
  const link = (a: string, b: string) => change((now) => join(now, a, b));
  const unlink = (a: string, b: string) => { change((now) => unjoin(now, a, b)); setLine(null); };
  const connect = (id: string) => { setTool('connect'); setFirst(id); notify('Now click the cards it belongs with. Press Esc to stop.'); };
  const copy = (ids: string[]) => {
    const twins = phase.cards.filter((c) => ids.includes(c.id)).map((c) => ({ ...structuredClone(c), id: uid(), at: Date.now(), done: false }));
    change((now) => twins.reduce((all, t) => ({ ...all, cards: [...all.cards, { ...t, ...freeSpot(all.cards, t.x + 32, t.y + 32) }] }), now));
    setTimeout(() => setNodes((all) => all.map((n) => ({ ...n, selected: twins.some((t) => t.id === n.id) }))), 60);
  };
  const remove = (ids: string[]) => {
    if (!ids.length) return;
    const back = mark();
    edit!((p) => removeCards(p, ids), ids.length === 1 ? `You removed “${phase.cards.find((c) => c.id === ids[0])?.title}”` : `You removed ${ids.length} cards`);
    notify(ids.length === 1 ? 'Card removed' : `${ids.length} cards removed`, back);
  };
  const chooseTool = (next: Tool) => { setTool(next); setFirst(null); if (next === 'connect') notify('Click cards one after another to connect them. Press Esc to stop.'); };
  const clicked = (id: string, element: Element) => {
    setLine(null);
    if (editing?.id === id || !edit) return;
    stopTyping();
    if (tool === 'connect') {
      if (first && first !== id) link(first, id);
      // Stay on, ready to chain from the card just clicked; clicking it again lets go.
      setFirst(first === id ? null : id);
      return;
    }
    const part = element.closest<HTMLElement>('[data-edit]')?.dataset.edit as EditField | undefined;
    if (part && !element.closest('a')) startEdit(id, part);
  };
  // Letting go anywhere on a card connects to it, not only on its small dot.
  const connectEnd: OnConnectEnd = (event, state) => {
    if (state.isValid || !state.fromNode) return;
    const at = 'changedTouches' in event ? event.changedTouches[0] : event;
    const over = document.elementFromPoint(at.clientX, at.clientY)?.closest<HTMLElement>('.react-flow__node')?.dataset.id;
    if (over && over !== state.fromNode.id) link(state.fromNode.id, over);
  };
  const keys = (e: KeyboardEvent) => {
    if (!edit || (e.target as Element).closest('input, textarea, select, [role=toolbar]')) return;
    const id = (e.target as Element).closest<HTMLElement>('.react-flow__node')?.dataset.id;
    const picked = nodes.filter((n) => n.selected).map((n) => n.id);
    const ids = picked.length ? picked : id ? [id] : [];
    if (e.key === 'F2' && id) { e.preventDefault(); startEdit(id); }
    if ((e.key === 'Delete' || e.key === 'Backspace')) { if (line) { const [a, b] = line.split('>'); unlink(a, b); } else if (ids.length) { e.preventDefault(); remove(ids); } }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && ids.length) { e.preventDefault(); copy(ids); }
  };
  // Esc puts a tool down, wherever focus is.
  useEffect(() => {
    if (tool === 'select') return;
    const leave = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { setTool('select'); setFirst(null); } };
    addEventListener('keydown', leave);
    return () => removeEventListener('keydown', leave);
  }, [tool]);

  /* ---------- Menus ---------- */
  const rows = (card: Card): MenuList => [
    { label: 'Edit text', icon: 'edit', onSelect: () => { handedOn.current = true; setTimeout(() => startEdit(card.id), 0); } },
    { label: 'Connect from here', icon: 'link2', onSelect: () => connect(card.id) },
    { label: 'Duplicate', icon: 'copy', onSelect: () => copy([card.id]) },
    { label: card.wide ? 'Make it narrower' : 'Make it wider', icon: card.wide ? 'shrink' : 'expand', onSelect: () => edit!((p) => editCard(p, card.id, { wide: !card.wide })) },
    ...(card.type !== 'file' && card.type !== 'image' ? [{ label: 'Turn it into', icon: 'refresh' as const, rows: addable.map(([type]) => ({ label: cardLabels[type], checked: type === card.type, onSelect: () => edit!((p) => editCard(p, card.id, { type }), type === 'decision' ? `You decided: ${card.title}` : undefined) })) }] : []),
    ...(project.phases.length > 1 ? [{ label: 'Move to phase', icon: 'arrow' as const, rows: project.phases.filter((p) => p.id !== phase.id).map((p) => ({ label: p.name, onSelect: () => { const back = mark(); edit!((x) => moveToPhase(x, card.id, p.id)); notify(`Moved to ${p.name}`, back); } })) }] : []),
    ...(neighbours(phase, card.id).length ? [{ label: 'Remove a line', icon: 'minus' as const, rows: neighbours(phase, card.id).map((c) => ({ label: `To ${c.title || 'Untitled'}`, onSelect: () => unlink(card.id, c.id) })) }] : []),
    null,
    { label: 'Delete card', icon: 'trash', danger: true, onSelect: () => remove([card.id]) },
  ];
  /** Remembers what was under the pointer. Text fields keep the browser's own menu, for copy and paste. */
  const aim = (e: { target: EventTarget; clientX: number; clientY: number; stopPropagation: () => void }) => {
    const element = e.target as Element;
    if (!edit || element.closest('input, textarea')) { e.stopPropagation(); return; }
    setTarget({ id: element.closest<HTMLElement>('.react-flow__node')?.dataset.id ?? null, x: e.clientX, y: e.clientY });
  };
  const card = phase.cards.find((c) => c.id === target.id);
  const empty: MenuList = [
    ...addable.map(([type, name, icon]) => ({ label: `Add ${name === 'idea' || name === 'open question' ? 'an' : 'a'} ${name}`, icon, onSelect: () => { handedOn.current = true; setTimeout(() => createAt(type, target.x, target.y), 0); } })),
    null, { label: 'Attach a file', icon: 'paperclip', onSelect: () => picker.current?.click() },
    ...(phase.ink.length ? [{ label: 'Clear the drawing', icon: 'drop' as const, onSelect: () => change((now) => ({ ...now, ink: [] })) }] : []),
  ];

  const point = (e: PointerEvent) => { const p = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }); return [Math.round(p.x), Math.round(p.y)]; };
  const endStroke = () => {
    const points = drawing.current;
    drawing.current = null;
    if (points && points.length > 1) change((now) => ({ ...now, ink: [...now.ink, points] }));
    setStroke(null);
  };
  const { zoom } = useViewport();
  const animate = { duration: level === 'full' ? 300 : 0 };

  const board = (
    <div ref={frame} className="flow-frame" aria-describedby={edit ? 'canvas-help' : undefined} onContextMenuCapture={aim} onPointerDownCapture={aim}
      onDoubleClick={(e) => { if (edit && (e.target as Element).classList.contains('react-flow__pane')) createAt('note', e.clientX, e.clientY); }}>
      <ReactFlow<CardNode>
        nodes={nodes} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        edges={phase.lines.map(([source, to]) => ({ id: `${source}>${to}`, source, target: to, type: 'thread', focusable: false, data: { on: line === `${source}>${to}` } }))}
        onNodesChange={changed} onNodeDragStop={(_, __, dragged) => place(dragged.map((n) => ({ id: n.id, ...n.position })))}
        onNodeClick={(e, node) => clicked(node.id, e.target as Element)} onEdgeClick={(_, e) => edit && setLine(e.id)} onPaneClick={() => { stopTyping(); setLine(null); }}
        onConnect={(c) => link(c.source, c.target)} onConnectEnd={connectEnd} connectionMode={ConnectionMode.Loose} connectionRadius={36}
        onMoveEnd={(_, view) => { if (opened.current) places.set(spot, view); }}
        nodesDraggable={!!edit && tool === 'select'} nodesConnectable={!!edit} nodesFocusable edgesFocusable={false} deleteKeyCode={null}
        /* The canvas fills the screen: scrolling pans, pinch or Ctrl+scroll zooms. */
        panOnScroll zoomOnScroll={false} zoomOnDoubleClick={false} minZoom={0.25} maxZoom={1.75} attributionPosition="bottom-left" aria-label={`${phase.name} canvas`}>
        {grid && <Background variant={BackgroundVariant.Dots} gap={24} size={1.3} />}
        <ViewportPortal><svg className="ink" aria-hidden="true">{(stroke ? [...phase.ink, stroke] : phase.ink).map((points, i) => <polyline key={i} points={points.map((p) => p.join(',')).join(' ')} />)}</svg></ViewportPortal>
      </ReactFlow>
    </div>
  );

  return (
    <ActsContext.Provider value={{ finish, rows, copy, remove, connect, unlink }}>
      <Tooltip.Provider delayDuration={150}>
        <div className={`board tool-${tool}`} onDragOver={(e) => e.preventDefault()} onDrop={(e: DragEvent) => { e.preventDefault(); if (edit) void attach(e.dataTransfer.files, { x: e.clientX, y: e.clientY }); }} onKeyDown={keys}>
          {!edit ? board : (
            <ContextMenu.Root>
              <ContextMenu.Trigger asChild>{board}</ContextMenu.Trigger>
              <ContextMenu.Portal>
                <ContextMenu.Content className="menu" collisionPadding={8} aria-label={card ? `Actions for ${card.title || 'Untitled'}` : 'Add to canvas'}
                  onCloseAutoFocus={(e) => { e.preventDefault(); if (!handedOn.current && target.id) nodeElement(target.id)?.focus({ preventScroll: true }); handedOn.current = false; }}>
                  <MenuRows kit={ContextMenu} rows={card ? rows(card) : empty} />
                </ContextMenu.Content>
              </ContextMenu.Portal>
            </ContextMenu.Root>
          )}
          {tool === 'draw' && (
            <div className="sketch-layer" aria-label="Drawing area" role="application"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = [point(e)]; setStroke(drawing.current); }}
              onPointerMove={(e) => { if (drawing.current) { drawing.current = [...drawing.current, point(e)]; setStroke(drawing.current); } }}
              onPointerUp={endStroke} onPointerCancel={endStroke} />
          )}
          {!phase.cards.length && <div className="board-empty"><p>Nothing here yet.</p>{edit && <p>Double-click anywhere to write, or drop a file.</p>}</div>}
          {edit && (
            <div className="rail" role="toolbar" aria-label="Canvas tools" aria-orientation="vertical">
              <RailButton label="Select" icon="pointer" pressed={tool === 'select'} onClick={() => chooseTool('select')} />
              <RailButton label="Connect" icon="link2" pressed={tool === 'connect'} onClick={() => chooseTool('connect')} />
              <RailButton label="Pen" icon="pen" pressed={tool === 'draw'} onClick={() => chooseTool('draw')} />
              <span className="rail-split" aria-hidden="true" />
              {addable.map(([type, name, icon]) => <RailButton key={type} label={`Add ${name}`} icon={icon} onClick={() => createInView(type)} />)}
              <RailButton label="Attach file" icon="paperclip" onClick={() => picker.current?.click()} />
            </div>
          )}
          <div className="canvas-corner" role="toolbar" aria-label="Undo and zoom">
            {edit && <><RailButton side="top" label="Undo" icon="undo" disabled={!undo} onClick={undo} /><RailButton side="top" label="Redo" icon="redo" disabled={!redo} onClick={redo} /><span className="rail-split" aria-hidden="true" /></>}
            <RailButton side="top" label="Zoom out" icon="minus" onClick={() => void flow.zoomOut(animate)} />
            <button type="button" className="tool tool-text" aria-label={`Fit to screen, now ${Math.round(zoom * 100)}%`} onClick={() => fit(animate.duration)}>{Math.round(zoom * 100)}%</button>
            <RailButton side="top" label="Zoom in" icon="plus" onClick={() => void flow.zoomIn(animate)} />
          </div>
          {edit && <p id="canvas-help" className="sr-only">Double-click to add, click text to edit, drag a dot to connect, right-click or hold for more. Keys: F2 type, Enter then arrows move, Delete removes, Control D duplicates, Control Z undoes, Shift F10 opens the menu, Escape finishes.</p>}
          <input ref={picker} type="file" multiple hidden data-testid="canvas-files" onChange={(e) => { if (e.target.files) void attach([...e.target.files]); e.target.value = ''; }} />
        </div>
      </Tooltip.Provider>
    </ActsContext.Provider>
  );
}

export const Canvas = ({ phase }: { phase: Phase }) => <ReactFlowProvider><Flow key={phase.id} phase={phase} /></ReactFlowProvider>;
