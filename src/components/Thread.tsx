/** The Svaa mark: one unbroken line from a loose start to a clear end. */
export function LogoMark({ size = 26 }: { size?: number }) {
  // The Svaa mark: a thread that wanders from a first thought to a clear point.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path d="M7.2 20.8c1.3-4 3.2-6.5 5.6-6.5 3 0 4 4.6 7 4.6 2.3 0 3.8-2.6 4.8-6.9" fill="none" stroke="var(--on-primary)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="7.2" cy="20.8" r="1.9" fill="var(--on-primary)" />
      <circle cx="24.6" cy="12" r="2.1" fill="#22a493" />
    </svg>
  );
}

/**
 * Where a project stands: phases as quiet dots on one line. Done phases are
 * filled, the current one is ringed, later ones are hollow.
 */
export function PhaseTrack({ stages, current, onSelect, className = '' }: {
  stages: string[];
  current: number;
  onSelect?: (index: number) => void;
  className?: string;
}) {
  return (
    <ol className={`phase-track ${className}`} style={{ ['--count' as string]: stages.length }}>
      {stages.map((name, i) => {
        const state = i < current ? 'done' : i === current ? 'now' : 'later';
        const body = (
          <>
            <span className="phase-track-dot" aria-hidden="true" />
            <span className="phase-track-name">{name}</span>
          </>
        );
        return (
          <li key={`${name}-${i}`} data-state={state} aria-current={i === current ? 'step' : undefined}>
            {onSelect ? <button type="button" onClick={() => onSelect(i)}>{body}</button> : <span>{body}</span>}
          </li>
        );
      })}
    </ol>
  );
}
