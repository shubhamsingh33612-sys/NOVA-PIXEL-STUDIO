import type { ReactNode } from 'react';

interface SectionHeaderProps {
  readonly indexLabel?: string;
  readonly title: string;
  readonly description?: string;
  readonly action?: ReactNode;
  readonly className?: string;
}

export function SectionHeader({
  indexLabel,
  title,
  description,
  action,
  className = '',
}: SectionHeaderProps) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${className}`}
    >
      <div className="max-w-2xl">
        {indexLabel && (
          <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] mb-1.5 tabular-nums">
            {indexLabel}
          </p>
        )}
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
