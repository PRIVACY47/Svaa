import { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { useStore } from '../lib/store';
import type { Project } from '../lib/types';

export function Library({ project, wanted }: { project: Project; wanted: string | null }) {
  const { updateProject, notify } = useStore.getState();
  const [preview, setPreview] = useState<string[] | null>(null);

  useEffect(() => {
    if (wanted === null) return;
    const timer = setTimeout(() => document.querySelector<HTMLElement>(`[data-file="${CSS.escape(wanted)}"]`)?.focus(), 450);
    return () => clearTimeout(timer);
  }, [wanted]);

  const add = (files: FileList) => {
    const rows = [...files].map((f) => [f.name, `${(f.size / 1024).toFixed(0)} KB`, 'You · Just now']);
    updateProject(project.id, (p) => ({ ...p, files: [...rows, ...p.files] }));
    notify('Files placed in the project. The demo keeps their names only.');
  };

  return (
    <section aria-labelledby="library-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="library-title" className="m-0">Project library</h2>
        <label className="btn btn-primary file-button">+ Add file
          <input type="file" multiple className="sr-only" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
        </label>
      </div>
      <ul className="card m-0 list-none px-5 py-1">
        {project.files.map((f, i) => (
          <li key={f[0] + i} data-file={i} tabIndex={wanted === String(i) ? -1 : undefined}
            className={`flex flex-wrap items-center justify-between gap-3 border-b border-line py-4 last:border-0 ${wanted === String(i) ? 'highlight' : ''}`}>
            <div className="min-w-0">
              <strong className="block break-words">{f[0]}</strong>
              <span className="text-sm text-muted">{f[1]} · {f[2]}</span>
            </div>
            <button type="button" className="btn" aria-label={`Preview ${f[0]}`} onClick={() => setPreview(f)}>Preview</button>
          </li>
        ))}
        {!project.files.length && <li className="py-4 text-muted">No files yet.</li>}
      </ul>
      <Modal open={!!preview} onClose={() => setPreview(null)} title="File preview" description="Project library">
        <h3 className="break-words">{preview?.[0]}</h3>
        <p className="text-muted">{preview?.[1]} · {preview?.[2]}</p>
        <p className="text-sm text-muted">This demo shows where a file sits and its details. It does not open file contents.</p>
      </Modal>
    </section>
  );
}
