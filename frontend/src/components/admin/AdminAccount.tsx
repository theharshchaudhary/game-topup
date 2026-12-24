import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import type { AdminUser } from '@/lib/types';
import { cardCls, Field, inputCls, PageHeader, primaryBtn, useAction } from './ui';

export function AdminAccount({ user, onUpdate }: { user: AdminUser; onUpdate: (user: AdminUser) => void }) {
  const [form, setForm] = useState({ name: user.name, email: user.email, currentPassword: '', newPassword: '' });
  const { busy, run } = useAction();
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run(async () => onUpdate(await api.adminUpdateMe(form)), 'Account updated.');
    if (ok) setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Account" text="Your admin sign-in details" />
      <form onSubmit={submit} className={`${cardCls} p-6 max-w-xl space-y-4`}>
        <Field label="Name"><input value={form.name} onChange={set('name')} required className={inputCls} /></Field>
        <Field label="Email"><input type="email" value={form.email} onChange={set('email')} required autoComplete="username" className={inputCls} /></Field>
        <Field label="New password" help="At least 10 characters. Leave empty to keep the current one. Changing it signs out your other devices.">
          <input type="password" value={form.newPassword} onChange={set('newPassword')} minLength={10} autoComplete="new-password" className={inputCls} />
        </Field>
        <Field label="Current password" help="Needed to save any change.">
          <input type="password" value={form.currentPassword} onChange={set('currentPassword')} required autoComplete="current-password" className={inputCls} />
        </Field>
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? 'Saving…' : 'Save Changes'}</button>
      </form>
    </div>
  );
}
