"use client";

import { useEffect, useRef } from "react";
import {
  Bold,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Enter details...",
  minHeightClass = "min-h-[140px]",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClass?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || "";
    }
  }, [value]);

  const exec = (cmd: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    onChange(editorRef.current?.innerHTML ?? "");
  };

  return (
    <div className="overflow-hidden rounded-lg border bg-background focus-within:ring-2 focus-within:ring-primary/30">
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/40 px-2 py-1.5">
        <button
          type="button"
          title="Bold"
          onClick={() => exec("bold")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => exec("italic")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <Italic className="size-3.5" />
        </button>
        <button
          type="button"
          title="Underline"
          onClick={() => exec("underline")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <Underline className="size-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-border" />
        <button
          type="button"
          title="Heading"
          onClick={() => exec("formatBlock", "<h3>")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <Heading3 className="size-3.5" />
        </button>
        <button
          type="button"
          title="Bullet List"
          onClick={() => exec("insertUnorderedList")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <List className="size-3.5" />
        </button>
        <button
          type="button"
          title="Numbered List"
          onClick={() => exec("insertOrderedList")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <ListOrdered className="size-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-border" />
        <button
          type="button"
          title="Undo"
          onClick={() => exec("undo")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <Undo2 className="size-3.5" />
        </button>
        <button
          type="button"
          title="Redo"
          onClick={() => exec("redo")}
          className="rounded p-1.5 text-secondary hover:bg-muted"
        >
          <Redo2 className="size-3.5" />
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className={cn(
          "prose prose-sm max-w-none px-3 py-2.5 text-sm outline-none empty:before:pointer-events-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]",
          minHeightClass,
        )}
      />
    </div>
  );
}
