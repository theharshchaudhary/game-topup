import { useState } from 'react';
import { api, assetUrl } from '@/lib/api';
import { slugify } from '@/lib/format';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import type { AdminGame, Denomination, UserIdFormat } from '@/lib/types';
import { LoadError, Spinner } from '@/components/feedback';
import { ArrowDown, ArrowUp, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Field, IconButton, ImageInput, inputCls, LinesInput, Modal, NumberInput, primaryBtn, secondaryBtn, StatusPill, Toggle, useAction } from './ui';

const ID_FORMATS: { value: UserIdFormat; label: string }[] = [
  { value: 'numeric', label: 'Numbers only' },
  { value: 'alphanumeric', label: 'Letters and numbers' },
  { value: 'any', label: 'Anything (Riot ID, player tag, username)' },
];

function emptyGame(genre: string, sortOrder: number): AdminGame {
  return {
    id: '',
    slug: '',
    title: '',
    publisher: '',
    genre,
    description: '',
    currencyName: '',
    currencyIcon: '💎',
    coverImage: '',
    bannerImage: '',
    iconImage: '',
    featured: false,
    popular: false,
    active: true,
    sortOrder,
    ratings: 0,
    playersOnline: '',
    requiresUserId: true,
    userIdLabel: 'Player ID',
    userIdPlaceholder: '',
    userIdHelp: '',
    userIdFormat: 'numeric',
    requiresServerId: false,
    serverOptions: [],
    denominations: [],
    metaTitle: '',
    metaDescription: '',
    noindex: false,
  };
}

