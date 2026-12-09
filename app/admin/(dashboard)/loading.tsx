export default function AdminDashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-24 bg-neutral-200" />
          <div className="h-9 w-48 bg-neutral-200" />
        </div>
        <div className="h-10 w-32 bg-neutral-200" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 border border-neutral-200 bg-white p-4"
          />
        ))}
      </div>

      <div className="h-72 border border-neutral-200 bg-white" />
    </div>
  );
}
