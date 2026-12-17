import { notFound } from "next/navigation";
import { getResource } from "@/lib/admin/resources";
import { ResourceForm } from "@/components/admin/ResourceForm";

type Props = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { resource, id } = await params;
  const def = getResource(resource);
  return { title: def ? (id === "new" ? `New ${def.singular}` : `Edit ${def.singular}`) : "Not found" };
}

export default async function ResourceEditPage({ params, searchParams }: Props) {
  const { resource, id } = await params;
  const def = getResource(resource);
  if (!def) notFound();
  // "Add" from a filtered list (e.g. Pricing plans) starts the new item in that section.
  const sp = await searchParams;
  const presets: Record<string, unknown> = {};
  if (id === "new") {
    for (const fl of def.filters || []) {
      const v = sp[fl.field];
      const value = Array.isArray(v) ? v[0] : v;
      if (value && fl.options.some((o) => o.value === value)) presets[fl.field] = fl.array ? [value] : value;
    }
  }
  return <ResourceForm key={id} resource={resource} id={id} presets={presets} />;
}