export function AdminGames() {
  const { catalog } = useSettings().settings;
  const { data: games, error, reload } = useLoad(api.adminListGames);
  const [editing, setEditing] = useState<AdminGame | null>(null);
  const [query, setQuery] = useState('');
  const { busy, run } = useAction();

  if (error && !games) return <LoadError message={error} onRetry={reload} />;
  if (!games) return <Spinner />;

  const needle = query.trim().toLowerCase();
  const filtered = games.filter((g) => g.title.toLowerCase().includes(needle) || g.publisher.toLowerCase().includes(needle));

  const startNew = () => setEditing(emptyGame(catalog.genres[0] ?? '', Math.max(-1, ...games.map((g) => g.sortOrder)) + 1));

  const save = async (game: AdminGame, message: string) => {
    const ok = await run(() => api.adminSaveGame(game), message);
    if (ok) reload();
    return ok;
  };

  const remove = async (g: AdminGame) => {
    if (!window.confirm(`Delete "${g.title}" and all its packages? This cannot be undone.`)) return;
    if (await run(() => api.adminDeleteGame(g.id), 'Game deleted.')) reload();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-white">Games</h1>
          <p className="text-sm text-slate-400 mt-0.5">{games.length} games in catalog</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search games"
              placeholder="Search games…"
              className="bg-slate-900 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500/50 w-48"
            />
          </div>
          <button
            onClick={startNew}
            className="flex items-center gap-1.5 bg-brand-400 hover:bg-brand-300 text-brand-950 text-sm font-bold px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Game
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-bold">Game</th>
                <th className="px-5 py-3 font-bold">Genre</th>
                <th className="px-5 py-3 font-bold">Packages</th>
                <th className="px-5 py-3 font-bold">Flags</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((g) => (
                <tr key={g.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {g.iconImage || g.coverImage ? <img src={assetUrl(g.iconImage || g.coverImage)} alt="" className="w-9 h-9 rounded-lg object-cover" /> : <span className="w-9 h-9 rounded-lg bg-slate-800" />}
                      <div>
                        <p className="font-bold text-white">{g.title}</p>
                        <p className="text-xs text-slate-500">{g.publisher}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-300">{g.genre}</td>
                  <td className="px-5 py-3 text-slate-300">{g.denominations.length}</td>
                  <td className="px-5 py-3">
                    <div className="flex gap-1">
                      {g.featured && <Flag label="Featured" color="bg-amber-500/15 text-amber-300 border-amber-500/30" />}
                      {g.popular && <Flag label="Hot" color="bg-orange-500/15 text-orange-300 border-orange-500/30" />}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill on={g.active} onLabel="Live" offLabel="Hidden" label={`Toggle ${g.title}`} onClick={() => save({ ...g, active: !g.active }, g.active ? 'Game hidden.' : 'Game is live.')} />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <IconButton label={`Edit ${g.title}`} onClick={() => setEditing(g)}><Pencil className="w-4 h-4" /></IconButton>
                      <IconButton label={`Delete ${g.title}`} danger onClick={() => remove(g)}><Trash2 className="w-4 h-4" /></IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">No games match your search.</p>}
      </div>

      {editing && (
        <GameEditor
          game={editing}
          saving={busy}
          genres={[...new Set([...catalog.genres, ...games.map((g) => g.genre)])]}
          onChange={setEditing}
          onClose={() => setEditing(null)}
          onSave={async () => (await save(editing, 'Game saved.')) && setEditing(null)}
        />
      )}
    </div>
  );
}

function Flag({ label, color }: { label: string; color: string }) {
  return <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${color}`}>{label}</span>;
}

function GameEditor({
  game,
  saving,
  genres,
  onChange,
  onClose,
  onSave,
}: {
  game: AdminGame;
  saving: boolean;
  genres: string[];
  onChange: (g: AdminGame) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const patch = (changes: Partial<AdminGame>) => onChange({ ...game, ...changes });
  const isNew = !game.id;

  const setDenoms = (denominations: Denomination[]) => patch({ denominations });
  const updateDenom = (id: string, changes: Partial<Denomination>) =>
    setDenoms(game.denominations.map((d) => (d.id === id ? { ...d, ...changes } : d)));
  const moveDenom = (i: number, by: number) => {
    const next = [...game.denominations];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setDenoms(next);
  };
  // The server swaps this temporary id for a real one.
  const addDenom = () => setDenoms([...game.denominations, { id: `new-${crypto.randomUUID()}`, name: '', amount: 0, price: 0, active: true }]);

  const complete = game.title.trim() && game.slug && game.genre && game.denominations.every((d) => d.name.trim() && d.price > 0);
  const small = 'bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-brand-500/50';

  return (
    <Modal
      wide
      title={isNew ? 'Add New Game' : `Edit: ${game.title}`}
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className={secondaryBtn}>Cancel</button>
          <button onClick={onSave} disabled={saving || !complete} className={primaryBtn}>
            {saving ? 'Saving…' : isNew ? 'Create Game' : 'Save Changes'}
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Title">
            <input
              value={game.title}
              onChange={(e) => patch({ title: e.target.value, ...(isNew && game.slug === slugify(game.title) ? { slug: slugify(e.target.value) } : {}) })}
              className={inputCls}
            />
          </Field>
          <Field label="Slug (URL)">
            <input value={game.slug} onChange={(e) => patch({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} className={inputCls} />
          </Field>
          <Field label="Publisher"><input value={game.publisher} onChange={(e) => patch({ publisher: e.target.value })} className={inputCls} /></Field>
          <Field label="Genre">
            <select value={game.genre} onChange={(e) => patch({ genre: e.target.value })} className={inputCls}>
              {genres.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Currency name"><input value={game.currencyName} onChange={(e) => patch({ currencyName: e.target.value })} className={inputCls} placeholder="Diamonds" /></Field>
          <Field label="Currency emoji"><input value={game.currencyIcon} maxLength={16} onChange={(e) => patch({ currencyIcon: e.target.value })} className={inputCls} /></Field>
          <Field label="Players online label"><input value={game.playersOnline} onChange={(e) => patch({ playersOnline: e.target.value })} className={inputCls} placeholder="Leave empty to hide" /></Field>
          <Field label="Rating (0–5, 0 hides it)"><NumberInput value={game.ratings} min={0} max={5} onChange={(ratings) => patch({ ratings })} /></Field>
          <Field label="Order in store"><NumberInput value={game.sortOrder} min={0} step={1} onChange={(sortOrder) => patch({ sortOrder })} /></Field>
        </div>

        <Field label="Description">
          <textarea value={game.description} onChange={(e) => patch({ description: e.target.value })} rows={3} className={inputCls} />
        </Field>

        <Section title="Images">
          <ImageInput label="Cover" value={game.coverImage} onChange={(coverImage) => patch({ coverImage })} />
          <ImageInput label="Banner" help="Uses the cover when empty." value={game.bannerImage} onChange={(bannerImage) => patch({ bannerImage })} />
          <ImageInput label="Icon" help="Uses the cover when empty." value={game.iconImage} onChange={(iconImage) => patch({ iconImage })} />
        </Section>

        <Section title="Visibility">
          <div className="flex flex-wrap gap-5">
            <Toggle label="Active (visible in store)" checked={game.active} onChange={(active) => patch({ active })} />
            <Toggle label="Featured" checked={game.featured} onChange={(featured) => patch({ featured })} />
            <Toggle label="Popular (hot badge)" checked={game.popular} onChange={(popular) => patch({ popular })} />
          </div>
        </Section>

        <Section title="Account details customers enter">
          <Toggle label="Ask for a player ID" checked={game.requiresUserId} onChange={(requiresUserId) => patch({ requiresUserId })} />
          {game.requiresUserId && (
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Field label"><input value={game.userIdLabel} onChange={(e) => patch({ userIdLabel: e.target.value })} className={inputCls} placeholder="Player ID" /></Field>
              <Field label="Accepts">
                <select value={game.userIdFormat} onChange={(e) => patch({ userIdFormat: e.target.value as UserIdFormat })} className={inputCls}>
                  {ID_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </Field>
              <Field label="Example"><input value={game.userIdPlaceholder} onChange={(e) => patch({ userIdPlaceholder: e.target.value })} className={inputCls} placeholder="e.g. 12345678" /></Field>
              <Field label="Help text"><input value={game.userIdHelp} onChange={(e) => patch({ userIdHelp: e.target.value })} className={inputCls} placeholder="Where to find it" /></Field>
            </div>
          )}
          <Toggle label="Ask for a server" checked={game.requiresServerId} onChange={(requiresServerId) => patch({ requiresServerId })} />
          {game.requiresServerId && (
            <Field label="Servers" help="One per line. Leave empty to let customers type it.">
              <LinesInput value={game.serverOptions} onChange={(serverOptions) => patch({ serverOptions })} />
            </Field>
          )}
        </Section>

        <Section title="Search engines">
          <Field label="SEO title (optional)"><input value={game.metaTitle} maxLength={160} onChange={(e) => patch({ metaTitle: e.target.value })} className={inputCls} placeholder="Uses the pattern in Settings > SEO" /></Field>
          <Field label="SEO description (optional)"><textarea value={game.metaDescription} maxLength={320} rows={2} onChange={(e) => patch({ metaDescription: e.target.value })} className={inputCls} /></Field>
          <Toggle label="Hide this game from search engines" checked={game.noindex} onChange={(noindex) => patch({ noindex })} />
        </Section>

        <Section title={`Top up packages (${game.denominations.length})`}>
          <div className="space-y-2">
            {game.denominations.map((d, i) => (
              <div key={d.id} className="flex flex-wrap items-center gap-2 bg-slate-950/60 border border-white/5 rounded-xl px-3 py-2.5">
                <input aria-label="Package name" value={d.name} onChange={(e) => updateDenom(d.id, { name: e.target.value })} placeholder="Package name" className={`${small} flex-1 min-w-[140px] font-semibold`} />
                <NumberInput aria-label="Amount" value={d.amount} min={0} step={1} onChange={(amount) => updateDenom(d.id, { amount })} className={`${small} w-24`} />
                <NumberInput aria-label="Price" value={d.price} min={0} onChange={(price) => updateDenom(d.id, { price })} className={`${small} w-28`} />
                <input aria-label="Bonus" value={d.bonus ?? ''} onChange={(e) => updateDenom(d.id, { bonus: e.target.value })} placeholder="Bonus" className={`${small} w-28`} />
                <input aria-label="Badge" value={d.badge ?? ''} onChange={(e) => updateDenom(d.id, { badge: e.target.value })} placeholder="Badge" className={`${small} w-24`} />
                <StatusPill on={d.active} onLabel="On" offLabel="Off" label={`Toggle ${d.name || 'package'}`} onClick={() => updateDenom(d.id, { active: !d.active })} />
                <div className="flex">
                  {i > 0 && <IconButton label="Move up" onClick={() => moveDenom(i, -1)}><ArrowUp className="w-3.5 h-3.5" /></IconButton>}
                  {i < game.denominations.length - 1 && <IconButton label="Move down" onClick={() => moveDenom(i, 1)}><ArrowDown className="w-3.5 h-3.5" /></IconButton>}
                  <IconButton label="Remove package" danger onClick={() => setDenoms(game.denominations.filter((x) => x.id !== d.id))}><Trash2 className="w-3.5 h-3.5" /></IconButton>
                </div>
              </div>
            ))}
            {game.denominations.length === 0 && (
              <p className="text-sm text-slate-500 py-3 text-center bg-slate-950/40 rounded-xl border border-dashed border-white/10">
                No packages yet. Add at least one so players can top up.
              </p>
            )}
          </div>
          <button type="button" onClick={addDenom} className="flex items-center gap-1 text-xs font-bold text-brand-400 hover:text-brand-300">
            <Plus className="w-3.5 h-3.5" /> Add package
          </button>
        </Section>
      </div>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-white/5 pt-5">
      <h3 className="text-sm font-bold text-white">{title}</h3>
      {children}
    </section>
  );
}
