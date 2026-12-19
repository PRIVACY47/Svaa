import { Tooltip } from 'radix-ui';
import { Icon, type IconName } from '../components/Icon';
import { addable } from './CanvasMenu';

export type Tool = 'select' | 'pan' | 'draw' | 'connect';

const tools: [Tool, string, IconName][] = [['select', 'Select', 'pointer'], ['pan', 'Pan', 'hand'], ['draw', 'Pen', 'pen'], ['connect', 'Connect', 'link2']];
const addIcons = { note: 'note', idea: 'bulb', list: 'checklist', link: 'globe' } as const;

/** An icon button whose name shows on hover and keyboard focus. */
function RailButton({ label, icon, pressed, disabled, onClick }: {
  label: string; icon: IconName; pressed?: boolean; disabled?: boolean; onClick: () => void;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button type="button" className="tool" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
          <Icon name={icon} size={18} />
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tool-tip" side="right" sideOffset={10}>{label}</Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function ToolRail({ tool, onTool, onAdd, onAttach, canUndoStroke, onUndoStroke }: {
  tool: Tool;
  onTool: (tool: Tool) => void;
  onAdd: (type: string) => void;
  onAttach: () => void;
  canUndoStroke: boolean;
  onUndoStroke: () => void;
}) {
  return (
    <Tooltip.Provider delayDuration={150}>
      <div className="rail" role="toolbar" aria-label="Canvas tools" aria-orientation="vertical">
        {tools.map(([key, label, icon]) => <RailButton key={key} label={label} icon={icon} pressed={tool === key} onClick={() => onTool(key)} />)}
        {tool === 'draw' && <RailButton label="Undo stroke" icon="undo" disabled={!canUndoStroke} onClick={onUndoStroke} />}
        <span className="rail-split" aria-hidden="true" />
        {addable.map(([type, label]) => <RailButton key={type} label={`Add ${label}`} icon={addIcons[type]} onClick={() => onAdd(type)} />)}
        <RailButton label="Attach file" icon="paperclip" onClick={onAttach} />
      </div>
    </Tooltip.Provider>
  );
}
