import { motion } from 'motion/react';
import type { WorkStyle } from '../lib/types';

type Kind = 'bar' | 'card' | 'focus' | 'line' | 'node' | 'tile';
type Block = [x: number, y: number, w: number, h: number, kind: Kind, opacity?: number];
type Layout = 'standard' | WorkStyle;

/*
 * The same six pieces rearrange themselves for each work style, so the change
 * from one answer to the next reads as one calm movement. Units are percent.
 */
const layouts: Record<Layout, Block[]> = {
  standard: [[4, 6, 92, 10, 'bar'], [4, 22, 29, 32, 'card'], [35.5, 22, 29, 32, 'card'], [67, 22, 29, 32, 'card'], [4, 60, 92, 13, 'line'], [4, 78, 60, 13, 'line']],
  lightning: [[4, 6, 60, 46, 'focus'], [68, 6, 28, 13, 'line'], [68, 22.5, 28, 13, 'line'], [68, 39, 28, 13, 'line'], [4, 58, 44, 36, 'card'], [52, 58, 44, 36, 'card']],
  deep: [[4, 6, 62, 88, 'focus'], [70, 6, 26, 22, 'card'], [70, 33, 26, 10, 'line'], [70, 47, 26, 10, 'line', 0.7], [70, 61, 26, 10, 'line', 0.45], [70, 75, 26, 10, 'line', 0.25]],
  branching: [[4, 41, 22, 18, 'focus'], [39, 8, 24, 15, 'node'], [39, 42.5, 24, 15, 'node'], [39, 77, 24, 15, 'node'], [74, 8, 22, 15, 'node', 0.8], [74, 77, 22, 15, 'node', 0.8]],
  visual: [[4, 6, 29, 42, 'tile'], [35.5, 6, 29, 42, 'tile'], [67, 6, 29, 42, 'tile'], [4, 52, 29, 42, 'tile'], [35.5, 52, 29, 42, 'tile'], [67, 52, 29, 42, 'tile']],
  organizer: [[16, 12, 68, 46, 'focus'], [16, 64, 68, 11, 'line'], [16, 80, 68, 9, 'line', 0.4], [16, 80, 68, 9, 'line', 0], [16, 80, 68, 9, 'line', 0], [16, 80, 68, 9, 'line', 0]],
};

/** Branch lines for the branching layout, in the same percent units. */
const branches = ['M26 50 C33 50 32 15.5 39 15.5', 'M26 50 L39 50', 'M26 50 C33 50 32 84.5 39 84.5', 'M63 15.5 L74 15.5', 'M63 84.5 L74 84.5'];
const progress = [72, 40, 88, 25, 56, 64];

export function StyleSketch({ style, label }: { style: WorkStyle | null; label?: string }) {
  const layout = layouts[style ?? 'standard'];
  return (
    <div className="sketch" role="img" aria-label={label ?? 'A sketch of your Home layout'}>
      <svg className="sketch-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {branches.map((d) => (
          <motion.path key={d} d={d} fill="none" stroke="var(--line-strong)" strokeWidth="0.6" vectorEffect="non-scaling-stroke"
            initial={false} animate={{ pathLength: style === 'branching' ? 1 : 0, opacity: style === 'branching' ? 1 : 0 }}
            transition={{ duration: 0.7, delay: style === 'branching' ? 0.25 : 0 }} />
        ))}
      </svg>
      {layout.map(([x, y, w, h, kind, opacity = 1], i) => (
        <motion.div key={i} className={`sketch-block sketch-${kind}`} initial={false}
          animate={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, opacity }}
          transition={{ type: 'spring', stiffness: 110, damping: 20, mass: 0.9, delay: i * 0.03 }}>
          {kind === 'focus' && <span className="sketch-dot" />}
          {kind !== 'bar' && <i style={{ width: kind === 'node' ? '70%' : '62%' }} />}
          {(kind === 'card' || kind === 'focus' || kind === 'tile') && <i style={{ width: '38%' }} />}
          {kind === 'tile' && <b><span style={{ width: `${progress[i]}%` }} /></b>}
        </motion.div>
      ))}
    </div>
  );
}
