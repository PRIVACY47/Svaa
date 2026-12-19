import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, Navigate, RouterProvider } from 'react-router';
import { Root } from './components/Root';
import './styles/index.css';
import './styles/pages.css';
import './styles/workspace.css';

// Each screen is downloaded when first visited.
const shell = () => import('./components/Shell').then((m) => ({ Component: m.Shell }));
const home = () => import('./pages/Home').then((m) => ({ Component: m.Home }));
const project = () => import('./pages/ProjectPage').then((m) => ({ Component: m.ProjectPage }));

// A direct visit to a project starts fetching it at once, without waiting for the router.
if (import.meta.env.VITE_SITE_ONLY !== 'true' && location.hash.startsWith('#/project/')) void project();

// The public site is built without the app (npm run build:site). An old link into it says it's coming soon.
const siteOnly = import.meta.env.VITE_SITE_ONLY === 'true';
const closed = ['/setup', '/home', '/style', '/settings', '/new', '/thoughts', '/notes', '/projects', '/people', '/project/*'];

// Hash routes keep the original links, such as #/home, working.
const router = createHashRouter([
  {
    element: <Root />,
    HydrateFallback: () => <p role="status" className="sr-only">Loading Svaa…</p>,
    children: [
      {
        // The public site: Home, Features, Pricing, About and the Blog share one header and footer.
        lazy: () => import('./site/Site').then((m) => ({ Component: m.Site })),
        children: [
          { path: '/', lazy: () => import('./site/Home').then((m) => ({ Component: m.Home })) },
          { path: '/v1', lazy: () => import('./site/Home').then((m) => ({ Component: m.Home })) },
          { path: '/v2', lazy: () => import('./site/HomeSky').then((m) => ({ Component: m.HomeSky })) },
          { path: '/features', lazy: () => import('./site/Features').then((m) => ({ Component: m.Features })) },
          { path: '/pricing', lazy: () => import('./site/Pricing').then((m) => ({ Component: m.Pricing })) },
          { path: '/about', lazy: () => import('./site/About').then((m) => ({ Component: m.About })) },
          { path: '/blog', lazy: () => import('./site/Blog').then((m) => ({ Component: m.Blog })) },
          { path: '/blog/:slug', lazy: () => import('./site/Blog').then((m) => ({ Component: m.Post })) },
          { path: '/coming-soon', lazy: () => import('./site/Soon').then((m) => ({ Component: m.Soon })) },
        ],
      },
      ...(siteOnly ? closed.map((path) => ({ path, element: <Navigate to="/coming-soon" replace /> })) : [{ path: '/setup', lazy: () => import('./pages/Setup').then((m) => ({ Component: m.Setup })) },
      {
        lazy: shell,
        children: [
          { path: '/home', lazy: home },
          { path: '/style', lazy: () => import('./pages/Modes').then((m) => ({ Component: m.Modes })) },
          { path: '/settings', lazy: () => import('./pages/Preferences').then((m) => ({ Component: m.Preferences })) },
          { path: '/new', lazy: () => import('./pages/NewProject').then((m) => ({ Component: m.NewProject })) },
          { path: '/thoughts', lazy: () => import('./pages/Ideas').then((m) => ({ Component: m.Ideas })) },
          { path: '/notes', lazy: () => import('./pages/Notetaker').then((m) => ({ Component: m.Notetaker })) },
          { path: '/projects', lazy: () => import('./pages/Projects').then((m) => ({ Component: m.Projects })) },
          { path: '/people', lazy: () => import('./pages/People').then((m) => ({ Component: m.People })) },
          { path: '/project/:id/:tab?', lazy: project },
        ],
      }]),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
