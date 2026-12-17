"use client";

import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminHeader, EmptyState, ErrorBox, LoadingRows, api, errorMessage, useApi } from "@/components/admin/kit";

type Sub = { id: string; email: string; locale: string; createdAt: string };

export default function SubscribersPage() {
  const { data, setData, loading, error, reload } = useApi<Sub[]>("/api/admin/subscribers");
  return (
    <div>
      <AdminHeader
        title="Newsletter"
        description="Emails left in the newsletter box on the website. Export them to your email tool. Only email people who signed up."
        actions={
          <Button asChild variant="outline">
            <a href="/api/admin/subscribers?format=csv">
              <Download className="me-1.5 h-4 w-4" /> Export CSV
            </a>
          </Button>
        }
      />
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows />
      ) : !data?.length ? (
        <EmptyState title="No subscribers yet" />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
          {data.map((s) => (
            <li key={s.id} className="flex items-center gap-3 p-3">
              <span className="min-w-0 flex-1 truncate">{s.email}</span>
              <span className="text-xs text-muted-foreground">
                {s.locale.toUpperCase()} · {new Date(s.createdAt).toLocaleDateString("en-GB")}
              </span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="text-red-600"
                aria-label={`Remove ${s.email}`}
                onClick={async () => {
                  if (!window.confirm(`Remove ${s.email}?`)) return;
                  try {
                    await api(`/api/admin/subscribers?id=${s.id}`, { method: "DELETE" });
                    setData(data.filter((x) => x.id !== s.id));
                  } catch (e) {
                    toast.error(errorMessage(e));
                  }
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
