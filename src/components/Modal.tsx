import { Dialog } from 'radix-ui';
import { useRef, type ReactNode } from 'react';

/**
 * Accessible dialog or side drawer: traps focus, hides the page from assistive
 * technology, closes on Escape and returns focus to where it was.
 */
export function Modal({ open, onClose, title, description, variant = 'dialog', children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  variant?: 'dialog' | 'drawer' | 'side';
  children: ReactNode;
}) {
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content
          className={variant === 'drawer' ? 'drawer' : variant === 'side' ? 'side-panel' : 'dialog card card-glow'}
          // Dialogs opened from shortcuts have no trigger, so remember the focus ourselves.
          onOpenAutoFocus={() => { opener.current = document.activeElement as HTMLElement | null; }}
          onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }}
        >
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title asChild><h2 className="m-0">{title}</h2></Dialog.Title>
              <Dialog.Description className="m-0 mt-1 text-sm text-muted">{description}</Dialog.Description>
            </div>
            <Dialog.Close className="btn btn-icon" aria-label="Close">×</Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
