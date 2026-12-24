import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { OrderStatus } from '@/lib/types';

const STYLES: Record<OrderStatus, string> = {
  pending: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  paid: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
  processing: 'bg-blue-500/15 border-blue-500/30 text-blue-300',
  completed: 'bg-green-500/15 border-green-500/30 text-green-300',
  failed: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
  refunded: 'bg-slate-500/15 border-slate-500/30 text-slate-300',
  expired: 'bg-slate-500/15 border-slate-500/30 text-slate-400',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wide ${STYLES[status]}`}>
      {status === 'completed' && <CheckCircle2 className="w-3 h-3" />}
      {status === 'failed' && <XCircle className="w-3 h-3" />}
      {(status === 'pending' || status === 'processing') && <Clock className="w-3 h-3" />}
      {status}
    </span>
  );
}
