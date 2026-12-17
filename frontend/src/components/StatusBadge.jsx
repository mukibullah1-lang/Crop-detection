import React from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';

export default function StatusBadge({ status }) {
  const styles = {
    Healthy: {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: CheckCircle2,
    },
    Diseased: {
      bg: 'bg-red-50 text-red-700 border-red-200',
      icon: ShieldAlert,
    },
    Uncertain: {
      bg: 'bg-sun-100 text-amber-800 border-sun-300',
      icon: HelpCircle,
    },
    'Not a Plant': {
      bg: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: AlertTriangle,
    },
  };

  const cfg = styles[status] || styles.Uncertain;
  const Icon = cfg.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.bg}`}>
      <Icon className="w-3.5 h-3.5" />
      {status || 'Uncertain'}
    </span>
  );
}
