import { assetUrl } from '@/lib/api';

export function PaymentInstructions({ title, text, image }: { title: string; text: string; image: string }) {
  if (!text && !image) return null;
  return (
    <div className="bg-accent-500/5 border border-accent-500/20 rounded-2xl px-5 py-4">
      <p className="text-xs font-bold text-accent-300 uppercase tracking-wider mb-1">{title}</p>
      <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line break-words">{text}</p>
      {image && <img src={assetUrl(image)} alt="Payment code" className="mt-3 w-56 max-w-full rounded-xl bg-white p-2" />}
    </div>
  );
}
