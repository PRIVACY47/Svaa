import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, Navigate, RouterProvider } from 'react-router';
import { Root } from './components/Root';
import './styles/index.css';
import './styles/stage2.css';
import './styles/stage3.css';
import './styles/future.css';
import './styles/workspace.css';

// Each screen is downloaded when first visited.
const shell = () => import('./components/Shell').then((m) => ({ Component: m.Shell }));
const home = () => import('./pages/Home').then((m) => ({ Component: m.Home }));
const project = () => import('./pages/ProjectPage').then((m) => ({ Component: m.ProjectPage }));

// A direct visit to a project starts fetching it at once, without waiting for the router.
if (location.hash.startsWith('#/project/')) void project();

// Hash routes keep the original links, such as #/home, working.
const router = createHashRouter([
  {
    element: <Root />,
    HydrateFallback: () => <p role="status" className="sr-only">Loading Svaa…</p>,
    children: [
      { path: '/', lazy: () => import('./pages/Landing').then((m) => ({ Component: m.Landing })) },
      { path: '/setup', lazy: () => import('./pages/Setup').then((m) => ({ Component: m.Setup })) },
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
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
