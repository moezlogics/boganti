import { cn } from "@/lib/utils";

export const LEAD_STATUS_LABEL: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  SPAM: "Spam",
};

const STATUS_STYLE: Record<string, string> = {
  NEW: "bg-gold text-ink",
  CONTACTED: "bg-sky-100 text-sky-800",
  CONFIRMED: "bg-green-100 text-green-800",
  COMPLETED: "bg-emerald-600 text-white",
  CANCELLED: "bg-muted text-muted-foreground",
  SPAM: "bg-red-100 text-red-700",
};

const TYPE_LABEL: Record<string, string> = {
  CAR: "Car rental",
  BUGGY: "Desert buggy",
  PACKAGE: "Tour / package",
  TRANSFER: "Airport transfer",
  CUSTOM: "Custom request",
  CONTACT: "Contact",
};

export function leadTypeLabel(type: string) {
  return TYPE_LABEL[type] || type;
}

export function LeadBadge({ status }: { status: string }) {
  return <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_STYLE[status])}>{LEAD_STATUS_LABEL[status] || status}</span>;
}
