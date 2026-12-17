import React from 'react';
import { Sprout } from 'lucide-react';

export default function Logo({ light = false, size = 'md', showTagline = false }) {
  const iconSizes = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-10 h-10 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
  };

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${iconSizes[size]} bg-gradient-to-br from-emerald-500 to-forest-800 flex items-center justify-center shadow-md ring-2 ring-sun-300/40 shrink-0`}
      >
        <Sprout className="w-5 h-5 text-sun-200" strokeWidth={2.3} />
      </div>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-extrabold tracking-tight ${
              size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl'
            } ${light ? 'text-white' : 'text-forest-900'}`}
          >
            TITANS
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-sun-200 text-forest-900">
            AI
          </span>
        </div>
        {showTagline && (
          <p className={`text-xs font-medium ${light ? 'text-emerald-100/90' : 'text-forest-700/80'}`}>
            One Intelligence. Every Crop. Smarter Farming.
          </p>
        )}
      </div>
    </div>
  );
}
