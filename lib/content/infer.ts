/**
 * Admin forms for page documents are generated from the shape of the
 * default content: a string becomes a text box (or a textarea when long), a
 * path ending in .jpg/.png/.webp an image picker, .mp4 a video picker, a
 * boolean a switch, a list of strings a list editor and a list of objects a
 * repeater. `labels` can rename any key; everything else gets a readable
 * label from its key.
 */

export type InferredField =
  | { kind: "text"; key: string; label: string; long: boolean; translatable: boolean }
  | { kind: "image"; key: string; label: string }
  | { kind: "video"; key: string; label: string }
  | { kind: "icon"; key: string; label: string }
  | { kind: "boolean"; key: string; label: string }
  | { kind: "number"; key: string; label: string }
  | { kind: "strings"; key: string; label: string; translatable: boolean }
  | { kind: "list"; key: string; label: string; item: InferredField[]; template: Record<string, unknown> }
  | { kind: "group"; key: string; label: string; fields: InferredField[] };

const IMAGE_RE = /\.(jpe?g|png|webp|avif|gif|svg)$/i;
const VIDEO_RE = /\.(mp4|webm|mov)$/i;

export function humanize(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function isImageKey(key: string, value: unknown) {
  if (typeof value !== "string") return false;
  if (IMAGE_RE.test(value)) return true;
  return /(^image$|image$|poster$|^logo$|^photo$|^cover$)/i.test(key);
}

function isVideoKey(key: string, value: unknown) {
  if (typeof value !== "string") return false;
  return VIDEO_RE.test(value) || /(^video$|video$)/i.test(key);
}

export function inferFields(value: Record<string, unknown>, labels: Record<string, string> = {}, path = ""): InferredField[] {
  return Object.entries(value).map(([key, v]) => inferField(key, v, labels, path ? `${path}.${key}` : key));
}

function inferField(key: string, v: unknown, labels: Record<string, string>, path: string): InferredField {
  const label = labels[path] || labels[key] || humanize(key);
  if (typeof v === "boolean") return { kind: "boolean", key, label };
  if (typeof v === "number") return { kind: "number", key, label };
  if (key === "icon") return { kind: "icon", key, label };
  if (isVideoKey(key, v)) return { kind: "video", key, label };
  if (isImageKey(key, v)) return { kind: "image", key, label };
  if (typeof v === "string" || v === null || v === undefined) {
    const s = String(v ?? "");
    return { kind: "text", key, label, long: s.length > 70 || /text|description|body|answer/i.test(key), translatable: !/^(href|url|link|emoji|code|phone)$/i.test(key) };
  }
  if (Array.isArray(v)) {
    const first = v[0];
    if (first && typeof first === "object" && !Array.isArray(first)) {
      const template = blankLike(first as Record<string, unknown>);
      return { kind: "list", key, label, item: inferFields(first as Record<string, unknown>, labels, `${path}[]`), template };
    }
    if (typeof first === "string" && IMAGE_RE.test(first)) {
      return { kind: "list", key, label, item: [{ kind: "image", key: "src", label: "Image" }], template: { src: "" } };
    }
    return { kind: "strings", key, label, translatable: true };
  }
  if (typeof v === "object") return { kind: "group", key, label, fields: inferFields(v as Record<string, unknown>, labels, path) };
  return { kind: "text", key, label, long: false, translatable: true };
}

function blankLike(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "boolean") out[k] = false;
    else if (typeof v === "number") out[k] = 0;
    else if (Array.isArray(v)) out[k] = [];
    else if (v && typeof v === "object") out[k] = blankLike(v as Record<string, unknown>);
    else out[k] = k === "icon" ? (v as string) : "";
  }
  return out;
}

/** Lists of images are stored as plain string arrays; the form edits {src}. */
export function isImageList(v: unknown): v is string[] {
  return Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "string" && IMAGE_RE.test(x));
}
