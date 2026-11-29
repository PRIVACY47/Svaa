import { MotionConfig } from 'motion/react';
import { Outlet, useLocation } from 'react-router';
import { useAppearance } from '../lib/appearance';
import { usePointerEffects } from '../lib/pointerFx';
import { Ambient } from './Ambient';
import { Toasts } from './Toasts';

/** Things every screen needs, with or without the sidebar. */
export function Root() {
  const { motion: level } = useAppearance();
  // The landing page has its own 3D scene and effects.
  const landing = useLocation().pathname === '/';
  usePointerEffects(landing ? 'off' : level);
  return (
    <MotionConfig reducedMotion={level === 'off' ? 'always' : 'never'} transition={level === 'off' ? { duration: 0 } : undefined}>
      <div className="backdrop" aria-hidden="true" />
      {!landing && <Ambient level={level} />}
      <Outlet />
      <Toasts />
    </MotionConfig>
  );
}
