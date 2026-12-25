import type { HTMLAttributes, ReactNode } from 'react';

interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  readonly glass?: boolean;
  readonly padding?: 'none' | 'sm' | 'md' | 'lg';
  readonly children: ReactNode;
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Surface({
  glass = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}: SurfaceProps) {
  const bgClass = glass
    ? 'aura-glass border border-slate-200/80 dark:border-slate-800/80'
    : 'bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800';

  return (
    <div
      className={`rounded-2xl ${bgClass} ${PADDING_CLASSES[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
