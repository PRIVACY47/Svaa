import { MotionConfig } from 'motion/react';
import { Outlet } from 'react-router';
import { useAppearance } from '../lib/appearance';
import { Toasts } from './Toasts';

/** Things every screen needs, with or without the sidebar. */
export function Root() {
  const { motion: level } = useAppearance();
  return (
    <MotionConfig reducedMotion={level === 'off' ? 'always' : 'never'} transition={level === 'off' ? { duration: 0 } : undefined}>
      <Outlet />
      <Toasts />
    </MotionConfig>
  );
}
