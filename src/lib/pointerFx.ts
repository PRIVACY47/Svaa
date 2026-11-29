import { useEffect } from 'react';
import type { Motion } from './store';

const MAGNETIC = '.btn-primary';
const TILT = 'a.card, .tile, [data-tilt]';

/**
 * Cursor light, magnetic primary buttons and 3D card tilt, from one listener.
 * Only with Full motion and a mouse; touch and keyboard users lose nothing.
 */
export function usePointerEffects(level: Motion) {
  useEffect(() => {
    if (level !== 'full' || !matchMedia('(pointer: fine)').matches) return;
    const root = document.documentElement;
    const backdrop = document.querySelector<HTMLElement>('.backdrop');
    let magnet: HTMLElement | null = null;
    let tilted: HTMLElement | null = null;
    let frame = 0;

    const releaseMagnet = () => { magnet?.style.removeProperty('translate'); magnet = null; };
    const releaseTilt = () => { tilted?.style.removeProperty('--rx'); tilted?.style.removeProperty('--ry'); tilted = null; };

    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Set on the backdrop only, so a mouse move does not restyle the whole page.
        backdrop?.style.setProperty('--mx', `${e.clientX}px`);
        backdrop?.style.setProperty('--my', `${e.clientY}px`);
        const target = e.target as Element;

        const button = target.closest?.<HTMLElement>(MAGNETIC) ?? null;
        if (button !== magnet) releaseMagnet();
        if (button) {
          magnet = button;
          const box = button.getBoundingClientRect();
          // At most a few pixels, so the button never escapes the pointer.
          button.style.translate = `${((e.clientX - box.left) / box.width - 0.5) * 8}px ${((e.clientY - box.top) / box.height - 0.5) * 6}px`;
        }

        const card = target.closest?.<HTMLElement>(TILT) ?? null;
        if (card !== tilted) releaseTilt();
        if (card) {
          tilted = card;
          const box = card.getBoundingClientRect();
          card.style.setProperty('--rx', `${(0.5 - (e.clientY - box.top) / box.height) * 7}deg`);
          card.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 7}deg`);
        }
      });
    };

    root.classList.add('pointer-fx');
    addEventListener('pointermove', move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', move);
      releaseMagnet();
      releaseTilt();
      root.classList.remove('pointer-fx');
    };
  }, [level]);
}
