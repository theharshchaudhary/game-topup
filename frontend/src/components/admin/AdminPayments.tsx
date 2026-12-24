import { useState } from 'react';
import { api } from '@/lib/api';
import { useSettings } from '@/lib/settings-context';
import { useLoad } from '@/lib/use-load';
import { feeLabel } from '@/lib/format';
import type { PaymentMethod } from '@/lib/types';
import { LoadError, Spinner } from '@/components/feedback';
import { CreditCard, Pencil, Plus, Trash2 } from 'lucide-react';
import { Field, IconButton, ImageInput, inputCls, Modal, NumberInput, PageHeader, primaryBtn, secondaryBtn, StatusPill, useAction } from './ui';

export function AdminPayments() {
  const { settings, money } = useSettings();
  const { currencySymbol } = settings.general;
  const { data: payments, error, reload } = useLoad(api.adminListPaymentMethods);
  const [editing, setEditing] = useState<PaymentMethod | null>(null);
  const { busy, run } = useAction();

  if (error && !payments) return <LoadError message={error} onRetry={reload} />;
  if (!payments) return <Spinner />;

  const categories = [...new Set([...settings.checkout.paymentCategories.map((c) => c.name), ...payments.map((p) => p.category)])];

  const save = async (method: PaymentMethod, message: string) => {
    const ok = await run(() => api.adminSavePaymentMethod(method), message);
    if (ok) reload();
    return ok;
  };

  const remove = async (pm: PaymentMethod) => {
    if (!window.confirm(`Delete ${pm.name}? Past orders keep its name.`)) return;
    if (await run(() => api.adminDeletePaymentMethod(pm.id), 'Payment method deleted.')) reload();
  };

  const startNew = () =>
    setEditing({
      id: '',
      category: categories[0] ?? '',
      name: '',
      provider: '',
      feeFlat: 0,
      feePercent: 0,
      instructions: '',
      image: '',
      active: true,
      sortOrder: Math.max(-1, ...payments.map((p) => p.sortOrder)) + 1,
    });

  return (
    <div className="space-y-5">
      <PageHeader title="Payment Methods" text={`${payments.filter((p) => p.active).length} of ${payments.length} enabled at checkout`}>
        <button onClick={startNew} className={primaryBtn}><Plus className="w-4 h-4" /> Add Method</button>
      </PageHeader>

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
                      <span className="w-8 h-8 rounded-lg bg-accent-500/10 border border-accent-500/20 flex items-center justify-center">
                        <CreditCard className="w-4 h-4 text-accent-400" />
                      </span>
                      <span className="font-bold text-white">{pm.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-300">{pm.category}</td>
                  <td className="px-5 py-3 text-slate-300">
                    {feeLabel(pm, money) || 'Free'}
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill on={pm.active} onLabel="Enabled" offLabel="Disabled" label={`Toggle ${pm.name}`} onClick={() => save({ ...pm, active: !pm.active }, 'Payment method updated.')} />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end">
                      <IconButton label={`Edit ${pm.name}`} onClick={() => setEditing(pm)}><Pencil className="w-4 h-4" /></IconButton>
                      <IconButton label={`Delete ${pm.name}`} danger onClick={() => remove(pm)}><Trash2 className="w-4 h-4" /></IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <Modal
          title={editing.id ? `Edit: ${editing.name}` : 'Add Payment Method'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className={secondaryBtn}>Cancel</button>
              <button onClick={async () => (await save(editing, 'Payment method saved.')) && setEditing(null)} disabled={busy || !editing.name.trim()} className={primaryBtn}>Save Method</button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Display name">
              <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="DANA" className={inputCls} />
            </Field>
            <Field label="Category">
              <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className={inputCls}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Provider key">
              <input value={editing.provider} onChange={(e) => setEditing({ ...editing, provider: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} placeholder="dana" className={inputCls} />
            </Field>
            <Field label={`Flat fee (${currencySymbol})`}>
              <NumberInput min={0} value={editing.feeFlat} onChange={(feeFlat) => setEditing({ ...editing, feeFlat })} />
            </Field>
            <Field label="Percent fee (%)">
              <NumberInput min={0} max={100} value={editing.feePercent} onChange={(feePercent) => setEditing({ ...editing, feePercent })} />
            </Field>
            <Field label="Order at checkout">
              <NumberInput min={0} step={1} value={editing.sortOrder} onChange={(sortOrder) => setEditing({ ...editing, sortOrder })} />
            </Field>
            <Field label="Status">
              <select value={editing.active ? '1' : '0'} onChange={(e) => setEditing({ ...editing, active: e.target.value === '1' })} className={inputCls}>
                <option value="1">Enabled</option>
                <option value="0">Disabled</option>
              </select>
            </Field>
          </div>
          <div className="mt-4" />
          <Field label="Payment instructions" help="Account number, steps to pay and so on. Shown at checkout, on the order page and in emails.">
            <textarea value={editing.instructions} onChange={(e) => setEditing({ ...editing, instructions: e.target.value })} rows={4} className={inputCls} />
          </Field>
          <div className="mt-4">
            <ImageInput label="QR code or payment image" help="Shown with the instructions after ordering." value={editing.image} onChange={(image) => setEditing({ ...editing, image })} />
          </div>
        </Modal>
      )}
    </div>
  );
}
