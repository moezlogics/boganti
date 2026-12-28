import { Suspense } from "react";
import { AdminLogo } from "@/components/admin/AdminLogo";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_50%_0%,hsl(var(--gold)/0.25),transparent_60%)] bg-ink p-4">
      <Suspense>
        <LoginForm logo={<AdminLogo className="h-12 max-w-[110px]" />} />
      </Suspense>
    </main>
  );
}
