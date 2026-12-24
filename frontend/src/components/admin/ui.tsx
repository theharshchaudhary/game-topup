import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, ImagePlus, Loader2, X, XCircle } from 'lucide-react';
import { api, assetUrl, errorMessage } from '@/lib/api';

export const inputCls =
  'w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15 transition';
export const primaryBtn =
  'inline-flex items-center justify-center gap-1.5 bg-brand-400 hover:bg-brand-300 disabled:opacity-40 disabled:cursor-not-allowed text-brand-950 text-sm font-bold px-5 py-2.5 rounded-xl transition-colors';
export const secondaryBtn =
  'inline-flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors';
export const cardCls = 'bg-slate-900 border border-white/10 rounded-2xl';

// ---- Toasts ----

type Notify = (message: string, ok?: boolean) => void;
const ToastContext = createContext<Notify>(() => undefined);
export const useNotify = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; ok: boolean } | null>(null);
  const notify = useCallback<Notify>((message, ok = true) => setToast({ id: Date.now(), message, ok }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.ok ? 3000 : 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div role="status" className="fixed bottom-4 right-4 left-4 sm:left-auto z-[60] sm:max-w-sm">
        {toast && (
          <div className={`flex items-start gap-2.5 bg-slate-800 border rounded-xl px-4 py-3 shadow-2xl text-sm text-white ${toast.ok ? 'border-green-500/40' : 'border-rose-500/50'}`}>
            {toast.ok ? <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" /> : <XCircle className="w-5 h-5 text-rose-400 shrink-0" />}
            <span className="min-w-0 break-words">{toast.message}</span>
            <button onClick={() => setToast(null)} aria-label="Dismiss" className="ml-auto text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** Runs a server action, reports the outcome and says whether it worked. */
export function useAction() {
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>, success?: string): Promise<boolean> => {
    setBusy(true);
    try {
      await action();
      if (success) notify(success);
      return true;
    } catch (e) {
      notify(errorMessage(e), false);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

// ---- Layout ----

export function PageHeader({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-black text-white">{title}</h1>
        {text && <p className="text-sm text-slate-400 mt-0.5">{text}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Modal({ title, children, footer, onClose, wide = false }: { title: string; children: ReactNode; footer: ReactNode; onClose: () => void; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // Focus once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${wide ? 'max-w-3xl' : 'max-w-2xl'} max-h-[90vh] flex flex-col bg-slate-900 border border-white/10 rounded-2xl shadow-2xl focus:outline-none`}
      >
        <div className="border-b border-white/5 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
        <div className="border-t border-white/5 px-6 py-4 flex flex-wrap justify-end gap-3">{footer}</div>
      </div>
    </div>
  );
}

export function IconButton({ label, danger = false, onClick, children }: { label: string; danger?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`p-2 rounded-lg text-slate-400 transition-colors ${danger ? 'hover:text-rose-400 hover:bg-rose-500/10' : 'hover:text-accent-300 hover:bg-accent-500/10'}`}
    >
      {children}
    </button>
  );
}

export function StatusPill({ on, onLabel, offLabel, label, onClick }: { on: boolean; onLabel: string; offLabel: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold uppercase transition-colors ${
        on ? 'bg-green-500/15 border-green-500/30 text-green-300 hover:bg-green-500/25' : 'bg-slate-500/15 border-slate-500/30 text-slate-400 hover:bg-slate-500/25'
      }`}
    >
      {on ? onLabel : offLabel}
    </button>
  );
}

// ---- Form controls ----

export function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{label}</span>
      {children}
      {help && <span className="block text-xs text-slate-500 mt-1.5 leading-relaxed">{help}</span>}
    </label>
  );
}

export function Toggle({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-2 group text-left">
        <span className={`w-9 h-5 shrink-0 rounded-full relative transition-colors ${checked ? 'bg-brand-400' : 'bg-slate-700'}`}>
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
        </span>
        <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors">{label}</span>
      </button>
      {help && <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{help}</p>}
    </div>
  );
}

/** Keeps what is being typed (for example "1." or an empty box) while reporting real numbers. */
export function NumberInput({ value, onChange, className = inputCls, ...props }: { value: number; onChange: (v: number) => void; className?: string; min?: number; max?: number; step?: number | 'any'; placeholder?: string; 'aria-label'?: string }) {
  const [text, setText] = useState(String(value));
  return (
    <input
      type="number"
      step="any"
      {...props}
      value={Number(text) === value ? text : String(value)}
      onChange={(e) => {
        setText(e.target.value);
        onChange(Number(e.target.value));
      }}
      className={className}
    />
  );
}

/** One entry per line. Edits raw text, so typing separators is never undone. */
export function LinesInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const parse = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);
  const [text, setText] = useState(value.join('\n'));
  const shown = JSON.stringify(parse(text)) === JSON.stringify(value) ? text : value.join('\n');
  return (
    <textarea
      value={shown}
      rows={Math.min(8, Math.max(3, value.length + 1))}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parse(e.target.value));
      }}
      className={inputCls}
    />
  );
}

export function ImageInput({ label, help, value, onChange }: { label: string; help?: string; value: string; onChange: (url: string) => void }) {
  const { busy, run } = useAction();
  const file = useRef<HTMLInputElement>(null);
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
      <div className="flex items-center gap-2">
        {value && <img src={assetUrl(value)} alt="" className="w-11 h-11 rounded-lg object-cover bg-slate-950 border border-white/10 shrink-0" />}
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Upload or paste an image URL" className={inputCls} />
        <button type="button" disabled={busy} onClick={() => file.current?.click()} aria-label={`Upload ${label}`} className={`${secondaryBtn} !px-3 shrink-0`}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
        </button>
        <input
          ref={file}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = '';
            if (picked) run(async () => onChange((await api.adminUpload(picked)).url));
          }}
        />
      </div>
      {help && <p className="text-xs text-slate-500 mt-1.5">{help}</p>}
    </div>
  );
}
