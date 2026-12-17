import { notFound } from "next/navigation";
import { getResource } from "@/lib/admin/resources";
import { ResourceList } from "@/components/admin/ResourceList";

type Props = { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  return { title: getResource((await params).resource)?.label ?? "Not found" };
}

export default async function ResourcePage({ params, searchParams }: Props) {
  const { resource } = await params;
  const def = getResource(resource);
  if (!def) notFound();
  const sp = await searchParams;
  // Only known filter fields with known values are taken from the address.
  const initialFilter = Object.fromEntries(
    (def.filters || []).flatMap((fl) => {
      const v = sp[fl.field];
      const value = Array.isArray(v) ? v[0] : v;
      return value && fl.options.some((o) => o.value === value) ? [[fl.field, value]] : [];
    }),
  );
  return <ResourceList key={JSON.stringify(initialFilter)} resource={resource} initialFilter={initialFilter} />;
}
