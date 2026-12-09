import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/src/lib/adminAuth";
import { AdminShell } from "@/src/components/admin/AdminSidebar";

async function AdminAuthShell({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <AdminShell userName={session.name} userRole={session.role}>
      {children}
    </AdminShell>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111] font-mono text-xs tracking-[0.16em] text-white uppercase">
          Loading DREEVV Admin...
        </div>
      }
    >
      <AdminAuthShell>{children}</AdminAuthShell>
    </Suspense>
  );
}
