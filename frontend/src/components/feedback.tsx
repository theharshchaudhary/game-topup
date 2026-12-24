import { AlertCircle } from 'lucide-react';

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <span role="status" aria-label="Loading" className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-brand-400 animate-spin" />
    </div>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="max-w-lg mx-auto text-center py-16 px-4">
      <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
      <p className="text-slate-300 mt-3">{message}</p>
      <button onClick={onRetry} className="mt-5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors">
        Try again
      </button>
    </div>
  );
}

export function GameGridSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5" aria-hidden="true">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="rounded-2xl bg-slate-900 border border-white/5 overflow-hidden animate-pulse">
          <div className="aspect-[16/10] bg-slate-800" />
          <div className="p-4 space-y-2">
            <div className="h-3 bg-slate-800 rounded w-2/3" />
            <div className="h-3 bg-slate-800 rounded w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
