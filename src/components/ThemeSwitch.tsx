import { useAppearance } from '../lib/appearance';
import { useStore } from '../lib/store';
import { Icon } from './Icon';

/** Both themes side by side, with the current one marked. */
export function ThemeSwitch() {
  const { theme } = useAppearance();
  const setTheme = useStore((s) => s.setTheme);
  return (
    <div className="theme-switch" role="group" aria-label="Colour theme">
      {(['light', 'dark'] as const).map((mode) => {
        const label = mode === 'light' ? 'Light' : 'Dark';
        return (
          <button key={mode} type="button" aria-pressed={theme === mode} title={`${label} theme`} onClick={() => setTheme(mode)}>
            <Icon name={mode === 'light' ? 'sun' : 'moon'} size={16} />
            <span className="theme-label">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
