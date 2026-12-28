"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import TipTapImage from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import Youtube from "@tiptap/extension-youtube";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  ExternalLink,
  Heading2,
  Heading3,
  Heading4,
  ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo,
  RemoveFormatting,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo,
  Unlink,
  Youtube as YoutubeIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MediaPicker, UploadList } from "./media-fields";
import { useUploads } from "./uploads";

function Btn({ on, active, label, children, disabled }: { on: () => void; active?: boolean; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={on}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn("flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-foreground/80 hover:bg-accent disabled:opacity-40", active && "bg-foreground text-background hover:bg-foreground")}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 my-1 w-px self-stretch bg-border" aria-hidden />;

function SmallBtn({ on, children, danger }: { on: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={on}
      className={cn("rounded-md border bg-background px-2 py-1 text-xs font-medium hover:bg-accent", danger && "text-red-600 hover:bg-red-50")}
    >
      {children}
    </button>
  );
}

type Panel = null | "link" | "youtube";

/** Puts photos after the cursor. A photo that is selected (the one just added) stays; it is not replaced. */
function addImages(editor: Editor, urls: string[]) {
  const at = editor.state.selection.to;
  editor
    .chain()
    .focus()
    .insertContentAt(
      at,
      urls.map((src) => ({ type: "image", attrs: { src, alt: "" } })),
    )
    .run();
}

function Toolbar({ editor, source, setSource }: { editor: Editor; source: boolean; setSource: (v: boolean) => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [url, setUrl] = useState("");
  const [newTab, setNewTab] = useState(false);
  const [lib, setLib] = useState<null | "add" | "replace">(null);
  const urlRef = useRef<HTMLInputElement>(null);

  // Re-read only what the toolbar shows, so typing does not re-render the whole form.
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      p: e.isActive("paragraph"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      h4: e.isActive("heading", { level: 4 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      link: e.isActive("link"),
      href: (e.getAttributes("link").href as string | undefined) ?? "",
      left: e.isActive({ textAlign: "left" }),
      center: e.isActive({ textAlign: "center" }),
      right: e.isActive({ textAlign: "right" }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      image: e.isActive("image"),
      alt: (e.getAttributes("image").alt as string | undefined) ?? "",
      table: e.isActive("table"),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });

  useEffect(() => {
    if (panel) requestAnimationFrame(() => urlRef.current?.focus());
  }, [panel]);

  const openLink = () => {
    setUrl(s.href || "");
    setNewTab(editor.getAttributes("link").target === "_blank");
    setPanel(panel === "link" ? null : "link");
  };
  const applyLink = () => {
    const href = url.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else chain.setLink({ href, target: newTab ? "_blank" : null }).run();
    setPanel(null);
  };
  const applyYoutube = () => {
    if (url.trim()) editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run();
    setPanel(null);
  };

  if (source) {
    return (
      <div className="sticky top-14 z-10 flex items-center justify-between gap-2 border-b bg-card/95 p-1.5 backdrop-blur lg:top-0">
        <span className="px-2 text-xs text-muted-foreground">HTML source. Unsafe code is removed when you save.</span>
        <Btn label="Back to the visual editor" on={() => setSource(false)} active>
          <Code2 className="h-4 w-4" />
        </Btn>
      </div>
    );
  }

  return (
    <div className="sticky top-14 z-10 border-b bg-card/95 backdrop-blur lg:top-0">
      <div className="flex flex-wrap gap-0.5 p-1.5" role="toolbar" aria-label="Formatting">
        <Btn label="Paragraph" on={() => editor.chain().focus().setParagraph().run()} active={s.p}>
          <Pilcrow className="h-4 w-4" />
        </Btn>
        <Btn label="Heading" on={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={s.h2}>
          <Heading2 className="h-4 w-4" />
        </Btn>
        <Btn label="Sub-heading" on={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={s.h3}>
          <Heading3 className="h-4 w-4" />
        </Btn>
        <Btn label="Small heading" on={() => editor.chain().focus().toggleHeading({ level: 4 }).run()} active={s.h4}>
          <Heading4 className="h-4 w-4" />
        </Btn>
        <Sep />
        <Btn label="Bold (Ctrl+B)" on={() => editor.chain().focus().toggleBold().run()} active={s.bold}>
          <Bold className="h-4 w-4" />
        </Btn>
        <Btn label="Italic (Ctrl+I)" on={() => editor.chain().focus().toggleItalic().run()} active={s.italic}>
          <Italic className="h-4 w-4" />
        </Btn>
        <Btn label="Underline (Ctrl+U)" on={() => editor.chain().focus().toggleUnderline().run()} active={s.underline}>
          <UnderlineIcon className="h-4 w-4" />
        </Btn>
        <Btn label="Strikethrough" on={() => editor.chain().focus().toggleStrike().run()} active={s.strike}>
          <Strikethrough className="h-4 w-4" />
        </Btn>
        <Btn label="Link (Ctrl+K)" on={openLink} active={s.link || panel === "link"}>
          <Link2 className="h-4 w-4" />
        </Btn>
        <Sep />
        <Btn label="Align left" on={() => editor.chain().focus().toggleTextAlign("left").run()} active={s.left}>
          <AlignLeft className="h-4 w-4" />
        </Btn>
        <Btn label="Align centre" on={() => editor.chain().focus().toggleTextAlign("center").run()} active={s.center}>
          <AlignCenter className="h-4 w-4" />
        </Btn>
        <Btn label="Align right" on={() => editor.chain().focus().toggleTextAlign("right").run()} active={s.right}>
          <AlignRight className="h-4 w-4" />
        </Btn>
        <Sep />
        <Btn label="Bullet list" on={() => editor.chain().focus().toggleBulletList().run()} active={s.bullet}>
          <List className="h-4 w-4" />
        </Btn>
        <Btn label="Numbered list" on={() => editor.chain().focus().toggleOrderedList().run()} active={s.ordered}>
          <ListOrdered className="h-4 w-4" />
        </Btn>
        <Btn label="Quote" on={() => editor.chain().focus().toggleBlockquote().run()} active={s.quote}>
          <Quote className="h-4 w-4" />
        </Btn>
        <Btn label="Divider" on={() => editor.chain().focus().setHorizontalRule().run()}>
          <Minus className="h-4 w-4" />
        </Btn>
        <Sep />
        <Btn label="Photos" on={() => setLib("add")} active={s.image}>
          <ImageIcon className="h-4 w-4" />
        </Btn>
        <Btn
          label="YouTube video"
          on={() => {
            setUrl("");
            setPanel(panel === "youtube" ? null : "youtube");
          }}
          active={panel === "youtube"}
        >
          <YoutubeIcon className="h-4 w-4" />
        </Btn>
        <Btn label="Table" on={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} active={s.table}>
          <TableIcon className="h-4 w-4" />
        </Btn>
        <Sep />
        <Btn label="Clear formatting" on={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          <RemoveFormatting className="h-4 w-4" />
        </Btn>
        <Btn label="Undo (Ctrl+Z)" on={() => editor.chain().focus().undo().run()} disabled={!s.undo}>
          <Undo className="h-4 w-4" />
        </Btn>
        <Btn label="Redo (Ctrl+Shift+Z)" on={() => editor.chain().focus().redo().run()} disabled={!s.redo}>
          <Redo className="h-4 w-4" />
        </Btn>
        <Btn label="Edit HTML source" on={() => setSource(true)}>
          <Code2 className="h-4 w-4" />
        </Btn>
      </div>

      {panel && (
        // Not a <form>: the editor already sits inside the page form, and Enter here must not save the page.
        <div className="flex flex-wrap items-center gap-2 border-t bg-muted/40 p-2" role="group" aria-label={panel === "link" ? "Link" : "YouTube video"}>
          <Input
            ref={urlRef}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setPanel(null);
              if (e.key === "Enter") {
                e.preventDefault();
                if (panel === "link") applyLink();
                else applyYoutube();
              }
            }}
            placeholder={panel === "link" ? "https://… or /car-rental" : "https://www.youtube.com/watch?v=…"}
            aria-label={panel === "link" ? "Link address" : "YouTube address"}
            className="h-8 min-w-[220px] flex-1 text-sm"
            dir="ltr"
          />
          {panel === "link" && (
            <label className="flex items-center gap-1.5 text-xs">
              <input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} /> Open in a new tab
            </label>
          )}
          <Button type="button" size="sm" className="h-8" onClick={panel === "link" ? applyLink : applyYoutube}>
            {panel === "link" ? (s.link ? "Update link" : "Add link") : "Insert video"}
          </Button>
          {panel === "link" && s.link && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                setPanel(null);
              }}
            >
              <Unlink className="me-1 h-3.5 w-3.5" /> Remove
            </Button>
          )}
          <Button type="button" size="sm" variant="ghost" className="h-8" onClick={() => setPanel(null)}>
            Cancel
          </Button>
        </div>
      )}

      {!panel && s.link && (
        <div className="flex flex-wrap items-center gap-2 border-t bg-muted/40 px-2 py-1.5 text-xs">
          <span className="text-muted-foreground">Link:</span>
          <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-[50%] items-center gap-1 truncate font-medium underline" dir="ltr">
            {s.href} <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          <SmallBtn on={openLink}>Edit</SmallBtn>
          <SmallBtn on={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}>Remove</SmallBtn>
        </div>
      )}

      {s.image && (
        <div className="flex flex-wrap items-center gap-2 border-t bg-muted/40 px-2 py-1.5 text-xs">
          <label htmlFor="rte-alt" className="text-muted-foreground">
            Image description (for Google and screen readers):
          </label>
          <Input
            id="rte-alt"
            key={s.alt}
            defaultValue={s.alt}
            onBlur={(e) => editor.chain().updateAttributes("image", { alt: e.target.value.trim() }).run()}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                editor.chain().focus().updateAttributes("image", { alt: (e.target as HTMLInputElement).value.trim() }).run();
              }
            }}
            placeholder="e.g. Lamborghini Urus parked at Dubai Marina"
            className="h-7 min-w-[220px] flex-1 text-xs"
          />
          <SmallBtn on={() => setLib("replace")}>Replace</SmallBtn>
          <SmallBtn danger on={() => editor.chain().focus().deleteSelection().run()}>
            Remove
          </SmallBtn>
        </div>
      )}

      {s.table && (
        <div className="flex flex-wrap items-center gap-1.5 border-t bg-muted/40 px-2 py-1.5 text-xs">
          <span className="me-1 text-muted-foreground">Table:</span>
          <SmallBtn on={() => editor.chain().focus().addRowAfter().run()}>+ Row</SmallBtn>
          <SmallBtn on={() => editor.chain().focus().addColumnAfter().run()}>+ Column</SmallBtn>
          <SmallBtn on={() => editor.chain().focus().deleteRow().run()}>− Row</SmallBtn>
          <SmallBtn on={() => editor.chain().focus().deleteColumn().run()}>− Column</SmallBtn>
          <SmallBtn on={() => editor.chain().focus().toggleHeaderRow().run()}>Header row</SmallBtn>
          <SmallBtn on={() => editor.chain().focus().mergeOrSplit().run()}>Merge / split</SmallBtn>
          <SmallBtn danger on={() => editor.chain().focus().deleteTable().run()}>
            <Trash2 className="inline h-3 w-3" /> Delete table
          </SmallBtn>
        </div>
      )}

      <MediaPicker
        open={lib !== null}
        multiple={lib === "add"}
        onClose={() => setLib(null)}
        onPick={(urls) => {
          if (lib === "replace") editor.chain().focus().updateAttributes("image", { src: urls[0] }).run();
          else addImages(editor, urls);
        }}
      />
    </div>
  );
}

