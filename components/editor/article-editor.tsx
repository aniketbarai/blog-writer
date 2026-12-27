"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, Extension, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading1, Heading2, Heading3, Italic, Link2, List, ListOrdered, Redo2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countWords } from "@/lib/seo/word-count";
import { cn } from "@/lib/utils";

const ArticleAttributes = Extension.create({
  name: "articleAttributes",
  addGlobalAttributes() {
    return [{
      types: ["paragraph", "heading"],
      attributes: {
        "data-cta": { default: null, parseHTML: (element) => element.getAttribute("data-cta"), renderHTML: (attributes) => attributes["data-cta"] ? { "data-cta": "true" } : {} },
        "data-paragraph-id": { default: null, parseHTML: (element) => element.getAttribute("data-paragraph-id"), renderHTML: (attributes) => attributes["data-paragraph-id"] ? { "data-paragraph-id": attributes["data-paragraph-id"] } : {} },
      },
    }];
  },
});

export function ArticleEditor({ initialHtml, onChange, disabled = false }: { initialHtml: string; onChange: (html: string) => void; disabled?: boolean }) {
  const [preview, setPreview] = useState(false);
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [StarterKit.configure({ link: { openOnClick: false, HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" } } }), ArticleAttributes],
    content: initialHtml,
    editable: !disabled,
    onUpdate: ({ editor: current }) => {
      const html = current.getHTML();
      onChangeRef.current(html);
    },
  });
  useEffect(() => {
    if (editor && initialHtml && editor.getHTML() !== initialHtml) {
      editor.commands.setContent(initialHtml, { emitUpdate: false });
    }
  }, [editor, initialHtml]);
  if (!editor) return <div className="h-[560px] animate-pulse rounded-lg bg-zinc-50" />;
  const words = countWords(editor.getText());
  const tools = [
    { label: "Heading 1", icon: Heading1, action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor.isActive("heading", { level: 1 }) },
    { label: "Heading 2", icon: Heading2, action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive("heading", { level: 2 }) },
    { label: "Heading 3", icon: Heading3, action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive("heading", { level: 3 }) },
    { label: "Bold", icon: Bold, action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive("bold") },
    { label: "Italic", icon: Italic, action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive("italic") },
    { label: "Bullet list", icon: List, action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive("bulletList") },
    { label: "Numbered list", icon: ListOrdered, action: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive("orderedList") },
  ];
  return <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
    <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200 bg-zinc-50/70 p-2 no-print">
      {tools.map((tool) => <Button key={tool.label} type="button" variant="ghost" size="icon" className={cn("h-8 w-8", tool.active && "bg-zinc-200 text-zinc-900")} onClick={tool.action} disabled={disabled || preview} aria-label={tool.label} title={tool.label}><tool.icon /></Button>)}
      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => { const url = window.prompt("Link URL"); if (url) editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run(); }} disabled={disabled || preview} aria-label="Add link" title="Add link"><Link2 /></Button>
      <div className="mx-1 h-5 w-px bg-zinc-200" />
      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => editor.chain().focus().undo().run()} disabled={disabled || preview} aria-label="Undo"><Undo2 /></Button>
      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => editor.chain().focus().redo().run()} disabled={disabled || preview} aria-label="Redo"><Redo2 /></Button>
      <Button type="button" variant={preview ? "secondary" : "ghost"} size="sm" className="ml-auto" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</Button>
    </div>
    <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2 text-xs text-zinc-400"><span>{words.toLocaleString()} words</span><span>Target: 1,100–1,200</span></div>
    {preview ? <div className="prose-article mx-auto max-w-3xl p-6 md:p-10" dangerouslySetInnerHTML={{ __html: initialHtml }} /> : <EditorContent editor={editor} className="prose-article mx-auto max-w-3xl px-6 py-6 md:px-10 md:py-8" />}
  </div>;
}
