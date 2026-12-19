import { Dialog } from 'radix-ui';
import { useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * Accessible dialog, drawer or side panel: traps focus, hides the page from
 * assistive technology, closes on Escape and returns focus to where it was.
 */
export function Modal({ open, onClose, title, description, variant = 'dialog', wide = false, hideHeader = false, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  variant?: 'dialog' | 'drawer' | 'side';
  wide?: boolean;
  /** Keeps the title for assistive technology but does not show it. */
  hideHeader?: boolean;
  children: ReactNode;
}) {
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  // Remember what had focus as the dialog opens: by the time Radix reports the opening, a field
  // inside with autoFocus has already taken it. Dialogs opened from shortcuts have no trigger either.
  if (open && !wasOpen.current) opener.current = document.activeElement as HTMLElement | null;
  wasOpen.current = open;
  const className = variant === 'drawer' ? 'drawer' : variant === 'side' ? 'side-panel' : `dialog ${wide ? 'dialog-wide' : ''}`;
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content
          className={className}
          onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }}
        >
          <div className={hideHeader ? 'sr-only' : 'mb-4 flex items-start justify-between gap-4'}>
            <div>
              <Dialog.Title asChild><h2>{title}</h2></Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>
            </div>
            {!hideHeader && <Dialog.Close className="btn btn-ghost btn-icon btn-sm" aria-label="Close"><Icon name="x" size={16} /></Dialog.Close>}
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
