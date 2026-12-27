export function TabLoadingFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat modul..."
      className="space-y-4 rounded-xl border border-line bg-card p-6"
    >
      <div className="h-5 w-48 animate-pulse rounded-md bg-subtle" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="h-24 animate-pulse rounded-xl bg-subtle" />
        <div className="h-24 animate-pulse rounded-xl bg-subtle" />
        <div className="h-24 animate-pulse rounded-xl bg-subtle" />
        <div className="h-24 animate-pulse rounded-xl bg-subtle" />
      </div>
      <div className="h-56 animate-pulse rounded-xl bg-subtle" />
    </div>
  );
}
