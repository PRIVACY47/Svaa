import { useEffect, useState } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { Modal } from '../components/Modal';
import { useStore } from '../lib/store';
import type { Project } from '../lib/types';

const kind = (name: string): [IconName, string] => {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return ['image', 'Image'];
  if (ext === 'pdf') return ['doc', 'PDF'];
  if (['doc', 'docx', 'txt', 'md'].includes(ext)) return ['doc', 'Document'];
  return ['paperclip', ext ? ext.toUpperCase() : 'File'];
};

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
    <section className="view-page" aria-labelledby="library-title">
      <header className="view-head">
        <div>
          <p className="eyebrow">{project.title}</p>
          <h2 id="library-title" className="view-title">Library</h2>
          <p className="sub">Every file in this project, wherever it sits on a canvas.</p>
        </div>
        <label className="btn btn-primary file-button"><Icon name="upload" size={15} /> Add files
          <input type="file" multiple className="sr-only" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
        </label>
      </header>
      <ul className="file-list">
        {project.files.map((f, i) => {
          const [icon, type] = kind(f[0]);
          return (
            <li key={f[0] + i} data-file={i} tabIndex={wanted === String(i) ? -1 : undefined} className={wanted === String(i) ? 'highlight' : ''}>
              <span className="file-icon" aria-hidden="true"><Icon name={icon} size={17} /></span>
              <div className="min-w-0 flex-1">
                <strong className="block truncate font-medium">{f[0]}</strong>
                <span className="text-xs text-muted">{type} · {f[1]} · {f[2]}</span>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" aria-label={`Preview ${f[0]}`} onClick={() => setPreview(f)}>Preview</button>
            </li>
          );
        })}
        {!project.files.length && <li className="empty">No files yet. Attach one here or with the paperclip on a canvas.</li>}
      </ul>
      <Modal open={!!preview} onClose={() => setPreview(null)} title="File preview" description="Project library">
        <div className="flex items-center gap-3">
          <span className="file-icon" aria-hidden="true"><Icon name={kind(preview?.[0] ?? '')[0]} size={17} /></span>
          <div className="min-w-0"><h3 className="break-words font-medium">{preview?.[0]}</h3><p className="text-sm text-muted">{preview?.[1]} · {preview?.[2]}</p></div>
        </div>
        <p className="mt-4 text-sm text-muted">This demo shows where a file sits and its details. It does not open file contents.</p>
      </Modal>
    </section>
  );
}
