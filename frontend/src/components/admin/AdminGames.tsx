import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, uid } from '@/lib/format';
import type { Game, GameGenre, Denomination } from '@/lib/types';
import { Plus, Pencil, Trash2, X, Search, ImageIcon } from 'lucide-react';

const GENRES: GameGenre[] = ['MOBA', 'FPS', 'Battle Royale', 'RPG', 'Sports', 'Casual', 'Strategy'];

const FALLBACK_IMAGES = [
  'https://images.pexels.com/photos/9072216/pexels-photo-9072216.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/7862518/pexels-photo-7862518.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/7849511/pexels-photo-7849511.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/12660509/pexels-photo-12660509.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/27424788/pexels-photo-27424788.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/9072392/pexels-photo-9072392.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
];

function emptyGame(): Game {
  return {
    id: uid(),
    slug: '',
    title: '',
    publisher: '',
    genre: 'MOBA',
    description: '',
    currencyName: 'Diamonds',
    currencyIcon: '💎',
    coverImage: FALLBACK_IMAGES[0],
    bannerImage: FALLBACK_IMAGES[0],
    iconImage: FALLBACK_IMAGES[0],
    featured: false,
    popular: false,
    active: true,
    ratings: 4.5,
    playersOnline: '100K playing',
    requiresUserId: true,
    requiresServerId: false,
    serverOptions: [],
    denominations: [],
  };
}

