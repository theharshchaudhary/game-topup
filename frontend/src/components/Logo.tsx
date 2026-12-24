import { Zap } from 'lucide-react';
import { assetUrl } from '@/lib/api';
import { useSettings } from '@/lib/settings-context';

export function LogoMark() {
  const { logo } = useSettings().settings.general;
  if (logo) return <img src={assetUrl(logo)} alt="" className="h-9 w-auto max-w-[140px] object-contain" />;
  return (
    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-400 to-accent-500 flex items-center justify-center">
      <Zap className="w-5 h-5 text-brand-950" strokeWidth={2.5} />
    </span>
  );
}

export function Logo() {
  const { siteName } = useSettings().settings.general;
  return (
    <a href="/" className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-lg font-extrabold tracking-tight text-white">{siteName}</span>
    </a>
  );
}
