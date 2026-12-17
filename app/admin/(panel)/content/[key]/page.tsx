import { notFound } from "next/navigation";
import { PAGE_DEFAULTS, PAGE_LIST } from "@/lib/content/pages";
import { ContentEditor } from "@/components/admin/ContentEditor";

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props) {
  const { key } = await params;
  return { title: PAGE_LIST.find((p) => p.key === key)?.label ?? "Page" };
}

export default async function ContentPage({ params }: Props) {
  const { key } = await params;
  if (!(key in PAGE_DEFAULTS)) notFound();
  return <ContentEditor key={key} pageKey={key} />;
}
