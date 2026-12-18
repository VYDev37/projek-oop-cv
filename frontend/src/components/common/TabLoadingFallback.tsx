export function TabLoadingFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat modul..."
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="h-5 w-48 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      </div>
      <div className="h-56 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
    </div>
  );
}
