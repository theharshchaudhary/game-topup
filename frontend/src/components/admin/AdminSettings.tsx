import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, uid } from '@/lib/format';
import type { PromoCode, PaymentMethod } from '@/lib/types';
import { Plus, Pencil, Trash2, X, Tag, CreditCard } from 'lucide-react';

// ---------------- Promos ----------------

function emptyPromo(): PromoCode {
  return { id: uid(), code: '', type: 'percent', value: 10, minSpend: 0, maxDiscount: undefined, usageLimit: 0, usedCount: 0, active: true };
}

export function AdminPromos() {
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [isNew, setIsNew] = useState(false);

  const load = () => api.adminListPromos().then(setPromos);
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing || !editing.code.trim()) return;
    await api.adminSavePromo({ ...editing, code: editing.code.toUpperCase().trim() });
    setEditing(null);
    load();
  };

  const remove = async (p: PromoCode) => {
    if (!window.confirm(`Delete promo ${p.code}?`)) return;
    await api.adminDeletePromo(p.id);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">Promo Codes</h2>
          <p className="text-sm text-slate-400 mt-0.5">{promos.filter((p) => p.active).length} active campaigns</p>
        </div>
        <button
          onClick={() => { setEditing(emptyPromo()); setIsNew(true); }}
          className="flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-bold px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Promo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {promos.map((p) => {
          const exhausted = p.usageLimit > 0 && p.usedCount >= p.usageLimit;
          return (
            <div key={p.id} className={`bg-slate-900 border rounded-2xl p-5 ${p.active && !exhausted ? 'border-emerald-500/25' : 'border-white/10'}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-emerald-400" />
                  </span>
                  <div>
                    <p className="text-base font-black text-white tracking-wide">{p.code}</p>
                    <p className="text-xs text-slate-400">
                      {p.type === 'percent' ? `${p.value}% off` : `${formatCurrency(p.value)} off`}
                      {p.maxDiscount ? ` (max ${formatCurrency(p.maxDiscount)})` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditing(JSON.parse(JSON.stringify(p)) as PromoCode); setIsNew(false); }} className="p-2 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => remove(p)} className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-xs text-slate-400">
                <p>Min spend: <span className="text-white font-semibold">{p.minSpend > 0 ? formatCurrency(p.minSpend) : 'none'}</span></p>
                <p>
                  Usage: <span className="text-white font-semibold">{p.usedCount}{p.usageLimit > 0 ? ` / ${p.usageLimit}` : ' (unlimited)'}</span>
                </p>
                {p.expiresAt && <p>Expires: <span className="text-white font-semibold">{p.expiresAt}</span></p>}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <button
                  onClick={async () => { await api.adminSavePromo({ ...p, active: !p.active }); load(); }}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-bold uppercase transition-colors ${
                    p.active
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                      : 'bg-slate-500/15 border-slate-500/30 text-slate-400 hover:bg-slate-500/25'
                  }`}
                >
                  {p.active ? 'Active' : 'Inactive'}
                </button>
                {exhausted && <span className="text-[11px] font-bold text-amber-400 uppercase">Fully redeemed</span>}
              </div>
            </div>
          );
        })}
        {promos.length === 0 && (
          <p className="col-span-full text-center text-sm text-slate-500 py-12 bg-slate-900/50 rounded-2xl border border-dashed border-white/10">
            No promo codes yet. Create one to run your first campaign.
          </p>
        )}
      </div>

      {editing && (
        <Modal title={isNew ? 'Add Promo Code' : `Edit: ${editing.code}`} onClose={() => setEditing(null)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Code">
              <input value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} placeholder="SUMMER25" className={inputCls} />
            </Field>
            <Field label="Type">
              <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as PromoCode['type'] })} className={inputCls}>
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat amount (Rp)</option>
              </select>
            </Field>
            <Field label={editing.type === 'percent' ? 'Discount %' : 'Discount (Rp)'}>
              <input type="number" min={0} value={editing.value} onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })} className={inputCls} />
            </Field>
            <Field label="Min spend (Rp, 0 = none)">
              <input type="number" min={0} value={editing.minSpend} onChange={(e) => setEditing({ ...editing, minSpend: Number(e.target.value) })} className={inputCls} />
            </Field>
            {editing.type === 'percent' && (
              <Field label="Max discount (Rp, optional)">
                <input type="number" min={0} value={editing.maxDiscount ?? ''} onChange={(e) => setEditing({ ...editing, maxDiscount: e.target.value ? Number(e.target.value) : undefined })} className={inputCls} />
              </Field>
            )}
            <Field label="Usage limit (0 = unlimited)">
              <input type="number" min={0} value={editing.usageLimit} onChange={(e) => setEditing({ ...editing, usageLimit: Number(e.target.value) })} className={inputCls} />
            </Field>
            <Field label="Expires on (optional)">
              <input type="date" value={editing.expiresAt ?? ''} onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value || undefined })} className={inputCls} />
            </Field>
            <Field label="Status">
              <select value={editing.active ? '1' : '0'} onChange={(e) => setEditing({ ...editing, active: e.target.value === '1' })} className={inputCls}>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </Field>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button onClick={() => setEditing(null)} className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors">Cancel</button>
            <button onClick={save} disabled={!editing.code.trim()} className="bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 text-sm font-bold px-5 py-2.5 rounded-xl transition-colors">Save Promo</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---------------- Payment methods ----------------