function countWords(html: string) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").trim();
  return text ? text.split(/\s+/).length : 0;
}

/** Rich text editor that reads and writes HTML. */
export function RTE({ value, onChange, dir, id }: { value: string; onChange: (html: string) => void; dir?: "rtl" | "ltr"; id?: string }) {
  const [source, setSource] = useState(false);
  const [html, setHtml] = useState(value || "");
  // Photos dropped into the text or pasted from the clipboard are uploaded and placed at the cursor.
  const current = useRef<Editor | null>(null);
  const up = useUploads((files) => {
    if (current.current) addImages(current.current, files.map((f) => f.url));
  });
  const addFiles = useRef(up.add);
  addFiles.current = up.add;
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: false }),
      Link.configure({ openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: null, target: null } }),
      TipTapImage.configure({ HTMLAttributes: { loading: "lazy" } }),
      TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center", "right", "justify"] }),
      TableKit.configure({ table: { resizable: false } }),
      Youtube.configure({ nocookie: true, modestBranding: true, width: 640, height: 360 }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: "prose-lux min-h-[320px] max-w-none px-4 py-3 focus:outline-none",
        ...(dir ? { dir } : {}),
        ...(id ? { id } : {}),
      },
      handlePaste: (_view, event) => {
        const files = [...(event.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/"));
        // Text copied from Word also carries a picture of itself; then the text is what is wanted.
        if (!files.length || event.clipboardData?.getData("text/plain")) return false;
        addFiles.current(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = event.dataTransfer?.files;
        if (moved || !files?.length) return false;
        event.preventDefault();
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        if (at) current.current?.commands.setTextSelection(at.pos);
        addFiles.current(files);
        return true;
      },
      handleKeyDown: (_view, event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          document.querySelector<HTMLButtonElement>(`[data-rte="${id ?? "rte"}"] [aria-label="Link (Ctrl+K)"]`)?.click();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      const out = editor.isEmpty ? "" : editor.getHTML();
      setHtml(out);
      onChange(out);
    },
  });

  current.current = editor;

  // Replace the content when the value changes from outside (e.g. auto-translate).
  useEffect(() => {
    if (editor && !editor.isFocused && !source && value !== editor.getHTML() && !(value === "" && editor.isEmpty)) {
      editor.commands.setContent(value || "", { emitUpdate: false });
      setHtml(value || "");
    }
  }, [editor, value, source]);

  const toggleSource = (on: boolean) => {
    if (!editor) return;
    if (on) setHtml(editor.isEmpty ? "" : editor.getHTML());
    else {
      editor.commands.setContent(html || "", { emitUpdate: false });
      onChange(editor.isEmpty ? "" : editor.getHTML());
    }
    setSource(on);
  };

  const words = countWords(html || value || "");

  return (
    <div data-rte={id ?? "rte"} className="overflow-hidden rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring">
      {editor ? <Toolbar editor={editor} source={source} setSource={toggleSource} /> : <div className="h-11 border-b" />}
      {up.items.length > 0 && (
        <div className="border-b p-2">
          <UploadList items={up.items} onRetry={up.retry} onDismiss={up.dismiss} />
        </div>
      )}
      {source ? (
        <textarea
          value={html}
          onChange={(e) => {
            setHtml(e.target.value);
            onChange(e.target.value);
          }}
          spellCheck={false}
          dir="ltr"
          aria-label="HTML source"
          className="block min-h-[320px] w-full resize-y bg-muted/30 p-4 font-mono text-xs leading-relaxed outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}
      <div className="flex justify-end gap-3 border-t bg-muted/30 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span>{words.toLocaleString()} words</span>
        <span>~{Math.max(1, Math.round(words / 220))} min read</span>
      </div>
    </div>
  );
}
