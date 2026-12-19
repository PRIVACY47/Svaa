import { ContextMenu } from 'radix-ui';
import { Icon } from '../components/Icon';
import type { Card } from '../lib/types';
import { cardLabels } from './context';

export const addable = [['note', 'note'], ['idea', 'idea'], ['list', 'checklist'], ['link', 'link']] as const;
const switchable = ['note', 'idea', 'decision', 'list', 'link'];

export interface CardActions {
  edit: () => void;
  connect: () => void;
  form: () => void;
  retype: (type: string) => void;
  remove: () => void;
}

/** The right-click (or long-press) menu. Everything here is also reachable without it. */
export function CanvasMenu({ card, onAdd, onAttach, actions }: {
  card: Card | null;
  onAdd: (type: string) => void;
  onAttach: () => void;
  actions: CardActions;
}) {
  if (!card) {
    return (
      <>
        {addable.map(([type, label]) => (
          <ContextMenu.Item key={type} className="menu-item" onSelect={() => onAdd(type)}>Add {label} here</ContextMenu.Item>
        ))}
        <ContextMenu.Separator className="menu-line" />
        <ContextMenu.Item className="menu-item" onSelect={onAttach}>Attach file…</ContextMenu.Item>
      </>
    );
  }
  const plan = card.type === 'plan';
  return (
    <>
      <ContextMenu.Item className="menu-item" onSelect={plan ? actions.form : actions.edit}>{plan ? 'Edit next steps' : 'Edit text'}</ContextMenu.Item>
      <ContextMenu.Item className="menu-item" onSelect={actions.connect}>Connect from here</ContextMenu.Item>
      {!plan && <ContextMenu.Item className="menu-item" onSelect={actions.form}>All card options…</ContextMenu.Item>}
      {switchable.includes(card.type) && (
        <>
          <ContextMenu.Separator className="menu-line" />
          <ContextMenu.Label className="menu-label">Card type</ContextMenu.Label>
          <ContextMenu.RadioGroup value={card.type} onValueChange={actions.retype}>
            {switchable.map((type) => (
              <ContextMenu.RadioItem key={type} value={type} className="menu-item">
                {cardLabels[type]}<ContextMenu.ItemIndicator aria-hidden="true"><Icon name="check" size={14} /></ContextMenu.ItemIndicator>
              </ContextMenu.RadioItem>
            ))}
          </ContextMenu.RadioGroup>
        </>
      )}
      {!plan && (
        <>
          <ContextMenu.Separator className="menu-line" />
          <ContextMenu.Item className="menu-item menu-danger" onSelect={actions.remove}>Delete card</ContextMenu.Item>
        </>
      )}
    </>
  );
}
