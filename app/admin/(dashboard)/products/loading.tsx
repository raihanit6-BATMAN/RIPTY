export default function AdminProductsLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="h-14 rounded-2xl border border-[#ECEEF2] bg-white" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="h-44 rounded-2xl border border-[#ECEEF2] bg-white" />
          <div className="h-52 rounded-2xl border border-[#ECEEF2] bg-white" />
          <div className="h-36 rounded-2xl border border-[#ECEEF2] bg-white" />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="h-44 rounded-2xl border border-[#ECEEF2] bg-white" />
          <div className="h-64 rounded-2xl border border-[#ECEEF2] bg-white" />
        </div>
      </div>
    </div>
  );
}
