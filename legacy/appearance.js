/* Set the palette before the first paint, including when opened as a local file. */
const appearance = (() => {
  const key = 'svaa.appearance';
  const system = window.matchMedia?.('(prefers-color-scheme: dark)');
  const valid = value => value === 'light' || value === 'dark';
  let preference;
  try { preference = localStorage.getItem(key); } catch { /* Storage is optional. */ }

  function apply() {
    const mode = valid(preference) ? preference : system?.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
    document.body?.classList.toggle('dark', mode === 'dark');
    document.querySelector('meta[name="theme-color"]').content = mode === 'dark' ? '#121c1d' : '#f6f7f2';
    document.querySelectorAll('[data-appearance]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.appearance === mode));
    });
    const setting = document.querySelector('[data-key="dark"]');
    if (setting) {
      setting.setAttribute('aria-checked', String(mode === 'dark'));
      setting.classList.toggle('on', mode === 'dark');
    }
  }
  function select(mode) {
    if (!valid(mode)) return;
    preference = mode;
    try { localStorage.setItem(key, mode); } catch { /* Still applies in this tab. */ }
    apply();
  }
  apply();
  system?.addEventListener?.('change', apply);
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    preference = event.newValue;
    apply();
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-appearance]');
    if (button) select(button.dataset.appearance);
  });
  return {select, get dark() { return document.documentElement.dataset.theme === 'dark'; }};
})();

function appearanceSwitch() {
  const glyphs = {
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    dark: '<path d="M20.5 14.5A8.6 8.6 0 0 1 9.5 3.5a8.6 8.6 0 1 0 11 11Z"/>'
  };
  return '<div class="appearance-switch" role="group" aria-label="Appearance">' +
    ['light','dark'].map(mode => {
      const label = mode === 'light' ? 'Light' : 'Dark';
      return `<button type="button" data-appearance="${mode}" aria-label="${label} theme" title="${label} theme" aria-pressed="${mode === document.documentElement.dataset.theme}"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${glyphs[mode]}</svg><span>${label}</span></button>`;
    }).join('') + '</div>';
}