import { useMotionLevel } from '../lib/appearance';
import { useStore } from '../lib/store';

/** A visible way to stop all movement, wherever things move on their own. */
export function MotionToggle() {
  const level = useMotionLevel();
  const setMotion = useStore((s) => s.setMotion);
  const moving = level === 'full';
  const label = moving ? 'Pause motion' : 'Play motion';
  return (
    <button type="button" className="btn btn-icon" aria-label={label} title={label} onClick={() => setMotion(moving ? 'off' : 'full')}>
      <span aria-hidden="true">{moving ? '❚❚' : '▶'}</span>
    </button>
  );
}
