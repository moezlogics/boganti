"use client";

import { useState } from "react";
import { KeyRound, Loader2, Plus, Trash2, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminHeader, ErrorBox, Field, LoadingRows, Panel, api, errorMessage, inputClass, useApi } from "@/components/admin/kit";
import { cn } from "@/lib/utils";

type User = { id: string; email: string; name: string; role: "ADMIN" | "SUPER_ADMIN"; isActive: boolean; lastLoginAt: string | null };

export default function UsersPage() {
  const { data, setData, loading, error, reload } = useApi<User[]>("/api/admin/users");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "ADMIN" });
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);

  async function patch(u: User, body: Record<string, unknown>, msg: string) {
    try {
      const row = await api<User>(`/api/admin/users/${u.id}`, { method: "PATCH", body });
      setData((d) => d?.map((x) => (x.id === row.id ? row : x)) ?? d);
      toast.success(msg);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div>
      <AdminHeader
        title="Admin users"
        description="People who can sign in to this admin. Admins can edit everything except users; super admins can also manage users."
        actions={
          <Button onClick={() => setAdding((a) => !a)}>
            <Plus className="me-1.5 h-4 w-4" /> Add user
          </Button>
        }
      />
      {adding && (
        <Panel title="New admin user" className="mb-5">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const row = await api<User>("/api/admin/users", { method: "POST", body: form });
                setData([...(data || []), row]);
                setForm({ name: "", email: "", password: "", role: "ADMIN" });
                setAdding(false);
                toast.success("User added. Share the password with them privately.");
              } catch (err) {
                toast.error(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Name" htmlFor="u-name">
              <Input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Email" htmlFor="u-email">
              <Input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </Field>
            <Field label="Password" htmlFor="u-pass" hint="At least 10 characters.">
              <Input id="u-pass" type="text" autoComplete="new-password" minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </Field>
            <Field label="Role" htmlFor="u-role">
              <select id="u-role" className={cn(inputClass, "h-10")} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="ADMIN">Admin</option>
                <option value="SUPER_ADMIN">Super admin</option>
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="me-1.5 h-4 w-4 animate-spin" />} Add user
              </Button>
            </div>
          </form>
        </Panel>
      )}
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
          {data?.map((u) => (
            <li key={u.id} className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center", !u.isActive && "bg-muted/50")}>
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {u.name} {!u.isActive && <span className="ms-2 rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">Deactivated</span>}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {u.email} · {u.role === "SUPER_ADMIN" ? "Super admin" : "Admin"} · {u.lastLoginAt ? `last sign-in ${new Date(u.lastLoginAt).toLocaleDateString("en-GB")}` : "never signed in"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const pw = window.prompt(`New password for ${u.email} (at least 10 characters)`);
                    if (!pw) return;
                    if (pw.length < 10) return void toast.error("The password must be at least 10 characters. It was not changed.");
                    patch(u, { password: pw }, "Password reset");
                  }}
                >
                  <KeyRound className="me-1.5 h-4 w-4" /> Reset password
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => window.confirm(u.role === "ADMIN" ? `Make ${u.email} a super admin? They can then add, change and delete admin users.` : `Make ${u.email} a normal admin? They can then no longer manage admin users.`) && patch(u, { role: u.role === "ADMIN" ? "SUPER_ADMIN" : "ADMIN" }, "Role changed")}>
                  Make {u.role === "ADMIN" ? "super admin" : "admin"}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => (!u.isActive || window.confirm(`Deactivate ${u.email}? They are signed out and cannot sign in until you activate them again.`)) && patch(u, { isActive: !u.isActive }, u.isActive ? "Deactivated" : "Activated")}>
                  {u.isActive ? <UserX className="me-1.5 h-4 w-4" /> : <UserCheck className="me-1.5 h-4 w-4" />}
                  {u.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="text-red-600"
                  aria-label={`Delete ${u.email}`}
                  onClick={async () => {
                    if (!window.confirm(`Delete ${u.email}? Deactivating keeps their history; deleting cannot be undone.`)) return;
                    try {
                      await api(`/api/admin/users/${u.id}`, { method: "DELETE" });
                      setData((d) => d?.filter((x) => x.id !== u.id) ?? d);
                      toast.success("Deleted");
                    } catch (e) {
                      toast.error(errorMessage(e));
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
