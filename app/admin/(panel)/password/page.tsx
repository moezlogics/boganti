"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminHeader, Field, Panel, api, errorMessage } from "@/components/admin/kit";

export default function PasswordPage() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="max-w-lg">
      <AdminHeader title="Change password" />
      <Panel>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (next !== again) return toast.error("The new passwords do not match");
            setBusy(true);
            try {
              await api("/api/admin/password", { method: "POST", body: { current, next } });
              toast.success("Password changed");
              setCurrent("");
              setNext("");
              setAgain("");
            } catch (err) {
              toast.error(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Current password" htmlFor="pw-cur">
            <Input id="pw-cur" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </Field>
          <Field label="New password" htmlFor="pw-new" hint="At least 10 characters. A short sentence is easy to remember and hard to guess.">
            <Input id="pw-new" type="password" autoComplete="new-password" minLength={10} value={next} onChange={(e) => setNext(e.target.value)} required />
          </Field>
          <Field label="New password again" htmlFor="pw-again">
            <Input id="pw-again" type="password" autoComplete="new-password" minLength={10} value={again} onChange={(e) => setAgain(e.target.value)} required />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 className="me-1.5 h-4 w-4 animate-spin" />} Change password
          </Button>
        </form>
      </Panel>
    </div>
  );
}
