import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Cleans article HTML from the admin editor before it is stored. Keeps what the
 * editor can produce (headings, lists, links, images, tables, YouTube embeds,
 * text alignment) and drops scripts, event handlers, styles and unknown tags.
 */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "hr", "code", "pre",
    "img", "figure", "figcaption",
    "table", "colgroup", "col", "thead", "tbody", "tfoot", "tr", "th", "td",
    "div", "iframe",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel", "title"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    th: ["colspan", "rowspan", "colwidth"],
    td: ["colspan", "rowspan", "colwidth"],
    col: ["style"],
    table: ["style"],
    div: ["data-youtube-video"],
    iframe: ["src", "width", "height", "allowfullscreen", "allow", "title", "loading", "referrerpolicy", "frameborder"],
    "*": ["style", "dir"],
  },
  allowedStyles: {
    "*": { "text-align": [/^(left|right|center|justify|start|end)$/] },
    table: { "min-width": [/^\d+(\.\d+)?px$/], width: [/^\d+(\.\d+)?px$/] },
    col: { "min-width": [/^\d+(\.\d+)?px$/], width: [/^\d+(\.\d+)?px$/] },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "youtube.com"],
  allowIframeRelativeUrls: false,
  transformTags: {
    // The page title is the only h1; pasted h1s become section headings.
    h1: "h2",
    a: (tagName, attribs) => {
      const out = { ...attribs };
      if (out.target === "_blank") out.rel = "noopener noreferrer";
      else delete out.target;
      return { tagName, attribs: out };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    iframe: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy", referrerpolicy: "strict-origin-when-cross-origin" } }),
    // A div is only kept as the YouTube wrapper; any other div is unwrapped (its text stays).
    div: (tagName, attribs): sanitizeHtml.Tag =>
      "data-youtube-video" in attribs ? { tagName, attribs: { "data-youtube-video": "" } } : { tagName: "unwrap", attribs: {} },
  },
  // Images and embeds whose address was not allowed are dropped, not left empty.
  exclusiveFilter: (frame) => (frame.tag === "img" || frame.tag === "iframe") && !frame.attribs.src,
  nonTextTags: ["script", "style", "textarea", "noscript", "title"],
};

export function sanitizeRichText(html: string): string {
  if (!html) return html;
  return sanitizeHtml(html, OPTIONS).trim();
}

/** Lets wide tables scroll inside the article on phones. */
export function articleHtml(html: string): string {
  return html.replace(/<table\b/g, '<div class="tableWrapper"><table').replace(/<\/table>/g, "</table></div>");
}
