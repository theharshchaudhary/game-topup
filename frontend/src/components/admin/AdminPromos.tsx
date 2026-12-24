import { useState } from 'react';
import { api } from '@/lib/api';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import type { PromoCode } from '@/lib/types';
import { LoadError, Spinner } from '@/components/feedback';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { Field, IconButton, inputCls, Modal, NumberInput, PageHeader, primaryBtn, secondaryBtn, StatusPill, useAction } from './ui';

const emptyPromo: PromoCode = { id: '', code: '', type: 'percent', value: 10, minSpend: 0, maxDiscount: null, usageLimit: 0, usedCount: 0, active: true, expiresAt: null };

export function AdminPromos() {
  const { settings, money } = useSettings();
  const { currencySymbol } = settings.general;
  const { data: promos, error, reload } = useLoad(api.adminListPromos);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const { busy, run } = useAction();

  if (error && !promos) return <LoadError message={error} onRetry={reload} />;
  if (!promos) return <Spinner />;

  const save = async (promo: PromoCode, message: string) => {
    const ok = await run(() => api.adminSavePromo(promo), message);
    if (ok) reload();
    return ok;
  };

  const remove = async (p: PromoCode) => {
    if (!window.confirm(`Delete promo ${p.code}?`)) return;
    if (await run(() => api.adminDeletePromo(p.id), 'Promo deleted.')) reload();
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Promo Codes" text={`${promos.filter((p) => p.active).length} active campaigns`}>
        <button onClick={() => setEditing(emptyPromo)} className={primaryBtn}><Plus className="w-4 h-4" /> Add Promo</button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {promos.map((p) => {
          const exhausted = p.usageLimit > 0 && p.usedCount >= p.usageLimit;
          return (
            <div key={p.id} className={`bg-slate-900 border rounded-2xl p-5 ${p.active && !exhausted ? 'border-brand-500/25' : 'border-white/10'}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-brand-500/10 border border-brand-500/25 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-brand-400" />
                  </span>
                  <div>
                    <p className="text-base font-black text-white tracking-wide">{p.code}</p>
                    <p className="text-xs text-slate-400">
                      {p.type === 'percent' ? `${p.value}% off` : `${money(p.value)} off`}
                      {p.maxDiscount ? ` (max ${money(p.maxDiscount)})` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <IconButton label={`Edit ${p.code}`} onClick={() => setEditing(p)}><Pencil className="w-4 h-4" /></IconButton>
                  <IconButton label={`Delete ${p.code}`} danger onClick={() => remove(p)}><Trash2 className="w-4 h-4" /></IconButton>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-xs text-slate-400">
                <p>Min spend: <span className="text-white font-semibold">{p.minSpend > 0 ? money(p.minSpend) : 'none'}</span></p>
                <p>
                  Usage: <span className="text-white font-semibold">{p.usedCount}{p.usageLimit > 0 ? ` / ${p.usageLimit}` : ' (unlimited)'}</span>
                </p>
                {p.expiresAt && <p>Expires: <span className="text-white font-semibold">{p.expiresAt}</span></p>}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <StatusPill on={p.active} onLabel="Active" offLabel="Inactive" label={`Toggle ${p.code}`} onClick={() => save({ ...p, active: !p.active }, 'Promo updated.')} />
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
        <Modal
          title={editing.id ? `Edit: ${editing.code}` : 'Add Promo Code'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className={secondaryBtn}>Cancel</button>
              <button onClick={async () => (await save(editing, 'Promo saved.')) && setEditing(null)} disabled={busy || !editing.code.trim()} className={primaryBtn}>Save Promo</button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Code">
              <input value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} placeholder="SUMMER25" className={inputCls} />
            </Field>
            <Field label="Type">
              <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as PromoCode['type'] })} className={inputCls}>
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat amount ({currencySymbol})</option>
              </select>
            </Field>
            <Field label={editing.type === 'percent' ? 'Discount %' : `Discount (${currencySymbol})`}>
              <NumberInput min={0} value={editing.value} onChange={(value) => setEditing({ ...editing, value })} />
            </Field>
            <Field label={`Min spend (${currencySymbol}, 0 = none)`}>
              <NumberInput min={0} value={editing.minSpend} onChange={(minSpend) => setEditing({ ...editing, minSpend })} />
            </Field>
            {editing.type === 'percent' && (
              <Field label={`Max discount (${currencySymbol}, 0 = none)`}>
                <NumberInput min={0} value={editing.maxDiscount ?? 0} onChange={(v) => setEditing({ ...editing, maxDiscount: v || null })} />
              </Field>
            )}
            <Field label="Usage limit (0 = unlimited)">
              <NumberInput min={0} step={1} value={editing.usageLimit} onChange={(usageLimit) => setEditing({ ...editing, usageLimit })} />
            </Field>
            <Field label="Expires on (optional)">
              <input type="date" value={editing.expiresAt ?? ''} onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value || null })} className={inputCls} />
            </Field>
            <Field label="Status">
              <select value={editing.active ? '1' : '0'} onChange={(e) => setEditing({ ...editing, active: e.target.value === '1' })} className={inputCls}>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
