import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminLogo } from "@/components/admin/AdminLogo";

export const dynamic = "force-dynamic";

/** Every admin page except the login: signed-in admins only. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  const newLeads = await prisma.lead.count({ where: { status: "NEW" } }).catch(() => 0);
  return (
    <AdminShell user={user} newLeads={newLeads} logo={<AdminLogo className="h-8 max-w-[72px]" />}>
      {children}
    </AdminShell>
  );
}
