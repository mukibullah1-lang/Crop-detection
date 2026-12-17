import React from 'react';

export function CardSkeleton({ className = '' }) {
  return (
    <div className={`animate-pulse bg-white rounded-2xl border border-emerald-100 p-5 ${className}`}>
      <div className="h-4 w-1/3 bg-emerald-100/80 rounded mb-3" />
      <div className="h-8 w-1/2 bg-cream-200 rounded mb-2" />
      <div className="h-3 w-2/3 bg-cream-200 rounded" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="h-32 rounded-2xl bg-emerald-100/60 animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-72 rounded-2xl bg-white border border-emerald-100 animate-pulse" />
        <div className="h-72 rounded-2xl bg-white border border-emerald-100 animate-pulse" />
      </div>
    </div>
  );
}
