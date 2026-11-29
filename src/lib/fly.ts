import type { Motion } from './store';

/**
 * Sends a decorative copy of `from` to `to`. Only in Full motion, never blocks
 * input, and the result is the same without it.
 */
export function fly(level: Motion, from: Element | null, to: Element | null, delay = 0) {
  if (level !== 'full' || !from || !to) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('id');
  ghost.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('inert', '');
  ghost.className += ' flying';
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const animation = ghost.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 60}px) scale(.7) rotate(-3deg)`, opacity: 0.95, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0 },
    ],
    { duration: 750, delay, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' },
  );
  animation.onfinish = animation.oncancel = () => ghost.remove();
}