const CATEGORIES: PaymentMethod['category'][] = ['E-Wallet', 'Virtual Account', 'QRIS', 'Convenience Store', 'Card', 'Credit'];

export function AdminPayments() {
  const [payments, setPayments] = useState<PaymentMethod[]>([]);
  const [editing, setEditing] = useState<PaymentMethod | null>(null);
  const [isNew, setIsNew] = useState(false);

  const load = () => api.adminListPaymentMethods().then(setPayments);
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing || !editing.name.trim()) return;
    await api.adminSavePaymentMethod(editing);
    setEditing(null);
    load();
  };

  const toggle = async (pm: PaymentMethod) => {
    await api.adminSavePaymentMethod({ ...pm, active: !pm.active });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">Payment Methods</h2>
          <p className="text-sm text-slate-400 mt-0.5">{payments.filter((p) => p.active).length} of {payments.length} enabled at checkout</p>
        </div>
        <button
          onClick={() => { setEditing({ id: uid(), category: 'E-Wallet', name: '', provider: '', feeFlat: 0, feePercent: 0, instructions: '', active: true }); setIsNew(true); }}
          className="flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-bold px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Method
        </button>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-bold">Method</th>
                <th className="px-5 py-3 font-bold">Category</th>
                <th className="px-5 py-3 font-bold">Fee</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pm) => (
                <tr key={pm.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                        <CreditCard className="w-4 h-4 text-cyan-400" />
                      </span>
                      <span className="font-bold text-white">{pm.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-300">{pm.category}</td>
                  <td className="px-5 py-3 text-slate-300">
                    {pm.feePercent > 0 ? `${pm.feePercent}%` : pm.feeFlat > 0 ? formatCurrency(pm.feeFlat) : 'Free'}
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => toggle(pm)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold uppercase transition-colors ${
                        pm.active
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-slate-500/15 border-slate-500/30 text-slate-400 hover:bg-slate-500/25'
                      }`}
                    >
                      {pm.active ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end">
                      <button onClick={() => { setEditing(JSON.parse(JSON.stringify(pm)) as PaymentMethod); setIsNew(false); }} className="p-2 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <Modal title={isNew ? 'Add Payment Method' : `Edit: ${editing.name}`} onClose={() => setEditing(null)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Display name">
              <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="DANA" className={inputCls} />
            </Field>
            <Field label="Category">
              <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as PaymentMethod['category'] })} className={inputCls}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Provider key (for Laravel)">
              <input value={editing.provider} onChange={(e) => setEditing({ ...editing, provider: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} placeholder="dana" className={inputCls} />
            </Field>
            <Field label="Flat fee (Rp)">
              <input type="number" min={0} value={editing.feeFlat} onChange={(e) => setEditing({ ...editing, feeFlat: Number(e.target.value) })} className={inputCls} />
            </Field>
            <Field label="Percent fee (%)">
              <input type="number" min={0} step={0.1} value={editing.feePercent} onChange={(e) => setEditing({ ...editing, feePercent: Number(e.target.value) })} className={inputCls} />
            </Field>
            <Field label="Status">
              <select value={editing.active ? '1' : '0'} onChange={(e) => setEditing({ ...editing, active: e.target.value === '1' })} className={inputCls}>
                <option value="1">Enabled</option>
                <option value="0">Disabled</option>
              </select>
            </Field>
          </div>
          <Field label="Checkout instructions">
            <textarea value={editing.instructions} onChange={(e) => setEditing({ ...editing, instructions: e.target.value })} rows={2} placeholder="Shown to the customer after selecting this method." className={inputCls} />
          </Field>
          <div className="mt-6 flex justify-end gap-3">
            <button onClick={() => setEditing(null)} className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors">Cancel</button>
            <button onClick={save} disabled={!editing.name.trim()} className="bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 text-sm font-bold px-5 py-2.5 rounded-xl transition-colors">Save Method</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---------------- Shared bits ----------------

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-white/10 rounded-2xl shadow-2xl">
        <div className="sticky top-0 bg-slate-900 border-b border-white/5 px-6 py-4 flex items-center justify-between z-10">
          <h3 className="text-base font-bold text-white">{title}</h3>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  );
}

const inputCls =
  'w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/15 transition';
