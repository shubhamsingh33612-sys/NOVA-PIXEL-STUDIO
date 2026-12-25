interface LoadingFallbackProps {
  readonly label?: string;
}

export function LoadingFallback({ label = 'Loading module' }: LoadingFallbackProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-20 flex flex-col items-center justify-center gap-4 text-center"
    >
      <div
        aria-hidden="true"
        className="w-7 h-7 rounded-full border-2 border-slate-200 dark:border-slate-700 border-t-[#2563EB] animate-spin"
      />
      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}…</p>
    </div>
  );
}
