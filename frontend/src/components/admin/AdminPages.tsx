import { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { slugify } from '@/lib/format';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import type { ContentPage } from '@/lib/types';
import { LoadError, Spinner } from '@/components/feedback';
import { cardCls, Field, IconButton, inputCls, Modal, NumberInput, PageHeader, primaryBtn, secondaryBtn, StatusPill, Toggle, useAction } from './ui';

const emptyPage: ContentPage = { id: '', slug: '', title: '', body: '', metaTitle: '', metaDescription: '', noindex: false, active: true, showInFooter: true, sortOrder: 0 };

export function AdminPages() {
  const { data: pages, error, reload } = useLoad(api.adminListPages);
  const { reload: reloadStore } = useSettings();
  const [editing, setEditing] = useState<ContentPage | null>(null);
  const { busy, run } = useAction();

  const persist = async (action: () => Promise<unknown>, message: string) => {
    const ok = await run(action, message);
    if (ok) {
      reload();
      reloadStore().catch(() => undefined); // The footer lists these pages.
    }
    return ok;
  };
  const patch = (changes: Partial<ContentPage>) => setEditing((p) => p && { ...p, ...changes });

  if (error && !pages) return <LoadError message={error} onRetry={reload} />;
  if (!pages) return <Spinner />;

  return (
    <div className="space-y-5">
      <PageHeader title="Pages" text="Terms, policies, guides and other content">
        <button onClick={() => setEditing(emptyPage)} className={primaryBtn}><Plus className="w-4 h-4" /> Add Page</button>
      </PageHeader>

      <div className={`${cardCls} divide-y divide-white/5`}>
        {pages.map((p) => (
          <div key={p.id} className="flex items-center gap-3 px-5 py-3">
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white text-sm truncate">{p.title}</p>
              <p className="text-xs text-slate-500 truncate">/page/{p.slug}{p.noindex && ' · hidden from search engines'}</p>
            </div>
            <StatusPill on={p.active} onLabel="Live" offLabel="Hidden" label={`Toggle ${p.title}`} onClick={() => persist(() => api.adminSavePage({ ...p, active: !p.active }), 'Page updated.')} />
            {p.active && (
              <a href={`/page/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`View ${p.title}`} className="p-2 rounded-lg text-slate-400 hover:text-white">
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <IconButton label={`Edit ${p.title}`} onClick={() => setEditing(p)}><Pencil className="w-4 h-4" /></IconButton>
            <IconButton
              label={`Delete ${p.title}`}
              danger
              onClick={() => window.confirm(`Delete "${p.title}"? This cannot be undone.`) && persist(() => api.adminDeletePage(p.id), 'Page deleted.')}
            >
              <Trash2 className="w-4 h-4" />
            </IconButton>
          </div>
        ))}
        {pages.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">No pages yet.</p>}
      </div>

      {editing && (
        <Modal
          wide
          title={editing.id ? `Edit: ${editing.title}` : 'Add Page'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className={secondaryBtn}>Cancel</button>
              <button
                disabled={busy || !editing.title.trim() || !editing.slug || !editing.body.trim()}
                onClick={async () => (await persist(() => api.adminSavePage(editing), 'Page saved.')) && setEditing(null)}
                className={primaryBtn}
              >
                {busy ? 'Saving…' : 'Save Page'}
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Title">
                <input
                  value={editing.title}
                  onChange={(e) => patch({ title: e.target.value, ...(!editing.id && editing.slug === slugify(editing.title) ? { slug: slugify(e.target.value) } : {}) })}
                  className={inputCls}
                />
              </Field>
              <Field label="Slug (URL)">
                <input value={editing.slug} onChange={(e) => patch({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} className={inputCls} />
              </Field>
            </div>
            <Field label="Content" help="Markdown: ## Heading, **bold**, - list, [link](/games)">
              <textarea value={editing.body} onChange={(e) => patch({ body: e.target.value })} rows={12} className={`${inputCls} font-mono`} />
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="SEO title (optional)"><input value={editing.metaTitle} maxLength={160} onChange={(e) => patch({ metaTitle: e.target.value })} className={inputCls} /></Field>
              <Field label="Order"><NumberInput value={editing.sortOrder} min={0} step={1} onChange={(sortOrder) => patch({ sortOrder })} /></Field>
            </div>
            <Field label="SEO description (optional)"><textarea value={editing.metaDescription} maxLength={320} rows={2} onChange={(e) => patch({ metaDescription: e.target.value })} className={inputCls} /></Field>
            <div className="flex flex-wrap gap-5">
              <Toggle label="Published" checked={editing.active} onChange={(active) => patch({ active })} />
              <Toggle label="Show in footer" checked={editing.showInFooter} onChange={(showInFooter) => patch({ showInFooter })} />
              <Toggle label="Hide from search engines" checked={editing.noindex} onChange={(noindex) => patch({ noindex })} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
