export default function AdminDashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-24 rounded-full bg-[#ECEEF2]" />
          <div className="h-8 w-48 rounded-xl bg-[#ECEEF2]" />
        </div>
        <div className="h-10 w-32 rounded-full bg-[#ECEEF2]" />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-[#ECEEF2] bg-white p-4"
          />
        ))}
      </div>

      <div className="h-72 rounded-2xl border border-[#ECEEF2] bg-white" />
    </div>
  );
}
