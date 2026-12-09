import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/src/lib/adminAuth";
import { AdminSidebar } from "@/src/components/admin/AdminSidebar";

async function AdminAuthShell({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#F8F9FA] text-[#0A0A0A] md:flex-row">
      <AdminSidebar userName={session.name} userRole={session.role} />
      <main className="flex-1 overflow-y-auto p-5 md:p-8">{children}</main>
    </div>
  );
}

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A] font-mono text-xs tracking-[0.16em] text-white uppercase">
          Loading Admin...
        </div>
      }
    >
      <AdminAuthShell>{children}</AdminAuthShell>
    </Suspense>
  );
}
