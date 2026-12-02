import type { LucideIcon } from 'lucide-react';

type Tone = 'emerald' | 'blue' | 'amber' | 'rose';

const TONES: Record<Tone, string> = {
  emerald: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20 text-emerald-400',
  blue: 'from-blue-500/20 to-blue-500/5 border-blue-500/20 text-blue-400',
  amber: 'from-amber-500/20 to-amber-500/5 border-amber-500/20 text-amber-400',
  rose: 'from-rose-500/20 to-rose-500/5 border-rose-500/20 text-rose-400',
};

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: Tone;
}

export const MetricCard = ({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'emerald',
}: MetricCardProps) => (
  <div className={`rounded-2xl border bg-gradient-to-br ${TONES[tone]} p-4 sm:p-5 min-w-0`}>
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </span>
      <Icon className="w-4 h-4 shrink-0" />
    </div>
    <p className="mt-3 text-2xl sm:text-3xl font-bold text-white truncate" title={value}>
      {value}
    </p>
    {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
  </div>
);

export default MetricCard;
