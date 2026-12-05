import React from 'react';
import { cn } from '@/lib/utils';

export default function StatCard({ icon: Icon, label, value, sublabel, accent = 'bg-blue-50 text-blue-800', className }) {
  return (
    <div className={cn("bg-white border border-slate-200/80 rounded-2xl shadow-xs p-4 transition-all duration-200 hover:shadow-sm hover:border-slate-300/80", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className="text-base lg:text-lg xl:text-xl font-bold tabular-nums whitespace-nowrap mt-1 tracking-tight">{value}</p>
          {sublabel && <p className="text-xs text-slate-400 mt-1">{sublabel}</p>}
        </div>
        <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0', accent)}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}