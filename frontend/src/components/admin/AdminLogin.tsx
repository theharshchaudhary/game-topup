import { useState, type FormEvent } from 'react';
import { api, adminToken, errorMessage } from '@/lib/api';
import type { AdminUser } from '@/lib/types';
import { LogoMark } from '@/components/Logo';
import { Field, inputCls, primaryBtn } from './ui';

export default function AdminLogin({ onSuccess }: { onSuccess: (user: AdminUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token, user } = await api.adminLogin(email.trim(), password);
      adminToken.set(token);
      onSuccess(user);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-8">
          <LogoMark />
          <h1 className="mt-4 text-2xl font-bold text-white">Admin Panel</h1>
          <p className="text-sm text-slate-400 mt-1">Sign in to manage your store</p>
        </div>
        <form onSubmit={submit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <Field label="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" className={inputCls} />
          </Field>
          <Field label="Password">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className={inputCls} />
          </Field>
          {error && <p role="alert" className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">{error}</p>}
          <button type="submit" disabled={busy} className={`${primaryBtn} w-full`}>{busy ? 'Signing in…' : 'Sign In'}</button>
        </form>
        <a href="/" className="block text-center text-sm text-slate-500 hover:text-slate-300 mt-6 transition-colors">← Back to store</a>
      </div>
    </div>
  );
}
