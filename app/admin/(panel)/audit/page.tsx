"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AdminHeader, ErrorBox, LoadingRows, useApi } from "@/components/admin/kit";

type Row = { id: string; userEmail: string; action: string; entity: string; entityId: string | null; summary: string | null; createdAt: string };

export default function AuditPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<{ rows: Row[]; page: number; pages: number }>(`/api/admin/audit?page=${page}`);
  return (
    <div>
      <AdminHeader title="Activity log" description="Who changed what in the admin, newest first." />
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows rows={8} />
      ) : (
        <>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card text-sm shadow-sm">
            {data?.rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-0.5 p-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-36 shrink-0 text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" })}</span>
                <span className="w-48 shrink-0 truncate text-xs">{r.userEmail}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium capitalize">{r.action}</span> {r.entity}
                  {r.summary ? <span className="text-muted-foreground"> — {r.summary}</span> : null}
                </span>
              </li>
            ))}
          </ul>
          {data && data.pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Newer
              </Button>
              <span className="text-sm text-muted-foreground">
                {page} / {data.pages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                Older
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
