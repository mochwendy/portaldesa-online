import React from 'react';
import { cn } from '@/lib/utils';

export default function StatCard({ icon: Icon, label, value, sublabel, accent = 'bg-primary/10 text-primary', className }) {
  return (
    <div className={cn("bg-card rounded-2xl border border-border p-4 hover:shadow-md transition-shadow duration-200", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground font-medium">{label}</p>
          <p className="text-base lg:text-lg xl:text-xl font-bold tabular-nums whitespace-nowrap mt-1 tracking-tight">{value}</p>
          {sublabel && <p className="text-xs text-muted-foreground mt-1">{sublabel}</p>}
        </div>
        <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0', accent)}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}