export function AdminGames() {
  const [games, setGames] = useState<Game[]>([]);
  const [editing, setEditing] = useState<Game | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => api.adminListGames().then(setGames);
  useEffect(() => { load(); }, []);

  const filtered = games.filter(
    (g) => !query.trim() || g.title.toLowerCase().includes(query.toLowerCase()) || g.publisher.toLowerCase().includes(query.toLowerCase())
  );

  const startNew = () => {
    setEditing(emptyGame());
    setIsNew(true);
  };
  const startEdit = (g: Game) => {
    setEditing(JSON.parse(JSON.stringify(g)) as Game);
    setIsNew(false);
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.title.trim() || !editing.slug.trim()) return;
    setSaving(true);
    await api.adminSaveGame(editing);
    setSaving(false);
    setEditing(null);
    load();
  };

  const remove = async (g: Game) => {
    if (!window.confirm(`Delete "${g.title}" and all its packages? This cannot be undone.`)) return;
    await api.adminDeleteGame(g.id);
    load();
  };

  const toggleActive = async (g: Game) => {
    await api.adminSaveGame({ ...g, active: !g.active });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">Games</h2>
          <p className="text-sm text-slate-400 mt-0.5">{games.length} games in catalog</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games…"
              className="bg-slate-900 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 w-48"
            />
          </div>
          <button
            onClick={startNew}
            className="flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-bold px-4 py-2 rounded-lg transition-colors"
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
                      <img src={g.iconImage} alt="" className="w-9 h-9 rounded-lg object-cover" />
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
                    <button
                      onClick={() => toggleActive(g)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold uppercase transition-colors ${
                        g.active
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-slate-500/15 border-slate-500/30 text-slate-400 hover:bg-slate-500/25'
                      }`}
                    >
                      {g.active ? 'Live' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => startEdit(g)} className="p-2 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => remove(g)} className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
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
          isNew={isNew}
          saving={saving}
          onChange={setEditing}
          onClose={() => setEditing(null)}
          onSave={save}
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
  isNew,
  saving,
  onChange,
  onClose,
  onSave,
}: {
  game: Game;
  isNew: boolean;
  saving: boolean;
  onChange: (g: Game) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const set = <K extends keyof Game>(key: K, value: Game[K]) => onChange({ ...game, [key]: value });

  const updateDenom = (id: string, patch: Partial<Denomination>) =>
    set('denominations', game.denominations.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const addDenom = () =>
    set('denominations', [...game.denominations, { id: uid(), name: '', amount: 0, price: 0, active: true }]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-white/10 rounded-2xl shadow-2xl">
        <div className="sticky top-0 bg-slate-900 border-b border-white/5 px-6 py-4 flex items-center justify-between z-10">
          <h3 className="text-base font-bold text-white">{isNew ? 'Add New Game' : `Edit: ${game.title}`}</h3>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Basics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Title">
              <input value={game.title} onChange={(e) => set('title', e.target.value)} className={inputCls} placeholder="Game title" />
            </Field>
            <Field label="Slug (URL)">
              <input value={game.slug} onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} className={inputCls} placeholder="game-slug" />
            </Field>
            <Field label="Publisher">
              <input value={game.publisher} onChange={(e) => set('publisher', e.target.value)} className={inputCls} placeholder="Publisher name" />
            </Field>
            <Field label="Genre">
              <select value={game.genre} onChange={(e) => set('genre', e.target.value as GameGenre)} className={inputCls}>
                {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
            <Field label="Currency name">
              <input value={game.currencyName} onChange={(e) => set('currencyName', e.target.value)} className={inputCls} placeholder="e.g. Diamonds" />
            </Field>
            <Field label="Currency emoji">
              <input value={game.currencyIcon} onChange={(e) => set('currencyIcon', e.target.value.slice(0, 4))} className={inputCls} placeholder="💎" />
            </Field>
            <Field label="Players online label">
              <input value={game.playersOnline} onChange={(e) => set('playersOnline', e.target.value)} className={inputCls} placeholder="1.2M playing" />
            </Field>
            <Field label="Rating (0–5)">
              <input type="number" min={0} max={5} step={0.1} value={game.ratings} onChange={(e) => set('ratings', Number(e.target.value))} className={inputCls} />
            </Field>
          </div>

          <Field label="Description">
            <textarea value={game.description} onChange={(e) => set('description', e.target.value)} rows={3} className={inputCls} placeholder="Short marketing description shown on the game page." />
          </Field>

          {/* Images */}
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" /> Image URLs
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Cover / Icon">
                <input value={game.coverImage} onChange={(e) => { set('coverImage', e.target.value); set('iconImage', e.target.value); set('bannerImage', e.target.value); }} className={inputCls} />
              </Field>
              <Field label="Banner">
                <input value={game.bannerImage} onChange={(e) => set('bannerImage', e.target.value)} className={inputCls} />
              </Field>
              <Field label="Server options (comma-separated)">
                <input
                  value={game.serverOptions?.join(', ') ?? ''}
                  onChange={(e) => set('serverOptions', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                  className={inputCls}
                  placeholder="2001, 2101"
                />
              </Field>
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-5">
            <Toggle label="Active (visible in store)" checked={game.active} onChange={(v) => set('active', v)} />
            <Toggle label="Featured" checked={game.featured} onChange={(v) => set('featured', v)} />
            <Toggle label="Popular (hot badge)" checked={game.popular} onChange={(v) => set('popular', v)} />
            <Toggle label="Requires Player ID" checked={game.requiresUserId} onChange={(v) => set('requiresUserId', v)} />
            <Toggle label="Requires Server ID" checked={game.requiresServerId} onChange={(v) => set('requiresServerId', v)} />
          </div>

          {/* Denominations */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Top Up Packages ({game.denominations.length})</p>
              <button onClick={addDenom} className="flex items-center gap-1 text-xs font-bold text-emerald-400 hover:text-emerald-300">
                <Plus className="w-3.5 h-3.5" /> Add package
              </button>
            </div>
            <div className="space-y-2">
              {game.denominations.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center gap-2 bg-slate-950/60 border border-white/5 rounded-xl px-3 py-2.5">
                  <input value={d.name} onChange={(e) => updateDenom(d.id, { name: e.target.value })} placeholder="Package name" className="bg-transparent text-sm text-white font-semibold focus:outline-none flex-1 min-w-[140px]" />
                  <input type="number" value={d.amount || ''} onChange={(e) => updateDenom(d.id, { amount: Number(e.target.value) })} placeholder="Amount" className="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white w-24 focus:outline-none focus:border-emerald-500/50" />
                  <input type="number" value={d.price || ''} onChange={(e) => updateDenom(d.id, { price: Number(e.target.value) })} placeholder="Price" className="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white w-28 focus:outline-none focus:border-emerald-500/50" />
                  <input value={d.bonus ?? ''} onChange={(e) => updateDenom(d.id, { bonus: e.target.value })} placeholder="Bonus label" className="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white w-28 focus:outline-none focus:border-emerald-500/50" />
                  <input value={d.badge ?? ''} onChange={(e) => updateDenom(d.id, { badge: e.target.value })} placeholder="Badge" className="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white w-24 focus:outline-none focus:border-emerald-500/50" />
                  <button
                    onClick={() => updateDenom(d.id, { active: !d.active })}
                    className={`px-2 py-1 rounded-full border text-[10px] font-bold uppercase ${d.active ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-slate-500/15 border-slate-500/30 text-slate-400'}`}
                  >
                    {d.active ? 'On' : 'Off'}
                  </button>
                  <button
                    onClick={() => set('denominations', game.denominations.filter((x) => x.id !== d.id))}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {game.denominations.length === 0 && (
                <p className="text-sm text-slate-500 py-3 text-center bg-slate-950/40 rounded-xl border border-dashed border-white/10">
                  No packages yet — add at least one so players can top up.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-slate-900 border-t border-white/5 px-6 py-4 flex justify-end gap-3">
          <button onClick={onClose} className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors">
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={saving || !game.title.trim() || !game.slug.trim() || game.denominations.length === 0}
            className="bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-sm font-bold px-5 py-2.5 rounded-xl transition-colors"
          >
            {saving ? 'Saving…' : isNew ? 'Create Game' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 transition';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-2 group">
      <span
        className={`w-9 h-5 rounded-full relative transition-colors ${checked ? 'bg-emerald-400' : 'bg-slate-700'}`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`}
        />
      </span>
      <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors">{label}</span>
    </button>
  );
}
