import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/src/lib/prisma";
import { getAdminSession } from "@/src/lib/adminAuth";
import { AdminShell } from "@/src/components/admin/AdminSidebar";
import { AdminLangProvider } from "@/src/components/admin/AdminLangProvider";

async function AdminAuthShell({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  let hasSeenPosGuide = true;
  try {
    const user = await prisma.adminUser.findUnique({
      where: { id: session.sub },
      select: { hasSeenPosGuide: true },
    });
    if (user) {
      hasSeenPosGuide = user.hasSeenPosGuide;
    }
  } catch {
    // Default true if DB temporarily unreachable
  }

  return (
    <AdminLangProvider>
      <AdminShell
        userName={session.name}
        userRole={session.role}
        initialHasSeenPosGuide={hasSeenPosGuide}
      >
        {children}
      </AdminShell>
    </AdminLangProvider>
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
