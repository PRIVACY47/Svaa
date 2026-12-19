import { useAppearance } from '../lib/appearance';
import { useStore } from '../lib/store';
import { Icon } from './Icon';

/** One quiet button: shows the theme you would switch to. */
export function ThemeSwitch({ withLabel = false }: { withLabel?: boolean }) {
  const { theme } = useAppearance();
  const setTheme = useStore((s) => s.setTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = next === 'dark' ? 'Dark theme' : 'Light theme';
  return (
    <button type="button" className={withLabel ? 'nav-item' : 'btn btn-ghost btn-icon'} aria-label={`Switch to ${label.toLowerCase()}`}
      title={`Switch to ${label.toLowerCase()}`} onClick={() => setTheme(next)}>
      <Icon name={next === 'dark' ? 'moon' : 'sun'} />
      {withLabel && <span>{label}</span>}
    </button>
  );
}
