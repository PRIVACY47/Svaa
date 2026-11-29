import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, Navigate, RouterProvider } from 'react-router';
import { Root } from './components/Root';
import { Shell } from './components/Shell';
import { Home } from './pages/Home';
import { Ideas } from './pages/Ideas';
import { Modes } from './pages/Modes';
import { NewProject } from './pages/NewProject';
import { People } from './pages/People';
import { Preferences } from './pages/Preferences';
import { Projects } from './pages/Projects';
import { Setup } from './pages/Setup';
import './styles/index.css';
import './styles/stage2.css';
import './styles/stage3.css';
import './styles/future.css';
import './styles/workspace.css';

const ProjectPage = lazy(() => import('./pages/ProjectPage').then((m) => ({ default: m.ProjectPage })));
const Landing = lazy(() => import('./pages/Landing').then((m) => ({ default: m.Landing })));

// Hash routes keep the original links, such as #/home, working.
const router = createHashRouter([
  {
    element: <Root />,
    children: [
      { path: '/setup', element: <Setup /> },
      {
        element: <Shell />,
        children: [
          { path: '/home', element: <Home /> },
          { path: '/style', element: <Modes /> },
          { path: '/settings', element: <Preferences /> },
          { path: '/new', element: <NewProject /> },
          { path: '/thoughts', element: <Ideas /> },
          { path: '/projects', element: <Projects /> },
          { path: '/people', element: <People /> },
          { path: '/project/:id/:tab?', element: <Suspense fallback={<p role="status">Opening the project…</p>}><ProjectPage /></Suspense> },
        ],
      },
      { path: '/', element: <Suspense fallback={null}><Landing /></Suspense> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
