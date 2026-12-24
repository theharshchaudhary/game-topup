import { useMemo, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { ICONS } from '@/lib/icons';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import type { SettingField, SettingsGroup, SettingValue } from '@/lib/types';
import { LoadError, Spinner } from '@/components/feedback';
import { cardCls, Field, IconButton, ImageInput, inputCls, LinesInput, NumberInput, PageHeader, primaryBtn, secondaryBtn, Toggle, useAction } from './ui';

type Row = Record<string, string | number | boolean>;

/** Settings screens are drawn from the field list the server sends, see backend/config/store.php. */
export function AdminSettings({ group: selected }: { group?: string }) {
  const { data: groups, error, reload } = useLoad(api.adminSettings);

  if (error && !groups) return <LoadError message={error} onRetry={reload} />;
  if (!groups) return <Spinner />;

  const group = groups.find((g) => g.key === selected) ?? groups[0];
  return (
    <div className="space-y-5">
      <PageHeader title="Settings" text="Changes appear in the store as soon as you save" />
      <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Settings sections">
        {groups.map((g) => (
          <a
            key={g.key}
            href={`/admin/settings/${g.key}`}
            aria-current={g.key === group.key ? 'page' : undefined}
            className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              g.key === group.key ? 'bg-brand-400 text-brand-950' : 'bg-slate-900 text-slate-400 border border-white/10 hover:text-white'
            }`}
          >
            {g.label}
          </a>
        ))}
      </nav>
      <GroupForm key={group.key} group={group} onSaved={reload} />
      {group.key === 'mail' && <MailTools />}
      {group.key === 'seo' && <IndexingTools key={JSON.stringify(group.values)} />}
    </div>
  );
}

function GroupForm({ group, onSaved }: { group: SettingsGroup; onSaved: () => void }) {
  const [values, setValues] = useState(group.values);
  const [fields, setFields] = useState(group.fields);
  const { reload: reloadStore } = useSettings();
  const { busy, run } = useAction();

  const sections = useMemo(() => {
    const map = new Map<string, SettingField[]>();
    for (const f of fields) map.set(f.section ?? '', [...(map.get(f.section ?? '') ?? []), f]);
    return [...map.entries()];
  }, [fields]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await run(async () => {
      const saved = await api.adminSaveSettings(group.key, values);
      setValues(saved.values);
      setFields(saved.fields);
      onSaved();
      await reloadStore();
    }, `${group.label} saved.`);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {group.help && <p className="text-sm text-slate-400 bg-slate-900/60 border border-white/5 rounded-xl px-4 py-3 break-words">{group.help}</p>}
      {sections.map(([name, sectionFields]) => (
        <section key={name} className={`${cardCls} p-6 space-y-5`}>
          {name && <h2 className="text-sm font-bold text-white">{name}</h2>}
          {sectionFields.map((f) => (
            <SettingInput key={f.key} field={f} value={values[f.key]} onChange={(v) => setValues((prev) => ({ ...prev, [f.key]: v }))} />
          ))}
        </section>
      ))}
      <div className="sticky bottom-4 flex justify-end">
        <button type="submit" disabled={busy} className={`${primaryBtn} shadow-xl`}>{busy ? 'Saving…' : 'Save Changes'}</button>
      </div>
    </form>
  );
}

function SettingInput({ field, value, onChange }: { field: SettingField; value: SettingValue; onChange: (v: SettingValue) => void }) {
  const { label, help } = field;
  switch (field.type) {
    case 'boolean':
      return <Toggle label={label} help={help} checked={value as boolean} onChange={onChange} />;
    case 'image':
      return <ImageInput label={label} help={help} value={value as string} onChange={onChange} />;
    case 'list':
      return <ListInput field={field} rows={value as Row[]} onChange={onChange} />;
    case 'number':
      return (
        <Field label={label} help={help}>
          <NumberInput value={value as number} min={field.min} max={field.max} step={field.integer ? 1 : 'any'} onChange={onChange} />
        </Field>
      );
    case 'tags':
      return (
        <Field label={label} help={help}>
          <LinesInput value={value as string[]} onChange={onChange} />
        </Field>
      );
    case 'select':
      return (
        <Field label={label} help={help}>
          <select value={value as string} onChange={(e) => onChange(e.target.value)} className={inputCls}>
            {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
      );
    case 'icon':
      return (
        <Field label={label} help={help}>
          <select value={value as string} onChange={(e) => onChange(e.target.value)} className={inputCls}>
            {Object.keys(ICONS).map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </Field>
      );
    case 'color':
      return (
        <Field label={label} help={help}>
          <span className="flex gap-2">
            <input type="color" value={value as string} onChange={(e) => onChange(e.target.value)} aria-label={`${label} picker`} className="w-12 h-11 rounded-lg bg-slate-950 border border-white/10 p-1 cursor-pointer" />
            <input value={value as string} onChange={(e) => onChange(e.target.value)} className={inputCls} />
          </span>
        </Field>
      );
    case 'textarea':
    case 'markdown':
      return (
        <Field label={label} help={help}>
          <textarea
            value={value as string}
            rows={field.type === 'markdown' ? 9 : 3}
            maxLength={field.max}
            required={field.required}
            onChange={(e) => onChange(e.target.value)}
            className={`${inputCls} ${field.type === 'markdown' ? 'font-mono' : ''}`}
          />
        </Field>
      );
    case 'secret':
      return (
        <Field label={label} help={help}>
          <input
            type="password"
            value={value as string}
            onChange={(e) => onChange(e.target.value)}
            autoComplete="new-password"
            placeholder={field.isSet ? 'Saved. Leave empty to keep it.' : ''}
            className={inputCls}
          />
        </Field>
      );
    default:
      return (
        <Field label={label} help={help}>
          <input value={value as string} maxLength={field.max ?? 255} required={field.required} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        </Field>
      );
  }
}

function ListInput({ field, rows, onChange }: { field: SettingField; rows: Row[]; onChange: (rows: Row[]) => void }) {
  const fields = field.fields ?? [];
  const move = (i: number, by: number) => {
    const next = [...rows];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <div>
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{field.label}</p>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex items-end gap-2 bg-slate-950/50 border border-white/5 rounded-xl p-3">
            <div className="flex-1 grid sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3">
              {fields.map((f) => (
                <SettingInput
                  key={f.key}
                  field={f}
                  value={row[f.key]}
                  onChange={(v) => onChange(rows.map((r, j) => (j === i ? { ...r, [f.key]: v as string } : r)))}
                />
              ))}
            </div>
            <div className="flex shrink-0">
              {i > 0 && <IconButton label="Move up" onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></IconButton>}
              {i < rows.length - 1 && <IconButton label="Move down" onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></IconButton>}
              <IconButton label="Remove" danger onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4" /></IconButton>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...rows, Object.fromEntries(fields.map((f) => [f.key, f.default as string]))])}
        className="mt-2 flex items-center gap-1 text-xs font-bold text-brand-400 hover:text-brand-300"
      >
        <Plus className="w-3.5 h-3.5" /> Add
      </button>
      {field.help && <p className="text-xs text-slate-500 mt-1.5">{field.help}</p>}
    </div>
  );
}

function MailTools() {
  const [to, setTo] = useState('');
  const { busy, run } = useAction();
  const { data: logs, reload } = useLoad(api.adminMailLogs);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    await run(() => api.adminTestMail(to), `Test email sent to ${to}.`);
    reload();
  };

  return (
    <div className={`${cardCls} p-6 space-y-5`}>
      <form onSubmit={send} className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <Field label="Send a test email to" help="Uses the saved settings, so save first.">
            <input type="email" required value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} />
          </Field>
        </div>
        <button type="submit" disabled={busy} className={`${secondaryBtn} mb-6`}>{busy ? 'Sending…' : 'Send Test'}</button>
      </form>
      <div>
        <h2 className="text-sm font-bold text-white mb-2">Recent emails</h2>
        <ul className="divide-y divide-white/5 text-sm">
          {logs?.map((l) => (
            <li key={l.id} className="py-2.5">
              <div className="flex flex-wrap justify-between gap-x-4">
                <span className="text-slate-300 break-all">{l.recipient}: {l.subject}</span>
                <span className="text-xs text-slate-500">
                  <span className={l.status === 'sent' ? 'text-green-400' : 'text-rose-400'}>{l.status}</span> · {formatDateTime(l.createdAt)}
                </span>
              </div>
              {l.error && <p className="text-xs text-rose-300/80 mt-1 break-words">{l.error}</p>}
            </li>
          ))}
          {logs?.length === 0 && <li className="py-2.5 text-slate-500">Nothing sent yet.</li>}
        </ul>
      </div>
    </div>
  );
}

function IndexingTools() {
  const { data } = useLoad(api.adminIndexing);
  const { busy, run } = useAction();
  if (!data) return null;
  const link = 'text-brand-400 hover:text-brand-300 break-all';
  return (
    <div className={`${cardCls} p-6 space-y-3 text-sm text-slate-300`}>
      <h2 className="text-sm font-bold text-white">Indexing</h2>
      <p>{data.pageCount} pages in your sitemap.</p>
      <p>Sitemap: <a href={data.sitemapUrl} target="_blank" rel="noreferrer" className={link}>{data.sitemapUrl}</a></p>
      <p>Robots: <a href={data.robotsUrl} target="_blank" rel="noreferrer" className={link}>{data.robotsUrl}</a></p>
      <button disabled={busy} onClick={() => run(api.adminSubmitIndexing, 'All pages submitted to IndexNow.')} className={secondaryBtn}>
        {busy ? 'Submitting…' : 'Submit all pages now'}
      </button>
    </div>
  );
}
